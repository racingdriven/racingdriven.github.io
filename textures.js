import * as T from './lib/three.module.js';
import { noise2 } from './track.js';
export const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
export const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = o.an ?? 8; t.generateMipmaps = true; return t; };
const tileN = (x, y, f, S) => { // ruido periódico
  const u = x / S * f, v = y / S * f, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), h = (p, q) => { const n = Math.sin(((p % f + f) % f) * 127.1 + ((q % f + f) % f) * 311.7 + f * 17.3) * 43758.5453; return n - Math.floor(n); };
  return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t;
};
const fbm = (x, y, f, S, o = 4) => { let a = 0, w = .5, n = 0; for (let k = 0; k < o; k++) { a += tileN(x, y, f, S) * w; n += w; w *= .5; f *= 2; } return a / n; };
function normalFrom(H, S, k) { const [c, g] = cv(S), im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], b = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x], l = 1 / Math.hypot(a * k, b * k, 1), i = (y * S + x) * 4; im.data[i] = (-a * k * l * .5 + .5) * 255; im.data[i + 1] = (b * k * l * .5 + .5) * 255; im.data[i + 2] = (l * .5 + .5) * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return tex(c, { data: 1 }); }
const toH = (g, S) => { const d = g.getImageData(0, 0, S, S).data, H = new Float32Array(S * S); for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255; return H; };

export function gravel(S = 512) {
  const r = rnd(7), [c, g] = cv(S), [hc, h] = cv(S), im = g.createImageData(S, S), ih = h.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const x = i % S, y = i / S | 0, n = fbm(x, y, 8, S), f = r(), v = .82 + n * .26 + (f - .5) * .16; im.data[i * 4] = 178 * v; im.data[i * 4 + 1] = 160 * v; im.data[i * 4 + 2] = 137 * v; im.data[i * 4 + 3] = 255; const q = 70 + n * 60 + f * 22; ih.data[i * 4] = ih.data[i * 4 + 1] = ih.data[i * 4 + 2] = q; ih.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); h.putImageData(ih, 0, 0);
  const pal = [[196, 182, 162], [165, 152, 136], [140, 131, 121], [182, 160, 134], [208, 199, 184], [122, 112, 104], [172, 140, 118]];
  for (let k = 0; k < 6800; k++) { const x = r() * S, y = r() * S, R = .7 + Math.pow(r(), 8) * 4.6, e = .6 + r() * .4, a = r() * 6.3, p = pal[r() * 7 | 0], b = .82 + r() * .3;
    for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -8 || Y < -8 || X > S + 8 || Y > S + 8) continue;
      g.fillStyle = 'rgba(60,48,38,.38)'; g.beginPath(); g.ellipse(X + R * .35, Y + R * .4, R * 1.05, R * e * 1.05, a, 0, 7); g.fill();
      g.fillStyle = `rgb(${p.map(v => v * b | 0)})`; g.beginPath(); g.ellipse(X, Y, R, R * e, a, 0, 7); g.fill(); if (R > 1.7) { g.fillStyle = 'rgba(255,250,238,.22)'; g.beginPath(); g.ellipse(X - R * .25, Y - R * .3, R * .5, R * e * .45, a, 0, 7); g.fill(); }
      const l = 120 + R * 22; h.fillStyle = `rgb(${l},${l},${l})`; h.beginPath(); h.ellipse(X, Y, R, R * e, a, 0, 7); h.fill(); } }
  return { map: tex(c), nor: normalFrom(toH(h, S), S, 1.6) };
}
export function grass(S = 512, kind = 0) { // 0 hierba de arcén, 1 suelo de bosque
  const r = rnd(11 + kind), [c, g] = cv(S), im = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const x = i % S, y = i / S | 0, n = fbm(x, y, 6, S, 5), m = fbm(x + 90, y + 40, 14, S, 3), f = r(); let a = kind ? [64, 60, 36] : [92, 102, 46], b = kind ? [66, 84, 34] : [126, 132, 66]; const t = Math.min(1, Math.max(0, (n - .3) * 2.1)), v = .72 + m * .45 + (f - .5) * .2; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = (a[k] + (b[k] - a[k]) * t) * v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  const N = kind ? 5200 : 13000; for (let k = 0; k < N; k++) { const x = r() * S, y = r() * S, a = r() * 6.3, l = kind ? 3 + r() * 7 : 5 + r() * 12, q = r();
    let col; if (kind) col = q < .45 ? [84, 104 + r() * 26, 40] : q < .7 ? [104, 84, 52] : q < .9 ? [50, 60, 28] : [146, 128, 84]; else col = q < .55 ? [104 + r() * 34, 126 + r() * 26, 52] : q < .8 ? [160, 150, 88] : [62, 78, 32];
    g.strokeStyle = `rgba(${col.map(v => v | 0)},.75)`; g.lineWidth = kind ? 1.6 : 1.1; for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -20 || Y < -20 || X > S + 20 || Y > S + 20) continue; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } }
  return { map: tex(c), nor: normalFrom(toH(g, S), S, 2.2) };
}
export function noiseTex(S = 256) { const [c, g] = cv(S), im = g.createImageData(S, S); for (let i = 0; i < S * S; i++) { const x = i % S, y = i / S | 0; im.data[i * 4] = fbm(x, y, 4, S, 5) * 255; im.data[i * 4 + 1] = fbm(x + 77, y + 31, 9, S, 4) * 255; im.data[i * 4 + 2] = fbm(x + 13, y + 131, 22, S, 3) * 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return tex(c, { data: 1 }); }
export function waterN(S = 256) { const H = new Float32Array(S * S); for (let i = 0; i < H.length; i++) H[i] = fbm(i % S, i / S | 0, 10, S, 4); return normalFrom(H, S, 5); }

// --- ramas con alfa
function fixAlpha(g, S, R, G, B) { const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 0; } g.putImageData(im, 0, 0); }
export function branch(kind, S = 256) {
  const r = rnd(3 + kind * 9), [c, g] = cv(S); g.lineCap = 'round';
  if (kind === 0) { // pícea: rama colgante plana, base izquierda -> punta derecha
    for (let layer = 0; layer < 3; layer++) { const tw = (x, y, a, l, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.strokeStyle = '#4a3a26'; g.lineWidth = 1 + d * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); const n = l / 1.5 | 0; for (let i = 0; i < n; i++) { const t = i / n, px = x + (x2 - x) * t, py = y + (y2 - y) * t, s = r() < .5 ? 1 : -1, na = a + s * (.65 + r() * .5), nl = 5 + r() * 5; const q = r(), k = .7 + layer * .22; g.strokeStyle = `rgba(${[46 + q * 34, 72 + q * 40, 34 + q * 16].map(v => v * k | 0)},.95)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); g.stroke(); } };
      tw(2, S / 2, 0, S * .93, 2); for (let i = 0; i < 26; i++) { const t = .04 + i / 27 * .9, s = i % 2 ? 1 : -1, L = S * .47 * Math.pow(1 - t, .6) * (.65 + r() * .4) + 6; tw(2 + S * .93 * t, S / 2, s * (.75 + r() * .3), L, .6); if (L > 40) tw(2 + S * .93 * t + L * .4, S / 2 + s * L * .3, s * (.25 + r() * .3), L * .5, .3); } }
    fixAlpha(g, S, 44, 66, 32);
  } else if (kind === 1) { // pino: borlas de agujas largas
    for (let k = 0; k < 64; k++) { const a = r() * 6.28, R = Math.sqrt(r()) * S * (.24 + .15 * Math.abs(Math.sin(a * 2.3))), x = S / 2 + Math.cos(a) * R, y = S / 2 + Math.sin(a) * R; g.strokeStyle = '#6b4a30'; g.lineWidth = 2; if (k < 16) { g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(x, y); g.stroke(); } const q = .72 + .4 * (1 - y / S) + r() * .15; for (let i = 0; i < 46; i++) { const b = a + (r() - .5) * 4.4, l = 13 + r() * 13, z = r(); g.strokeStyle = `rgba(${[72 + z * 30, 98 + z * 34, 54 + z * 14].map(v => v * q | 0)},.95)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } }
    fixAlpha(g, S, 76, 100, 52);
  } else if (kind === 2) { // abedul: hojas pequeñas en ramillas
    for (let k = 0; k < 26; k++) { const a = r() * 6.28, L = S * (.2 + r() * .28); let x = S / 2, y = S / 2; g.strokeStyle = '#5c4a3a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    for (let k = 0; k < 720; k++) { const a = r() * 6.28, R = Math.pow(r(), .6) * S * .46, x = S / 2 + Math.cos(a) * R, y = S / 2 + Math.sin(a) * R, z = r(), q = .7 + .4 * (1 - y / S); g.fillStyle = `rgb(${[96 + z * 50, 134 + z * 46, 50 + z * 26].map(v => v * q | 0)})`; g.beginPath(); g.ellipse(x, y, 5 + r() * 2.5, 3.2 + r() * 1.5, r() * 6.3, 0, 7); g.fill(); }
    fixAlpha(g, S, 104, 138, 56);
  } else if (kind === 3) { // matas de hierba
    for (let k = 0; k < 230; k++) { const x = S * (.06 + r() * .88), h = S * (.35 + r() * .6) * (1 - Math.abs(x / S - .5) * .9), b = (r() - .5) * S * .34, z = r(), dry = r() < .3; const gr = g.createLinearGradient(0, S, 0, S - h); const col = dry ? [176, 162, 100] : [104 + z * 34, 130 + z * 34, 50 + z * 16]; gr.addColorStop(0, `rgb(${col.map(v => v * .55 | 0)})`); gr.addColorStop(1, `rgb(${col.map(v => v | 0)})`); g.strokeStyle = gr; g.lineWidth = 1.5 + r() * 1.8; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * .6, x + b, S - h); g.stroke(); }
    fixAlpha(g, S, 112, 128, 58);
  } else if (kind === 4) { // helecho/arándano: masa baja
    for (let k = 0; k < 900; k++) { const x = S * (.05 + r() * .9), m = 1 - Math.pow(Math.abs(x / S - .5) * 2, 2.4), y = S - r() * S * .72 * m, z = r(), q = .5 + .6 * (1 - y / S); g.fillStyle = `rgb(${[74 + z * 40, 104 + z * 40, 42 + z * 18].map(v => v * q | 0)})`; g.beginPath(); g.ellipse(x, y, 5 + r() * 4, 3 + r() * 2, r() * 6.3, 0, 7); g.fill(); }
    fixAlpha(g, S, 74, 100, 44);
  } else { // altramuces y epilobio
    for (let k = 0; k < 60; k++) { const x = S * (.1 + r() * .8), h = S * (.35 + r() * .4), b = (r() - .5) * 20; g.strokeStyle = '#5f7a34'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, S); g.lineTo(x + b, S - h); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = `rgb(${78 + r() * 40 | 0},${112 + r() * 40 | 0},46)`; g.beginPath(); g.ellipse(x + (r() - .5) * 26, S - r() * h * .7, 9, 3, r() * 3, 0, 7); g.fill(); } }
    for (let k = 0; k < 13; k++) { const x = S * (.12 + r() * .76), h = S * (.5 + r() * .4), pk = r() < .4; for (let i = 0; i < 46; i++) { const t = i / 46, y = S - h + t * S * .3, w = 2 + t * 7; g.fillStyle = pk ? `rgb(${190 + r() * 40 | 0},${90 + r() * 40 | 0},${150 + r() * 40 | 0})` : `rgb(${100 + r() * 50 | 0},${86 + r() * 40 | 0},${170 + r() * 50 | 0})`; g.beginPath(); g.arc(x + (r() - .5) * 2 * w, y, 2.6, 0, 7); g.fill(); } }
    fixAlpha(g, S, 96, 116, 60);
  }
  const t = tex(c, { clamp: 1, an: 4 }); return t;
}
export function bark(kind) { const S = 128, r = rnd(kind + 40), [c, g] = cv(S); if (kind === 2) { g.fillStyle = '#e4e0d6'; g.fillRect(0, 0, S, S); for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(40,36,32,${.3 + r() * .6})`; g.fillRect(r() * S, r() * S, 4 + r() * 22, 1 + r() * 3.4); } } else { g.fillStyle = kind === 1 ? '#a0683f' : '#6e5947'; g.fillRect(0, 0, S, S); for (let k = 0; k < 700; k++) { const v = r(); g.fillStyle = kind === 1 ? `rgba(${v < .5 ? '96,60,38' : '196,132,84'},.35)` : `rgba(${v < .5 ? '50,40,32' : '140,120,102'},.35)`; g.fillRect(r() * S, r() * S, 2 + r() * 5, 6 + r() * 16); } } return tex(c); }
