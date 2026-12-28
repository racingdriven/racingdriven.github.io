// Conexión entre jugadores: Supabase Realtime junta a los de una sala por su código y luego los navegadores hablan directamente (WebRTC)
const RT = () => window.__rt || 'wss://toladcrdnrtcgtghbbtk.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_G1PyMk0-2w6zOP9W6te6BA_OZKkGb4I'; // clave pública
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export class Red {
  constructor(id, on) { this.id = id; this.on = on; this.L = new Map(); this.q = []; this.ref = 1; this.up = false; }
  open(code) { this.code = code; this.top = 'realtime:sala-' + code; this.dial(); this.hb = setInterval(() => { if (this.ws?.readyState === 1) this.raw('phoenix', 'heartbeat', {}); }, 20000); }
  close() { this.code = null; clearInterval(this.hb); clearTimeout(this.re); for (const id of [...this.L.keys()]) this.drop(id); const w = this.ws; this.ws = null; this.up = false; if (w) { w.onclose = null; setTimeout(() => w.close(), 250); } }
  dial() {
    clearTimeout(this.re); let w; try { w = this.ws = new WebSocket(RT()); } catch (e) { console.warn(e); return; }
    w.onopen = () => { this.jr = String(this.ref++); w.send(JSON.stringify({ topic: this.top, event: 'phx_join', ref: this.jr, join_ref: this.jr, payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, private: false } } })); };
    w.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== this.top) return;
      if (m.event === 'phx_reply' && m.ref === this.jr) { if (m.payload?.status === 'ok') { this.up = true; this.tries = 0; for (const o of this.q.splice(0)) this.cast(o); this.on.up?.(true); } else { console.warn('sala', JSON.stringify(m.payload).slice(0, 200)); w.close(); } }
      else if (m.event === 'phx_error' || m.event === 'phx_close') w.close();
      else if (m.event === 'broadcast') { const o = m.payload?.payload; if (o && typeof o === 'object' && typeof o.f === 'string' && o.f !== this.id && (!o.to || o.to === this.id)) o.a === 'rtc' ? this.sig(o) : this.on.msg?.(o, false); }
    };
    w.onclose = () => { if (this.ws !== w) return; this.up = false; this.on.up?.(false); if (this.code) this.re = setTimeout(() => this.dial(), Math.min(8000, 600 * 2 ** (this.tries = (this.tries || 0) + 1))); };
  }
  wake() { if (this.code && (!this.ws || this.ws.readyState > 1)) this.dial(); }
  raw(topic, event, payload) { this.ws.send(JSON.stringify({ topic, event, payload, ref: String(this.ref++), join_ref: this.jr })); }
  cast(o) { o.f = this.id; if (this.up && this.ws.readyState === 1) this.raw(this.top, 'broadcast', { type: 'broadcast', event: 'm', payload: o }); else if (o.a !== 's' && o.a !== 'p' && this.q.length < 20) this.q.push(o); }
  // a uno solo: directo si se puede y, si no, por el servidor
  tell(id, o) { const l = this.L.get(id); o.f = this.id; o.to = id; if (l?.r?.readyState === 'open') l.r.send(JSON.stringify(o)); else this.cast(o); }
  direct(id) { return this.L.get(id)?.e?.readyState === 'open'; }
  // estado del coche, muchas veces por segundo
  fast(ids, A) { let rel = false; for (const id of ids) { const l = this.L.get(id); if (l?.e?.readyState === 'open') { if (l.e.bufferedAmount < 4000) l.e.send(A.buffer); } else rel = true; } const t = performance.now(); if (rel && t - (this.rl || 0) > 120) { this.rl = t; this.cast({ a: 's', d: [...A].map(v => +v.toFixed(3)) }); } }
  // ---------------- enlace directo
  link(id) { const l = this.L.get(id); if (l && (l.pc.connectionState === 'connected' || performance.now() - l.t < 12000)) return; if (this.id > id || l && l.n >= 4) return; const k = this.make(id, (l?.n || 0) + 1); if (k) k.pc.createOffer().then(o => this.sdp(id, k, o)).catch(e => console.warn('rtc', e)); }
  make(id, n = 1) {
    this.drop(id); let pc; try { pc = new RTCPeerConnection({ iceServers: ICE }); } catch { this.L.set(id, { pc: { close() { } }, n: 99, t: 0 }); return null; } const l = { pc, n, t: performance.now() }; this.L.set(id, l);
    l.e = pc.createDataChannel('e', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); l.r = pc.createDataChannel('r', { negotiated: true, id: 1 }); l.e.binaryType = 'arraybuffer';
    l.e.onmessage = e => { if (e.data instanceof ArrayBuffer && e.data.byteLength % 4 === 0 && e.data.byteLength < 400) this.on.state?.(id, new Float32Array(e.data)); };
    l.r.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 4000) return; try { const o = JSON.parse(e.data); if (o && typeof o === 'object') { o.f = id; this.on.msg?.(o, true); } } catch { } };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') l.t = -1e6; if (pc.connectionState === 'connected') l.n = 0; }; return l;
  }
  async sdp(id, l, d) { await l.pc.setLocalDescription(d); if (l.pc.iceGatheringState !== 'complete') await new Promise(r => { const t = setTimeout(r, 1500); l.pc.addEventListener('icegatheringstatechange', () => { if (l.pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); if (this.L.get(id) === l) this.cast({ a: 'rtc', to: id, ty: l.pc.localDescription.type, sdp: l.pc.localDescription.sdp }); }
  async sig(o) { try { if (!this.on.known?.(o.f)) return; if (o.ty === 'offer') { const l = this.make(o.f); if (!l) return; await l.pc.setRemoteDescription({ type: 'offer', sdp: String(o.sdp) }); await this.sdp(o.f, l, await l.pc.createAnswer()); } else if (o.ty === 'answer') { const l = this.L.get(o.f); if (l?.pc.signalingState === 'have-local-offer') await l.pc.setRemoteDescription({ type: 'answer', sdp: String(o.sdp) }); } } catch (e) { console.warn('rtc', e); } }
  drop(id) { const l = this.L.get(id); if (!l) return; this.L.delete(id); l.pc.onconnectionstatechange = null; l.pc.close(); }
}
