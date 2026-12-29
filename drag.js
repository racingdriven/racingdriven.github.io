// Cuarto de milla: número en el aparcamiento, llamada por megafonía, quemado de rueda, árbol de luces y carrera de dos en dos
import { CARS } from './physics.js';
import { Rival } from './sala.js';
import { hasCar, loadCars } from './carmodel.js';
import { LANE, GATE, PTS, stall } from './dtrack.js';
import { Runner, Pilot } from './drun.js';
const $ = i => document.getElementById(i), clamp = (v, a, b) => v < a ? a : v > b ? b : v, com = (v, n = 3) => v.toFixed(n).replace('.', ',').replace('-', '−');
// tiempo de cada coche en el cuarto de milla (piloto automático), para buscar rivales parecidos
export const ETS = { yaris: 11.2, i20n: 11.4, impreza: 12.2, evo6: 12, l037: 11.9, p205: 9.5, svj: 9.9, sterr: 10.6, kart: 16.8, p919: 7.6, ranger: 13.6, maz: 15.7, p911: 11.3, lc250: 17.1, one1: 8.8, svan: 8.1 };
const NAMES = ['Rusty', 'Dale', 'Wanda', 'Buck', 'Shirley', 'Tex', 'Bonnie', 'Earl', 'Peggy', 'Hank', 'Lou', 'Dixie', 'Ray', 'Patsy'];

// rival de la máquina: usa el mismo coche de verdad, con su física
class Riv extends Rival {
  constructor(g, car, q) { super(g, { id: 'ia', car, n: NAMES[Math.random() * NAMES.length | 0], ord: 1 }, 1); const c = this.car; c.t = g.track.own(); c.world = null; c.auto = true; c.damageOn = false; c.assist.tc = c.assist.abs = c.assist.esc = true; c.assist.stab = .32; c.place(-62, q * LANE); for (let i = 0; i < 240; i++) c.sub(1 / 480); c.v = [0, 0, 0]; c.w = [0, 0, 0]; c.ev.length = 0; }
  sync(dt) { const c = this.car, g = this.g; this.s = c.s; this.model.sync(c, dt); const t = g.fx.tr; g.fx.tr = this.tr; g.fx.emit(c, dt); g.fx.tr = t; c.ev.length = 0; }
}

const I_ = c => c.in.brk > .5 && c.rpm > c.c.idle * 1.6;
export class Drag {
  // a: input, msg, snd, store, runEnd, keepRep, repKey, sndType
  constructor(g, a) { this.g = g; this.a = a; this.on = false; this.ai = null; }
  get mp() { return this.g.mp ? this.g.sala.race : null; }
  now() { return this.mp ? this.g.sala.clk() / 1000 : this.t; }
  begin(bot) {
    const g = this.g, c = g.car, R = this.mp; this.clear(); this.on = true; this.bot = bot; this.t = 0; this.rec = false; this.amber = null; this.open = false; this.called = 0; this.said = 0; this.k3 = 9; this.fin = null; this.opp = null; this.st = this.st0 = this.nb = false; this.of = ''; this.sl = null; this.both = null; this.tb = -1; this.slips = {}; this.sent = ''; this.end_ = 0; this.id_ = (this.id_ || 0) + 1; const W = g.world; W.light = [0, 0]; W.gateOn = false; W.gateK = 0; W.score(0); W.score(1); W.lk = -1;
    let k = 0, h = 0; if (R) { k = R.grid.indexOf(g.sala.id); h = k >> 1; const o = R.grid[k ^ 1]; this.opp = o ?? null; this.lead = !(k & 1) || this.opp === null; this.prev = R.grid.slice(0, h * 2); this.n = 2 + R.r % 6 + h; } else this.n = 2 + Math.random() * 8 | 0; this.heatN = h;
    this.q = R ? (k & 1 ? 1 : -1) : Math.random() < .5 ? -1 : 1; if (!R) { c.place(...stall(Math.random() * 2 | 0)); for (let i = 0; i < 240; i++) c.sub(1 / 480); c.v = [0, 0, 0]; c.w = [0, 0, 0]; c.ev.length = 0; }
    c.auto = !!bot; const len = g.st.b; this.me = new Runner(c, this.q, { len }); this.pl = bot ? new Pilot(this.me) : null; this.callT = bot ? 1.5 : 7.5; $('dragh').hidden = false; $('dNum').textContent = this.n; document.body.classList.add('drag'); $('tU').hidden = $('tD').hidden = !!bot || c.c.topV.length < 2; if (!R) this.rival();
  }
  async rival() { // parecido en tiempos al coche elegido
    const g = this.g, id = this.id_, me = ETS[g.opt.car], L = Object.keys(ETS).filter(k => CARS[k] && k !== g.opt.car).sort((a, b) => Math.abs(ETS[a] - me) - Math.abs(ETS[b] - me)).filter((k, i) => i < 2 || i < 5 && Math.abs(ETS[k] - me) < .9), car = L[Math.random() * L.length | 0]; if (!hasCar(car)) await loadCars([car], g.q.ctex).catch(() => 0); if (this.id_ !== id || !this.on || !hasCar(car)) return;
    const r = this.ai = new Riv(g, car, -this.q); r.run = new Runner(r.car, -this.q, { len: g.st.b, ph: 'lane' }); r.pil = new Pilot(r.run); r.solid = false; r.off = false; r.dp = [0, 0, 0]; r.dv = [0, 0, 0]; g.riv = [r]; g.car.riv = g.riv; if (g.rec && !g.rec.n) g.rec.rv = [{ r, d: [] }]; r.sync(0);
  }
  clear() { if (this.on && !this.g.mp) $('eA').textContent = 'Volver a empezar'; this.on = false; $('dragh').hidden = true; document.body.classList.remove('drag'); if (this.ai) { this.ai.dispose(); this.ai = null; if (!this.g.mp) { this.g.riv = []; this.a.snd.rival(null); } if (this.g.car) this.g.car.riv = null; } }
  // ---------------- marcha
  sim(dt) {
    const g = this.g, c = g.car, I = c.in, r = this.me; this.t += dt; const R = this.mp, ready = !R || R.T0 && g.sala.cd < 5; const now = this.now(), green = this.amber === null ? null : this.amber + 1.5;
    this.call(dt, ready); if (this.pl) this.pl.drive(dt, now, green, this.open); else if (g.state === 'end') { I.thr = 0; I.brk = c.s > 520 || c.speed < 20 ? .5 : .2; I.hb = 0; I.steer = clamp((r.q * LANE - c.d) * .02 - Math.atan2(-c.R[2], c.R[8]) * 1.2, -.5, .5); } else { this.a.input(dt); if (['burn', 'ready'].includes(r.ph)) I.thr = Math.max(g.kT, I.thr); }
    if (!ready) { I.thr = 0; I.brk = 1; }
    if (r.ph === 'pits' && this.open && c.s > GATE + 3) r.ph = 'lane';
    const ai = this.ai; if (ai) { const k = ai.car; ai.cool = Math.max(0, ai.cool - dt); const p0 = [...k.pos]; if (!this.open && ai.run.ph === 'lane') { k.in.thr = 0; k.in.brk = 1; k.step(dt); } else { ai.pil.drive(dt, now, green, true); if (ai.run.ph === 'stage' && r.ph !== 'ready' && ai.run.x > -1.2) { k.in.thr = 0; k.in.brk = 1; } ai.run.step(dt, now, green, this.amber); } ai.p = p0; ai.lin = dt ? k.pos.map((v, i) => (v - p0[i]) / dt) : [0, 0, 0]; ai.dp = [0, 0, 0]; ai.dv = [0, 0, 0]; ai.solid = g.state === 'run' && this.open; }
    r.step(dt, now, green, this.amber); g.vmax = Math.max(g.vmax, c.speed); if (ai) { const k = ai.car; for (let i = 0; i < 3; i++) { k.pos[i] += ai.dp[i]; k.v[i] += ai.dv[i]; } if (ai.def) { ai.model.deform(...ai.def); ai.def = null; } this.smoke(ai.run, dt); ai.sync(dt); } this.smoke(r, dt);
    this.tree(now, green); if (g.state === 'run') { g.time = r.et ?? (r.tl === null ? 0 : now - r.tl); this.check(dt); } if (ai && ai.run.et !== null && !ai.done) { ai.done = 1; this.board(ai.run); this.slip(); } if (g.state === 'end') this.after(dt); if (!g.mp && ai) { g.sala.labels(); g.sala.sound(); }
  }
  smoke(r, dt) { if (r.spin < 6 || r.ph !== 'burn') return; const g = this.g, c = r.c; this.sa = (this.sa || 0) + dt * 26; while (this.sa > 1) { this.sa--; const w = c.wh[(c.c.split === 1 ? 0 : 2) + (Math.random() < .5 ? 0 : 1)], R = c.R; g.fx.puff(w.gx + (Math.random() - .5) * .5, .25, w.gz + (Math.random() - .5) * .5, R[2] * (1.5 + Math.random() * 2.5) + Math.random() - .5, .5 + Math.random(), R[8] * (1.5 + Math.random() * 2.5) + Math.random() - .5, .7 + Math.random() * .5, .13 + .17 * Math.min(1, r.heat), 2 + Math.random() * 1.8, 3); } }
  call(dt, ready) { // megafonía
    if (!ready || this.open) return; this.called += dt; const T_ = this.called, S = this.a.snd; if (!this.said && T_ > 1.2 && this.n > 1 && !this.bot) { this.said = 1; S.chime(); S.announce(this.heatN ? `Number ${this.n}, stand by.` : `Number ${this.n - 1}, number ${this.n - 1}, to the line.`); }
    if (T_ < this.callT) return; if (this.mp && this.heatN && T_ < 150) { const g = this.g; if (!this.prev.every(i => { const v = this.mp.riv.get(i); return !v || v.tot !== null || v.out || v.off; })) return; }
    this.open = this.g.world.gateOn = true; S.chime(); S.announce(`Number ${this.n}! Number ${this.n}, ${this.q < 0 ? 'left' : 'right'} lane.`); this.a.msg(`Número ${this.n}, te toca`, 3, `A la calle ${this.q < 0 ? 'izquierda' : 'derecha'}`);
  }
  tree(now, green) {
    const g = this.g, r = this.me, ai = this.ai, W = g.world, R = this.mp; const other = ai ? ai.run.ph === 'ready' && ai.run.armed : R && this.opp !== null ? !!this.st || this.gone(now) : !this.wantAI();
    if (r.ph === 'ready' && !this.rec) { this.rec = true; if (g.rec) g.rec.t = 0; if (R) this.cast({ k: 'st' }); } if (r.ph === 'ready' && r.armed && this.arm !== this.id_) { this.arm = this.id_; this.armT = now; if (R) this.cast({ k: 'ar' }); }
    if (this.amber === null && r.ph === 'ready' && r.armed && other) { if (!R || this.opp === null || this.lead || this.gone(now)) { this.both ??= now; if (now - this.both > .5) { this.amber = now + .7 + Math.random() * 1.1; this.both = null; if (R) this.cast({ k: 'go', t: this.amber }); } } } else this.both = null;
    const f = u => { if (!u) return 0; let b = u.ph === 'ready' ? 3 : u.ph === 'stage' && u.x > -.32 ? 1 : 0; if (this.amber !== null) { const k = Math.floor((now - this.amber) / .5); if (u.foul === 'roja') return 64; if (k >= 0 && k < 3) b |= 4 << k; else if (k >= 3 && now < green + 9) b |= 32; } return b; };
    const L = [0, 0]; L[r.q > 0 ? 1 : 0] = f(r); L[r.q > 0 ? 0 : 1] = ai ? f(ai.run) : R && this.opp !== null ? f({ ph: this.st || this.st0 ? 'ready' : '', foul: this.of }) : 0; W.light = L; { const b = L[r.q > 0 ? 1 : 0]; if (b !== this.tb) { this.tb = b;[...$('dTree').children].forEach((e, i) => e.classList.toggle('on', !!(b >> i & 1))); } } { const q = g.rec; if (q && this.rec && !g.rep) { const e = (q.lt ||= [])[q.lt.length - 1]; if (!e || e[1] !== L[0] || e[2] !== L[1]) q.lt.push([q.t, ...L]); } }
    if (this.amber !== null && r.ph !== 'done') { const k = Math.floor((now - this.amber) / .5); if (k !== this.k3 && k >= 0 && k <= 3) { this.k3 = k; if (k < 3) { this.a.msg(3 - k + '', .6); this.a.snd.beep(620, .1); } else if (r.foul !== 'roja') { this.a.msg('¡Gas!', .9); this.a.snd.beep(1150, .4); } } }
    if (r.foul && this.fs !== this.id_) { this.fs = this.id_; this.a.msg(r.foul === 'roja' ? 'Salida nula' : 'Fuera de tu calle', 2.6, r.foul === 'roja' ? 'Has salido antes del verde' : 'Carrera perdida'); this.a.snd.beep(240, .5); if (R) this.cast({ k: 'fo', f: r.foul }); }
  }
  wantAI() { return !this.mp && !this.ai && this.t < 40; }
  gone(now) { const v = this.mp?.riv.get(this.opp); return !v || v.off || v.out || this.arm === this.id_ && now - this.armT > 40; }
  check(dt) {
    const g = this.g, c = g.car, r = this.me; if (r.ph === 'done') { this.finish(true); return; } if (c.dmg.engine >= 1) { c.dead = true; this.finish(false, 'Motor roto'); return; } if (r.ph === 'race' && (r.still > 4 || r.tl !== null && this.now() - r.tl > 60)) this.finish(false, 'No has llegado'); if (c.R[4] < .2 && c.speed < 2 && r.ph !== 'race') this.back();
  }
  back() { const g = this.g, c = g.car, r = this.me; if (r.ph === 'race' || r.ph === 'ready' || g.state !== 'run') { return; } r.hold = null; if (this.open) { c.place(-58, r.q * LANE); r.ph = 'lane'; } else c.place(...stall(0)); g.camV = null; g.fx.tr.forEach(t => t.on = false); }
  finish(ok, why) {
    const g = this.g, r = this.me; if (g.state === 'end') return; g.state = 'end'; g.endT = 0; this.fin = { ok, why }; const v = ok && !r.foul; if (!this.bot) this.a.runEnd(ok, r.et || 0); if (ok) { this.board(r); const pb = g.pb; this.pb = pb?.t ?? null; if (v && !this.bot) { const key = `best.dr.${g.opt.car}.${g.opt.stage}`; if (!pb || r.et < pb.t) { this.a.store.set(key, { t: r.et, s: [] }); this.nb = true; } else this.nb = false; const k = this.a.repKey(), rt = this.a.store.get('rep.' + k, null); if (rt === null || r.et < rt) { g.rec.best = { k, t: r.et }; this.a.keepRep(); } } }
    if (this.mp) { this.cast({ k: 'sl', m: r.m, rt: r.rt, et: r.et, v: r.kmh, f: r.foul }); g.sala.finish(v, v ? r.tot : 0); } this.slip(); const id = this.id_; setTimeout(() => { if (g.state === 'end' && this.id_ === id) { $('pause').classList.remove('on'); $('end').classList.add('on'); $('eA').focus({ preventScroll: true }); $('end').querySelector('.card').scrollTop = 0; } }, ok ? 2600 : 1200);
  }
  after(dt) { if ((this.end_ += dt) > 1 && !this.sw) { const o = this.other(); if (o || !this.ai) { this.sw = this.id_; } } }
  board(r) { const i = r.q > 0 ? 1 : 0; this.g.world.score(i, r.et, r.kmh, !r.foul && this.win(r)); }
  other() { if (this.ai) { const r = this.ai.run; return r.et !== null || r.foul ? { rt: r.rt, m: r.m, et: r.et, v: r.kmh, f: r.foul } : null; } const s = this.sl; return s && s.id === this.id_ ? s : null; }
  win(r) { const me = this.me, a = r === me ? me : this.ai?.run, b = r === me ? this.ai?.run || this.other() : me; if (!a) return false; if (a.foul) return false; if (!b || b.foul || b.f) return true; const t = b.tot ?? (b.et != null && b.rt != null ? b.et + b.rt : null); return t == null || a.tot < t; }
  // resguardo de tiempos
  slip() {
    const g = this.g, r = this.me; if (g.state !== 'end' || !this.fin) return; const { ok, why } = this.fin, o = this.other(), solo = !this.ai && (!this.mp || this.opp === null), w = ok && !r.foul && this.win(r), P = PTS.filter(p => p[1] <= r.len + .01), v = this.mp?.riv.get(this.opp), nm = this.ai?.n || v?.n || '', cid = this.ai?.cid || v?.cid;
    if (!this.mp) $('eT').textContent = !ok ? 'Abandono' : this.bot ? 'Carrera del piloto automático' : r.foul === 'roja' ? 'Salida nula' : r.foul ? 'Descalificado' : solo ? 'Meta' : w ? 'Has ganado' : 'Has perdido'; $('eB').textContent = ok ? com(r.et) + ' s' : why; const T = $('eR'); T.textContent = ''; const row = (...a) => { const tr = T.insertRow(); for (const x of a) tr.insertCell().textContent = x; };
    if (!this.mp) $('eA').textContent = 'Otra carrera'; if (!solo) row('', this.bot ? 'Piloto automático' : 'Tú', nm); row('Coche', CARS[g.opt.car].name, ...(solo ? [] : [cid ? CARS[cid].name : ''])); const f = (x, u = '') => x == null ? '–' : com(x) + u, L = (n, a, b) => row(n, a, ...(solo ? [] : [o ? b : '…']));
    L('Reacción', r.foul === 'roja' ? com(r.rt) + ' nula' : f(r.rt), o ? o.f === 'roja' ? com(o.rt) + ' nula' : f(o.rt) : ''); P.forEach(([n], i) => L(n, f(r.m[i]), f(o?.m[i]))); L('Velocidad en meta', r.kmh ? com(r.kmh, 1) + ' km/h' : '–', o?.v ? com(o.v, 1) + ' km/h' : '–'); L('Reacción + tiempo', f(r.tot), o && o.et != null ? f(o.et + o.rt) : '–');
    if (!this.bot && ok) { if (this.nb && !r.foul) row(this.pb === null ? 'Tu primer tiempo con este coche' : 'Tu mejor tiempo con este coche', this.pb === null ? com(r.et) : 'antes ' + com(this.pb)); else if (this.pb !== null) row('Tu mejor tiempo', com(this.pb)); } const cells = [...T.rows]; cells.forEach(t => { if (t.cells.length < 3 && !solo) t.cells[1].colSpan = 2; });
    if (this.mp) g.sala.board(); if (o && !this.saidW && ok) { this.saidW = this.id_; const q = w ? r.q : -r.q; this.a.snd.announce(`${solo ? 'Finish' : 'Winner, ' + (q < 0 ? 'left' : 'right') + ' lane'}. ${(w ? r.et : o.et ?? r.et).toFixed(2)} seconds.`); } if (this.saidW !== this.id_) this.saidW = 0; if (this.ai) this.board(r);
  }
  // ---------------- sala
  cast(o) { const g = this.g; g.sala.net.cast({ a: 'dr', r: this.mp.r, ...o }); }
  net(id, o) { if (!this.on || id !== this.opp) return; if (o.k === 'st') this.st0 = true; else if (o.k === 'ar') this.st = true; else if (o.k === 'go' && Number.isFinite(o.t) && this.amber === null) this.amber = clamp(o.t, this.now() - 1, this.now() + 6); else if (o.k === 'fo') { this.of = o.f === 'roja' ? 'roja' : 'calle'; } else if (o.k === 'sl' && Array.isArray(o.m)) { const n = v => Number.isFinite(v) ? v : null; this.sl = { id: this.id_, m: o.m.slice(0, 5).map(n), rt: n(o.rt) ?? 0, et: n(o.et), v: n(o.v), f: o.f === 'roja' ? 'roja' : o.f ? 'calle' : '' }; if (this.sl.et) this.g.world.score(this.q > 0 ? 0 : 1, this.sl.et, this.sl.v || 0); this.slip(); } }
  // ---------------- pantalla
  hud(touch) {
    const g = this.g, r = this.me, c = g.car; const H = $('dHint'), rep = !!g.rep; $('dragh').hidden = rep; if (rep) return; let t = ''; const E = g.state === 'end', far = c.s < GATE - 14 || Math.abs(c.d) > 5, up = touch ? 'el botón ▲' : 'E';
    if (this.mp && !this.mp.T0) t = 'Esperando a los demás…'; else if (E || this.bot) t = ''; else if (r.ph === 'pits') t = this.open ? `Pasa la barrera y ve a la calle ${this.q < 0 ? 'izquierda' : 'derecha'}` : far ? 'Avanza hasta la barrera' : `Espera a que digan el número ${this.n}`; else if (r.ph === 'lane') t = Math.abs(c.d - r.q * LANE) < 2.9 ? 'Sigue hasta el charco' : `Tu calle es la ${this.q < 0 ? 'izquierda' : 'derecha'}`; else if (r.ph === 'burn') t = r.heat < .02 ? 'Mantén el gas para calentar los neumáticos' : r.heat < .75 ? 'Aguanta el gas…' : r.heat < 1.15 ? '¡En su punto! Suelta el gas' : 'Te estás pasando, suelta el gas'; else if (r.ph === 'stage') t = 'Avanza hasta la línea de salida'; else if (r.ph === 'ready') t = !r.armed ? 'Suelta el gas' : this.amber === null ? (I_(c) ? 'Suelta el freno con el verde' : 'Freno y gas a la vez para subir vueltas') : this.now() < this.amber + 1.5 ? 'Atento al verde' : '¡Gas!';
    if (H.textContent !== t) H.textContent = t; const hb = $('dHeat'), sh = ['lane', 'burn', 'stage', 'ready'].includes(r.ph) && !E; hb.hidden = !sh; if (sh) hb.lastElementChild.firstElementChild.style.left = clamp(r.heat / 1.6 * 100, 0, 100) + '%';
    $('dNum').parentNode.hidden = r.ph === 'race' || r.ph === 'done' || E; const tr = $('dTree'), on = r.ph === 'ready' || r.ph === 'stage' || r.ph === 'race' && this.amber !== null && this.now() < this.amber + 3; tr.hidden = !on;
    const s = $('dShift'), n = r.up; s.hidden = !n; if (n && s.dataset.k !== up) { s.dataset.k = up; s.textContent = touch ? '▲ Sube marcha' : 'E  Sube marcha'; }
    $('time').textContent = com(g.time, 2) + ' s'; $('km').textContent = r.ph === 'race' || E ? `${Math.round(clamp(r.x, 0, r.len))} de ${Math.round(r.len)} m` : `Calle ${this.q < 0 ? 'izquierda' : 'derecha'}`; $('delta').textContent = this.bot ? 'Piloto automático' : g.pb ? 'Tu mejor tiempo ' + com(g.pb.t) : '';
  }
}
