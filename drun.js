// Un coche en su calle y el piloto automático de la recta. Sin dependencias del navegador.
import { LANE, WET, GATE, PTS } from './dtrack.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, AX = -11.7; // eje motriz en el centro de la caja de agua
// ---------------- un coche en su calle: caja de agua, colocación, salida y tiempos
export class Runner {
  constructor(car, lane, o) { Object.assign(this, { c: car, q: lane, ph: 'pits', spin: 0, burnt: false, armed: false, foul: '', rt: null, et: null, m: [], kmh: 0, tl: null, x0: 0, hold: null, still: 0 }, o); car.t.heat = 0; }
  get heat() { return this.c.t.heat; } set heat(v) { this.c.t.heat = v; }
  get x() { return this.c.s + this.c.ax[0]; } // eje delantero respecto a la línea
  pin() { const c = this.c; this.hold ||= [c.pos[0], c.pos[2], c.s]; }
  cap(v) { const I = this.c.in, k = this.c.fwd - v; if (k > 0) { I.thr = 0; I.brk = Math.max(I.brk, clamp(k * .7, .08, .9)); } } // ayuda para parar en su sitio
  step(dt, now, green, amber) {
    const c = this.c, I = c.in, thr = I.thr, brk = I.brk, mine = Math.abs(c.d - this.q * LANE) < 2.9, fr = c.c.split === 1, ax = fr ? this.x : c.s - c.ax[1]; let rev = null; this.hold = null; this.spin *= Math.exp(-dt * 6);
    if (this.ph === 'lane' && mine) { const d = AX - ax; if (d < 16) this.cap(Math.sqrt(2 * 2.4 * Math.max(0, d - .3)) + .5); if (d < .9) this.ph = 'burn'; }
    if (this.ph === 'burn') {
      if (thr > .45 && c.gear !== -1) { this.pin(); this.heat = Math.min(1.7, this.heat + dt * .36 * thr); const top = .8 * c.c.redline * Math.PI / 30 / c.ratio[0]; this.spin = Math.max(this.spin, 0) + (top * thr - this.spin) * Math.min(1, dt * 7); rev = c.c.ev ? this.spin * c.ratio[0] : Math.min(this.spin * c.ratio[0] * 1.02 + c.c.idle * .02, c.c.redline * .1); I.thr = 0; I.brk = 1; }
      else if (this.heat > .3 && thr < .2 || ax > WET[1] + 1.2) { this.burnt = true; this.ph = 'stage'; }
    } else if (this.ph !== 'pits') this.heat = Math.max(0, this.heat - dt * (this.heat > 1.15 ? .03 : .008));
    if (this.ph === 'stage') { const d = -this.x; if (d < 12) this.cap(Math.sqrt(2 * 1.5 * Math.max(0, d)) + .45); if (d <= .03 && mine) { this.ph = 'ready'; this.armed = false; this.at = now; } }
    if (this.ph === 'ready') {
      if (thr < .06 || brk > .3) this.armed = true;
      if (this.armed && amber !== null && now >= amber && thr > .12 && brk < .3) { this.ph = 'race'; c.v[0] = c.v[2] = 0; }
      else { this.pin(); I.thr = 0; I.brk = 1; c.gear = 1; c.shiftCd = .2; const cc = c.c; rev = c.rpmW + ((cc.idle + (brk > .3 ? thr : thr * .25) * (cc.launch - cc.idle)) * Math.PI / 30 - c.rpmW) * Math.min(1, dt * 7); }
    }
    const x0 = this.x; c.step(dt); const x = this.x;
    if (this.hold) { const h = this.hold; c.pos[0] = h[0]; c.pos[2] = h[1]; c.s = h[2]; c.v[0] = c.v[2] = 0; c.w[1] = 0; c.speed = Math.abs(c.v[1]); if (rev !== null && !(c.c.ev && this.ph === 'ready')) { c.rpmW = rev; c.rpm = rev * 30 / Math.PI; } c.thr = thr; if (c.c.ev) c.eP = this.ph === 'burn' ? thr * .7 : 0; }
    if (this.spin > 2) c.wh.forEach((w, i) => { if (c.c.split === 1 ? i < 2 : i > 1) { w.om = this.spin; w.ang += this.spin * dt; w.slip = this.spin * w.R * .5; } });
    if (this.ph === 'race') this.time(now, dt, x0, x, green);
    return thr;
  }
  // toca subir marcha: cuentan las vueltas y también la velocidad de verdad, para no confundirse con el embrague o si patina
  get up() { const c = this.c, u = c.c.shiftUp; return !c.auto && this.ph === 'race' && c.gear > 0 && c.gear < c.c.topV.length && c.shift <= 0 && c.rpm > u * .955 && c.fwd * c.ratio[c.gear - 1] / c.c.R * 30 / Math.PI > u * .90; }
  time(now, dt, x0, x, green) {
    const c = this.c, at = p => now - dt * clamp((x - p) / Math.max(1e-6, x - x0), 0, 1), cross = p => x0 < p && x >= p;
    if (this.tl === null && x > .3) { this.tl = at(.3); this.rt = this.tl - green; if (this.rt < 0) this.foul = 'roja'; }
    if (this.tl !== null) { PTS.forEach(([, p], i) => { if (this.m[i] === undefined && cross(p) && p <= this.len + .01) this.m[i] = at(p) - this.tl; }); if (cross(this.len - 20.12)) this.tr = at(this.len - 20.12); if (this.et === null && cross(this.len)) { const T_ = at(this.len); this.et = T_ - this.tl; this.kmh = 20.12 / (T_ - (this.tr ?? T_ - 1)) * 3.6; this.ph = 'done'; } }
    if (!this.foul && this.et === null && this.q * c.d < c.hw * .55) this.foul = 'calle'; this.still = c.speed < 1 ? this.still + dt : 0;
  }
  get tot() { return this.et === null ? null : this.et + this.rt; }
}
// ---------------- piloto automático
export class Pilot {
  constructor(r) { this.r = r; this.w = .82 + Math.random() * .22; this.re = Math.random() < .05 ? -.34 : .02 + Math.random() * .30; this.wait = 0; }
  drive(dt, now, green, open) {
    const r = this.r, c = r.c, I = c.in, d0 = c.s < GATE + 1 ? 0 : r.q * LANE, ts = c.s < GATE - 9 ? Math.max(c.s + 8, GATE - 9) : c.s + (r.ph === 'race' ? 26 + c.speed * .5 : 11), h = Math.atan2(-c.R[2], c.R[8]); let e = Math.atan2(d0 - c.d, ts - c.s) - h; I.steer = clamp(e * (r.ph === 'race' ? 1.1 : 1.9), -1, 1); I.kb = false; I.raw = false; I.hb = 0; I.rev = false; I.thr = I.brk = 0;
    const go = v => { const k = v - c.fwd; I.thr = clamp(k * .35, 0, .7); I.brk = clamp(-k * .3, 0, .8); };
    if (r.ph === 'pits') go(open ? 9 : Math.min(7, Math.sqrt(Math.max(0, 2 * 2 * (GATE - 6 - c.s))))); else if (r.ph === 'lane') go(c.s < -40 ? 9 : 5); else if (r.ph === 'burn') { if (r.heat < this.w && !this.dn) I.thr = 1; else this.dn = 1; } else if (r.ph === 'stage') { this.wait += dt; go(this.wait > .8 ? 2.6 : 0); }
    else if (r.ph === 'ready') { I.brk = green !== null && now > green + this.re ? 0 : 1; I.thr = 1; if (!I.brk) I.thr = 1; } else if (r.ph === 'race') I.thr = 1; else { I.brk = .55; }
  }
}
