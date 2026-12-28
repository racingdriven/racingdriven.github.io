const KEYS = ['rpm', 'thr', 'boost', 'speed', 'grav', 'skid', 'sqz', 'hum', 'inside', 'on', 'cut', 'el'];
export class Sound {
  constructor() { this.vol = .8; this.voice = true; this.ok = false; this.p = {}; }
  async start() { // el margen de 50 ms evita cortes cuando la imagen exige mucho al procesador
    if (this.ctx) return this.wake(); try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: .05 }); this.g = C.createGain(); this.g.gain.value = this.vol; const cp = C.createDynamicsCompressor(); cp.threshold.value = -12; cp.knee.value = 14; cp.ratio.value = 3.2; cp.attack.value = .004; cp.release.value = .16; this.g.connect(cp); cp.connect(C.destination);
      await C.audioWorklet.addModule(new URL('./engine-worklet.js', import.meta.url)); this.node(); C.onstatechange = () => { if (C.state !== 'running' && !document.hidden) this.wake(); }; for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => this.wake(), { passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(); }); this.wake();
    } catch (e) { console.warn('audio', e); } this.pick(); try { speechSynthesis.onvoiceschanged = () => this.pick(); } catch { }
  }
  node() { const n = this.n = new AudioWorkletNode(this.ctx, 'eng', { outputChannelCount: [2] }); n.onprocessorerror = () => { this.ok = false; n.disconnect(); if ((this.re = (this.re || 0) + 1) < 5) this.node(); }; n.connect(this.g); this.ok = true; this.A = {}; for (const k of KEYS) this.A[k] = n.parameters.get(k); const p = this.p; this.p = {}; this.set(p); }
  wake() { const C = this.ctx; if (C && C.state !== 'running' && C.state !== 'closed') return C.resume().catch(() => 0); }
  pick() { try { const v = speechSynthesis.getVoices(); this.v = v.find(q => /es[-_]ES/i.test(q.lang) && /google|natural|jorge|álvaro|alvaro|pablo/i.test(q.name)) || v.find(q => /es[-_]ES/i.test(q.lang)) || v.find(q => /^es/i.test(q.lang)); } catch { } }
  set(p) { const o = this.p; if (this.ok && p.type !== undefined && p.type !== o.type) this.n.port.postMessage({ type: p.type }); for (const k in p) { const v = p[k]; if (v !== v || o[k] === v) continue; o[k] = v; if (this.ok && this.A[k]) this.A[k].value = v; } }
  // motor del coche rival que está más cerca; null lo calla
  rival(p) { if (!this.ok) return; if (!this.rn) { if (!p) return; const n = this.rn = new AudioWorkletNode(this.ctx, 'eng', { outputChannelCount: [2] }); n.onprocessorerror = () => { n.disconnect(); this.rn = null; }; n.connect(this.g); this.ro = {}; } const o = this.ro; p ||= { on: 0 }; if (p.type !== undefined && p.type !== o.type) { this.rn.port.postMessage({ type: p.type }); o.type = p.type; } for (const k of ['rpm', 'thr', 'on', 'speed']) if (p[k] !== undefined && p[k] === p[k] && o[k] !== p[k]) { o[k] = p[k]; const a = this.rn.parameters.get(k); if (a) a.value = p[k]; } }
  hit(a, k = 0) { if (this.ok) this.n.port.postMessage({ hit: Math.min(1.3, a), k }); }
  volume(v) { this.vol = v; if (this.g) this.g.gain.setTargetAtTime(v, this.ctx.currentTime, .02); }
  beep(f, d = .12) { if (!this.ctx) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(this.g); o.start(); o.stop(t + d + .02); }
  // el copiloto termina siempre la frase: lo siguiente espera, y si ya no viene a cuento se descarta
  say(t, rate = 1.45) { if (!this.voice || this.vol === 0) return; if (this.u && performance.now() - this.ut < 6000) { this.nx = [t, rate, performance.now()]; return; } try { const s = speechSynthesis, u = this.u = new SpeechSynthesisUtterance(t); this.ut = performance.now(); u.lang = 'es-ES'; if (this.v) u.voice = this.v; u.rate = rate; u.volume = Math.min(1, this.vol * 1.2); u.onend = u.onerror = () => { if (this.u !== u) return; this.u = null; const n = this.nx; this.nx = null; if (n && performance.now() - n[2] < 2600) this.say(n[0], Math.min(1.8, n[1] + .15)); }; if (s.paused) s.resume(); s.speak(u); } catch { this.u = null; } }
  quiet() { this.nx = this.u = null; try { speechSynthesis.cancel(); } catch { } this.set({ on: 0, grav: 0, skid: 0, speed: 0, sqz: 0, hum: 0, el: 0 }); }
}
