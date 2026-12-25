// The players' characters, the picker, and the podium shown when a game ends. Used by the lobby, both bingo games and Slapstorm.
//   Faces.svg(face, tint)       one character as SVG text; without a tint there is no background
//   Faces.mine()                { face, tint } this player picked
//   Faces.chooser(box, done)    fills box with every character and background colour
//   Faces.button(btn)           shows the player's character on a button that opens the picker
//   Faces.podium(box, rows)     1st, 2nd, 3rd and the room's running score
(function () {
  'use strict';
  const TINTS = ['#6cc4f5', '#ffcb57', '#f58fb4', '#7fd69a', '#a98bf5', '#ff9b7a', '#5fd0c5', '#c9cde0'];
  const INK = '#2a2035', PLACE = ['1st', '2nd', '3rd', '4th', '5th'];
  let used = 0, defs = '', uid = '';
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => { const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16); return Math.round(p + (q - p) * k).toString(16).padStart(2, '0'); }).join('');
  function paint(c) { // a soft 3D shade of one colour
    const id = uid + c.slice(1);
    if (!defs.includes('"' + id + '"')) defs += `<radialGradient id="${id}" cx=".36" cy=".28" r=".85"><stop stop-color="${mix(c, '#ffffff', .45)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, '#2a1040', .38)}"/></radialGradient>`;
    return `url(#${id})`;
  }
  const O = (x, y, rx, ry, c, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint(c)}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`;
  const two = (x, y, rx, ry, c, turn = 0) => O(50 - x, y, rx, ry, c, -turn) + O(50 + x, y, rx, ry, c, turn);
  const P = (d, c) => `<path d="${d}" fill="${paint(c)}"/>`;
  const flat = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const L = (d, c = INK, w = 3) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const head = (c, rx = 32, ry = 32) => O(50, 54, rx, ry, c);
  // Every character has its eyes at (39, 50) and (61, 50), so Slapstorm's black eyes and tears land in the right place.
  const dots = (r = 4.6) => [39, 61].map(x => `<ellipse cx="${x}" cy="50" rx="${r}" ry="${r * 1.2}" fill="${INK}"/><circle cx="${x + r * .35}" cy="${50 - r * .45}" r="${r * .38}" fill="#fff"/>`).join('');
  const goggle = (r = 9) => [39, 61].map((x, i) => `<circle cx="${x}" cy="50" r="${r}" fill="#fff"/><circle cx="${x + (i ? -2 : 2)}" cy="51" r="${r * .5}" fill="${INK}"/><circle cx="${x + (i ? -1 : 3)}" cy="49" r="${r * .17}" fill="#fff"/>`).join('');
  const smile = (y = 67, w = 9) => L(`M${50 - w} ${y}q${w} ${w * .9} ${w * 2} 0`);
  const grin = (y = 63, w = 13) => flat(`M${50 - w} ${y}h${w * 2}c0 ${w * 1.5}-${w * 2} ${w * 1.5}-${w * 2} 0z`, '#7a2338') + flat(`M${50 - w + 2} ${y}h${w * 2 - 4}v4h-${w * 2 - 4}z`, '#fff') + `<ellipse cx="50" cy="${y + w * .85}" rx="${w * .48}" ry="${w * .22}" fill="#ff7d92"/>`;
  const blush = c => `<g fill="${c}" opacity=".5"><ellipse cx="29" cy="61" rx="5.500" ry="3.500"/><ellipse cx="71" cy="61" rx="5.500" ry="3.500"/></g>`;
  const YEL = '#ffc93c';

  // name, main colour (also Slapstorm's arms), drawing
  const LIST = [
    ['Chicken', '#fff3df', () => O(39, 20, 7, 9, '#e8453c', -20) + O(50, 16, 8, 11, '#e8453c') + O(61, 20, 7, 9, '#e8453c', 20) + head('#fff3df') + O(50, 79, 6, 9, '#e8453c') + goggle() + P('M38 63q12-10 24 0-5 12-12 12t-12-12z', '#ff9d2e') + L('M40 64q10 5 20 0', '#b3590f', 2)],
    ['Dog', '#d99a5b', () => head('#d99a5b') + O(50, 68, 17, 14, '#fff0dc') + O(61, 48, 11, 13, '#fff0dc') + two(31, 50, 9, 21, '#8a5230', -14) + dots() + O(50, 62, 6.500, 4.500, '#3a2a35') + L('M50 66v4M42 71q4 4 8 0q4 4 8 0', INK, 2.500) + P('M46 74h9v6q-4.500 7-9 0z', '#ff7d92')],
    ['Cat', '#f0a04b', () => P('M20 48 19 15 44 27zM80 48 81 15 56 27z', '#f0a04b') + flat('M24 34 23 22 34 28zM76 34 77 22 66 28z', '#ffb9c4') + head('#f0a04b') + L('M50 24v11M41 26l2 8M59 26l-2 8', '#b9652a', 3.500) + dots(5) + P('M46 60h8l-4 5z', '#ff7d92') + L('M41 67q4.500 4 9-1q4.500 5 9 1', INK, 2.500) + L('M10 58l17 3M10 68l17-1M90 58l-17 3M90 68l-17-1', '#fff', 1.800)],
    ['Cow', '#fff7ee', () => P('M27 30Q14 24 19 10q5 11 16 14zM73 30q13-6 8-20-5 11-16 14z', '#e8cfa0') + two(36, 42, 13, 7, '#fff7ee', 14) + head('#fff7ee') + flat('M52 24q22 0 27 20-3 17-17 17-14-3-10-18z', '#4a3b4d') + `<circle cx="61" cy="50" r="7.500" fill="#fff"/>` + dots() + O(50, 73, 20, 12, '#ffb0bb') + two(8, 71, 2.600, 3.600, '#a5505f') + L('M43 79q7 4 14 0', '#a5505f', 2.300)],
    ['Pig', '#ff9db3', () => P('M21 42 17 17 42 27zM79 42 83 17 58 27z', '#f57f9b') + head('#ff9db3') + dots() + O(50, 65, 13, 9.500, '#f57f9b') + two(5, 65, 2.500, 4, '#9c3553') + smile(77, 6) + blush('#ff5f86')],
    ['Penguin', '#35456b', () => O(50, 20, 5, 9, '#35456b', 14) + head('#35456b', 33, 33) + O(40, 56, 16, 20, '#ffffff') + O(60, 56, 16, 20, '#ffffff') + dots() + P('M39 60q11-7 22 0-5 9-11 9t-11-9z', '#ffab33') + blush('#ff8fa6')],
    ['Monkey', '#8f5b3c', () => two(33, 50, 11, 12, '#8f5b3c') + two(33, 50, 6.500, 7.500, '#f3c49a') + head('#8f5b3c') + O(40, 50, 14, 15, '#f3c49a') + O(60, 50, 14, 15, '#f3c49a') + O(50, 68, 21, 15, '#f3c49a') + dots() + two(3.500, 60, 1.500, 2, '#6b3a25') + grin(67, 11)],
    ['Frog', '#6cc24a', () => two(17, 28, 13, 13, '#6cc24a') + head('#6cc24a', 35, 29) + [33, 67].map((x, i) => `<circle cx="${x}" cy="28" r="9" fill="#fff"/><circle cx="${x + (i ? -2 : 2)}" cy="29" r="4.600" fill="${INK}"/>`).join('') + L('M25 60q25 22 50 0', '#24551c', 3.500) + flat('M55 69h9v8q-4.500 6-9 0z', '#ff7d92') + two(4, 51, 1.500, 2, '#24551c')],
    ['T-rex', '#4fb58a', () => P('M32 27l5-14 8 11 6-14 6 14 9-10 3 14z', '#ffa63d') + head('#4fb58a', 33, 31) + O(50, 69, 25, 16, '#74d3a8') + goggle(8.500) + two(6, 61, 1.800, 2.400, '#1f6148') + flat('M30 69q20 9 40 0-3 14-20 14t-20-14z', '#7a2338') + flat('M34 71l4 7 4-5zM46 73.500l4 7 4-7zM58 73l4 5 4-7z', '#fff') + L('M31 38l13 5M69 38l-13 5', '#1f6148', 3.500)],
    ['Panda', '#fbfaf5', () => two(24, 27, 11, 11, '#37304a') + head('#fbfaf5') + two(12, 51, 9, 11, '#37304a', 25) + [39, 61].map(x => `<circle cx="${x}" cy="50" r="4.600" fill="#fff"/><circle cx="${x}" cy="50.500" r="2.900" fill="${INK}"/>`).join('') + O(50, 63, 5, 3.500, '#37304a') + smile(68, 6) + blush('#ff8fa6')],
    ['Lion', '#ffbf57', () => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return O(+(50 + Math.cos(a) * 31).toFixed(1), +(53 + Math.sin(a) * 31).toFixed(1), 12, 12, '#c8622a'); }).join('') + O(50, 54, 29, 29, '#ffbf57') + dots() + O(50, 67, 14, 10, '#fff0d0') + P('M44 59h12l-6 7z', '#7a3a2a') + L('M50 66v3M43 70q3.500 4 7 0q3.500 4 7 0', INK, 2.500)],
    ['Bunny', '#f2e9f7', () => two(13, 21, 8, 21, '#f2e9f7', 9) + two(13, 22, 4, 14, '#ffb0c3', 9) + head('#f2e9f7', 31, 31) + dots() + P('M46 60h8l-4 5z', '#ff7d92') + smile(67, 7) + flat('M45 70.500h4.600v8H45zM50.400 70.500H55v8h-4.600z', '#fff') + blush('#ff8fa6')],
    ['Toilet', '#eef3fb', () => `<rect x="24" y="8" width="52" height="30" rx="8" fill="${paint('#dfe7f5')}"/>` + O(66, 17, 5, 3, '#ffcb57') + head('#eef3fb', 34, 30) + dots(5) + O(50, 68, 20, 11, '#b9c7e0') + O(50, 69, 15, 7.500, '#49b5ea') + O(50, 77, 5, 8, '#ff7d92') + L('M32 40l10 3M68 38l-10 4', INK, 3)],
    ['Fried egg', '#fffaf0', () => P('M22 24c12-14 26 0 38-8 16-6 28 8 24 22-2 10 10 16 6 30-6 16-20 10-30 20-14 10-28 0-36-10-10-10-18-14-15-28 2-12 5-17 13-26z', '#fffaf0') + O(50, 55, 24, 23, '#ffb521') + dots() + grin(61, 9) + `<ellipse cx="40" cy="38" rx="7" ry="3.500" fill="#fff" opacity=".7" transform="rotate(-24 40 38)"/>`],
    ['Toast', '#f3c27c', () => P('M17 40C8 18 34 16 50 18c16-2 42 0 33 22v38q0 8-8 8H25q-8 0-8-8z', '#a8642f') + P('M23 40c-6-17 14-17 27-16 13-1 33-1 27 16v35q0 5-5 5H28q-5 0-5-5z', '#f3c27c') + `<rect x="40" y="26" width="19" height="15" rx="4" fill="${paint('#ffe35c')}" transform="rotate(8 50 33)"/>` + dots() + grin(62, 10) + blush('#f0764f')],
    ['Donut', '#f58fb4', () => head('#e0a45c', 35, 35) + P('M18 52c0-20 14-32 32-32s32 12 32 32c0 8-6 5-8 11s-9 2-12 8-8 2-12 2-7 5-12-2-8-1-12-7-8-3-8-12z', '#f58fb4') + O(50, 35, 6, 4.500, '#8a5230') + dots() + smile(61, 7) + L('M28 38l4-3', '#ffe35c', 3.500) + L('M69 33l3 4', '#6cc4f5', 3.500) + L('M27 58l1 4', '#fff', 3.500) + L('M71 60l3-3', '#ffe35c', 3.500) + L('M37 28l5 0', '#7fd69a', 3.500)],
    ['Poop', '#9a6238', () => O(50, 74, 35, 15, '#9a6238') + O(50, 55, 28, 16, '#9a6238') + O(50, 37, 19, 13, '#9a6238') + P('M37 31q15-5 12-22 15 8 14 24z', '#9a6238') + goggle(8) + grin(65, 13)],
    ['Ghost', '#f4f1ff', () => P('M17 52C17 28 32 15 50 15s33 13 33 37v34q-6 6-11 0t-11 0-11 0-11 0-11 0-11 0z', '#f4f1ff') + dots(6) + O(50, 69, 6, 8, '#5a4a78') + blush('#ff8fa6')],
    ['Laughing', YEL, () => head(YEL, 35, 35) + L('M31 51q7-9 14-1M55 50q7-8 14 1', INK, 4) + grin(59, 18) + O(20, 59, 6, 9, '#59bdf5', 30) + O(80, 59, 6, 9, '#59bdf5', -30)],
    ['Cool', YEL, () => head(YEL, 35, 35) + flat('M22 42h56l-2 11q-3 9-12 9-10 0-12-12h-4q-2 12-12 12-9 0-12-9z', INK) + L('M31 47l6 9M58 47l6 9', '#8f86b5', 3) + L('M40 72q12 6 20-4', INK, 3.500)],
    ['Angry', '#f0523f', () => two(24, 25, 8, 10, '#d9361f', 26) + head('#f0523f', 35, 35) + dots() + L('M29 38l15 7M71 38l-15 7', INK, 5) + flat('M36 77q14-17 28 0z', '#fff') + L('M36 77q14-17 28 0zM45 70v7M55 70v7', INK, 2.500)],
    ['Crying', YEL, () => head(YEL, 35, 35) + dots(5) + L('M31 40l9-4M69 40l-9-4', INK, 3.500) + flat('M33 57h11v26q-6 6-11 0zM56 57h11v26q-5 6-11 0z', '#59bdf5') + O(50, 71, 6, 7, '#7a2338')],
    ['In love', '#ffb84d', () => head('#ffb84d', 35, 35) + [37, 63].map(x => P(`M${x} 62c-16-9-13-21-6-21 4 0 6 4 6 4s2-4 6-4c7 0 10 12-6 21z`, '#f0355a')).join('') + grin(67, 11)],
    ['Sleepy', YEL, () => head(YEL, 35, 35) + L('M32 51q7 6 14 0M54 51q7 6 14 0', INK, 4) + O(50, 69, 6, 6, '#7a2338') + O(63, 72, 7, 7, '#bfe6ff') + L('M66 19h9l-9 10h9M81 8h7l-7 8h7', '#4d5bd6', 3.500)],
  ];
  const at = f => LIST[(((f | 0) % LIST.length) + LIST.length) % LIST.length], tintAt = t => TINTS[(((t | 0) % 8) + 8) % 8];
  function svg(face, tint) {
    uid = 'c' + (++used) + '-'; defs = '';
    const art = at(face)[2]();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><defs>${defs}</defs>${tint == null ? art : `<rect width="100" height="100" fill="${tintAt(tint)}"/><g transform="translate(8 9) scale(.84)">${art}</g>`}</svg>`;
  }

  // ---------- what this player picked ----------
  const load = (k, n) => { let v = null; try { v = localStorage.getItem(k); } catch (e) {} return v === null || !(v >= 0 && v < n) ? -1 : v | 0; };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const me = { face: load('crew-face', LIST.length), tint: load('crew-tint', 8) };
  if (me.face < 0) save('crew-face', me.face = Math.floor(Math.random() * LIST.length)); // new players get a surprise
  if (me.tint < 0) save('crew-tint', me.tint = Math.floor(Math.random() * 8));

  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function pic(p) { const s = el('span', 'pic'); 
    if (p.img) { const c = el('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(p.img, 0, 0, 128, 128); s.append(c); } // Slapstorm photos
    else s.innerHTML = svg(p.face, p.tint);
    return s; }
  function chooser(box, done = () => {}) {
    const grid = el('div', 'facegrid'), tints = el('div', 'tints'); grid.setAttribute('role', 'group'); tints.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Character'); tints.setAttribute('aria-label', 'Background colour');
    const mark = () => {
      [...grid.children].forEach((b, i) => { b.setAttribute('aria-pressed', i === me.face); b.style.setProperty('--c', TINTS[me.tint]); });
      [...tints.children].forEach((b, i) => b.setAttribute('aria-pressed', i === me.tint));
    };
    LIST.forEach(([name], i) => { const b = el('button'); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.innerHTML = svg(i); b.onclick = () => { save('crew-face', me.face = i); mark(); done(); }; grid.append(b); });
    TINTS.forEach((c, i) => { const b = el('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', 'Background ' + (i + 1)); b.onclick = () => { save('crew-tint', me.tint = i); mark(); done(); }; tints.append(b); });
    box.replaceChildren(tints, grid); mark();
  }
  function button(btn) {
    const draw = () => btn.replaceChildren(pic(me)); draw(); btn.setAttribute('aria-label', 'Change your character');
    btn.onclick = () => {
      const d = el('dialog', 'box facebox'), inner = el('div'), ok = el('button', 'btn main', 'Done'); ok.type = 'button'; ok.onclick = () => d.close(); d.onclose = () => d.remove();
      d.setAttribute('aria-label', 'Your character'); d.append(el('h2', 'title', 'Your character'), inner, ok); chooser(inner, draw); document.body.append(d); d.showModal();
    };
  }

  // ---------- the end of a game ----------
  // rows: { id, name, face, tint, place, gained, points, wins, detail }. points and wins count every round played in this room.
  function podium(box, rows, rounds) {
    const top = [...rows].sort((a, b) => a.place - b.place), steps = el('div', 'steps');
    steps.append(...[1, 0, 2].filter(i => top[i]).map(i => {
      const p = top[i], s = el('div', 'spot at' + p.place), f = el('i', 'face'); if (p.id) s.dataset.id = p.id; f.append(pic(p));
      const block = el('div', 'block', PLACE[p.place - 1]); if (p.gained) block.append(el('b', '', '+' + p.gained));
      s.append(f, el('b', 'who', p.name), el('small', '', p.detail || ''), block); return s;
    }));
    const list = el('ol', 'totals');
    list.append(...[...rows].sort((a, b) => b.points - a.points || b.wins - a.wins || a.place - b.place).map(p => {
      const li = el('li'), i = el('i', 'face small'); i.append(pic(p)); li.append(i, el('b', '', p.name), el('span', '', p.wins + (p.wins === 1 ? ' win' : ' wins')), el('em', '', p.points + ' pts')); return li;
    }));
    box.replaceChildren(steps, ...(rounds ? [el('h2', 'sum', rounds === 1 ? 'Score so far' : 'Score after ' + rounds + ' games'), list] : []));
  }
  function image(face) { // for drawing on a canvas; the head is centred at (50, 54) of 100, 32 wide each way
    const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg(face).replace('width="100%" height="100%"', 'width="256" height="256"')); return im;
  }
  window.Faces = { count: LIST.length, svg, pic, mine: () => ({ ...me }), skin: f => at(f)[1], image, chooser, button, podium, POINTS: [10, 6, 3, 1, 1],
    others: n => { const pool = LIST.map((_, i) => i).filter(i => i !== me.face); return Array.from({ length: n }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); } };
})();
