// Tramo Ouninpohja: consulta de altura, superficie y notas. Sin dependencias (lo usan el juego y las pruebas en Node).
export const SURF = { ROAD: 0, VERGE: 1, FOREST: 2, FIELD: 3, WATER: 4, SIDE: 5, YARD: 6 };
const EO = [0, 1.2, 2.5, 4, 6.5, 10, 15, 22, 30]; // distancias al borde de los perfiles laterales
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export class Track {
  constructor(data, ground, mask, bin) {
    this.d = data; this.nu = data.theme === 'nu'; this.gw = data.theme === 'gw'; this.dr = data.theme === 'dr'; this.es = data.theme === 'es' || this.nu || this.gw || this.dr; this.ba = data.theme === 'ba'; this.tr = data.theme === 'tr'; this.mk = data.mk || 30; this.ground = ground; this.grip = this.es ? 1.36 : 1; this.mask = mask; this.g = data.grid;
    const n = this.n = data.x.length; this.step = data.step; this.pre = data.pre; this.length = data.len;
    if (bin) { const B = data.bin, get = (k, T) => new T(bin.slice(B[k][0], B[k][0] + B[k][1] * T.BYTES_PER_ELEMENT)); this.CR = get('cross', Int16Array); this.SD = get('side', Uint16Array); this.RL = get('rail', Uint8Array); this.KB = get('kerb', Uint8Array); this.CN = get('con', Int8Array); this.TN = get('tone', Uint8Array); this.TXY = get('txy', Uint16Array); this.TH = get('th', Uint8Array); }
    const X = this.X = new Float64Array(n), Z = this.Z = new Float64Array(n), H = this.H = Float64Array.from(data.z);
    if (this.nu) { // el láser trae un rizado corto que a más de 200 km/h entra en resonancia con la suspensión: se filtra dejando rasantes y peraltes
      const lp = (get, set, S) => { const r = Math.ceil(S * 2.6), W = [], o = new Float64Array(n); for (let k = -r; k <= r; k++) W.push(Math.exp(-k * k / (2 * S * S))); for (let i = 0; i < n; i++) { let v = 0, w = 0, m = Math.min(r, i, n - 1 - i); for (let k = -m; k <= m; k++) { v += get(i + k) * W[k + r]; w += W[k + r]; } o[i] = v / w; } for (let i = 0; i < n; i++) set(i, o[i]); };
      const S = globalThis.NUS || 4.5; lp(i => H[i], (i, v) => H[i] = v, S); const C = this.CR = Float32Array.from(this.CR); for (let j = 0; j < 17; j++) lp(i => C[i * 17 + j], (i, v) => C[i * 17 + j] = v, S);
    }
    for (let i = 0; i < n; i++) { X[i] = data.x[i]; Z[i] = -data.y[i]; }
    const TX = this.TX = new Float64Array(n), TZ = this.TZ = new Float64Array(n), K = this.K = new Float64Array(n), KV = this.KV = new Float64Array(n), G = this.G = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz);
      TX[i] = dx / l; TZ[i] = dz / l; G[i] = (H[b] - H[a]) / l;
    }
    for (let i = 1; i < n - 1; i++) { // curvatura: + = derecha
      const c = TX[i - 1] * TZ[i + 1] - TZ[i - 1] * TX[i + 1];
      K[i] = Math.asin(clamp(c, -1, 1)) / (2 * this.step); KV[i] = (G[i + 1] - G[i - 1]) / (2 * this.step);
    }
    const sm = (A, r) => { const o = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const j = clamp(i + k, 0, n - 1), q = r + 1 - Math.abs(k); s += A[j] * q; w += q; } o[i] = s / w; } return o; };
    this.KS = sm(K, 4); const kb = sm(K, 9);
    this.BANK = new Float64Array(n); this.HW = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const s = i * 2 - this.pre;
      this.BANK[i] = this.nu ? (this.CR[i * 17] - this.CR[i * 17 + 16]) / 4000 / data.hw[i] : clamp(kb[i] * 5, -.055, .055); // peralte: baja hacia el interior
      if (data.hw) { this.HW[i] = data.hw[i]; continue; }
      let w = s < data.corner ? 3.25 : s < data.junction ? 3.05 : 2.65;
      w += (noise2(s / 70, 3.3) - .5) * .5;
      for (const c of [data.corner, data.junction]) w += 1.9 * Math.exp(-(((s - c) / 14) ** 2)); // embocaduras de cruce
      this.HW[i] = w;
    }
    // hasta dónde llega cada lado antes de que la malla se pliegue en la cara interior de las curvas
    this.LL = new Float64Array(n); this.LR = new Float64Array(n); const km = sm(K, 2); for (let i = 0; i < n; i++) { this.LR[i] = km[i] > 1e-4 ? .93 / km[i] : 1e9; this.LL[i] = km[i] < -1e-4 ? .93 / -km[i] : 1e9; }
    // índice espacial para consultas en frío
    this.cs = 20; this.hash = new Map();
    for (let i = 0; i < n; i += 2) {
      const cx = Math.floor(X[i] / 20), cz = Math.floor(Z[i] / 20);
      for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) {
        const k = (cx + a) * 100003 + cz + b, o = this.hash.get(k), ex = (cx + a + .5) * 20, ez = (cz + b + .5) * 20, dd = (X[i] - ex) ** 2 + (Z[i] - ez) ** 2;
        if (!o) this.hash.set(k, [i, dd]); else if (dd < o[1]) { o[0] = i; o[1] = dd; }
      }
    }
    // a medio camino entre dos trozos de carretera (horquillas, enlaces) manda el terreno común a ambos
    const ER = this.ER = new Float64Array(n).fill(26), EL = this.EL = new Float64Array(n).fill(26), tmp = { i: 0 };
    for (let i = 0; i < n; i++) for (const sd of [1, -1]) {
      const L = sd > 0 ? this.LR : this.LL, w = this.HW[i]; let m = L[i] < w + 40 ? Math.max(.6, L[i] - w) : 40;
      for (let e = 1.5; e < m; e += 1.5) { const d = sd * (w + e), x = X[i] - TZ[i] * d, z = Z[i] + TX[i] * d; this.locate(x, z, -1, tmp); if (tmp.i >= 0 && Math.abs(tmp.i - i) > 15 && Math.abs(tmp.d) < w + e - .4) { m = Math.max(.6, e - .7); break; } }
      if (m < 39) { L[i] = w + m; (sd > 0 ? ER : EL)[i] = Math.min(26, m); }
    }
    for (const A of [ER, EL]) { const c = A.slice(); for (let i = 1; i < n - 1; i++) A[i] = Math.min(c[i - 1], c[i], c[i + 1]); }
    // glorietas: la altura se consulta siempre al eje más próximo; puente: se marcan las filas sobre la trinchera
    this.cold2 = new Uint8Array(n); this.rings = (data.ring || []).map(q => ({ x: q.x, z: -q.y, r: q.r, a: q.i[0], b: q.i[1] })); this.skip = new Uint8Array(n);
    for (const q of this.rings) { q.r = 1e9; for (let i = q.a; i <= q.b; i++) q.r = Math.min(q.r, Math.hypot(X[i] - q.x, Z[i] - q.z)); }
    for (const q of this.rings) for (let i = Math.max(0, q.a - 40); i < q.b + 40; i++) { const D = Math.hypot(X[i] - q.x, Z[i] - q.z); if (D < q.r + 26) this.cold2[i] = 1; if (D < q.r + 13) { this.skip[i] = 1; if (D < q.r + 2) { const inn = (q.x - X[i]) * -TZ[i] + (q.z - Z[i]) * TX[i] > 0 ? 1 : -1; q.sd = inn; } } }
    { const f = new Float64Array(n); for (let i = 0; i < n; i++) if (this.cold2[i]) for (let k = Math.max(0, i - 9); k <= Math.min(n - 1, i + 9); k++) f[k] = 1; this.FL = sm(f, 8); for (let i = 0; i < n; i++) { if (this.cold2[i]) this.FL[i] = 1; this.BANK[i] *= 1 - this.FL[i]; } if (this.es && !this.nu) { const B = sm(this.BANK, 2); for (let i = 0; i < n; i++) this.BANK[i] = this.cold2[i] ? 0 : B[i]; } }
    this.brg = null; if (data.bridge && data.bridge.length) { const ib = data.bridge[0]; let a = ib, b = ib; const dp = i => H[i] - this.groundH(X[i], Z[i]) > 1.1; while (this.skip[a] === 1) { a++; b++; } while (a > ib - 14 && dp(a - 1) && this.skip[a - 1] !== 1) a--; while (b < ib + 20 && dp(b + 1) && this.skip[b + 1] !== 1) b++; this.brg = { a, b, i: ib }; for (let i = a - 14; i < b + 15; i++) { const q = 3.2 + Math.max(0, a - i, i - b) * 1.6; ER[i] = Math.min(ER[i], q); EL[i] = Math.min(EL[i], q); } for (let i = a; i < b; i++) this.skip[i] = 2; }
    if (this.tr) { this.MD = Float32Array.from(data.mud); this.FD = data.ford; }
    this._o = { i: 0, f: 0, s: 0, d: 0 }; this._o2 = { i: 0, f: 0, s: 0, d: 0 };
    this.buildNotes();
  }
  cold(x, z) { const o = this.hash.get(Math.floor(x / 20) * 100003 + Math.floor(z / 20)); return o ? o[0] : -1; }
  // punto más cercano del eje. hint = índice previo (o -1). d>0 a la derecha del sentido de marcha.
  locate(x, z, hint, out) {
    out = out || this._o; let i = hint, n = this.n;
    if (i < 0) { i = this.cold(x, z); if (i < 0) { out.i = -1; out.d = 999; out.s = -9999; return out; } let bd = 1e18, bi = i; for (let k = Math.max(0, i - 18); k < Math.min(n, i + 19); k++) { const q = (this.X[k] - x) ** 2 + (this.Z[k] - z) ** 2; if (q < bd) { bd = q; bi = k; } } i = bi; }
    else { let q = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; for (let g = 0; g < 60; g++) { let m = i, mq = q; if (i > 0) { const a = (this.X[i - 1] - x) ** 2 + (this.Z[i - 1] - z) ** 2; if (a < mq) { mq = a; m = i - 1; } } if (i < n - 1) { const a = (this.X[i + 1] - x) ** 2 + (this.Z[i + 1] - z) ** 2; if (a < mq) { mq = a; m = i + 1; } } if (m === i) break; i = m; q = mq; } }
    const dx = x - this.X[i], dz = z - this.Z[i]; let al = dx * this.TX[i] + dz * this.TZ[i]; const L = this.step;
    let j = al >= 0 ? i : i - 1; if (j < 0) j = 0; if (j > n - 2) j = n - 2;
    const ax = this.X[j], az = this.Z[j], bx = this.X[j + 1] - ax, bz = this.Z[j + 1] - az, l2 = bx * bx + bz * bz;
    const f = clamp(((x - ax) * bx + (z - az) * bz) / l2, 0, 1);
    const px = x - ax - bx * f, pz = z - az - bz * f, side = bx * pz - bz * px;
    out.i = j; out.f = f; out.s = (j + f) * L - this.pre; out.d = Math.sign(side) * Math.hypot(px, pz); return out;
  }
  relocate(x, z, hint, out) { // eje del coche: si ha atajado y está más cerca de otro trozo, pasa a ese
    const o = this.locate(x, z, hint, out); if (o.i < 0) return o; if (this.nu && o.i > this.n - 3 && o.f > .98) { const c = this.locate(x, z, 0, this._o4 = this._o4 || {}); if (c.f > 0) { o.i = c.i; o.f = c.f; o.s = c.s; o.d = c.d; return o; } } const L = this.lerp(o.d > 0 ? this.LR : this.LL, o); if (Math.abs(o.d) > L + .8 && Math.abs(o.d) > 6) { const c = this.locate(x, z, -1, this._o4 = this._o4 || {}); if (c.i >= 0 && Math.abs(c.i - o.i) > 12 && Math.abs(c.i - o.i) < 500 && Math.abs(c.d) < Math.abs(o.d) - .8) { o.cut = c.i - o.i; o.i = c.i; o.f = c.f; o.s = c.s; o.d = c.d; } } return o;
  }
  lerp(A, o) { return A[o.i] + (A[o.i + 1] - A[o.i]) * o.f; }
  // altura suave del eje (cúbica) para que la suspensión no note los vértices
  axisH(o) { const H = this.H, i = o.i, f = o.f, a = H[Math.max(0, i - 1)], b = H[i], c = H[i + 1], d = H[Math.min(this.n - 1, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  groundH(x, z) {
    const g = this.g; let u = clamp((x - g.x0) / g.c, 0, g.w - 1.001), v = clamp((-z - g.y0) / g.c, 0, g.h - 1.001);
    const i = u | 0, j = v | 0, W = g.w, A = this.ground, k = j * W + i; u -= i; v -= j;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + W] * (1 - u) + A[k + W + 1] * u) * v;
  }
  maskAt(x, z) { const g = this.g, i = clamp(Math.round((x - g.x0) / g.mc), 0, g.mw - 1), j = clamp(Math.round((-z - g.y0) / g.mc), 0, g.mh - 1); return this.mask[j * g.mw + i]; }
  // fracción 0..1 de "carretera lateral o patio" para tapar la cuneta
  flatAt(x, z) {
    const g = this.g, u = (x - g.x0) / g.mc, v = (-z - g.y0) / g.mc, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= g.mw - 1 || j >= g.mh - 1) return 0;
    const M = this.mask, k = j * g.mw + i, q = c => c === 6 || c === 3 || c > 9 ? 1 : 0, f = u - i, h = v - j;
    return (q(M[k]) * (1 - f) + q(M[k + 1]) * f) * (1 - h) + (q(M[k + g.mw]) * (1 - f) + q(M[k + g.mw + 1]) * f) * h;
  }
  // Nordschleife: sección de 17 alturas medidas por láser y perfiles del terreno a cada lado
  railOff(s, q) { const v = this.RL[this.idx(s) * 2 + (q > 0 ? 0 : 1)]; return v === 255 ? 1.6 : v / 20; }
  crossH(o, d) { const w = this.lerp(this.HW, o), u = clamp((d / w + 1) * 8, 0, 15.999), c = u | 0, g = u - c, C = this.CR, a = o.i * 17 + c, b = a + 17, p = C[a] + (C[a + 1] - C[a]) * g, q = C[b] + (C[b + 1] - C[b]) * g; return (p + (q - p) * o.f) / 2000; }
  profileNU(o, x, z, micro) {
    if (o.i > this.n - 2) { o.i = this.n - 2; o.f = 1; }
    const w = this.lerp(this.HW, o), ad = Math.abs(o.d), e = ad - w; if (e <= 0) return this.axisH(o) + this.crossH(o, o.d) + (micro ? this.bumps(o.s, o.d) : 0);
    if (e >= 30) return this.groundH(x, z); const sd = o.d > 0 ? 0 : 1; let j = 0; while (j < 7 && e > EO[j + 1]) j++; const f = (e - EO[j]) / (EO[j + 1] - EO[j]), a = (o.i * 2 + sd) * 9 + j, b = a + 18, S = this.SD, p = S[a] + (S[a + 1] - S[a]) * f, q = S[b] + (S[b + 1] - S[b]) * f; let h = (p + (q - p) * o.f) / 100 + this.d.z0;
    if (e < 1.2) { const k = this.axisH(o) + this.crossH(o, o.d); h += (k - (S[a - j] + (S[b - j] - S[a - j]) * o.f) / 100 - this.d.z0) * (1 - e / 1.2); if (e < .85 && this.KB[o.i * 2 + sd]) h += .025 * smooth(0, .12, e) * (1 - smooth(.7, .85, e)) + (micro ? .007 * Math.sin(o.s * 7) : 0); }
    if (e > 2) h += (noise2(x * .45, z * .45) - .5) * .10 * smooth(2, 5, e); if (e > 22) h += (this.groundH(x, z) - h) * smooth(22, 30, e); return h;
  }
  // glorietas: el anillo es llano y los accesos se funden con él, sin escalón entre un carril y otro
  profile(o, x, z, micro) {
    if (this.nu) return this.profileNU(o, x, z, micro); const h = this.profile0(o, x, z, micro);
    for (const q of this.rings) { if (o.i < q.a - 60 || o.i > q.b + 60) continue; const D = Math.hypot(x - q.x, z - q.z), w = this.HW[(q.a + q.b) >> 1]; if (D < q.r - w || D > q.r + w + 13) continue; const k = 1 - smooth(q.r + w + .4, q.r + w + 13, D), y = this.H[(q.a + q.b) >> 1]; return h + (y - .016 * Math.min(D - q.r + w, 2 * w) + .07 - h) * k; }
    return h;
  }
  profile0(o, x, z, micro) { // altura con la sección completa
    const w = this.lerp(this.HW, o), ad = Math.abs(o.d), zc = this.axisH(o), bank = this.lerp(this.BANK, o);
    let h = zc - Math.min(ad, w + 1) * (this.es ? .016 * (1 - this.FL[o.i]) : .024) + clamp(o.d, -w - 1, w + 1) * -bank;
    if (this.tr && ad < 1.9) { const m = this.lerp(this.MD, o); h += -(.02 + .11 * m) * Math.exp(-(((ad - .88) / .34) ** 2)) + .03 * m * Math.exp(-((ad / .4) ** 2)); } // roderas
    if (ad <= w) { if (micro) h += this.bumps(o.s, o.d); return h; }
    const e = ad - w, Rg = this.lerp(o.d > 0 ? this.ER : this.EL, o); // más allá del borde: arcén, cuneta, contratalud y terreno
    if (this.es && this.cold2[o.i]) for (const q of this.rings) if (o.i >= q.a - 6 && o.i <= q.b + 6) { const D = Math.hypot(x - q.x, z - q.z); if (D < q.r - w + .2) return this.H[o.i] + .09 * smooth(0, .5, q.r - w + .2 - D) + 1.1 * smooth(1.8, 9, q.r - w - D); }
    if (e > Rg + 8) return this.groundH(x, z);
    const fl = this.flatAt(x, z), sc = Math.min(1, Rg / 7), dep = this.gw ? .05 : this.es || this.ba ? (.10 + .22 * noise2(o.s / 45, o.d > 0 ? 9 : 2)) * (1 - fl) * sc : (.42 + .34 * noise2(o.s / 45, o.d > 0 ? 9 : 2)) * (1 - fl * .92) * sc;
    const ditch = -dep * smooth(.6, 2.0, e) * (1 - smooth(2.4, 5, e)) - .05 * smooth(0, .5, e);
    const gr = this.groundH(x, z), t = smooth(Math.min(1.8, Rg * .3), Rg, e);
    h += ditch; h = h + (gr - h) * t;
    if (e > 1) h += (noise2(x * .45, z * .45) - .5) * .22 * smooth(1, 4, e) * (1 - fl) * (1 - smooth(Rg * .7, Rg, e) * (Rg < 25 ? 1 : 0));
    return h;
  }
  bumps(s, d) { // gravilla compacta: ondulación fina y rizado en frenadas
    const b = this.rough ? this.rough : 1, r = (noise2(s * .9, d * 1.3) - .5) * .022 + (noise2(s * .28, d * .6 + 40) - .5) * .03;
    const rut = -.012 * Math.exp(-(((Math.abs(d) - .85) / .33) ** 2));
    return (this.nu ? r * .10 : this.es ? r * .3 : this.tr ? r * 1.3 + (noise2(s * .16, d * .3 + 80) - .5) * .07 + (noise2(s * .5, d * .9 + 20) - .5) * .018 : this.ba ? r * 1.5 + rut * 1.6 + (noise2(s * .13, d * .22 + 80) - .5) * .05 : r + rut) * b;
  }
  heightAt(x, z, hint, micro) {
    const o = this.locate(x, z, hint >= 0 && this.cold2[hint] ? -1 : hint, this._o2);
    if (o.i < 0) return this.groundH(x, z);
    return this.profile(o, x, z, micro);
  }
  // consulta para las ruedas: altura, normal, agarre
  sample(x, z, hint, r) {
    if (this.nu && (hint > this.n - 4 || hint < 2)) hint = -1;
    const o = this.locate(x, z, hint, this._o); r.i = o.i; r.s = o.s; r.d = o.d; r.mud = r.wet = 0;
    const e = .22; let h, hx, hz;
    if (o.i < 0) { h = this.groundH(x, z); hx = this.groundH(x + 1, z); hz = this.groundH(x, z + 1); r.nx = -(hx - h); r.nz = -(hz - h); }
    else { if (this.cold2[o.i]) { const q = this.locate(x, z, -1, this._o3 = this._o3 || {}); if (q.i >= 0) { o.i = q.i; o.f = q.f; o.d = q.d; } } h = this.profile(o, x, z, true); const i = o.i; hx = this.heightAt(x + e, z, i, true); hz = this.heightAt(x, z + e, i, true); r.nx = -(hx - h) / e; r.nz = -(hz - h) / e; }
    const l = 1 / Math.hypot(r.nx, 1, r.nz); r.nx *= l; r.ny = l; r.nz *= l; r.h = h;
    const w = o.i < 0 ? 0 : this.lerp(this.HW, o), ad = Math.abs(o.d);
    if (o.i >= 0 && ad < w + (this.nu && this.KB[o.i * 2 + (o.d > 0 ? 0 : 1)] ? .85 : .35)) { // línea barrida: más agarre en las rodadas, gravilla suelta fuera
      const rut = Math.exp(-(((ad - .95) / .55) ** 2)), loose = smooth(w - 1.0, w + .1, ad);
      r.surf = SURF.ROAD; if (this.nu) { const g = smooth(w - .1, w + .3, ad); r.mu = this.grip * (1 - .06 * g); r.drag = .009; r.loose = .02 + .05 * g; } else if (this.es) { const g = smooth(w - .55, w + .1, ad); r.mu = this.grip * (1 - .22 * g); r.drag = .009 + .03 * g; r.loose = .02 + .5 * g; } else if (this.tr) { const m = this.lerp(this.MD, o); r.mud = m; r.mu = .96 + .03 * rut - .09 * loose - .24 * m; r.drag = .016 + .042 * m + .03 * loose; r.loose = .4 + .3 * loose; } else if (this.ba) { r.mu = 1 + .03 * rut - .10 * loose; r.drag = .014 + .03 * loose; r.loose = .5 + .5 * loose; } else { r.mu = 1 + .04 * rut - .14 * loose; r.drag = .012 + .035 * loose; r.loose = .35 + .65 * loose; }
    } else {
      const m = this.maskAt(x, z);
      if (m === 10) { r.surf = SURF.SIDE; r.mu = 1.25; r.drag = .012; r.loose = .1; }
      else if (m === 6 || m === 11) { r.surf = SURF.SIDE; r.mu = .92; r.drag = .02; r.loose = .7; }
      else if (m === 2 && !this.tr && h < this.groundH(x, z) + .3 && ad > w + 8) { r.surf = SURF.WATER; r.mu = .35; r.drag = .5; r.loose = 0; }
      else if (this.ba && m !== 0) { r.surf = ad < w + 5 ? SURF.VERGE : m === 1 ? SURF.FIELD : SURF.FOREST; r.mu = .84; r.drag = m === 1 ? .055 : .042; r.loose = .75; } // monte bajo y rastrojo: suelo duro, se puede cruzar
      else if (ad < w + 5) { r.surf = SURF.VERGE; r.mu = .68; r.drag = .075; r.loose = .45; }
      else if (m === 1 || m === 8 || m === 9) { r.surf = SURF.FIELD; r.mu = .62; r.drag = .085; r.loose = .5; }
      else if (m === 3) { r.surf = SURF.YARD; r.mu = .74; r.drag = .035; r.loose = .3; }
      else { r.surf = SURF.FOREST; r.mu = .58; r.drag = .13; r.loose = .3; }
    }
    if (this.tr && o.i >= 0) for (const [s, lv] of this.FD) if (Math.abs(o.s - s) < 26 && ad < 36) { const q = lv - h; if (q > 0) { r.wet = q; r.drag += Math.min(.24, q * .42); r.mu = Math.min(r.mu, .74); } break; } // vado: el agua frena
    return r;
  }
  sunk(s, y) { for (const [q, lv] of this.FD || []) if (Math.abs(s - q) < 30) return y < lv + .02; return false; }
  pose(s, d = 0) {
    const u = clamp((s + this.pre) / this.step, 0, this.n - 1.001), i = u | 0, f = u - i, x = this.X[i] + (this.X[i + 1] - this.X[i]) * f, z = this.Z[i] + (this.Z[i + 1] - this.Z[i]) * f;
    const tx = this.TX[i] + (this.TX[i + 1] - this.TX[i]) * f, tz = this.TZ[i] + (this.TZ[i + 1] - this.TZ[i]) * f, l = Math.hypot(tx, tz);
    const px = x - tz / l * d, pz = z + tx / l * d;
    return { x: px, z: pz, y: this.heightAt(px, pz, i, false), tx: tx / l, tz: tz / l, i };
  }
  idx(s) { return clamp(Math.round((s + this.pre) / this.step), 0, this.n - 1); }
  buildNotes() { // notas de copiloto a partir de la geometría real
    const n = this.n, KS = this.KS, N = []; let i = 0; const th = 1 / 420;
    while (i < n) {
      if (Math.abs(KS[i]) < th) { i++; continue; }
      const sg = Math.sign(KS[i]); let j = i, pk = 0, pi = i, ang = 0;
      while (j < n && KS[j] * sg > th * .6) { const a = Math.abs(KS[j]); if (a > pk) { pk = a; pi = j; } ang += a * 2; j++; }
      const s0 = i * 2 - this.pre, s1 = j * 2 - this.pre, R = 1 / pk; ang *= 180 / Math.PI;
      if (ang > 7) {
        let g = R < 17 ? 1 : R < 34 ? 2 : R < 58 ? 3 : R < 95 ? 4 : R < 160 ? 5 : 6; if (R < 24 && ang > 125) g = 0;
        const pos = (pi - i) / Math.max(1, j - i);
        N.push({ t: 'c', s: s0, e: s1, dir: sg > 0 ? 'R' : 'L', g, long: s1 - s0 > 110 && g < 6, tight: pos > .72 && g < 6 && s1 - s0 > 50, opens: pos < .25 && g < 5 && s1 - s0 > 50, ang });
      }
      i = j + 1;
    }
    const KVs = this.KV; let a = 0;
    while (a < n) { if (KVs[a] > (this.nu ? -.0029 : -.0052)) { a++; continue; } let b = a, m = 0, mi = a; while (b < n && KVs[b] < (this.nu ? -.0020 : -.0038)) { if (KVs[b] < m) { m = KVs[b]; mi = b; } b++; }
      const s = mi * 2 - this.pre; N.push({ t: Math.abs(m) > (this.nu ? .0040 : .0085) ? 'j' : 'r', s, e: s, k: m, big: Math.abs(s - (this.d.yjump ?? -1e4)) < 25 }); a = b + 1; }
    N.sort((p, q) => p.s - q.s);
    for (const c of this.d.junctions || [this.d.corner, this.d.junction]) { let b = null; for (const q of N) if (q.t === 'c' && Math.abs((q.s + q.e) / 2 - c) < 40 && (!b || q.g < b.g)) b = q; if (b) b.junction = true; }
    if (this.d.names) this.d.names.forEach(([s, t], k) => { const e = Math.min(s + 330, (this.d.names[k + 1]?.[0] ?? 1e9) - 5); let b = null; for (const q of N) if (q.t === 'c' && q.e > s + 12 && q.s < e && !q.name && (!b || q.g < b.g)) b = q; if (b) b.name = t; });
    this.notes = N.filter(q => q.s > -20 && q.s < this.length);
  }
}
