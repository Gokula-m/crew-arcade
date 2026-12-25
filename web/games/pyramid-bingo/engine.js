// Pyramid Bingo rules. Used by the server for online rooms and by the browser for games against the computer.
// Each player has a pyramid: one 1, two 2s, three 3s ... One player calls a number, everyone else
// scratches one of that number, then the next player calls. First to scratch everything wins.
export const MAX_PLAYERS = 5, SIZES = [5, 7, 10];
export const CALL_MS = 15000, SCRATCH_MS = 8000, AWAY_CALL_MS = 1500, PAUSE_MS = 700;
export const POINTS = [10, 6, 3, 1, 1]; // for 1st, 2nd, 3rd ... Kept only while the room is open
export const total = size => size * (size + 1) / 2;
export const numberAt = cell => Math.ceil((Math.sqrt(8 * (cell + 1) + 1) - 1) / 2); // cells count 0, 1, 2 ... from the top

export class Table {
  static MOVES = { call: 'n', scratch: 'cell' }; // what players may do, and the value each move carries
  constructor(onChange) {
    this.onChange = onChange; this.players = []; this.phase = 'lobby'; // lobby | call | scratch | pause | over
    this.size = 10; this.turn = null; this.called = 0; this.calls = 0; this.winner = null; this.first = -1; this.timer = null; this.endsAt = 0; this.rounds = 0;
  }
  get playing() { return this.phase !== 'lobby' && this.phase !== 'over'; }
  find(id) { return this.players.find(p => p.id === id); }
  left(p, n) { return n - p.cells.filter(c => numberAt(c) === n).length; }
  canCall(n) { return Number.isInteger(n) && n >= 1 && n <= this.size && this.players.some(p => p.id !== this.turn && this.left(p, n) > 0); }

  add(id, name, extra = {}) {
    if (this.playing || this.players.length >= MAX_PLAYERS || this.find(id)) return false;
    this.players.push({ id, name, cells: [], done: false, away: false, points: 0, wins: 0, gained: 0, place: 0, ...extra });
    this.onChange(); return true;
  }
  remove(id) {
    const i = this.players.findIndex(p => p.id === id); if (i < 0) return;
    this.players.splice(i, 1);
    if (this.playing) {
      if (this.players.length < 2) return this.finish(this.players[0] || null);
      if (this.turn === id) return this.nextTurn(i % this.players.length);
      if (this.phase === 'scratch' && this.everyoneDone()) return this.pause();
    }
    this.onChange();
  }
  setAway(id, away) {
    const p = this.find(id); if (!p) return;
    p.away = away;
    if (this.phase === 'call' && this.turn === id) return this.nextTurn(this.players.indexOf(p));
    if (this.phase === 'scratch' && this.everyoneDone()) return this.pause();
    this.onChange();
  }
  start(size) {
    if (this.playing || this.players.length < 2) return false;
    if (SIZES.includes(size)) this.size = size;
    this.players.forEach(p => { p.cells = []; p.done = false; });
    this.winner = null; this.calls = 0;
    this.first = this.first < 0 ? Math.floor(Math.random() * this.players.length) : this.first + 1; // take turns going first
    this.nextTurn(this.first % this.players.length); return true;
  }
  nextTurn(i) {
    const p = this.players[i]; this.phase = 'call'; this.turn = p.id; this.called = 0;
    this.after(p.away ? AWAY_CALL_MS : CALL_MS, () => { // too slow: a number is called for them
      const ok = Array.from({ length: this.size }, (_, k) => k + 1).filter(n => this.canCall(n));
      this.call(p.id, ok[Math.floor(Math.random() * ok.length)]);
    });
    this.onChange();
  }
  call(id, n) {
    if (this.phase !== 'call' || id !== this.turn || !this.canCall(n)) return false;
    this.phase = 'scratch'; this.called = n; this.calls++;
    this.players.forEach(p => { p.done = false; });
    this.after(SCRATCH_MS, () => this.pause());
    this.onChange(); return true;
  }
  mustScratch(p) { return this.phase === 'scratch' && p.id !== this.turn && !p.done && this.left(p, this.called) > 0; }
  everyoneDone() { return !this.players.some(p => !p.away && this.mustScratch(p)); }
  scratch(id, cell) {
    const p = this.find(id);
    if (!p || !this.mustScratch(p) || !Number.isInteger(cell) || cell < 0 || cell >= total(this.size) || numberAt(cell) !== this.called || p.cells.includes(cell)) return false;
    p.cells.push(cell); p.done = true;
    if (p.cells.length === total(this.size)) this.finish(p);
    else if (this.everyoneDone()) this.pause();
    else this.onChange();
    return true;
  }
  pause() {
    this.phase = 'pause';
    this.after(PAUSE_MS, () => this.nextTurn((this.players.findIndex(p => p.id === this.turn) + 1) % this.players.length));
    this.onChange();
  }
  progress(p) { return p.cells.length; } // how close a player came, for 2nd place and below
  award(winner) {
    if (this.players.length < 2) return this.players.forEach(p => { p.place = 1; p.gained = 0; }); // the others left: no points
    const score = p => p === winner ? Infinity : this.progress(p);
    this.rounds++;
    this.players.map(p => 1 + this.players.filter(q => score(q) > score(p)).length).forEach((place, i) => { // equal scores share a place
      const p = this.players[i]; p.place = place; p.gained = POINTS[place - 1]; p.points += p.gained; if (p === winner) p.wins++;
    });
  }
  // p is the winner
  finish(p) { this.award(p); clearTimeout(this.timer); this.phase = 'over'; this.winner = p ? p.id : null; this.endsAt = 0; this.onChange(); }
  after(ms, fn) { clearTimeout(this.timer); this.endsAt = Date.now() + ms; this.timer = setTimeout(fn, ms); }
  close() { clearTimeout(this.timer); this.onChange = () => {}; }
  view() {
    return { phase: this.phase, size: this.size, turn: this.turn, called: this.called, calls: this.calls, winner: this.winner, rounds: this.rounds,
      msLeft: Math.max(0, this.endsAt - Date.now()),
      players: this.players.map(({ id, name, cells, done, away, bot, face, tint, points, wins, gained, place }) => ({ id, name, cells, done, away, bot, face, tint, points, wins, gained, place })) };
  }
}
