import { Bingo, NUMBERS, LINES, linesOn, shuffled, goodCard } from './engine.js';
import { $, el, store, myName, picked, face, speak, enterRoom, roomButtons } from '../../room.js';

const WORD = 'BINGO', STRIKE = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M8 88 92 12"/></svg>';
const scene = window.Scenes.page(.95); // the background changes for every game
let link = null;   // how we reach the game: { fill, call, scratch, letter, start, leave }, either local or online
let game = null, me = null, voice = null, endsAt = 0, span = 1, shown = '', wasOver = false;
let card = Array(25).fill(0), chosen = -1, sent = false; // our card, the square picked up while arranging, and whether we pressed Ready
const muted = new Set();

document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => {
  if (e.target.dataset.v) seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target));
}));
$('letters').append(...[...WORD].map((c, i) => { const b = el('button'); b.type = 'button'; b.innerHTML = c + STRIKE; b.onclick = () => { if (b.classList.contains('earned') && link) link.letter(i); }; return b; }));
$('grid').append(...card.map((_, i) => { const b = el('button'); b.type = 'button'; b.innerHTML = '<span></span>' + STRIKE; b.onclick = () => tap(i); return b; }));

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
$('start').onclick = $('again').onclick = () => link && link.start();

// ---------- filling the card ----------
$('shuffle').onclick = () => { card = shuffled(); chosen = -1; draw(); };
$('clear').onclick = () => { card = Array(25).fill(0); chosen = -1; draw(); };
$('ready').onclick = submit;
function submit() { if (!link || sent || !goodCard(card)) return; sent = true; chosen = -1; link.fill([...card]); draw(); }
function fillRest() { const rest = shuffled().filter(n => !card.includes(n)); card = card.map(n => n || rest.pop()); }

function tap(i) {
  if (!game || !link) return;
  if (game.phase === 'setup') {
    if (sent) return;
    if (chosen >= 0) { [card[i], card[chosen]] = [card[chosen], card[i]]; chosen = -1; }        // swap two squares
    else if (card[i]) chosen = i;
    else card[i] = NUMBERS.find(n => !card.includes(n));                                        // empty square: the next number
    return draw();
  }
  const n = card[i], mine = game.players.find(p => p.id === me), b = $('grid').children[i];
  if (!mine || mine.cells.includes(n)) return;
  if (game.phase === 'call' && game.turn === me && !game.history.includes(n)) return link.call(n);
  if (game.history.includes(n)) { if (navigator.vibrate) navigator.vibrate(25); return link.scratch(n); }
  b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
}

// ---------- playing the computer ----------
$('solo').onclick = () => {
  const hard = picked($('level')) === 'hard', names = ['Robo', 'Cleo', 'Tut', 'Sphinx'], waiting = new Set();
  const table = new Bingo(() => { me = 'you'; update({ ...table.view(), host: 'you' }); bots(); });
  const later = (key, ms, fn) => { if (waiting.has(key)) return; waiting.add(key); setTimeout(() => { waiting.delete(key); if (link === self) fn(); }, ms); };
  function bots() {
    for (const p of table.players.filter(p => p.bot)) {
      if (table.phase === 'setup' && !p.card) later(p.id + 'fill', 500 + Math.random() * 1500, () => table.fill(p.id, shuffled()));
      if (table.phase === 'call' && table.turn === p.id) { const at = table.calls; later(p.id + 'call' + at, 1200 + Math.random() * 1200, () => { if (table.calls === at) table.call(p.id, choose(p)); }); }
      const missed = table.playing && table.history.find(n => !p.cells.includes(n));
      if (missed) later(p.id + 'scratch', 700 + Math.random() * (hard ? 900 : 2200), () => table.scratch(p.id, missed));
      if (table.playing && p.letters < table.won(p)) later(p.id + 'letter', hard ? 700 + Math.random() * 600 : 1500 + Math.random() * 1500, () => table.letter(p.id));
    }
  }
  // Hard: call the number that helps its own card most. Easy: any number.
  function choose(p) {
    const ok = NUMBERS.filter(n => table.canCall(n)); if (!hard) return ok[Math.floor(Math.random() * ok.length)];
    const worth = n => LINES.reduce((s, l) => { const nums = l.map(c => p.card[c]); return nums.includes(n) ? s + 4 ** nums.filter(m => p.cells.includes(m)).length : s; }, 0);
    const top = Math.max(...ok.map(worth)), good = ok.filter(n => worth(n) === top); return good[Math.floor(Math.random() * good.length)];
  }
  const self = link = { start: () => table.start(), leave: () => table.close() };
  for (const move of Object.keys(Bingo.MOVES)) self[move] = v => table[move]('you', v);
  $('mic').hidden = true;
  const quiet = table.onChange; table.onChange = () => {};
  table.add('you', myName(), { color: 0 });
  for (let i = 0; i < +picked($('bots')); i++) table.add('bot' + i, names[i], { bot: true, color: i + 1 });
  table.onChange = quiet; self.start();
};

// ---------- playing friends ----------
function online(how, code) {
  if (link) return;
  enterRoom(how, code, { space: '/bingo', moves: Bingo.MOVES, muted, update, leave, link: () => link, redraw: () => { if (game) update(game); }, lost: () => { shown = ''; },
    joined: r => { link = r.link; me = r.me; voice = r.voice; } });
}

// ---------- drawing ----------
function playerCard(p, g) {
  const d = el('div', 'player'), playing = g.phase !== 'lobby';
  d.dataset.id = p.id; d.append(face(p, p.id === me), el('b', '', p.id === me ? 'You' : p.name));
  if (playing) d.append(el('span', 'left', g.phase === 'setup' ? (p.ready ? 'Ready' : '…') : WORD.slice(0, p.letters) || '–'));
  d.classList.toggle('turn', playing && g.turn === p.id); d.classList.toggle('away', p.away); d.classList.toggle('muted', muted.has(p.id));
  d.classList.toggle('done', g.phase === 'setup' ? p.ready : g.phase === 'scratch' && p.cells.includes(g.called));
  return d;
}
function draw() { // the card and the letters
  const g = game, mine = g.players.find(p => p.id === me), setup = g.phase === 'setup', marks = setup ? [] : mine.cells, full = setup ? [] : linesOn(card, marks), earned = Math.min(5, full.length);
  [...$('grid').children].forEach((b, i) => {
    const n = card[i], off = marks.includes(n); b.firstChild.textContent = n || '';
    b.classList.toggle('empty', !n); b.classList.toggle('picked', chosen === i); b.classList.toggle('off', off); b.classList.toggle('line', full.some(l => l.includes(i)));
    b.setAttribute('aria-label', n ? n + (off ? ', scratched' : '') : 'Empty square');
  });
  [...$('letters').children].forEach((b, i) => {
    const struck = i < mine.letters, now = !struck && i < earned && g.phase !== 'over'; b.classList.toggle('struck', struck); b.classList.toggle('earned', now); b.disabled = !now;
    b.setAttribute('aria-label', WORD[i] + (struck ? ', scratched' : now ? ', tap to scratch' : ''));
  });
  $('setup').hidden = !setup || sent; $('ready').disabled = !goodCard(card); $('clear').disabled = !card.some(Boolean);
}
function update(g) {
  const before = game, fresh = !before || before.phase !== g.phase || before.calls !== g.calls || before.turn !== g.turn;
  if (fresh || before !== g) { endsAt = performance.now() + g.msLeft; if (fresh) span = Math.max(1, g.msLeft); }
  const newRound = g.phase === 'setup' && (!before || before.phase !== 'setup');
  game = g;
  const name = id => id === me ? 'You' : (g.players.find(p => p.id === id) || { name: 'Someone' }).name, mine = g.players.find(p => p.id === me);
  if (!mine) return;
  if (g.phase === 'lobby') {
    show('lobby'); $('roomCode').textContent = g.code; $('seats').replaceChildren(...g.players.map(p => playerCard(p, g)));
    const host = g.host === me; $('start').disabled = !host || g.players.length < 2;
    $('start').textContent = g.players.length < 2 ? 'Waiting for friends…' : host ? 'Start game' : 'Waiting for ' + name(g.host) + '…';
    return;
  }
  if (newRound) { card = Array(25).fill(0); chosen = -1; sent = false; if (wasOver) scene.change(); }
  if (mine.card) { card = [...mine.card]; sent = true; }
  if (g.phase !== 'over') { show('game'); wasOver = false; }
  $('players').replaceChildren(...g.players.map(p => playerCard(p, g)));
  draw();

  const owes = g.history.some(n => !mine.cells.includes(n)), letterDue = Math.min(5, linesOn(card, mine.cells).length) > mine.letters, key = [g.phase, g.turn, g.calls, owes, letterDue, mine.letters, sent].join();
  if (key !== shown) {
    shown = key; const line = $('line'), say = t => { line.textContent = t; };
    if (g.phase === 'setup') say(sent ? 'Waiting for the others…' : 'Fill your card');
    else if (letterDue) say('Line done! Scratch ' + WORD[mine.letters]);
    else if (g.phase === 'call') say(g.turn !== me ? name(g.turn) + ' is choosing…' : 'Your turn. Tap a number');
    else if (g.phase === 'last') say('All numbers are out');
    else { say(g.turn === me ? 'You called' : name(g.turn) + ' says'); line.append(' ', el('em', '', g.called)); if (!mine.cells.includes(g.called)) line.append(' Scratch it'); }
  }
  const caller = g.players.find(p => p.id === g.turn);
  if (g.phase === 'scratch' && caller && caller.bot && speak.last !== g.calls) { speak.last = g.calls; speak(g.called); }
  if (g.phase === 'over') {
    if (!wasOver) {
      wasOver = true; speak.last = -1; const won = g.winner === me;
      if (won) store.set('bingo-wins', (+store.get('bingo-wins') || 0) + 1);
      const w = g.players.find(p => p.id === g.winner); // a win can also mean everyone else left
      $('overTitle').textContent = (w && w.letters === 5 ? 'BINGO! ' : '') + (won ? 'You win' : name(g.winner) + ' wins');
    }
    $('ranks').replaceChildren(...[...g.players].sort((a, b) => (b.id === g.winner) - (a.id === g.winner) || b.letters - a.letters).map(p => {
      const li = el('li'); li.append(face(p, p.id === me), el('b', '', p.id === me ? 'You' : p.name), el('span', '', WORD.slice(0, p.letters) || 'no letters')); return li;
    }));
    const host = g.host === me, few = g.players.length < 2;
    $('again').disabled = !host || few; $('again').textContent = few ? 'Everyone left' : host ? 'Play again' : 'Waiting for ' + name(g.host) + '…';
    show('over');
  }
}
(function clock() {
  const left = endsAt - performance.now(), k = game && endsAt ? Math.max(0, Math.min(1, left / span)) : 1, i = document.querySelector('#clock i');
  i.style.transform = 'scaleX(' + (game && game.phase === 'pause' ? 0 : k) + ')'; i.style.background = k < .3 ? 'var(--rose)' : 'var(--gold)';
  if (game && game.phase === 'setup' && !sent && left < 1500) { fillRest(); submit(); } // out of time: the rest is filled in
  requestAnimationFrame(clock);
})();
roomButtons('Bingo 5×5', online);
