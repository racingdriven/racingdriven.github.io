// Descarga de todos los archivos del juego, una sola vez: quedan guardados en el navegador y solo se vuelve a bajar lo que cambia
const have = new Map(), ram = new Map(); let box = null, list = null;
const web = (u, o) => window.fetch(u, o), key = (u, h) => `${u}?v=${h}`;
// todo el juego pide aquí sus archivos
export async function load(u) {
  const p = have.get(u); if (p) { await p.catch(() => 0); if (ram.has(u)) return new Response(ram.get(u)); const f = list?.get(u); if (f && box) { const r = await box.match(key(u, f[1])).catch(() => 0); if (r) return r; } }
  const f = list?.get(u); return web(f ? key(u, f[1]) : u);
}
async function grab(u, [, h], tick) {
  const k = key(u, h); if (box && await box.match(k).catch(() => 0)) return tick(list.get(u)[0]);
  for (let i = 0; ; i++) { let got = 0; try {
    const r = await web(k); if (!r.ok) throw new Error(u + ' ' + r.status); let b; const type = r.headers.get('content-type') || '';
    if (r.body) { const rd = r.body.getReader(), P = []; for (; ;) { const { done, value } = await rd.read(); if (done) break; P.push(value); got += value.length; tick(value.length); } b = new Blob(P, { type }); } else { b = await r.blob(); tick(got = b.size); }
    if (box) try { await box.put(k, new Response(b, { headers: { 'content-type': type } })); return; } catch { } ram.set(u, b); return;
  } catch (e) { tick(-got); if (i > 1) throw e; await new Promise(r => setTimeout(r, 600 * (i + 1))); } }
}
// progreso(bytes, total). Devuelve cuando está todo; si algo falla se pedirá de nuevo al usarlo
export async function preload(progress = () => 0) {
  if (window.__rallyURL) return; // versión de un solo archivo: ya viene todo dentro
  try { list = new Map((await (await web('files.json', { cache: 'no-cache' })).json()).map(([u, n, h]) => [u, [n, h]])); } catch { list = null; return; }
  try { box = await caches.open('racingdriven'); } catch { box = null; }
  let sum = 0, n = 0; for (const f of list.values()) sum += f[0]; const tick = b => progress(Math.min(sum, n += b), sum), Q = [...list], ok = new Map(); for (const [u] of Q) have.set(u, new Promise((a, b) => ok.set(u, [a, b]))), have.get(u).catch(() => 0);
  await Promise.all(Array.from({ length: 8 }, async () => { let q; while ((q = Q.shift())) { const [u, f] = q; try { await grab(u, f, tick); ok.get(u)[0](); } catch (e) { have.delete(u); ok.get(u)[1](e); } } }));
  if (box) try { const K = new Set([...list].map(([u, f]) => new URL(key(u, f[1]), location.href).href)); for (const r of await box.keys()) if (!K.has(r.url)) box.delete(r); } catch { }
}
