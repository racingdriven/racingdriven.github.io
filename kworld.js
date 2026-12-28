// Circuito de karting: maqueta del Karting Club Lider con el cielo, el sol, los árboles y la hierba del resto del juego
import { load } from './net.js';
import * as T from './lib/three.module.js';
import { World } from './world.js';
import { tex2D, texArray, LOD, FR } from './core.js';
import { hash2, noise2 } from './track.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NOI = 'float kH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float kN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(kH(i),kH(i+vec2(1.,0.)),f.x),mix(kH(i+vec2(0.,1.)),kH(i+1.),f.x),f.y);}';
const WV = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKw=position;'); };
export class KWorld extends World {
  async init(progress) {
    const q = this.q, th = this.th, D = 'data/ka/', big = q.tex; this.crowd = null; progress('Cargando la maqueta del circuito');
    const J = await Promise.all([tex2D(`a/${th.sky}.webp`, { srgb: false, mip: false, size: q.sky }), tex2D(`a/${th.grass}.webp`, { size: big * 2 }), texArray(`a/imp_${th.imp}.webp`, th.trees.length, { srgb: true, size: big * 2, cols: 1, aniso: 2, wrap: false }), texArray('a/bark.webp', 6, { srgb: true, size: Math.min(512, big), cols: 1, aniso: 4 }), load(D + 'mesh.json').then(r => r.json()),
      tex2D(D + 'asf_c.webp', { size: q.det ? 2048 : 1024, aniso: q.aniso, wrap: true }), tex2D(D + 'asf_n.webp', { srgb: false, size: 1024, aniso: q.aniso, wrap: true }), tex2D(D + 'gra_c.webp', { size: 1024, aniso: q.aniso, wrap: true })]);
    let M; [this.tSky, this.tGr, this.tImp, this.tBark, M, this.kA, this.kN, this.kG] = J; this.tAt = await texArray(D + 'atlas.webp', M.n, { srgb: true, size: q.det ? 512 : 256, cols: M.cols, aniso: Math.min(8, q.aniso) }); progress('Cargando árboles');
    this.TR = await Promise.all(th.trees.map(async n => { const [j, t] = await Promise.all([load(`a/t_${n}.json`).then(r => r.json()), tex2D(`a/t_${n}.webp`, { size: q.leaf, aniso: 2 })]); return { j, t }; })); this.jRock = [];
    const step = async (n, f) => { progress(n); await new Promise(r => setTimeout(r, 0)); f(); };
    await step('Cielo y sol', () => this.sky()); await step('Pista', () => this.model(M)); await step('Árboles y hierba', () => { this.treeAssets(); this.undergrowth(); });
  }
  dispose() { this.gC = this.gN = this.bC = this.bN = null; super.dispose(); for (const t of [this.kA, this.kN, this.kG, this.tAt]) t?.dispose(); }
  model(M) {
    const s = atob(M.b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); M.b64 = null; const B = u.buffer, sc = this.scene, big = this.q.csm.length;
    const geo = k => {
      const e = M.mesh[k], n = e.nv, g = new T.BufferGeometry(), q = new Uint16Array(B, e.p[0], n * 3), P = new Float32Array(n * 3), N0 = new Int8Array(B, e.n[0], n * 3), N = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { P[i * 3 + c] = e.lo[c] + q[i * 3 + c] / 65535 * (e.hi[c] - e.lo[c]); N[i * 4 + c] = N0[i * 3 + c]; }
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(B, e.i[0], e.i[1]).slice(), 1));
      if (e.u) { g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B, e.u[0], n * 2).slice(), 2)); const m = new Uint8Array(B, e.m[0], n), A = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const w = M.mats[m[i]]; A[i * 4] = m[i]; A[i * 4 + 1] = w[1] * 255; A[i * 4 + 2] = w[2] * 255; } g.setAttribute('aM', new T.BufferAttribute(A, 4)); }
      return g;
    };
    const add = (g, m, o = {}) => { const x = new T.Mesh(g, m); x.receiveShadow = true; x.castShadow = !!o.cast; x.renderOrder = o.ro || 0; x.matrixAutoUpdate = false; sc.add(x); return x; };
    // suelo: hierba con manchas y tonos que no se repiten, y asfalto con goma en la trazada
    const mg = new T.MeshStandardMaterial({ roughness: 1 }); mg.onBeforeCompile = s => { s.uniforms.tG = { value: this.kG }; s.uniforms.uLb = LOD; WV(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vKw;uniform sampler2D tG;uniform float uLb;${NOI}`).replace('#include <map_fragment>', `vec2 gp=vKw.xz;vec3 g1=textureGrad(tG,gp*.31,dFdx(gp)*.31*uLb,dFdy(gp)*.31*uLb).rgb,g2=texture2D(tG,mat2(.8,.6,-.6,.8)*gp*.073).rgb;float n1=kN(gp*.045),n2=kN(gp*.31+7.),n3=kN(gp*1.7);vec3 g=mix(g1,g2,.5)*(.92+.34*n1)*(.90+.2*n3);g=mix(g,g*vec3(1.30,1.12,.70),smoothstep(.45,.9,n2)*.55);diffuseColor.rgb=g*${this.th.gtint || '1.45'};`); };
    add(geo('gra'), mg);
    const asf = (po) => { const m = new T.MeshStandardMaterial({ roughness: .95, polygonOffset: true, polygonOffsetFactor: po, polygonOffsetUnits: po }); m.onBeforeCompile = s => { s.uniforms.tC = { value: this.kA }; s.uniforms.tN = { value: this.kN }; s.uniforms.uLb = LOD; WV(s);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vKw;uniform sampler2D tC,tN;uniform float uLb;vec3 kNr;float kRo;${NOI}`).replace('#include <map_fragment>', `vec2 gp=vKw.xz,dx=dFdx(gp)*uLb,dy=dFdy(gp)*uLb;vec3 c=textureGrad(tC,gp*.46,dx*.46,dy*.46).rgb,c2=textureGrad(tC,mat2(.8,.6,-.6,.8)*gp*.13,dx*.13,dy*.13).rgb;float a=kN(gp*.11),b=kN(gp*.8),e=kN(gp*.37+20.);c=mix(c,c2,.35);c*=vec3(1.0,1.02,1.05)*(.80+.34*a)*(.90+.2*b);c=mix(c,c*.72,smoothstep(.62,.86,e)*.5);diffuseColor.rgb=c;vec3 nt=textureGrad(tN,gp*.46,dx*.46,dy*.46).xyz*2.-1.;kNr=vec3(nt.x,0.,-nt.y)*.75;kRo=.80+.16*b;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kRo;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+mat3(viewMatrix)*kNr);'); }; return m; };
    add(geo('asl'), asf(-1)); add(geo('asf'), asf(-2));
    // lo demás comparte una sola textura con capas: dos o tres llamadas de dibujo para toda la maqueta
    const arr = (m, dec) => { m.onBeforeCompile = s => { s.uniforms.tA = { value: this.tAt }; s.uniforms.uLb = LOD; s.uniforms.uFr = FR; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM;varying vec4 vM;varying vec2 vKu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vKu=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;varying vec4 vM;varying vec2 vKu;uniform sampler2DArray tA;uniform float uLb,uFr;').replace('#include <map_fragment>', `vec2 ku=vec2(vKu.x,1.-vKu.y),kx=dFdx(ku)*uLb,ky=dFdy(ku)*uLb;vec4 tx=textureGrad(tA,vec3(ku,floor(vM.x+.5)),kx,ky);${dec ? 'if(tx.a<.01)discard;diffuseColor=vec4(tx.rgb,tx.a);' : `{float r=max(length(kx),length(ky))*512.;float a=min(1.,tx.a*(1.+max(0.,log2(max(r,1.)))*.35));vec2 gc=gl_FragCoord.xy+uFr*5.588238;if(a<mix(.45,fract(52.9829189*fract(dot(floor(gc),vec2(.06711056,.00583715)))),smoothstep(1.,3.,r)))discard;}diffuseColor.rgb=tx.rgb;`}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.y/255.;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.z/255.;'); }; return m; };
    const mp = arr(new T.MeshStandardMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false); mp.shadowSide = T.DoubleSide;
    const dm = new T.MeshDepthMaterial({ side: T.DoubleSide }); dm.onBeforeCompile = s => { s.uniforms.tA = { value: this.tAt }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM;varying vec4 vM;varying vec2 vKu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vKu=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;varying vec4 vM;varying vec2 vKu;uniform sampler2DArray tA;').replace('#include <map_fragment>', 'if(texture(tA,vec3(vKu.x,1.-vKu.y,floor(vM.x+.5))).a<.45)discard;'); };
    const a = add(geo('pro'), mp, { cast: 1 }); a.customDepthMaterial = dm; const f = add(geo('prf'), mp, { cast: big > 2 }); f.customDepthMaterial = dm;
    add(geo('dec'), arr(new T.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 }), true), { ro: 1 });
    // llanura hasta el horizonte
    const fg = new T.RingGeometry(200, 5000, 48, 6); fg.rotateX(-Math.PI / 2); const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, r < 400 ? -7.5 : -5.5); } fg.computeVertexNormals(); add(fg, mg);
  }
  // árboles: los de la maqueta en su sitio y, alrededor, arboledas que cierran el horizonte
  cell(cx, cz) {
    const key = cx * 100003 + cz; let c = this.cells.get(key); if (c) return c; const t = this.t, S = 50, A = [], ox = cx * S, oz = cz * S, th = this.th, put = (x, z, y, k, s, tn, an) => A.push(x, y - .08, z, s * th.scale[k], k, tn, an, 99);
    for (const [x, yy, , , h] of t.d.trees) { const z = -yy; if (x < ox || x >= ox + S || z < oz || z >= oz + S) continue; const a = hash2(x * 7 | 0, z * 5 | 0), b = hash2(z * 3 | 0, x * 11 | 0); const k = h < 6 ? (a < .5 ? 9 : 10) : a < .34 ? 6 : a < .62 ? 4 : a < .84 ? 5 : 7, H = this.tree?.[k]?.H || 10; if (h < 4.5 && t.sdf(x, z) < .9) continue; put(x, z, t.groundH(x, z), k, clamp(h / (H * th.scale[k]), .25, 1.4), .82 + b * .34, a * 6.283); }
    const n = 9, st = S / n, R = Math.hypot(ox + 25 - 5, oz + 25); if (R > 95 && R < 1000) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const hx = cx * 64 + i, hz = cz * 64 + j, a = hash2(hx, hz), b = hash2(hx + 7919, hz), e = hash2(hx, hz + 104729), x = ox + (i + .5 + (a - .5) * .9) * st, z = oz + (j + .5 + (b - .5) * .9) * st, r = Math.hypot(x - 5, z); if (r < 120) continue; const f = t.f, inn = x > f.x0 && x < f.x0 + f.w * f.c && -z > f.y0 && -z < f.y0 + f.h * f.c; let ok = true; if (inn) for (const [u, v] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) if (t.kind(x + u, z + v) !== 2) ok = false; if (!ok) continue;
      const w = noise2(x / 95 + 3, z / 95), g = noise2(x / 40 + 60, z / 40), dn = r > 420 ? .9 : r > 260 ? clamp((w - .40) * 5, 0, .8) : clamp((w - .60) * 5, 0, .6); if (e > dn) continue; const h2 = hash2(hx + 31, hz + 77), k = g > .55 ? (h2 < .5 ? 0 : h2 < .8 ? 1 : 3) : h2 < .42 ? 4 : h2 < .72 ? 5 : h2 < .9 ? 6 : 7; put(x, z, inn ? t.groundH(x, z) : -5.6, k, .62 + a * .55, .8 + b * .36, a * 6.283);
    }
    c = { x: ox + 25, z: oz + 25, a: new Float32Array(A), n: A.length / 8, m: null }; this.cells.set(key, c); return c;
  }
  rocksIn() { return []; }
  // hierba corta, solo donde la maqueta tiene césped y lejos de paredes
  ucell(cx, cz) {
    const k = cx * 100003 + cz; let c = this.ucells.get(k); if (c) return c; const S = 12, t = this.t, A = [], D = Math.round(this.q.gd * 2.4), g = t.g, bad = (x, z, r) => t.kind(x + r, z) !== 2 || t.kind(x - r, z) !== 2 || t.kind(x, z + r) !== 2 || t.kind(x, z - r) !== 2;
    if ((cx + 1) * S > g.x0 && cx * S < g.x0 + g.w * g.c && -(cz) * S > g.y0 && -(cz + 1) * S < g.y0 + g.h * g.c) for (let q = 0; q < D; q++) {
      const a = hash2(cx * 97 + q, cz * 89 + 3), b = hash2(cx * 97 + 5, cz * 89 + q + 500), e = hash2(cx * 31 + q, cz * 57 + q * 3), f = hash2(cx * 11 + q * 7, cz * 5 + 77), x = (cx + a) * S, z = (cz + b) * S; if (t.kind(x, z) !== 2 || bad(x, z, .28)) continue; const s0 = t.sdf(x, z); if (s0 < .02) continue;
      const w = s0 < .7, n = noise2(x / 9, z / 9), n2 = noise2(x / 24, z / 24), edge = bad(x, z, .6); const kd = w && e > .5 ? 1 : n > .66 ? 1 : n2 > .72 && e > .8 ? 5 : n < .3 ? 2 : 0; A.push(x, t.groundH(x, z), z, (w ? .56 : .36) + e * .2, kd, a * 40, 1.5 + b * .5, (w ? .62 : edge ? .26 : .34) + f * .14); }
    c = { x: (cx + .5) * S, z: (cz + .5) * S, A: new Float32Array(A), R: [] }; this.ucells.set(k, c); return c;
  }
  near() { return []; } // los choques van por el mapa de distancias del circuito
  update(p, dt) {
    this.time.value += dt; this.cam.value.copy(p); if (!this.lt || this.boot || Math.hypot(p.x - this.lt.x, p.z - this.lt.z) > 14) { this.lt = { x: p.x, z: p.z }; this.refillTrees(p); } else if (!this.lg || Math.hypot(p.x - this.lg.x, p.z - this.lg.z) > 6) { this.lg = { x: p.x, z: p.z }; this.refillGrass(p); }
    if (this.boot) { this.lg = { x: p.x, z: p.z }; this.refillGrass(p); } this.wasBoot = this.boot; this.boot = false;
  }
}
