// Bingo 5x5 rules. Used by the server for online rooms and by the browser for games against the computer.
// Everyone puts 1 to 25 on their own card. One player calls a number and everybody scratches it, then the next player calls.
// Each finished line (across, down or diagonal) lets you scratch one letter of BINGO. First to scratch all five letters wins.
import { Table, SCRATCH_MS } from '../pyramid-bingo/engine.js';

export const SETUP_MS = 90000, LAST_MS = 20000, NUMBERS = Array.from({ length: 25 }, (_, i) => i + 1);
const five = [0, 1, 2, 3, 4];
export const LINES = [...five.map(r => five.map(c => r * 5 + c)), ...five.map(c => five.map(r => r * 5 + c)), five.map(i => i * 6), five.map(i => i * 4 + 4)];
export const linesOn = (card, marks) => LINES.filter(l => l.every(cell => marks.includes(card[cell])));
export function shuffled() { const a = [...NUMBERS]; for (let i = 24; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const goodCard = c => Array.isArray(c) && c.length === 25 && NUMBERS.every(n => c.includes(n));

// Turns, players leaving and timers come from Table. Here p.cells holds the numbers a player has scratched.
// The phases are the same, with "setup" (filling the cards) before the first call.
export class Bingo extends Table {
  static MOVES = { fill: 'card', call: 'n', scratch: 'n', letter: 'k' };
  constructor(onChange) { super(onChange); this.size = 25; this.history = []; }
  canCall(n) { return NUMBERS.includes(n) && !this.history.includes(n); }
  won(p) { return p.card ? Math.min(5, linesOn(p.card, p.cells).length) : 0; } // letters earned so far

  progress(p) { return p.letters * 10 + this.won(p); }

  start() {
    if (this.playing || this.players.length < 2) return false;
    this.players.forEach(p => Object.assign(p, { cells: [], letters: 0, card: null, auto: false, done: false }));
    this.winner = null; this.calls = 0; this.called = 0; this.turn = null; this.history = []; this.phase = 'setup';
    this.after(SETUP_MS, () => { this.players.forEach(p => { if (!p.card) { p.card = shuffled(); p.auto = true; } }); this.begin(); });
    this.onChange(); return true;
  }
  fill(id, card) {
    const p = this.find(id); if (!p || this.phase !== 'setup' || p.card || !goodCard(card)) return false;
    p.card = [...card]; p.done = true;
    if (!this.checkReady()) this.onChange();
    return true;
  }
  checkReady() {
    if (this.phase !== 'setup' || this.players.some(p => !p.card)) return false;
    this.begin(); return true;
  }
  begin() { this.first = this.first < 0 ? Math.floor(Math.random() * this.players.length) : this.first + 1; this.nextTurn(this.first % this.players.length); }
  nextTurn(i) {
    if (this.history.length < 25) return super.nextTurn(i);
    this.phase = 'last'; this.turn = null; // every number is out: only letters are left to scratch
    this.after(LAST_MS, () => this.finish([...this.players].sort((a, b) => b.letters - a.letters)[0])); this.onChange();
  }
  call(id, n) {
    if (this.phase !== 'call' || id !== this.turn || !this.canCall(n)) return false;
    this.find(id).cells.push(n); this.history.push(n); // calling a number scratches your own
    this.phase = 'scratch'; this.called = n; this.calls++;
    this.after(SCRATCH_MS, () => this.pause());
    this.onChange(); return true;
  }
  mustScratch(p) { return this.phase === 'scratch' && !p.cells.includes(this.called); }
  scratch(id, n) { // a number you missed earlier can still be scratched later
    const p = this.find(id); if (!p || !this.playing || !this.history.includes(n) || p.cells.includes(n)) return false;
    p.cells.push(n);
    if (this.phase === 'scratch' && this.everyoneDone()) this.pause(); else this.onChange();
    return true;
  }
  letter(id) {
    const p = this.find(id); if (!p || !this.playing || p.letters >= this.won(p)) return false;
    p.letters++;
    if (p.letters === 5) this.finish(p); else this.onChange();
    return true;
  }
  remove(id) { super.remove(id); this.checkReady(); }
  setAway(id, away) { // someone who drops out while filling a card gets a shuffled one, so the others need not wait
    const p = this.find(id);
    if (p && away && this.phase === 'setup' && !p.card) { p.card = shuffled(); p.auto = true; p.away = true; if (this.checkReady()) return; }
    super.setAway(id, away);
  }
  // Cards stay private until the game is over; only one the game had to fill in is sent along.
  view() {
    const v = super.view();
    v.history = this.history;
    v.players.forEach((q, i) => { const p = this.players[i]; q.letters = p.letters || 0; q.ready = !!p.card; if (p.auto || (this.phase === 'over' && p.card)) q.card = p.card; });
    return v;
  }
}
