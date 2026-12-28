// Panel de estadísticas del dueño. Se carga solo al pulsar su botón; los datos los protege la clave, no este archivo.
const API = 'https://toladcrdnrtcgtghbbtk.supabase.co/rest/v1/rpc/ver_estadisticas', KEY = 'sb_publishable_G1PyMk0-2w6zOP9W6te6BA_OZKkGb4I';
// Los nombres salen del propio juego: un coche o circuito nuevo aparece aquí sin tocar nada.
const coche = k => window.__g?.CARS?.[k]?.name || k, circuito = k => window.__g?.SETS?.[k]?.t || k;
const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), $ = i => root.getElementById(i), n = v => v.toLocaleString('es-ES', { useGrouping: 'always' }), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
let clave = '', dias = '', turno = 0;

root.innerHTML = `<style>
:host{color-scheme:dark;--page:#0b0b0b;--surf:#191919;--ink:#efefef;--ink2:#9c9c9c;--grid:#303030;--base:#474747;--s:#338ced}
*{box-sizing:border-box}[hidden]{display:none!important}dialog{border:0;padding:0;margin:auto;width:min(1112px,100%);max-width:100%;height:100%;max-height:100%;overflow-y:auto;touch-action:pan-y;background:var(--page);color:var(--ink);font:16px/1.45 Saira,system-ui,sans-serif}dialog::backdrop{background:rgba(8,14,24,.7)}main{padding:max(20px,env(safe-area-inset-top)) 16px 48px}
h1{font-size:26px;line-height:1.2;margin:0}h2{font-size:17px;margin:0 0 12px}.top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:20px}
.per{display:flex;flex-wrap:wrap;gap:6px}button{font:inherit;min-height:40px;padding:6px 14px;border-radius:8px;border:1px solid var(--base);background:var(--surf);color:var(--ink);cursor:pointer}button[aria-pressed=true]{background:var(--ink);color:var(--page);border-color:var(--ink)}:focus-visible{outline:2px solid var(--s);outline-offset:2px}
.grid{display:grid;gap:16px;grid-template-columns:repeat(2,minmax(0,1fr))}.card{background:var(--surf);border:1px solid var(--grid);border-radius:12px;padding:18px;min-width:0}.full{grid-column:1/-1}
.kpis{display:grid;gap:16px;grid-template-columns:repeat(5,minmax(0,1fr));margin-bottom:16px}.kpis span{color:var(--ink2);font-size:14px}.kpis b{display:block;font-size:34px;line-height:1.2;font-weight:650}
svg{display:block;width:100%;height:200px;overflow:visible}svg text{fill:var(--ink2);font-size:12px}.hit{fill:transparent}.hit:hover+.bar{opacity:.7}.bar{fill:var(--s);pointer-events:none}
.h{display:grid;grid-template-columns:minmax(90px,38%) 1fr;gap:10px;align-items:center;font-size:14px;margin:9px 0}.h div{display:flex;align-items:center;gap:8px}.h i{height:16px;background:var(--s);border-radius:0 4px 4px 0;min-width:2px}
.tw{overflow-x:auto;touch-action:pan-x pan-y}table{width:100%;border-collapse:collapse;font-size:15px;font-variant-numeric:tabular-nums}th{font-weight:500;color:var(--ink2);font-size:14px}th,td{padding:9px 10px;text-align:right;border-bottom:1px solid var(--grid);white-space:nowrap}th.iz,td.iz{text-align:left;-webkit-user-select:text;user-select:text}th:first-child,td:first-child{text-align:left;padding-left:0}
#tip{position:fixed;pointer-events:none;background:var(--ink);color:var(--page);padding:6px 10px;border-radius:6px;font-size:14px;z-index:5}.note{color:var(--ink2);font-size:14px;max-width:72ch}form{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}input{font:inherit;min-height:40px;padding:6px 12px;border-radius:8px;border:1px solid var(--base);background:var(--surf);color:var(--ink);flex:1 1 240px;min-width:0}
@media(max-width:760px){.grid{grid-template-columns:minmax(0,1fr)}.kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.kpis b{font-size:28px}}
</style><dialog id="d" aria-label="Tus estadísticas"><main>
<div class="top"><h1>Tus estadísticas</h1><div class="per" id="per" role="group" aria-label="Periodo" hidden><button data-d="7">7 días</button><button data-d="30">30 días</button><button data-d="90">90 días</button><button data-d="">Todo</button></div><button id="x">Cerrar</button></div>
<p id="msg" role="status">Cargando…</p>
<form id="f" hidden><input id="k" type="password" autocomplete="current-password" aria-label="Clave" placeholder="Clave"><button>Entrar</button></form>
<div id="out" hidden><div class="kpis" id="kpis"></div><div class="grid">
<section class="card"><h2>Personas por día</h2><div id="g1"></div></section><section class="card"><h2>Partidas por día</h2><div id="g2"></div></section>
<section class="card"><h2>Partidas por coche</h2><div id="g3"></div></section><section class="card"><h2>Partidas por circuito</h2><div id="g4"></div></section>
<section class="card full"><h2>Jugadores</h2><div class="tw"><table><thead><tr><th>Jugador</th><th class="iz">Correo</th><th>Partidas</th><th>Llegadas a meta</th><th>Visitas</th><th>Última vez</th></tr></thead><tbody id="tb"></tbody></table></div><p class="note" id="lim" hidden>Se muestran los 500 con más partidas.</p></section></div>
<p class="note">Quien tiene cuenta sale con su nombre y su correo, y cuenta como una sola persona aunque juegue en varios aparatos. Quien todavía no se ha registrado sale como «Sin cuenta», uno por navegador, y solo si aceptó que se contaran sus partidas. Cada vez que alguien pulsa Correr, Reiniciar o Repetir cuenta como una partida. El piloto automático no cuenta.</p></div>
</main><div id="tip" hidden></div></dialog>`;
function cols(el, rows, k, uno, varios) {
  const W = Math.max(260, el.clientWidth), H = 200, L = 40, B = 24, T = 8, top = Math.max(...rows.map(r => r[k]), 1), p = 10 ** Math.floor(Math.log10(top)), step = Math.max(1, [.5, 1, 2, 5].map(x => x * p).find(x => top / x <= 4) || p * 5), max = Math.ceil(top / step) * step;
  const w = (W - L) / rows.length, bw = Math.max(1, Math.min(24, w > 4 ? w - 2 : w * .8)), y = v => T + (H - T - B) * (1 - v / max); let s = '';
  for (let v = 0; v <= max; v += step) s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--${v ? 'grid' : 'base'})"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${n(v)}</text>`;
  const every = Math.ceil(rows.length / Math.max(2, Math.floor((W - L) / 70)));
  rows.forEach((r, i) => { const x = L + i * w, c = x + w / 2, t = y(r[k]), h = y(0) - t, q = Math.min(4, bw / 2, h);
    s += `<rect class="hit" x="${x}" y="${T}" width="${w}" height="${H - T - B}" data-t="${day(r.d)}: ${n(r[k])} ${r[k] === 1 ? uno : varios}"/>`;
    if (h) s += `<path class="bar" d="M${c - bw / 2},${y(0)}v${q - h}q0,${-q} ${q},${-q}h${bw - 2 * q}q${q},0 ${q},${q}v${h - q}z"/>`;
    if ((rows.length - 1 - i) % every === 0 && (c > L + 14 || rows.length === 1)) s += `<text x="${Math.min(c, W - 18)}" y="${H - 6}" text-anchor="middle">${day(r.d)}</text>`; });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Máximo en un día: ${n(Math.max(...rows.map(r => r[k])))} ${varios}">${s}</svg>`;
}
const bars = (el, rows, name) => { const m = Math.max(...rows.map(r => r.n), 1); el.innerHTML = rows.length ? rows.map(r => `<div class="h"><span>${esc(name(r.k))}</span><div><i style="width:${r.n / m * 80}%"></i>${n(r.n)}</div></div>`).join('') : '<p class="note">Aún no hay partidas en este periodo.</p>'; };
let last;
function draw() { // se mide el ancho, así que hace falta que el panel esté abierto
  if (!last) return; cols($('g1'), last.dias, 'gente', 'persona', 'personas'); cols($('g2'), last.dias, 'partidas', 'partida', 'partidas'); }
function login(t) { $('out').hidden = $('per').hidden = true; $('f').hidden = false; $('msg').hidden = false; $('msg').textContent = t; }
async function load() {
  const yo = ++turno; if (!clave) return login('Escribe tu clave para ver las estadísticas.');
  for (const b of $('per').children) b.setAttribute('aria-pressed', b.dataset.d === dias);
  let r, d; try { r = await fetch(API, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_clave: clave, p_dias: dias ? +dias : null }) }); d = await r.json(); } catch { r = null; }
  if (yo !== turno) return;
  if (r && d?.code === '42501') { try { localStorage.removeItem('rd.clave'); } catch { } return login('Esa clave no es correcta.'); }
  if (!r?.ok) { $('out').hidden = true; $('per').hidden = false; $('msg').hidden = false; $('msg').textContent = 'No se han podido cargar los datos. Recarga la página; si sigue igual, puede que Supabase haya pausado el proyecto por falta de uso y haya que reactivarlo en su web.'; return; }
  last = d; $('msg').hidden = $('f').hidden = true; $('out').hidden = $('per').hidden = false;
  $('kpis').innerHTML = [['Personas', d.gente], ['Con cuenta', d.con_cuenta], ['Han jugado', d.han_jugado], ['Partidas', d.partidas], ['Llegadas a meta', d.metas]].map(([a, b]) => `<div class="card"><span>${a}</span><b>${n(b)}</b></div>`).join('');
  draw(); bars($('g3'), d.coches, coche); bars($('g4'), d.circuitos, circuito);
  $('tb').innerHTML = d.jugadores.map(j => `<tr><td>${j.nombre ? `<b>${esc(j.nombre)}</b>` : `Sin cuenta ${esc(j.codigo)}`}</td><td class="iz">${esc(j.correo || '—')}</td><td>${n(j.partidas)}</td><td>${n(j.metas)}</td><td>${n(j.visitas)}</td><td>${new Date(j.ultima).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td></tr>`).join('') || '<tr><td colspan="6">Aún no hay nadie en este periodo.</td></tr>'; $('lim').hidden = d.jugadores.length < 500;
}
$('per').onclick = e => { const b = e.target.closest('button'); if (b) { dias = b.dataset.d; load(); } };
$('f').onsubmit = e => { e.preventDefault(); clave = $('k').value.trim(); try { localStorage.setItem('rd.clave', clave); } catch { } load(); };
addEventListener('resize', () => { if ($('d').open) draw(); });
root.addEventListener('pointermove', e => { const t = e.target.dataset?.t, p = $('tip'); p.hidden = !t; if (t) { p.textContent = t; p.style.left = Math.min(e.clientX + 12, innerWidth - p.offsetWidth - 8) + 'px'; p.style.top = e.clientY - 40 + 'px'; } });
$('x').onclick = () => $('d').close();
for (const t of ['wheel', 'keydown', 'pointerdown']) host.addEventListener(t, e => e.stopPropagation()); // que el juego no reaccione por debajo
export function openPanel() {
  try { clave = localStorage.getItem('rd.clave') || ''; } catch { }
  if (!host.isConnected) document.body.append(host); if (!$('d').open) $('d').showModal(); load();
}
