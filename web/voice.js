// Live voice between players. Every pair of players has its own direct WebRTC connection (up to 5 people).
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }].concat(window.VOICE_RELAY || []) };

export class Voice {
  constructor(signal, onTalk) {
    this.signal = signal; this.onTalk = onTalk; this.peers = new Map(); this.meters = new Map(); this.mic = null; this.muted = false;
  }
  // Must be called from a tap, before joining, so the microphone is part of every connection from the start.
  async openMic() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ctx.resume();
      this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) { this.mic = null; }
    this.tick = setInterval(() => this.meters.forEach((m, id) => this.onTalk(id, m.loud())), 120);
    return !!this.mic;
  }
  watch(id, stream) {
    if (!this.ctx) return;
    const an = this.ctx.createAnalyser(), buf = new Float32Array(512); an.fftSize = 512;
    this.ctx.createMediaStreamSource(stream).connect(an);
    this.meters.set(id, { loud() { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length) > .02; } });
  }
  setMuted(m) { this.muted = m; if (this.mic) this.mic.getAudioTracks().forEach(t => { t.enabled = !m; }); }
  peer(id, caller) {
    this.drop(id);
    const pc = new RTCPeerConnection(ICE), p = { pc, waiting: [], audio: null }; this.peers.set(id, p);
    if (this.mic) this.mic.getTracks().forEach(t => pc.addTrack(t, this.mic));
    else if (caller) pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.onicecandidate = e => { if (e.candidate) this.signal(id, { ice: e.candidate }); };
    pc.ontrack = e => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      p.audio = p.audio || document.getElementById('audio').appendChild(document.createElement('audio'));
      p.audio.autoplay = true; p.audio.srcObject = stream; p.audio.play().catch(() => {});
      this.watch(id, stream);
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && caller) this.offer(id, true); };
    return p;
  }
  // The person who joins rings everyone already in the room.
  call(id) { this.peer(id, true); return this.offer(id); }
  async offer(id, iceRestart = false) {
    const p = this.peers.get(id); if (!p) return;
    await p.pc.setLocalDescription(await p.pc.createOffer({ iceRestart }));
    this.signal(id, { sdp: p.pc.localDescription });
  }
  async receive(id, data) {
    try {
      let p = this.peers.get(id);
      if (data.sdp) {
        if (data.sdp.type === 'offer' && !p) p = this.peer(id, false);
        if (!p) return;
        await p.pc.setRemoteDescription(data.sdp);
        for (const c of p.waiting.splice(0)) await p.pc.addIceCandidate(c);
        if (data.sdp.type === 'offer') { await p.pc.setLocalDescription(await p.pc.createAnswer()); this.signal(id, { sdp: p.pc.localDescription }); }
      } else if (data.ice) {
        if (!p) return;
        if (p.pc.remoteDescription) await p.pc.addIceCandidate(data.ice); else p.waiting.push(data.ice);
      }
    } catch (e) { console.warn('voice', e.message); }
  }
  drop(id) {
    const p = this.peers.get(id); if (!p) return;
    p.pc.onconnectionstatechange = null; p.pc.close(); if (p.audio) p.audio.remove();
    this.peers.delete(id); this.meters.delete(id); this.onTalk(id, false);
  }
  close() {
    [...this.peers.keys()].forEach(id => this.drop(id)); clearInterval(this.tick);
    if (this.mic) this.mic.getTracks().forEach(t => t.stop());
    if (this.ctx) this.ctx.close();
  }
}
