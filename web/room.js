// What the two bingo games share: rooms with live voice, player faces, the name, and small helpers.
// Both pages use the same ids: name, code, create, join, menuNote, line, mic, lobbyMic, lobbyNote, roomCode, share.
import { Voice } from './voice.js';

export const $ = id => document.getElementById(id);
export const SERVER = (window.SLAP_SERVER_URL || '').replace(/\/$/, '');
const MIC = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.500A3.500 3.500 0 0 0 6.500 5v4.500a3.500 3.500 0 0 0 7 0V5A3.500 3.500 0 0 0 10 1.500zM3.500 9a6.500 6.500 0 0 0 5.300 6.400V18.500h2.400v-3.100A6.500 6.500 0 0 0 16.500 9h-2.200a4.300 4.300 0 0 1-8.600 0z"/>';
const micIcon = on => MIC + (on ? '' : '<path d="M2.500 2.500l15 15" stroke="#2b2f58" stroke-width="4.500"/><path d="M2.500 2.500l15 15" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/>') + '</svg>';

export const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
$('name').value = store.get('pyramid-name') || ''; window.Faces.button($('myFace'));
export const myName = () => { const n = $('name').value.trim() || 'Player'; store.set('pyramid-name', $('name').value.trim()); return n; };
export const picked = box => box.querySelector('[aria-pressed=true]').dataset.v;
export function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
export function speak(n) {
  try { const u = new SpeechSynthesisUtterance(String(n)); u.lang = 'en-IN'; u.rate = 1; u.pitch = 1.15; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}

export function face(p) {
  const f = el('i', 'face'); f.append(window.Faces.pic(p));
  f.insertAdjacentHTML('beforeend', '<svg class="tick" viewBox="0 0 20 20"><path d="M4 11l4 4 8-9"/></svg><svg class="hush" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15"/></svg>');
  return f;
}
// The end of a game: detail(p) says how far each player got.
export const podium = (g, me, detail) => window.Faces.podium($('ranks'), g.players.map(p => ({ ...p, name: p.id === me ? 'You' : p.name, detail: detail(p) })), g.rounds);
function talk(id, on) { document.querySelectorAll('[data-id="' + id + '"]').forEach(e => e.classList.toggle('talk', on)); }

export function loadClient() {
  return window.io ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = SERVER + '/socket.io/socket.io.js'; s.onload = ok; s.onerror = no; document.head.append(s);
  });
}
// h: space (server address), moves (from the rules), muted, and what the game does: joined, update, redraw, leave, lost, link.
export async function enterRoom(how, code, h) {
  const muted = h.muted, name = myName(), note = t => { $('menuNote').textContent = t; };
  $('create').disabled = $('join').disabled = true; note('Connecting…');
  let socket, seat = null;
  const v = new Voice((to, data) => socket && socket.emit('signal', { to, data }), (id, on) => talk(id, on && !muted.has(id)));
  const hasMic = await v.openMic();
  const fail = t => { v.close(); if (socket) socket.disconnect(); note(t); $('create').disabled = $('join').disabled = false; };
  try { await loadClient(); } catch (e) { return fail('Can’t reach the game server. Try again in a moment.'); }
  socket = window.io(SERVER + h.space, { transports: ['websocket', 'polling'] });
  const ask = (event, data) => new Promise(ok => socket.timeout(10000).emit(event, data, (err, r) => ok(err ? { ok: false, error: 'Can’t reach the game server. Try again in a moment.' } : r)));
  // The state can arrive before the reply that says who we are, so listen first and hold on to it.
  let early = null;
  socket.on('state', s => { if (seat) h.update(s); else early = s; });
  socket.on('signal', d => v.receive(d.from, d.data));
  socket.on('gone', d => { if (!seat || d.id !== seat.id) { v.drop(d.id); muted.delete(d.id); } });
  socket.on('mic', d => { d.on ? muted.delete(d.id) : muted.add(d.id); h.redraw(); });
  const r = await ask(how, { name, code, ...window.Faces.mine() });
  if (!r.ok) return fail(r.error || 'Couldn’t open the room. Try again.');
  $('create').disabled = $('join').disabled = false; note('');
  seat = r; const me = r.id;
  if (hasMic) v.watch(me, v.mic); else muted.add(me);
  const tellMic = () => socket.emit('mic', { on: hasMic && !v.muted });
  const bye = () => { socket.emit('leave', {}); socket.disconnect(); };
  addEventListener('pagehide', bye);
  const mine = { start: size => socket.emit('start', { size }), leave() { removeEventListener('pagehide', bye); bye(); } };
  for (const [move, field] of Object.entries(h.moves)) mine[move] = v => socket.emit(move, { [field]: v });
  h.joined({ link: mine, me, voice: v });
  $('lobbyNote').textContent = hasMic ? '' : 'Your microphone is off or blocked, so friends can’t hear you. You can still hear them. To talk, allow the microphone and join again.';
  const micButtons = () => {
    const on = hasMic && !v.muted;
    $('mic').hidden = false; $('mic').innerHTML = micIcon(on); $('mic').classList.toggle('off', !on);
    $('mic').setAttribute('aria-label', on ? 'Mute microphone' : 'Unmute microphone'); $('mic').disabled = $('lobbyMic').disabled = !hasMic;
    $('lobbyMic').innerHTML = micIcon(on) + (on ? 'Mic is on' : 'Mic is off'); $('lobbyMic').classList.toggle('off', !on);
  };
  $('mic').onclick = $('lobbyMic').onclick = () => { v.setMuted(!v.muted); v.muted ? muted.add(me) : muted.delete(me); micButtons(); tellMic(); h.redraw(); };
  micButtons(); tellMic();
  r.others.forEach(id => v.call(id));
  if (early) h.update(early);
  // Lost connection (screen locked, weak signal): come back to the same seat.
  socket.on('connect', async () => {
    if (h.link() !== mine) return;
    const back = await ask('join', { code: seat.code, id: seat.id, key: seat.key });
    if (h.link() !== mine) return;
    if (!back.ok || back.id !== seat.id) return h.leave('You were disconnected for too long. Join again with a new game.');
    [...v.peers.keys()].forEach(id => v.drop(id)); back.others.forEach(id => v.call(id)); tellMic();
  });
  socket.on('disconnect', () => { if (h.link() === mine) { h.lost(); $('line').textContent = 'Reconnecting…'; } });
  // someone new needs to know our mic state
  let count = 0; socket.on('state', s => { if (s.players.length > count) tellMic(); count = s.players.length; });
}

// The buttons on the menu and in the waiting room. enter(how, code) is called with a valid request.
export function roomButtons(title, enter) {
  $('create').onclick = () => enter('create');
  $('join').onclick = () => {
    const code = $('code').value.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(code)) { $('menuNote').textContent = 'Room codes have 5 letters.'; return; }
    enter('join', code);
  };
  $('code').onkeydown = e => { if (e.key === 'Enter') $('join').click(); };
  $('share').onclick = async () => {
    const code = $('roomCode').textContent, text = 'Join my ' + title + ' room: ' + code;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text }); await navigator.clipboard.writeText(code); $('share').textContent = 'Copied!'; }
    catch (e) { if (e.name !== 'AbortError') $('share').textContent = 'Read out the code'; }
    setTimeout(() => { $('share').textContent = 'Share code'; }, 1600);
  };
  if (!SERVER) $('online').hidden = true;
  // Opened from the lobby's shortcuts: ?create makes a room, ?join=CODE enters one.
  const from = new URLSearchParams(location.search);
  if (from.has('join')) { $('code').value = from.get('join'); $('join').click(); } else if (from.has('create')) $('create').click();
}
