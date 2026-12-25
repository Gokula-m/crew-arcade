// Moon Hop: the ball bounces from tile to tile by itself, once per beat. The player only steers left and right.
// Distances ahead are measured in hops: the ball is at `pos`, tile i is at i, and landing happens when pos reaches i.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d');
  const ZONE = 24, EDGE = .9, PERFECT = .12, SLACK = .07, BALL = .13, BACK = 1.5; // BACK: how far the camera sits behind the ball
  const PERIODS = [.66, .59, .54, .5, .47, .445, .425]; // seconds per hop in each zone
  const ZONES = [ // tile and its side: changes as the music speeds up
    ['#6cc4f5', '#2f6f9f'], ['#ff9fb8', '#a84f6c'], ['#a5ec9a', '#3f8a48'], ['#ffc07a', '#b06a34'], ['#c3b1ff', '#6b57b4'], ['#8bf0e2', '#2f8a80']];
  let W, H, U, HZ, GY, state = 'menu', tiles, pos, x, aim, score, streak, bestRun, perfects, shield, period, fallV, fallY, fallT, parts, words, last = 0, keys = 0, paused = false, scene = Scenes.next(), played = false;

  const read = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let muted = !!read('moon-hop-muted');

  // ---------- the path ----------
  const zoneOf = i => Math.floor(i / ZONE);
  function addTile() {
    const i = tiles.length, z = zoneOf(i), before = tiles[i - 1], reach = Math.min(.95, .5 + z * .1);
    const t = { x: 0, w: Math.max(.27, .38 - z * .02), sway: 0, gold: null, lit: 0, used: false };
    if (i >= 4) {
      t.x = before.x + (Math.random() * 2 - 1) * reach;
      if (Math.abs(t.x) > EDGE) t.x = Math.sign(t.x) * EDGE - (t.x - Math.sign(t.x) * EDGE); // turn back at the edge
      t.x = Math.max(-EDGE, Math.min(EDGE, t.x));
    }
    if (z >= 3 && i % 3 === 0) t.sway = .2; // from the fourth zone some tiles drift
    if (i > 8 && i - (addTile.gold || 0) > 6 + Math.random() * 6 && !t.sway) {
      addTile.gold = i; const side = t.x > 0 ? -1 : 1; t.gold = { x: t.x + side * (t.w + .24), w: .15 };
    }
    tiles.push(t);
  }
  const tileX = (t, i) => t.x + (t.sway ? Math.sin(pos * 1.5 + i) * t.sway : 0);

  function reset() {
    tiles = []; addTile.gold = 0; for (let i = 0; i < 16; i++) addTile();
    pos = 0; x = aim = 0; score = streak = bestRun = perfects = 0; shield = false; period = PERIODS[0]; fallY = fallV = fallT = 0; parts = []; words = [];
  }
  function land(i) {
    const t = tiles[i], dx = Math.abs(x - tileX(t, i)), z = zoneOf(i);
    while (tiles.length < i + 16) addTile();
    let good = false;
    if (dx <= t.w + SLACK) {
      t.lit = 1; t.used = true;
      if (dx <= PERFECT) {
        good = true; streak++; perfects++; bestRun = Math.max(bestRun, streak);
        const n = streak >= 5 ? 3 : 2; score += n; say(streak >= 5 ? 'Perfect ×2' : 'Perfect', '+' + n, '#ffcb57'); spark(12, '#ffcb57');
        if (perfects % 10 === 0 && !shield) { shield = true; say('Shield ready', '', '#8fc4f5', -70); }
      } else { streak = 0; score++; say('', '+1', '#fff'); spark(6, ZONES[z % 6][0]); }
    } else if (t.gold && Math.abs(x - t.gold.x) <= t.gold.w + SLACK) {
      t.gold.lit = 1; good = true; score += 5; say('Gold', '+5', '#ffcb57'); spark(22, '#ffcb57');
    } else if (shield) { shield = false; streak = 0; say('Saved', '', '#8fc4f5'); spark(16, '#8fc4f5'); }
    else { state = 'fall'; tone(196, .5, 'sine', .16, 70); return; }
    if (i && i % ZONE === 0) { say('Faster', '', '#fff', -120); period = PERIODS[Math.min(z, PERIODS.length - 1)]; }
    music(i, good); hud();
  }

  // ---------- sound: an original tune, played one step per landing so it always matches the hops ----------
  let ac = null, out = null, hiss = null;
  const CHORDS = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
  const TUNE = [76, 72, 69, 72, 77, 76, 72, 69, 79, 76, 72, 76, 74, 71, 67, 71, 76, 79, 81, 79, 77, 81, 84, 81, 79, 84, 83, 79, 74, 79, 83, 86];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function audio() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ac.destination);
        hiss = ac.createBuffer(1, ac.sampleRate * .1, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      ac.resume();
    } catch (e) { ac = null; }
  }
  function tone(f, len, type, vol, slide, wait = 0) {
    if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .02);
  }
  function tick(wait, vol) {
    if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime + wait;
    s.buffer = hiss; f.type = 'highpass'; f.frequency.value = 7000; a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0001, t + .05); s.connect(f); f.connect(a); a.connect(out); s.start(t);
  }
  function music(i, good) {
    const c = CHORDS[Math.floor(i / 4) % 4], n = TUNE[i % 32], p = period;
    tone(120, .16, 'sine', .3, 45); tone(hz(n), .5, 'triangle', .2); tone(hz(n) * 2, .22, 'sine', good ? .09 : .025);
    if (i % 2 === 0) tone(hz(c[0]), p * 1.6, 'triangle', .2);
    for (let k = 1; k < 4; k++) tone(hz(c[k]), p * .5, 'sine', .055, 0, p * k / 4);
    tick(p / 2, .07); if (zoneOf(i) > 0) { tick(p / 4, .03); tick(p * .75, .03); }
  }
  const SOUND = on => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.500h3L10.500 4v12L6 12.500H3z' + (on ? 'M13 7a4 4 0 0 1 0 6M15 4.500a7.500 7.500 0 0 1 0 11" fill="none"' : 'M13.500 8l4 4m0-4-4 4" fill="none"') + ' stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function drawSound() { $('sound').innerHTML = SOUND(!muted); $('sound').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); }
  $('sound').onclick = () => { muted = !muted; write('moon-hop-muted', muted ? 1 : 0); if (out) out.gain.value = muted ? 0 : .8; drawSound(); $('sound').blur(); };

  // ---------- steering ----------
  let hold = null;
  addEventListener('pointerdown', e => { if (e.target.closest('button')) return; hold = { id: e.pointerId, x: e.clientX }; });
  addEventListener('pointermove', e => {
    if (state !== 'play' || paused) { if (hold) hold.x = e.clientX; return; }
    if (e.pointerType === 'mouse') aim += e.movementX / U; // a mouse steers without holding the button
    else if (hold && hold.id === e.pointerId) { aim += (e.clientX - hold.x) * 1.25 / U; hold.x = e.clientX; }
    aim = Math.max(-1.45, Math.min(1.45, aim));
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (hold && hold.id === e.pointerId) hold = null; });
  const dir = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  addEventListener('keydown', e => { if (dir[e.code]) { keys = dir[e.code]; e.preventDefault(); } if ((e.code === 'Enter' || e.code === 'Space') && !$('panel').hidden && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); $('go').click(); } });
  addEventListener('keyup', e => { if (dir[e.code] === keys) keys = 0; });

  // ---------- screens ----------
  function el(tag, text, cls) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function panel(items, button, action) {
    const b = el('button', button, 'btn main'); b.id = 'go'; b.type = 'button'; b.onclick = action; $('box').replaceChildren(...items, b); $('panel').hidden = false;
  }
  function start() { audio(); if (played) scene = Scenes.next(); played = true; reset(); state = 'play'; paused = false; $('panel').hidden = true; $('hud').hidden = false; land(0); }
  function menu() {
    const best = read('moon-hop-best');
    panel([el('h1', 'Moon Hop', 'title'), el('p', 'Slide left and right to steer the ball onto each tile. Land in the middle for more points. Gold tiles are worth five.')].concat(best ? el('p', 'Your best: ' + best) : []), 'Start', start);
  }
  function finish() {
    state = 'over'; const best = read('moon-hop-best'), hops = Math.floor(pos); if (score > best) write('moon-hop-best', score);
    const big = el('div', score); big.id = 'big'; const line = el('p', score > best ? '' : 'Your best: ' + best); if (score > best) line.append(el('b', 'New best'));
    panel([big, line, el('p', hops + ' hops, ' + bestRun + ' perfect in a row')], 'Play again', start); $('hud').hidden = true;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'play') { paused = true; if (ac) ac.suspend(); panel([el('h1', 'Paused', 'title')], 'Continue', () => { paused = false; audio(); $('panel').hidden = true; }); }
  });
  function hud() {
    $('score').textContent = score; $('shield').style.opacity = shield ? 1 : 0;
    const b = document.querySelector('#bar i'); b.style.width = Math.floor(pos) % ZONE / ZONE * 100 + '%'; b.style.background = ZONES[zoneOf(Math.floor(pos)) % 6][0];
  }
  function say(a, b, c, up = 0) { words.push({ a, b, c, up, t: 0, x }); }
  function spark(n, c) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 130; parts.push({ x: sx(x, 0), y: GY, vx: Math.cos(a) * v, vy: -Math.abs(Math.sin(a)) * v, t: 0, c, r: Math.random() * 6 }); } }

  // ---------- drawing ----------
  const near = d => BACK / (d + BACK); // size of things d hops ahead
  const bend = d => d > 0 ? Math.sin(pos * .045) * d * d * U * .022 : 0;
  const sx = (wx, d) => W / 2 + wx * U * near(d) + bend(d), sy = d => HZ + (GY - HZ) * near(d);
  function mix(a, b, k) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), u = p(a), v = p(b); return `rgb(${u.map((n, i) => Math.round(n + (v[i] - n) * k)).join()})`; }
  function slab(wx, w, d, top, side, alpha, lit) {
    const a = d + .28, b = Math.max(d - .5, -BACK + .16); if (a <= b) return;
    const p = [[wx - w, a], [wx + w, a], [wx + w, b], [wx - w, b]].map(([q, e]) => [sx(q, e), sy(e)]), th = U * .075 * near(b);
    g.globalAlpha = alpha; g.fillStyle = side; g.beginPath(); g.moveTo(...p[3]); g.lineTo(...p[2]); g.lineTo(p[2][0], p[2][1] + th); g.lineTo(p[3][0], p[3][1] + th); g.fill();
    g.fillStyle = lit > 0 ? mix(top, '#ffffff', lit * .75) : top; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill();
    if (w > .2) { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); [[wx - PERFECT, a - .06], [wx + PERFECT, a - .06], [wx + PERFECT, b], [wx - PERFECT, b]].forEach(([q, e]) => g.lineTo(sx(q, e), sy(e))); g.fill(); } // the middle strip scores Perfect
    g.globalAlpha = 1;
  }
  function draw(time) {
    Scenes.draw(g, scene, { x: 0, y: 0, w: W, h: H, hor: HZ }, time);
    const floor = g.createLinearGradient(0, HZ, 0, H); floor.addColorStop(0, 'rgba(22,16,46,.12)'); floor.addColorStop(.35, 'rgba(22,16,46,.5)'); floor.addColorStop(1, 'rgba(22,16,46,.62)'); g.fillStyle = floor; g.fillRect(0, HZ, W, H - HZ); // darker ground, so the tiles stand out
    const light = ['#ffcb57', '#ff8fa6', '#69d2c7', '#f4f5fb'];
    // small lanterns on both sides give a feeling of speed
    for (let i = Math.floor(pos) + 11; i > pos - 1.2; i -= .5) { const d = i - pos, s = near(d), r = U * .03 * s; g.globalAlpha = Math.min(1, (11 - d) / 3) * .85; g.fillStyle = light[Math.round(i * 2) % 4]; for (const q of [-1.95, 1.95]) { g.beginPath(); g.arc(sx(q, d), sy(d) - r * 3, r, 0, 7); g.fill(); } } g.globalAlpha = 1;

    const from = Math.max(0, Math.floor(pos) - 1), to = Math.min(tiles.length - 1, Math.floor(pos) + 11);
    for (let i = to; i >= from; i--) {
      const t = tiles[i], d = i - pos, c = ZONES[zoneOf(i) % 6], fade = Math.min(1, (11 - d) / 2) * (d < 0 ? Math.max(0, 1 + d * 1.15) : 1);
      if (fade <= 0) continue;
      if (t.gold) slab(t.gold.x, t.gold.w, d, '#ffcb57', '#b5862a', fade, t.gold.lit || 0);
      slab(tileX(t, i), t.w, d, c[0], c[1], fade, t.lit);
    }
    const f = pos % 1, up = state === 'play' || state === 'menu' ? 4 * f * (1 - f) * U * .62 : 0, r = U * BALL, bx = sx(x, 0), by = GY - up - r + fallY;
    if (state !== 'fall' && state !== 'over') { g.fillStyle = 'rgba(12,13,32,.35)'; g.beginPath(); g.ellipse(bx, GY, r * (1 - up / U * .5), r * .28, 0, 0, 7); g.fill(); }
    if (by < H + 60) {
      const sq = state === 'play' ? Math.max(0, 1 - Math.min(f, 1 - f) * 9) * .16 : 0;
      g.save(); g.translate(bx, by + r); g.scale(1 + sq, 1 - sq); g.translate(0, -r);
      const q = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); q.addColorStop(0, '#ffc09f'); q.addColorStop(.5, '#ff8a5c'); q.addColorStop(1, '#e2653c'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      const ex = r * .34, look = Math.max(-1, Math.min(1, (aim - x) * 6)) * r * .1;
      for (const d of [-ex, ex]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(d + look, -r * .12, r * .23, r * .27, 0, 0, 7); g.fill(); g.fillStyle = '#241420'; g.beginPath(); g.arc(d + look * 1.7, -r * .1, r * .13, 0, 7); g.fill(); }
      g.strokeStyle = '#7a1c22'; g.lineWidth = Math.max(1.5, r * .1); g.lineCap = 'round'; g.beginPath(); g.arc(look, r * .2, r * .24, .3, 2.84); g.stroke();
      if (shield) { g.strokeStyle = 'rgba(143,196,245,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 1.35, 0, 7); g.stroke(); }
      g.restore();
    }
    for (const p of parts) { g.globalAlpha = 1 - p.t / .7; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.r + p.t * 6); g.fillRect(-2.5, -1.5, 5, 3); g.restore(); }
    g.textAlign = 'center'; g.shadowColor = 'rgba(20,12,40,.8)'; g.shadowBlur = 8;
    for (const w of words) {
      const e = w.t / .9, y = GY - U * 1.08 + w.up * U / 140 - e * U * .22, s = Math.max(15, U * .15); g.globalAlpha = Math.min(1, (1 - e) * 2);
      const at = Math.max(s * 3, Math.min(W - s * 3, sx(w.x, 0))); g.fillStyle = w.c; g.font = `800 ${s}px Figtree, sans-serif`; if (w.a) g.fillText(w.a, w.up ? W / 2 : at, y); if (w.b) { g.fillStyle = '#fff'; g.font = `700 ${s * .85}px Figtree, sans-serif`; g.fillText(w.b, at, y + s); }
    }
    g.globalAlpha = 1; g.shadowBlur = 0;
  }

  // ---------- loop ----------
  function step(dt) {
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; } parts = parts.filter(p => p.t < .7);
    for (const w of words) w.t += dt; words = words.filter(w => w.t < .9);
    for (const t of tiles) { if (t.lit) t.lit = Math.max(0, t.lit - dt * 2.2); if (t.gold && t.gold.lit) t.gold.lit = Math.max(0, t.gold.lit - dt * 2.2); }
    if (state === 'menu') pos = (pos + dt / .8) % 1;
    else if (state === 'play') {
      aim = Math.max(-1.45, Math.min(1.45, aim + keys * dt * 2.6)); x += (aim - x) * Math.min(1, dt * 28);
      const was = Math.floor(pos); pos += dt / period; if (Math.floor(pos) > was) land(Math.floor(pos));
    } else if (state === 'fall') { fallT += dt; fallV += U * 9 * dt; fallY += fallV * dt; if (fallT > .95) finish(); }
  }
  function resize() {
    const r = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
    U = Math.min(W * .37, H * .3); HZ = H * .33; GY = H * .68;
  }
  addEventListener('resize', resize); if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
  function frame(now) { const dt = Math.min(.04, (now - last) / 1000); last = now; if (!paused && W) { step(dt); draw(now / 1000); } requestAnimationFrame(frame); }
  resize(); reset(); drawSound(); menu(); requestAnimationFrame(frame);
})();
