(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const GAMES = window.GAMES, NAME = document.title;
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function best(game) {
    const v = game.best ? parseFloat(load(game.best.key)) : 0;
    return v > 0 ? game.best.show(v) : '';
  }

  // ---------- landing page ----------
  // What a character in each scene says: [line, how far across it stands, its size, on the right?]. Same order as Scenes.LIST.
  const QUIPS = [['I was told there would be grass.', .16, .62], ['Chill. It’s only a game.', .15, .6], ['You’ve definitely played on me before.', .17, .74], ['Has anyone seen my cow?', .13, .74],
    ['You again? It’s 2 a.m.', .13, .92], ['I can play eight games at once.', .16, .66], ['Please don’t eat the players.', .15, .6], ['I’d scratch, but… arms.', .84, .8, true]];
  const hero = $('heroScene'), scenery = window.Scenes.page(.93, hero);
  function quip() { // stands the speech bubble on the character's head
    const w = hero.clientWidth, h = hero.clientHeight; if (!w) return;
    const [text, across, size, right] = QUIPS[scenery.now], hor = h * (h > w * 1.3 ? .93 : .8), b = $('quip');
    b.textContent = text; b.classList.toggle('right', !!right);
    const top = hor - Math.min(w * .5, hor * .62, 330) * size * 1.15, x = w * across, bw = b.offsetWidth;
    b.style.left = Math.max(12, Math.min(w - bw - 12, right ? x - bw + 44 : x - 44)) + 'px'; const y = top - b.offsetHeight - 16, btn = $('scenery'); b.style.top = y + 'px';
    b.style.visibility = y < btn.offsetTop + btn.offsetHeight + 6 && parseFloat(b.style.left) < btn.offsetLeft + btn.offsetWidth && parseFloat(b.style.left) + bw > btn.offsetLeft ? 'hidden' : ''; // no room on small screens
  }
  new ResizeObserver(quip).observe(hero);
  $('scenery').onclick = () => { scenery.change(); quip(); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const watch = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { if (!calm) e.target.play().catch(() => {}); } else e.target.pause(); }), { threshold: .2 });
  $('demos').append(...GAMES.map(game => {
    const s = el('section', 'demo'), words = el('div', 'words'), phone = el('div', 'phone'), v = el('video'), img = el('img'), go = el('a', 'btn', 'Play ' + game.title);
    s.style.setProperty('--c', game.color); go.href = '#play/' + game.id;
    v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.poster = 'clips/' + game.id + '.jpg'; v.src = 'clips/' + game.id + '.mp4'; v.controls = calm; v.setAttribute('aria-label', game.title + ' being played');
    img.src = game.cover; img.alt = ''; img.loading = 'lazy';
    words.append(el('h2', '', game.title), el('p', 'joke', game.joke), el('p', 'how', game.how), el('small', '', game.players), go);
    phone.append(v, img); s.append(words, phone); watch.observe(v); return s;
  }));
  $('crew').append(...GAMES.map(game => { const i = el('img'); i.src = game.cover; i.alt = ''; i.loading = 'lazy'; return i; }));

  // ---------- games ----------
  // The card outline: a raised tab on the left that steps down, with rounded corners. Drawn at the card's real size.
  function shape(w, h) {
    const r = 22, t = h * .06, m = w * .5;
    if (w < 300) return [`M0 ${t + r}Q0 ${t + 2} ${r} ${t + 1}L${w - r} .5Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}z`, ''];
    return [`M0 ${t + r}Q0 ${t + 2} ${r} ${t + 1}L${m - r} .5Q${m} 0 ${m + 7} ${r}L${m + 10} ${t + 9}L${w - r} ${t}Q${w} ${t} ${w} ${t + r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}z`,
      `M${m + 9} ${t + 9}L${w - r} ${t}Q${w} ${t} ${w} ${t + r}V${h - r}Q${w} ${h} ${w - r} ${h}H${m + 44}z`];
  }
  function drawShape(a) {
    const w = a.clientWidth, h = a.clientHeight; if (!w) return;
    const [all, light] = shape(w, h), s = a.querySelector('.shape');
    s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    s.innerHTML = `<path d="${all}" fill="${a.dataset.color}"/><path d="${light}" fill="#fff" fill-opacity=".13"/>`;
  }
  const sizes = new ResizeObserver(list => list.forEach(e => drawShape(e.target)));
  $('list').append(...GAMES.map(game => {
    const li = el('li'), a = el('a', 'card'), art = el('span', 'art'), img = el('img');
    a.href = '#play/' + game.id; a.dataset.color = game.color;
    img.src = game.cover; img.alt = ''; art.append(img);
    a.innerHTML = '<svg class="shape" aria-hidden="true"></svg>';
    a.append(art, el('h2', '', game.title), el('small', '', game.players));
    if (game.tag) a.append(el('span', 'tag', game.tag));
    li.append(a); sizes.observe(a);
    return li;
  }));

  // ---------- scores: read again on every visit ----------
  function drawScores() {
    $('best').replaceChildren(...GAMES.filter(g => g.best).map(game => {
      const li = el('li'), a = el('a'), tile = el('i'), img = el('img'), v = best(game);
      a.href = '#play/' + game.id; tile.style.setProperty('--c', game.color); img.src = game.cover; img.alt = ''; tile.append(img);
      a.append(tile, el('b', '', game.title), el('em', v ? '' : 'none', v || 'No score yet'));
      li.append(a); return li;
    }));
  }

  // ---------- me: the name is shared with the games ----------
  const FACES = [ // background, skin, hair, hair style
    ['#f0a0bf', '#ffd9c2', '#6b3a34', 'long'], ['#6cc4f5', '#f1bb94', '#2c2440', 'short'], ['#ffcb57', '#c98a63', '#33211f', 'curly'],
    ['#8fd6a4', '#ffe0cb', '#e0793f', 'bun'], ['#a98bf5', '#a86d4b', '#1d1a2c', 'short'], ['#ff9b7a', '#eeb590', '#4a2c5e', 'long']];
  function faceSvg([bg, skin, hair, style], i) {
    const back = style === 'long' ? `<path d="M24 50c0-44 52-44 52 0v36H24z" fill="${hair}"/>` : style === 'bun' ? `<circle cx="50" cy="15" r="11" fill="${hair}"/>` : '';
    const top = style === 'curly' ? [28, 39, 50, 61, 72].map((x, k) => `<circle cx="${x}" cy="${[37, 27, 23, 27, 37][k]}" r="11" fill="${hair}"/>`).join('') : `<path d="M27 50c-4-36 50-38 46 0-3-10-9-14-15-16-8 6-20 7-26 6-3 3-4 6-5 10z" fill="${hair}"/>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="f${i}" cx=".4" cy=".35" r=".75"><stop offset=".4" stop-color="${skin}"/><stop offset="1" stop-color="#b5654f"/></radialGradient></defs><rect width="100" height="100" fill="${bg}"/>${back}<path d="M18 104c2-24 18-28 32-28s30 4 32 28z" fill="#3a3d66"/><rect x="42" y="66" width="16" height="16" rx="7" fill="${skin}"/><ellipse cx="50" cy="51" rx="23" ry="25" fill="url(#f${i})"/>${top}<g fill="#2a2035"><ellipse cx="41" cy="54" rx="3.800" ry="4.800"/><ellipse cx="59" cy="54" rx="3.800" ry="4.800"/></g><g fill="#fff"><circle cx="42.500" cy="52" r="1.500"/><circle cx="60.500" cy="52" r="1.500"/></g><path d="M44 65q6 5 12 0" stroke="#a2453f" stroke-width="2.600" stroke-linecap="round" fill="none"/></svg>`;
  }
  let face = Math.min(5, Math.max(0, load('crew-face') | 0));
  function drawMe() {
    $('whoFace').innerHTML = faceSvg(FACES[face], 'me'); $('whoName').textContent = load('pyramid-name') || 'Add your name';
    [...$('faces').children].forEach((b, i) => b.setAttribute('aria-pressed', i === face));
  }
  FACES.forEach((f, i) => {
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Character ' + (i + 1)); b.innerHTML = '<span class="avatar">' + faceSvg(f, i) + '</span>';
    b.onclick = () => { face = i; save('crew-face', i); drawMe(); }; $('faces').append(b);
  });
  $('myName').oninput = () => { save('pyramid-name', $('myName').value.trim()); drawMe(); };
  $('who').onclick = () => { location.hash = 'me'; };

  // ---------- shortcuts ----------
  const online = !!window.SLAP_SERVER_URL; let how = 'create', room = 'bingo';
  $('lucky').onclick = () => { location.hash = 'play/' + GAMES[Math.floor(Math.random() * GAMES.length)].id; };
  $('create').hidden = $('join').hidden = !online;
  function openRoom(h) {
    how = h; $('roomTitle').textContent = h === 'create' ? 'Create a room' : 'Join a room'; $('roomGo').textContent = h === 'create' ? 'Create' : 'Join';
    $('roomCode').hidden = h === 'create'; $('roomCode').value = ''; $('roomNote').textContent = ''; $('room').showModal();
  }
  $('create').onclick = () => openRoom('create'); $('join').onclick = () => openRoom('join');
  for (const b of $('roomGame').children) b.onclick = () => { room = b.dataset.v; for (const o of $('roomGame').children) o.setAttribute('aria-pressed', o === b); };
  $('roomCancel').onclick = () => $('room').close();
  $('roomForm').onsubmit = e => {
    e.preventDefault(); const code = $('roomCode').value.trim().toUpperCase();
    if (how === 'join' && !/^[A-Z0-9]{5}$/.test(code)) { $('roomNote').textContent = 'Room codes have 5 characters.'; return; }
    $('room').close(); location.hash = 'play/' + room + '?' + how + (how === 'join' ? '=' + code : '');
  };

  // Each game runs in its own frame. Removing the frame stops its sound, microphone and connection.
  function stopGame() {
    const f = $('frame').firstChild;
    if (!f) return;
    try { f.contentWindow.speechSynthesis.cancel(); } catch (e) {}
    f.remove();
  }
  function startGame(game, options) {
    const f = el('iframe');
    f.title = game.title;
    f.allow = 'microphone; camera; autoplay; clipboard-read; clipboard-write';
    f.src = 'games/' + game.id + '/index.html' + (options ? '?' + options : '');
    f.onload = () => f.contentWindow.focus(); // so keyboard controls work straight away
    $('playing').textContent = game.title;
    $('frame').append(f);
  }

  // Addresses: #  (first screen)   #games  #scores  #me  (lobby tabs)   #play/<id>  (a game)   #play/<id>?create or ?join=CODE  (a room)
  function route(first) {
    const [hash, options] = location.hash.slice(1).split('?');
    const game = GAMES.find(g => hash === 'play/' + g.id);
    const tab = ['games', 'scores', 'me'].includes(hash) ? hash : hash.startsWith('play/') ? 'games' : '';
    const view = game ? 'player' : tab ? 'lobby' : 'home';
    stopGame(); if ($('room').open) $('room').close();
    for (const id of ['home', 'lobby', 'player']) $(id).hidden = id !== view;
    for (const id of ['games', 'scores', 'me']) $('tab-' + id).hidden = id !== tab;
    for (const a of $('tabs').children) a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    document.title = game ? game.title + ' | ' + NAME : NAME;
    drawMe();
    if (tab === 'scores') drawScores();
    if (tab === 'me') $('myName').value = load('pyramid-name') || '';
    if (game) startGame(game, options);
    if (first !== true) { scrollTo(0, 0); if (!game) $(tab ? 'tab-' + tab : 'home').querySelector('h1').focus({ preventScroll: true }); }
  }
  // Called by the Android app's back button. Returns false on the first screen, which closes the app.
  window.appBack = function () {
    if ($('room').open) { $('room').close(); return true; }
    if (!$('home').hidden) return false;
    location.hash = !$('player').hidden || $('tab-games').hidden ? 'games' : '';
    return true;
  };
  addEventListener('hashchange', route);
  route(true);
})();
