// Tus repeticiones: el mejor tiempo de cada coche en cada tramo, con su repetición
const $ = i => document.getElementById(i), el = (n, t, c) => { const e = document.createElement(n); if (t !== undefined) e.textContent = t; if (c) e.className = c; return e; };

export class Tiempos {
  constructor(g, a) { // a = { SETS, CARS, ORDER, store, fmt, go(set, tramo, coche) }
    this.g = g; this.a = a; const d = this.d = $('tiempos'); this.n = 0;
    $('mine').onclick = () => this.open(); $('tX').onclick = () => d.close(); d.addEventListener('close', () => { this.n++; this.busy = false; });
    for (const t of ['keydown', 'pointerdown', 'wheel']) d.addEventListener(t, e => e.stopPropagation()); // que el menú no reaccione por debajo
    $('tSet').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k && !this.busy) { this.set = k; if (!a.SETS[k].st[this.st] || !this.count(k, this.st)) this.st = this.first(k); this.paint(); $('tSet').querySelector('[aria-pressed=true]').focus(); } };
    $('tSt').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k && !this.busy) { this.st = k; this.paint(); $('tSt').querySelector('[aria-pressed=true]').focus(); } };
    $('tLis').onclick = e => { const b = e.target.closest('button'); if (b) this.play(b); };
  }
  rep(s, k, c) { return this.a.store.get(`rep.${s}.${c}.${k}`, null); }
  time(s, k, c) { const r = this.rep(s, k, c), b = this.a.store.get(`best.${s}.${c}.${k}`, null)?.t ?? null; return r ?? b; }
  count(s, k) { return this.a.ORDER.filter(c => this.rep(s, k, c) !== null).length; }
  first(s) { const K = Object.keys(this.a.SETS[s].st); return K.find(k => this.count(s, k)) || K.find(k => this.a.ORDER.some(c => this.time(s, k, c) !== null)) || K[0]; }
  open(msg = '') { const o = this.g.opt; if (this.g.state !== 'menu' || this.d.open) return; this.set = o.set; this.st = o.stage; if (!this.g.sala?.guest && !this.count(this.set, this.st)) { // si ahí no hay nada, se abre donde sí haya
    const K = Object.keys(this.a.SETS), any = s => Object.keys(this.a.SETS[s].st).some(k => this.count(s, k)), s = any(o.set) ? o.set : K.find(any); if (s) { this.set = s; this.st = this.first(s); } } this.paint(); $('tM').textContent = msg; this.d.showModal(); this.d.querySelector('.tb')?.scrollTo(0, 0); }
  paint() {
    const { SETS, CARS, ORDER, fmt, store } = this.a, s = this.set, k = this.st, fix = !!this.g.sala?.guest, tab = (id, L) => { $(id).replaceChildren(...L.map(([v, t, n, on]) => { const b = el('button', t); b.type = 'button'; b.dataset.k = v; b.setAttribute('aria-pressed', on); b.disabled = fix && !on; if (n) { b.append(el('small', n)); b.setAttribute('aria-label', `${t}, ${n} ${n === 1 ? 'repetición' : 'repeticiones'}`); } return b; })); };
    tab('tSet', Object.entries(SETS).map(([v, S]) => [v, S.t, Object.keys(S.st).reduce((n, x) => n + this.count(v, x), 0), v === s])); tab('tSt', Object.entries(SETS[s].st).map(([v, x]) => [v, x[0], this.count(s, v), v === k]));
    const T = ORDER.map(c => ({ c, t: this.time(s, k, c), r: this.rep(s, k, c) })), H = T.filter(x => x.t !== null).sort((a, b) => a.t - b.t), N = T.filter(x => x.t === null);
    $('tLis').replaceChildren(...H.map(({ c, t, r }) => {
      const li = el('li'), n = el('div'); n.append(el('b', CARS[c].name)); const lap = s === 'ka' ? store.get('lap.ka.' + c, null) : null; if (r === null) n.append(el('span', 'Este tiempo no tiene repetición. Vuelve a acabar el tramo y se guardará.')); else if (lap !== null) n.append(el('span', 'Mejor vuelta en este circuito: ' + fmt(lap)));
      li.append(n, el('strong', fmt(t))); if (r !== null) { const b = el('button', 'Ver'); b.type = 'button'; b.dataset.c = c; b.setAttribute('aria-label', `Ver la repetición con el ${CARS[c].name}`); li.append(b); } return li;
    })); $('tNo').textContent = H.length ? (N.length ? 'Sin tiempo todavía: ' + N.map(x => CARS[x.c].name).join(', ') + '.' : '') : 'Aquí aún no has acabado ninguna carrera. Al llegar a meta se guarda sola la repetición de tu mejor tiempo con cada coche.'; $('tM').textContent = '';
  }
  async play(b) {
    if (this.busy) return; this.busy = true; const n = ++this.n; $('tM').textContent = 'Cargando la repetición…'; let r = false; try { r = await this.a.go(this.set, this.st, b.dataset.c, () => n === this.n && this.d.open); } catch (e) { console.error(e); }
    if (n !== this.n) return; this.busy = false; if (r === true) return; this.paint(); $('tM').textContent = r || 'No se ha podido abrir. Prueba otra vez.';
  }
}
