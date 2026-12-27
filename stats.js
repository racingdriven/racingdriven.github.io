// Estadísticas anónimas: solo se envía algo si la persona lo acepta. Sin cuentas, nombres ni datos del equipo.
const API = 'https://toladcrdnrtcgtghbbtk.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_G1PyMk0-2w6zOP9W6te6BA_OZKkGb4I'; // clave pública: solo permite enviar
const get = k => { try { return localStorage.getItem('ouni.' + k); } catch { return null; } };
const set = (k, v) => { try { v === null ? localStorage.removeItem('ouni.' + k) : localStorage.setItem('ouni.' + k, v); } catch { } };
const on = location.hostname === 'racingdriven.github.io' || !!window.__stats; // en local no se cuenta
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); };
let me = null, run = null, seen = false, start = Promise.resolve();
const send = (f, b) => fetch(API + f, { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).catch(() => { }); // si falla, el juego sigue igual

function enable() {
  if (!me) { me = get('jugador'); if (!me) set('jugador', me = uuid()); }
  if (!seen) { seen = true; send('registrar_visita', { p_jugador: me }); }
}
function choose(yes) {
  set('stats', yes ? 'si' : 'no'); document.getElementById('aviso').hidden = true;
  if (yes) enable(); else { me = run = null; set('jugador', null); }
}
export function runStart(circuito, tramo, coche) {
  run = null; if (!me) return; run = uuid();
  start = send('empezar_partida', { p_id: run, p_jugador: me, p_circuito: circuito, p_tramo: tramo, p_coche: coche });
}
export function runStop() { run = null; }
export function runEnd(meta, tiempo) {
  if (!me || !run) return; const b = { p_id: run, p_jugador: me, p_meta: meta, p_tiempo: tiempo }; run = null;
  start.then(() => send('acabar_partida', b));
}
if (on) {
  const a = document.getElementById('aviso'), c = get('stats');
  document.getElementById('avSi').onclick = () => choose(true); document.getElementById('avNo').onclick = () => choose(false);
  const b = document.getElementById('priv'); b.hidden = false; b.onclick = () => { a.hidden = false; document.getElementById('avNo').focus(); };
  if (c === 'si') enable(); else if (c !== 'no') a.hidden = false;
}

// Botón del dueño: aparece solo en los aparatos donde se ha abierto una vez el enlace con #stats=clave
try {
  const m = location.hash.match(/^#stats=([\w-]+)$/); if (m) { localStorage.setItem('rd.clave', m[1]); history.replaceState(null, '', location.pathname + location.search); }
  if (localStorage.getItem('rd.clave')) { const b = document.getElementById('misStats'); b.hidden = false; b.onclick = () => import('./panel.js').then(p => p.openPanel()); }
} catch { }
