// The backgrounds every game shares. One is picked for each round; all eight are used before any comes back.
//   Scenes.next()                         the number of the next background
//   Scenes.draw(g, i, area, t, cam)       paint background i into area {x, y, w, h, hor}; hor is where the ground starts
//   Scenes.LIST[i]                        its colours, for things a game draws itself (floor mat, platforms, liquid)
//   Scenes.page(tall)                       an animated background behind a normal page; returns { change() }
(function () {
  'use strict';
  const TAU = Math.PI * 2, INK = '#2a1c38';
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const lite = (c, k = .45) => mix(c, '#ffffff', k), dark = (c, k = .35) => mix(c, '#1a1038', k);

  // ---------- drawing helpers: soft shaded shapes, no outlines ----------
  function ball(g, x, y, rx, ry, c, turn = 0) {
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(rx, ry);
    const f = g.createRadialGradient(-.35, -.45, .05, 0, 0, 1.05); f.addColorStop(0, lite(c)); f.addColorStop(.5, c); f.addColorStop(1, dark(c));
    g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
  }
  function shape(g, d, c, y0 = 0, y1 = 200) { const f = g.createLinearGradient(0, y0, (y1 - y0) * .3, y1); f.addColorStop(0, lite(c, .25)); f.addColorStop(.45, c); f.addColorStop(1, dark(c, .3)); g.fillStyle = f; g.fill(new Path2D(d)); }
  function box(g, x, y, w, h, r, c) { const f = g.createLinearGradient(x, y, x + w * .4, y + h); f.addColorStop(0, lite(c, .3)); f.addColorStop(.4, c); f.addColorStop(1, dark(c, .28)); g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
  function line(g, d, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); }
  function flat(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  function eyes(g, x, y, gap, r, dx = 0, dy = 0) { for (const s of [-1, 1]) { const ex = x + s * gap; flat(g, ex, y, r, r * 1.15, '#fff'); flat(g, ex + dx * r, y + dy * r, r * .55, r * .62, INK); flat(g, ex + dx * r - r * .2, y + dy * r - r * .25, r * .2, r * .2, '#fff'); } }
  function laugh(g, x, y, w) { g.fillStyle = '#7a1c2e'; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w * .25, x + w, y); g.quadraticCurveTo(x + w * .8, y + w * 1.3, x, y + w * 1.3); g.quadraticCurveTo(x - w * .8, y + w * 1.3, x - w, y); g.fill(); flat(g, x, y + w * .95, w * .5, w * .25, '#ff7d8b'); }
  const smile = (g, x, y, w, c = INK) => line(g, `M${x - w} ${y}Q${x} ${y + w} ${x + w} ${y}`, c, Math.max(3, w * .28));
  function shades(g, x, y, w) { g.fillStyle = '#20182e'; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(x + s * w * .5 - w * .42, y - w * .28, w * .84, w * .6, w * .24); g.fill(); } g.fillRect(x - w * .3, y - w * .22, w * .6, w * .13); line(g, `M${x - w * .7} ${y + w * .05}L${x - w * .5} ${y - w * .12}M${x + w * .3} ${y + w * .05}L${x + w * .5} ${y - w * .12}`, '#8a83ab', w * .07); }

  // ---------- the cast: each is drawn in a 200 x 200 box standing on y = 200 ----------
  const CAST = {
    sun(g) { for (let i = 0; i < 12; i++) { g.save(); g.translate(100, 100); g.rotate(i * TAU / 12); shape(g, 'M-13-66 0-94 13-66z', '#ffb52e', -94, -60); g.restore(); } ball(g, 100, 100, 66, 66, '#ffd047'); shades(g, 100, 86, 54); laugh(g, 100, 112, 24); },
    tree(g) { box(g, 86, 120, 28, 80, 8, '#8a5a3c'); ball(g, 62, 98, 44, 42, '#4fa356'); ball(g, 140, 98, 44, 42, '#4fa356'); ball(g, 100, 66, 58, 56, '#63bd62'); for (const [x, y] of [[70, 60], [128, 84], [92, 100], [50, 104]]) ball(g, x, y, 8, 8, '#f2505a'); },
    cow(g) {
      line(g, 'M178 112Q200 120 190 156', '#f4f0ee', 7); flat(g, 190, 160, 7, 10, INK); for (const x of [70, 96, 140, 164]) { box(g, x - 9, 146, 18, 50, 7, '#f4f0ee'); box(g, x - 10, 186, 20, 14, 5, '#4a3a50'); }
      box(g, 54, 84, 126, 80, 36, '#fbf6f3'); g.save(); g.beginPath(); g.roundRect(54, 84, 126, 80, 36); g.clip(); flat(g, 150, 100, 26, 22, '#4a3a50'); flat(g, 108, 152, 24, 17, '#4a3a50'); g.restore(); ball(g, 124, 166, 17, 11, '#ff9fb0');
      line(g, 'M34 40Q22 30 26 16M80 40Q92 30 88 16', '#e8c99a', 9); ball(g, 14, 58, 17, 9, '#4a3a50', .3); ball(g, 100, 58, 17, 9, '#4a3a50', -.3); ball(g, 57, 72, 38, 42, '#fbf6f3'); flat(g, 74, 54, 17, 19, '#4a3a50'); eyes(g, 57, 60, 16, 10, .2, -.1); ball(g, 57, 98, 34, 21, '#ff9fb0'); flat(g, 45, 94, 5, 7, '#b0485f'); flat(g, 69, 94, 5, 7, '#b0485f'); smile(g, 57, 105, 10, '#b0485f'); line(g, 'M76 108L102 118', '#4fa356', 5); for (let i = 0; i < 5; i++) flat(g, 106 + Math.cos(i * 1.26) * 7, 120 + Math.sin(i * 1.26) * 7, 6, 6, '#fff'); flat(g, 106, 120, 5, 5, '#ffcb57');
    },
    penguin(g) { ball(g, 76, 194, 20, 9, '#ffa62e'); ball(g, 124, 194, 20, 9, '#ffa62e'); ball(g, 34, 118, 15, 42, '#2c3566', .5); ball(g, 166, 118, 15, 42, '#2c3566', -.5); shape(g, 'M100 14C152 14 156 70 156 116S146 194 100 194 44 168 44 116 48 14 100 14z', '#35407a'); ball(g, 100, 136, 42, 54, '#ffffff'); ball(g, 82, 68, 24, 26, '#ffffff'); ball(g, 118, 68, 24, 26, '#ffffff'); eyes(g, 100, 62, 17, 11, .2, .1); shape(g, 'M80 78H120L100 100z', '#ffa62e', 78, 100); box(g, 48, 102, 104, 18, 9, '#ef4b5a'); box(g, 122, 112, 20, 46, 8, '#ef4b5a'); ball(g, 100, 18, 40, 20, '#ef4b5a'); ball(g, 100, 0, 13, 13, '#ffffff'); },
    snowman(g) { line(g, 'M52 104L14 76M20 80L10 90M148 104L188 66M182 72L194 78', '#7a5238', 6); ball(g, 100, 158, 58, 44, '#f3f8ff'); ball(g, 100, 98, 44, 40, '#f3f8ff'); ball(g, 100, 48, 36, 34, '#f3f8ff'); shades(g, 100, 40, 32); shape(g, 'M98 50L142 60 98 62z', '#ff8a2e', 50, 62); smile(g, 96, 64, 13); for (const y of [92, 110, 146]) flat(g, 100, y, 5, 5, INK); box(g, 70, 74, 60, 13, 6, '#3fbf9f'); box(g, 60, 12, 80, 9, 4, '#3a2f5c'); box(g, 74, -24, 52, 40, 6, '#3a2f5c'); g.fillStyle = '#ef4b5a'; g.fillRect(74, 2, 52, 9); },
    igloo(g) { shape(g, 'M10 200C10 120 50 84 100 84S190 120 190 200z', '#d9ecff', 80, 200); line(g, 'M22 160H178M46 118H154M70 160V200M130 160V200M100 118V160M58 118V160M142 118V160', '#a9c9ec', 3); shape(g, 'M62 200V176C62 150 80 138 100 138S138 150 138 176V200z', '#2d3f77', 138, 200); eyes(g, 100, 176, 13, 9); },
    toilet(g) { box(g, 46, 8, 108, 66, 14, '#f4f7ff'); box(g, 124, 18, 22, 9, 4, '#ffcb57'); shape(g, 'M66 200C72 172 66 156 62 146H138C134 156 128 172 134 200z', '#e6ecfb'); box(g, 56, 192, 88, 10, 5, '#d5def4'); shape(g, 'M30 98C30 148 62 162 100 162S170 148 170 98z', '#ffffff', 90, 165); ball(g, 100, 98, 72, 23, '#f4f7ff'); flat(g, 100, 98, 54, 14, '#3f9fd8'); flat(g, 92, 95, 26, 4, '#8fd6f5'); eyes(g, 100, 44, 22, 16, .15, .3); line(g, 'M62 22L86 28M138 22L114 28', INK, 5); laugh(g, 100, 122, 24); },
    duck(g) { shape(g, 'M20 128C14 96 40 116 74 120 116 112 160 104 190 92 196 150 166 198 104 198 52 198 26 172 20 128z', '#ffd22e'); ball(g, 74, 74, 50, 48, '#ffd840'); shape(g, 'M96 140C120 120 150 124 168 118 164 154 142 168 118 166 104 162 96 152 96 140z', '#f7b91c', 110, 170); shape(g, 'M42 86C18 80 2 86-6 96 10 108 34 108 46 100z', '#ff7f32', 80, 108); line(g, 'M2 97Q24 98 42 92', '#c2501a', 3); eyes(g, 68, 60, 18, 13, -.25, 0); shape(g, 'M52 30C54-6 96-6 98 30z', '#ef4b7f', -2, 32); box(g, 44, 26, 62, 9, 4, '#ffffff'); },
    paper(g) { shape(g, 'M126 60V168Q140 178 154 166 164 158 176 168V74z', '#ffffff', 60, 176); box(g, 34, 46, 104, 112, 26, '#ffffff'); ball(g, 86, 52, 52, 20, '#ffffff'); flat(g, 86, 52, 22, 8, '#b98a5e'); flat(g, 86, 53, 16, 5, '#6b4a35'); eyes(g, 86, 98, 20, 14, .3, 0); laugh(g, 86, 120, 18); line(g, 'M62 158L52 192L38 194M106 158L122 184L138 180', '#ef4b7f', 8); },
    ufo(g) { ball(g, 100, 62, 46, 46, '#9fe8ff'); ball(g, 100, 66, 22, 26, '#8be06a'); eyes(g, 100, 62, 10, 8, 0, .3); smile(g, 100, 78, 8); line(g, 'M90 42L82 26M110 42L118 26', '#8be06a', 4); flat(g, 82, 25, 5, 5, '#ef4b7f'); flat(g, 118, 25, 5, 5, '#ef4b7f'); ball(g, 100, 104, 98, 30, '#8f7bf0'); ball(g, 100, 92, 66, 16, '#b8a9ff'); for (let i = 0; i < 5; i++) ball(g, 28 + i * 36, 108 + (2 - Math.abs(i - 2)) * 7, 9, 8, ['#ffcb57', '#ff8fa6', '#69e0c7'][i % 3]); },
    barn(g) { shape(g, 'M20 200V96L100 40 180 96V200z', '#c23f46', 40, 200); shape(g, 'M8 100L100 30 192 100 182 114 100 54 18 114z', '#5a3246', 30, 114); box(g, 66, 128, 68, 72, 4, '#8f2c38'); line(g, 'M66 128L134 200M134 128L66 200M66 128H134V200H66z', '#ffe9d6', 5); box(g, 82, 76, 36, 30, 6, '#ffd873'); },
    fridge(g) { box(g, 34, 0, 132, 194, 18, '#6fd0c9'); box(g, 46, 190, 22, 12, 4, '#33506b'); box(g, 132, 190, 22, 12, 4, '#33506b'); g.fillStyle = 'rgba(20,50,70,.35)'; g.fillRect(34, 76, 132, 4); box(g, 146, 30, 9, 34, 4, '#f4f7ff'); box(g, 146, 96, 9, 50, 4, '#f4f7ff'); eyes(g, 92, 36, 21, 15, .2, .2); box(g, 54, 104, 26, 26, 4, '#ffcb57'); ball(g, 112, 146, 10, 10, '#ef4b5a'); laugh(g, 92, 56, 13); box(g, 70, 144, 22, 28, 4, '#ff8fa6'); },
    egg(g) { line(g, 'M78 156L70 194H54M122 156L132 194H148', INK, 7); line(g, 'M28 104L4 78M172 104L196 74', INK, 7); shape(g, 'M22 96C14 56 44 60 60 34 82 10 104 36 128 24 164 14 172 54 180 78 196 112 172 128 160 146 138 172 116 152 92 164 62 174 48 152 36 142 14 128 26 112 22 96z', '#fffdf6', 20, 170); ball(g, 100, 94, 44, 42, '#ffb51f'); eyes(g, 100, 86, 16, 11, 0, -.2); laugh(g, 100, 104, 15); },
    toast(g) { line(g, 'M72 166V196H56M128 166V196H144M32 118L6 134M168 118L192 98', INK, 7); shape(g, 'M36 172V90C6 70 24 28 64 34H136C176 28 194 70 164 90V172z', '#c07a3a'); shape(g, 'M50 160V84C26 68 40 44 68 48H132C160 44 174 68 150 84V160z', '#f3c583'); box(g, 74, 58, 48, 34, 10, '#ffe773'); eyes(g, 100, 106, 20, 13, -.2, .1); laugh(g, 100, 128, 14); },
    broccoli(g) { shape(g, 'M74 94H126V178Q126 200 100 200T74 178z', '#a9d468'); ball(g, 44, 78, 36, 34, '#3f9a4a'); ball(g, 156, 78, 36, 34, '#3f9a4a'); ball(g, 74, 46, 40, 38, '#4fb058'); ball(g, 126, 46, 40, 38, '#4fb058'); ball(g, 100, 80, 42, 30, '#4fb058'); eyes(g, 100, 126, 14, 11, 0, .1); line(g, 'M78 106L94 113M122 106L106 113', INK, 5); line(g, 'M90 152Q100 142 110 152', INK, 5); line(g, 'M76 150L46 162L56 178M124 150L154 162L144 178', '#a9d468', 11); },
    fish(g) { shape(g, 'M142 100L196 52Q184 100 196 148z', '#ff8a2e', 50, 150); shape(g, 'M74 50Q104 6 136 54z', '#ff8a2e', 10, 60); ball(g, 86, 100, 78, 56, '#ffae3b'); g.save(); g.beginPath(); g.ellipse(86, 100, 78, 56, 0, 0, TAU); g.clip(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(84, 40, 15, 120); g.fillRect(122, 40, 13, 120); g.restore(); eyes(g, 46, 82, 17, 16, -.2, .1); ball(g, 12, 116, 12, 9, '#ef4b5a'); ball(g, 12, 130, 12, 9, '#ef4b5a'); ball(g, 108, 118, 20, 10, '#ff8a2e', .4); },
    octopus(g) { for (const [x, b] of [[34, -22], [64, -8], [100, 0], [136, 8], [166, 22]]) line(g, `M${100 + (x - 100) * .6} 110Q${x + b} 150 ${x} 176T${x + b} 194`, '#a24fc4', 21); ball(g, 100, 84, 66, 66, '#c06be0'); eyes(g, 100, 84, 24, 18, .1, .2); laugh(g, 100, 112, 18); ball(g, 54, 108, 9, 6, '#ff8fc0'); ball(g, 146, 108, 9, 6, '#ff8fc0'); box(g, 56, 18, 88, 11, 5, '#2b2440'); box(g, 70, -28, 60, 50, 8, '#2b2440'); g.fillStyle = '#ffcb57'; g.fillRect(70, 6, 60, 10); },
    crab(g) { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) line(g, `M${100 + s * (46 + i * 4)} ${158 + i * 6}Q${100 + s * 90} ${156 + i * 10} ${100 + s * (80 + i * 5)} 196`, '#d63f3a', 8); line(g, `M${100 + s * 56} 140Q${100 + s * 90} 120 ${100 + s * 76} 92`, '#e8504a', 13); ball(g, 100 + s * 76, 74, 24, 22, '#f2625a'); shape(g, `M${100 + s * 76} 74L${100 + s * 62} 44H${100 + s * 92}z`, '#1f6f9f', 44, 74); line(g, `M${100 + s * 18} 124V98`, '#e8504a', 7); } ball(g, 100, 150, 64, 38, '#f2625a'); eyes(g, 100, 94, 18, 13, .2, 0); laugh(g, 100, 144, 20); },
    weed(g) { line(g, 'M70 200Q40 150 74 110T62 24', '#2f9a7a', 17); line(g, 'M106 200Q140 160 108 120T124 50', '#49bf8b', 17); line(g, 'M140 200Q160 176 146 150T156 104', '#2f9a7a', 14); },
    lolly(g) { box(g, 94, 96, 12, 104, 6, '#fff3f8'); ball(g, 100, 62, 60, 60, '#ff5f9a'); line(g, 'M100 62C108 50 124 60 116 78 104 98 70 90 72 58 76 24 126 14 146 48', '#ffe3ee', 11); eyes(g, 100, 60, 16, 11); smile(g, 100, 78, 10); },
    ginger(g) { ball(g, 40, 104, 40, 17, '#c67a3c', .5); ball(g, 160, 92, 40, 17, '#c67a3c', -.7); ball(g, 72, 170, 20, 34, '#c67a3c', .25); ball(g, 128, 170, 20, 34, '#c67a3c', -.25); ball(g, 100, 128, 44, 48, '#c67a3c'); ball(g, 100, 54, 48, 46, '#d08546'); eyes(g, 100, 46, 18, 12, .1, -.1); laugh(g, 100, 64, 18); for (const [y, c] of [[112, '#ef4b7f'], [130, '#69d6c7'], [148, '#ffcb57']]) ball(g, 100, y, 7, 7, c); line(g, 'M54 180Q64 172 74 182T92 180M108 180Q120 172 128 182T146 180M20 88L32 104M168 70L182 84', '#fff', 5); shape(g, 'M84 86L100 94 116 86V106L100 98 84 106z', '#ef4b7f', 86, 106); },
    donut(g) { ball(g, 100, 104, 86, 82, '#d9974f'); ball(g, 100, 98, 80, 74, '#ff7fb2'); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 40 + (i % 3) * 13; g.save(); g.translate(100 + Math.cos(a) * r, 98 + Math.sin(a) * r * .92); g.rotate(a * 2); g.fillStyle = ['#fff', '#ffe06a', '#7be0d3', '#8f7bf0'][i % 4]; g.beginPath(); g.roundRect(-6, -2.5, 12, 5, 2.5); g.fill(); g.restore(); } eyes(g, 100, 86, 24, 18, 0, .2); laugh(g, 100, 112, 20); },
    trex(g) {
      shape(g, 'M118 150C160 150 180 130 200 96 200 156 172 190 130 188z', '#5fae4a', 90, 190); box(g, 74, 158, 26, 42, 10, '#4f9a3e'); box(g, 114, 158, 26, 42, 10, '#5fae4a'); shape(g, 'M58 120C58 88 84 74 112 78 146 84 154 130 148 160 140 188 76 188 66 160z', '#6cc055'); ball(g, 88, 146, 24, 32, '#d8eda0');
      line(g, 'M60 118L40 126L36 118M66 130L48 142L42 136', '#4f9a3e', 8); box(g, 6, 24, 116, 58, 24, '#6cc055'); shape(g, 'M14 78H104Q106 104 84 104H36Q14 102 14 78z', '#7a1c2e', 78, 104); shape(g, 'M18 92Q24 112 46 112H92Q106 108 106 90 90 98 18 92z', '#5fae4a', 90, 112); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fill(new Path2D(`M${18 + i * 14} 77h12l-6 12z`)); eyes(g, 76, 38, 17, 14, -.2, .1); flat(g, 16, 46, 3, 4, '#2f6b2a'); for (const [x, y] of [[128, 84], [146, 104], [154, 126]]) shape(g, `M${x - 8} ${y + 6}L${x + 8} ${y - 14}L${x + 10} ${y + 10}z`, '#ff8a5c', y - 14, y + 10); shape(g, 'M58 26L82-28 100 24z', '#8f7bf0', -28, 26); flat(g, 82, -28, 8, 8, '#ffcb57'); line(g, 'M66 10L92 2', '#ffcb57', 5);
    },
    volcano(g) { shape(g, 'M0 200Q56 160 70 62H130Q144 160 200 200z', '#8a4a52', 60, 200); shape(g, 'M66 78Q72 58 100 60T134 78Q130 104 122 84 116 128 106 92 98 150 88 94 78 108 66 78z', '#ff7a2e', 58, 130); eyes(g, 100, 142, 20, 14, 0, -.4); line(g, 'M88 172Q100 164 112 172', INK, 5); },
    palm(g) { line(g, 'M108 200Q84 130 104 66', '#9a6a44', 17); for (const [d, c] of [['M104 66Q60 24 12 62 56 50 104 72z', '#4fb058'], ['M104 66Q150 24 194 66 150 52 104 72z', '#4fb058'], ['M104 66Q70 66 34 114 76 84 106 74z', '#3f9a4a'], ['M104 66Q140 70 172 116 132 86 102 74z', '#3f9a4a'], ['M104 68Q96 20 124-6 122 40 110 70z', '#63c068']]) shape(g, d, c, 0, 120); ball(g, 94, 78, 10, 10, '#7a4a34'); ball(g, 114, 80, 10, 10, '#7a4a34'); },
    ptero(g) { shape(g, 'M92 96Q50 30 0 54 34 74 44 104 66 96 92 112z', '#ef8a5c', 30, 112); shape(g, 'M108 96Q150 30 200 54 166 74 156 104 134 96 108 112z', '#ef8a5c', 30, 112); ball(g, 100, 112, 22, 34, '#f5a273'); shape(g, 'M96 62L52 70 98 82z', '#ffcb57', 60, 82); shape(g, 'M104 56L142 38 112 74z', '#d9643f', 38, 74); ball(g, 104, 70, 17, 16, '#f5a273'); eyes(g, 100, 66, 8, 7, -.3, 0); }
  };
  const cache = {};
  function sprite(name) { // drawn once, then copied
    if (!cache[name]) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 480; c.height = 520; g.scale(2, 2); g.translate(20, 50); CAST[name](g); cache[name] = c; }
    return cache[name];
  }
  // x, y: the middle of the character's feet. s: its height.
  function put(g, name, x, y, s, turn = 0, flip = 1, squash = 0) {
    const k = s / 200; g.save(); g.translate(x, y); g.rotate(turn); g.scale(k * flip * (1 + squash), k * (1 - squash)); g.drawImage(sprite(name), -120, -250, 240, 260); g.restore();
  }

  // ---------- the eight places ----------
  // sky and floor: colours from top to bottom. crowd: who stands on the ground: [name, place across, size, how it moves, depth].
  // The first two are always there; the rest only when the screen is wide enough. air: who is up in the sky.
  const LIST = [
    { name: 'Sunny meadow', sky: ['#2b7cc4', '#5fb0e2', '#bfe3d8'], floor: ['#63b257', '#2f7a48'], mat: ['#e0708a', '#a14460'], ground: ['#6fc268', '#a2de8c', '#7a5238', '#64412e'], liquid: ['#8fd0f0', '#3b8fd0', '#2a6fb0'],
      crowd: [['cow', .16, .62, 'dance', 1], ['tree', .88, .9, 'sway', .6], ['tree', .36, .55, 'sway', .4], ['cow', .66, .42, 'hop', .7]], air: [['sun', .82, .2, .42, 'spin']] },
    { name: 'Frozen world', sky: ['#23356f', '#4d7fc0', '#bfe0f2'], floor: ['#dcecfb', '#8fb6de'], mat: ['#5b9be0', '#3767a8'], ground: ['#f3f9ff', '#ffffff', '#8fb6de', '#7299c6'], liquid: ['#bfe6fa', '#4f9fd6', '#3a7db8'],
      crowd: [['penguin', .15, .6, 'dance', 1], ['snowman', .87, .72, 'sway', .8], ['igloo', .38, .5, '', .4], ['penguin', .66, .42, 'hop', .6]], air: [] },
    { name: 'Bathroom', sky: ['#2c8f97', '#46aeb0', '#63c3bf'], floor: ['#e6d3e8', '#a98dbb'], mat: ['#ff8fb0', '#c25a80'], ground: ['#ffffff', '#ffffff', '#e08aa8', '#c96f90'], liquid: ['#d8f4ff', '#59b9e6', '#3c97cb'],
      crowd: [['toilet', .17, .74, 'laugh', 1], ['duck', .85, .64, 'dance', .9], ['paper', .4, .42, 'hop', .7], ['toilet', .64, .44, 'laugh', .5]], air: [] },
    { name: 'Alien farm', sky: ['#14123f', '#37297c', '#8a4fa0'], floor: ['#3f7a58', '#1f4a44'], mat: ['#8f7bf0', '#5b48b8'], ground: ['#4f9a68', '#7cc48a', '#4a355e', '#3b2a4e'], liquid: ['#c8f58a', '#76c440', '#549a2c'],
      crowd: [['barn', .13, .74, '', .5], ['cow', .88, .46, 'dance', 1], ['tree', .36, .5, 'sway', .4], ['cow', .64, .36, 'hop', .7]], air: [] },
    { name: 'Crazy kitchen', sky: ['#c5663c', '#e08c4e', '#f0b26c'], floor: ['#7c4a68', '#4a2c4c'], mat: ['#5cc4bc', '#33857f'], ground: ['#f3c583', '#ffe0ad', '#b06a34', '#96562a'], liquid: ['#ffb07a', '#e8542e', '#c23c20'],
      crowd: [['fridge', .13, .92, 'laugh', .8], ['egg', .86, .6, 'dance', 1], ['broccoli', .4, .46, 'sway', .7], ['toast', .65, .5, 'hop', .9]], air: [['toast', .62, .3, .22, 'spin']] },
    { name: 'Under the sea', sky: ['#1b86b4', '#14629c', '#123f7c'], floor: ['#d9b878', '#8f7a5e'], mat: ['#ff8a7a', '#c4504a'], ground: ['#e8cd8f', '#f7e4b4', '#a8845a', '#8f6d48'], liquid: ['#7fe0e6', '#2590b8', '#1b6c98'],
      crowd: [['octopus', .16, .66, 'dance', 1], ['crab', .86, .5, 'slide', 1], ['weed', .36, .6, 'sway', .6], ['weed', .68, .5, 'sway', .5]], air: [['fish', 0, .3, .3, 'swim'], ['fish', .5, .62, .2, 'swim']] },
    { name: 'Candy land', sky: ['#a349a8', '#e0699f', '#ffb3b8'], floor: ['#f08ab0', '#a8508c'], mat: ['#7be0d3', '#3f948a'], ground: ['#ffd3e2', '#fff3f8', '#8a4f38', '#74402c'], liquid: ['#c98a5e', '#8a4f30', '#6e3c24'],
      crowd: [['ginger', .15, .6, 'dance', 1], ['lolly', .88, .8, 'sway', .8], ['lolly', .38, .5, 'sway', .5], ['ginger', .65, .42, 'hop', .7]], air: [['donut', .82, .22, .34, 'spin']] },
    { name: 'Dino party', sky: ['#7a2f5c', '#d9603f', '#ffbb5c'], floor: ['#7fa04a', '#3f6640'], mat: ['#ffb14d', '#c07424'], ground: ['#8cb850', '#bfe07a', '#7a4a3a', '#643a2e'], liquid: ['#ffd05c', '#f0682e', '#cc4420'],
      crowd: [['trex', .84, .8, 'dance', 1], ['palm', .1, .92, 'sway', .8], ['volcano', .42, .7, 'laugh', .3], ['trex', .62, .38, 'hop', .7]], air: [['ptero', 0, .24, .24, 'fly']] }
  ];

  const DOTS = Array.from({ length: 60 }, (_, i) => [Math.abs(Math.sin(i * 127.1) * 43758.5 % 1), Math.abs(Math.sin(i * 311.7) * 24634.6 % 1), Math.abs(Math.sin(i * 74.7) * 9631.2 % 1)]);
  const wrap = (v, m) => ((v % m) + m) % m;
  function cloud(g, x, y, s, c) { g.fillStyle = c; for (const [a, b, r] of [[-.55, .08, .26], [-.2, -.12, .36], [.22, -.06, .32], [.55, .1, .24]]) { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, TAU); g.fill(); } g.beginPath(); g.roundRect(x - .8 * s, y + .06 * s, 1.58 * s, .28 * s, .14 * s); g.fill(); }
  function hills(g, a, y, amp, len, c, off) { g.fillStyle = c; g.beginPath(); g.moveTo(a.x, a.hor + 2); for (let x = 0; x <= a.w + 16; x += 16) g.lineTo(a.x + x, y + Math.sin((x + off) / len) * amp + Math.sin((x + off) / len * .47 + 1) * amp * .6); g.lineTo(a.x + a.w + 16, a.hor + 2); g.fill(); }

  function behind(g, i, a, u, t, cam) { // what is special about each place, behind the characters
    const { x, y, w, h, hor } = a, sky = hor - y, L = LIST[i];
    if (i === 0) { for (let k = 0; k < 6; k++) cloud(g, x - u + wrap(k * u * 1.7 + t * 7 - cam * .08, w + 2 * u), y + sky * (.12 + (k * .37 % .5)), u * (.24 + k % 3 * .07), 'rgba(255,255,255,.72)'); hills(g, a, hor - u * .3, u * .12, u * .6, '#8ccf9a', cam * .15); hills(g, a, hor - u * .12, u * .07, u * .45, '#74bd78', cam * .3 + 90); }
    if (i === 1) {
      g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.strokeStyle = ['rgba(120,255,214,.2)', 'rgba(150,180,255,.22)', 'rgba(255,160,230,.16)'][k]; g.lineWidth = u * .16; g.beginPath(); for (let q = -20; q <= w + 20; q += 20) g.lineTo(x + q, y + sky * (.16 + k * .11) + Math.sin(q / u * 1.4 + t * .5 + k) * u * .12); g.stroke(); }
      for (let k = -1; k < w / u + 2; k++) { const px = x + k * u * 1.1 - wrap(cam * .15, u * 1.1), ph = u * (.55 + (k & 1) * .25); g.fillStyle = '#8fb8e2'; g.beginPath(); g.moveTo(px - u * .7, hor + 1); g.lineTo(px, hor - ph); g.lineTo(px + u * .7, hor + 1); g.fill(); g.fillStyle = '#eef7ff'; g.beginPath(); g.moveTo(px - u * .26, hor - ph * .63); g.lineTo(px, hor - ph); g.lineTo(px + u * .26, hor - ph * .63); g.lineTo(px + u * .08, hor - ph * .54); g.lineTo(px - u * .06, hor - ph * .68); g.fill(); }
    }
    if (i === 2) {
      const s = u * .24, o = wrap(cam * .3, s * 2); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = Math.max(1, u * .012); g.beginPath(); for (let q = -o; q < w; q += s) { g.moveTo(x + q, y); g.lineTo(x + q, hor); } for (let q = hor; q > y; q -= s) { g.moveTo(x, q); g.lineTo(x + w, q); } g.stroke();
      g.fillStyle = '#ff8fb0'; g.fillRect(x, hor - s * 3, w, s * .3);
      const mx = x + w * .5 - cam * .3, my = hor - Math.min(sky * .55, u * 1.35); if (mx > x - u && mx < x + w + u) { flat(g, mx, my, u * .3, u * .37, '#ffcb57'); flat(g, mx, my, u * .25, u * .32, '#bfeaf2'); eyes(g, mx, my - u * .03, u * .09, u * .06, Math.sin(t), 0); smile(g, mx, my + u * .1, u * .08); }
    }
    if (i === 3) {
      g.fillStyle = '#fff'; DOTS.forEach(([p, q, r], k) => { g.globalAlpha = .4 + .5 * Math.abs(Math.sin(t + k)); g.fillRect(x + p * w, y + q * sky * .8, 1.5 + r * 1.5, 1.5 + r * 1.5); }); g.globalAlpha = 1; hills(g, a, hor - u * .14, u * .08, u * .7, '#2b3f63', cam * .2);
      // the saucer picks up a cow, and always drops it again
      const ux = x + w * (.5 + .2 * Math.sin(t * .4)), uy = y + sky * .3 + Math.sin(t * 1.7) * u * .04, lift = .5 + .5 * Math.sin(t * .9), s = u * .5; const b = g.createLinearGradient(0, uy, 0, hor); b.addColorStop(0, 'rgba(200,255,150,.6)'); b.addColorStop(1, 'rgba(200,255,150,.06)'); g.fillStyle = b; g.beginPath(); g.moveTo(ux - s * .3, uy); g.lineTo(ux + s * .3, uy); g.lineTo(ux + s * .75, hor); g.lineTo(ux - s * .75, hor); g.fill();
      put(g, 'cow', ux, hor - (hor - uy - s * .9) * lift * .85, s * .72, Math.sin(t * 1.3) * .5 * lift); put(g, 'ufo', ux, uy + s * .32, s * 1.25, Math.sin(t * 1.7) * .07);
    }
    if (i === 4) {
      const s = u * .3, o = wrap(cam * .3, s * 2); g.fillStyle = 'rgba(255,255,255,.1)'; for (let r = 0; r * s < sky; r++) for (let q = -2 + (r & 1); q * s < w + s * 2; q += 2) g.fillRect(x + q * s - o, hor - (r + 1) * s, s, s);
      for (let k = 0; k < w / u + 2; k++) { const px = x + wrap(k * u * .8 - cam * .3, w + u) - u * .3, py = y + sky * .1; line(g, `M${px} ${y}V${py + u * .1}`, '#7a3f34', u * .02); g.save(); g.translate(px, py + u * .1); g.rotate(Math.sin(t * 2 + k) * .16); if (k % 2) { flat(g, 0, u * .2, u * .13, u * .13, '#4a3a50'); g.fillStyle = '#4a3a50'; g.fillRect(-u * .02, 0, u * .04, u * .1); eyes(g, 0, u * .19, u * .05, u * .03); } else { g.fillStyle = '#d9e2f2'; g.fillRect(-u * .015, 0, u * .03, u * .2); flat(g, 0, u * .25, u * .06, u * .08, '#d9e2f2'); } g.restore(); }
    }
    if (i === 5) { for (let k = 0; k < 5; k++) { const q = x + w * (k / 4) + Math.sin(t * .3 + k) * u * .2; g.fillStyle = 'rgba(200,245,255,.09)'; g.beginPath(); g.moveTo(q, y); g.lineTo(q + u * .3, y); g.lineTo(q + u * .05, hor); g.lineTo(q - u * .75, hor); g.fill(); } hills(g, a, hor - u * .16, u * .1, u * .5, '#1c5a86', cam * .2); }
    if (i === 6) { for (let k = 0; k < 6; k++) cloud(g, x - u + wrap(k * u * 1.6 + t * 6 - cam * .08, w + 2 * u), y + sky * (.1 + (k * .37 % .5)), u * (.24 + k % 3 * .06), k % 2 ? 'rgba(255,214,236,.8)' : 'rgba(214,236,255,.75)'); hills(g, a, hor - u * .26, u * .13, u * .5, '#d9609a', cam * .15); hills(g, a, hor - u * .1, u * .07, u * .4, '#ffd3e2', cam * .3 + 60); }
    if (i === 7) { flat(g, x + w * .5, hor - u * .2, u * .5, u * .5, '#ffe08a'); hills(g, a, hor - u * .2, u * .12, u * .55, '#b0503f', cam * .15); hills(g, a, hor - u * .08, u * .06, u * .4, '#6a7a40', cam * .3); }
  }
  function over(g, i, a, u, t) { // things that fall, rise or fly in front
    const { x, y, w, h } = a, n = Math.min(DOTS.length, Math.round(18 + w / 30));
    if (i === 1) { g.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < n; k++) { const [p, q, r] = DOTS[k]; g.beginPath(); g.arc(x + wrap(p * w + Math.sin(t + k) * 14, w), y + wrap(q * h + t * (22 + r * 34), h), 1.4 + r * 2.4, 0, TAU); g.fill(); } }
    if (i === 2 || i === 5) for (let k = 0; k < n / 2; k++) { const [p, q, r] = DOTS[k], s = u * (.02 + r * .055), bx = x + p * w + Math.sin(t * 1.3 + k) * 10, by = y + h - wrap(q * h + t * (18 + r * 30), h); g.fillStyle = 'rgba(255,255,255,.18)'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, s, 0, TAU); g.fill(); g.stroke(); flat(g, bx - s * .35, by - s * .35, s * .2, s * .2, 'rgba(255,255,255,.9)'); }
    if (i === 6) for (let k = 0; k < n / 2; k++) { const [p, q, r] = DOTS[k]; g.save(); g.translate(x + p * w, y + wrap(q * h + t * (20 + r * 30), h)); g.rotate(t * (1 + r) + k); g.fillStyle = ['#fff', '#ffe06a', '#7be0d3', '#8f7bf0'][k % 4]; g.beginPath(); g.roundRect(-6, -2, 12, 4, 2); g.fill(); g.restore(); }
    if (i === 0) for (let k = 0; k < 4; k++) { const bx = x + wrap(DOTS[k][0] * w + t * 24, w + 40) - 20, by = y + (a.hor - y) * (.6 + .25 * Math.sin(t * .8 + k * 2)), f = Math.abs(Math.sin(t * 9 + k)), s = u * .05; for (const d of [-1, 1]) flat(g, bx + d * s * .6 * f, by, s * .7 * f + 1, s, ['#ffcb57', '#ff8fa6', '#fff', '#c79bff'][k]); }
    if (i === 7) for (let k = 0; k < n / 2; k++) { const [p, q, r] = DOTS[k]; g.save(); g.translate(x + p * w, y + wrap(q * h + t * (26 + r * 30), h)); g.rotate(t * 2 + k); g.scale(1, Math.cos(t * 3 + k)); g.fillStyle = ['#ffcb57', '#ff8fa6', '#7be0d3', '#fff'][k % 4]; g.fillRect(-3.5, -3.5, 7, 7); g.restore(); }
  }

  function draw(g, i, a, t, cam = 0) {
    const L = LIST[i], { x, y, w, h, hor } = a, sky = hor - y, u = Math.min(w * .5, sky * .62, 330);
    let f = g.createLinearGradient(0, y, 0, hor); L.sky.forEach((c, k) => f.addColorStop(k / 2, c)); g.fillStyle = f; g.fillRect(x, y, w, sky + 1);
    g.save(); g.beginPath(); g.rect(x, y, w, sky + 1); g.clip(); behind(g, i, a, u, t, cam); g.restore();
    f = g.createLinearGradient(0, hor, 0, y + h); f.addColorStop(0, L.floor[0]); f.addColorStop(1, L.floor[1]); g.fillStyle = f; g.fillRect(x, hor, w, y + h - hor);
    for (const [name, px, py, s, how] of L.air) {
      const size = u * s * 2; let ax = x + px * w, ay = y + py * sky, turn = 0, flip = 1;
      if (how === 'spin') turn = Math.sin(t * .8) * .16; else { const go = t * u * .16 + px * (w + size); ax = how === 'swim' ? x + w + size - wrap(go, w + 2 * size) : x + w + size - wrap(go, w + 2 * size); ay += Math.sin(t * 2 + px * 9) * u * .05; turn = Math.sin(t * 3) * .06; }
      put(g, name, ax, ay + size * .5, size, turn, flip);
    }
    const room = w / u;
    L.crowd.forEach(([name, px, s, how, deep], k) => {
      if (k > 1 && room < 3 && !cam) return;
      const size = u * s * 1.15, base = hor + u * .05 * deep + (k > 1 ? 0 : u * .04), T = t * 2.6 + k * 1.9; let ax = x + px * w, ay = base, turn = 0, squash = 0;
      if (cam) { const span = Math.max(w, u * 4) + size * 1.4; ax = x - size * .7 + wrap(px * span - cam * .35 * deep, span); }
      if (how === 'dance') { turn = Math.sin(T) * .1; squash = Math.abs(Math.cos(T)) * .05; } else if (how === 'sway') turn = Math.sin(T * .5) * .05; else if (how === 'hop') { ay -= Math.abs(Math.sin(T)) * size * .16; squash = Math.max(0, .1 - Math.abs(Math.sin(T)) * .4); } else if (how === 'laugh') squash = Math.sin(T * 2) * .025; else if (how === 'slide') ax += Math.sin(T * .6) * u * .16;
      flat(g, ax, base, size * .36, size * .045, 'rgba(20,12,40,.2)'); put(g, name, ax, ay, size, turn, 1, squash);
    });
    if (cam) { g.globalAlpha = .22; g.fillStyle = L.sky[1]; g.fillRect(x, y, w, h); g.globalAlpha = 1; } // a haze, so the player stands out
    over(g, i, a, u, t);
  }

  // ---------- choosing: a shuffled pile shared by all games, so the same place never comes twice in a row ----------
  let pile = null, now = -1;
  function next() {
    try { const s = JSON.parse(localStorage.getItem('crew-scenes')); if (s) { pile = s.pile; now = s.now; } } catch (e) {}
    if (!Array.isArray(pile) || !pile.length || pile.some(v => !LIST[v])) {
      pile = LIST.map((_, i) => i); for (let i = pile.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pile[i], pile[j]] = [pile[j], pile[i]]; }
      if (pile[pile.length - 1] === now) pile.unshift(pile.pop());
    }
    now = pile.pop(); try { localStorage.setItem('crew-scenes', JSON.stringify({ pile, now })); } catch (e) {}
    return now;
  }

  // tall: where the ground starts on an upright phone, as a share of the height; chosen so the characters stand clear of the board
  // canvas: draw into this one instead of behind the whole page. It rests while it is hidden or scrolled away.
  function page(tall = .8, canvas) {
    const cv = canvas || document.createElement('canvas'), g = cv.getContext('2d'); if (!canvas) { cv.id = 'scene'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv); }
    let i = next(), W = 0, H = 0, r = 1, last = 0; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fit = () => { r = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; last = 0; };
    new ResizeObserver(fit).observe(cv); fit(); cv.dataset.scene = i;
    (function loop(ts) {
      if (W && H && ts - last > 30 && !(still && last) && !(canvas && cv.getBoundingClientRect().bottom < 0)) { last = ts; g.setTransform(r, 0, 0, r, 0, 0); draw(g, i, { x: 0, y: 0, w: W, h: H, hor: H * (H > W * 1.3 ? tall : .8) }, still ? 1 : ts / 1000); }
      requestAnimationFrame(loop);
    })(performance.now() + 40);
    return { change() { i = next(); cv.dataset.scene = i; last = 0; return i; }, get now() { return i; } };
  }
  window.Scenes = { LIST, put, draw, next, page };
})();
