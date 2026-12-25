// The list of games shown in the lobby. The first ones get wide cards. To add a game:
//   1. put its files in  games/<id>/  with an index.html
//   2. put a cover picture in  covers/  (transparent background, character at the bottom)
//   3. add an entry here (joke and how appear on the landing page)
//   4. put a short gameplay clip and its first picture in  clips/<id>.mp4  and  clips/<id>.jpg
window.GAMES = [
  {
    id: 'snake-battle',
    joke: 'Small snake. Big opinions. No brakes.',
    how: 'Everyone slithers in the same arena. Eat dots, grow long and block the others. If your mouth touches a snake, you become lunch.',
    color: '#d2761a',
    title: 'Snake Battle',
    tag: 'New',
    players: window.SLAP_SERVER_URL ? '1 to 20 players' : '1 player',
    cover: 'covers/snake-battle.svg',
    best: { key: 'snake-best', show: v => 'Longest ' + v }
  },
  {
    id: 'bingo',
    joke: 'Make a line. Shout. Annoy everyone.',
    how: 'Fill your card, call a number and strike out B-I-N-G-O before your friends do. Voice chat is live, so they will hear you celebrate.',
    color: '#1f7f88',
    title: 'Bingo 5×5',
    tag: 'New',
    players: window.SLAP_SERVER_URL ? '1 to 5 players' : '1 player',
    cover: 'covers/bingo.svg',
    best: { key: 'bingo-wins', show: v => v + (v === 1 ? ' win' : ' wins') }
  },
  {
    id: 'moon-hop',
    joke: 'The ball never stops. Neither will you.',
    how: 'Slide left and right to land on every tile while the music gets faster and faster. The penguin is watching.',
    color: '#6a35dc',
    title: 'Moon Hop',
    players: '1 player',
    cover: 'covers/moon-hop.svg',
    best: { key: 'moon-hop-best', show: v => 'Best ' + v }
  },
  {
    id: 'scream-chicken',
    joke: 'Your neighbours will have questions.',
    how: 'Talk and the chicken walks. Shout and it jumps. Yes, out loud. No, there are no buttons.',
    color: '#648f33',
    title: 'Scream Chicken',
    players: '1 player',
    cover: 'covers/scream-chicken.svg',
    best: { key: 'scream-chicken-best', show: v => 'Best ' + v.toFixed(2) + ' s' }
  },
  {
    id: 'slapstorm',
    joke: 'Finally, a way to slap Monday.',
    how: 'Put a friend’s face on the fighter, drag back and let go. No friends are harmed, only their dignity.',
    color: '#c9506a',
    title: 'Slapstorm',
    players: window.SLAP_SERVER_URL ? '1 or 2 players' : '1 player',
    cover: 'covers/slapstorm.svg',
    best: { key: 'ss_best', show: v => 'Best ' + v + ' pts' }
  },
  {
    id: 'sos',
    joke: 'The only emergency that needs a pencil.',
    how: 'Drop an S or an O, spell SOS and steal another turn. The computer looks innocent. It is not.',
    color: '#4a72d8',
    title: 'SOS',
    players: '1 or 2 players',
    cover: 'covers/sos.svg'
  },
  {
    id: 'pyramid-bingo',
    joke: '55 bricks and one very smug winner.',
    how: 'Call numbers and scratch your pyramid down to nothing. Bring up to four friends, or lose to a robot named Robo.',
    color: '#bb692e',
    title: 'Pyramid Bingo',
    players: window.SLAP_SERVER_URL ? '1 to 5 players' : '1 player',
    cover: 'covers/pyramid-bingo.svg',
    best: { key: 'pyramid-wins', show: v => v + (v === 1 ? ' win' : ' wins') }
  }
];
