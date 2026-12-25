// Snake Battle rules. The server runs an arena for everyone online; the browser runs one for practice against the computer.
// Every snake keeps moving. Dots make it longer. If its mouth touches another snake or the wall, it is out and turns into dots.
// Each tick() returns what changed, and screens rebuild the snakes from that, so only the heads are ever sent.
export const TICK = 1 / 20, HALF = 1600, START = 10, MAX_PEOPLE = 20;
const SPEED = 185, FAST = 330, SHIELD = 40, DOTS = 620, MAX_DOTS = 1500, BOOST_MIN = 14;
export const radius = mass => 17 + 23 * (1 - Math.exp(-mass / 420));
export const bodyLength = mass => 70 + Math.min(mass, 300) * 3.6 + Math.max(0, mass - 300) * 1.4;
export const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const NAMES = ['Noodle', 'Sir Hiss', 'Wiggles', 'Spaghetti', 'Rope Baba', 'Slinky', 'Long John', 'Nagin', 'Shoelace', 'Garden Hose', 'Mr Sticky', 'Jalebi', 'Tail Gate', 'Hiss-tory', 'Zipper', 'Maggi'];
const rnd = (a, b) => a + Math.random() * (b - a), r1 = n => Math.round(n * 10) / 10;

export class Arena {
  constructor(fill) { // fill(people): how many computer snakes there should be
    this.fill = fill; this.k = 0; this.ids = 0; this.snakes = new Map(); this.food = new Map(); this.people = 0; this.wait = 0; this.fresh();
    while (this.food.size < DOTS) this.dot();
    for (let i = fill(1); i > 0; i--) this.bot();
  }
  fresh() { this.out = { k: 0, s: [], n: [], f: [], e: [], d: [] }; }
  dot(x = rnd(-HALF + 30, HALF - 30), y = rnd(-HALF + 30, HALF - 30), v = Math.random() < .72 ? 1 : 2, c = Math.floor(Math.random() * 8)) {
    if (this.food.size >= MAX_DOTS) return;
    const f = { id: ++this.ids, x: Math.round(Math.max(20 - HALF, Math.min(HALF - 20, x))), y: Math.round(Math.max(20 - HALF, Math.min(HALF - 20, y))), v, c };
    this.food.set(f.id, f); this.out.f.push([f.id, f.x, f.y, f.c, f.v]);
  }
  spot() { // the emptiest of a few places
    let best = null, far = -1;
    for (let i = 0; i < 14; i++) {
      const x = rnd(-HALF * .8, HALF * .8), y = rnd(-HALF * .8, HALF * .8); let near = 1e9;
      for (const s of this.snakes.values()) for (let j = 0; j < s.trail.length; j += 6) near = Math.min(near, Math.hypot(s.trail[j].x - x, s.trail[j].y - y));
      if (near > far) { far = near; best = { x, y }; }
    }
    return best;
  }
  add({ name, face = 0, tint = 0, bot = false, mass = START }) {
    const { x, y } = this.spot(), a = Math.atan2(-y, -x) + rnd(-.6, .6), id = ++this.ids, trail = [];
    for (let d = bodyLength(mass); d >= 0; d -= 9) trail.push({ x: x - Math.cos(a) * d, y: y - Math.sin(a) * d });
    const s = { id, name, face, tint, bot, mass, x, y, a, want: a, boost: false, trail, born: this.k, target: null, care: rnd(.72, .97) };
    this.snakes.set(id, s); this.out.n.push(this.describe(s)); return id;
  }
  bot() {
    const taken = new Set([...this.snakes.values()].map(s => s.name)), free = NAMES.filter(n => !taken.has(n));
    this.add({ name: free[Math.floor(Math.random() * free.length)] || 'Noodle', face: Math.floor(Math.random() * 24), tint: Math.floor(Math.random() * 8), bot: true, mass: Math.random() < .3 ? rnd(30, 80) : START });
  }
  steer(id, a, boost) { const s = this.snakes.get(id); if (!s) return; if (Number.isFinite(a)) s.want = a; s.boost = !!boost; }
  remove(id) { const s = this.snakes.get(id); if (s) this.die(s, 0); }
  die(s, by) { // by: the snake it ran into; 0 for the wall
    this.snakes.delete(s.id); this.out.d.push([s.id, by]);
    const n = Math.min(110, Math.ceil(s.mass * .65 / 3)), step = s.trail.length / n;
    for (let i = 0; i < n; i++) { const p = s.trail[Math.floor(i * step)]; this.dot(p.x + rnd(-12, 12), p.y + rnd(-12, 12), 3, s.tint); }
  }

  tick() {
    this.k++; const all = [...this.snakes.values()];
    for (const s of all) {
      if (s.bot && (this.k + s.id) % 3 === 0) this.think(s, all);
      const r = radius(s.mass), most = (4.5 - (r - 17) * .065) * TICK, fast = s.fast = s.boost && s.mass > BOOST_MIN;
      s.a += Math.max(-most, Math.min(most, turnTo(s.a, s.want)));
      const step = (fast ? FAST : SPEED) * TICK; s.x += Math.cos(s.a) * step; s.y += Math.sin(s.a) * step;
      s.trail.push({ x: s.x, y: s.y });
      if (fast) { s.mass -= .2; if (this.k % 5 === 0) { const t = s.trail[0]; this.dot(t.x, t.y, 1, s.tint); } }
      trim(s.trail, bodyLength(s.mass));
    }
    // Mouths. Two snakes that meet head-on are both out.
    const dead = [];
    for (const s of all) {
      const r = radius(s.mass), mx = s.x + Math.cos(s.a) * r * .6, my = s.y + Math.sin(s.a) * r * .6;
      if (Math.max(Math.abs(s.x), Math.abs(s.y)) > HALF - r * .6) { dead.push([s, 0]); continue; }
      if (this.k - s.born < SHIELD) continue;
      for (const o of all) {
        if (o === s || this.k - o.born < SHIELD) continue;
        const reach = radius(o.mass) * .92 + r * .38, len = bodyLength(o.mass) + reach;
        if (Math.abs(o.x - mx) > len || Math.abs(o.y - my) > len) continue;
        if (o.trail.some(p => (p.x - mx) ** 2 + (p.y - my) ** 2 < reach * reach)) { dead.push([s, o.id]); break; }
      }
    }
    for (const [s, by] of dead) this.die(s, by);
    for (const s of this.snakes.values()) {
      const reach = radius(s.mass) * 1.2 + 10;
      for (const f of this.food.values()) if (Math.abs(f.x - s.x) < reach && Math.abs(f.y - s.y) < reach && Math.hypot(f.x - s.x, f.y - s.y) < reach) { s.mass += f.v; this.food.delete(f.id); this.out.e.push([f.id, s.id]); }
    }
    for (let i = 0; i < 5 && this.food.size < DOTS; i++) this.dot();
    if (--this.wait <= 0 && [...this.snakes.values()].filter(s => s.bot).length < this.fill(this.people)) { this.bot(); this.wait = 25; }

    const out = this.out; this.fresh(); out.k = this.k;
    out.s = [...this.snakes.values()].map(s => [s.id, r1(s.x), r1(s.y), Math.round(s.a * 100) / 100, Math.floor(s.mass), (s.fast ? 1 : 0) + (this.k - s.born < SHIELD ? 2 : 0)]);
    return out;
  }

  // The computer: heads for good food and turns away from bodies and walls, but does not always look.
  think(s, all) {
    if (Math.random() > s.care) return;
    const r = radius(s.mass), see = 95 + r * 3, close = [];
    for (const o of all) { if (o === s) continue; const len = bodyLength(o.mass) + see; if (Math.abs(o.x - s.x) > len || Math.abs(o.y - s.y) > len) continue; const w = radius(o.mass) + r + 6; for (let i = o.trail.length - 1; i >= 0; i -= 2) { const p = o.trail[i]; if (Math.hypot(p.x - s.x, p.y - s.y) < see + w) close.push([p.x, p.y, w * w]); } }
    const worth = f => { const d = Math.hypot(f.x - s.x, f.y - s.y), t = Math.abs(turnTo(s.a, Math.atan2(f.y - s.y, f.x - s.x))); return d < 95 && t > .9 ? 0 : f.v / (d + 70 + t * 60); };
    let goal = s.target && this.food.get(s.target.id) || null, top = goal ? worth(goal) * 1.3 : 0;
    const dots = [...this.food.values()]; for (let i = 0; i < 45 && dots.length; i++) { const f = dots[Math.floor(Math.random() * dots.length)], w = worth(f); if (w > top) { top = w; goal = f; } }
    s.target = goal; const to = goal ? Math.atan2(goal.y - s.y, goal.x - s.x) : s.a; let best = -1e9;
    for (const off of [0, .45, -.45, 1, -1, 1.6, -1.6, 2.4, -2.4, null]) {
      const a = off === null ? to : s.a + off; let score = -Math.abs(turnTo(a, to)) - Math.abs(turnTo(s.a, a)) * .15;
      for (const k of [.35, .7, 1]) {
        const x = s.x + Math.cos(a) * see * k, y = s.y + Math.sin(a) * see * k;
        if (Math.max(Math.abs(x), Math.abs(y)) > HALF - r) score -= 14 * (1.25 - k);
        if (close.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < p[2])) score -= 12 * (1.25 - k);
      }
      if (score > best) { best = score; s.want = a; }
    }
    s.boost = !!goal && goal.v > 2 && s.mass > 35 && best > -1;
  }

  describe(s) { return [s.id, s.name, s.face, s.tint, s.bot ? 1 : 0, Math.floor(s.mass), s.trail.flatMap(p => [Math.round(p.x), Math.round(p.y)])]; }
  state() { return { k: this.k, n: [...this.snakes.values()].map(s => this.describe(s)), f: [...this.food.values()].map(f => [f.id, f.x, f.y, f.c, f.v]) }; } // for someone who has just arrived
}
// Cuts a trail (newest point last) to the snake's length.
export function trim(trail, len) {
  let i = trail.length - 1; for (; i > 0 && len > 0; i--) len -= Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y);
  if (i > 0) trail.splice(0, i);
}
// Calls step 20 times a second, even when the computer's timer is a little late. Returns a function that stops it.
export function keepTime(step) {
  let next = performance.now();
  const t = setInterval(() => { const now = performance.now(); if (now - next > 1000) next = now; while (next <= now) { next += TICK * 1000; step(); } }, 10);
  return () => clearInterval(t);
}
