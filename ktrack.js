// Circuito de karting: altura, superficie y obstáculos salen de mapas de 10 cm sacados de la maqueta real. La vuelta se repite en línea
// (X, Z… contienen varias vueltas seguidas), así la distancia recorrida crece sin saltos al pasar por meta. Sin dependencias.
import { SURF, noise2 } from './track.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, LAPS = 13;
//        nada  asfalto hierba piano  hormigón parche
const MU = [.50, 1, .50, .94, .93, .97], DR = [.10, .009, .10, .014, .013, .01], LO = [.4, .02, .4, .03, .10, .04];
export class KTrack {
  // ground, mask y far: píxeles RGBA de cada mapa
  constructor(d, ground, mask, far) {
    this.d = d; this.ka = true; this.es = true; this.nu = false; this.grip = 1.36; const N = this.lapN = d.lap, n = this.n = N * LAPS, st = this.step = d.step; this.lapL = N * st; this.pre = this.lapL; this.length = this.lapL * (LAPS - 2);
    const g = this.g = d.g, S = g.w * g.h; this.hh = new Float32Array(S); this.sd = new Uint8Array(S); this.sf = new Uint8Array(S);
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const a = j * g.w + i, b = ((g.h - 1 - j) * g.w + i) * 4; this.hh[a] = (ground[b] * 256 + ground[b + 1]) * d.hs + d.z0; this.sd[a] = ground[b + 2]; this.sf[a] = Math.round(mask[b] / 20); }
    const f = this.f = d.far; this.fh = new Float32Array(f.w * f.h); this.fk = new Uint8Array(f.w * f.h); for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) { const a = j * f.w + i, b = ((f.h - 1 - j) * f.w + i) * 4; this.fh[a] = (far[b] * 256 + far[b + 1]) * d.hs + d.z0; this.fk[a] = Math.round(far[b + 2] / 20); }
    const F = () => new Float64Array(n), X = this.X = F(), Z = this.Z = F(), H = this.H = F(), TX = this.TX = F(), TZ = this.TZ = F(), K = this.K = F(), W = this.HW = F(); this.KV = F(); this.G = F(); this.BANK = F(); this.LL = F(); this.LR = F(); this.cold2 = new Uint8Array(n); this.rings = []; this.skip = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const k = i % N; X[i] = d.x[k]; Z[i] = -d.y[k]; W[i] = d.hw[k]; this.LL[i] = d.l[k]; this.LR[i] = d.r[k]; H[i] = this.groundH(X[i], Z[i]); }
    const at = (A, i) => A[((i % N) + N) % N]; for (let i = 0; i < n; i++) { const dx = at(X, i + 1) - at(X, i - 1), dz = at(Z, i + 1) - at(Z, i - 1), l = Math.hypot(dx, dz); TX[i] = dx / l; TZ[i] = dz / l; }
    for (let i = 0; i < n; i++) K[i] = Math.asin(clamp(at(TX, i - 1) * at(TZ, i + 1) - at(TZ, i - 1) * at(TX, i + 1), -1, 1)) / (2 * st);
    const sm = (A, r) => { const o = F(); for (let i = 0; i < N; i++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const q = r + 1 - Math.abs(k); s += at(A, i + k) * q; w += q; } for (let k = i; k < n; k += N) o[k] = s / w; } return o; }; this.KS = sm(K, 5);
    this.notes = []; this.curves = this.corners(); this.near = N; this._o = { i: 0, f: 0, s: 0, d: 0 }; this._o2 = {}; this._o3 = {};
    this.hash = new Map(); for (let i = 0; i < N; i++) { const a = Math.floor(X[i] / 8), b = Math.floor(Z[i] / 8); for (let u = -5; u <= 5; u++) for (let v = -5; v <= 5; v++) { const k = (a + u) * 10007 + b + v, D = Math.hypot(X[i] - (a + u + .5) * 8, Z[i] - (b + v + .5) * 8), o = this.hash.get(k); if (!o) this.hash.set(k, [i, D]); else if (D < o[1]) { o[0] = i; o[1] = D; } } }
  }
  corners() { const C = [], N = this.lapN, K = this.KS; let i = 0; while (i < N) { if (Math.abs(K[i]) < 1 / 45) { i++; continue; } const s = Math.sign(K[i]); let j = i, a = 0, p = i; while (j < N && K[j] * s > 1 / 60) { a += Math.abs(K[j]) * this.step; if (Math.abs(K[j]) > Math.abs(K[p])) p = j; j++; } if (a > .45) C.push({ s: i * this.step, e: j * this.step, p: p * this.step, dir: s > 0 ? 'R' : 'L', R: 1 / Math.abs(K[p]), ang: a * 57.3 }); i = j + 1; } return C; }
  cold(x, z) { const o = this.hash.get(Math.floor(x / 8) * 10007 + Math.floor(z / 8)); let b = o ? o[0] : -1; const N = this.lapN; let q = 1e18, i0 = b < 0 ? 0 : b - 26, i1 = b < 0 ? N : b + 27, st = b < 0 ? 6 : 1; for (let k = i0; k < i1; k += st) { const i = (k + N) % N, D = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; if (D < q) { q = D; b = i; } } if (b < 0 || q > 160 * 160) return -1; return clamp(b + Math.round((this.near - b) / N) * N, b, b + N * (LAPS - 1)); }
  locate(x, z, hint, out) {
    out = out || this._o; let i = hint; const n = this.n, X = this.X, Z = this.Z;
    if (!(i >= 0)) { i = this.cold(x, z); if (i < 0) { out.i = -1; out.d = 999; out.s = -9999; return out; } }
    let q = (X[i] - x) ** 2 + (Z[i] - z) ** 2; for (let g = 0; g < 90; g++) { let m = i, mq = q; if (i > 0) { const a = (X[i - 1] - x) ** 2 + (Z[i - 1] - z) ** 2; if (a < mq) { mq = a; m = i - 1; } } if (i < n - 1) { const a = (X[i + 1] - x) ** 2 + (Z[i + 1] - z) ** 2; if (a < mq) { mq = a; m = i + 1; } } if (m === i) break; i = m; q = mq; }
    let j = (x - X[i]) * this.TX[i] + (z - Z[i]) * this.TZ[i] >= 0 ? i : i - 1; j = clamp(j, 0, n - 2); const ax = X[j], az = Z[j], bx = X[j + 1] - ax, bz = Z[j + 1] - az, f = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1), px = x - ax - bx * f, pz = z - az - bz * f;
    out.i = j; out.f = f; out.s = (j + f) * this.step - this.pre; out.d = Math.sign(bx * pz - bz * px) * Math.hypot(px, pz); return out;
  }
  relocate(x, z, hint, out) { // si ha salido de la pista y está más cerca de otra parte, pasa a esa; un salto hacia delante cuenta como atajo
    const o = this.locate(x, z, hint, out); if (o.i < 0) return o; if (Math.abs(o.d) > this.HW[o.i] + 1.6) { const c = this.locate(x, z, -1, this._o3); if (c.i >= 0 && Math.abs(c.i - o.i) > 8 && Math.abs(c.d) < Math.abs(o.d) - .8) { const m = (c.i - o.i) * this.step; if (m > 0) o.cut = m * 1.5; o.i = c.i; o.f = c.f; o.s = c.s; o.d = c.d; } } this.near = o.i; return o;
  }
  lerp(A, o) { return A[o.i] + ((A[o.i + 1] ?? A[o.i]) - A[o.i]) * o.f; }
  groundH(x, z) {
    const g = this.g; let u = (x - g.x0) / g.c, v = (-z - g.y0) / g.c, W = g.w, A = this.hh; if (u < 0 || v < 0 || u >= g.w - 1 || v >= g.h - 1) { const f = this.f; u = clamp((x - f.x0) / f.c, 0, f.w - 1.001); v = clamp((-z - f.y0) / f.c, 0, f.h - 1.001); W = f.w; A = this.fh; }
    const i = u | 0, j = v | 0, k = j * W + i; u -= i; v -= j; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + W] * (1 - u) + A[k + W + 1] * u) * v;
  }
  heightAt(x, z) { return this.groundH(x, z); }
  profile(o, x, z) { return this.groundH(x, z); }
  kind(x, z) { const g = this.g, i = Math.round((x - g.x0) / g.c), j = Math.round((-z - g.y0) / g.c); if (i >= 0 && j >= 0 && i < g.w && j < g.h) return this.sf[j * g.w + i]; const f = this.f; return this.fk[clamp(Math.round((-z - f.y0) / f.c), 0, f.h - 1) * f.w + clamp(Math.round((x - f.x0) / f.c), 0, f.w - 1)]; }
  maskAt(x, z) { return this.kind(x, z) === 2 ? 1 : 3; }
  flatAt() { return 0; }
  sample(x, z, hint, r) {
    const o = this.locate(x, z, hint, this._o2), e = .12; r.i = o.i; r.s = o.s; r.d = o.d; const b = this.bumps(x, z), h = this.groundH(x, z), hx = this.groundH(x + e, z), hz = this.groundH(x, z + e); r.nx = -(hx - h) / e; r.nz = -(hz - h) / e; const l = 1 / Math.hypot(r.nx, 1, r.nz); r.nx *= l; r.ny = l; r.nz *= l; r.h = h + b;
    const k = this.kind(x, z); r.mu = this.grip * (MU[k] ?? .5); r.drag = DR[k] ?? .1; r.loose = LO[k] ?? .4; r.surf = k === 1 || k === 5 || k === 3 ? SURF.ROAD : k === 4 ? SURF.SIDE : SURF.VERGE; return r;
  }
  bumps(x, z) { return (noise2(x * 1.1, z * 1.1) - .5) * .0022 + (noise2(x * .3, z * .3) - .5) * .005; }
  // distancia (m) al obstáculo más próximo: negativa dentro. Fuera del mapa fino no hay obstáculos
  sdf(x, z) { const g = this.g; let u = (x - g.x0) / g.c, v = (-z - g.y0) / g.c; if (u < 0 || v < 0 || u >= g.w - 1 || v >= g.h - 1) return 1.5; const i = u | 0, j = v | 0, k = j * g.w + i, A = this.sd, W = g.w; u -= i; v -= j; return ((A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + W] * (1 - u) + A[k + W + 1] * u) * v - 100) / 100; }
  // choque de la carrocería contra neumáticos, vallas y muros
  collide(c) {
    const p = c.pos, R = c.R; if (!c.rim) { const f = c.front, r = c.rear, w = c.hw, L = c.rim = [], a = Math.ceil((r - f) / .28), b = Math.ceil(w * 2 / .28); for (let i = 0; i <= a; i++) { const z = f + (r - f) * i / a, k = c.c.kart && (z < f * .82 || z > r * .9) ? .8 : 1; L.push([-w * k, z], [w * k, z]); } for (let i = 1; i < b; i++) { const x = -w + w * 2 * i / b; L.push([x, f], [x, r]); } }
    let m = 0, bx = 0, bz = 0; for (const [x, z] of c.rim) { const X = p[0] + R[0] * x + R[2] * z, Z = p[2] + R[6] * x + R[8] * z, s = this.sdf(X, Z); if (s >= 0) continue; if (p[1] - this.groundH(X, Z) > 1.5) continue; const e = .12; let nx = this.sdf(X + e, Z) - this.sdf(X - e, Z), nz = this.sdf(X, Z + e) - this.sdf(X, Z - e), l = Math.hypot(nx, nz); if (l < 1e-3) { nx = p[0] - X; nz = p[2] - Z; l = Math.hypot(nx, nz) || 1; } nx /= l; nz /= l;
      const r = c.impulse(X, p[1] - .02, Z, nx, nz, .35, .14); if (s < m) { m = s; bx = nx; bz = nz; } if (r && r.dv > .35) { c.ev.push(['crash', r.dv, r.l, null]); if (c.damageOn) c.bash(r.l, r.dv * .55); } } // el neumático amortigua el golpe
    if (m < 0) { p[0] -= bx * m * .5; p[2] -= bz * m * .5; }
  }
  pose(s, d = 0) { const u = clamp((s + this.pre) / this.step, 0, this.n - 1.001), i = u | 0, f = u - i, L = (A) => A[i] + (A[i + 1] - A[i]) * f; let tx = L(this.TX), tz = L(this.TZ); const l = Math.hypot(tx, tz); tx /= l; tz /= l; const x = L(this.X) - tz * d, z = L(this.Z) + tx * d; return { x, z, y: this.groundH(x, z), tx, tz, i }; }
  idx(s) { return clamp(Math.round((s + this.pre) / this.step), 0, this.n - 1); }
}
