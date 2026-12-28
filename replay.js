// Repetición: guarda la carrera tal como ha ocurrido y la vuelve a pasar con cámaras de realización
import * as T from './lib/three.module.js';
const $ = i => document.getElementById(i), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const N = 71, BK = 4096, RATE = 1 / 30, LONG = 2700; // valores por muestra, muestras por bloque, separación y duración máxima (s)
const LIN = [11, 12, 14, 15, 17, 18, 19, 20, 21, 27, 28, 29, 30]; // los que se interpolan sin más

export class Rec {
  constructor(car) { this.c = car; this.B = []; this.n = 0; this.t = 0; this.acc = 1; this.ev = []; this.marks = []; this.off = 0; this.last = -9; }
  // para guardarla en el navegador: los objetos golpeados se apuntan por su sitio
  pack(t) { const n = this.n, D = new Float32Array(n * N); this.B.forEach((b, i) => { const m = Math.min(BK, n - i * BK); if (m > 0) D.set(m < BK ? b.subarray(0, m * N) : b, i * BK * N); }); const o = m => m && { x: m.x, y: m.y, z: m.z, kind: m.kind }; return { v: 1, N, n, t, D, dmg: this.c.damageOn, L: this.c.t.n, ev: this.ev.map(([q, [k, a, b, w]]) => [q, k === 'break' ? [k, a, o(b)] : [k, a, b, o(w)]]), marks: this.marks.map(m => ({ ...m })) }; }
  static unpack(o, car, world) { if (!o || o.v !== 1 || o.N !== N || o.L !== car.t.n || o.n < 10) return null; const r = new Rec(car); r.n = o.n; r.marks = o.marks; car.damageOn = o.dmg; for (let i = 0; i < o.n; i += BK) r.B.push(o.D.subarray(i * N, Math.min(o.n, i + BK) * N)); r.ev = o.ev.map(([q, e]) => { if (e[0] === 'break') { const b = e[2]; e[2] = (world.near(b.x, b.z) || []).find(m => m.kind === b.kind && Math.hypot(m.x - b.x, m.z - b.z) < .3) || b; } return [q, e]; }); return r; }
  at(i) { return this.B[i / BK | 0]; }
  mark(k, n) { if (this.t - this.last < 1.5 && this.marks.length) { const m = this.marks[this.marks.length - 1]; if (k > m.k) { m.k = k; m.n = n; } return; } this.last = this.t; this.marks.push({ t: this.t, k, n }); }
  add(dt, clock, laps, run, off) {
    if (this.t > LONG) return; const c = this.c; this.t += dt; this.acc += dt;
    for (const e of c.ev) { this.ev.push([this.t, e.slice()]); const [k, a] = e; if (run) { if (k === 'crash' && a > 1.2) this.mark(2, 'Golpe'); else if (k === 'cut') this.mark(3, 'Atajo, +10 s'); else if (k === 'puncture') this.mark(4, 'Pinchazo'); } }
    if (run && off && c.speed > 3) { if ((this.off += dt) > .35 && this.off - dt <= .35) this.mark(1, 'Fuera de la pista'); } else this.off = 0;
    if (this.acc < RATE - .002) return; this.acc = Math.min(this.acc - RATE, RATE); const i = this.n++, o = i % BK * N; if (!o) this.B.push(new Float32Array(BK * N)); const A = this.at(i);
    A.set([this.t, ...c.pos, ...c.q, ...c.v, c.steer, c.rpm, c.gear, c.thr, c.in.brk || 0, c.in.hb || 0, c.boost, c.eP || 0, c.soc, c.drs, c.shift, c.s, c.d, c.hint, clock, c.dmg.engine, c.scrape || 0, ...c.gforce, c.dead ? 1 : 0, laps], o);
    for (let k = 0, w = o + 33; k < 4; k++, w += 9) { const h = c.wh[k]; A[w] = h.comp; A[w + 1] = h.ang; A[w + 2] = h.slip; A[w + 3] = h.Fz; A[w + 4] = h.on ? 1 : 0; A[w + 5] = h.flat; A[w + 6] = h.bent; A[w + 7] = h.gx ?? c.pos[0]; A[w + 8] = h.gz ?? c.pos[2]; } A[o + 69] = c.dmg.body; A[o + 70] = c.dmg.aero; if (this.rv) for (const { r, d } of this.rv) { const k = r.car; d.push(...k.pos, ...k.q, k.steer, k.wh[0].ang, (k.wh[0].comp + k.wh[1].comp) / 2, (k.wh[2].comp + k.wh[3].comp) / 2, r.off ? 0 : 1); }
  }
}

// una repetición guardada por circuito, recorrido y coche: la del mejor tiempo
let dbp; const db = () => dbp ||= new Promise((ok, ko) => { const q = indexedDB.open('racingdriven', 1); q.onupgradeneeded = () => q.result.createObjectStore('rep'); q.onsuccess = () => ok(q.result); q.onerror = () => { dbp = null; ko(q.error); }; });
export const putRep = async (k, o) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction('rep', 'readwrite'); t.objectStore('rep').put(o, k); t.oncomplete = () => ok(); t.onabort = t.onerror = () => ko(t.error); }); };
export const getRep = async k => { const d = await db(); return new Promise((ok, ko) => { const q = d.transaction('rep').objectStore('rep').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); };

const MODES = [[-1, 'Automática'], [4, 'Helicóptero'], [3, 'Tramo'], [0, 'Persecución'], [1, 'Capó'], [2, 'Habitáculo']], SPD = [1, 2, .5, .25];
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), qa = new T.Quaternion(), qb = new T.Quaternion();
export class Replay {
  // o: tvKa (punto de cámara del karting), done (al terminar), msg (rótulo)
  constructor(g, rec, o) {
    this.g = g; this.r = rec; this.o = o; this.t = 0; this.i = 0; this.e = 0; this.mi = 0; this.rate = 1; this.play = true; this.mode = 0; this.shot = null; this.end = rec.B.length ? rec.at(rec.n - 1)[(rec.n - 1) % BK * N] : 0; this.t = this.r0 = rec.B[0][0]; this.car = rec.c;
    this.zones(); this.plan(); this.ui(); this.seek(this.r0);
  }
  get cam() { const m = MODES[this.mode][0]; return m < 0 ? this.shot ? this.shot.heli ? 4 : 3 : 3 : m; }
  get clock() { return this.ck; }
  val(i, k) { return this.r.at(i)[i % BK * N + k]; }
  find(t) { let a = 0, b = this.r.n - 1; while (a < b - 1) { const m = a + b >> 1; this.val(m, 0) <= t ? a = m : b = m; } return a; }
  sAt(t) { return this.val(this.find(t), 22); }
  // ---------------- realización: tramo en curvas y saltos, helicóptero en las partes largas
  zones() {
    const t = this.g.track, Z = []; for (const n of t.notes || []) { if (!(n.t === 'c' && n.g <= 4 || n.t === 'j')) continue; const a = n.s - 45, b = (n.e ?? n.s) + 40, l = Z[Z.length - 1]; if (l && a < l[1] + 50) l[1] = Math.max(l[1], b); else Z.push([a, b]); } this.Z = Z;
  }
  plan() {
    const S = this.S = [], ka = this.g.track.ka, T1 = this.end, st = .1, n = Math.ceil((T1 - this.r0) / st) + 1, s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = this.sAt(this.r0 + i * st);
    const zi = q => ka ? [q - 1e4, q + 1e4] : this.Z.find(z => q > z[0] && q < z[1]); let i = 0, nt = 0, h = 0;
    const go = (from, fn, lo, hi) => { let j = from; while (j < n - 1 && (j - from) * st < hi && ((j - from) * st < lo || !fn(s[j]))) j++; return n - 1 - j < 25 ? n - 1 : j; };
    while (i < n - 1) {
      const q = s[i], z = zi(q + 4), v = Math.max(4, (s[Math.min(n - 1, i + 30)] - q) / 3); let j, heli = false;
      if (!i) j = go(i, u => u > q + 45, 4, 9); // la salida, desde la cuneta
      else if (z && nt < (ka ? 4 : 5)) { const L = clamp(v * 5, ka ? 45 : 60, 190); let e = q + L; if (z[1] > e && z[1] - e < L * .45) e = z[1]; e = Math.min(e, z[1]); j = go(i, u => u > e, 3, 9); }
      else if (z) { heli = true; j = go(i, () => false, 6, 6); }
      else { j = go(i, u => zi(u + 4), 0, 11); if ((j - i) * st < 3.2 && j < n - 1) { if (nt < 5) j = go(i, () => false, 4, 4); else { heli = true; j = go(i, () => false, 5, 5); } } else heli = true; }
      S.push({ a: this.r0 + i * st, b: this.r0 + j * st, heli, v: heli ? h++ % 3 : 0 }); nt = heli ? 0 : nt + 1; i = j;
    }
  }
  // punto junto a la pista desde el que se ve pasar el coche durante todo el plano
  spot(a, b) {
    const g = this.g, t = g.track, w = g.world, P = []; for (let k = 0; k < 9; k++) { const i = this.find(lerp(a, b, k / 8)); P.push([this.val(i, 1), this.val(i, 2) + .5, this.val(i, 3), this.val(i, 22)]); }
    if (t.ka) return this.o.tvKa(P[4][3]); const lo = P[0][3], L = clamp(P[8][3] - lo, 10, 230), o = {}; let best = null, bs = 1e9;
    for (const u of [.5, .36, .64, .24, .78]) for (const sd of [1, -1]) for (const e of [3, 5.5, 9]) for (const y0 of [1.7, 3.6]) {
      const s = lo + L * u, i = t.idx(s), q = t.pose(s, sd * (t.HW[i] + e)), y = q.y + y0; let c = Math.abs(u - .5) * 1.5 + e * .07 + (y0 > 2 ? .25 : 0); t.locate(q.x, q.z, -1, o); if (o.i >= 0 && Math.abs(o.d) < t.HW[o.i] + 1.4) continue; if (t.maskAt?.(q.x, q.z) === 2 && !t.nu && !t.es) c += 4;
      { let b = 0; if (w.cell) for (const a of [0, 1, 2, 3, 4]) { const A = w.cell(Math.floor((q.x + [0, 4, -4, 0, 0][a]) / 50), Math.floor((q.z + [0, 0, 0, 4, -4][a]) / 50)).a; for (let k = 0; k < A.length && !b; k += 8) if (Math.hypot(A[k] - q.x, A[k + 2] - q.z) < 4.2) b = 1; if (b) break; } if (b) c += 1.8; }
      for (const a of [0, 1, 2, 3, 4]) if ((w.near(q.x + [0, 4, -4, 0, 0][a], q.z + [0, 0, 0, 4, -4][a]) || []).some(m => m.kind === 'tree' && Math.hypot(m.x - q.x, m.z - q.z) < 4.2)) { c += 1.4; break; }
      for (const m of w.near(q.x, q.z) || []) if (!m.gone && Math.hypot(m.x - q.x, m.z - q.z) < (m.box || m.r || .2) + 1.3) c += 9; for (const m of w.crowd || []) if (Math.abs(m.x - q.x) < 1.6 && Math.abs(m.z - q.z) < 1.6) c += 5;
      const bd = (w.boards || []).filter(m => Math.hypot(m.x - q.x, m.z - q.z) < 14); for (const m of bd) if (Math.hypot(m.x - q.x, m.z - q.z) < 2.5) c += 6;
      for (let k = 0; k < 9; k++) { const p = P[k], D = Math.hypot(p[0] - q.x, p[2] - q.z), n = Math.min(40, Math.ceil(D / 4)); if (D < 2.6) c += 6; if (D > 130) c += .5; for (let j = 1; j < n; j++) { const f = j / n, x = lerp(q.x, p[0], f), z = lerp(q.z, p[2], f), h = lerp(y, p[1], f); if (t.heightAt(x, z, -1, false) > h) { c += k > 1 && k < 7 ? 2 : 1.2; break; } let hit = 0; for (const m of w.near(x, z) || []) if (!m.gone && h < (m.y ?? h) + (m.h ?? 9) + 1 && Math.hypot(m.x - x, m.z - z) < (m.box || m.r || .2) + (m.kind === 'tree' ? 1.1 : .3)) hit = 1; if (j < 5) for (const m of bd) if (Math.hypot(m.x - x, m.z - z) < 2 && h < m.y + 1.9) hit = 1; if (hit) { c += k > 1 && k < 7 ? 1.1 : .6; break; } } }
      if (c < bs) { bs = c; best = new T.Vector3(q.x, y, q.z); }
    }
    return best || new T.Vector3(P[4][0], P[4][1] + 12, P[4][2]);
  }
  cut() { const g = this.g; g.camV = null; g.fov = 0; g.post.first = true; }
  camera(dt) { // devuelve el ángulo de visión
    const g = this.g, c = g.car, C = g.cam, t = g.track, auto = this.mode === 0, heli = this.cam === 4; let sh = this.shot;
    if (!auto) { if (heli) sh = this.fix ||= { v: 0 }; else { const e = this.man; if (!e || this.t < e.a || this.t > e.b) { this.man = { a: this.t, b: Math.min(this.end + 1, this.t + 5.5) }; this.cut(); } sh = this.man; } }
    v1.set(...c.pos); v2.copy(v1).addScaledVector(v3.set(...c.v), heli ? .22 : .05); v2.y = c.pos[1] + .2;
    if (heli) {
      const a = t.pose(c.s - 30), b = t.pose(c.s + 45), k = t.ka ? .5 : 1, nd = t.ka ? Math.atan2(c.v[0], c.v[2]) : Math.atan2(b.x - a.x, b.z - a.z); if (!g.camV) { g.camV = { h: nd, y: null, u: 0, l: v2.clone() }; } const m = g.camV; let e = nd - m.h; e = Math.atan2(Math.sin(e), Math.cos(e)); if (c.speed > 2) m.h += e * Math.min(1, dt * 1.3); m.u += dt;
      const an = m.h + [Math.PI + .28 - m.u * .02, .30 + m.u * .02, Math.PI - .55 + m.u * .075][sh.v], D = (27 + c.speed * .16) * k, H = (21 + c.speed * .08) * k, x = c.pos[0] + Math.sin(an) * D, z = c.pos[2] + Math.cos(an) * D, y = Math.max(c.pos[1] + H, t.heightAt(x, z, -1, false) + (t.ka ? 6 : 17)); m.y = m.y === null ? y : m.y + (y - m.y) * Math.min(1, dt * 1.6);
      C.position.set(x + Math.sin(m.u * .9) * .25, m.y + Math.sin(m.u * 1.3) * .18, z); m.l.lerp(v2, Math.min(1, dt * 9)); if (m.l.distanceTo(v2) > 14) m.l.copy(v2); C.up.set(0, 1, 0); C.lookAt(m.l); return 44;
    }
    sh.p ||= this.spot(sh.a, sh.b); if (!g.camV) g.camV = { l: v2.clone() }; const l = g.camV.l; l.lerp(v2, Math.min(1, dt * 13)); if (l.distanceTo(v2) > 12) l.copy(v2); C.position.copy(sh.p); C.up.set(0, 1, 0); C.lookAt(l); return clamp(620 / Math.max(8, C.position.distanceTo(v1)), 11, 60);
  }
  // sonido oído desde la cámara: distancia y efecto Doppler
  ear() { if (this.cam < 3) return [1, 1]; const g = this.g, C = g.cam.position, c = g.car, dx = c.pos[0] - C.x, dy = c.pos[1] - C.y, dz = c.pos[2] - C.z, D = Math.hypot(dx, dy, dz) || 1, vr = (dx * c.v[0] + dy * c.v[1] + dz * c.v[2]) / D; return [clamp(1.25 / (1 + D / 32), .16, 1), this.cam === 3 ? 340 / (340 + clamp(vr, -95, 95)) : 1]; }
  // ---------------- marcha
  pose(t) {
    const c = this.car, r = this.r, i = this.i = this.find(t), j = Math.min(i + 1, r.n - 1), A = r.at(i), B = r.at(j), a = i % BK * N, b = j % BK * N, h = B[b] - A[a]; let f = h > 0 ? clamp((t - A[a]) / h, 0, 1) : 0;
    const vm = Math.hypot(A[a + 8], A[a + 9], A[a + 10]), jump = Math.hypot(B[b + 1] - A[a + 1], B[b + 2] - A[a + 2], B[b + 3] - A[a + 3]) > (vm + 12) * h * 1.6 + .4; if (jump) f = 0; const L = k => A[a + k] + (B[b + k] - A[a + k]) * f;
    const f2 = f * f, f3 = f2 * f, h0 = 2 * f3 - 3 * f2 + 1, h1 = f3 - 2 * f2 + f, h2 = 3 * f2 - 2 * f3, h3 = f3 - f2; for (let k = 0; k < 3; k++) { c.pos[k] = jump ? A[a + 1 + k] : h0 * A[a + 1 + k] + h1 * h * A[a + 8 + k] + h2 * B[b + 1 + k] + h3 * h * B[b + 8 + k]; c.v[k] = L(8 + k); }
    qa.set(A[a + 4], A[a + 5], A[a + 6], A[a + 7]); qb.set(B[b + 4], B[b + 5], B[b + 6], B[b + 7]); qa.slerp(qb, f); qa.normalize(); c.q[0] = qa.x; c.q[1] = qa.y; c.q[2] = qa.z; c.q[3] = qa.w; c.mat();
    [c.steer, c.rpm, c.thr, c.in.brk, c.boost, c.eP, c.soc, c.drs, c.shift, c.scrape] = [11, 12, 14, 15, 17, 18, 19, 20, 21, 27].map(L); c.gforce = [L(28), L(29), L(30)]; c.gear = A[a + 13]; c.in.hb = A[a + 16]; c.s = L(22); c.d = L(23); c.hint = A[a + 24]; this.ck = L(25); c.dmg.engine = A[a + 26]; c.dmg.body = A[a + 69]; c.dmg.aero = A[a + 70]; c.dead = A[a + 31] > 0; this.laps = A[a + 32]; c.speed = Math.hypot(...c.v); c.fwd = -(c.R[2] * c.v[0] + c.R[5] * c.v[1] + c.R[8] * c.v[2]);
    c.wh.forEach((w, k) => { const o = 33 + k * 9; w.comp = L(o); w.ang = L(o + 1); w.slip = L(o + 2); w.Fz = L(o + 3); w.on = A[a + o + 4] > 0; w.flat = A[a + o + 5]; w.bent = A[a + o + 6]; w.gx = L(o + 7); w.gz = L(o + 8); c.t.sample(w.gx, w.gz, w.hint >= 0 && Math.abs(w.hint - c.hint) < 30 ? w.hint : c.hint, w.surf); w.hint = w.surf.i; });
    if (this.jump0 !== i && jump) { this.jump0 = i; this.tele = true; }
  }
  rivals(q) { // los demás coches de la sala, como estaban
    const V = this.r.rv; if (!V) return; const i = this.i, a = this.val(i, 0), j = Math.min(i + 1, this.r.n - 1), h = this.val(j, 0) - a, f = h > 0 ? clamp((this.t - a) / h, 0, 1) : 0; for (const { r, d } of V) { const c = r.car, A = i * 12, B = j * 12, far = Math.hypot(d[B] - d[A], d[B + 2] - d[A + 2]) > 6, u = far ? 0 : f; for (let k = 0; k < 3; k++) { c.pos[k] = lerp(d[A + k], d[B + k], u); c.v[k] = h > 0 && !far ? (d[B + k] - d[A + k]) / h : 0; } qa.set(d[A + 3], d[A + 4], d[A + 5], d[A + 6]).slerp(qb.set(d[B + 3], d[B + 4], d[B + 5], d[B + 6]), u); c.q = [qa.x, qa.y, qa.z, qa.w]; c.mat(); c.steer = lerp(d[A + 7], d[B + 7], u); c.wh.forEach((w, k) => { w.ang = lerp(d[A + 8], d[B + 8], u); w.comp = lerp(d[A + (k < 2 ? 9 : 10)], d[B + (k < 2 ? 9 : 10)], u); }); r.off = !d[A + 11]; r.model.group.visible = !r.off; r.wheels(q); }
  }
  live(e) { const [k, , b] = e; if (k === 'break') b.gone = true; return e; }
  step(dt) { // avanza y deja el coche como estaba; devuelve el tiempo que ha pasado en la repetición
    const g = this.g, c = this.car; c.ev.length = 0; if (this.drag) { this.pose(this.t); this.pick(); g.post.first = true; return 0; } let q = this.play ? dt * this.rate : 0; if (this.t + q >= this.end) { this.t = this.end; q = 0; if (this.play) { this.play = false; this.o.done(); return 0; } } this.t += q; this.tele = false; this.pose(this.t); if (this.tele) { g.fx.tr.forEach(t => t.on = false); g.world.boot = true; this.cut(); }
    const E = this.r.ev; while (this.e < E.length && E[this.e][0] <= this.t) c.ev.push(this.live(E[this.e++][1].slice())); const M = this.r.marks; while (this.mi < M.length && M[this.mi].t <= this.t) this.o.msg(M[this.mi++].n);
    this.pick(); this.bar(); return q;
  }
  pick() { const s = this.S.find(s => this.t < s.b) || this.S[this.S.length - 1]; if (s !== this.shot) { this.shot = s; if (this.mode === 0) { this.cut(); this.lab(); } } }
  seek(t) { // al saltar se rehace el estado: daños, balizas rotas y huellas
    const g = this.g, c = this.car, W = g.world; const p0 = c.pos.slice(); t = clamp(t, this.r0, this.end); g.model.repair(); W.broken.forEach(o => o.gone = false); W.broken.clear(); W.crowd?.forEach(q => { q.ox = q.oz = 0; }); g.fx.clear(); const E = this.r.ev; this.e = 0; this.t = t; this.pose(t);
    while (this.e < E.length && E[this.e][0] <= t) { const [k, a, b] = E[this.e++][1]; if (k === 'break') { b.gone = true; W.broken.add(b); } else if (c.damageOn && (k === 'thud' && a > 4 || k === 'crash' && a > 1)) g.model.deform(b, k === 'thud' ? a * .45 : a); }
    g.model.dirt.value = Math.min(.82, (t - this.r0) * (g.track.tr ? .005 : g.track.es ? .0002 : .0012)); this.mi = this.r.marks.findIndex(m => m.t > t); if (this.mi < 0) this.mi = this.r.marks.length; c.ev.length = 0; if (Math.hypot(c.pos[0] - p0[0], c.pos[2] - p0[2]) > 40) W.boot = true; this.shot = null; this.man = null; this.pick(); this.cut(); g.nk = ''; this.bar(true);
  }
  // ---------------- mandos
  ui() {
    const b = $('rbar'); document.body.classList.add('rep'); $('rMk').replaceChildren(...this.r.marks.map(m => { const i = document.createElement('i'); i.style.left = this.pc(m.t); i.title = m.n; return i; })); $('rErr').hidden = !this.r.marks.length; $('rPlay').onclick = () => this.toggle(); $('rCam').onclick = () => this.next(); $('rSpd').onclick = () => { this.rate = SPD[(SPD.indexOf(this.rate) + 1) % SPD.length]; this.lab(); }; $('rErr').onclick = () => this.error(); $('rBk').onclick = () => this.move(-5); $('rFw').onclick = () => this.move(5);
    const R = $('rPos'); R.min = 0; R.max = 1000; R.oninput = () => { this.drag = true; this.t = this.r0 + R.value / 1000 * (this.end - this.r0); this.bar(); clearTimeout(this.dt); this.dt = setTimeout(R.onchange, 160); }; R.onchange = () => { if (!this.drag) return; clearTimeout(this.dt); this.drag = false; this.seek(this.t); }; b.hidden = false; this.lab();
  }
  pc(t) { return ((t - this.r0) / Math.max(.1, this.end - this.r0) * 100).toFixed(2) + '%'; }
  toggle() { this.play = !this.play; if (this.play && this.t >= this.end - .05) this.seek(this.r0); this.lab(); }
  next() { this.mode = (this.mode + 1) % MODES.length; this.man = null; this.cut(); this.o.view(); this.lab(); }
  move(d) { this.seek(this.t + d); }
  error() { const M = this.r.marks, m = M.find(m => m.t - 4 > this.t + .3) || M[0]; if (!m) return; this.seek(m.t - 4); this.play = true; this.lab(); }
  lab() { const a = this.mode === 0; $('rCam').lastElementChild.textContent = a ? 'Auto: ' + (this.cam === 4 ? 'helicóptero' : 'tramo') : MODES[this.mode][1]; $('rSpd').textContent = String(this.rate).replace('.', ',') + '×'; $('rPlay').setAttribute('aria-label', this.play ? 'Pausa' : 'Reproducir'); $('rPlay').dataset.p = this.play ? 1 : 0; }
  bar(f) { if (!f && (this.bk = (this.bk || 0) + 1) % 6) return; if (!this.drag) $('rPos').value = Math.round((this.t - this.r0) / Math.max(.1, this.end - this.r0) * 1000); $('rPos').style.setProperty('--p', this.pc(this.t)); }
  close() { clearTimeout(this.dt); $('rbar').hidden = true; document.body.classList.remove('rep'); }
}
