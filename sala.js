// Salas: varios jugadores se juntan con un código y corren a la vez, con choques de verdad entre los coches
import { stall } from './dtrack.js';
import * as T from './lib/three.module.js';
import { Car, CARS } from './physics.js';
import { buildCar, loadCars } from './carmodel.js';
import { Red } from './red.js';
import { mayRun, nombre } from './cuenta.js';
const $ = i => document.getElementById(i), clamp = (v, a, b) => v < a ? a : v > b ? b : v, now = () => performance.now();
const MAX = 4, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', COL = ['#ffd23a', '#4fc3ff', '#8dea6a', '#ff9de0'], NS = 36;
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(v => ABC[v % ABC.length]).join('');
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3();
const G = { GHOST: 1, FIN: 2, DEAD: 4, AIR: 8 };

const nom = p => p.n === 'Invitado' ? 'Invitado ' + (p.ord + 1) : p.n;
// ---------------- coche de otro jugador
export class Rival {
  constructor(g, p, slot) {
    this.g = g; this.id = p.id; this.n = nom(p); this.cid = p.car; this.slot = slot; this.car = new Car(CARS[p.car], g.track, g.world); this.model = buildCar(p.car, g.world, g.q, ['es', 'ka', 'ba', 'tr', 'gw', 'dr'].includes(g.opt.set)); this.model.view(false);
    g.scene.add(this.model.group); this.tr = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, on: false })); this.S = null; this.err = [0, 0, 0]; this.dv = [0, 0, 0]; this.p = [0, 0, 0]; this.lin = [0, 0, 0]; this.log = []; this.ghost = false; this.s = 0; this.tot = null; this.out = false; this.cool = 0; this.jx = this.jz = this.jt = 0;
    const c = this.car.c; this.m = c.mass; this.Iy = c.I[1]; this.lab = document.createElement('div'); this.lab.className = 'rlab'; this.lab.textContent = this.n; this.lab.style.setProperty('--c', COL[slot % 4]); $('hud').append(this.lab);
    const w = c; this.bx = new T.Vector3(c.W / 2 + .1, 0, 0); { const lo = -c.cg + .06, hi = (w.big?.[1] || c.Ht) - c.cg + .12, f = this.car.front - .12, r = this.car.rear + .15; this.bx.set(c.W / 2 + .1, (hi - lo) / 2, (r - f) / 2); this.bc = new T.Vector3(0, (hi + lo) / 2, (r + f) / 2); }
  }
  place(s, d) { const c = this.car; c.place(s, d); for (let i = 0; i < 240; i++) c.sub(1 / 480); c.v = [0, 0, 0]; c.w = [0, 0, 0]; this.p = [...c.pos]; this.s = s; this.model.sync(c, 1); }
  // llega un estado: tiempo de carrera, posición, giro, velocidades, mandos…
  take(A) {
    if (A.length !== NS) return; for (const v of A) if (!Number.isFinite(v)) return; if (this.S && A[1] <= this.S[1]) return; if (Math.hypot(A[9], A[10], A[11]) > 160) return; const l = Math.hypot(A[5], A[6], A[7], A[8]); if (l < .5) return; for (let i = 5; i < 9; i++) A[i] /= l;
    this.S = A; this.at = now(); this.fresh = true; const f = A[19]; this.ghost = !!(f & G.GHOST); this.air = !!(f & G.AIR); this.dead = !!(f & G.DEAD); this.s = A[20]; if (f & G.FIN) this.tot = A[21];
  }
  // dónde está ahora, a partir de lo último que se sabe
  target(t, P, Q, V) {
    const A = this.S, d = clamp(t - A[1], 0, .4); q1.set(A[5], A[6], A[7], A[8]); v1.set(A[12], A[13], A[14]); const wy = v1.clone().applyQuaternion(q1).y, a = v1.length() * d; if (a > 1e-5) q1.multiply(q2.setFromAxisAngle(v1.normalize(), a)); Q.copy(q1);
    const h = this.air ? 0 : wy * d, c = Math.cos(h), s = Math.sin(h); V[0] = A[9] * c + A[11] * s; V[2] = A[11] * c - A[9] * s; V[1] = A[10] - (this.air ? 9.8 * d : 0); for (let i = 0; i < 3; i++) P[i] = A[2 + i] + (A[9 + i] + V[i]) / 2 * d;
  }
  pre(dt, t) { // antes de la física propia: recorrido de este coche durante la imagen
    const c = this.car; this.a0 = [...c.pos]; if (!this.S || dt <= 0) { this.lin = [0, 0, 0]; this.p = [...c.pos]; return; } const P = [0, 0, 0], V = [0, 0, 0], Q = this.Q ||= new T.Quaternion(); this.target(t, P, Q, V);
    if (this.fresh) { this.fresh = false; if (this.T0) { for (let i = 0; i < 3; i++) this.err[i] = c.pos[i] + this.v0[i] * dt - P[i]; if (Math.hypot(...this.err) > 9) this.err = [0, 0, 0]; } this.T0 = 1; }
    const k = Math.exp(-dt * 9), kv = Math.exp(-dt * 7); for (let i = 0; i < 3; i++) { this.err[i] = this.err[i] * k + this.dv[i] * dt; this.dv[i] *= kv; P[i] += this.err[i]; this.lin[i] = (P[i] - c.pos[i]) / dt; } if (Math.hypot(...this.lin) > 250) { this.lin = [0, 0, 0]; c.pos = [...P]; } this.v0 = V; this.p = [...c.pos]; this.P = P; this.dp = [0, 0, 0];
    q2.set(...c.q).slerp(Q, 1 - Math.exp(-dt * 16)); if (q2.angleTo(Q) > 1.2) q2.copy(Q); c.q = [q2.x, q2.y, q2.z, q2.w]; c.mat(); for (let i = 0; i < 3; i++) c.v[i] = V[i] + this.dv[i]; c.w = [this.S[12], this.S[13], this.S[14]];
  }
  post(dt) {
    const c = this.car, A = this.S; if (A && this.P && dt > 0) { for (let i = 0; i < 3; i++) { this.err[i] += this.dp[i]; c.pos[i] = this.P[i] + this.dp[i]; } c.steer = A[15]; c.rpm = A[16]; c.thr = A[17]; c.gear = A[18]; const b = A[22]; c.in.brk = b & 1 ? 1 : 0; c.in.hb = b & 2 ? 1 : 0; c.dead = this.dead; c.dmg.engine = clamp(A[23], 0, 1); c.s = A[20]; c.wh.forEach((h, i) => { h.comp = A[24 + i]; h.slip = A[28 + i]; h.om = A[32 + i]; h.ang += h.om * dt; }); }
    this.wheels(dt);
  }
  wheels(dt) { const c = this.car, g = this.g; c.speed = Math.hypot(...c.v); c.fwd = -(c.R[2] * c.v[0] + c.R[5] * c.v[1] + c.R[8] * c.v[2]); let hint = c.hint; c.wh.forEach(h => { const w = c.toW([h.x, 0, h.z]); h.gx = c.pos[0] + w[0]; h.gz = c.pos[2] + w[2]; g.track.sample(h.gx, h.gz, hint, h.surf); hint = h.surf.i; h.on = h.comp > .004; h.Fz = h.on ? h.load : 0; }); c.hint = hint; this.model.sync(c, dt); if (dt > 0) { const m = this.model.dirt; m.value = Math.min(.82, m.value + c.speed * (g.track.tr ? .00012 : g.track.es ? .000006 : .000045) * dt); const t = g.fx.tr; g.fx.tr = this.tr; g.fx.emit(c, dt); g.fx.tr = t; } }
  dispose() { this.model.group.removeFromParent(); this.model.dispose(); this.lab.remove(); }
}

// ---------------- sala
export class Sala {
  // a: ready, loadSet, toMenu, startRun, setStage, snd, sndType, msg, SETS, fmt, card
  constructor(g, a) {
    this.g = g; this.a = a; this.P = new Map(); this.race = null; this.off = 0; this.pg = []; this.me = null; g.riv = [];
    $('sNew').onclick = () => this.gate(() => this.create()); $('sJoin').onclick = () => this.gate(() => this.ask()); $('sOut').onclick = () => this.leave(); $('sInv').onclick = () => this.invite();
    const d = $('unir'); $('uX').onclick = () => d.close(); $('uF').onsubmit = e => { e.preventDefault(); this.join($('uC').value); }; $('uC').oninput = () => { $('uC').value = $('uC').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); $('uM').textContent = ''; };
    d.addEventListener('close', () => { if (this.joining) this.leave(); }); for (const t of ['keydown', 'pointerdown', 'wheel']) d.addEventListener(t, e => e.stopPropagation());
    addEventListener('pagehide', () => { if (this.me) this.net.cast({ a: 'adios' }); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && this.me) { this.net.wake(); this.hello(); } });
    setInterval(() => this.tick(), 250); const m = location.hash.match(/^#sala=([A-Za-z0-9]{5})$/); if (m) { history.replaceState(null, '', location.pathname + location.search); const w = setInterval(() => { if (g.state !== 'menu' || document.querySelector('dialog[open]')) return; clearInterval(w); this.gate(() => this.ask(m[1].toUpperCase())); }, 300); }
    this.paint();
  }
  gate(go) { if (mayRun(go)) go(); } // la primera partida es libre; después hay que entrar, igual que al correr solo
  get host() { if (!this.me) return null; let h = this.me; for (const p of this.P.values()) if (p.ord < h.ord) h = p; return h; }
  get isHost() { return !!this.me && !this.joining && this.host === this.me; }
  get guest() { return !!this.me && !this.isHost; }
  get racing() { return !!this.race; }
  enter(code) { this.a.snd.start(); this.id = rnd(10); this.code = code; this.P.clear(); this.pg = []; this.off = 0; this.ho = null; this.me = { id: this.id, n: (nombre() || 'Invitado').slice(0, 20), car: this.g.opt.car, ord: 1e6 }; this.net = new Red(this.id, { msg: (o, d) => this.msg(o, d), state: (id, A) => this.race?.riv.get(id)?.take(A), up: ok => { this.on = ok; if (ok) this.hello(); this.paint(); }, known: id => this.P.has(id) }); this.net.open(code); }
  create() { if (this.me) return; this.enter(rnd(5)); this.me.ord = 0; this.paint(); $('sInv').focus(); }
  ask(code = '') { if (this.me) return; $('uC').value = code; $('uM').textContent = ''; $('uOk').disabled = false; $('unir').showModal(); $(code ? 'uOk' : 'uC').focus(); }
  join(code) { code = String(code).toUpperCase(); if (code.length !== 5) { $('uM').textContent = 'El código tiene 5 letras o números.'; return; } if (this.joining) return; this.enter(code); this.joining = now(); $('uOk').disabled = true; $('uM').textContent = 'Buscando la sala…'; this.hello(); }
  leave(why) { if (!this.me) return; this.net.cast({ a: 'adios' }); this.net.close(); this.me = null; this.joining = 0; this.P.clear(); if (this.race) { this.end(); if (!['menu', 'load'].includes(this.g.state)) this.a.toMenu(); } this.paint(); if (why) $('sNote').textContent = why; }
  async invite() { const url = location.origin + location.pathname + '#sala=' + this.code, b = $('sInv'), t = `Corre contra mí en RacingDriven. Código de la sala: ${this.code}`; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'RacingDriven', text: t, url }); return; } await navigator.clipboard.writeText(url); b.textContent = 'Enlace copiado'; } catch (e) { if (e.name === 'AbortError') return; b.textContent = 'Di el código'; } clearTimeout(this.it); this.it = setTimeout(() => { b.textContent = 'Invitar'; }, 2200); }
  hello() { if (!this.me) return; const g = this.g; this.lh = now(); if (this.joining) { this.net.cast({ a: 'hola', n: this.me.n, car: g.opt.car }); return; } this.me.car = g.want && CARS[g.want] ? g.want : g.opt.car; const o = { a: 'vivo', n: this.me.n, car: this.me.car, ord: this.me.ord, c: this.race ? 1 : 0 }; if (this.isHost) { o.set = g.state === 'load' ? this.ls || g.opt.set : g.opt.set; o.st = g.opt.stage; this.ls = o.set; } this.net.cast(o); }
  // ---------------- mensajes
  msg(o, direct) {
    if (!this.me) return; const id = o.f, g = this.g; let p = this.P.get(id); if (p) p.last = now();
    const info = p => { p.n = String(o.n || 'Invitado').slice(0, 20); if (typeof o.car === 'string' && Object.hasOwn(CARS, o.car)) p.car = o.car; };
    switch (o.a) {
      case 'hola': if (!this.isHost) return; if (!p) { if (this.P.size + 1 >= MAX) { this.net.cast({ a: 'no', to: id }); return; } p = { id, car: 'yaris', ord: Math.max(this.me.ord, ...[...this.P.values()].map(q => q.ord)) + 1, last: now() }; this.P.set(id, p); } info(p); this.net.cast({ a: 'si', to: id, ord: p.ord }); this.hello(); this.paint(); break;
      case 'si': if (!this.joining) return; this.joining = 0; this.me.ord = clamp(+o.ord || 1, 1, 1e5); $('unir').close(); this.net.cast({ a: 'quien' }); this.hello(); this.paint(); break;
      case 'no': if (this.joining) { this.net.close(); this.me = null; this.joining = 0; $('uM').textContent = `Esa sala está llena: caben ${MAX} jugadores.`; $('uOk').disabled = false; } break;
      case 'quien': this.hello(); break;
      case 'vivo': if (this.joining || !Number.isFinite(o.ord)) return; if (!p) { if (this.P.size + 1 >= MAX + 1) return; p = { id, car: 'yaris', last: now() }; this.P.set(id, p); } info(p); p.ord = o.ord; p.busy = !!o.c; if (Object.hasOwn(this.a.SETS, o.set) && Object.hasOwn(this.a.SETS[o.set].st, o.st)) { p.set = o.set; p.st = o.st; } this.net.link(id); this.paint(); break;
      case 'adios': if (p) { this.net.drop(id); this.P.delete(id); this.gone(id); this.paint(); } break;
      case 'p': this.net.tell(id, { a: 'q', t: o.t, u: now() }); break;
      case 'q': { if (id !== (this.race?.host || this.host?.id)) return; const r = now() - o.t; if (!(r >= 0 && r < 3000) || !Number.isFinite(o.u)) return; if (this.ho !== id) { this.ho = id; this.pg = []; } this.pg.push([r, o.u + r / 2 - now()]); if (this.pg.length > 14) this.pg.shift(); const b = this.pg.reduce((a, c) => c[0] < a[0] ? c : a); this.off = b[1]; this.rtt = b[0]; break; }
      case 'prep': if (p && p === this.host && Array.isArray(o.grid) && o.grid.includes(this.id) && Object.hasOwn(this.a.SETS, o.set) && Object.hasOwn(this.a.SETS[o.set].st, o.st)) this.prep({ r: o.r, set: o.set, st: o.st, grid: o.grid.filter(i => typeof i === 'string').slice(0, MAX), host: id }); break;
      case 'listo': if (this.race?.r === o.r) { this.race.ok.add(id); this.go(); } break;
      case 'ya': if (this.race && this.race.r === o.r && id === this.race.host && Number.isFinite(o.t)) this.race.T0 = o.t; break;
      case 's': if (Array.isArray(o.d) && !this.net.direct(id)) this.race?.riv.get(id)?.take(Float32Array.from(o.d, Number)); break;
      case 'h': this.hit(id, o); break;
      case 'dr': if (this.race?.r === o.r) g.drag.net(id, o); break;
      case 'fin': if (this.race?.r === o.r && this.race.riv.has(id)) { const v = this.race.riv.get(id); if (o.ok && Number.isFinite(o.t)) v.tot = o.t; else v.out = true; this.board(); } break;
      case 'fuera': if (this.race?.r === o.r) this.gone(id); break;
    }
  }
  tick() {
    if (!this.me) return; const t = now(), g = this.g; if (this.joining) { if (t - this.lh > 1500) this.hello(); if (t - this.joining > 7000) $('uM').textContent = 'No la encuentro. Comprueba el código y que quien la creó siga con el juego abierto. Sigo buscando…'; return; }
    if (t - this.lh > 4000 || this.me.car !== (g.want && CARS[g.want] ? g.want : g.opt.car) || this.isHost && g.state === 'menu' && (this.k !== g.opt.set + g.opt.stage)) { this.k = g.opt.set + g.opt.stage; this.hello(); this.paint(); }
    for (const p of this.P.values()) if (t - p.last > (this.race ? 15000 : 25000)) { this.net.drop(p.id); this.P.delete(p.id); this.gone(p.id); this.paint(); } else if (!this.net.direct(p.id)) this.net.link(p.id);
    const h = this.race?.host || this.host?.id; if (h && h !== this.id && t - (this.lp || 0) > (this.pg.length < 6 ? 260 : 1500)) { this.lp = t; this.net.tell(h, { a: 'p', t }); }
    if (this.isHost && this.race && !this.race.T0 && t - this.race.t > 45000) this.go(true); // alguien no llega: se sale sin él
    if (this.guest && !this.race && g.state === 'menu' && !this.busy) { const H = this.host; if (H?.set && (H.set !== g.opt.set || H.st !== g.opt.stage)) { this.busy = true; (async () => { try { if (H.set !== g.opt.set) { g.opt.stage = H.st; await this.a.loadSet(H.set); } if (g.state === 'menu') this.a.setStage(H.st); } finally { this.busy = false; } })(); } }
  }
  // ---------------- carrera
  start() { if (!this.isHost || !this.P.size) return; const g = this.g, L = [this.me, ...this.P.values()].sort((a, b) => a.ord - b.ord).map(p => p.id), k = (this.rn = (this.rn ?? -1) + 1) % L.length, grid = [...L.slice(k), ...L.slice(0, k)], o = { a: 'prep', r: Math.random() * 1e9 | 0, set: g.opt.set, st: g.opt.stage, grid }; this.net.cast(o); this.prep({ r: o.r, set: o.set, st: o.st, grid, host: this.id }); }
  async prep(m) {
    const g = this.g; this.end(true); const R = this.race = { ...m, T0: null, t: now(), ok: new Set(), riv: new Map(), seq: 0, my: null }; g.mp = true; document.body.classList.add('mp'); for (const d of document.querySelectorAll('dialog[open]')) d.close(); this.paint();
    try {
      while (g.state === 'load' || this.busy) await new Promise(r => setTimeout(r, 100)); if (this.race !== R) return; if (g.state !== 'menu') { this.keep = true; this.a.toMenu(); this.keep = false; } await this.a.ready(); if (g.opt.set !== m.set) { g.opt.stage = m.st; await this.a.loadSet(m.set); } this.a.setStage(m.st); if (this.race !== R) return;
      const L = m.grid.filter(i => i !== this.id && this.P.has(i)); await loadCars([...new Set(L.map(i => this.P.get(i).car))], g.q.ctex); if (this.race !== R) return; for (const i of L) if (this.P.has(i)) R.riv.set(i, new Rival(g, this.P.get(i), m.grid.indexOf(i))); g.riv = [...R.riv.values()];
      this.a.snd.set({ type: this.a.sndType() }); this.a.startRun(false); this.board(); await new Promise(r => { let n = 0; const f = () => ++n > 3 ? r() : requestAnimationFrame(f); f(); setTimeout(r, 4000); }); if (this.race !== R) return; R.ok.add(this.id); if (m.host === this.id) this.go(); else this.net.cast({ a: 'listo', r: m.r, to: m.host });
    } catch (e) { console.error(e); this.a.msg('No se pudo empezar', 3); if (this.race === R) this.quit(); }
  }
  go(force) { const R = this.race; if (!R || R.host !== this.id || R.T0 || !R.ok.has(this.id)) return; if (!force && R.grid.some(i => !R.ok.has(i) && this.P.has(i))) return; R.T0 = now() + 5700; this.net.cast({ a: 'ya', r: R.r, t: R.T0 }); }
  clk() { const R = this.race; return now() + (R && R.host !== this.id ? this.off : 0); }
  spot(id) { // parrilla de dos en dos, uno al lado del otro
    if (this.g.track.dr) return stall(Math.max(0, this.race.grid.indexOf(id))); const R = this.race, g = this.g, k = Math.max(0, R.grid.indexOf(id)), row = k >> 1, rows = R.grid.length + 1 >> 1, W = Math.max(g.car.hw, ...g.riv.map(r => r.car.hw)), Lm = Math.max(g.car.rear - g.car.front, ...g.riv.map(r => r.car.rear - r.car.front)) + 3; let s = g.track.ka ? -2.8 - Lm / 2 - row * Lm : g.st.a + (rows - 1 - row) * Lm - (g.st.a ? 0 : 1); const d = (k & 1 ? 1 : -1) * Math.max(W + .3, Math.min(1.7, g.track.HW[g.track.idx(g.track.ka ? -5 : Math.max(0, s))] - W - .3)); return [s, R.grid.length === 1 ? 0 : d];
  }
  gridUp() { const g = this.g; g.car.place(...this.spot(this.id)); for (const r of g.riv) r.place(...this.spot(r.id)); g.car.riv = g.riv; this.gh = 0; this.hits = []; }
  get cd() { const R = this.race; return R?.T0 ? (R.T0 - this.clk()) / 1000 : 99; }
  touch(r) { const a = this.g.car, b = r.car; return Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]) < (a.rear - a.front + b.rear - b.front) / 2 + .4; }
  ghost() { this.gh = 2; } // tras volver a la carretera, un momento sin choques para no aparecer dentro de otro
  pre(dt) {
    const g = this.g, R = this.race; if (!R) return; const t = R.T0 ? (this.clk() - R.T0) / 1000 : 0; this.gh = Math.max(g.state === 'end' ? .1 : 0, (this.gh || 0) - dt); if (this.gh <= 0 && this.wasG && g.riv.some(r => !r.off && this.touch(r))) this.gh = .05; this.wasG = this.gh > 0;
    for (const r of g.riv) { r.pre(dt, t); const age = r.S ? (now() - r.at) / 1000 : 0; r.off = r.left || age > 4; r.solid = !r.off && !r.ghost && !this.gh && age < 1.2 && (g.state === 'run' || g.state === 'count'); if (r.ghost) r.gt = 1; else if (r.gt && r.solid) { if (this.touch(r)) r.solid = false; else r.gt = 0; } r.model.group.visible = !r.off; r.cool = Math.max(0, r.cool - dt); }
    while (this.hits.length && this.hits[0].at < now()) this.feel(this.hits.shift());
  }
  post(dt) { const g = this.g, R = this.race; if (!R) return; for (const r of g.riv) { r.post(dt); if (r.jt && now() - r.jt > 80) { this.net.tell(r.id, { a: 'h', j: [-r.jx, -r.jz].map(v => +v.toFixed(1)), p: r.jp.map(v => +v.toFixed(2)) }); r.jx = r.jz = r.jt = 0; } if (r.def) { r.model.deform(r.def[0], r.def[1]); r.def = null; } } const t = now(); if (R.T0 && t - (this.ls_ || 0) > 31) { this.ls_ = t; this.send((this.clk() - R.T0) / 1000); } this.labels(); this.sound(); }
  send(t) {
    const g = this.g, c = g.car, R = this.race, A = new Float32Array(NS), air = !c.wh.some(h => h.on); A[0] = 1; A[1] = t; A.set(c.pos, 2); A.set(c.q, 5); A.set(c.v, 9); A.set(c.w, 12); A[15] = c.steer; A[16] = c.rpm; A[17] = c.thr; A[18] = c.gear; A[19] = (this.gh > 0 ? G.GHOST : 0) | (R.my?.ok ? G.FIN : 0) | (c.dead ? G.DEAD : 0) | (air ? G.AIR : 0); A[20] = c.s; A[21] = R.my?.t || 0; A[22] = (c.in.brk > .06 && g.state !== 'count' ? 1 : 0) | (c.in.hb > .5 ? 2 : 0); A[23] = c.dmg.engine; c.wh.forEach((h, i) => { A[24 + i] = h.comp; A[28 + i] = h.slip; A[32 + i] = h.om; }); for (let i = 0; i < NS; i++) if (!Number.isFinite(A[i])) A[i] = 0;
    this.net.fast(R.grid.filter(i => i !== this.id && this.P.has(i)), A);
  }
  // el otro ha notado un golpe conmigo: si aquí no se ha notado igual, se aplica lo que falta
  hit(id, o) { const r = this.race?.riv.get(id); if (!r || !Array.isArray(o.j) || !Array.isArray(o.p) || ![...o.j, ...o.p].every(Number.isFinite) || o.p.length !== 3 || this.hits.length > 20) return; this.hits.push({ r, j: o.j, p: o.p, t: now(), at: now() + 90 }); }
  feel({ r, j, p, t }) { const g = this.g, c = g.car; if (this.gh || !this.race || !['run', 'count'].includes(g.state) || Math.hypot(c.pos[0] - r.car.pos[0], c.pos[2] - r.car.pos[2]) > 14) return; const J = Math.hypot(j[0], j[1]); if (J < 1) return; const u = [j[0] / J, j[1] / J]; let f = 0; r.log = r.log.filter(l => t - l[0] < 500); for (const l of r.log) if (l[0] > t - 260) f += l[1] * u[0] + l[2] * u[1]; const d = J - Math.max(0, f); if (d < J * .25) return; if (g.drag.on && g.drag.me.hold) return; const k = Math.min(d, c.c.mass * 12); c.golpe(u[0] * k, u[1] * k, [clamp(p[0], -c.hw, c.hw), 0, clamp(p[2], c.front, c.rear)]); r.log.push([now(), u[0] * k, u[1] * k]); }
  labels() { const g = this.g, C = g.cam; for (const r of g.riv) { const c = r.car, l = r.lab; v1.set(c.pos[0], c.pos[1] + (c.c.big?.[1] || c.c.Ht) - c.c.cg + .45, c.pos[2]); const d = v1.distanceTo(C.position); v1.project(C); const on = !r.off && v1.z < 1 && Math.abs(v1.x) < 1.1 && Math.abs(v1.y) < 1.1 && d < 220 && d > 2.5; l.style.display = on ? '' : 'none'; if (on) { l.style.transform = `translate(${((v1.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v1.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; l.style.opacity = clamp(1.3 - d / 180, .35, 1); } } }
  sound() { const g = this.g, C = g.cam.position; let b = null, bd = 1e9; for (const r of g.riv) { const d = r.off ? 1e9 : Math.hypot(r.car.pos[0] - C.x, r.car.pos[1] - C.y, r.car.pos[2] - C.z); if (d < bd) { bd = d; b = r; } } if (!b || bd > 180 || g.state === 'menu') { this.a.snd.rival(null); return; } const c = b.car, vr = ((c.pos[0] - C.x) * (c.v[0] - g.car.v[0]) + (c.pos[2] - C.z) * (c.v[2] - g.car.v[2])) / Math.max(1, bd); this.a.snd.rival({ type: this.a.sndType(b.cid), rpm: Math.max(700, c.rpm) * 340 / (340 + clamp(vr, -90, 90)), thr: c.thr, speed: 0, on: b.dead ? 0 : .75 / (1 + bd / 13) }); }
  order() { const g = this.g, R = this.race, L = [{ me: 1, n: this.me ? nom(this.me) : 'Tú', s: g.car.s, v: g.car.speed, tot: R.my?.ok ? R.my.t : null, out: R.my && !R.my.ok }, ...g.riv.map(r => ({ r, n: r.n, s: r.s, v: r.car.speed, tot: r.tot, out: r.out || r.off }))]; return L.sort((a, b) => (a.tot === null) - (b.tot === null) || (a.tot !== null ? a.tot - b.tot : (a.out ? 1 : 0) - (b.out ? 1 : 0) || b.s - a.s)); }
  hud() { const R = this.race, e = $('pos'); if (!R || g_rep(this.g)) { e.textContent = ''; return; } const L = this.order(), i = L.findIndex(p => p.me), o = L[i ? i - 1 : 1]; let t = `${i + 1}.º de ${L.length}`; if (o && o.tot === null && !o.out && this.g.state === 'run') { const d = Math.abs(o.s - this.g.car.s), v = Math.max(8, i ? this.g.car.speed : o.v); t += ` · ${o.n} a ${d < 30 ? Math.round(d) + ' m' : (d / v).toFixed(1).replace('.', ',') + ' s'}`; } if (!R.T0) t = R.ok.has(this.id) ? 'Esperando a los demás…' : 'Preparando…'; e.textContent = t; }
  finish(ok, t) { const R = this.race; if (!R) return; R.my = { ok, t }; this.net.cast({ a: 'fin', r: R.r, ok, t }); this.board(); }
  // clasificación en la tarjeta final
  board() {
    const R = this.race, g = this.g; if (!R?.my) return; const L = this.order(), i = L.findIndex(p => p.me), open = L.some(p => !p.me && p.tot === null && !p.out), tb = $('eP'); tb.replaceChildren(); tb.hidden = false; L.forEach((p, k) => { const tr = tb.insertRow(); if (p.me) tr.className = 'yo'; tr.insertCell().textContent = p.tot !== null ? `${k + 1}.º` : '–'; tr.insertCell().textContent = p.n; tr.insertCell().textContent = p.tot !== null ? (g.track.dr ? p.tot.toFixed(3).replace('.', ',') + ' s' : this.a.fmt(p.tot)) : p.out ? 'Fuera' : 'En carrera'; });
    $('eT').textContent = !R.my.ok ? 'Abandono' : i ? `Has quedado ${i + 1}.º` : open ? 'De momento, primero' : 'Has ganado'; const b = $('eA'); b.disabled = !this.isHost || open; b.textContent = open ? 'Esperando a que lleguen' : this.isHost ? 'Otra carrera' : `Esperando a ${this.host ? nom(this.host) : 'los demás'}`; $('eM').textContent = 'Volver a la sala';
  }
  gone(id) { const r = this.race?.riv.get(id); if (r) { r.left = true; if (r.tot === null) r.out = true; this.board(); } this.race?.ok.add(id); this.go(); }
  quit() { if (!this.race) return; if (this.me) this.net.cast({ a: 'fuera', r: this.race.r }); this.end(); this.hello(); this.paint(); } // deja la carrera, no la sala
  end() { const g = this.g; this.race = null; g.mp = false; document.body.classList.remove('mp'); for (const r of g.riv) r.dispose(); g.riv = []; if (g.car) g.car.riv = null; this.a.snd.rival(null); $('pos').textContent = ''; $('eP').hidden = true; const b = $('eA'); b.disabled = false; b.textContent = 'Volver a empezar'; $('eM').textContent = 'Cambiar de coche'; }
  // ---------------- menú
  paint() {
    const on = !!this.me && !this.joining, gu = on && this.guest; $('sBtns').hidden = on; $('sala').hidden = !on; $('sNote').textContent = ''; document.body.classList.toggle('huesped', gu); $('sStage').disabled = $('sPrev').disabled = $('sNext').disabled = gu; const go = $('go'); go.disabled = on && (gu || !this.P.size); go.textContent = !on ? 'Correr' : gu ? `Esperando a ${nom(this.host)}` : this.P.size ? 'Empezar carrera' : 'Falta otro jugador'; if (!on) return;
    $('sCod').textContent = this.code; const L = [this.me, ...this.P.values()].sort((a, b) => a.ord - b.ord); $('sLis').replaceChildren(...L.map((p, i) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); li.style.setProperty('--c', COL[i % 4]); b.textContent = p === this.me ? nom(p) + ' (tú)' : nom(p); s.textContent = p.busy ? 'Corriendo' : CARS[p.car].name; li.append(b, s); return li; })); if (!this.on) $('sNote').textContent = 'Conectando…';
  }
}
const g_rep = g => !!g.rep;
