import { load } from './net.js';
import * as T from './lib/three.module.js';
import { hash2, noise2 } from './track.js';
import * as X from './textures.js';
import { SUN, LOD, FR, patchChunks, texArray, tex2D, setOwner, freeTex } from './core.js';
import { THEMES } from './theme.js';
import { Bot } from './physics.js';
export { SUN };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sstep = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const t_es = w => w.id !== 'fi';
const F32 = (a, n) => new T.Float32BufferAttribute(a, n);

// Constructor sencillo de mallas: color por vértice, capa de textura (l) y brillo
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.l = []; this.lay = -1; this.rough = .85; }
  get nv() { return this.p.length / 3; }
  v(p, n, c, u) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.u.push(u[0], u[1]); this.l.push(this.lay, this.rough); }
  tri(a, b, c, col) { this.quadN([a, b, c], col); }
  quadN(P, col, uv) {
    const a = P[0], b = P[1], c = P[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    if (!uv) { const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]); uv = P.map(q => ay > ax && ay > az ? [q[0], q[2]] : ax > az ? [q[2], q[1]] : [q[0], q[1]]); }
    const s = this.nv; P.forEach((q, k) => this.v(q, n, col, uv[k])); for (let k = 1; k < P.length - 1; k++) this.i.push(s, s + k, s + k + 1);
  }
  box(x, y, z, w, h, d, col, rot = 0) { const c = Math.cos(rot), s = Math.sin(rot), P = (a, b, e) => [x + a * w / 2 * c + e * d / 2 * s, y + b * h / 2, z - a * w / 2 * s + e * d / 2 * c]; const q = (u, v, ...t) => this.quadN(t.map(k => P(...k)), col, [[0, 0], [u, 0], [u, v], [0, v]]); q(w, h, [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); q(w, h, [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]); q(d, h, [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]); q(d, h, [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]); q(w, d, [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]); q(w, d, [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]); }
  cyl(a, b, r0, r1, seg, col, smooth = true, cap = false) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map(q => q / l); const e = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let s = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]]; const sl = Math.hypot(...s); s = s.map(q => q / sl); const t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], b0 = this.nv;
    for (let k = 0; k <= seg; k++) { const an = k / seg * Math.PI * 2, c = Math.cos(an), q = Math.sin(an), n = [0, 1, 2].map(j => s[j] * c + t[j] * q); for (const [o, r, v] of [[a, r0, 0], [b, r1, 1]]) this.v([o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r], n, col, [k / seg, v * l]); }
    for (let k = 0; k < seg; k++) { const i = b0 + k * 2; this.i.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); }
    if (cap) for (const [o, r, m] of [[a, r0, -1], [b, r1, 1]]) { const c0 = this.nv, nn = u.map(q => q * m); this.v(o, nn, col, [.5, .5]); for (let k = 0; k <= seg; k++) { const an = k / seg * Math.PI * 2, c = Math.cos(an), q = Math.sin(an); this.v([0, 1, 2].map(j => o[j] + (s[j] * c + t[j] * q) * r), nn, col, [.5 + c * .5, .5 + q * .5]); } for (let k = 1; k <= seg; k++) m > 0 ? this.i.push(c0, c0 + k, c0 + k + 1) : this.i.push(c0, c0 + k + 1, c0 + k); }
  }
  ball(x, y, z, rx, ry, rz, col, a = 8, b = 6) { const s = this.nv; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const t = j / b * Math.PI, f = i / a * Math.PI * 2, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; this.v([x + n[0] * rx, y + n[1] * ry, z + n[2] * rz], n, col, [i / a, j / b]); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = s + j * (a + 1) + i; this.i.push(q, q + 1, q + a + 1, q + 1, q + a + 2, q + a + 1); } }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', F32(this.p, 3)); g.setAttribute('normal', F32(this.n, 3)); g.setAttribute('color', F32(this.c, 3)); g.setAttribute('uv', F32(this.u, 2)); g.setAttribute('aL', F32(this.l, 2)); g.setIndex(this.i); return g; }
}
export const col = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const DTH = 'uniform float uFr;float dth(vec2 p){p+=uFr*5.588238;return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}';
const MIPA = 'float cutA(float a,float k,float d){float w=max(fwidth(a),.02);return step(d,clamp((a-k)/w+.5,0.,1.));}float mipA(vec2 u,vec2 s){vec2 a=dFdx(u*s),b=dFdy(u*s);return max(0.,.5*log2(max(max(dot(a,a),dot(b,b)),1e-8)));}';

// piezas del tronco ordenadas por tamaño hasta un presupuesto de triángulos
function mainLimbs(j, max) {
  const n = j.tv.length / 3, p = Int32Array.from({ length: n }, (_, i) => i), f = x => { while (p[x] !== x) x = p[x] = p[p[x]]; return x; }, K = new Map(), v = j.tv, t = j.tf, C = new Map();
  for (let i = 0; i < n; i++) { const k = v[i * 3].toFixed(3) + v[i * 3 + 1].toFixed(3) + v[i * 3 + 2].toFixed(3); if (K.has(k)) p[f(i)] = f(K.get(k)); else K.set(k, i); }
  for (let i = 0; i < t.length; i += 3) { p[f(t[i])] = f(t[i + 1]); p[f(t[i + 2])] = f(t[i + 1]); }
  for (let i = 0; i < t.length; i += 3) { const r = f(t[i]), [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], x = [0, 1, 2].map(k => v[b + k] - v[a + k]), y = [0, 1, 2].map(k => v[c + k] - v[a + k]), o = C.get(r) || { s: 0, I: [] }; o.s += Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]); o.I.push(t[i], t[i + 1], t[i + 2]); C.set(r, o); }
  const R = []; for (const o of [...C.values()].sort((a, b) => b.s - a.s)) if (!R.length || R.length + o.I.length <= max * 3) R.push(...o.I); return R;
}

const KEY = id => function () { return id + this.onBeforeCompile.toString(); };
export class World {
  // al salir de un circuito que se queda montado se sueltan los mapas de sombras
  park() { for (const L of this.suns || []) if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } }
  constructor(track, renderer, scene, q, theme) {
    this.t = track; this.r = renderer; this.scene = scene; this.q = q; this.th = THEMES[theme]; this.id = theme; this.nu = theme === 'nu'; this.gw = theme === 'gw'; this.dr = theme === 'dr'; this.esL = theme === 'es' || theme === 'ba' || this.dr; this.baL = theme === 'ba' || this.dr; this.cells = new Map(); this.chunks = new Map(); this.strips = new Map(); this.col = new Map(); this.time = { value: 0 }; this.cam = { value: new T.Vector3() };
    this.near3D = { value: q.near }; this.broken = new Set(); this.objs = new Map(); this.dead = []; this.enter(); }
  enter() { // también al volver a un circuito ya montado: el sol y los trozos de shader dependen de cada uno
    setOwner(this); const el = this.th.el * Math.PI / 180, az = this.th.az, l = Math.hypot(...az); SUN.set(az[0] / l * Math.cos(el), Math.sin(el), az[1] / l * Math.cos(el)); patchChunks(this.th); T.Material.prototype.customProgramCacheKey = KEY(this.id);
  }
  async init(progress) {
    const q = this.q, th = this.th, big = q.tex; progress('Cargando suelos y cielo escaneados');
    const J = await Promise.all([tex2D(`a/${th.sky}.webp`, { srgb: false, mip: false, size: q.sky }), texArray(`a/${th.gr}_c.webp`, 8, { srgb: true, size: big, aniso: q.aniso }), texArray(`a/${th.gr}_n.webp`, 8, { size: big, aniso: q.aniso }), texArray('a/bld_c.webp', 8, { srgb: true, size: Math.min(512, big) }), texArray('a/bld_n.webp', 8, { size: Math.min(512, big) }), tex2D(`a/${th.grass}.webp`, { size: big * 2 }), texArray(`a/imp_${th.imp || this.id}.webp`, th.trees.length, { srgb: true, size: big * 2, cols: 1, aniso: 2, wrap: false }), texArray('a/bark.webp', 6, { srgb: true, size: Math.min(512, big), cols: 1, aniso: 4 }), load('a/rocks.json').then(r => r.json())]);
    [this.tSky, this.gC, this.gN, this.bC, this.bN, this.tGr, this.tImp, this.tBark, this.jRock] = J; if (this.nu) { this.tPaint = await tex2D('data/nu/paint.webp', { srgb: false, size: 2048, aniso: q.aniso }); this.setupNU(); } progress('Cargando árboles');
    this.TR = await Promise.all(th.trees.map(async n => { const [j, t] = await Promise.all([load(`a/t_${n}.json`).then(r => r.json()), tex2D(`a/t_${n}.webp`, { size: q.leaf, aniso: 2 })]); return { j, t }; }));
    const step = async (n, f) => { progress(n); await new Promise(r => setTimeout(r, 0)); f(); };
    await step('Cielo y sol', () => this.sky());
    await step('Suelo', () => this.terrainMat());
    await step('Bosque', () => { this.treeAssets(); this.undergrowth(); });
    await step('Relieve lejano y agua', () => { this.far(); this.lakes(); });
    await step('Casas', () => { this.bldMat(); this.buildings(); });
    await step('Público, salida y meta', () => this.dress());
  }
  dispose() { freeTex(this); const S = new Set(); this.scene.traverse(o => { if (o.isLight) o.dispose?.(); if (o.geometry) S.add(o.geometry); const m = o.material; for (const k of Array.isArray(m) ? m : m ? [m] : []) S.add(k); }); for (const o of S) if (o.isMaterial) for (const k in o) if (o[k]?.isTexture) S.add(o[k]); for (const o of S) o.dispose(); for (const t of [this.tSky, this.gC, this.gN, this.bC, this.bN, this.tGr, this.tImp, this.tBark, this.tPaint, ...this.TR.map(q => q.t), this.envRT, this.bgRT]) t?.dispose?.(); }
  // ---------------- cielo fotografiado, con el sol girado a la dirección de la luz
  sky() {
    const th = this.th, az = Math.atan2(SUN.x, SUN.z), v3 = a => `vec3(${a.map(q => q.toFixed(4)).join(',')})`;
    const fs = `varying vec3 vD;uniform sampler2D tS;uniform vec3 S;uniform float uSun;
      void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),a=atan(d.x,d.z)-(${az.toFixed(5)});a=mod(a+3.14159265,6.2831853);float v=(1.5707963-max(el,-.01))/3.14159265*1024./536.;
        vec3 s=pow(texture2D(tS,vec2(a/6.2831853,v)).rgb,vec3(2.2));s=min(s/(.4*(1.-min(s,vec3(.975)))),vec3(24.))*${th.skyGain.toFixed(3)};s*=mix(${v3(th.skyTint)},vec3(1.),smoothstep(.35,1.1,dot(s,vec3(.33)))*.8);${th.grey ? `s=mix(s,vec3(.92,1.,1.08)*(.34+dot(s,vec3(.3,.45,.25))*.80),${th.grey.toFixed(2)});` : ''}
        float m=max(dot(d,S),0.);vec3 hz=${v3(th.fog)}+${v3(th.fogSun)}*(pow(m,8.)*.35+pow(m,2.)*.10);s=mix(s,hz,exp(-max(d.y,0.)*14.)*.72);
        if(uSun<.5){s=min(s,vec3(6.));s=mix(s,${v3(th.ground)}*1.6,smoothstep(.0,-.05,d.y));}else s+=vec3(1.,.93,.80)*(smoothstep(.99985,.99994,dot(d,S))*90.+pow(m,900.)*3.);
        gl_FragColor=vec4(s,1.);}`;
    const mk = on => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, toneMapped: false, fog: false, uniforms: { tS: { value: this.tSky }, S: { value: SUN }, uSun: { value: on } }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: fs });
    this.tSky.wrapS = T.RepeatWrapping; const g = new T.BoxGeometry(2, 2, 2), s = new T.Scene(); s.add(new T.Mesh(g, mk(0))); const pm = new T.PMREMGenerator(this.r), rt = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType }); new T.CubeCamera(.1, 10, rt).update(this.r, s); this.envRT = pm.fromCubemap(rt.texture); this.env = this.envRT.texture; pm.dispose(); this.bgRT = rt; g.dispose();
    const M = this.skyM = new T.Mesh(g, mk(1)); M.frustumCulled = false; M.renderOrder = -10; this.scene.add(M); this.scene.background = null; this.scene.environment = this.env; this.scene.environmentIntensity = th.env; this.scene.fog = new T.FogExp2(0, th.fogD); this.scene.fog.color.setRGB(...th.fog, T.LinearSRGBColorSpace);
    this.suns = this.q.csm.map(([r, m], i) => { const L = new T.DirectionalLight(0xffffff, 1); L.color.setRGB(...th.sun, T.LinearSRGBColorSpace); L.position.copy(SUN).multiplyScalar(300); L.castShadow = true; const S = L.shadow; S.mapSize.set(m, m); S.camera.left = S.camera.bottom = -r; S.camera.right = S.camera.top = r; S.camera.near = 20; S.camera.far = 700; S.bias = [-.0003, -.0006, -.0012][i]; S.normalBias = [.025, .07, .2][i]; S.radius = [1.6, 1.3, 1.2][i]; S.autoUpdate = i === 0; this.scene.add(L, L.target); L.userData = { r, m }; return L; });
    this.sun = this.suns[0];
  }
  sunFollow(p, f, focus) { // cada cascada se centra delante de la cámara, ajustada a texel para que no tiemble
    this.st = (this.st || 0) + 1; const z = SUN, x = new T.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    this.suns.forEach((L, i) => { if (i && !this.boot && (this.st + i) % (i === 1 ? 2 : 7)) return; const { r, m } = L.userData, tx = 2 * r / m, c = i === 0 && focus ? focus.clone() : new T.Vector3(p.x + f.x * r * .62, p.y, p.z + f.z * r * .62); const a = Math.round(c.dot(x) / tx) * tx, b = Math.round(c.dot(y) / tx) * tx, d = c.dot(z); c.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, d); L.target.position.copy(c); L.position.copy(c).addScaledVector(z, 340); L.target.updateMatrixWorld(); L.updateMatrixWorld(); if (i) L.shadow.needsUpdate = true; });
  }
  shadowIn(m, set) { // en qué cascadas proyecta sombra cada malla
    const keep = {}; m.onBeforeShadow = (r, o, c, sc) => { const i = this.suns.findIndex(L => L.shadow.camera === sc); if (!set.includes(i)) { keep.c = m.isInstancedMesh ? m.count : m.geometry.instanceCount; if (m.isInstancedMesh) m.count = 0; else m.geometry.instanceCount = 0; keep.on = true; } else if (m.userData.n0 !== undefined) { keep.c = m.count; m.count = m.userData.n0; keep.on = true; } }; m.onAfterShadow = () => { if (keep.on) { if (m.isInstancedMesh) m.count = keep.c; else m.geometry.instanceCount = keep.c; keep.on = false; } };
  }
  // ---------------- suelo: ocho materiales escaneados mezclados por relieve
  terrainMat() {
    const nz = this.nz = X.noiseTex(), es = this.id === 'es' || this.gw || this.dr, ba = this.id === 'ba', nu = this.nu; const m = this.tm = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }); const U = { tC: { value: this.gC }, tH: { value: this.gN }, tN: { value: nz }, uC: this.cam, uLb: LOD }; if (nu) U.tP = { value: this.tPaint };
    m.defines = { STANDARD: '', [nu ? 'NU' : es ? 'ES' : ba ? 'BA' : this.t.tr ? 'TR' : 'FI']: 1 }; if (this.gw) m.defines.GW = 1; if (this.dr) m.defines.DR = 1; if (this.q.hq) m.defines.HQ = 1; if (this.q.det) m.defines.DET = 1;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#ifdef NU\nattribute vec4 aX;varying vec4 vX;\n#endif\nattribute vec4 aW;attribute vec4 aR;varying vec4 vW;varying vec4 vR;varying vec2 vUvm;varying vec3 vWPos;varying vec3 vWN;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvW=aW;vR=aR;\n#ifdef NU\nvX=aX;\n#endif\nvUvm=uv;vWN=normal;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPos=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        
#ifdef NU
varying vec4 vX;uniform sampler2D tP;
#endif
varying vec4 vW;varying vec4 vR;varying vec2 vUvm;varying vec3 vWPos;varying vec3 vWN;uniform sampler2DArray tC,tH;uniform sampler2D tN;uniform vec3 uC;uniform float uLb;vec3 gNor;float gRo;
        vec2 gx,gy;float gNr=0.;struct M{vec3 c;vec3 n;};float hash1(float p){return fract(sin(p*127.1)*43758.5);}
        // dos lecturas giradas que se alternan con ruido: rompe la repetición
        M rd(float l,vec2 u,float t,float k){M m;vec2 a=u/t;vec4 c1=textureGrad(tC,vec3(a,l),gx/t,gy/t),h1=textureGrad(tH,vec3(a,l),gx/t,gy/t);
          #ifdef HQ
          vec2 b=vec2(-u.y,u.x)/(t*1.31)+.37;vec4 c2=textureGrad(tC,vec3(b,l),vec2(-gx.y,gx.x)/(t*1.31),vec2(-gy.y,gy.x)/(t*1.31)),h2=textureGrad(tH,vec3(b,l),vec2(-gx.y,gx.x)/(t*1.31),vec2(-gy.y,gy.x)/(t*1.31));vec3 n2=h2.xyz;n2.xy=vec2(h2.y,1.-h2.x);
          float w=smoothstep(.38,.62,k+(h2.z-h1.z)*.25);m.c=mix(c1.rgb,c2.rgb,w);m.n=mix(h1.xyz,n2,w);
          #else
          m.c=c1.rgb;m.n=h1.xyz;
          #endif
          #ifdef DET
          if(gNr>.02){vec2 dx=gx*(4.3/t),dy=gy*(4.3/t);vec3 q=vec3(a.yx*4.3+.21,l);vec3 dn=textureGrad(tH,q,dx,dy).xyz;float dl=dot(textureGrad(tC,q,dx,dy).rgb,vec3(.33)),mn_=dot(textureLod(tC,q,6.).rgb,vec3(.33));m.c*=mix(1.,clamp(dl/max(mn_,.02),.45,1.7),gNr*.55);m.n.xy+=(dn.yx-.5)*gNr*.75;m.n.z=clamp(m.n.z+(dn.z-.5)*.3*gNr,0.,1.);}
          #endif
          return m;}
        void add(inout vec3 C,inout vec3 N,inout float W,inout float R,M m,float w,float ro,float ns){float k=w*(.25+m.n.z)*(.25+m.n.z);C+=m.c*k;N+=vec3((m.n.xy*2.-1.)*ns,m.n.z)*k;R+=ro*k;W+=k;}`)
        .replace('#include <map_fragment>', `
        vec2 u=vUvm;gx=dFdx(u)*uLb;gy=dFdy(u)*uLb;float dist=distance(uC,vWPos);gNr=1.-smoothstep(3.,16.,dist);vec4 n1=texture2D(tN,u/64.),n2=texture2D(tN,u/11.),n3=texture2D(tN,u/3.52);float det=1.-smoothstep(30.,190.,dist);
        float hw=vR.y,ad=abs(vR.x),isS=step(hw,90.)*step(.1,hw),e=ad-hw+(n2.g-.5)*EDG+(n3.b-.5)*.35;float s=vR.z;
        vec3 C=vec3(0.),N=vec3(0.);float W=0.,R=0.,gP=0.;
#ifdef NU
e=ad-hw;float road=isS*(1.-smoothstep(-.03,.05,e+(n3.b-.5)*.10)),
#else
float road=isS*(1.-smoothstep(-.12,.22,e)),
#endif
side=smoothstep(.42,.6,vW.w+(n2.g-.5)*.3);
        #ifdef FI
        if(road>.004){ // grava: rodadas compactas y claras, centro y bordes con gravilla suelta
          float off=(n1.g-.5)*.7-clamp(vR.w*26.,-1.,1.)*.45;float rut=exp(-pow((abs(vR.x-off)-.82)/.40,2.));float loose=clamp(smoothstep(hw-1.25,hw-.35,ad)+smoothstep(.45,.0,abs(vR.x-off))*.55+(n2.r-.5)*.5-rut*.55,0.,1.);
          M a=rd(0.,u,2.2,n1.b),b=rd(1.,u,1.76,n2.b);a.c*=mix(vec3(.84,.82,.79),vec3(1.13,1.11,1.07),rut);a.c*=.84+n1.r*.32;b.c*=(.80+n1.r*.22)*mix(vec3(1.),vec3(.88,.85,.80),smoothstep(hw-1.,hw-.2,ad));float dm=smoothstep(.60,.80,n1.r);a.c*=1.-dm*.20;
          float st=texture2D(tN,vec2(vR.x*1.6,s*.02)).g;a.c*=1.+(st-.5)*.22*rut;
          add(C,N,W,R,a,road*(1.02-loose),.90-dm*.12,mix(.9,.55,rut));add(C,N,W,R,b,road*loose,.97,1.25);
        }
        if(side>.004&&road<.99){M b=rd(1.,u,2.2,n1.b);b.c*=.85+n1.r*.25;add(C,N,W,R,b,side*(1.-road),.97,1.1);}
        #elif defined(TR)
        if(road>.004){ // pista de bosque empapada: roderas hondas, barro batido con huellas y charcos
          float md=clamp(vR.w+(n1.r-.5)*.55*smoothstep(.02,.35,vR.w),0.,1.),off=(n1.g-.5)*.22;float rut=exp(-pow((abs(vR.x-off)-.88)/.36,2.));float loose=clamp(smoothstep(hw-1.25,hw-.3,ad)+smoothstep(.45,.0,abs(vR.x-off))*.5+(n2.r-.5)*.6-rut*.5,0.,1.)*(1.-md*.85);
          M a=rd(5.,u,2.4,n1.b),b=rd(1.,u,1.9,n2.b);a.c*=mix(vec3(.88,.78,.66),vec3(.47,.36,.265),md)*(.78+n1.r*.40)*mix(1.,.80,rut*md);b.c*=vec3(.74,.68,.59)*(.8+n1.r*.3);
          float lug=smoothstep(.2,.8,.5+.5*sin(s*21.+abs(abs(vR.x-off)-.88)*16.));a.c*=1.+(lug-.5)*.34*rut*md*det;
          gP=road*smoothstep(.12,.45,md)*smoothstep(.47,.56,md*.30+rut*.26+(n2.g-.5)*.42+(n1.b-.5)*.55);
          add(C,N,W,R,a,road*(1.02-loose),mix(.92,.50,md),mix(1.05,1.7,md));add(C,N,W,R,b,road*loose,.95,1.25);
        }
        if(side>.004&&road<.99){M b=rd(1.,u,2.2,n1.b);b.c*=.70+n1.r*.25;add(C,N,W,R,b,side*(1.-road),.92,1.1);}
        #elif defined(BA)
        if(road>.004){ // pista de tierra caliza: rodadas claras y duras, lomo central con piedra suelta y hierba seca
          float off=(n1.g-.5)*.9-clamp(vR.w*26.,-1.,1.)*.55;float rut=exp(-pow((abs(vR.x-off)-.92)/.46,2.));float loose=clamp(smoothstep(hw-1.5,hw-.25,ad)*.9+smoothstep(.5,.05,abs(vR.x-off))*.5+(n2.r-.5)*.8-rut*.45,0.,1.);
          M a=rd(5.,u,2.6,n1.b),b=rd(1.,u,1.9,n2.b);vec3 tn=vec3(1.30,1.10,.82);a.c=mix(a.c,vec3(dot(a.c,vec3(.33))),.25)*tn*mix(1.02,1.42,rut)*(.80+n1.r*.40);b.c*=tn*(.92+n1.r*.30);float st=texture2D(tN,vec2(vR.x*1.6,s*.02)).g;a.c*=1.+(st-.5)*.30*rut;
          add(C,N,W,R,a,road*(1.02-loose),.95,mix(1.,.6,rut));add(C,N,W,R,b,road*loose,.97,1.3);
        }
        if(side>.004&&road<.99){M b=rd(0.,u,1.76,n1.b);b.c*=.95+n1.r*.30;add(C,N,W,R,b,side*(1.-road),.85,.8);}
        float trk=smoothstep(.35,.6,1.-(vW.x+vW.y+vW.z+vW.w)+(n2.g-.5)*.3)*(1.-road);if(trk>.004){M b=rd(5.,u,2.2,n1.b);b.c*=(1.05+n1.r*.35)*vec3(1.2,1.05,.82);add(C,N,W,R,b,trk*(1.-side),.97,1.1);}
        #elif defined(NU)
        float krb=isS*step(.5,vX.y)*smoothstep(-.07,-.05,e)*(1.-smoothstep(.84,.88,e+(n3.b-.5)*.04));road*=1.-krb;
        if(road>.004){ // Nordschleife: tono y pintadas de la ortofoto, goma en la trazada, parches y losas de hormigón
          M a=rd(0.,u,1.76,n1.b);float ln_=vR.w,px=max(fwidth(vR.x),.012);float rub=exp(-pow((vR.x-ln_)/1.25,2.));float pa_=smoothstep(.63,.65,texture2D(tN,vec2(s/140.,sign(vR.x)*.21+.4)).r);
          a.c*=.80*mix(.90,1.16,smoothstep(.72,1.2,vX.x))*(.90+n1.r*.20)*mix(1.,.84,pa_);float rb=texture2D(tN,vec2(vR.x*.7,s*.004)).r;a.c*=1.-rub*(.14+.26*smoothstep(.35,.7,rb));
          float jn=smoothstep(px*1.5+.012,.004,abs(vR.x+.05+(n1.g-.5)*.12))*.28*smoothstep(.45,.6,n1.r);float cr=smoothstep(.016,.0,abs(texture2D(tN,u/7.04).g-.5))*smoothstep(.55,.72,n1.b);a.c*=1.-max(jn,cr*.28)*det;
          float pr=(s+110.)*5.,pc=floor(pr/6509.);vec2 pu=vec2((pc*128.+16.+(clamp(vR.x/hw,-1.,1.)*.5+.5)*96.)/2048.,(pr-pc*6509.+16.)/6541.);vec3 pt=textureGrad(tP,pu,dFdx(vec2(vR.x/hw*48./2048.,s*5./6541.)),dFdy(vec2(vR.x/hw*48./2048.,s*5./6541.))).rgb;pt*=pt;float pm=max(pt.r,max(pt.g,pt.b));float pk=smoothstep(.06,.22,pm+(n3.r-.5)*.16*det);
          a.c=mix(a.c,min(pt/max(pm,.02),vec3(1.))*(.30+.35*smoothstep(.1,.5,pm)),pk*(.74-.40*smoothstep(.38,.58,n3.g)*det)*(1.-rub*.35));
          float lt=vR.x/hw,cc=vX.w==0.&&vX.z==0.?0.:step(vX.z,lt)*step(lt,vX.w);if(cc>.5){float m_=(vX.w-vX.z)*hw,jl=smoothstep(.05+px,.02,abs(fract(s/4.7)-.5)*4.7),jt=smoothstep(.03+px,.012,abs((lt-(vX.z+vX.w)*.5)*hw));vec3 g_=vec3(dot(a.c,vec3(.33)));a.c=vec3(.46,.44,.40)*(.62+g_*2.6)*(.80+.34*n1.r)*(.9+.2*hash1(floor(s/4.7+.5)))*(1.-max(jl,jt)*.62);a.c*=1.-.32*smoothstep(.45,.7,rb)*exp(-pow((lt-(vX.z+vX.w)*.5)*hw/.9,2.));}
          float wear=smoothstep(.16,.42,n3.r*.55+n2.b*.45);float ln=smoothstep(.055+px*.7,.055,abs(e+.16))*(1.-step(.5,cc));a.c=mix(a.c,vec3(.60,.59,.57),ln*wear*.92);
          float dirt=smoothstep(-.35,.05,e+(n2.r-.5)*.5)*.35;a.c=mix(a.c,vec3(.16,.14,.10),dirt*(1.-ln));
          add(C,N,W,R,a,road,mix(.82,.64,rub*.8),.72);
        }
        if(krb>.004){M a=rd(0.,u,1.2,n1.b);float st=smoothstep(-.02,.02,abs(fract(s/2.4)-.5)-.25);float w_=smoothstep(.22,.55,n3.r*.5+n2.b*.5);vec3 pc=mix(vec3(.50,.035,.028),vec3(.66,.65,.62),st);a.c=mix(vec3(.30,.29,.27),pc*(.75+dot(a.c,vec3(.8))),.72+.28*w_);a.c*=1.-.35*smoothstep(.6,.85,n1.r);add(C,N,W,R,a,krb,.62,.35);}
        if(side>.004&&road+krb<.99){M b=rd(0.,u,1.76,n1.b);b.c*=.95+n1.r*.30;add(C,N,W,R,b,side*(1.-road-krb),.85,.8);}
        #else
        if(road>.004){ // asfalto viejo: bandas de rodadura pulidas, parches, juntas, gravilla en las cunetas y líneas gastadas
          M a=rd(0.,u,1.76,n1.b);float off=(n1.g-.5)*.25;float rut=exp(-pow((abs(abs(vR.x)-hw*.48-off)-.74)/.30,2.));float patch_=smoothstep(.62,.66,texture2D(tN,vec2(s/90.,sign(vR.x)*.21+.4)).r);
          a.c*=mix(1.,.80,patch_)*(.86+n1.r*.30);a.c*=mix(vec3(1.),vec3(.86,.86,.88),rut*.75);a.c*=mix(.93,1.,smoothstep(.0,.25,abs(vR.x)));
          float rb=smoothstep(.56,.72,texture2D(tN,vec2(vR.x*.55,s*.006)).r)*rut;a.c*=1.-rb*.45;
          float cr=smoothstep(.018,.0,abs(texture2D(tN,u/7.04).g-.5))*smoothstep(.5,.7,n1.b);a.c*=1.-cr*.55*det;
          float wear=smoothstep(.24,.52,n3.r*.55+n2.b*.45);float px=max(fwidth(vR.x),.012);
          float ln=0.;if(hw>2.75)ln=smoothstep(.05+px,.05,abs(ad-hw+.28));if(hw>2.95)ln=max(ln,smoothstep(.05+px,.05,ad)*step(fract(s/9.),.42));if(hw>8.)ln=0.;
#if defined(GW)||defined(DR)
ln=0.;
#endif

          a.c=mix(a.c,vec3(.50,.49,.46),ln*wear*.85);
          float dirt=clamp(smoothstep(hw-.55,hw+.05,ad+(n2.r-.5)*.8)+smoothstep(.02,.055,abs(vR.w))*smoothstep(hw-1.6,hw-.3,ad+(n2.g-.5))*.9,0.,1.);

#ifdef GW
dirt*=.30;a.c*=vec3(.92,.91,.90);
#endif
#ifdef DR
          { // hormigón claro en la salida, asfalto después y dos carriles de goma en cada calle
            float S=-vWPos.z,ln2=abs(abs(vR.x)-4.4),fr=texture2D(tN,vec2(vR.x*.9,S*.0035)).r,g_=dot(a.c,vec3(.33));float cn=smoothstep(-22.,-21.6,S)*(1.-smoothstep(200.,200.4,S));
            vec3 cc=vec3(.44,.42,.385)*(.70+g_*1.9)*(.88+.22*n1.r);float jt=smoothstep(.035+px,.012,abs(fract(S/6.1)-.5)*6.1);a.c=mix(a.c*1.15,cc*(1.-jt*.35),cn);
            float gr=exp(-pow((ln2-.78)/.42,2.)),wd_=1.-smoothstep(1.3,2.7,ln2);float amt=smoothstep(-24.,-8.,S)*mix(1.,.42,smoothstep(20.,420.,S))*(1.-smoothstep(520.,900.,S)*.7);a.c*=1.-amt*clamp(gr*(.55+.5*smoothstep(.3,.7,fr))+wd_*.30,0.,.86);
            float w_=smoothstep(-14.6,-14.2,S)*(1.-smoothstep(-9.2,-8.8,S))*(1.-smoothstep(2.6,3.4,ln2));a.c*=1.-w_*.45;rb=max(rb,w_*1.4);dirt=0.;patch_=0.;
          }
#endif
          M b=rd(1.,u,2.2,n2.b);add(C,N,W,R,a,road*(1.-dirt*.75),mix(.80,.66,max(rut*.7,rb)),.75);add(C,N,W,R,b,road*dirt*.8,.97,1.1);
        }
        if(side>.004&&road<.99){M b=rd(0.,u,1.76,n1.b);b.c*=.80+n1.r*.30;add(C,N,W,R,b,side*(1.-road),.85,.8);}
        float trk=smoothstep(.35,.6,1.-(vW.x+vW.y+vW.z+vW.w)+(n2.g-.5)*.3)*(1.-road);if(trk>.004){M b=rd(5.,u,2.2,n1.b);b.c*=(.95+n1.r*.35);add(C,N,W,R,b,trk*(1.-side),.97,1.1);}
        #endif
        
#ifdef NU
float land=(1.-road-krb)*(1.-side);
#else
float land=(1.-road)*(1.-side);
#endif

        #if defined(ES)||defined(BA)
        land*=1.-trk;
        #endif
        if(land>.004){float tot=max(.001,vW.x+vW.y+vW.z);float wf=vW.x/tot,wa=vW.y/tot,wy=vW.z/tot;float sl=1.-normalize(vWN).y;
          #ifdef NU
          float vg=isS*(1.-smoothstep(4.,9.,e+(n2.r-.5)*3.));wf*=1.-vg;wa*=1.-vg;wy=mix(wy,1.,vg);float gutter=isS*exp(-pow((e-.12-(n2.r-.5)*.35)/.24,2.));float rock=smoothstep(.40,.56,sl+(n2.g-.5)*.2);float bare=clamp(gutter*.8+smoothstep(.26,.42,sl)*.45+smoothstep(.70,.82,n1.g)*vg*.5,0.,1.);
          #elif defined(FI)||defined(TR)
          float vg=isS*(1.-smoothstep(1.4,5.5,e+(n2.r-.5)*2.6));wf*=1.-vg;wa*=1.-vg;wy=mix(wy,1.,vg);float gutter=isS*exp(-pow((e-.35-(n2.r-.5)*.6)/.55,2.));float rock=smoothstep(.34,.48,sl+(n2.g-.5)*.2);float bare=clamp(gutter*.9+smoothstep(.18,.34,sl)*.5,0.,1.);
#ifdef TR
bare=max(bare,isS*(.35+.65*vR.w)*(1.-smoothstep(.4,3.4,e+(n2.r-.5)*3.2)));
#endif
          #elif defined(GW)
          float vg=isS*(1.-smoothstep(9.,22.,e+(n2.r-.5)*3.));wf*=1.-vg;wa*=1.-vg;wy=mix(wy,1.,vg);float rock=smoothstep(.62,.8,sl+(n2.g-.5)*.2);float bare=clamp(isS*exp(-pow((e-.15-(n2.r-.5)*.4)/.30,2.))*.6+smoothstep(.40,.6,sl)*.4,0.,1.);
          #elif defined(BA)
          float vg=isS*(1.-smoothstep(1.0,4.,e+(n2.r-.5)*3.));wf*=1.-vg*.8;wa*=1.-vg;wy=mix(wy,1.,vg*.8);float rock=smoothstep(.22,.36,sl+(n2.g-.5)*.16);float bare=clamp(vg*.55+smoothstep(.06,.20,sl)*.7+smoothstep(.40,.66,n1.g*.6+n2.g*.4)*.95,0.,1.);
          #else
          float vg=isS*(1.-smoothstep(2.0,6.,e+(n2.r-.5)*3.));wf*=1.-vg*.8;wa*=1.-vg;wy=mix(wy,1.,vg*.8);float gutter=isS*exp(-pow((e-.25-(n2.r-.5)*.8)/.75,2.));float rock=smoothstep(.20,.34,sl+(n2.g-.5)*.16);float bare=clamp(gutter*1.1+smoothstep(.08,.22,sl)*.7+smoothstep(.60,.75,n1.g)*.5,0.,1.);
          #endif
          float k=land*(1.-rock);
          if(rock>.01){vec3 an=abs(vWN);vec2 ru=an.x>an.z?vWPos.zy:vWPos.xy;ru=mod(ru,704.);vec2 ox=gx,oy=gy;gx=dFdx(ru);gy=dFdy(ru);if(dot(gx,gx)+dot(gy,gy)>400.){gx=ox;gy=oy;}M a=rd(6.,ru,4.4,n1.b);a.c*=.75+n1.r*.5;add(C,N,W,R,a,land*rock,.93,1.2);gx=ox;gy=oy;}
          if(k*bare>.01){M a=rd(5.,u,2.2,n1.b);
#ifdef BA
a.c*=vec3(1.24,1.06,.80);
#endif
#ifdef TR
a.c*=vec3(.62,.50,.39);
#endif
a.c*=.85+n2.r*.3;add(C,N,W,R,a,k*bare,.96,1.);}
          k*=1.-bare*.85;
          if(k*wf>.01){M a=rd(3.,u,3.52,n1.b);a.c*=.70+n1.r*.6;add(C,N,W,R,a,k*wf,.95,1.);}
          if(k*wa>.01){M a=rd(4.,u,4.4,n1.b);
            #if defined(FI)||defined(NU)||defined(TR)
            float rows=.5+.5*sin(u.x*4.2+n1.g*3.);a.c*=mix(vec3(1.05,1.,.75),vec3(1.7,1.35,.8),smoothstep(.4,.62,n1.r))*(.9+rows*.14*det);
            #else
            float rows=.5+.5*sin(u.x*3.9+n1.g*2.);a.c*=(.85+n1.r*.4)*(.88+rows*.18*det);
            #endif
            add(C,N,W,R,a,k*wa,.96,1.);}
          if(k*wy>.01){float mx=smoothstep(.40,.62,n1.r*.6+n2.g*.4);M a=rd(GL,u,2.2,n1.b);M b=rd(7.,u,3.52,n2.b);
#ifdef GW
mx*=.35;a.c*=vec3(.62,.80,.50);b.c*=vec3(.8,1.05,.62);if(isS>.5)a.c*=1.+.10*(step(.5,fract(e/3.6))-.5)*step(1.,e)*step(e,20.);
#endif

#ifdef BA
mx=max(mx,.86);b.c*=vec3(1.16,1.04,.80);
#endif
a.c*=.82+n1.g*.36;b.c*=.82+n1.g*.36;add(C,N,W,R,a,k*wy*(1.02-mx),.95,1.);add(C,N,W,R,b,k*wy*mx,.95,1.);}
        }
        #ifdef NU
        if(land>.5)C*=vec3(.90,1.06,.80);
        #endif
        C/=max(W,1e-4);N/=max(W,1e-4);gRo=R/max(W,1e-4);gNor=vec3(N.xy*det,1.);diffuseColor.rgb=C*mix(1.,.72+.42*N.z,det);
#ifdef TR
diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.86,.88,.84),vec3(.050,.040,.028),gP*.86);gRo=mix(gRo*.92,.06,gP);gNor.xy*=1.-gP*.94;
#endif
`.replace('EDG', this.gw || this.dr ? '.10' : es ? '.35' : '.95').replace('GL,', this.gw ? '4.,' : '2.,'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRo,.05,1.);')
        .replace('#include <normal_fragment_maps>', `{vec3 wn=normalize(vWN);vec3 p=normalize(vec3(wn.x+gNor.x*.85,wn.y,wn.z+gNor.y*.85));normal=normalize((viewMatrix*vec4(p,0.)).xyz);}`);
    };
  }
  // malla de carretera y márgenes por trozos de 128 m
  strip(k) {
    if (this.nu) return this.stripNU(k); const t = this.t, S = 64, i0 = k * S, i1 = Math.min(t.n - 1, i0 + S); if (i0 >= t.n - 1) return null; const off = [0, .45, .88, 1.3, 1.9, -1, -.4, 0, .3, .6, 1.0, 1.4, 1.9, 2.4, 3, 3.8, 5, 7, 10, 14, 19, 26, 37], base = 5;
    const cols = []; for (let j = off.length - 1; j >= 0; j--) cols.push([-1, j]); for (let j = 1; j < off.length; j++) cols.push([1, j]); const C = cols.length, rows = i1 - i0 + 1, P = new Float32Array(C * rows * 3), N = new Float32Array(C * rows * 3), U = new Float32Array(C * rows * 2), W = new Float32Array(C * rows * 4), R = new Float32Array(C * rows * 4);
    const ox = t.X[i0], oz = t.Z[i0], bx = Math.floor(ox / 704) * 704, bz = Math.floor(oz / 704) * 704; let q = 0; const o = {}, s0 = Math.floor((i0 * 2 - t.pre) / 90) * 90;
    for (let i = i0; i <= i1; i++) for (const [s, j] of cols) {
      const hw = t.HW[i], lim = s > 0 ? t.LR[i] : t.LL[i]; let d = s * (j < base ? off[j] : Math.min(hw + off[j], Math.max(hw, lim))); const x = t.X[i] - t.TZ[i] * d, z = t.Z[i] + t.TX[i] * d; t.locate(x, z, i, o); const h = t.profile(o, x, z, false), e = .35, hx = t.heightAt(x + e, z, o.i, false), hz = t.heightAt(x, z + e, o.i, false), l = 1 / Math.hypot((h - hx) / e, 1, (h - hz) / e);
      P[q * 3] = x - ox; P[q * 3 + 1] = h; P[q * 3 + 2] = z - oz; N[q * 3] = (h - hx) / e * l; N[q * 3 + 1] = l; N[q * 3 + 2] = (h - hz) / e * l; U[q * 2] = x - bx; U[q * 2 + 1] = z - bz; this.weights(x, z, W, q * 4); R[q * 4] = Math.abs(o.i - i) < 3 ? d : o.d; R[q * 4 + 1] = hw; R[q * 4 + 2] = i * 2 - t.pre - s0; R[q * 4 + 3] = t.tr ? t.MD[i] : t.KS[i]; q++;
    }
    const I = []; for (let r = 0; r < rows - 1; r++) { if (t.skip && t.skip[i0 + r]) continue; for (let c = 0; c < C - 1; c++) { const a = r * C + c, b = a + 1, d = a + C, e = d + 1; I.push(a, b, d, b, e, d); } }
    return this.tmesh(P, N, U, W, R, I, ox, oz);
  }
  tmesh(P, N, U, W, R, I, ox, oz, X4) { const g = new T.BufferGeometry(); if (this.nu) g.setAttribute('aX', new T.BufferAttribute(X4 || new Float32Array(P.length / 3 * 4), 4)); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('aW', new T.BufferAttribute(W, 4)); g.setAttribute('aR', new T.BufferAttribute(R, 4)); g.setIndex(I); const m = new T.Mesh(g, this.tm); m.position.set(ox, 0, oz); m.receiveShadow = true; m.castShadow = t_es(this); m.matrixAutoUpdate = false; m.updateMatrix(); return m; }
  weights(x, z, W, q) { // pesos de suelo suavizados
    const t = this.t; let f = 0, a = 0, y = 0, r = 0; for (const [dx, dz] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) { const m = t.maskAt(x + dx, z + dz); if (m === 11) { if (t.tr) r++; continue; } if (m === 1 || m === 8) a++; else if (m === 3 || m === 5 || m === 4 || m === 9 || this.clear(x + dx, z + dz)) y++; else if (m === 6 || m === 10) { if (this.nu && this.onTrack(x + dx, z + dz)) y++; else r++; } else f++; } W[q] = f / 5; W[q + 1] = a / 5; W[q + 2] = y / 5; W[q + 3] = !t.es && !t.ba && t.flatAt(x, z) > .3 && t.maskAt(x, z) !== 3 ? Math.max(r / 5, t.flatAt(x, z)) : r / 5;
  }
  clear(x, z) { // claros del bosque y jardines junto a las casas
    if (!this.nu && !this.gw && noise2(x / 190 + 31, z / 190 + 7) > .80) return true; const L = this.houseCells && this.houseCells.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (L) for (const b of L) if ((b[0] - x) ** 2 + (b[1] - z) ** 2 < b[2]) return true; return false;
  }
  grid(cx, cz) {
    const S = 200, n = 20, t = this.t, ox = cx * S, oz = cz * S, C = n + 1, P = new Float32Array(C * C * 3), N = new Float32Array(C * C * 3), U = new Float32Array(C * C * 2), W = new Float32Array(C * C * 4), R = new Float32Array(C * C * 4); const bx = Math.floor(ox / 704) * 704, bz = Math.floor(oz / 704) * 704; let q = 0, o = {};
    const g_ = t.g, sx = ((g_.x0 % 10) + 10) % 10, sz = ((-g_.y0 % 10) + 10) % 10;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = ox + i * 10 + sx, z = oz + j * 10 + sz; t.locate(x, z, -1, o); const w = o.i < 0 ? 0 : t.lerp(t.HW, o), e = Math.abs(o.d) - w; let h = t.groundH(x, z); const e2 = 10, l = 1 / Math.hypot(t.groundH(x - e2, z) - t.groundH(x + e2, z), 20, t.groundH(x, z - e2) - t.groundH(x, z + e2)); N[q * 3] = (t.groundH(x - e2, z) - t.groundH(x + e2, z)) * l; N[q * 3 + 1] = 20 * l; N[q * 3 + 2] = (t.groundH(x, z - e2) - t.groundH(x, z + e2)) * l; if (o.i >= 0 && e < 27) h = Math.min(h, t.lerp(t.H, o) + (t.HB ? -t.HB[o.i] : 0)) - 3.5; else if (e < 40) h -= .06; P[q * 3] = i * 10 + sx; P[q * 3 + 1] = h; P[q * 3 + 2] = j * 10 + sz; U[q * 2] = x - bx; U[q * 2 + 1] = z - bz; this.weights(x, z, W, q * 4); R[q * 4] = 99; R[q * 4 + 1] = 0; q++; }
    const I = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const a = r * C + c, b = a + 1, d = a + C, e = d + 1; I.push(a, d, b, b, d, e); } return this.tmesh(P, N, U, W, R, I, ox, oz);
  }
  far() { // relieve lejano con dosel de bosque; se descarta cerca de la cámara
    const t = this.t, G = t.g, st = 4, w = Math.floor(G.w / st), h = Math.floor(G.h / st), P = new Float32Array(w * h * 3), C = new Float32Array(w * h * 3), th = this.th, es = this.esL, ba = this.baL; let q = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = G.x0 + i * st * 10, z = -(G.y0 + j * st * 10), m = t.maskAt(x, z), forest = (m === 0) && !this.clear(x, z); let y = t.groundH(x, z) + (forest ? th.canopyH + noise2(x / 60, z / 60) * 5 : es ? .5 : -.6); P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; const n = noise2(x / 140, z / 140), k = noise2(x / 45 + 9, z / 45), a = th.canopy[0], b = th.canopy[1]; const c = forest ? a.map((v, r) => v + b[r] * (n * .7 + k * .5 - .3)) : m === 2 ? [.05, .09, .12] : ba ? (m === 1 ? [.27, .205 + n * .03, .10] : [.20 + n * .04, .165 + n * .03, .085]) : es ? (m === 1 || m === 8 ? [.20, .15 + n * .03, .075] : [.10, .10, .045]) : m === 1 ? [.20, .19, .06] : [.085, .10, .035]; C.set(c, q * 3); q++; }
    const I = []; for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; I.push(a, b, d, b, e, d); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.onBeforeCompile = s => { s.uniforms.uC = this.cam; s.uniforms.tN = { value: this.nz }; s.uniforms.uF = { value: this.q.trees }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPos=transformed;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;uniform vec3 uC;uniform sampler2D tN;uniform float uF;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat dd=distance(uC.xz,vWPos.xz);if(dd<uF-90.)discard;float a=texture2D(tN,vWPos.xz/150.).b,b=texture2D(tN,vWPos.zx/47.).b;float c_=texture2D(tN,vWPos.xz/21.).b,d_=texture2D(tN,vWPos.zx/620.).b;float ff=1.-smoothstep(1500.,5200.,dd);diffuseColor.rgb*=(.35+a*.6+b*.75)*mix(1.,mix(.42,1.42,smoothstep(.36,.62,c_)),ff*.85);diffuseColor.rgb*=mix(vec3(.80,.90,.72),vec3(1.22,1.08,.98),smoothstep(.35,.65,d_));'); };
    this.farM = new T.Mesh(g, m); this.farM.frustumCulled = false; this.scene.add(this.farM);
  }
  lakes() {
    const t = this.t, n = this.wn = X.waterN(); const m = this.wm = new T.MeshStandardMaterial({ color: this.id === 'tr' ? 0x3a2a18 : this.id === 'es' ? 0x0f3a3c : 0x0c2630, roughness: .06, metalness: 0, normalMap: n, normalScale: new T.Vector2(.20, .20), envMap: this.env, envMapIntensity: this.th.env * (this.id === 'es' ? .42 : this.id === 'tr' ? .55 : .8) });
    m.onBeforeCompile = s => { s.uniforms.uT = this.time; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <normal_fragment_maps>', 'vec2 wu=vNormalMapUv;float wd=length(vViewPosition);vec3 w1=texture2D(normalMap,wu+vec2(uT*.012,uT*.02)).xyz*2.-1.,w2=texture2D(normalMap,wu*.23-vec2(uT*.006,uT*.004)).xyz*2.-1.;vec2 ws=(w1.xy*.6+w2.xy)*normalScale*(1.-smoothstep(100.,1600.,wd)*.7);normal=normalize((viewMatrix*vec4(normalize(vec3(ws.x,1.,ws.y)),0.)).xyz);'); };
    for (const l of t.d.lakes) { const R = l.p.map(p => { const o = []; for (let i = 0; i < p.length - 2; i += 2) o.push(new T.Vector2(p[i], p[i + 1])); return o; }); const all = R.flat(), f = T.ShapeUtils.triangulateShape(R[0], R.slice(1)); const cx = all[0].x, cz = -all[0].y; const g = new T.BufferGeometry(), P = [], U = [], N = []; for (const v of all) { P.push(v.x - cx, 0, -v.y - cz); N.push(0, 1, 0); U.push((v.x - cx) / 14, (v.y + cz) / 14); } const I = []; for (const [a, b, c] of f) { const A = all[a], B = all[b], D = all[c], s = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x); s > 0 ? I.push(a, b, c) : I.push(a, c, b); } g.setAttribute('position', F32(P, 3)); g.setAttribute('normal', F32(N, 3)); g.setAttribute('uv', F32(U, 2)); g.setIndex(I); const M = new T.Mesh(g, m); M.position.set(cx, l.l, cz); M.receiveShadow = true; this.scene.add(M); }
  }
  // ---------------- árboles: modelos escaneados reducidos a tarjetas de ramas y, de lejos, a ocho fotos por especie
  treeAssets() {
    const Q = this.q, th = this.th, self = this; this.treeMesh = []; this.treeNear = []; this.tree = [];
    const vPars = '#include <common>\nattribute float aK;varying float vK,vDs;varying vec2 vTu;varying vec3 vOp,vOn;uniform float uT;uniform vec3 uC;', vBody = `
      vK=aK;vTu=uv;vOp=position;vOn=normal;
      #ifdef USE_INSTANCING
      {vec3 ip=instanceMatrix[3].xyz;vDs=distance(ip.xz,uC.xz);float sw=max(0.,position.y-1.)*.0032;transformed.x+=sin(uT*1.3+ip.x*.3+position.y*.35)*sw;transformed.z+=cos(uT*1.05+ip.z*.4+position.x)*sw;if(aK>.5)transformed+=vec3(sin(uT*3.1+position.x*2.+ip.x),sin(uT*2.7+position.z*2.),cos(uT*3.4+position.y*2.))*.016;}
      #endif`;
    const fPars = `precision highp sampler2DArray;varying float vK,vDs;varying vec2 vTu;varying vec3 vOp,vOn;uniform sampler2D tA;uniform sampler2DArray tB;uniform float uL,uN;uniform vec2 uCe;${DTH}${MIPA}`;
    const fSam = main => `vec4 tx;if(vK>.5){tx=texture2D(tA,vTu);tx.a=min(1.,tx.a*(1.+mipA(vTu,vec2(textureSize(tA,0)))*.28));}else{vec3 tn=normalize(vOn);vec2 tg=normalize(vec2(-tn.z,tn.x)+1e-4);tx=vec4(texture(tB,vec3(dot(vOp.xz,tg)*.9,vOp.y*.45,uL)).rgb*mix(.55,1.,smoothstep(0.,1.2,vOp.y)),1.);}`;
    this.TR.forEach(({ j, t }, k) => {
      const P = [], N = [], U = [], K = [], I = [], nT = j.tv.length / 3; P.push(...j.tv); N.push(...j.tn); I.push(...j.tf); for (let i = 0; i < nT; i++) { U.push(0, 0); K.push(0); }
      const cw = j.px / j.AW, chh = j.px / j.AH, H = j.H; j.cards.forEach((c, i) => { const b = P.length / 3, r = Math.floor(i / j.cols), q = i % j.cols, m = c.slice(9), dn = [m[0] * 1.2, (m[1] / H - .35) * j.R * .9 + .35, m[2] * 1.2]; for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 1, 2].map(z => c[z] + c[3 + z] * a + c[6 + z] * e); P.push(...p); let n = [0, 1, 2].map(z => dn[z] * .8 + (p[z] - m[z]) * .7); const l = Math.hypot(...n) || 1; N.push(...n.map(v => v / l)); U.push((q + (a * .485 + .5)) * cw, (r + (.5 - e * .485)) * chh); K.push(1); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const g = new T.BufferGeometry(); g.setAttribute('position', F32(P, 3)); g.setAttribute('normal', F32(N, 3)); g.setAttribute('uv', F32(U, 2)); g.setAttribute('aK', F32(K, 1)); g.setIndex(I);
      const gL = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'aK']) gL.setAttribute(k, g.attributes[k]); gL.setIndex([...mainLimbs(j, 280), ...I.slice(j.tf.length)]);
      const U_ = { uT: this.time, uC: this.cam, tA: { value: t }, tB: { value: this.tBark }, uL: { value: th.bark[k] }, uCe: { value: new T.Vector2(cw, chh) }, uN: this.near3D, uFr: FR };
      const m = new T.MeshStandardMaterial({ roughness: .78, side: T.DoubleSide, alphaTest: .4, alphaToCoverage: Q.msaa > 0 }); m.defines = { STANDARD: '', TREE: 1 }; if (Q.det) m.defines.FINE = 1;
      m.onBeforeCompile = s => { Object.assign(s.uniforms, U_); s.vertexShader = s.vertexShader.replace('#include <common>', vPars).replace('#include <begin_vertex>', '#include <begin_vertex>' + vBody); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fPars).replace('#include <map_fragment>', `if(dth(gl_FragCoord.xy)<smoothstep(uN-14.,uN,vDs))discard;${fSam(1)}
        #ifdef FINE
        vec2 tdx=dFdx(vTu)*2.7,tdy=dFdy(vTu)*2.7;if(vK>.5&&vDs<44.){vec2 q=vTu/uCe,c0=floor(q),f=(q-c0)*2.7+vec2(.31,.17);float s=1.-smoothstep(12.,44.,vDs);vec4 t2=textureGrad(tA,(c0+.03+.94*fract(f))*uCe,tdx,tdy);tx.a*=mix(1.,smoothstep(.12,.55,t2.a),s*.82);tx.rgb=mix(tx.rgb,tx.rgb*.62+t2.rgb*.42,s*.75);}
        #endif
        if(vK>.5)tx.a=cutA(tx.a,.4,dth(gl_FragCoord.xy+17.));diffuseColor*=tx;`).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);if(vK<.5&&!gl_FrontFacing)normal=-normal;vec3 nonPerturbedNormal=normal;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK>.5?.72:.95;').replace('#include <lights_fragment_end>', LEAF('vK>.5')); };
      const d = new T.MeshDepthMaterial({ side: T.DoubleSide, alphaTest: .4 }); d.onBeforeCompile = s => { Object.assign(s.uniforms, U_); s.vertexShader = s.vertexShader.replace('#include <common>', vPars).replace('#include <begin_vertex>', '#include <begin_vertex>' + vBody); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fPars).replace('#include <map_fragment>', 'if(vK>.5&&texture2D(tA,vTu).a<.4)discard;'); };
      [g, gL].forEach((ge, l) => { const M = new T.InstancedMesh(ge, m, l ? Q.n3d : 110); M.customDepthMaterial = d; M.castShadow = M.receiveShadow = true; M.frustumCulled = false; M.count = 0; M.instanceMatrix.setUsage(T.DynamicDrawUsage); this.shadowIn(M, [0]); this.scene.add(M); (l ? this.treeMesh : this.treeNear).push(M); }); this.tree.push({ H: j.H, R: j.R, ih: j.ih });
    });
    // impostores: tarjeta hacia la cámara, con la foto de la dirección más cercana; en el mapa de sombras miran al sol
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('normal', q.attributes.normal); g.setAttribute('uv', q.attributes.uv); const N = Q.nbb; this.bbP = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.bbT = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); this.bbP.setUsage(T.DynamicDrawUsage); this.bbT.setUsage(T.DynamicDrawUsage); g.setAttribute('aP', this.bbP); g.setAttribute('aT', this.bbT);
    const sz = this.tree.map(t => new T.Vector2(t.R, t.ih)), Ub = { uC: this.cam, uN: this.near3D, uF: { value: Q.trees }, tI: { value: this.tImp }, uSz: { value: sz }, uSun: { value: SUN }, uFr: FR }, NS = sz.length;
    const bv = (shadow) => `
      vec2 bd=${shadow ? 'uSun.xz' : 'uC.xz-aP.xz'};float bl=max(length(bd),.01);bd/=bl;vDs=${shadow ? '999.' : 'bl'};int bk=int(aT.x+.5);vec2 bs=uSz[bk]*aP.w;vec3 brt=vec3(bd.y,0.,-bd.x);
      float ba=atan(bd.x,bd.y)-aT.z;float bn=ba/6.2831853*8.;float bf=fract(bn);bn=floor(bn)+step(${shadow ? '.5' : 'fract(aT.y*77.7+bf*0.)*.6+.2'},bf);bn=mod(bn+16.,8.);
      vI=vec3((bn+uv.x)/8.,1.-uv.y,aT.x);vBx=vec2(uv.x*2.-1.,uv.y);vTn=aT.y;
      transformed=aP.xyz+brt*position.x*2.*bs.x+vec3(0.,uv.y*bs.y,0.)${shadow ? '' : ''};`;
    const bp = '#include <common>\nattribute vec4 aP;attribute vec3 aT;varying vec3 vI;varying vec2 vBx;varying float vDs,vTn;uniform vec3 uC,uSun;uniform vec2 uSz[' + NS + '];', bfp = `#include <common>\nprecision highp sampler2DArray;varying vec3 vI;varying vec2 vBx;varying float vDs,vTn;uniform sampler2DArray tI;uniform float uN,uF;${DTH}${MIPA}`;
    const m = new T.MeshStandardMaterial({ roughness: .8, side: T.DoubleSide, alphaTest: .4, alphaToCoverage: Q.msaa > 0 }); m.defines = { STANDARD: '', TREE: 1 };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, Ub); s.vertexShader = s.vertexShader.replace('#include <common>', bp).replace('#include <beginnormal_vertex>', `vec2 nd=normalize(uC.xz-aP.xz+1e-3);vec3 nr=vec3(nd.y,0.,-nd.x);float nx=uv.x*2.-1.;vec3 objectNormal=normalize(nr*nx*.62+vec3(nd.x,0.,nd.y)*.55+vec3(0.,.35+uv.y*.75,0.));`).replace('#include <begin_vertex>', 'vec3 transformed;' + bv(false)).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#if defined(USE_SHADOWMAP)\nworldPosition.xyz+=uSun*bs.x*1.1;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', bfp).replace('#include <map_fragment>', `float dk=dth(gl_FragCoord.xy);if(dk>=smoothstep(uN-14.,uN,vDs))discard;if(dk<smoothstep(uF-60.,uF,vDs))discard;vec4 tx=texture(tI,vI);tx.a=min(1.,tx.a*(1.+mipA(vI.xy,vec2(textureSize(tI,0).xy))*.34));tx.a=cutA(tx.a,.4,dth(gl_FragCoord.xy+17.));diffuseColor=vec4(tx.rgb*vTn,tx.a);`).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', LEAF('vBx.y>.1')); };
    const d = new T.MeshDepthMaterial({ side: T.DoubleSide, alphaTest: .4 }); d.onBeforeCompile = s => { Object.assign(s.uniforms, Ub); s.vertexShader = s.vertexShader.replace('#include <common>', bp).replace('#include <begin_vertex>', 'vec3 transformed;' + bv(true)); s.fragmentShader = s.fragmentShader.replace('#include <common>', bfp).replace('#include <map_fragment>', 'if(texture(tI,vI).a<.4)discard;'); };
    const M = this.bb = new T.Mesh(g, m); M.customDepthMaterial = d; M.frustumCulled = false; M.castShadow = Q.csm.length > 1; M.receiveShadow = true; g.instanceCount = 0; this.shadowIn(M, [1, 2]); this.scene.add(M);
    const oB = M.onBeforeShadow, oA = M.onAfterShadow; let kp = 0; M.onBeforeShadow = (...a) => { kp = g.instanceCount; oB(...a); if (g.instanceCount) g.instanceCount = Math.min(kp, a[3] === this.suns[1]?.shadow.camera ? this.nS1 || 0 : this.nS2 || 0); }; M.onAfterShadow = () => { oA(); g.instanceCount = kp; };
  }
  // densidad y especie por celda de 50 m, determinista. Ocho valores por árbol: x y z escala especie tono giro distancia-al-borde
  cell(cx, cz) {
    const key = cx * 100003 + cz; let c = this.cells.get(key); if (c) return c; const t = this.t, S = 50, A = [], ox = cx * S, oz = cz * S, o = {}, th = this.th, es = this.esL, ba = this.baL; t.locate(ox + 25, oz + 25, -1, o); const dc = o.i < 0 ? 300 : Math.abs(o.d), near = dc < 110;
    const put = (x, z, k, s, tn, an, orchard, real) => { let ed = 999; if (near && real) { t.locate(x, z, -1, o); if (o.i >= 0) { ed = Math.abs(o.d) - t.lerp(t.HW, o); const rl = t.RL[o.i * 2 + (o.d > 0 ? 0 : 1)]; if (ed < Math.max(1.9, rl === 255 ? 0 : rl / 20 + .7)) return; } } else if (near) { t.locate(x, z, -1, o); if (o.i >= 0) { ed = Math.abs(o.d) - t.lerp(t.HW, o); const mg = th.bush[k] ? 2.6 + noise2(o.s / 23, o.d > 0 ? 8 : 3) * 2.5 : orchard ? 4.6 : (es ? 3.6 : 4.3) + noise2(o.s / 38, o.d > 0 ? 5 : 1) * (es ? 4.5 : 5.5); if (ed < mg) return; if (Math.abs(t.flatAt(x, z)) > .05) return; if (this.keep && this.keep(o.s, o.d, ed)) return; if (t.noTree && t.noTree(o.i, x, z)) return; } } const y = near ? t.heightAt(x, z, -1, false) : t.groundH(x, z); A.push(x, y - .08, z, s * th.scale[k], k, tn, an, ed); };
    if (this.nu && this.cellNU(cx, cz, dc, put)) { c = { x: ox + 25, z: oz + 25, a: new Float32Array(A), n: A.length / 8, m: null }; this.cells.set(key, c); return c; }
    if (es) { // olivos, avellanos y viñas en hileras
      const m0 = t.maskAt(ox + 25, oz + 25); let any = m0 === 8 || m0 === 9; if (!any) for (const [a, b] of [[4, 4], [46, 4], [4, 46], [46, 46]]) { const m = t.maskAt(ox + a, oz + b); if (m === 8 || m === 9) any = true; }
      if (any && dc < 420) for (const [code, dr, dp] of [[8, 2.9, dc < 60 ? 1.5 : dc < 160 ? 2.2 : 4.4], [9, 6, 5.5]]) { const an = .35 + noise2(cx / 9, cz / 9) * 0, ca = Math.cos(an), sa = Math.sin(an), u0 = (ox + 25) * ca + (oz + 25) * sa, v0 = -(ox + 25) * sa + (oz + 25) * ca; for (let i = Math.ceil((u0 - 36) / dp); i * dp < u0 + 36; i++) for (let j = Math.ceil((v0 - 36) / dr); j * dr < v0 + 36; j++) { const a = hash2(i * 3 + code, j * 7), b = hash2(i, j * 5 + 3), u = i * dp + (a - .5) * (code === 8 ? .2 : .7), v = j * dr + (b - .5) * (code === 8 ? .1 : .7), x = u * ca - v * sa, z = u * sa + v * ca; if (x < ox || x >= ox + S || z < oz || z >= oz + S || t.maskAt(x, z) !== code || a > .95) continue; const k = code === 8 ? 10 : noise2(x / 260 + 5, z / 260) > .52 ? 3 : 4; put(x, z, k, .8 + b * .4, .85 + a * .3, a * 6.283, true); } }
    }
    const sp = es ? (dc < 60 ? 3.4 : dc < 130 ? 4.4 : 6.4) : dc < 60 ? 3.3 : dc < 130 ? 4.6 : 7.4, n = Math.round(S / sp), st = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const hx = cx * 64 + i, hz = cz * 64 + j, a = hash2(hx, hz), b = hash2(hx + 7919, hz), e = hash2(hx, hz + 104729), x = ox + (i + .5 + (a - .5) * .9) * st, z = oz + (j + .5 + (b - .5) * .9) * st, m = t.maskAt(x, z); if (m === 1 || m === 2 || m === 3 || m === 6 || m === 7 || m > 7) continue; const cl = this.clear(x, z), tn = .80 + b * .36, an = a * 6.283; let k = 0, s = 1;
      const h2 = hash2(hx + 31, hz + 77);
      if (es) {
        const scr = m === 5 || cl; if (e > (ba ? scr ? .12 + .30 * noise2(x / 70 + 3, z / 70) : .50 : scr ? .55 : .94)) continue; const f = noise2(x / 110, z / 110), g = noise2(x / 34 + 50, z / 34);
        if (scr) k = h2 < .10 ? 2 : h2 < .18 ? 0 : h2 < .45 ? 7 : h2 < .75 ? 8 : 9; else if (f > .46) k = h2 < .50 ? 0 : h2 < .72 ? 1 : h2 < .82 ? 2 : h2 < .92 ? 7 : 8; else k = h2 < .42 ? 2 : h2 < .58 ? 0 : h2 < .66 ? 5 : h2 < .84 ? 7 : 9; if (ba) k = scr ? h2 < .05 ? 0 : h2 < .22 ? 6 : h2 < .27 ? 2 : h2 < .58 ? 7 : h2 < .84 ? 8 : 9 : h2 < .30 ? 6 : h2 < .52 ? 0 : h2 < .62 ? 1 : h2 < .74 ? 2 : 7; if (dc > 160 && k > 6) k = k === 7 ? 2 : 0; s = .62 + .62 * a * (.6 + g * .6);
      } else if (this.gw) { // hayas y robles de parque inglés: bosque cerrado arriba, ejemplares sueltos en el césped
        const park = m === 5 || m === 4; if (e > (park ? .022 : .84)) continue; const f = noise2(x / 95, z / 95), g = noise2(x / 38 + 50, z / 38); let ed = 999; if (near) { t.locate(x, z, -1, o); if (o.i >= 0) ed = Math.abs(o.d) - t.lerp(t.HW, o); } if (ed < (park ? 12 : 5)) continue; if (park && Math.hypot(x - 35, z - 60) < 125) continue;
        k = park ? (h2 < .55 ? 7 : h2 < .9 ? 6 : 3) : h2 < .46 ? 6 : h2 < .74 ? 7 : h2 < .84 ? 8 : h2 < .92 ? 4 : f > .5 ? 3 : 6; if (g > .72 && !park) k = 8; if (ed < 8 && h2 > .6) k = h2 < .8 ? 8 : 9; if (dc > 160 && k > 7) k = 6; s = park ? 1.05 + a * .4 : clamp((.72 + .5 * noise2(x / 120 + 80, z / 120 + 20)) * (.78 + a * .5), .55, 1.35); if (k > 8) s = .7 + a * .5;
      } else if (t.tr) { // hayas, robles y carpes con avellano debajo; abetos sueltos
        if (m === 5 || cl ? e > .09 : e > .90) continue; const f = noise2(x / 95, z / 95), g = noise2(x / 38 + 50, z / 38); let ed = 999; if (near) { t.locate(x, z, -1, o); if (o.i >= 0) ed = Math.abs(o.d) - t.lerp(t.HW, o); }
        k = h2 < .52 ? 6 : h2 < .78 ? 7 : h2 < .86 ? 4 : f > .55 ? (h2 < .94 ? 0 : 1) : 6; if (g > .70 || m === 5 && h2 > .5) k = h2 < .75 ? 8 : 4; if (ed < 9 && h2 > .52 && h2 < .80) k = h2 < .62 ? 8 : h2 < .72 ? 9 : 10; if (dc > 160 && k > 7) k = 6; s = clamp((.66 + .5 * noise2(x / 120 + 80, z / 120 + 20)) * (.72 + a * .56), .45, 1.3); if (ed < 7 && k < 8) s *= .85; if (k > 8) s = .7 + a * .6;
      } else {
        if (m === 5 || cl ? e > .05 : m === 4 ? e > .4 : e > .93) continue; const f = noise2(x / 85, z / 85), g = noise2(x / 38 + 50, z / 38); let ed = 999; if (near) { t.locate(x, z, -1, o); if (o.i >= 0) ed = Math.abs(o.d) - t.lerp(t.HW, o); } const edge = ed < 14 ? .17 : 0;
        k = f < .42 ? (h2 < .76 ? (h2 < .42 ? 0 : 1) : 3) : (h2 < .72 ? 3 : h2 < .86 ? 0 : 1); if (g + edge > .72 || e < .07 + edge * .8) k = b < .55 ? 4 : 5; if (h2 > .93) k = 2; if (h2 < .02) k = 6; if (ed < 9 && h2 > .55 && h2 < .80) k = h2 < .70 ? 7 : 8; if (dc > 160 && k > 6) k = 4; const age = .60 + .5 * noise2(x / 120 + 80, z / 120 + 20); s = clamp(age * (.68 + a * .62), .42, 1.3); if (ed < 7 && k < 7) s *= .82; if (k === 2) s = .5 + a * .7; if (k > 6) s = .7 + a * .6;
      }
      put(x, z, k, s, tn, an);
    }
    c = { x: ox + 25, z: oz + 25, a: new Float32Array(A), n: A.length / 8, m: null }; this.cells.set(key, c); return c;
  }
  refillTrees(p) {
    const R = this.q.trees, S = 50, n3 = this.near3D.value + 26, P = this.bbP.array, U = this.bbT.array; let nb = 0; const r0 = this.suns[0].userData.r * 1.65 + 16, cnt = this.TR.map(() => 0), cn = this.TR.map(() => 0), nF = this.q.full * this.q.full, MAX = this.q.nbb, M3 = this.q.n3d; const cx = Math.floor(p.x / S), cz = Math.floor(p.z / S), rr = Math.ceil(R / S); this.nS1 = this.nS2 = 0; const c1 = (this.suns[1]?.userData.r || 0) * 1.7 + 40, c2 = (this.suns[2]?.userData.r || 0) * 1.7 + 60;
    if (!this.rings || this.ringsR !== rr) { this.ringsR = rr; this.rings = []; for (let i = -rr; i <= rr; i++) for (let j = -rr; j <= rr; j++) { const d = Math.hypot(i, j); if (d <= rr) this.rings.push([i, j, d]); } this.rings.sort((a, b) => a[2] - b[2]); }
    let budget = this.boot ? 1e9 : 12;
    for (const [i, j, d] of this.rings) { const key = (cx + i) * 100003 + cz + j; let c = this.cells.get(key); if (!c) { if (budget-- <= 0) continue; c = this.cell(cx + i, cz + j); } const a = c.a, near = Math.hypot(c.x - p.x, c.z - p.z) < n3 + 36; if (d * S < r0 + 50) { this.treeMesh.forEach((q, k) => { q.userData.n0 = cnt[k]; }); this.treeNear.forEach((q, k) => { q.userData.n0 = cn[k]; }); }
      if (!c.bp) { c.bp = new Float32Array(c.n * 4); c.bt = new Float32Array(c.n * 3); for (let q = 0; q < c.n; q++) { c.bp.set([a[q * 8], a[q * 8 + 1], a[q * 8 + 2], a[q * 8 + 3]], q * 4); c.bt.set([a[q * 8 + 4], a[q * 8 + 5], a[q * 8 + 6]], q * 3); } }
      if (nb + c.n < MAX) { P.set(c.bp, nb * 4); U.set(c.bt, nb * 3); nb += c.n; if (d * S < c1) this.nS1 = nb; if (d * S < c2) this.nS2 = nb; }
      if (near) { if (!c.m) { c.m = new Float32Array(c.n * 16); for (let q = 0; q < c.n; q++) { const s = a[q * 8 + 3], an = a[q * 8 + 6], C = Math.cos(an) * s, Z = Math.sin(an) * s; c.m.set([C, 0, -Z, 0, 0, s, 0, 0, Z, 0, C, 0, a[q * 8], a[q * 8 + 1], a[q * 8 + 2], 1], q * 16); } }
        for (let q = 0; q < c.n; q++) { const dx = a[q * 8] - p.x, dz = a[q * 8 + 2] - p.z; const d2 = dx * dx + dz * dz; if (d2 > n3 * n3) continue; const k = a[q * 8 + 4], nr = d2 < nF && cn[k] < 110; if (!nr && cnt[k] >= M3) continue; const o = (nr ? cn : cnt)[k]++ * 16, m0 = (nr ? this.treeNear : this.treeMesh)[k].instanceMatrix.array; for (let w = 0; w < 16; w++) m0[o + w] = c.m[q * 16 + w]; } }
    }
    this.bb.geometry.instanceCount = nb; for (const [A, k] of [[this.bbP, 4], [this.bbT, 3]]) { A.clearUpdateRanges(); A.addUpdateRange(0, nb * k); A.needsUpdate = true; } for (const [L, c] of [[this.treeMesh, cnt], [this.treeNear, cn]]) L.forEach((q, k) => { q.count = c[k]; q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, c[k] * 16); q.instanceMatrix.needsUpdate = true; });
    if (this.cells.size > 4200) for (const [k, c] of this.cells) if (Math.hypot(c.x - p.x, c.z - p.z) > R + 500) this.cells.delete(k);
    this.stat = { bb: nb, n3: cnt };
  }
  undergrowth() { // hierba, flores, matas y piedras
    const Q = this.q, g = new T.InstancedBufferGeometry(), P = [], N = [], U = [], I = [], es = this.esL, ba = this.baL; const pl = [0, 1.45]; for (const a of pl) { const c = Math.cos(a) * .5, s = Math.sin(a) * .5, b = P.length / 3; for (const [q, h] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(c * q, h, s * q); N.push(0, 1, 0); U.push(q * .5 + .5, h); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', F32(P, 3)); g.setAttribute('normal', F32(N, 3)); g.setAttribute('uv', F32(U, 2)); g.setIndex(I); const MAX = Q.grass; this.gA = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.gB = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.gA.setUsage(T.DynamicDrawUsage); this.gB.setUsage(T.DynamicDrawUsage); g.setAttribute('aG', this.gA); g.setAttribute('aH', this.gB); g.instanceCount = 0;
    const m = new T.MeshStandardMaterial({ roughness: .85, side: T.DoubleSide, alphaTest: .38, alphaToCoverage: Q.msaa > 0 }); m.defines = { STANDARD: '', TREE: 1 }; const Ug = { uT: this.time, uC: this.cam, uG: { value: Q.grassR }, tA: { value: this.tGr }, uFr: FR };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, Ug); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aG,aH;uniform float uT,uG;uniform vec3 uC;varying float vH,vTn;varying vec2 vTu;').replace('#include <begin_vertex>', `float gd=distance(aG.xz,uC.xz)/uG;float fd=1.-smoothstep(.78,1.,gd);float ca=cos(aH.y),sa=sin(aH.y);vec3 transformed=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca);transformed.xz*=1.15*aG.w;transformed.y=transformed.y*.68*aH.w*aG.w*fd-.03;float wv=position.y*aH.w;transformed.xz+=wv*vec2(sin(uT*2.1+aG.x*.7+aG.z*.2),cos(uT*1.7+aG.z*.6))*.055;transformed+=aG.xyz;vH=position.y;vTn=aH.z;float ti=aH.x;vTu=vec2((mod(ti,4.)+uv.x)/4.,(floor(ti/4.)+1.-uv.y)/2.);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vH,vTn;varying vec2 vTu;uniform sampler2D tA;${DTH}${MIPA}`).replace('#include <map_fragment>', 'vec4 tx=texture2D(tA,vTu);tx.a=min(1.,tx.a*(1.+mipA(vTu,vec2(textureSize(tA,0)))*.3));tx.a=cutA(tx.a,.38,dth(gl_FragCoord.xy));diffuseColor=vec4(tx.rgb*vTn,tx.a);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', LEAF('true')); };
    const M = this.gM = new T.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; this.scene.add(M);
    // rocas escaneadas, con la textura de roca del tramo en triplanar
    const rm = this.rockMat = new T.MeshStandardMaterial({ roughness: .93 }); rm.onBeforeCompile = s => { s.uniforms.tC = { value: this.gC }; s.uniforms.tH = { value: this.gN }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp,vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRn=normal;\n#ifdef USE_INSTANCING\nvRp=position*length(instanceMatrix[0].xyz)+instanceMatrix[3].xyz*.37;\n#else\nvRp=position;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;varying vec3 vRp,vRn;uniform sampler2DArray tC,tH;').replace('#include <map_fragment>', `vec3 w=pow(abs(normalize(vRn)),vec3(4.));w/=w.x+w.y+w.z;float L=6.;vec3 q=vRp*.55;diffuseColor.rgb=texture(tC,vec3(q.zy,L)).rgb*w.x+texture(tC,vec3(q.xz,L)).rgb*w.y+texture(tC,vec3(q.xy,L)).rgb*w.z;vec3 hn=texture(tH,vec3(q.zy,L)).xyz*w.x+texture(tH,vec3(q.xz,L)).xyz*w.y+texture(tH,vec3(q.xy,L)).xyz*w.z;diffuseColor.rgb*=.7+.5*hn.z;`).replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vec3(hn.xy*2.-1.,0.)*.6);'); };
    this.rocks = this.jRock.map(j => { const g = new T.BufferGeometry(); g.setAttribute('position', F32(j.p, 3)); g.setAttribute('normal', F32(j.n, 3)); g.setIndex(j.i); const m = new T.InstancedMesh(g, rm, 160); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.scene.add(m); return m; }); this.ucells = new Map();
  }
  ucell(cx, cz) {
    const k = cx * 100003 + cz; let c = this.ucells.get(k); if (c) return c; const S = 12, t = this.t, o = {}, A = [], R = [], es = this.esL, ba = this.baL, D = this.q.gd; t.locate((cx + .5) * S, (cz + .5) * S, -1, o);
    if (o.i >= 0 && Math.abs(o.d) < 60) for (let q = 0; q < D; q++) {
      const a = hash2(cx * 97 + q, cz * 89 + 3), b = hash2(cx * 97 + 5, cz * 89 + q + 500), e = hash2(cx * 31 + q, cz * 57 + q * 3), f = hash2(cx * 11 + q * 7, cz * 5 + 77), x = (cx + a) * S, z = (cz + b) * S; t.locate(x, z, -1, o); if (o.i < 0) continue; const ed = Math.abs(o.d) - t.lerp(t.HW, o); if (ed < .1 || (q > D * .55 && ed > 8)) continue; if (t.noGrass && t.noGrass(o.i, x, z, ed)) continue; if (this.nu && ed < 1 && t.KB[o.i * 2 + (o.d > 0 ? 0 : 1)]) continue; const m = t.maskAt(x, z); if (m === 2 || ((m === 6 || m > 9) && t.flatAt(x, z) > .4) || (t.cold2[o.i] && ed < .8)) continue; const y = t.profile(o, x, z, false); if (t.tr && t.sunk(o.s, y)) continue; const n = noise2(x / 24, z / 24), n2 = noise2(x / 7 + 9, z / 7); let k = 0, s = .75 + e * .5, h = 1;
      if (ba && f > (ed < 1.2 ? .10 : ed < 6 ? .34 : .55)) continue; if (es) { if (ed < 6) { if (ed < 1.4 ? f > .45 : f > .88) continue; k = n2 > .62 ? 1 : n > .55 ? 2 : n < .3 ? 6 : 0; if (e > .93) k = 7; if (ed < 1) { s *= .6; h = .7; } } else if (m === 8 || m === 1) { if (f > .22) continue; k = 0; s *= .7; } else if (m === 0 || m > 9) { if (f > .5) continue; k = e > .7 ? 4 : e > .5 ? 3 : e > .4 ? 5 : 0; } else { if (f > .8) continue; k = e > .86 ? 3 : e > .74 ? 4 : n > .6 ? 2 : n2 > .5 ? 1 : 0; } }
      else { if (ed < 7.5) { k = n2 > .66 ? 1 : n2 < .28 ? 2 : n > .7 ? 7 : 0; const fl = noise2(x / 30 + 70, z / 30); if (ed > .9 && fl > .70 && e > .60) k = noise2(x / 60 + 7, z / 60) > .5 ? 5 : 6; if (ed < .9) { s *= .5; h = .7; if (f > .8) continue; } } else if (m === 1) { k = n > .5 ? 1 : 0; if (f > .75) continue; } else if (m === 0) { if (f > .72) continue; k = e > .55 ? 4 : e > .38 ? 3 : e > .30 ? 2 : 0; if (k === 0 || k === 2) h = .75; } else { k = n2 > .6 ? 1 : n > .6 ? 7 : f > .9 ? 6 : 0; } }
      if (this.gw && m !== 0) { if (ed < 26 ? e > .42 : e > .7) continue; k = n2 > .6 ? 1 : 0; s *= ed < 26 ? .42 : .7; h *= ed < 26 ? .5 : .8; } if (this.nu && ed < 6) { if (e > .72) continue; s *= .72; h *= .5 + .3 * clamp(ed - 2, 0, 1); } A.push(x, y, z, s, k, a * 40, .78 + b * .42, h * (.8 + f * .4));
    }
    for (const r of this.rocksIn(cx, cz)) R.push(r);
    c = { x: (cx + .5) * S, z: (cz + .5) * S, A: new Float32Array(A), R }; this.ucells.set(k, c); return c;
  }
  rocksIn(cx, cz) { if (this.gw || this.dr) return []; const S = 12, t = this.t, o = {}, O = [], es = this.esL, ba = this.baL; for (let q = 0; q < 3; q++) { const e = hash2(cx * 13 + q, cz * 17 + 91), lim = ba ? .26 : es ? .16 : .10; if (e > lim) continue; const x = (cx + hash2(cx, cz * 3 + q)) * S, z = (cz + hash2(cx * 3 + q, cz)) * S; t.locate(x, z, -1, o); if (o.i < 0) continue; const ed = Math.abs(o.d) - t.lerp(t.HW, o), m = t.maskAt(x, z); if (ed < (this.nu ? 9 : es ? 3.4 : 2.8) || ed > 45 || m === 1 || m === 2 || m === 3 || m === 8 || t.flatAt(x, z) > .05 || (t.noTree && t.noTree(o.i, x, z))) continue; const r = .25 + Math.pow(e / lim, 2) * (es ? .7 : .95); O.push({ x, z, y: t.heightAt(x, z, -1, false) + r * .22, r, a: e * 900, k: Math.floor(hash2(cx + q, cz * 7) * 5.99) }); } return O; }
  refillGrass(p) {
    const S = 12, R = this.q.grassR, cx = Math.floor(p.x / S), cz = Math.floor(p.z / S), rr = Math.ceil(R / S), MAX = this.q.grass, GA = this.gA.array, GB = this.gB.array; let n = 0; const nr = this.rocks.map(() => 0);
    if (!this.gring) { this.gring = []; for (let i = -rr - 5; i <= rr + 5; i++) for (let j = -rr - 5; j <= rr + 5; j++) { const d = Math.hypot(i, j); if (d <= rr + 5) this.gring.push([i, j, d]); } this.gring.sort((a, b) => a[2] - b[2]); }
    for (const [i, j, d] of this.gring) { const c = this.ucell(cx + i, cz + j), A = c.A; if (d <= rr + .5) for (let q = 0; q < A.length && n < MAX; q += 8, n++) { for (let w = 0; w < 4; w++) { GA[n * 4 + w] = A[q + w]; GB[n * 4 + w] = A[q + 4 + w]; } } for (const r of c.R) { const k = r.k, M = this.rocks[k]; if (nr[k] >= 160) continue; const C = Math.cos(r.a) * r.r, Z = Math.sin(r.a) * r.r; M.instanceMatrix.array.set([C, 0, -Z, 0, 0, r.r * 1.05, 0, 0, Z, 0, C, 0, r.x, r.y, r.z, 1], nr[k]++ * 16); } }
    this.gM.geometry.instanceCount = n; for (const A of [this.gA, this.gB]) { A.clearUpdateRanges(); A.addUpdateRange(0, n * 4); A.needsUpdate = true; } this.rocks.forEach((M, k) => { M.count = nr[k]; M.instanceMatrix.needsUpdate = true; }); this.stat2 = n; if (this.ucells.size > 6000) for (const [k, c] of this.ucells) if (Math.hypot(c.x - p.x, c.z - p.z) > R + 150) this.ucells.delete(k);
  }
  // ---------------- edificios: madera, revoco, piedra y teja escaneados, teñidos por color de vértice
  bldMat() {
    const m = this.bm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }); m.onBeforeCompile = s => { s.uniforms.tC = { value: this.bC }; s.uniforms.tH = { value: this.bN }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL;varying vec2 vL,vTu;varying vec3 vBp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL;vTu=uv;').replace('#include <project_vertex>', '#include <project_vertex>\nvBp=-mvPosition.xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;varying vec2 vL,vTu;varying vec3 vBp;uniform sampler2DArray tC,tH;vec3 bh;').replace('#include <map_fragment>', 'bh=vec3(.5,.5,1.);if(vL.x>-.5){float l=floor(vL.x+.5);float sc=l<1.5?.5:l<2.5?.35:l<3.5?.45:l<4.5?.42:l<5.5?.5:l<6.5?.3:.5;vec3 q=vec3(vTu.x*sc,-vTu.y*sc,l);diffuseColor.rgb*=texture(tC,q).rgb*1.9;bh=texture(tH,q).xyz;diffuseColor.rgb*=.75+.3*bh.z;}').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vL.y;')
        .replace('#include <normal_fragment_maps>', 'if(vL.x>-.5){vec3 q0=dFdx(vBp),q1=dFdy(vBp);vec2 st0=dFdx(vTu),st1=dFdy(vTu);vec3 q1p=cross(q1,normal),q0p=cross(normal,q0);vec3 tt=q1p*st0.x+q0p*st1.x,bb=q1p*st0.y+q0p*st1.y;float dt=max(dot(tt,tt),dot(bb,bb));float sc=dt==0.?0.:inversesqrt(dt);vec2 mn=bh.xy*2.-1.;normal=normalize(-tt*mn.x*sc-bb*mn.y*sc+normal);}'); };
  }
  place(i, b, o) { // separa de la carretera las casas que la pisarían
    const t = this.t; let [x, y, w, d] = b; const z = -y; t.locate(x, z, -1, o); if (o.i >= 0) { const ed = Math.abs(o.d) - t.lerp(t.HW, o), need = Math.min(w, d) / 2 + 2.4; if (ed < need) { const sg = Math.sign(o.d) || 1, i0 = o.i; b[0] = x - t.TZ[i0] * sg * (need - ed); b[1] = -(z + t.TX[i0] * sg * (need - ed)); } }
  }
  buildings() {
    const t = this.t, B = t.d.b, hc = this.houseCells = this.houseCells || new Map(), o = {}, es = this.esL, ba = this.baL; B.forEach((b, i) => this.place(i, b, o));
    B.forEach((b, i) => {
      const [x, y, w, d, a, s, dd] = b, z = -y, G = new Geo(), yel = i === t.d.yellow;
      const gy = Math.min(...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([p, q]) => { const c = Math.cos(a), s_ = Math.sin(a), lx = p * w / 2, ly = q * d / 2; return t.heightAt(x + lx * c - ly * s_, -(y + lx * s_ + ly * c), -1, false); })), top = Math.max(gy, t.heightAt(x, z, -1, false)) + (es ? .12 : .35);
      const H = es || this.nu || this.gw ? this.houseES(G, i, w, d, gy, top, this.nu || this.gw ? { h: b[9] || 0 } : null) : this.houseFI(G, i, w, d, gy, top, yel); b[7] = gy; b[8] = H;
      const m = new T.Mesh(G.build(), this.bm); m.position.set(x, 0, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.addObj(m, x, z);
      if (Math.abs(dd) < 60) this.addCol({ x, z, box: Math.hypot(w, d) / 2, hl: w / 2, hw: d / 2, c: Math.cos(a), s_: -Math.sin(a), y: gy, h: 6, kind: 'house' });
      const R2 = (Math.max(w, d) / 2 + (yel ? 17 : es ? 5 : 11)) ** 2; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const key = (Math.floor(x / 40) + u) * 10007 + Math.floor(z / 40) + v; if (!hc.has(key)) hc.set(key, []); hc.get(key).push([x, z, R2]); }
    });
  }
  win(G, sx, x, y, z, w, h, fr, mode, shut) { // ventana en fachada: sx=0 cara ±Z, 1 cara ±X; z = plano de fachada
    const b = (dx, dy, ww, hh, dep, c, l = -1, ro = .6) => { G.lay = l; G.rough = ro; if (sx) G.box(z, y + dy, x + dx, dep, hh, ww, c); else G.box(x + dx, y + dy, z, ww, hh, dep, c); }; b(0, 0, w + .22, h + .22, .10, fr); b(0, 0, w, h, .13, [.012, .016, .02], -1, .06); b(0, 0, .055, h, .17, fr); if (mode) b(0, h * .16, w, .05, .17, fr); if (shut) for (const e of [-1, 1]) b(e * (w * .75 + .08), 0, w * .48, h + .1, .16, shut, 1, .7); G.lay = -1; G.rough = .85;
  }
  houseFI(G, i, w, d, gy, top, yel) {
    const r = X.rnd(i * 7 + 3), area = w * d, barn = !yel && (area > 150 || r() < .3); const pal = yel ? ['#e0a92c'] : barn ? ['#7a2418', '#7a2418', '#8a3324', '#7a6d5e'] : ['#7a2418', '#7a2418', '#d8c08a', '#d9d5c6', '#c39a4a', '#93a096']; const wc = col(pal[r() * pal.length | 0]), wh = col('#e9e6dc'), rc = col(['#55504c', '#6a4436', '#4a4d50', '#77706a'][r() * 4 | 0]); const hh = yel ? 4.7 : area < 30 ? 2.3 : barn ? 4.2 : 3 + (r() > .7 ? 2.2 : 0), rh = Math.min(d * (barn ? .32 : .36), 4), ov = .45, W = w / 2, D = d / 2, wl = barn ? 1 : 0;
    const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); G.lay = wl; G.quadN([[p[0], top, p[1]], [q[0], top, q[1]], [q[0], top + hh, q[1]], [p[0], top + hh, p[1]]], wc, [[0, 0], [L, 0], [L, hh], [0, hh]]); G.lay = 6; G.quadN([[p[0] * 1.004, gy - 1.2, p[1] * 1.004], [q[0] * 1.004, gy - 1.2, q[1] * 1.004], [q[0] * 1.004, top, q[1] * 1.004], [p[0] * 1.004, top, p[1] * 1.004]], col('#a39d94'), [[0, 0], [L, 0], [L, 1.5], [0, 1.5]]); };
    wall([-W, D], [W, D]); wall([W, D], [W, -D]); wall([W, -D], [-W, -D]); wall([-W, -D], [-W, D]); G.lay = wl; for (const s_ of [1, -1]) { const e = s_ * W; G.quadN([[e, top + hh, D * s_], [e, top + hh, -D * s_], [e, top + hh + rh, 0]], wc, [[0, 0], [d, 0], [d / 2, rh]]); }
    const k = rh / D, sl = Math.hypot(D + ov, rh + ov * k); for (const s_ of [1, -1]) { G.lay = 5; G.rough = .55; const A = [[-W - ov, top + hh - ov * k, (D + ov) * s_], [W + ov, top + hh - ov * k, (D + ov) * s_], [W + ov, top + hh + rh, 0], [-W - ov, top + hh + rh, 0]], uv = [[0, 0], [w, 0], [w, sl], [0, sl]]; if (s_ < 0) { A.reverse(); uv.reverse(); } G.quadN(A.map(v => [v[0], v[1] + .12, v[2]]), rc, uv); G.lay = -1; G.rough = .8; G.quadN(A.slice().reverse(), wh); const f = [[-W - ov, top + hh - ov * k - .05, (D + ov) * s_], [W + ov, top + hh - ov * k - .05, (D + ov) * s_], [W + ov, top + hh - ov * k + .13, (D + ov) * s_], [-W - ov, top + hh - ov * k + .13, (D + ov) * s_]]; if (s_ < 0) f.reverse(); G.quadN(f, wh); }
    G.lay = -1; for (const [p, q] of [[-W, -D], [W, -D], [W, D], [-W, D]]) G.box(p, top + hh / 2, q, .2, hh, .2, wh);
    if (area > 32 || yel) { if (!barn || yel) { G.lay = 3; G.box(W * .25, top + hh + rh + .25, D * .15, .7, 1.5, .7, col('#b07a62')); const fl = hh > 4 ? 2 : 1; for (let f = 0; f < fl; f++) for (const sd of [1, -1]) { const n = Math.max(1, Math.floor(w / 2.9)); for (let j = 0; j < n; j++) { const px = -W + (j + .5) * w / n, py = top + 1.45 + f * 2.35; if (f === 0 && sd > 0 && j === (n >> 1)) { G.lay = -1; G.box(px, top + 1.05, D * sd, 1.15, 2.1, .12, wh); G.lay = 1; G.box(px, top + 1.02, D * sd, .92, 1.95, .18, col(yel ? '#7d5434' : '#5d7068')); G.lay = 6; G.box(px, top - .1, (D + .7) * sd, 2, .25, 1.4, col('#a8a298')); continue; } this.win(G, 0, px, py, D * sd, 1.05, 1.1, wh, 1); } if (d > 5) for (const q of [-.5, .5]) this.win(G, 1, q * D, top + 1.45 + f * 2.35, W * sd, .95, 1.1, wh, 0); } } else { G.lay = 1; G.box(0, top + 1.6, D, Math.min(3.4, w * .35), 3.2, .14, col('#6a2a1e')); G.lay = -1; for (const e of [-1, 1]) G.box(e * Math.min(1.7, w * .175), top + 1.6, D, .14, 3.2, .2, wh); G.box(0, top + 3.2, D, Math.min(3.5, w * .36), .14, .2, wh); } }
    return top + hh + rh;
  }
  houseES(G, i, w, d, gy, top, de) { // masías y casas de pueblo: revoco o piedra, teja árabe, contraventanas
    const r = X.rnd(i * 13 + 5), area = w * d, shed = area < 34, ind = area > (de ? 330 : 520), fl = de?.h > 4 && !ind ? clamp(Math.round((de.h - d * .22) / 2.8), 1, 4) : shed ? 1 : ind ? 2 : 2 + (r() < .35 ? 1 : 0), hh = shed ? 2.5 : ind && de?.h > 4 ? Math.max(3.5, de.h - d * .06) : fl * 2.85, stone = r() < (de ? .1 : shed ? .6 : .3), wc = de && !stone ? col(['#e9e7e0', '#efece2', '#dedad0', '#e6dfc8', '#d9d2c4', '#cfd2cf'][r() * 6 | 0]) : col(stone ? '#c9b79c' : ['#dcd3bf', '#d3c2a6', '#e6e2d8', '#d8c8b4', '#cdb79c', '#e0d9ca'][r() * 6 | 0]), lay = stone ? 3 : r() < .25 ? 6 : 2, rc = de ? (ind ? [.42, .44, .46] : [[.13, .14, .16], [.17, .17, .19], [.24, .12, .09], [.11, .115, .13]][r() * 4 | 0]) : ind ? col('#b5b2aa') : [[.50, .62, .66], [.60, .70, .70], [.44, .52, .54], [.56, .60, .58]][r() * 4 | 0], k = ind ? .12 : de ? .72 : .30, D = d / 2, W = w / 2, rh = D * k, ov = shed ? .2 : .4, sh = col(['#4a5c40', '#5a4030', '#3f5358', '#6b3b2a'][r() * 4 | 0]), fr = col(de ? '#e4e2dc' : '#8d7a63');
    const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); G.lay = lay; G.rough = .92; G.quadN([[p[0], gy - 1.2, p[1]], [q[0], gy - 1.2, q[1]], [q[0], top + hh, q[1]], [p[0], top + hh, p[1]]], wc, [[0, 0], [L, 0], [L, top + hh - gy + 1.2], [0, top + hh - gy + 1.2]]); }; wall([-W, D], [W, D]); wall([W, D], [W, -D]); wall([W, -D], [-W, -D]); wall([-W, -D], [-W, D]); for (const s_ of [1, -1]) { const e = s_ * W; G.quadN([[e, top + hh, D * s_], [e, top + hh, -D * s_], [e, top + hh + rh, 0]], wc, [[0, 0], [d, 0], [d / 2, rh]]); }
    const sl = Math.hypot(D + ov, rh); for (const s_ of [1, -1]) { G.lay = ind ? 5 : 4; G.rough = ind ? .6 : .9; const A = [[-W - ov, top + hh - ov * k, (D + ov) * s_], [W + ov, top + hh - ov * k, (D + ov) * s_], [W + ov, top + hh + rh, 0], [-W - ov, top + hh + rh, 0]], uv = [[0, 0], [w, 0], [w, sl], [0, sl]]; if (s_ < 0) { A.reverse(); uv.reverse(); } G.quadN(A.map(v => [v[0], v[1] + .14, v[2]]), rc, uv); G.lay = lay; G.quadN(A.slice().reverse(), wc); const f = [[-W - ov, top + hh - ov * k, (D + ov) * s_], [W + ov, top + hh - ov * k, (D + ov) * s_], [W + ov, top + hh - ov * k + .15, (D + ov) * s_], [-W - ov, top + hh - ov * k + .15, (D + ov) * s_]]; if (s_ < 0) f.reverse(); G.quadN(f, rc); }
    if (!shed && !ind) { G.lay = lay; G.box(W * .3, top + hh + rh + .2, D * .2, .6, 1.4, .6, wc); const n = Math.max(1, Math.floor(w / 3.4)); for (let f = 0; f < fl; f++) for (const sd of [1, -1]) for (let j = 0; j < n; j++) { const px = -W + (j + .5) * w / n; if (f === 0 && sd > 0 && j === (n >> 1)) { G.lay = 3; G.box(px, top + 1.2, D * sd, 1.7, 2.6, .12, col('#c8b594')); G.lay = 1; G.box(px, top + 1.1, D * sd, 1.25, 2.25, .18, col('#6b4a32')); continue; } if (r() < .12) continue; this.win(G, 0, px, top + 1.5 + f * 2.85, D * sd, .85, 1.25, fr, 0, r() < (de ? .2 : .75) ? sh : null); if (f === 1 && r() < .3) { G.lay = 6; G.box(px, top + 2.95, (D + .4) * sd, 2, .12, .8, col('#b9b2a4')); G.lay = -1; for (let q = -4; q <= 4; q++) G.box(px + q * .24, top + 3.45, (D + .77) * sd, .025, .95, .025, [.03, .03, .03]); G.box(px, top + 3.94, (D + .77) * sd, 2, .04, .05, [.03, .03, .03]); } } if (d > 5) for (const sd of [1, -1]) for (let f = 0; f < fl; f++) if (r() < .7) this.win(G, 1, 0, top + 1.5 + f * 2.85, W * sd, .8, 1.15, fr, 0, r() < .5 ? sh : null); }
    else { G.lay = 1; G.box(0, top + (ind ? 2 : 1), D, ind ? 4 : 1.2, ind ? 4 : 2, .12, col(ind ? '#7c8a90' : '#7a5638')); } return top + hh + rh;
  }
  addObj(m, x, z) { const k = Math.floor(x / 200) * 100003 + Math.floor(z / 200); if (!this.objs.has(k)) this.objs.set(k, []); this.objs.get(k).push(m); }
  addCol(o) { const r = Math.ceil(((o.box || o.r) + 4) / 16); const cx = Math.floor(o.x / 16), cz = Math.floor(o.z / 16); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const k = (cx + i) * 100003 + cz + j; if (!this.col.has(k)) this.col.set(k, []); this.col.get(k).push(o); } }
  near(x, z) { // colisionables junto al coche: árboles, rocas y objetos
    const k = Math.floor(x / 16) * 100003 + Math.floor(z / 16); this.nc = this.nc || new Map(); let c = this.nc.get(k); if (c) return c; c = (this.col.get(k) || []).slice(); const x0 = Math.floor(x / 16) * 16, z0 = Math.floor(z / 16) * 16, th = this.th;
    for (let i = Math.floor((x0 - 5) / 50); i <= Math.floor((x0 + 21) / 50); i++) for (let j = Math.floor((z0 - 5) / 50); j <= Math.floor((z0 + 21) / 50); j++) { const a = this.cell(i, j).a; for (let q = 0; q < a.length; q += 8) if (th.rad[a[q + 4]] && a[q] > x0 - 5 && a[q] < x0 + 21 && a[q + 2] > z0 - 5 && a[q + 2] < z0 + 21) c.push({ x: a[q], y: a[q + 1], z: a[q + 2], r: th.rad[a[q + 4]] * a[q + 3] + .02, h: 8, kind: 'tree', soft: th.rad[a[q + 4]] * a[q + 3] < .085 ? 900 : 0 }); }
    for (let i = Math.floor((x0 - 3) / 12); i <= Math.floor((x0 + 19) / 12); i++) for (let j = Math.floor((z0 - 3) / 12); j <= Math.floor((z0 + 19) / 12); j++) for (const r of this.rocksIn(i, j)) c.push({ x: r.x, y: r.y - r.r * .4, z: r.z, r: r.r * .8, h: r.r * 1.0, kind: 'rock' });
    if (this.nu) this.railCols(x0 + 8, z0 + 8, c);
    this.nc.set(k, c); if (this.nc.size > 900) this.nc.clear(); return c;
  }
  update(p, dt) {
    this.time.value += dt; this.cam.value.copy(p); const t = this.t; this.tick = (this.tick || 0) + 1; const o = t.locate(p.x, p.z, this.lastI > 0 && !this.boot && !(this.nu && (this.lastI > t.n - 80 || this.lastI < 8)) ? this.lastI : -1, {}); let hi = o.i; if (hi < 0) hi = this.lastI || 0; this.lastI = hi;
    const KN = Math.ceil((t.n - 1) / 64), kc = Math.floor(hi / 64), R = Math.ceil(this.q.strip / 128); let bud = this.boot ? 99 : 1; for (let d = 0; d <= R; d++) for (const s of d ? [1, -1] : [1]) { let k = kc + d * s; if (this.nu) k = (k + KN) % KN; if (k < 0 || k * 64 >= t.n - 1 || this.strips.has(k)) continue; if (bud-- <= 0) break; const m = this.strip(k); if (m) { this.scene.add(m); this.strips.set(k, m); } } for (const [k, m] of this.strips) if ((this.nu ? Math.min(Math.abs(k - kc), KN - Math.abs(k - kc)) : Math.abs(k - kc)) > R + 2) { this.scene.remove(m); m.geometry.dispose(); m.children[0]?.geometry.dispose(); this.strips.delete(k); }
    const cx = Math.floor(p.x / 200), cz = Math.floor(p.z / 200), Rg = Math.ceil(this.q.trees / 200) + 1; bud = this.boot ? 999 : 1;
    if (this.boot || this.tick % 3 === 0) { for (let r = 0; r <= Rg; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = (cx + i) * 100003 + cz + j; if (this.chunks.has(k)) continue; if (bud-- <= 0) { i = j = r = 99; break; } const m = this.grid(cx + i, cz + j); this.scene.add(m); this.chunks.set(k, m); for (const ob of this.objs.get(k) || []) this.scene.add(ob); }
      for (const [k, m] of this.chunks) if (Math.hypot(m.position.x + 100 - p.x, m.position.z + 100 - p.z) > (Rg + 1.8) * 200) { this.scene.remove(m); m.geometry.dispose(); this.chunks.delete(k); for (const ob of this.objs.get(k) || []) this.scene.remove(ob); } }
    if (!this.lt || this.boot || Math.hypot(p.x - this.lt.x, p.z - this.lt.z) > 14) { this.lt = { x: p.x, z: p.z }; this.refillTrees(p); } else if (!this.lg || this.boot || Math.hypot(p.x - this.lg.x, p.z - this.lg.z) > 6) { this.lg = { x: p.x, z: p.z }; this.refillGrass(p); }
    if (this.boot) { this.lg = { x: p.x, z: p.z }; this.refillGrass(p); }
    if (this.crowd) this.updateCrowd(p, dt); if (this.bales) this.balesStep(dt); if (this.dr) this.dragStep(dt); this.wasBoot = this.boot; this.boot = false;
  }
}
// luz que atraviesa las hojas: se ven encendidas a contraluz
const LEAF = c => `#include <lights_fragment_end>
if(${c}){vec3 V=normalize(vViewPosition);float bk=pow(clamp(dot(-gSunD,V)*.5+.5,0.,1.),3.);float wr=clamp(-dot(normal,gSunD)*.6+.4,0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.15,.45)*gSunC*gSh*(bk*.22+wr*.055);}`;
