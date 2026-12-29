// Cuarto de milla: recta llana con zona de aparcamiento, calles de espera, caja de agua y dos calles preparadas. Sin dependencias.
import { Track } from './track.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const LANE = 4.4, WET = [-14.4, -9], GATE = -95, STALL = -152, QM = 402.336;
// agarre según lo calientes que estén los neumáticos: 0 fríos, 1 en su punto, 1,5 pasados
export const heatMu = h => h < .8 ? .68 + .32 * Math.sin(h / .8 * Math.PI / 2) : h < 1.15 ? 1 : 1 - .26 * Math.min(1, (h - 1.15) / .7);
export class DTrack extends Track {
  constructor(...a) { super(...a); this.FL.fill(1); this.BANK.fill(0); this.heat = .9; this.notes = []; }
  bumps(s, d) { return super.bumps(s, d) * (s > -20 && Math.abs(d) < 9.5 ? .18 : .6); }
  // cada coche lleva sus propios neumáticos: mismo circuito, otra temperatura
  own() { const t = Object.create(this); t.heat = 0; t._o = { i: 0, f: 0, s: 0, d: 0 }; t._o2 = { i: 0, f: 0, s: 0, d: 0 }; return t; }
  sample(x, z, hint, r) {
    super.sample(x, z, hint, r); const s = r.s, ad = Math.abs(r.d); if (r.i < 0 || s > 1290) { r.mu = .8; r.drag = .35; r.loose = .8; return r; } if (ad > 9.5) return r;
    if (s > WET[0] && s < WET[1]) { r.mu = .72; r.wet = 0; return r; } // charco de la caja de agua
    if (s > -20) { const k = clamp(1.05 - .06 * clamp(s / 420, 0, 1) - .10 * clamp((s - 420) / 300, 0, 1), 0, 2), g = clamp(Math.abs(ad - LANE) - 2.4, 0, 1); r.mu = this.grip * (k - .10 * g) * heatMu(this.heat); r.loose = .02; }
    return r;
  }
}
export const PTS = [['60 pies', 18.288], ['330 pies', 100.584], ['1/8 de milla', 201.168], ['1000 pies', 304.8], ['1/4 de milla', QM]];
export const stall = k => [-152 - (k >> 1) * 9, k & 1 ? 21 : 15];
