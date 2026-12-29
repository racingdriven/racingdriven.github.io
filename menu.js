// Menú de inicio en dos mitades: el coche girando en un estudio y el circuito recorrido a toda velocidad
import * as T from './lib/three.module.js';
import { Post } from './core.js';
import { AFIN, DAT } from './afinidad.js';
import { PROBE } from './probe.js';
const $ = i => document.getElementById(i), clamp = (v, a, b) => v < a ? a : v > b ? b : v, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), ease = u => 1 - (1 - u) ** 3;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// color del estudio para cada coche
const TONE = { svan: '#6a3a8c', one1: '#a8501c', ranger: '#28508c', maz: '#2b4a72', p911: '#4d6585', lc250: '#5f6a52', yaris: '#a3202b', i20n: '#b4501a', impreza: '#8f6a10', evo6: '#7a2436', l037: '#1f4a7d', p205: '#2c5f86', svj: '#2f6b4f', sterr: '#7d5a34', kart: '#8a6206', p919: '#3d4756' };
const LV = [[90, 'Pareja perfecta'], [75, 'Se entienden muy bien'], [60, 'Buena pareja'], [45, 'Hay que trabajarlo'], [30, 'Le cuesta mucho'], [0, 'Solo para valientes']];
const nf = v => v.toLocaleString('es-ES', { useGrouping: 'always' });
// valor, texto y longitud de cada línea; más larga siempre es mejor
const max = k => Math.max(...Object.values(DAT).map(d => d[k])), min = k => Math.min(...Object.values(DAT).map(d => d[k]));
const STAT = [['Potencia', d => nf(d.cv) + ' CV', d => Math.sqrt(d.cv / max('cv'))], ['Velocidad máxima', d => d.v + ' km/h', d => d.v / max('v')], ['De 0 a 100', d => String(d.a).replace('.', ',') + ' s', d => Math.sqrt(min('a') / d.a)], ['Ligereza', d => nf(d.kg) + ' kg', d => clamp(1.06 - d.kg / 1900, .05, 1)]];

export class Menu {
  constructor(g, api) {
    this.g = g; this.a = api; this.orb = .7; this.tilt = .16; this.zoom = 1; this.hold = 0; this.s = null; this.tone = new T.Color(TONE.yaris); this.toneTo = new T.Color(TONE.yaris); this.af = { v: 0 };
    this.ui(); this.studio();
  }
  // ---------------- estudio
  studio() {
    const r = this.g.r, S = this.sc = new T.Scene(), box = (w, h, d, x, y, z, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); return m; };
    const e = new T.Scene(); e.add(box(40, 16, 40, 0, 6, 0, .16), box(40, .1, 40, 0, -1.5, 0, .20), box(5, .1, 13, 0, 8, 0, 9), box(.1, 2.2, 14, -11, 3.6, 0, 5), box(.1, 1.2, 14, 11, 4.4, 0, 6), box(9, 2, .1, 0, 3.4, -13, 2.4), box(7, .6, .1, 0, 5, 13, 5)); e.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    const pm = new T.PMREMGenerator(r); this.env = pm.fromScene(e, .025); pm.dispose(); e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); S.environment = this.env.texture; S.environmentIntensity = 1;
    const L = this.key = new T.DirectionalLight(0xffffff, 3.2); L.position.set(4.5, 9, 3.5); L.castShadow = true; const c = L.shadow.camera; c.left = c.bottom = -4.2; c.right = c.top = 4.2; c.near = 2; c.far = 18; L.shadow.mapSize.set(1024, 1024); L.shadow.radius = 5; L.shadow.bias = -.0006; L.shadow.normalBias = .02; L.shadow.autoUpdate = false; S.add(L, L.target);
    // ciclorama: suelo y fondo del mismo color, con un charco de luz bajo el coche
    const m = this.bg = new T.ShaderMaterial({ depthWrite: false, depthTest: false, toneMapped: false, fog: false, side: T.BackSide, uniforms: { uC: { value: this.tone }, uP: { value: V() } }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 vD;uniform vec3 uC,uP;void main(){vec3 d=normalize(vD);float k;if(d.y<-.0005){vec2 q=uP.xz-d.xz*uP.y/d.y;float r=length(q*vec2(1.,.8));k=mix(.62,2.3,exp(-r*r*.045));k=mix(k,.62,smoothstep(8.,26.,r));}else k=mix(.62,1.45,smoothstep(0.,.2,d.y))*mix(1.,.6,smoothstep(.25,.9,d.y));gl_FragColor=vec4(uC*k,1.);}` });
    const b = new T.Mesh(new T.BoxGeometry(2, 2, 2), m); b.frustumCulled = false; b.renderOrder = -10; S.add(b);
    const f = new T.Mesh(new T.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .42, depthWrite: false })); f.receiveShadow = true; f.renderOrder = -5; S.add(f);
    this.cam = new T.PerspectiveCamera(30, 1, .2, 60); this.post = new Post(r, this.g.q, { exposure: .82, grade: [1, 1, 1] }); this.slot = new T.Group(); S.add(this.slot); this.vp = V();
  }
  // el coche elegido pasa del circuito al estudio
  car() {
    const G = this.g.model.group; for (const o of [...this.slot.children]) if (o !== G) this.slot.remove(o); this.slot.add(G); G.position.set(0, 0, 0); G.quaternion.identity(); G.updateMatrixWorld(true);
    const c = this.g.car.c; let y = 1e9; for (let i = 0; i < 4; i++) y = Math.min(y, this.g.model.wheels[i].position.y - this.radius(i)); this.y = -y; this.R = c.big?.[0] || Math.hypot(c.L, c.W) / 2; this.Ht = c.big?.[1] || c.Ht; this.key.shadow.needsUpdate = true; this.toneTo.set(TONE[c.id] || '#444'); PROBE.k.value = 0;
  }
  radius(i) { const c = this.g.car.c; return i < 2 ? c.Rf || c.R : c.Rr || c.R; }
  // ---------------- medidas
  size(W, H, k) { // W, H en píxeles del lienzo; k, escala de dibujo
    const w = innerWidth, h = innerHeight, u = W / w, box = i => { const b = $(i).getBoundingClientRect(); return { x: Math.round(b.left * u), y: Math.round(H - b.bottom * u), w: Math.round(b.width * u), h: Math.round(b.height * u) }; };
    this.vc = box('pCar'); this.vt = box('pSet'); if (!this.vc.w || !this.vt.w) return; this.g.post?.size(this.vt.w * k, this.vt.h * k, this.vt.w, this.vt.h); this.post.size(this.vc.w * Math.max(k, 1), this.vc.h * Math.max(k, 1), this.vc.w, this.vc.h); this.g.cam.aspect = this.vt.w / this.vt.h; this.g.cam.updateProjectionMatrix(); this.cam.aspect = this.vc.w / this.vc.h;
    this.fit(); const p = $('pCar').getBoundingClientRect(), i = $('carInfo').getBoundingClientRect(), top = p.height < 480 ? 26 : 54, zone = Math.max(.25, (i.top - p.top - top) / p.height); this.zone = zone; this.cy = (top + (i.top - p.top - top) * .54) / p.height;
  }
  // ---------------- dibujo
  frame(dt) {
    const g = this.g, w = g.world, C = g.cam, t = g.track; if (!w || !this.vt?.w) return; dt = clamp(dt, 0, .05);
    // vuelo por el circuito: la velocidad la mandan las curvas que vienen
    if (this.s === null || this.on !== t) { this.on = t; const S = Object.values(this.a.SETS[g.opt.set].st), a = t.ka ? 0 : S[Math.floor(Math.random() * S.length)][1]; this.s = t.ka ? t.lapL + 8 : a + 90; this.v = t.ka ? 12 : 34; this.q = null; w.boot = true; g.post.first = true; }
    const top = t.ka ? 27 : t.nu ? 88 : 66, aL = t.ka ? 34 : 38; let vt = top; for (let d = 0; d < 110; d += t.ka ? 2 : 5) { const i = t.idx(this.s + d), K = Math.abs(t.KS[i]); vt = Math.min(vt, Math.sqrt(aL / Math.max(K, 1e-4) + 2 * 26 * Math.max(0, d - 6))); }
    this.v += clamp(vt - this.v, -34 * dt, 17 * dt); this.s += this.v * dt; const end = t.ka ? t.lapL * 3 : this.a.SETS[g.opt.set].len - 60; if (this.s > end) { if (t.ka) this.s -= t.lapL; else { this.s = 60; this.q = null; w.boot = true; this.blink(); } }
    const hgt = t.ka ? .95 : 1.35, P = t.pose(this.s), L = 7 + this.v * (t.ka ? .28 : .42), A = t.pose(this.s + L), B = t.pose(this.s + L * .55), T_ = this.time = (this.time || 0) + dt, sh = calm ? 0 : this.v / 90; C.position.set(P.x, P.y + hgt + Math.sin(T_ * 47) * .006 * sh + Math.sin(T_ * 31) * .008 * sh, P.z);
    const m = this.m ||= new T.Matrix4(), q = this.qt ||= new T.Quaternion(); m.lookAt(C.position, this.vp.set((A.x + B.x) / 2, (A.y + B.y) / 2 + hgt * .82, (A.z + B.z) / 2), C.up.set(0, 1, 0)); q.setFromRotationMatrix(m); const K = t.KS[t.idx(this.s + 4)]; if (!this.q) this.q = q.clone(); else this.q.slerp(q, Math.min(1, dt * 9)); this.roll = (this.roll || 0) + (clamp(K * this.v * this.v * .0016, -.06, .06) - (this.roll || 0)) * Math.min(1, dt * 4); C.quaternion.copy(this.q); C.rotateZ(calm ? 0 : -this.roll);
    const fov = Math.min(88, (C.aspect < 1 ? 74 : 60) + this.v * .16); if (Math.abs(C.fov - fov) > .05) { C.fov = fov; C.updateProjectionMatrix(); } const f = this.fw ||= V(); C.getWorldDirection(f); w.carPos = [P.x, P.y, P.z]; w.carVel = [f.x * this.v, 0, f.z * this.v]; w.update(C.position, dt); f.y = 0; f.normalize(); w.sunFollow(C.position, f, (this.fc ||= V()).copy(C.position).addScaledVector(f, 16));
    const r = g.r, W = this.vt, c = this.vc; r.setRenderTarget(null); this.fix(W); g.post.use(); g.post.render(g.scene, C, dt, calm ? 0 : .8);
    // coche
    this.hold = Math.max(0, this.hold - dt); if (!this.drag && !this.hold) this.orb += dt * (calm ? .06 : .32); if (this.enterT !== undefined) { this.enterT += dt; const u = clamp(this.enterT / .6, 0, 1), e = ease(u); this.slot.position.x = this.from * (1 - e); this.spin = (1 - e) * 1.5 * this.from; this.key.shadow.needsUpdate = true; if (u >= 1) this.enterT = undefined; } const G = g.model?.group; if (!G || G.parent !== this.slot) return this.dot();
    G.position.y = this.y; this.tone.lerp(this.toneTo, Math.min(1, dt * 5)); const N = this.cam, tv = Math.tan(N.fov * Math.PI / 360), kart = this.R < 1.4, d = Math.max(this.R * 1.10 / (tv * N.aspect), (this.Ht * .62 + this.R * Math.sin(this.tilt) * .9) / (tv * this.zone * .92)) * this.zoom + this.R * .35, a = this.orb + (this.spin || 0), ct = Math.cos(this.tilt), my = this.Ht * (kart ? .42 : .44);
    N.position.set(Math.sin(a) * ct * d, my + Math.sin(this.tilt) * d, Math.cos(a) * ct * d); N.position.y = Math.max(.25, N.position.y); N.up.set(0, 1, 0); N.lookAt(0, my, 0); const cw = c.w, ch = c.h; N.setViewOffset(cw, ch, 0, (.5 - this.cy) * ch, cw, ch); N.updateMatrixWorld(); this.bg.uniforms.uP.value.copy(N.position);
    this.fix(c); this.post.use(); this.post.render(this.sc, N, dt, 0); this.dot();
  }
  fix(b) { this.g.r.setViewport(b.x, b.y, b.w, b.h); }
  leave() { this.fold(false); const r = this.g.r, e = r.domElement; r.setViewport(0, 0, e.width, e.height); this.post.dispose(); this.key.shadow.map?.dispose(); this.key.shadow.map = null; this.key.shadow.needsUpdate = true; this.s = null; this.drawer(false); }
  blink() { const b = $('flash'); b.style.transition = 'none'; b.style.opacity = 1; void b.offsetWidth; b.style.transition = ''; b.style.opacity = 0; }
  // plano del circuito con un punto que lo recorre
  map() {
    const t = this.g.track, N = t.ka ? t.lapN : t.n, a = t.ka ? N : 65, b = t.ka ? N * 2 : t.n - 1, st = Math.max(1, Math.floor((b - a) / 420)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const P = []; for (let i = a; i <= b; i += st) { const x = t.X[i], z = t.Z[i]; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const k = Math.min(112 / (x1 - x0), 88 / (z1 - z0)), ox = 60 - (x0 + x1) / 2 * k, oz = 48 - (z0 + z1) / 2 * k; this.mp = (x, z) => [x * k + ox, z * k + oz];
    $('mapa').innerHTML = `<path d="M${P.map(p => this.mp(...p).map(v => v.toFixed(1)).join(' ')).join('L')}${t.ka ? 'Z' : ''}"/><circle r="4.5"/>`; this.pt = $('mapa').lastChild;
  }
  dot() { if (!this.pt || !this.mp) return; const p = this.g.cam.position, [x, y] = this.mp(p.x, p.z); this.pt.setAttribute('cx', x.toFixed(1)); this.pt.setAttribute('cy', y.toFixed(1)); }
  // ---------------- interfaz
  ui() {
    const { ORDER, SETS, go } = this.a, g = this.g; $('stats').innerHTML = STAT.map(([n]) => `<div class="st"><dt>${n}</dt><dd><span></span><b></b></dd><i><u></u><s></s></i></div>`).join('');
    $('cPrev').onclick = () => this.stepCar(-1); $('cNext').onclick = () => this.stepCar(1); $('sPrev').onclick = () => this.stepSet(-1); $('sNext').onclick = () => this.stepSet(1);
    $('cDots').innerHTML = ORDER.map(() => '<i></i>').join(''); $('sDots').innerHTML = Object.keys(SETS).map(() => '<i></i>').join('');
    addEventListener('pointerdown', e => { if (!e.target.closest('.parts')) this.fold(false); }); $('burger').onclick = () => this.drawer(!$('drawer').classList.contains('on')); $('dClose').onclick = $('veil').onclick = () => this.drawer(false);
    const p = $('pCar'); p.addEventListener('pointerdown', e => { if (e.button > 0 || e.target.closest('button')) return; this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; p.setPointerCapture(e.pointerId); p.style.cursor = 'grabbing'; });
    p.addEventListener('pointermove', e => { const d = this.drag; if (!d || d.id !== e.pointerId) return; this.orb -= (e.clientX - d.x) * .009; this.tilt = clamp(this.tilt + (e.clientY - d.y) * .005, .02, 1.15); d.x = e.clientX; d.y = e.clientY; this.hold = 2.5; }); for (const n of ['pointerup', 'pointercancel']) p.addEventListener(n, () => { this.drag = null; p.style.cursor = ''; });
    p.addEventListener('wheel', e => { this.zoom = clamp(this.zoom * Math.exp(e.deltaY * .001), .62, 1.5); this.hold = 2.5; }, { passive: true });
    const s = $('pSet'); s.addEventListener('pointerdown', e => { this.sw = e.target.closest('button') ? null : e.clientX; }); s.addEventListener('pointerup', e => { if (this.sw == null) return; const d = e.clientX - this.sw; this.sw = null; if (Math.abs(d) > 50) this.stepSet(d < 0 ? 1 : -1); });
    addEventListener('keydown', e => { if (g.state !== 'menu' || !$('aviso').hidden || e.ctrlKey || e.metaKey || e.altKey) return; if ($('drawer').classList.contains('on')) { if (e.code === 'Escape') this.drawer(false); return; } if (e.code === 'Escape') { this.fold(false); return; } const k = { ArrowLeft: () => this.stepCar(-1), ArrowRight: () => this.stepCar(1), ArrowUp: () => this.stepSet(-1), ArrowDown: () => this.stepSet(1) }[e.code]; if (k) { e.preventDefault(); if (!e.repeat) k(); } else if (e.code === 'Enter' && !e.target.closest('button')) $('go').click(); });
    this.setUI(); this.carUI();
  }
  drawer(on) { $('drawer').classList.toggle('on', on); $('veil').classList.toggle('on', on); $('drawer').inert = !on; $('burger').setAttribute('aria-expanded', on); if (on) $('dClose').focus(); else if ($('drawer').contains(document.activeElement)) $('burger').focus(); }
  // una fila de botones por ajuste
  seg(id, name, opts, val, set) {
    let f = $(id); if (!f) { f = document.createElement('fieldset'); f.id = id; $('ajustes').append(f); } f.innerHTML = `<legend>${name}</legend><div class="seg">${opts.map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === val}">${n}</button>`).join('')}</div>`;
    f.onclick = e => { const b = e.target.closest('button'); if (!b || b.getAttribute('aria-pressed') === 'true') return; for (const x of f.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); set(b.dataset.k); };
  }
  // recorrido: se ve el elegido y la flecha despliega el completo y las partes del tramo
  parts(st, val, set) {
    const b = $('sStage'), l = $('sParts'); this.fold(false); b.firstElementChild.textContent = st[val][0]; b.onclick = () => this.fold(l.hidden);
    l.innerHTML = Object.entries(st).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${k === val}">${v[0]}</button>`).join('');
    l.onclick = e => { const x = e.target.closest('button'); if (!x) return; for (const y of l.children) y.setAttribute('aria-pressed', y === x); b.firstElementChild.textContent = x.textContent; set(x.dataset.k); this.fold(false); b.focus(); };
  }
  fold(on) { $('sParts').hidden = !on; $('sStage').setAttribute('aria-expanded', on); }
  stepCar(d) { const O = this.a.ORDER, id = O[(O.indexOf(this.want || this.g.opt.car) + d + O.length) % O.length]; if (this.g.state !== 'menu') return; this.want = id; this.dir = d; this.carUI(id); this.a.pickCar(id); }
  stepSet(d) { if (this.g.state !== 'menu' || this.g.sala?.guest) return; const K = Object.keys(this.a.SETS), id = K[(K.indexOf(this.g.opt.set) + d + K.length) % K.length]; this.a.loadSet(id); }
  carUI(id = this.g.opt.car) {
    const { CARS, INFO, ORDER } = this.a, d = DAT[id], o = this.last && this.last !== id ? DAT[this.last] : null; $('cName').innerHTML = `<span>${CARS[id].name}</span>`; this.fit(); $('cSub').textContent = INFO[id][0].replace(/ · [\d.]+ CV$/, ''); [...$('cDots').children].forEach((x, i) => x.classList.toggle('on', ORDER[i] === id)); $('pCar').style.setProperty('--tone', TONE[id]);
    [...$('stats').children].forEach((e, i) => { const [, txt, len] = STAT[i], v = len(d), p = o ? len(o) : null; e.querySelector('b').textContent = txt(d); e.querySelector('u').style.width = v * 100 + '%'; const g_ = e.querySelector('s'); g_.style.left = (p ?? v) * 100 + '%'; g_.style.opacity = p === null || Math.abs(p - v) < .004 ? 0 : 1; const a = e.querySelector('span'); a.className = p === null || Math.abs(p - v) < .004 ? '' : v > p ? 'up' : 'dn'; a.title = a.className === 'up' ? 'Mejor que el anterior' : a.className ? 'Peor que el anterior' : ''; });
    this.last = id; this.want = id; this.affin(id);
  }
  fit() { const h = $('cName'), s = h.firstElementChild; if (!s) return; s.style.fontSize = ''; const k = h.clientWidth / s.offsetWidth; if (k < 1) s.style.fontSize = Math.max(.5, k * .985) + 'em'; }
  setUI(id = this.g.opt.set) { const S = this.a.SETS[id], K = Object.keys(this.a.SETS); $('sName').textContent = S.t; $('sSub').textContent = S.sub; $('mP').textContent = S.p; [...$('sDots').children].forEach((x, i) => x.classList.toggle('on', K[i] === id)); this.affin(this.want || this.g.opt.car, id); }
  // la afinidad sube desde cero cada vez que cambia el coche o el circuito
  affin(car, set = this.g.opt.set) {
    const to = AFIN[set]?.[car] ?? 0, k = car + set; if (this.ak === k) return; this.ak = k; $('aSet').innerHTML = `Afinidad<span> con ${this.a.SETS[set].t}</span>`; const w = $('aWord'); w.classList.remove('on'); w.textContent = LV.find(l => to >= l[0])[1]; cancelAnimationFrame(this.ar); const n = $('aNum'), b = $('aBar'), t0 = performance.now(), D = calm ? 1 : 500 + to * 9;
    const f = now => { const u = clamp((now - t0) / D, 0, 1), v = to * ease(u); n.textContent = Math.round(v); b.style.width = v + '%'; n.parentNode.style.transform = calm ? '' : `scale(${(1 + Math.sin(u * Math.PI) * .07).toFixed(3)})`; if (u < 1) this.ar = requestAnimationFrame(f); else w.classList.add('on'); }; f(t0);
  }
  shown(anim = true) { this.car(); if (!this.lit) { this.lit = 1; this.tone.copy(this.toneTo); } if (anim) { this.from = (this.dir || 1) * 1; this.enterT = 0; } }
}
