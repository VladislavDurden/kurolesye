import * as THREE from 'three';
import { FOW, LAMPS, SHADE, uniforms } from './material';

export interface Tier {
  name: string;
  shadow: number;
  steps: number;
  vol: number;
  bloom: boolean;
  grass: number;
  samples: number;
  pixels: number;
}

export const TIERS: Tier[] = [
  { name: 'Низкая', shadow: 0, steps: 0, vol: 4, bloom: false, grass: 0, samples: 0, pixels: 0.9e6 },
  { name: 'Средняя', shadow: 1024, steps: 10, vol: 4, bloom: true, grass: 0.45, samples: 2, pixels: 1.6e6 },
  { name: 'Высокая', shadow: 2048, steps: 18, vol: 3, bloom: true, grass: 1, samples: 4, pixels: 2.8e6 },
];

const VERT = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const VOL = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tDepth;
uniform mat4 uInv;
uniform vec3 uCam;
uniform vec3 uSunDir;
uniform vec3 uSun;
uniform vec3 uSky;
uniform float uTime;
uniform float uDense;
uniform float uTop;
uniform sampler2D uDet;
uniform vec4 uLamp[${LAMPS}];
uniform vec3 uLampC[${LAMPS}];
uniform int uLampN;
${FOW}
${SHADE}
void main(){
  float z = texture2D(tDepth, vUv).r;
  vec4 h = uInv * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  vec3 end = h.xyz / h.w;
  vec3 dir = end - uCam;
  float len = length(dir);
  dir /= len;
  float t0 = dir.y < -0.01 ? max(0.0, (uCam.y - uTop) / -dir.y) : 0.0;
  if (t0 >= len) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float jit = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  float st = (len - t0) / float(STEPS);
  float cs = dot(dir, uSunDir);
  float phase = 0.55 + 0.9 * pow(max(cs * 0.5 + 0.5, 0.0), 3.0);
  vec3 sum = vec3(0.0);
  float tr = 1.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = uCam + dir * (t0 + (float(i) + jit) * st);
    float n = texture2D(uDet, p.xz * 0.017 + vec2(uTime * 0.004, p.y * 0.03)).a;
    float den = uDense * exp(-max(p.y, 0.0) * 0.26) * (0.25 + 1.5 * smoothstep(0.3, 0.68, n));
    vec2 far = max(-p.xz, p.xz - uMap);
    den *= 1.0 - smoothstep(-1.0, 2.5, max(far.x, far.y));
    float vis = uShadowOn > 0.5 ? lum(p) : 0.6;
    vec3 l = uSun * phase * vis * 1.7 + uSky * 0.13;
    for (int k = 0; k < uLampN; k++) {
      vec3 d = uLamp[k].xyz - p;
      float a = max(0.0, 1.0 - dot(d, d) / (uLamp[k].w * uLamp[k].w * 0.5));
      l += uLampC[k] * a * a * 1.6;
    }
    float s = seen(p.xz);
    float od = den * st;
    sum += tr * l * od * smoothstep(0.45, 1.0, s);
    tr *= exp(-od * 0.55 * smoothstep(0.3, 1.0, s));
  }
  gl_FragColor = vec4(sum, tr);
}
`;

const BLUR4 = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uStep;
void main(){
  vec4 s = vec4(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += texture2D(tMap, vUv + (vec2(float(x), float(y)) - 1.5) * uStep);
  gl_FragColor = s / 16.0;
}
`;

const BRIGHT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uStep;
vec3 hot(vec2 u){
  vec3 c = min(texture2D(tMap, u).rgb, vec3(4.0));
  float m = max(c.r, max(c.g, c.b));
  return c * smoothstep(0.92, 1.5, m);
}
void main(){
  vec3 s = hot(vUv + uStep * vec2(1.0, 1.0)) + hot(vUv + uStep * vec2(-1.0, 1.0)) + hot(vUv + uStep * vec2(1.0, -1.0)) + hot(vUv - uStep);
  gl_FragColor = vec4(s * 0.25, 1.0);
}
`;

const GAUSS = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uStep;
void main(){
  vec3 s = texture2D(tMap, vUv).rgb * 0.227;
  s += (texture2D(tMap, vUv + uStep * 1.385).rgb + texture2D(tMap, vUv - uStep * 1.385).rgb) * 0.316;
  s += (texture2D(tMap, vUv + uStep * 3.231).rgb + texture2D(tMap, vUv - uStep * 3.231).rgb) * 0.0705;
  gl_FragColor = vec4(s, 1.0);
}
`;

const MIX = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap;
uniform sampler2D tVol;
uniform sampler2D tGlow;
uniform float uVolOn;
uniform float uGlowOn;
uniform float uRetro;
uniform float uNight;
float bayer(vec2 p){
  vec2 a = mod(floor(p), 4.0);
  vec2 h = floor(a / 2.0);
  vec2 l = mod(a, 2.0);
  float q = mod(2.0 * l.x + 3.0 * l.y, 4.0) * 4.0 + mod(2.0 * h.x + 3.0 * h.y, 4.0);
  return q / 16.0 - 0.47;
}
void main(){
  vec3 c = texture2D(tMap, vUv).rgb;
  if (uVolOn > 0.5) { vec4 v = texture2D(tVol, vUv); c = c * v.a + v.rgb; }
  if (uGlowOn > 0.5) c += texture2D(tGlow, vUv).rgb * (0.55 + uNight * 0.35);
  vec3 o = max(c - 0.7, 0.0);
  c = min(c, 0.7) + 0.3 * (1.0 - exp(-o / 0.3));
  float g = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(g), c, 1.1);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  vec2 d = vUv - 0.5;
  c *= 1.0 - dot(d, d) * 0.42;
  if (uRetro > 0.5) {
    c += bayer(gl_FragCoord.xy) / 20.0;
    c = floor(c * 24.0 + 0.5) / 24.0;
  } else c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}
`;

export class Post {
  main: THREE.WebGLRenderTarget;
  shadow: THREE.WebGLRenderTarget | null = null;
  private vol: THREE.WebGLRenderTarget[] = [];
  private glow: THREE.WebGLRenderTarget[] = [];
  private readonly scene = new THREE.Scene();
  private readonly cam = new THREE.Camera();
  private readonly quad: THREE.Mesh;
  private readonly volMat: THREE.ShaderMaterial;
  private readonly blur: THREE.ShaderMaterial;
  private readonly bright: THREE.ShaderMaterial;
  private readonly gauss: THREE.ShaderMaterial;
  private readonly mix: THREE.ShaderMaterial;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const make = (fragmentShader: string, u: Record<string, THREE.IUniform>, defines = {}): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: u, defines, depthTest: false, depthWrite: false });
    const blurU = () => ({ tMap: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.volMat = make(VOL, { ...uniforms, tDepth: { value: null }, uInv: { value: new THREE.Matrix4() }, uDense: { value: 0.02 }, uTop: { value: 7 } }, { STEPS: 18 });
    this.blur = make(BLUR4, blurU());
    this.bright = make(BRIGHT, blurU());
    this.gauss = make(GAUSS, blurU());
    this.mix = make(MIX, { tMap: { value: null }, tVol: { value: null }, tGlow: { value: null }, uVolOn: { value: 0 }, uGlowOn: { value: 0 }, uRetro: { value: 0 }, uNight: uniforms.uNight });
    this.quad = new THREE.Mesh(g, this.mix);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.main = new THREE.WebGLRenderTarget(4, 4);
  }

  private drop(): void {
    this.main.depthTexture?.dispose();
    this.main.dispose();
    for (const t of [...this.vol, ...this.glow]) t.dispose();
    this.vol = [];
    this.glow = [];
  }

  resize(w: number, h: number, q: Tier): void {
    this.drop();
    const depthTexture = q.steps ? new THREE.DepthTexture(w, h, THREE.UnsignedIntType) : null;
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.samples, ...(depthTexture ? { depthTexture } : {}), minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const half = (k: number) => new THREE.WebGLRenderTarget(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k)), { type: THREE.HalfFloatType, depthBuffer: false });
    if (q.steps) {
      this.vol = [half(q.vol), half(q.vol)];
      if (this.volMat.defines.STEPS !== q.steps) {
        this.volMat.defines.STEPS = q.steps;
        this.volMat.needsUpdate = true;
      }
    }
    if (q.bloom) this.glow = [half(4), half(8), half(8)];
    if ((this.shadow?.width ?? 0) !== q.shadow) {
      this.shadow?.depthTexture?.dispose();
      this.shadow?.dispose();
      this.shadow = null;
      if (q.shadow) {
        const d = new THREE.DepthTexture(q.shadow, q.shadow, THREE.UnsignedIntType);
        d.compareFunction = THREE.LessEqualCompare;
        d.minFilter = d.magFilter = THREE.LinearFilter;
        this.shadow = new THREE.WebGLRenderTarget(q.shadow, q.shadow, { depthTexture: d });
        uniforms.uTexel.value = 1 / q.shadow;
      }
    }
    uniforms.uShadow.value = this.shadow?.depthTexture ?? null;
    uniforms.uShadowOn.value = this.shadow ? 1 : 0;
  }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null): void {
    this.quad.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.scene, this.cam);
  }

  finish(camera: THREE.PerspectiveCamera, dense: number, top: number, retro: boolean): void {
    const u = this.mix.uniforms;
    u.uVolOn.value = this.vol.length && dense > 0 ? 1 : 0;
    u.uGlowOn.value = this.glow.length ? 1 : 0;
    u.uRetro.value = retro ? 1 : 0;
    u.tMap.value = this.main.texture;
    if (u.uVolOn.value) {
      const v = this.volMat.uniforms;
      v.tDepth.value = this.main.depthTexture;
      v.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      v.uDense.value = dense;
      v.uTop.value = top;
      this.pass(this.volMat, this.vol[0]);
      this.blur.uniforms.tMap.value = this.vol[0].texture;
      this.blur.uniforms.uStep.value.set(1 / this.vol[0].width, 1 / this.vol[0].height);
      this.pass(this.blur, this.vol[1]);
      u.tVol.value = this.vol[1].texture;
    }
    if (this.glow.length) {
      const [a, b, c] = this.glow;
      this.bright.uniforms.tMap.value = this.main.texture;
      this.bright.uniforms.uStep.value.set(1 / this.main.width, 1 / this.main.height);
      this.pass(this.bright, a);
      const g = this.gauss.uniforms;
      g.tMap.value = a.texture;
      g.uStep.value.set(1 / b.width, 0);
      this.pass(this.gauss, b);
      g.tMap.value = b.texture;
      g.uStep.value.set(0, 1 / b.height);
      this.pass(this.gauss, c);
      g.tMap.value = c.texture;
      g.uStep.value.set(2.2 / b.width, 0);
      this.pass(this.gauss, b);
      g.tMap.value = b.texture;
      g.uStep.value.set(0, 2.2 / b.height);
      this.pass(this.gauss, c);
      u.tGlow.value = c.texture;
    }
    this.pass(this.mix, null);
  }
}
