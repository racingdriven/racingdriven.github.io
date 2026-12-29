// Síntesis en tiempo real: motor por explosiones, transmisión, turbo o compresor, rodadura, viento y golpes.
// Todo con memoria reservada de antemano: ni objetos nuevos ni recolector de basura en el hilo de audio, que es lo que lo hacía cortarse.
// f, df: resonancias del escape y cuánto suben con las vueltas; n: explosiones por ciclo; am, off: fuerza y retraso de cada cilindro
const TY = [
  { f: [95, 260, 720, 1900], df: [90, 260, 700, 900], off: [0, 0, 0, 0], am: [1, .93, 1.05, .9], pipe: 1.9, fb: .30, dr: 1.5, tu: 1, gw: 1, pop: [.085, 3600, .5], vol: 1 }, // 1.6 turbo Rally1
  { f: [95, 330, 980, 2300], df: [90, 260, 700, 900], off: [0, 0, 0, 0], am: [1, .93, 1.05, .9], pipe: 1.3, fb: .26, dr: 1.6, bl: 1, gw: .6, pop: [.03, 4500, .35], vol: 1 }, // 037 con compresor
  { f: [68, 175, 520, 1450], df: [70, 190, 480, 700], off: [0, .20, .02, .17], am: [1.12, .62, 1, .70], pipe: 2.7, fb: .40, dr: 1.7, tu: .8, gw: .7, pop: [.05, 3800, .55], vol: 1.05, h4: .20 }, // bóxer: colectores desiguales, borboteo
  { f: [84, 235, 810, 2100], df: [85, 240, 820, 1100], off: [0, .03, 0, .02], am: [1, .84, 1.08, .88], pipe: 2.2, fb: .34, dr: 1.9, tu: 1.15, gw: .75, pop: [.13, 3300, .75], vol: 1 }, // 4G63 con antilag
  { f: [105, 300, 900, 2350], df: [95, 290, 800, 1100], off: [0, .02, 0, .03], am: [1, .88, 1.06, .86], pipe: 1.15, fb: .30, dr: 2.05, tu: 1.45, gw: 1.05, pop: [.12, 3900, .85], vol: 1.02 }, // 205 T16: tubo corto y turbo enorme
  { f: [150, 430, 1180, 3000], df: [170, 420, 900, 1500], off: [0, .03, 0, .02, 0, .03, 0, .02, 0, .03, 0, .02], am: [1, .86, 1.04, .84, .98, .88, 1.02, .85, 1.03, .87, .97, .84], pipe: .92, fb: .24, dr: 1.75, gw: .22, na: 1, dk: 2.4, pop: [.055, 3000, .85], vol: .98, bang: .95 }, // V12 6.5: agudo y lleno
  { f: [130, 360, 1020, 2650], df: [150, 380, 860, 1300], off: [0, .09, 0, .08, 0, .10, 0, .08, 0, .09], am: [1, .74, 1.05, .78, .96, .72, 1.06, .77, .98, .75], pipe: 1.05, fb: .28, dr: 1.85, gw: .22, na: 1, dk: 2.7, pop: [.075, 2800, .8], vol: 1, bang: .8 }, // V10 5.2: más áspero, media orden marcada
  { f: [215, 620, 1750, 4300], df: [70, 160, 420, 700], off: [0, 0], am: [1, .96], pipe: .62, fb: .46, dr: 2.3, two: 1, gw: 0, pop: [0, 1e9, 0], vol: .92 }, // 2 tiempos, 125 cc: una explosión por vuelta y tubarro
  { f: [112, 320, 940, 2500], df: [105, 330, 860, 1250], off: [0, .16, .03, .13], am: [1.08, .78, 1, .82], pipe: .98, fb: .36, dr: 2.15, tu: 1.1, gw: .95, pop: [.045, 4200, .5], vol: 1, h4: .16, bang: .7, ev: 1 }, // V4 2.0 turbo a 90°: ronco y seco, más el silbido del motor eléctrico
  { f: [72, 190, 560, 1600], df: [95, 260, 620, 900], off: [0, .22, .04, .14, .02, .20, .06, .10], am: [1.10, .74, 1, .82, 1.06, .70, .96, .86], pipe: 1.35, fb: .30, dr: 1.9, gw: .85, na: 1, dk: 1.0, pop: [.07, 2600, .7], vol: 1.05, h4: .22, bang: .6 }, // V8 5.0 de cruceta: gorgoteo grave
  { f: [100, 290, 860, 2250], df: [120, 340, 820, 1150], off: [0, .05, .01, .06, 0, .04], am: [1, .88, 1.03, .86, 1.02, .90], pipe: 1.25, fb: .28, dr: 1.75, tu: .55, gw: .22, dk: 1.4, pop: [.05, 3200, .6], vol: .95, h4: .08, bang: .5 }, // bóxer de seis biturbo
  { f: [48, 130, 420, 1250], df: [70, 200, 520, 800], off: [0, .02, 0, .03, .01, .02], am: [1.08, .92, 1.04, .90, 1.06, .94], pipe: 2.6, fb: .36, dr: 2.2, tu: 2.1, gw: .55, pop: [0, 1e9, 0], vol: 1.12, h4: .10, die: 1 }, // diésel de camión: seis cilindros enormes y turbo que silba
  { f: [70, 190, 600, 1700], df: [80, 240, 620, 900], off: [0, .02, 0, .02], am: [1, .92, 1.04, .90], pipe: 2.4, fb: .30, dr: 1.4, tu: .55, gw: .15, pop: [0, 1e9, 0], vol: .82, h4: .06, die: .7 }, // diésel 2.8 de calle
  { f: [200, 500, 1200, 2600], df: [0, 0, 0, 0], off: [0], am: [1], pipe: 1, fb: 0, dr: 1, gw: 0, pop: [0, 1e9, 0], vol: 0, elec: 1 }, // SuperVan: tres motores eléctricos y reductoras de dientes rectos; no hay explosiones
  { f: [98, 285, 880, 2250], df: [115, 330, 860, 1300], off: [0, .03, .01, .04, 0, .03, .02, .04], am: [1.03, .88, 1, .86, 1.04, .89, .98, .85], pipe: 1.05, fb: .27, dr: 1.95, tu: 1.35, gw: .35, dk: 1.6, pop: [.10, 3000, .85], vol: 1.03, h4: .05, bang: .85 }]; // V8 5.0 biturbo de cigüeñal plano: explosiones parejas, agudo arriba y petardeo al soltar
for (const Y of TY) { Y.n = Y.off.length; Y.off = Float64Array.from(Y.off); Y.am = Float64Array.from(Y.am); for (const k of ['tu', 'bl', 'na', 'two', 'h4', 'bang', 'ev', 'die', 'elec']) Y[k] ||= 0; Y.dk ||= 0; Y.f = Float64Array.from(Y.f); Y.df = Float64Array.from(Y.df); }
const PN = ['rpm', 'thr', 'boost', 'speed', 'grav', 'skid', 'sqz', 'hum', 'inside', 'on', 'cut', 'el'], NP = PN.length, NF = 18, TN = 4096, SIN = new Float64Array(TN + 1); for (let i = 0; i <= TN; i++) SIN[i] = Math.sin(i / TN * 2 * Math.PI);
const sn = p => { p = (p - Math.floor(p)) * TN; const i = p | 0; return SIN[i] + (SIN[i + 1] - SIN[i]) * (p - i); }, sst = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
const TAU = [.012, .018, .05, .05, .04, .03, .03, .05, .03, .025, .004, .035]; // tiempo de suavizado de cada mando
class Eng extends AudioWorkletProcessor {
  static get parameterDescriptors() { return PN.map(name => ({ name, defaultValue: name === 'rpm' ? 1200 : 0, automationRate: 'k-rate' })); }
  constructor() {
    super(); this.S = new Float64Array(NP); this.S[0] = 1200; this.T = new Float64Array(NP); this.a = new Float64Array(NF); this.b = new Float64Array(NF); this.w = new Float64Array(NF); this.q = new Float64Array(NF).fill(1); this.dl = new Float64Array(8192); this.dp = 0; this.lp = 0; this.lp2 = 0;
    this.ty = 0; this.want = 0; this.fade = 1; this.seed = 12345; this.ph = 0; this.cyl = 0; this.amp = 1; this.rv = 0; this.ps = 0; this.ep = 0; this.gp = 0; this.bov = 0; this.pt = 0; this.lim = 0; this.st = 0; this.sf = 2000; this.s0 = 0; this.s1 = 0; this.s2 = 0; this.lin = 0; this.lin2 = 0; this.dcx = 0; this.dcy = 0; this.skip = 0; this.cutP = 0; this.m = new Float64Array(6); this.el = 0; this.gl = 0;
    this.pT = new Float64Array(8).fill(9); this.pA = new Float64Array(8); this.pi = 0; this.hT = new Float64Array(8).fill(9); this.hA = new Float64Array(8); this.hK = new Uint8Array(8); this.hi = 0;
    this.port.onmessage = e => { const m = e.data; if (m.hit) { this.hi = (this.hi + 1) & 7; this.hT[this.hi] = 0; this.hA[this.hi] = m.hit; this.hK[this.hi] = m.k || 0; } else if (m.type !== undefined) this.want = m.type; };
  }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; return (this.seed >>> 0) / 4294967296; }
  bp(i, x) { const a = this.a, b = this.b, w = this.w[i]; a[i] += w * b[i]; b[i] += w * (x - a[i] - b[i] * this.q[i]); return b[i]; }
  set(i, f, q) { const m = sampleRate * .21; this.w[i] = 2 * Math.sin(Math.PI * (f > m ? m : f) / sampleRate); this.q[i] = 1 / q; }
  pop(a) { this.pi = (this.pi + 1) & 7; this.pT[this.pi] = 0; this.pA[this.pi] = a; }
  process(_, out, P) {
    const O = out[0], L = O[0], R = O[1] || O[0], n = L.length, S = this.S, T = this.T, sr = sampleRate, dt = 1 / sr; for (let i = 0; i < NP; i++) T[i] = P ? P[PN[i]][0] : this.p[i];
    for (let i0 = 0; i0 < n; i0 += 32) { // mandos y filtros, cada 32 muestras
      const i1 = Math.min(n, i0 + 32), h = (i1 - i0) * dt; const r0 = S[0], t0 = S[1]; for (let i = 0; i < NP; i++) S[i] += (T[i] - S[i]) * (1 - Math.exp(-h / TAU[i]));
      if (this.ty !== this.want) { this.fade -= h / .03; if (this.fade <= 0) { this.fade = 0; this.ty = this.want < TY.length ? this.want : 0; this.cyl = 0; } } else if (this.fade < 1) this.fade = Math.min(1, this.fade + h / .05);
      const Y = TY[this.ty], two = Y.two, die = Y.die, thr = S[1], boost = S[2], spd = S[3], grav = S[4], skid = S[5], sqz = S[6], hum = S[7], ins = S[8], on = S[9] * this.fade, r = S[0] / 8000, load = .32 + .68 * thr, na = Y.na, F = Y.f, dF = Y.df;
      const pw = two ? sst(6800, 10400, S[0]) * thr : 0, dr0 = (S[0] - r0) / (i1 - i0); let rpm = r0;
      this.set(0, F[0] + dF[0] * r, 1.4); this.set(1, F[1] + dF[1] * r, 2.2); this.set(2, F[2] + dF[2] * r, 2.4); this.set(3, F[3] + dF[3] * r, 2);
      this.set(4, two ? 5200 : na ? 640 + 900 * r : 3800 + 3600 * boost, two ? 1.4 : na ? 1.3 : 5); this.set(5, 210 + spd * 5, .9); this.set(6, 1250 + spd * 14, .8); this.set(7, 700, .8); this.set(8, this.sf, 7); this.set(9, 420 + spd * 9, .7); this.set(10, 1500 + 1800 * this.bov, 1.6); this.set(11, 1250, 1.2); this.set(12, 120 + spd * 7, 1.1); this.set(13, 780 + spd * 9, 1.4); this.set(14, 380 + 120 * r, 1.1);
      if (T[10] > 1.5) this.lim = (this.lim + h * 17) % 1; else this.lim = 0; const gLim = T[10] > 1.5 ? (this.lim < .5 ? 1 : two ? .45 : .30) : 1, gCut = 1 - .72 * (S[10] > 1 ? 0 : S[10]);
      if (T[10] === 1 && !this.cutP && Y.bang && thr > .5 && S[0] > 4500) this.pop(Y.bang); this.cutP = T[10] === 1 ? 1 : 0;
      const ev = Y.ev ? Math.min(1, Math.abs(S[11]) * 1.2 + .06) * Math.min(1, spd / 9) * (S[11] < 0 ? .075 : .052) * (1 + .6 * ins) / (1 + spd * .006) : 0, D = Math.min(8000, 2 * Y.pipe / (two ? 480 : 400) * sr) | 0, kn = r > .5 ? 1 : .5 + r, fk = Y.n / 2, bl = Y.bl, tu = Y.tu, wV = .0000225 * spd * spd * (1 - ins * .3), whn = Math.min(.05, spd * .0011) * (.35 + .65 * thr) * Y.gw * (1 + ins), dec = two ? 7.5 - 2.5 * pw : 4.2 - 1.6 * load, nLev = two ? .12 + .30 * pw : .18 + .25 * load;
      const elec = Y.elec, eT = Math.min(1, Math.abs(S[11])), eR = S[11] < -.02 ? 1 : 0, eS = elec ? Math.min(1, spd / 5) : 0, eA = elec ? 1.4 * (.35 + .65 * Math.sqrt(eT)) * eS * (1 + .35 * ins) : 0, eH = elec ? 1 / (1 + spd * .012) : 0; if (elec) { this.set(15, 900 + spd * 46, 6); this.set(16, 2400 + spd * 30, 2.5); }
      let pops = 0, hits = 0; for (let k = 0; k < 8; k++) { if (this.pT[k] < .25) pops |= 1 << k; if (this.hT[k] < .7) hits |= 1 << k; }
      for (let i = i0; i < i1; i++) {
        rpm += dr0; const nz = this.rnd() * 2 - 1; const rv = rpm / 60; this.rv += rv * dt; if (this.rv >= 720) this.rv -= 720;
        this.ph += rv * (two ? 1 : fk) * dt;
        if (this.ph >= 1) { // nueva explosión
          this.ph -= 1; this.cyl = this.cyl + 1 >= Y.n ? 0 : this.cyl + 1; let m = Y.am[this.cyl] * (two ? .93 + this.rnd() * .14 : (na ? .95 : .9) + this.rnd() * (na ? .1 : .2));
          if (two) { // con poco gas, el 2 tiempos «cuatrea»: falla una de cada dos o tres explosiones
            const poor = (1 - sst(.12, .5, thr)) * (1 - .55 * sst(9000, 13500, rpm)); this.skip = this.skip ? 0 : this.rnd() < poor * .85 ? 1 : 0; if (this.skip) m *= .18; else m *= 1 + .5 * poor; }
          this.amp = m; if (Y.pop[0] && thr < .22 && rpm > Y.pop[1] && on > .5 && this.rnd() < Y.pop[0] * 2 / fk * .5) this.pop(Y.pop[2] * (.6 + this.rnd() * .8)); }
        const of = Y.off[this.cyl], ph = this.ph, xo = ph - of; let e = 0, ex; const x = xo < 0 ? 0 : xo;
        if (two) { // pulso seco del escape y onda que vuelve del tubarro
          e = Math.exp(-x * dec) * sn(Math.min(.5, x * 5.5)) * this.amp; ex = e * (.42 + .75 * thr) + (.20 * sn(ph) + .16 * sn(ph * 2 + .1) + pw * (.24 * sn(ph * 3 + .2) + .20 * sn(ph * 4) + .15 * sn(ph * 6 + .3))) * this.amp * load + nz * Math.exp(-x * 6) * nLev * load;
        } else {
          e = xo < 0 ? 0 : Math.exp(-x * dec) * sn(Math.min(.5, x * (3.5 + Y.dk * .3))) * this.amp; e += .28 * sn(ph) + .16 * sn((this.cyl + ph) * .5) + Y.h4 * sn((this.cyl + ph) * .25);
          if (na) e += (.17 * sn((this.cyl + ph) / Y.n * 2) + .13 * sn((this.cyl + ph) / Y.n * 4 + .2) + .16 * sn(ph * 2 + .15) * r + .12 * sn(ph * 3 + .3) * r * r) * kn; ex = e * load + nz * Math.exp(-x * 5) * nLev * load; }
        if (die) ex += nz * Math.exp(-x * 22) * die * (.55 - .2 * thr) * this.amp; ex *= gLim * gCut;
        const dv = this.dl[(this.dp - D + 8192) & 8191]; this.lp += (dv - this.lp) * (two ? .55 : .38); ex -= this.lp * Y.fb; this.dl[this.dp] = ex; this.dp = (this.dp + 1) & 8191;
        let a; if (two) a = this.bp(0, ex) * .75 + this.bp(1, ex) * (.85 + .3 * pw) + this.bp(2, ex) * (.55 + .85 * pw) + this.bp(3, ex) * (.22 + .55 * pw);
        else a = this.bp(0, ex) * (na ? .85 : 1.1) + this.bp(1, ex) * .9 + this.bp(2, ex) * (.45 + .5 * load + na * .25 * r) + this.bp(3, ex) * (.18 + (.35 + na * .25) * load * r);
        a = Math.tanh(a * (Y.dr + load * 1.3)) * .62 * Y.vol;
        let ind = 0;
        if (bl) { this.ps += rv * 5.7 * dt; ind = (sn(this.ps) * .5 + sn(this.ps * 2 + .064) * .35 + ((this.ps % 1) * 2 - 1) * .12) * (.018 + .085 * thr) * Math.min(1, r * 1.5); if (this.ps > 1024) this.ps -= 1024; }
        else if (tu) { this.ps += (2400 + 6200 * boost) * dt; if (this.ps > 1024) this.ps -= 1024; ind = (sn(this.ps) * .012 * boost + this.bp(4, nz) * .035 * boost) * tu; if (this.pt - T[1] > .5 && boost > .45) this.bov = 1; this.pt += (T[1] - this.pt) * .0006; this.bov *= .99988; ind += this.bp(10, nz) * .16 * this.bov * tu; }
        else if (na) ind = this.bp(4, nz * .35 + e * 1.1) * .085 * thr * (.4 + r); // aspiración de los atmosféricos
        else if (two) ind = this.bp(4, nz) * (.018 + .055 * thr) * r + this.bp(14, e) * .10 * thr + sn(this.rv * 11) * .006 * r; // bufido de admisión y cadena
        if (ev > .001) { this.ep += (180 + spd * 27) * dt; if (this.ep > 1024) this.ep -= 1024; ind += (sn(this.ep) * .5 + sn(this.ep * 2.01 + .1) * .30 + sn(this.ep * 3) * (S[11] < 0 ? .28 : .10)) * ev; }
        if (whn > 0) { this.gp += spd * (this.ty ? 7.4 : 9.6) * dt; if (this.gp > 1024) this.gp -= 1024; ind += (sn(this.gp) * .6 + sn(this.gp * 2) * .3) * whn; }
        let pop = 0; if (pops) for (let k = 0; k < 8; k++) if (pops & 1 << k) { const t = this.pT[k] += dt; pop += this.pA[k] * Math.exp(-t * (na ? 26 : 38)) * Math.min(1, t * 1500) * (nz * .8 + sn(t * (na ? 74 : 111)) * (na ? .95 : 1)) * .7; }
        // rodadura: ruido grave, chinas contra los bajos, chirrido y zumbido de neumático
        let gr = 0; if (grav > .002 || skid > .002) { gr = this.bp(5, nz) * .26 * grav + this.bp(6, nz) * .10 * grav + this.bp(7, nz) * .42 * skid; if (this.rnd() < (grav * spd * .55 + skid * 26) * dt) { this.st = .25 + this.rnd() * .5; this.sf = 1400 + this.rnd() * 3200; } } this.st *= .9965; gr += this.bp(8, this.st * nz) * .5;
        if (sqz > .004) { this.s2 += (nz - this.s2) * .0025; const f1 = 720 + 260 * sqz + this.s2 * 900; this.s0 += f1 * dt; if (this.s0 >= 1) this.s0 -= 1; this.s1 += f1 * 1.507 * dt; if (this.s1 >= 1) this.s1 -= 1; gr += (Math.tanh(sn(this.s0) * 2.2) * .6 + sn(this.s1) * .35 + this.bp(11, nz) * .9) * .11 * sqz * (.75 + this.s2 * 4); }
        if (hum > .004) gr += this.bp(12, nz) * .20 * hum + this.bp(13, nz) * .035 * hum; const wi = this.bp(9, nz) * wV;
        let hh = 0; if (hits) for (let k = 0; k < 8; k++) if (hits & 1 << k) { const t = this.hT[k] += dt, q = this.hK[k]; hh += this.hA[k] * Math.exp(-t * (q === 2 ? 26 : q === 1 ? 9 : 14)) * Math.min(1, t * 900) * (q === 2 ? nz * .5 + sn(t * 143) * .3 : nz * (q ? .7 : .35) * Math.exp(-t * 10) + sn(t * (q ? 67 : 54) * Math.exp(-t * 5)) * .8); }
        let mot = (a * (.34 + .4 * thr) + pop * .55) * on;
        if (elec) { // silbido que sube con la velocidad y se endurece con el par: engrane de las reductoras delantera y traseras (desafinadas entre sí), segundo tren y conmutación del inversor
          const M = this.m, w = spd * dt; this.el += (eT - this.el) * .0012; M[0] += w * 13.1; M[1] += w * 13.27; M[2] += w * 31.4; M[3] += w * 5.35; M[4] += (2900 + 520 * this.el) * dt; M[5] += w * .452; for (let k = 0; k < 6; k++) if (M[k] > 4096) M[k] -= 4096;
          const wob = 1 + .10 * sn(M[5]), L_ = this.el; mot = 0;
          ind = ((sn(M[0]) * .50 + sn(M[1]) * .44 + sn(M[0] * 2 + .1) * (.16 + .22 * L_) + sn(M[1] * 3 + .3) * (.05 + .16 * L_)) * wob * .19 + sn(M[2]) * (.030 + .055 * L_) * eH * 1.6 + (sn(M[3]) * .7 + sn(M[3] * 2 + .2) * .5) * (.05 + .13 * L_) + (eR ? sn(M[0] * 1.5) * .07 * L_ : 0) + this.bp(15, nz) * (.02 + .07 * L_)) * eA + sn(M[4] + .12 * sn(M[4] * .5)) * (.010 + .016 * L_ * (1 - eS)) + this.bp(16, nz) * .010 * (1 + 2 * L_);
        } this.lin += (mot - this.lin) * .32; this.lin2 += (this.lin - this.lin2) * .6; mot += ((two ? mot : this.lin2) * 1.15 - mot) * ins;
        let y = (mot + ind * on + gr + wi + hh) * 1.05; const d = y - this.dcx + .9985 * this.dcy; this.dcx = y; this.dcy = d; y = Math.tanh(d); L[i] = y * .8; R[i] = (y * .93 + gr * .07 * nz) * .8;
      }
    }
    if (!(Math.abs(this.dcy) < 50)) { this.a.fill(0); this.b.fill(0); this.dl.fill(0); this.lp = this.lin = this.lin2 = this.dcx = this.dcy = this.s2 = this.st = 0; for (let i = 0; i < NP; i++) S[i] = T[i] === T[i] ? T[i] : 0; L.fill(0); R.fill(0); } // nunca se queda mudo por un número malo
    return true;
  }
}
registerProcessor('eng', Eng);
