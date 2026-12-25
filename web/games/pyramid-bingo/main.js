import { Table, numberAt, total } from './engine.js';
import { $, el, store, myName, picked, face, speak, enterRoom, roomButtons } from '../../room.js';

const scene = window.Scenes.page(.5); // the background changes for every game
let link = null;   // how we reach the game: { call, scratch, start, leave }, either local or online
let game = null, me = null, voice = null, endsAt = 0, span = 1, shown = '', builtSize = 0, wasOver = false;
const muted = new Set();

// ---------- choices on the menu ----------
document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => {
  if (!e.target.dataset.v) return;
  const same = seg.hasAttribute('data-size') ? document.querySelectorAll('[data-size]') : [seg]; // the two size pickers stay in step
  same.forEach(s => s.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === e.target.dataset.v)));
}));
const size = () => +picked($('lobbySize'));

function show(screen) {
  for (const id of ['menu', 'lobby', 'over']) $(id).hidden = id !== screen;
  $('game').hidden = screen === 'menu' || screen === 'lobby';
}
function leave(note = '') {
  if (link) link.leave();
  if (voice) voice.close();
  try { speechSynthesis.cancel(); } catch (e) {}
  if (game && game.phase !== 'lobby') scene.change();
  link = voice = game = me = null; muted.clear(); wasOver = false; shown = '';
  $('menuNote').textContent = note; show('menu');
}
for (const id of ['exit', 'lobbyLeave', 'overLeave']) $(id).onclick = () => leave();
$('start').onclick = $('again').onclick = () => link && link.start(size());

// ---------- playing the computer ----------
$('solo').onclick = () => {
  const hard = picked($('level')) === 'hard', missChance = hard ? .03 : .14, names = ['Robo', 'Cleo', 'Tut', 'Sphinx'], thinking = new Map();
  const table = new Table(() => {
    me = 'you'; const v = table.view(); update({ ...v, host: 'you' }); bots(v);
  });
  const later = (id, key, ms, fn) => { if (thinking.get(id) === key) return; thinking.set(id, key); setTimeout(() => { if (link === self) fn(); }, ms); };
  function bots(v) {
    for (const p of table.players.filter(p => p.bot)) {
      if (v.phase === 'call' && v.turn === p.id) later(p.id, 'call' + v.calls, 1100 + Math.random() * 1100, () => table.call(p.id, choose(p)));
      if (table.mustScratch(p)) later(p.id, 'scratch' + v.calls, 700 + Math.random() * (hard ? 1000 : 2200), () => {
        if (Math.random() < missChance) { if (table.mustScratch(p)) { p.done = true; table.everyoneDone() ? table.pause() : table.onChange(); } return; } // did not hear it
        const cells = Array.from({ length: total(table.size) }, (_, c) => c).filter(c => numberAt(c) === table.called && !p.cells.includes(c));
        table.scratch(p.id, cells[Math.floor(Math.random() * cells.length)]);
      });
    }
  }
  // The hard computer avoids numbers that help whoever is ahead.
  function choose(p) {
    const ok = Array.from({ length: table.size }, (_, k) => k + 1).filter(n => table.canCall(n));
    const help = n => table.players.reduce((s, q) => s + (q !== p && table.left(q, n) > 0 ? 1 + q.cells.length : 0), 0);
    const pool = hard ? ok.filter(n => help(n) === Math.min(...ok.map(help))) : ok;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const self = link = { call: n => table.call('you', n), scratch: c => table.scratch('you', c), start: s => { thinking.clear(); table.start(s); }, leave: () => table.close() };
  $('mic').hidden = true;
  const quiet = table.onChange; table.onChange = () => {};
  table.add('you', myName(), { color: 0 });
  for (let i = 0; i < +picked($('bots')); i++) table.add('bot' + i, names[i], { bot: true, color: i + 1 });
  table.onChange = quiet; self.start(size());
};
// ---------- playing friends ----------
function online(how, code) {
  if (link) return;
  enterRoom(how, code, { space: '/pyramid', moves: Table.MOVES, muted, update, leave, link: () => link, redraw: () => { if (game) update(game); }, lost: () => { shown = ''; },
    joined: r => { link = r.link; me = r.me; voice = r.voice; } });
}

// ---------- drawing ----------
function playerCard(p, g) {
  const playing = g.phase !== 'lobby', d = el('div', 'player');
  d.dataset.id = p.id; d.append(face(p, p.id === me));
  d.append(el('b', '', p.id === me ? 'You' : p.name));
  if (playing) { const l = el('span', 'left', total(g.size) - p.cells.length); l.title = 'Numbers left'; d.append(l); }
  d.classList.toggle('turn', playing && g.turn === p.id); d.classList.toggle('away', p.away); d.classList.toggle('muted', muted.has(p.id));
  d.classList.toggle('done', playing && p.done && (g.phase === 'scratch' || g.phase === 'pause') && g.turn !== p.id);
  return d;
}
function build(n) {
  builtSize = n; document.documentElement.style.setProperty('--n', n);
  let cell = 0;
  $('pyramid').replaceChildren(...Array.from({ length: n }, (_, r) => {
    const row = el('div', 'rowb');
    for (let k = 0; k <= r; k++) { const b = el('button', 'brick'); b.dataset.cell = cell++; b.innerHTML = `<span>${r + 1}</span><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M8 78 92 22"/></svg>`; row.append(b); }
    return row;
  }));
  $('pad').replaceChildren(...Array.from({ length: n }, (_, i) => { const b = el('button', 'btn', i + 1); b.dataset.n = i + 1; b.append(el('small')); return b; }));
}
function update(g) {
  const fresh = !game || game.phase !== g.phase || game.calls !== g.calls || game.turn !== g.turn;
  if (fresh || game !== g) { endsAt = performance.now() + g.msLeft; if (fresh) span = Math.max(1, g.msLeft); }
  game = g;
  const name = id => id === me ? 'You' : (g.players.find(p => p.id === id) || { name: 'Someone' }).name, mine = g.players.find(p => p.id === me);
  if (!mine) return;
  if (g.phase === 'lobby') {
    show('lobby'); $('roomCode').textContent = g.code; $('seats').replaceChildren(...g.players.map(p => playerCard(p, g)));
    const host = g.host === me; $('start').disabled = !host || g.players.length < 2; $('lobbySize').hidden = !host;
    $('start').textContent = g.players.length < 2 ? 'Waiting for friends…' : host ? 'Start game' : 'Waiting for ' + name(g.host) + '…';
    return;
  }
  if (g.phase !== 'over') { if (wasOver) scene.change(); show('game'); wasOver = false; }
  if (builtSize !== g.size) build(g.size);
  $('players').replaceChildren(...g.players.map(p => playerCard(p, g)));
  document.querySelectorAll('.brick').forEach(b => { const off = mine.cells.includes(+b.dataset.cell), n = numberAt(+b.dataset.cell); b.classList.toggle('off', off); b.setAttribute('aria-label', n + (off ? ', scratched' : '')); });

  const myTurn = g.turn === me, calling = g.phase === 'call' && myTurn, left = (p, n) => n - p.cells.filter(c => numberAt(c) === n).length;
  $('pad').classList.toggle('wait', !calling);
  document.querySelectorAll('#pad .btn').forEach(b => {
    const n = +b.dataset.n, need = g.players.filter(p => p.id !== g.turn && left(p, n) > 0).length;
    b.disabled = !calling || !need; const s = b.lastChild; s.hidden = !calling || g.players.length < 3 || !need; s.textContent = need; s.title = need + ' players still need it';
    b.setAttribute('aria-label', 'Call ' + n);
  });
  const need = !myTurn && !mine.done && left(mine, g.called) > 0;
  const key = [g.phase, g.turn, g.calls, need, mine.done].join();
  if (key !== shown) {
    shown = key; const line = $('line');
    if (g.phase === 'call') line.textContent = myTurn ? (link && $('mic').hidden ? 'Your turn. Call a number' : 'Your turn. Say it and tap it') : name(g.turn) + ' is choosing…';
    else if (g.phase === 'scratch' || g.phase === 'pause') {
      const caller = myTurn ? 'You called' : name(g.turn) + ' says';
      line.textContent = caller; line.append(' ', el('em', '', g.called));
      if (g.phase === 'scratch') line.append(myTurn ? '' : need ? ' Scratch it' : mine.done ? ' Done' : ' None left');
      else if (!myTurn && need) line.append(' Missed');
      const c = g.players.find(p => p.id === g.turn);
      if (g.phase === 'scratch' && c && c.bot && c.said !== g.calls && speak.last !== g.calls) { speak.last = g.calls; speak(g.called); }
    }
  }
  if (g.phase === 'over') {
    if (!wasOver) {
      wasOver = true; speak.last = -1; const won = g.winner === me;
      if (won) store.set('pyramid-wins', (+store.get('pyramid-wins') || 0) + 1);
      $('overTitle').textContent = won ? 'You win' : name(g.winner) + ' wins';
    }
    $('ranks').replaceChildren(...[...g.players].sort((a, b) => (b.id === g.winner) - (a.id === g.winner) || b.cells.length - a.cells.length).map(p => {
      const li = el('li'), n = total(g.size) - p.cells.length; li.append(face(p, p.id === me), el('b', '', p.id === me ? 'You' : p.name), el('span', '', p.id === g.winner && n ? 'last one here' : n ? n + ' left' : 'all done')); return li;
    }));
    const host = g.host === me, few = g.players.length < 2;
    $('again').disabled = !host || few; $('again').textContent = few ? 'Everyone left' : host ? 'Play again' : 'Waiting for ' + name(g.host) + '…';
    show('over');
  }
}

$('pad').addEventListener('click', e => { const b = e.target.closest('.btn'); if (b && !b.disabled && link) link.call(+b.dataset.n); });
function scratch(b) {
  const g = game, mine = g && g.players.find(p => p.id === me), cell = +b.dataset.cell;
  if (!mine || !link || b.classList.contains('off')) return;
  if (g.phase === 'scratch' && g.turn !== me && !mine.done && numberAt(cell) === g.called) {
    b.classList.add('off'); if (navigator.vibrate) navigator.vibrate(25); link.scratch(cell);
  } else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
}
$('pyramid').addEventListener('pointerdown', e => { const b = e.target.closest('.brick'); if (b) scratch(b); });
$('pyramid').addEventListener('click', e => { const b = e.target.closest('.brick'); if (b && e.detail === 0) scratch(b); }); // keyboard
(function clock() {
  const k = game && endsAt ? Math.max(0, Math.min(1, (endsAt - performance.now()) / span)) : 1, i = document.querySelector('#clock i');
  i.style.transform = 'scaleX(' + (game && game.phase === 'pause' ? 0 : k) + ')'; i.style.background = k < .3 ? 'var(--rose)' : 'var(--gold)';
  requestAnimationFrame(clock);
})();
roomButtons('Pyramid Bingo', online);
