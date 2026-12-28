// Cuenta visitas y partidas: con la cuenta del jugador si ha entrado; si no, con un código al azar y solo si lo acepta
import { on, get, set, rpc, logged, listen, open } from './cuenta.js';
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); };
let me = null, run = null, seen = false, last = Promise.resolve(); // me: código sin cuenta
const send = (f, b) => last = last.then(() => rpc(f, b)); // en orden, para que una partida no acabe antes de empezar
const visit = () => { if (!seen) { seen = true; send('registrar_visita', { p_jugador: me }); } };

function enable() { if (!me) { me = get('jugador'); if (!me) set('jugador', me = uuid()); } visit(); }
function choose(yes) {
  set('stats', yes ? 'si' : 'no'); document.getElementById('aviso').hidden = true;
  if (yes) enable(); else { me = run = null; set('jugador', null); }
}
function entered() { // lo jugado aquí antes de entrar pasa a la cuenta
  document.getElementById('aviso').hidden = true; const c = me || get('jugador'); if (c) send('vincular', { p_jugador: c }); me = null; set('jugador', null); visit();
}
export function runStart(circuito, tramo, coche) {
  run = null; if (!on || !me && !logged()) return; run = uuid();
  send('empezar_partida', { p_id: run, p_jugador: me, p_circuito: circuito, p_tramo: tramo, p_coche: coche });
}
export function runStop() { run = null; }
export function runEnd(meta, tiempo) { if (run) send('acabar_partida', { p_id: run, p_jugador: me, p_meta: meta, p_tiempo: tiempo }); run = null; }
if (on) {
  const a = document.getElementById('aviso'), c = get('stats');
  document.getElementById('avSi').onclick = () => choose(true); document.getElementById('avNo').onclick = () => choose(false); document.getElementById('avYa').onclick = () => open(null, false);
  document.getElementById('priv').onclick = () => { a.hidden = false; document.getElementById('avSi').focus(); };
  listen(entered, () => { run = null; if (get('stats') === 'si') me = get('jugador') || (set('jugador', uuid()), get('jugador')); });
  if (logged()) visit(); else if (c === 'si') enable(); else if (c !== 'no') a.hidden = false;
}

// Botón del dueño: aparece solo en los aparatos donde se ha abierto una vez el enlace con #stats=clave
try {
  const m = location.hash.match(/^#stats=([\w-]+)$/); if (m) { localStorage.setItem('rd.clave', m[1]); history.replaceState(null, '', location.pathname + location.search); }
  if (localStorage.getItem('rd.clave')) { const b = document.getElementById('misStats'); b.hidden = false; b.onclick = () => import('./panel.js').then(p => p.openPanel()); }
} catch { }
