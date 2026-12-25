import { Arena, TICK, HALF, radius, bodyLength, turnTo, trim, keepTime } from './engine.js';
import { $, el, store, myName, picked, SERVER, loadClient, roomButtons } from '../../room.js';

const COLORS = ['#22b3ac', '#e09c1c', '#ee6f9f', '#5aa637', '#8f6ff0', '#ef7043', '#3d8fe8', '#c9cde0']; // snakes, by the background colour a player picked
const DOTS = ['#1f8fe0', '#f2c21a', '#ff6d9d', '#55b51e', '#a585ff', '#e2502f', '#2fd0c4', '#f5e9a0'];
const scenes = window.Scenes, menuScene = scenes.page(.95), cv = $('arena'), g = cv.getContext('2d'), map = $('map').getContext('2d');
let hinted = false;
let link = null, me = 0, world = null, queue = [], scene = 0, floor = null, props = [], best = +store.get('snake-best') || 0;
let W = 0, H = 0, dpr = 1, zoom = 1, cam = { x: 0, y: 0 }, last = 0, playK = 0, lag = 1.6, aim = null, boosting = false, sentAt = 0, sentA = null, sentB = false, kills = 0, place = 1, myMass = 0, sparks = [], over = false, tag = 0;
const mix = (a, b, k) => 'rgb(' + [1, 3, 5].map(i => { const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16); return Math.round(p + (q - p) * k); }) + ')';

// ---------- sound ----------
let ac = null, muted = !!+store.get('snake-muted'), pitch = 0, ateAt = 0;
function tone(f, len, type, vol, slide = 0) {
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch (e) {}
}
function drawSound() { $('sound').innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.500h3L10.500 4v12L6 12.500H3z"/><path d="' + (muted ? 'M13 8l4 4M17 8l-4 4' : 'M13 7a4 4 0 0 1 0 6M15 4.500a7.500 7.500 0 0 1 0 11') + '" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" fill="none"/></svg>'; $('sound').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); }
$('sound').onclick = () => { muted = !muted; store.set('snake-muted', muted ? 1 : 0); drawSound(); $('sound').blur(); }; drawSound();

// ---------- getting in and out ----------
document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => { if (e.target.dataset.v) seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); }));
const note = t => { $('menuNote').textContent = t; };
function show(screen) { $('menu').hidden = screen !== 'menu'; $('over').hidden = screen !== 'over'; $('game').hidden = cv.hidden = screen === 'menu'; $('scene').hidden = screen !== 'menu'; }
function begin(id, state, code, l) {
  link = l; world = { k: state.k, snakes: new Map(), food: new Map() }; queue = queue.filter(s => s.k > state.k); playK = state.k;
  state.n.forEach(join); state.f.forEach(grow); note('');
  $('roomBar').hidden = !code; $('roomCode').textContent = code; born(id);
}
function born(id) {
  me = id; over = false; aim = null; boosting = false; sentA = null; sentB = false; kills = 0; myMass = 0; sparks = []; scene = scenes.next(); paintFloor(); fit();
  const s = world.snakes.get(id); if (s) cam = { ...s.trail.at(-1) }; $('feed').className = 'off'; $('mass').textContent = ''; show('game');
  if (!hinted) { hinted = true; say(matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to steer. Hold the bolt to go faster.' : 'Point to steer. Hold the mouse button to go faster.', 4500); }
}
function leave(why = '') { if (link) link.leave(); link = world = null; me = 0; queue = []; clearTimeout(tag); menuScene.change(); show('menu'); note(why); $('open').disabled = $('create').disabled = $('join').disabled = false; }
$('exit').onclick = $('overLeave').onclick = () => leave();
$('again').onclick = () => { if (link) { $('again').disabled = true; link.again(id => { $('again').disabled = false; if (id) born(id); }); } };

async function online(how, code) {
  if (link) return;
  $('open').disabled = $('create').disabled = $('join').disabled = true; note('Connecting…');
  const fail = t => { if (sock) sock.disconnect(); note(t); $('open').disabled = $('create').disabled = $('join').disabled = false; }, down = 'Can’t reach the game server. Try again in a moment.'; let sock = null;
  try { await loadClient(); } catch (e) { return fail(down); }
  sock = window.io(SERVER + '/snake', { transports: ['websocket', 'polling'], reconnection: false }); queue = [];
  const ask = (event, data) => new Promise(ok => sock.timeout(10000).emit(event, data, (err, r) => ok(err ? { ok: false, error: down } : r)));
  sock.on('snap', s => queue.push(s));
  const r = await Promise.race([ask('enter', { how, code, name: myName(), bots: picked($('bots')) === 'on', ...window.Faces.mine() }), new Promise(ok => sock.on('connect_error', () => ok({ ok: false, error: down })))]);
  if (!r.ok) return fail(r.error || down);
  const bye = () => sock.disconnect(); addEventListener('pagehide', bye); lag = 1.6;
  const l = { go: (a, b) => sock.emit('go', { a, b }), again: async done => { const n = await ask('again', {}); done(n.ok && n.id); }, leave() { removeEventListener('pagehide', bye); sock.off(); sock.disconnect(); } };
  sock.on('disconnect', () => { if (link === l) leave('The connection was lost, so your snake is gone. Play again to rejoin.'); });
  begin(r.id, r.state, r.code, l);
}
$('open').onclick = () => online('open');
$('solo').onclick = () => {
  if (link) return;
  const arena = new Arena(() => 9), who = { name: myName(), ...window.Faces.mine() }; arena.people = 1; let id = arena.add(who); queue = []; lag = 1.1;
  const state = arena.state(); arena.fresh();
  const stop = keepTime(() => { if (!document.hidden) queue.push(arena.tick()); });
  begin(id, state, '', { go: (a, b) => arena.steer(id, a, b), again: done => done(id = arena.add(who)), leave: stop });
};
if (!SERVER) { $('open').hidden = true; $('solo').classList.add('main'); }

// ---------- what the arena tells us ----------
function join([id, name, face, tint, bot, mass, t]) {
  if (world.snakes.has(id)) return; const trail = []; for (let i = 0; i < t.length; i += 2) trail.push({ x: t[i], y: t[i + 1] });
  world.snakes.set(id, { id, name, face, tint, bot, mass, size: mass, trail, a: 0, flags: 2, color: COLORS[tint % 8] });
}
function grow([id, x, y, c, v]) { world.food.set(id, { x, y, c, v, t: Math.random() * 6 }); }
const nameOf = id => id === me ? 'You' : (world.snakes.get(id) || {}).name;
function apply(s) {
  world.k = s.k; s.n.forEach(join); s.f.forEach(grow);
  for (const [id, by] of s.d) { // before the moves, while both names are still known
    const z = world.snakes.get(id); if (!z) continue;
    z.trail.forEach((p, i) => { if (i % 3 === 0) spark(p.x, p.y, z.color, 5); });
    if (by === me && id !== me && !over) { kills++; say('You knocked out ' + z.name + '!'); tone(520, .25, 'triangle', .2, 1040); }
    else if (id !== me && by && !z.bot) say(z.name + ' ran into ' + (nameOf(by) || 'a snake'));
    if (id === me) out(by ? 'Your mouth touched ' + (nameOf(by) || 'another snake') + '.' : 'You hit the wall.');
  }
  s.d.forEach(([id]) => world.snakes.delete(id));
  for (const [id, x, y, a, mass, flags] of s.s) { const z = world.snakes.get(id); if (!z) continue; z.trail.push({ x, y }); Object.assign(z, { a, mass, flags }); trim(z.trail, bodyLength(mass) + 60); }
  for (const [id, by] of s.e) {
    const f = world.food.get(id); if (!f) continue; world.food.delete(id); const z = world.snakes.get(by); if (z && near(f)) sparks.push({ x: f.x, y: f.y, r: 5 + f.v * 2, c: DOTS[f.c], to: z, t: 0, life: .14 });
    if (by === me) { const now = performance.now(); pitch = now - ateAt < 700 ? Math.min(14, pitch + 1) : 0; if (now - ateAt > 45) tone(380 * 2 ** (pitch / 12), .08, 'sine', .14); ateAt = now; }
  }
  const mine = world.snakes.get(me); if (mine) { myMass = mine.mass; place = 1 + [...world.snakes.values()].filter(z => z.mass > myMass).length; }
}
function say(t, ms = 2200) { $('feed').textContent = t; $('feed').className = ''; clearTimeout(tag); tag = setTimeout(() => { $('feed').className = 'off'; }, ms); }
function out(why) {
  over = true; tone(260, .5, 'sawtooth', .18, 60); if (navigator.vibrate) navigator.vibrate(120);
  const record = myMass > best; if (record) { best = myMass; store.set('snake-best', best); }
  $('why').textContent = why + (record ? ' That’s your longest snake yet!' : ''); $('sMass').textContent = myMass; $('sKills').textContent = kills; $('sPlace').textContent = '#' + place;
  const l = link; setTimeout(() => { if (link === l && over) { ranks(); show('over'); } }, 900);
}
const biggest = () => [...world.snakes.values()].sort((a, b) => b.mass - a.mass);
function ranks() {
  $('ranks').replaceChildren(...biggest().slice(0, 5).map(z => { const li = el('li'), i = el('i', 'face small'); i.append(window.Faces.pic(z)); li.append(i, el('b', '', z.name), el('span', '', z.bot ? 'computer' : ''), el('em', '', z.mass)); return li; }));
}
function board() {
  const all = biggest(), people = all.filter(z => !z.bot).length, row = (z, i) => { const li = el('li', z.id === me ? 'me' : z.bot ? '' : 'person'), d = el('i'); d.style.background = z.color; li.append(d, el('span', '', (i + 1) + '. ' + (z.id === me ? 'You' : z.name)), el('b', '', z.mass)); return li; };
  $('crowd').textContent = people + (people === 1 ? ' person' : ' people') + (all.length > people ? ', ' + (all.length - people) + ' computer' : '');
  const rows = all.slice(0, H < 460 ? 3 : 5).map(row), at = all.findIndex(z => z.id === me); if (at >= rows.length) rows.push(row(all[at], at));
  $('tops').replaceChildren(...rows); if (!over) { $('mass').textContent = myMass; $('boost').classList.toggle('empty', myMass < 15); }
  const m = p => (p + HALF) / (2 * HALF) * 156 + 6; map.clearRect(0, 0, 168, 168);
  for (const z of all) { const p = z.trail.at(-1); map.fillStyle = z.id === me ? '#fff' : z.color; map.globalAlpha = z.id === me ? 1 : .8; map.beginPath(); map.arc(m(p.x), m(p.y), z.id === me ? 6 : 3 + radius(z.mass) / 14, 0, 7); map.fill(); }
}
setInterval(() => { if (world && world.snakes.size) board(); }, 400);

// ---------- steering ----------
let stick = null; const keys = new Set();
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') { boosting = true; aimAt(e); return; }
  if (!stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY }; cv.setPointerCapture(e.pointerId); }
});
function aimAt(e) { const s = world && world.snakes.get(me); if (!s) return; const dx = e.clientX - W / 2, dy = e.clientY - H / 2; if (Math.hypot(dx, dy) > 12) aim = Math.atan2(dy, dx); }
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') return aimAt(e);
  if (!stick || e.pointerId !== stick.id) return;
  stick.px = e.clientX; stick.py = e.clientY; const dx = stick.px - stick.x, dy = stick.py - stick.y, d = Math.hypot(dx, dy);
  if (d > 8) aim = Math.atan2(dy, dx);
  if (d > 46) { stick.x += dx * (1 - 46 / d); stick.y += dy * (1 - 46 / d); } // the stick follows the thumb
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'mouse') boosting = keys.has('Space'); else if (stick && e.pointerId === stick.id) stick = null; });
for (const [t, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['lostpointercapture', false]]) $('boost').addEventListener(t, e => { if (on) { e.preventDefault(); $('boost').setPointerCapture(e.pointerId); } boosting = on; });
const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
for (const t of ['keydown', 'keyup']) addEventListener(t, e => {
  if (!world || over || !(DIR[e.code] || e.code === 'Space')) return;
  e.preventDefault(); t === 'keydown' ? keys.add(e.code) : keys.delete(e.code); if (e.code === 'Space') { boosting = t === 'keydown'; return; }
  let x = 0, y = 0; for (const k of keys) if (DIR[k]) { x += DIR[k][0]; y += DIR[k][1]; } if (x || y) aim = Math.atan2(y, x);
});
addEventListener('blur', () => { keys.clear(); boosting = false; stick = null; });

// ---------- drawing ----------
function fit() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
addEventListener('resize', fit); cv.addEventListener('contextmenu', e => e.preventDefault());
const near = p => Math.abs(p.x - cam.x) < W / zoom / 2 + 60 && Math.abs(p.y - cam.y) < H / zoom / 2 + 60;
function spark(x, y, c, r) { if (near({ x, y }) && sparks.length < 160) { const a = Math.random() * 7, v = 40 + Math.random() * 160; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, c, t: 0, life: .6 }); } }
function paintFloor() { // dark tiles in the colours of this round's place, with its characters sleeping under the glass
  const L = scenes.LIST[scene], base = mix(L.floor[0], '#0d0e16', .8), c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 192;
  q.fillStyle = mix(L.floor[1], '#08090f', .86); q.fillRect(0, 0, 192, 192); q.fillStyle = base; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { q.beginPath(); q.roundRect(x * 48 + 2, y * 48 + 2, 44, 44, 7); q.fill(); }
  floor = { tile: g.createPattern(c, 'repeat'), edge: L.sky[1], out: mix(L.sky[1], '#0d0e16', .55) };
  const names = [...new Set([...L.crowd, ...L.air].map(p => p[0]))], N = 5, gap = 2 * HALF / N; props = [];
  const pic = names.map(n => { const k = document.createElement('canvas'); k.width = k.height = 260; const kg = k.getContext('2d'); scenes.put(kg, n, 130, 240, 200); return k; });
  for (let i = 0; i < N * N; i++) props.push({ x: -HALF + (i % N + .3 + Math.random() * .4) * gap, y: -HALF + (Math.floor(i / N) + .3 + Math.random() * .4) * gap, s: 230, pic: pic[i % pic.length], in: true });
  for (let i = -3; i <= 3; i++) for (const [x, y] of [[i * 480, -HALF - 170], [i * 480, HALF + 170], [-HALF - 170, i * 480], [HALF + 170, i * 480]]) props.push({ x, y, s: 250, pic: pic[Math.abs(i * 5 + Math.round(x + y)) % pic.length] });
}
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function snake(z, f, t) {
  const from = z.trail.at(-1), to = f && f.get(z.id), k = to ? playK - world.k : 0; z.size += (z.mass - z.size) * .15;
  const hx = to ? from.x + (to[1] - from.x) * k : from.x, hy = to ? from.y + (to[2] - from.y) * k : from.y, a = z.a + (to ? turnTo(z.a, to[3]) * k : 0), r = radius(z.size), gap = r * .98;
  z.hx = hx; z.hy = hy; z.r = r;
  const pts = []; let left = bodyLength(z.size), need = gap, x = hx, y = hy, i = z.trail.length - 1; // beads along the path, from the head back
  while (i >= 0 && left > 0) { const p = z.trail[i], d = Math.hypot(p.x - x, p.y - y); if (d < need) { need -= d; left -= d; x = p.x; y = p.y; i--; } else { x += (p.x - x) * need / d; y += (p.y - y) * need / d; left -= need; need = gap; if (near({ x, y })) pts.push(x, y); } }
  g.globalAlpha = z.flags & 2 ? .55 + .3 * Math.sin(t * 14) : 1;
  z.dark = z.dark || mix(z.color, '#000000', .22); z.edge = z.edge || mix(z.color, '#000000', .06);
  if (z.flags & 1) for (let j = pts.length - 2; j >= 0; j -= 4) disc(pts[j], pts[j + 1], r * 1.28, 'rgba(255,255,255,.13)');
  for (let j = pts.length - 2; j >= 0; j -= 2) { disc(pts[j], pts[j + 1], r, z.edge); disc(pts[j], pts[j + 1], r * .7, z.dark); }
  if (near({ x: hx, y: hy })) {
    disc(hx, hy, r * 1.06, z.color); const look = z.id === me && aim !== null ? a + Math.max(-.7, Math.min(.7, turnTo(a, aim))) : a; // our own eyes react at once
    for (const s of [-1, 1]) { const ex = hx + Math.cos(a) * r * .42 - Math.sin(a) * s * r * .6, ey = hy + Math.sin(a) * r * .42 + Math.cos(a) * s * r * .6; disc(ex, ey, r * .54, '#fff'); disc(ex + Math.cos(look) * r * .1, ey + Math.sin(look) * r * .1, r * .36, '#17161f'); disc(ex + Math.cos(look) * r * .1 - r * .12, ey + Math.sin(look) * r * .1 - r * .13, r * .13, '#fff'); }
  }
  g.globalAlpha = 1;
}
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ts - last) / 1000); last = ts; if (!world || cv.hidden) return;
  const t = ts / 1000;
  if (queue.length) { // play slightly behind the newest news, so movement stays smooth when it arrives unevenly
    const goal = queue.at(-1).k - lag + .5; playK += dt / TICK; const off = goal - playK; playK = Math.abs(off) > 8 ? goal : playK + off * Math.min(1, dt * 2.5);
    while (queue.length && queue[0].k <= playK) { const s = queue.shift(); if (s.k > world.k) apply(s); if (!world) return; }
  }
  if (!queue.length || playK < world.k) playK = world.k;
  const f = queue[0] && (queue[0].at = queue[0].at || new Map(queue[0].s.map(s => [s[0], s]))), mine = world.snakes.get(me);
  if (mine && !over && (aim !== sentA || boosting !== sentB) && ts - sentAt > 45) { link.go(aim, boosting); sentA = aim; sentB = boosting; sentAt = ts; }
  const base = Math.sqrt(W * H) / (450 + (mine ? radius(mine.size) : 20) * 13); zoom += (base - zoom) * (zoom === 1 ? 1 : .05);
  if (mine) { const p = mine.trail.at(-1), n = f && f.get(me), k = n ? playK - world.k : 0; cam = { x: n ? p.x + (n[1] - p.x) * k : p.x, y: n ? p.y + (n[2] - p.y) * k : p.y }; }

  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = floor.out; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-cam.x, -cam.y);
  g.fillStyle = floor.tile; g.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  for (const p of props) if (Math.abs(p.x - cam.x) < W / zoom / 2 + p.s && Math.abs(p.y - cam.y) < H / zoom / 2 + p.s) { g.globalAlpha = p.in ? .13 : 1; const bob = p.in ? 0 : Math.abs(Math.sin(t * 2.4 + p.x)) * 14; g.drawImage(p.pic, p.x - p.s / 2, p.y - p.s / 2 - bob, p.s, p.s); } g.globalAlpha = 1;
  g.strokeStyle = 'rgba(255,95,95,.28)'; g.lineWidth = 34; g.strokeRect(-HALF, -HALF, 2 * HALF, 2 * HALF); g.strokeStyle = '#ff6b6b'; g.lineWidth = 9; g.strokeRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  for (const d of world.food.values()) if (near(d)) { const r = (3.5 + d.v * 2.2) * (1 + .12 * Math.sin(t * 4 + d.t)); if (d.v > 1) { g.globalAlpha = .22; disc(d.x, d.y, r * 1.7, DOTS[d.c]); g.globalAlpha = 1; } disc(d.x, d.y, r, DOTS[d.c]); disc(d.x - r * .3, d.y - r * .32, r * .28, 'rgba(255,255,255,.6)'); }
  const list = [...world.snakes.values()].sort((a, b) => a.mass - b.mass); for (const z of list) snake(z, f, t);
  sparks = sparks.filter(s => (s.t += dt) < s.life); for (const s of sparks) { const q = s.t / s.life; if (s.to) disc(s.x + (s.to.hx - s.x) * q, s.y + (s.to.hy - s.y) * q, s.r * (1 - q * .5), s.c); else { g.globalAlpha = 1 - q; disc(s.x + s.vx * s.t, s.y + s.vy * s.t, s.r * (1 - q), s.c); g.globalAlpha = 1; } }
  g.font = '700 ' + Math.max(13, 12 / zoom) + 'px Figtree, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(13,14,22,.7)';
  for (const z of list) if (z.id !== me && near({ x: z.hx, y: z.hy })) { g.strokeText(z.name, z.hx, z.hy - z.r - 12); g.fillStyle = z.bot ? '#c3c5d8' : '#fff'; g.fillText(z.name, z.hx, z.hy - z.r - 12); }
  if (stick && !over) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = .25; disc(stick.x, stick.y, 46, '#fff'); g.globalAlpha = .6; disc(stick.px, stick.py, 20, '#fff'); g.globalAlpha = 1; }
}
requestAnimationFrame(frame);
roomButtons('Snake Battle', online);
