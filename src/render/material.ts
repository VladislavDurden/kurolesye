import * as THREE from 'three';

export const uniforms = {
  uTime: { value: 0 },
  uSnap: { value: new THREE.Vector2(320, 180) },
  uFow: { value: null as THREE.Texture | null },
  uMap: { value: new THREE.Vector2(64, 64) },
  uFowOn: { value: 1 },
  uGrain: { value: null as THREE.Texture | null },
  uSun: { value: new THREE.Color(0.75, 0.65, 0.5) },
  uAmb: { value: new THREE.Color(0.6, 0.6, 0.76) },
  uDark: { value: new THREE.Color(0x1d1a33) },
  uOno: { value: new THREE.Vector3(0, 0, 0) },
};

const COMMON = /* glsl */ `
uniform float uTime;
uniform vec2 uSnap;
uniform vec3 uSun;
uniform vec3 uAmb;
varying vec3 vCol;
varying vec2 vUv2;
varying vec2 vWorld;
varying float vMode;
vec4 snap(vec4 p){
  p.xy = floor(p.xy / p.w * uSnap + 0.5) / uSnap * p.w;
  return p;
}
vec3 lit(vec3 n){
  float d = max(dot(n, normalize(vec3(0.45, 0.8, 0.5))), 0.0);
  float b = max(dot(n, normalize(vec3(-0.6, 0.3, -0.4))), 0.0);
  return uAmb + uSun * d + vec3(0.12, 0.08, 0.2) * b;
}
vec2 grainUv(vec3 p, vec3 n){
  vec3 a = abs(n);
  return a.y > 0.6 ? p.xz : (a.x > 0.6 ? p.zy : p.xy);
}
`;

const VERT_UNIT = /* glsl */ `
attribute vec3 color;
attribute float aPart;
attribute vec3 aPivot;
attribute float aTeam;
attribute vec4 iAnim;
attribute vec4 iTeam;
${COMMON}
vec3 rx(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z); }
vec3 ry(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }
vec3 rz(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x - s*p.y, s*p.x + c*p.y, p.z); }
void main(){
  vec3 p = position;
  vec3 n = normal;
  float ph = iAnim.x, walk = iAnim.y, hit = iAnim.z;
  float t = uTime + iAnim.x * 0.13;
  int part = int(aPart + 0.5);
  vec3 q = p - aPivot;
  if (part == 1) { q = rx(q, sin(ph) * 0.75 * walk); p = aPivot + q; }
  else if (part == 2) { q = rx(q, -sin(ph) * 0.75 * walk); p = aPivot + q; }
  else if (part == 3) { q = rx(q, -sin(ph) * 0.6 * walk - hit * 0.5); p = aPivot + q; }
  else if (part == 4) { q = rx(q, sin(ph) * 0.6 * walk - hit * 1.9); p = aPivot + q; }
  else if (part == 5) { p.y += sin(t * 2.1) * 0.018; p.x += sin(t * 1.3) * 0.012; }
  else if (part == 6) { p = aPivot + ry(q, uTime * 2.4); n = ry(n, uTime * 2.4); }
  else if (part == 7) { p.y += sin(t * 2.4) * 0.06; }
  else if (part == 8) { float k = p.y * 0.035; p.x += sin(uTime * 1.2 + instanceMatrix[3].x) * k; p.z += cos(uTime * 0.9 + instanceMatrix[3].z) * k; }
  else if (part == 9) { float sg = sign(aPivot.x + 0.0001); q = rz(q, sg * sin(uTime * 24.0) * 0.7); p = aPivot + q; }
  if (part != 1 && part != 2 && part != 8) { p.y += abs(sin(ph)) * 0.07 * walk; p.z += hit * 0.1; }
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vec3 wn = normalize(mat3(modelMatrix * instanceMatrix) * n);
  vec3 base = aTeam > 0.5 && aTeam < 1.5 ? iTeam.rgb : color;
  vec3 l = aTeam > 1.5 ? vec3(1.15) : lit(wn);
  vCol = base * l;
  vMode = iTeam.w;
  vCol += iAnim.w * vec3(0.55, 0.2, 0.15);
  vUv2 = grainUv(position, normal) * 1.4;
  vWorld = w.xz;
  gl_Position = snap(projectionMatrix * viewMatrix * w);
}
`;

const VERT_LAND = /* glsl */ `
attribute vec3 color;
${COMMON}
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vCol = color * lit(normalize(normal));
  vMode = 0.0;
  vUv2 = grainUv(w.xyz, normal) * 0.42;
  vWorld = w.xz;
  gl_Position = snap(projectionMatrix * viewMatrix * w);
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uFow;
uniform sampler2D uGrain;
uniform vec2 uMap;
uniform float uFowOn;
uniform float uTime;
uniform vec3 uDark;
uniform vec3 uOno;
varying vec3 vCol;
varying vec2 vUv2;
varying vec2 vWorld;
varying float vMode;
float bayer(vec2 p){
  int x = int(mod(p.x, 4.0)); int y = int(mod(p.y, 4.0));
  int i = x + y * 4;
  float m[16];
  m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  for (int k = 0; k < 16; k++) if (k == i) return m[k] / 16.0 - 0.47;
  return 0.0;
}
void main(){
  float gr = texture2D(uGrain, vUv2).r;
  vec3 c = vCol * (0.8 + 0.42 * gr);
  if (vMode > 0.5 && vMode < 1.5) {
    float g = dot(c, vec3(0.3, 0.5, 0.2));
    float band = step(0.55, fract(gl_FragCoord.y * 0.09 + uTime * 0.7 + gr));
    c = mix(vec3(0.1, 0.08, 0.17) + g * 0.45, vec3(0.75, 0.72, 0.9) * g, band * 0.35);
  }
  if (vMode > 1.5) {
    if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 0.5) discard;
    if (vMode > 2.5) c *= vMode > 3.5 ? vec3(1.7, 0.5, 0.5) : vec3(0.6, 1.7, 0.7);
  }
  float fr = length(vWorld - uOno.xy);
  if (uOno.z > 0.5 && fr < 3.6) c = c * 1.35 + vec3(0.3, 0.24, 0.02) * (1.0 - smoothstep(2.6, 3.6, fr));
  if (uFowOn > 0.5) {
    float f = texture2D(uFow, vWorld / uMap).r;
    float g = dot(c, vec3(0.3, 0.55, 0.15));
    vec3 memo = mix(vec3(g), c, 0.35) * 0.42 + uDark * 0.25;
    c = f < 0.5 ? mix(uDark, memo, f * 2.0) : mix(memo, c, f * 2.0 - 1.0);
  }
  c += bayer(gl_FragCoord.xy) / 20.0;
  c = floor(c * 24.0 + 0.5) / 24.0;
  gl_FragColor = vec4(c, 1.0);
}
`;

export const unitMaterial = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT_UNIT, fragmentShader: FRAG });
export const landMaterial = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT_LAND, fragmentShader: FRAG, side: THREE.DoubleSide });

export const grainTexture = (): THREE.Texture => {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  let s = 12345;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blot = Array.from({ length: 22 }, () => [r() * n, r() * n, 3 + r() * 8, r() - 0.5]);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let v = 0.5 + (r() - 0.5) * 0.45;
      for (const [bx, by, br, k] of blot) {
        const dx = Math.min(Math.abs(x - bx), n - Math.abs(x - bx));
        const dy = Math.min(Math.abs(y - by), n - Math.abs(y - by));
        if (dx * dx + dy * dy < br * br) v += k * 0.3;
      }
      const i = (y * n + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = Math.max(0, Math.min(255, v * 255));
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
};
