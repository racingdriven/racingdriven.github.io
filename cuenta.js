// Cuentas de jugador con Supabase Auth: nombre, correo y contraseña. La primera partida es libre; después hay que entrar.
const URL_ = 'https://toladcrdnrtcgtghbbtk.supabase.co/', KEY = 'sb_publishable_G1PyMk0-2w6zOP9W6te6BA_OZKkGb4I'; // clave pública
export const on = location.hostname === 'racingdriven.github.io' || !!window.__stats; // en local no hay cuentas ni se cuenta nada
export const get = k => { try { return localStorage.getItem('ouni.' + k); } catch { return null; } };
export const set = (k, v) => { try { v === null ? localStorage.removeItem('ouni.' + k) : localStorage.setItem('ouni.' + k, v); } catch { } };
const $ = i => document.getElementById(i);
let ses = null, renewing = null, next = null, nuevo = true, onIn = () => 0, onOut = () => 0; try { ses = JSON.parse(get('sesion')); } catch { }

const post = (path, body, t) => fetch(URL_ + path, { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(t && { Authorization: 'Bearer ' + t }) }, body: JSON.stringify(body) });
function keep(d) { ses = { t: d.access_token, r: d.refresh_token, x: Date.now() + d.expires_in * 1000, n: d.user?.user_metadata?.nombre || 'Jugador', c: d.user?.email || '' }; set('sesion', JSON.stringify(ses)); }
function drop() { ses = null; set('sesion', null); paint(); onOut(); }
async function token() {
  if (!ses || ses.x - Date.now() > 60000) return ses?.t;
  renewing ||= (async () => {
    try { const saved = JSON.parse(get('sesion')); if (saved && saved.x - Date.now() > 60000) { ses = saved; return; } } catch { } // ya la renovó otra pestaña
    const r = await post('auth/v1/token?grant_type=refresh_token', { refresh_token: ses.r }); if (r.ok) keep(await r.json()); else if (r.status >= 400 && r.status < 500 && r.status !== 429) drop();
  })().catch(() => { }).finally(() => { renewing = null; });
  await renewing; return ses?.t;
}
// llama a una función de la base de datos con la sesión, si la hay; si falla, el juego sigue igual
export async function rpc(f, body) { try { const t = await token(); return await post('rest/v1/rpc/' + f, body, t); } catch { return null; } }
export const logged = () => !!ses;
export const nombre = () => ses?.n || '';
export function listen(a, b) { onIn = a; onOut = b; }

// ¿Puede correr? La primera partida sí; si ya la ha jugado y no ha entrado, se abre la ventana y al terminar arranca la carrera
export function mayRun(go) {
  if (!on || ses) return true; if (!get('probada')) { set('probada', '1'); return true; }
  open(go); return false;
}
function mode(n) {
  nuevo = n; $('cuT').textContent = n ? 'Crea tu cuenta' : 'Entra en tu cuenta'; $('cuP').textContent = n ? (next ? 'La primera partida era de prueba. Regístrate gratis para seguir jugando.' : 'Es gratis. Con ella juegas sin límite desde cualquier aparato.') : 'Con el correo y la contraseña que pusiste.';
  for (const e of document.querySelectorAll('#cuenta .alta')) e.hidden = !n; $('cuN').required = $('cuE').required = n; $('cuC').autocomplete = n ? 'new-password' : 'current-password'; $('cuOk').textContent = n ? 'Crear cuenta' : 'Entrar'; $('cuOtro').textContent = n ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'; $('cuMsg').textContent = '';
}
export function open(go = null, alta = true) {
  const d = $('cuenta'); if (d.open) return; next = go; $('cuF').hidden = !!ses; $('cuYo').hidden = !ses; $('cuB').textContent = 'Borrar mi cuenta';
  if (ses) { $('cuT').textContent = ses.n; $('cuP').textContent = ses.c; } else mode(alta && !get('tuvo'));
  d.showModal(); if (!ses) $(nuevo ? 'cuN' : 'cuM').focus();
}
const TXT = { user_already_exists: 'Ese correo ya tiene cuenta. Pulsa «Ya tengo cuenta».', email_exists: 'Ese correo ya tiene cuenta. Pulsa «Ya tengo cuenta».', invalid_credentials: 'El correo o la contraseña no son correctos.', weak_password: 'Esa contraseña es demasiado fácil. Prueba con otra más larga.', email_address_invalid: 'Ese correo no parece válido.', validation_failed: 'Revisa el correo.', email_not_confirmed: 'Falta confirmar el correo.' };
function done() { set('tuvo', '1'); paint(); onIn(); const go = next; next = null; $('cuenta').close(); $('cuC').value = ''; go?.(); }
async function submit() {
  const n = $('cuN').value.trim().replace(/\s+/g, ' '), email = $('cuM').value.trim(), password = $('cuC').value, m = $('cuMsg'), b = $('cuOk'); if (b.disabled) return;
  if (nuevo && !/^[\p{L}\p{N} ._-]{2,20}$/u.test(n)) { m.textContent = 'El nombre tiene que tener entre 2 y 20 letras o números.'; $('cuN').focus(); return; }
  if (nuevo && password.length < 8) { m.textContent = 'La contraseña tiene que tener al menos 8 caracteres.'; $('cuC').focus(); return; }
  b.disabled = true; m.textContent = 'Un momento…';
  try {
    if (nuevo) { const l = await post('rest/v1/rpc/nombre_libre', { p_nombre: n }); if (l.ok && await l.json() === false) { m.textContent = 'Ese nombre ya está cogido. Prueba con otro.'; $('cuN').focus(); return; } }
    const r = nuevo ? await post('auth/v1/signup', { email, password, data: { nombre: n } }) : await post('auth/v1/token?grant_type=password', { email, password }), d = await r.json().catch(() => ({}));
    if (r.ok && d.access_token) { keep(d); done(); return; }
    m.textContent = r.ok ? 'Te hemos enviado un correo. Ábrelo para confirmar la cuenta y después entra.' : TXT[d.error_code] || (r.status === 429 ? 'Hay demasiados intentos seguidos. Espera un momento y prueba otra vez.' : 'No se ha podido. Prueba otra vez dentro de un momento.');
    if (r.status >= 500) spare();
  } catch { m.textContent = 'No hay conexión con el servidor de cuentas.'; spare(); } finally { b.disabled = false; }
}
function spare() { if (next) $('cuSin').hidden = false; } // si el servidor falla, no se deja a nadie sin jugar
function paint() { const b = $('cuBtn'); b.hidden = false; b.textContent = ses ? ses.n : 'Entrar'; b.setAttribute('aria-label', ses ? 'Tu cuenta: ' + ses.n : 'Entrar o crear una cuenta'); $('priv').hidden = !!ses; }

if (on) {
  const d = $('cuenta'); paint();
  $('cuBtn').onclick = () => open(); $('cuX').onclick = () => d.close(); $('cuOtro').onclick = () => { mode(!nuevo); $(nuevo ? 'cuN' : 'cuM').focus(); };
  $('cuF').onsubmit = e => { e.preventDefault(); submit(); }; $('cuSin').onclick = () => { const go = next; d.close(); go?.(); };
  $('cuS').onclick = () => { token().then(t => t && post('auth/v1/logout?scope=local', {}, t)).catch(() => { }).finally(drop); d.close(); };
  $('cuB').onclick = async () => { const b = $('cuB'); if (b.textContent !== '¿Seguro? Se borra todo') { b.textContent = '¿Seguro? Se borra todo'; return; } const r = await rpc('borrar_cuenta', {}); if (r?.ok) { drop(); d.close(); } else b.textContent = 'No se ha podido borrar. Prueba luego'; };
  d.addEventListener('close', () => { next = null; $('cuSin').hidden = true; });
  for (const t of ['keydown', 'pointerdown', 'wheel']) d.addEventListener(t, e => e.stopPropagation()); // que el juego no reaccione por debajo
}
