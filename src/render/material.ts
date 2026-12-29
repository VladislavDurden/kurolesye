import * as THREE from 'three';

export const LAMPS = 12;

export const uniforms = {
  uTime: { value: 0 },
  uSnap: { value: new THREE.Vector2(0, 0) },
  uFow: { value: null as THREE.Texture | null },
  uMap: { value: new THREE.Vector2(64, 64) },
  uFowOn: { value: 1 },
  uDet: { value: null as THREE.Texture | null },
  uSunDir: { value: new THREE.Vector3(0.45, 0.8, 0.5).normalize() },
  uSun: { value: new THREE.Color(0.75, 0.65, 0.5) },
  uSky: { value: new THREE.Color(0.6, 0.6, 0.76) },
  uGnd: { value: new THREE.Color(0.4, 0.36, 0.36) },
  uDark: { value: new THREE.Color(0x1d1a33) },
  uOno: { value: new THREE.Vector3(0, 0, 0) },
  uCam: { value: new THREE.Vector3() },
  uShadow: { value: null as THREE.Texture | null },
  uShadowM: { value: new THREE.Matrix4() },
  uShadowOn: { value: 0 },
  uTexel: { value: 1 / 2048 },
  uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) },
  uLampC: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) },
  uLampN: { value: 0 },
  uNight: { value: 0 },
};

export const landUniforms = {
  ...uniforms,
  uType: { value: null as THREE.Texture | null },
  uPal: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
  uFloor: { value: 0 },
};

export const waterUniforms = {
  ...uniforms,
  uWater: { value: new THREE.Color() },
  uKind: { value: 0 },
};

export const FOW = /* glsl */ `
uniform sampler2D uFow;
uniform vec2 uMap;
uniform float uFowOn;
uniform vec3 uDark;
float seen(vec2 p){
  if (uFowOn < 0.5) return 1.0;
  vec2 e = vec2(0.45, 0.45);
  return 0.25 * (texture2D(uFow, (p + e) / uMap).r + texture2D(uFow, (p - e) / uMap).r + texture2D(uFow, (p + vec2(e.x, -e.y)) / uMap).r + texture2D(uFow, (p + vec2(-e.x, e.y)) / uMap).r);
}
vec3 veil(vec3 c, vec2 p){
  if (uFowOn < 0.5) return c;
  float f = seen(p);
  float g = dot(c, vec3(0.3, 0.55, 0.15));
  vec3 memo = mix(vec3(g), c, 0.4) * 0.4 + uDark * 0.22;
  return f < 0.5 ? mix(uDark, memo, smoothstep(0.0, 1.0, f * 2.0)) : mix(memo, c, smoothstep(0.0, 1.0, f * 2.0 - 1.0));
}
`;

const SNAP = /* glsl */ `
uniform vec2 uSnap;
vec4 snap(vec4 p){
  if (uSnap.x > 0.5) p.xy = floor(p.xy / p.w * uSnap + 0.5) / uSnap * p.w;
  return p;
}
`;

export const SHADE = /* glsl */ `
uniform sampler2DShadow uShadow;
uniform mat4 uShadowM;
uniform float uShadowOn;
uniform float uTexel;
float lum(vec3 w){
  vec3 c = (uShadowM * vec4(w, 1.0)).xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0) return 1.0;
  return texture(uShadow, vec3(c.xy, c.z - 0.0009));
}
float shade(vec3 w, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
  vec3 c = (uShadowM * vec4(w + n * 0.05, 1.0)).xyz * 0.5 + 0.5;
  vec2 b = abs(c.xy - 0.5);
  float edge = smoothstep(0.5, 0.44, max(b.x, b.y));
  if (edge <= 0.0) return 1.0;
  float z = c.z - 0.0009;
  float k = uTexel * 1.35;
  float s = texture(uShadow, vec3(c.xy, z)) * 0.24;
  s += 0.19 * (texture(uShadow, vec3(c.xy + vec2(k, k * 0.4), z)) + texture(uShadow, vec3(c.xy + vec2(-k * 0.4, k), z)) + texture(uShadow, vec3(c.xy + vec2(-k, -k * 0.4), z)) + texture(uShadow, vec3(c.xy + vec2(k * 0.4, -k), z)));
  return mix(1.0, s, edge);
}
`;

const LIT = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uGnd;
uniform vec3 uCam;
uniform vec4 uLamp[${LAMPS}];
uniform vec3 uLampC[${LAMPS}];
uniform int uLampN;
vec3 lamps(vec3 w, vec3 n){
  vec3 s = vec3(0.0);
  for (int i = 0; i < uLampN; i++) {
    vec3 d = uLamp[i].xyz - w;
    float q = dot(d, d);
    float r = uLamp[i].w;
    float a = max(0.0, 1.0 - q / (r * r));
    if (a > 0.0) s += uLampC[i] * a * a * (0.35 + 0.65 * max(0.0, dot(n, d) / sqrt(q + 0.01)));
  }
  return s / (1.0 + dot(s, vec3(0.3, 0.5, 0.2)) * 0.55);
}
`;

const ANIM = /* glsl */ `
attribute vec3 aPivot;
attribute vec3 aKind;
attribute vec4 iAnim;
attribute vec4 iTeam;
uniform float uTime;
vec3 rx(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z); }
vec3 ry(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }
vec3 rz(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x - s*p.y, s*p.x + c*p.y, p.z); }
void pose(inout vec3 p, inout vec3 n){
  float ph = iAnim.x, walk = max(iAnim.y, 0.0), hit = iAnim.z;
  float live = step(-0.5, iAnim.y);
  float t = uTime + iAnim.x * 0.13;
  int part = int(aKind.x + 0.5);
  if (aKind.z > 150.0 && live > 0.5) {
    float b = fract(t * 0.23);
    float shut = b < 0.035 ? 0.12 : 1.0;
    p.y = aPivot.y + (p.y - aPivot.y) * shut;
  }
  vec3 q = p - aPivot;
  if (part == 1) { float a = sin(ph) * 0.8 * walk; p = aPivot + rx(q, a); n = rx(n, a); p.y += max(0.0, -cos(ph)) * 0.05 * walk; }
  else if (part == 2) { float a = -sin(ph) * 0.8 * walk; p = aPivot + rx(q, a); n = rx(n, a); p.y += max(0.0, cos(ph)) * 0.05 * walk; }
  else if (part == 3) { float a = -sin(ph) * 0.65 * walk - hit * 0.5 + sin(t * 1.7) * 0.05 * live; p = aPivot + rx(q, a); n = rx(n, a); }
  else if (part == 4) { float a = sin(ph) * 0.65 * walk - hit * 1.9 - sin(t * 1.7) * 0.05 * live; p = aPivot + rx(q, a); n = rx(n, a); }
  else if (part == 5) { p.y += sin(t * 2.1) * 0.018 * live; p.x += sin(t * 1.3) * 0.012 * live; p.z += hit * 0.05; }
  else if (part == 6) { p = aPivot + ry(q, uTime * 2.4); n = ry(n, uTime * 2.4); }
  else if (part == 7) { p.y += sin(t * 2.4) * 0.06; }
  else if (part == 8) {
    vec2 at = instanceMatrix[3].xz;
    float gust = 0.6 + 0.4 * sin(uTime * 0.5 + at.x * 0.12 + at.y * 0.09);
    float k = p.y * p.y * 0.022 * gust;
    p.x += (sin(uTime * 1.3 + at.x * 0.7 + at.y * 0.3) + 0.6) * k; p.z += cos(uTime * 1.0 + at.y * 0.6) * k * 0.7;
  }
  else if (part == 9) { float sg = sign(aPivot.x + 0.0001); p = aPivot + rz(q, sg * sin(uTime * 24.0) * 0.7); }
  if (part != 1 && part != 2 && part != 8) {
    p.y += abs(sin(ph)) * 0.07 * walk; p.z += hit * 0.12;
    float br = sin(t * 1.9) * 0.013 * live;
    p.y *= 1.0 + br; p.xz *= 1.0 - br * 0.6;
    p.x += sin(ph) * 0.035 * walk * p.y;
  }
}
`;

const VERT_UNIT = /* glsl */ `
attribute vec3 color;
${ANIM}
${SNAP}
varying vec3 vCol;
varying vec3 vN;
varying vec3 vW;
varying vec3 vObj;
varying vec3 vObjN;
varying vec4 vFx;
void main(){
  vec3 p = position;
  vec3 n = normal;
  pose(p, n);
  mat4 im = modelMatrix * instanceMatrix;
  vec4 w = im * vec4(p, 1.0);
  vN = normalize(mat3(im) * n);
  vW = w.xyz;
  vObj = position;
  vObjN = normal;
  float k = aKind.y;
  vCol = k > 2.5 ? color * 1.25 * iTeam.rgb : k > 0.5 && k < 1.5 ? iTeam.rgb : color * 1.25;
  vFx = vec4(iTeam.w, k > 1.5 && k < 2.5 ? 1.0 : 0.0, min(aKind.z * 0.01, 1.0), iAnim.w);
  gl_Position = snap(projectionMatrix * viewMatrix * w);
}
`;

const FRAG_UNIT = /* glsl */ `
uniform sampler2D uDet;
uniform float uTime;
uniform vec3 uOno;
uniform float uNight;
${FOW}
${SHADE}
${LIT}
varying vec3 vCol;
varying vec3 vN;
varying vec3 vW;
varying vec3 vObj;
varying vec3 vObjN;
varying vec4 vFx;
void main(){
  float mode = vFx.x;
  if (mode > 1.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 0.5) discard;
  vec3 n = normalize(vN);
#ifdef DOUBLE_SIDED
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.6));
#endif
  vec3 v = normalize(uCam - vW);
  vec3 a = abs(vObjN);
  vec2 uv = a.y > 0.6 ? vObj.xz : (a.x > 0.6 ? vObj.zy : vObj.xy);
  vec4 det = texture2D(uDet, uv * 0.55);
  vec3 alb = vCol * (0.86 + 0.3 * det.g * (1.0 - vFx.z * 0.7));
  float sh = shade(vW, n);
  float d = max(dot(n, uSunDir), 0.0);
  float wrap = max(dot(n, uSunDir) * 0.6 + 0.4, 0.0) * 0.22;
  vec3 l = mix(uGnd, uSky, n.y * 0.5 + 0.5) + uSun * (d * sh + wrap * (0.4 + 0.6 * sh)) + lamps(vW, n);
  vec3 c = alb * l;
  vec3 h = normalize(uSunDir + v);
  float g = vFx.z;
  c += (uSun * sh + 0.15) * pow(max(dot(n, h), 0.0), mix(14.0, 70.0, g)) * (0.04 + g * 0.75);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  c += rim * uSky * (0.16 + 0.3 * alb) * (0.4 + 0.6 * max(n.y, 0.0));
  if (vFx.y > 0.5) c = vCol * (1.15 + uNight * 0.75);
  c += vFx.w * vec3(0.55, 0.2, 0.15);
  if (mode > 0.5 && mode < 1.5) {
    float q = dot(c, vec3(0.3, 0.5, 0.2));
    float band = step(0.55, fract(vW.y * 3.4 + uTime * 0.7 + det.a));
    c = mix(vec3(0.1, 0.08, 0.17) + q * 0.45, vec3(0.75, 0.72, 0.9) * q, band * 0.35) + rim * vec3(0.3, 0.2, 0.6);
  }
  if (mode > 2.5) c *= mode > 3.5 ? vec3(1.7, 0.5, 0.5) : vec3(0.6, 1.7, 0.7);
  float fr = length(vW.xz - uOno.xy);
  if (uOno.z > 0.5 && fr < 3.6) c = c * 1.35 + vec3(0.3, 0.24, 0.02) * (1.0 - smoothstep(2.6, 3.6, fr));
  gl_FragColor = vec4(veil(c, vW.xz), 1.0);
}
`;

const VERT_LAND = /* glsl */ `
attribute float aAo;
${SNAP}
varying vec3 vN;
varying vec3 vW;
varying float vAo;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normal;
  vW = w.xyz;
  vAo = aAo;
  gl_Position = snap(projectionMatrix * viewMatrix * w);
}
`;

const FRAG_LAND = /* glsl */ `
uniform sampler2D uDet;
uniform sampler2D uType;
uniform vec3 uPal[9];
uniform float uFloor;
uniform vec3 uOno;
${FOW}
${SHADE}
${LIT}
varying vec3 vN;
varying vec3 vW;
varying float vAo;
float pick(int t, vec4 d){
  if (t == 0 || t == 3 || t == 5) return d.r;
  if (t == 1 || t == 2 || t == 6) return d.g;
  return d.b;
}
vec3 bump(vec3 n, float h, float k){
  vec3 sx = dFdx(vW), sy = dFdy(vW);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g * k);
}
void main(){
  vec3 n = normalize(vN);
  vec2 p = vW.xz;
  vec4 far = texture2D(uDet, p * 0.021);
  vec4 mid = texture2D(uDet, p * 0.09 + 0.37);
  vec4 det = texture2D(uDet, p * 0.27);
  vec2 q = p + (vec2(mid.a, texture2D(uDet, p.yx * 0.09 + 0.71).a) - 0.5) * (uFloor > 0.5 ? 0.0 : 1.5);
  vec2 g = q - 0.5;
  vec2 i = floor(g);
  vec2 f = g - i;
  vec3 alb = vec3(0.0);
  float hgt = 0.0;
  float sum = 0.0;
  float hard = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 o = vec2(k == 1 || k == 3 ? 1.0 : 0.0, k > 1 ? 1.0 : 0.0);
    int t = int(texture2D(uType, (i + o + 0.5) / uMap).r * 255.0 + 0.5);
    float h = pick(t, det);
    vec2 b = mix(1.0 - f, f, o);
    float w = b.x * b.y;
    w = pow(w, uFloor > 0.5 ? 9.0 : 3.2) * (0.25 + h);
    vec3 c = uPal[t] * (t == 7 || t == 4 || t == 8 ? 0.62 + 0.62 * h : t == 1 || t == 6 || t == 2 ? 0.72 + 0.52 * h : 0.62 + 0.66 * h);
    alb += c * w;
    hgt += h * w;
    hard += (t == 7 || t == 4 || t == 8 ? 1.0 : 0.0) * w;
    sum += w;
  }
  alb /= sum;
  hgt /= sum;
  hard /= sum;
  if (uFloor > 0.5) {
    vec2 c = floor(p);
    vec2 e = abs(fract(p) - 0.5);
    float seam = smoothstep(0.47, 0.5, max(e.x, e.y));
    alb = alb / (0.62 + 0.62 * hgt) * (0.97 + 0.05 * det.a) * (mod(c.x + c.y, 2.0) < 0.5 ? 1.05 : 0.9) * (1.0 - seam * 0.3);
    hgt = 0.5 - seam * 0.2;
  } else alb *= 0.84 + 0.36 * far.a + 0.1 * (mid.a - 0.5);
  float steep = smoothstep(0.82, 0.6, n.y);
  if (steep > 0.0) {
    vec3 face = normalize(cross(dFdx(vW), dFdy(vW)));
    if (dot(face, n) < 0.0) face = -face;
    n = normalize(mix(n, face, steep * 0.55));
    vec2 s = abs(n.x) > abs(n.z) ? vW.zy : vW.xy;
    vec4 rk = texture2D(uDet, s * vec2(0.3, 0.42));
    float strata = 0.5 + 0.5 * sin(vW.y * 9.0 + mid.a * 7.0);
    vec3 rc = uPal[uFloor > 0.5 ? 4 : 8] * (uFloor > 0.5 ? 0.95 : 0.55 + 0.55 * rk.b + 0.2 * strata);
    alb = mix(alb, rc, steep);
    hgt = mix(hgt, rk.b, steep);
    hard = mix(hard, 1.0, steep);
  }
  float wet = smoothstep(0.02, -0.16, vW.y);
  alb *= 1.0 - wet * 0.38;
  n = bump(n, hgt, mix(0.1, 0.16, hard) * (uFloor > 0.5 ? 0.4 : 1.0));
  float sh = shade(vW, normalize(vN));
  float d = max(dot(n, uSunDir), 0.0);
  vec3 l = (mix(uGnd, uSky, n.y * 0.5 + 0.5) + lamps(vW, n)) * vAo + uSun * d * sh * (0.55 + 0.45 * vAo);
  vec3 c = alb * l;
  vec3 h = normalize(uSunDir + normalize(uCam - vW));
  c += uSun * sh * pow(max(dot(n, h), 0.0), 26.0) * (0.03 + wet * 0.3 + hard * 0.06 + uFloor * 0.08);
  float fr = length(vW.xz - uOno.xy);
  if (uOno.z > 0.5 && fr < 3.6) c = c * 1.35 + vec3(0.3, 0.24, 0.02) * (1.0 - smoothstep(2.6, 3.6, fr));
  gl_FragColor = vec4(veil(c, vW.xz), 1.0);
}
`;

const VERT_WATER = /* glsl */ `
attribute float aDeep;
${SNAP}
varying vec3 vW;
varying float vDeep;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vDeep = aDeep;
  gl_Position = snap(projectionMatrix * viewMatrix * w);
}
`;

const FRAG_WATER = /* glsl */ `
uniform sampler2D uDet;
uniform float uTime;
uniform vec3 uWater;
uniform int uKind;
${FOW}
${SHADE}
${LIT}
varying vec3 vW;
varying float vDeep;
void main(){
  vec2 p = vW.xz;
  if (uKind == 2) {
    float a = texture2D(uDet, p * 0.012 + uTime * 0.0016).a * 0.6 + texture2D(uDet, p * 0.03 - uTime * 0.0021).a * 0.4;
    float k = smoothstep(0.4, 0.62, a);
    vec3 c = mix(uWater, uSky * 1.05 + uSun * 0.35, k * 0.75);
    gl_FragColor = vec4(veil(c, p), 1.0);
    return;
  }
  float t = uTime * 0.035;
  float a = texture2D(uDet, p * 0.11 + vec2(t, t * 0.6)).a;
  float b = texture2D(uDet, p * 0.17 - vec2(t * 0.8, -t)).a;
  if (uKind == 1) {
    float crust = smoothstep(0.42, 0.6, texture2D(uDet, p * 0.09 + vec2(t, a) * 0.25).a * 0.6 + b * 0.4);
    float pulse = 0.85 + 0.15 * sin(uTime * 1.3 + p.x * 0.4);
    vec3 c = mix(vec3(1.55, 0.62, 0.12) * pulse, vec3(0.3, 0.09, 0.07), crust);
    c += vec3(1.1, 0.75, 0.2) * smoothstep(0.24, 0.04, vDeep) * 0.6;
    gl_FragColor = vec4(veil(c, p), 1.0);
    return;
  }
  vec3 n = normalize(vec3((a - 0.5) * 0.55, 1.0, (b - 0.5) * 0.55));
  vec3 v = normalize(uCam - vW);
  float sh = shade(vW, vec3(0.0, 1.0, 0.0));
  float dp = smoothstep(0.0, 0.5, vDeep);
  vec3 body = mix(uWater * 1.35 + vec3(0.03, 0.08, 0.07), uWater * 0.72, dp) * (uSky + uSun * (0.35 + 0.4 * sh) + lamps(vW, n));
  float fres = 0.06 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 c = mix(body, uSky * 1.1 + uSun * 0.2, fres);
  c += uSun * sh * pow(max(dot(n, normalize(uSunDir + v)), 0.0), 160.0) * 1.9;
  float wave = sin(vDeep * 34.0 - uTime * 1.5 + a * 7.0);
  float foam = smoothstep(0.13, 0.03, vDeep) * smoothstep(0.35, 0.6, a * 0.7 + b * 0.5) + smoothstep(0.26, 0.05, vDeep) * smoothstep(0.75, 1.0, wave) * 0.4;
  c = mix(c, (uSky + uSun * sh) * 0.9, clamp(foam, 0.0, 0.85));
  float al = clamp(0.35 + dp * 0.55 + foam * 0.5, 0.0, 0.94) * smoothstep(-0.01, 0.025, vDeep);
  gl_FragColor = vec4(veil(c, p), al);
}
`;

const VERT_DEEP = /* glsl */ `
${ANIM}
varying float vM;
void main(){
  vec3 p = position;
  vec3 n = normal;
  pose(p, n);
  vM = iTeam.w;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
}
`;

export const unitMaterial = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT_UNIT, fragmentShader: FRAG_UNIT });
export const grassMaterial = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT_UNIT, fragmentShader: FRAG_UNIT, side: THREE.DoubleSide });
export const landMaterial = new THREE.ShaderMaterial({ uniforms: landUniforms, vertexShader: VERT_LAND, fragmentShader: FRAG_LAND, side: THREE.DoubleSide });
export const waterMaterial = new THREE.ShaderMaterial({ uniforms: waterUniforms, vertexShader: VERT_WATER, fragmentShader: FRAG_WATER, transparent: true, depthWrite: false });
export const deepUnit = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT_DEEP, fragmentShader: 'varying float vM; void main(){ if (vM > 1.5) discard; gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide });
export const deepLand = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide });
