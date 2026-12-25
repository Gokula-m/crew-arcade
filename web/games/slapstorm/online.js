// Gives game.js a "room" API (join / emit / on / leave) on top of Socket.IO.
// Inside Claude's artifact viewer it uses the built-in room feature instead.
(function () {
  const URL_ = (window.SLAP_SERVER_URL || '').replace(/\/$/, '');
  function loadClient() {
    if (window.io) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = URL_ + '/socket.io/socket.io.js';
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  window.getRoomAPI = async function () {
    if (window.claude && window.claude.use) {
      try { const r = await window.claude.use('room'); if (r) return r; } catch (e) {}
    }
    if (!URL_) return null;
    try { await loadClient(); } catch (e) { return null; }
    const sock = window.io(URL_, { transports: ['websocket', 'polling'] });
    addEventListener('pagehide', () => sock.disconnect()); // tell the friend at once when this page closes
    await new Promise((res, rej) => {
      sock.on('connect', res);
      sock.on('connect_error', rej);
      setTimeout(() => rej(new Error('timeout')), 10000);
    });
    return {
      async join(name) {
        const ack = await new Promise(res => sock.emit('join', { room: name }, res));
        if (!ack || !ack.ok) throw new Error((ack && ack.error) || 'join failed');
        const handlers = {};
        sock.on('msg', m => {
          if (!m || m.room !== name) return;
          (handlers[m.t] || []).forEach(f => f({ isMe: m.from === sock.id, sameTab: m.from === sock.id, peer: m.from, data: m.d }));
        });
        return {
          async emit(t, d) { sock.emit('msg', { room: name, t, d }); },
          on(t, fn) { (handlers[t] = handlers[t] || []).push(fn); return () => { handlers[t] = handlers[t].filter(f => f !== fn); }; },
          leave() { sock.emit('leave', { room: name }); sock.disconnect(); }
        };
      }
    };
  };
})();
