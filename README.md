# Crew Arcade

One app, several small games. Home → **Play** → pick a game in the lobby → play. The lobby also has room shortcuts, best scores, and your name and character.

## Run it

```bash
npm install     # first time only
npm start       # then open http://localhost:3000
```

The one server does two jobs: it serves the site, and it runs the online rooms for Slapstorm and the two bingo games.

## Android app

`android/` packs the same `web/` folder into an Android app. Rebuild it after changing the website (needs the Android SDK, Gradle 8.14 and JDK 24): `gradle assembleDebug` inside `android/`.

## Microphone

Scream Chicken is controlled by voice. Browsers only allow the microphone on `localhost` or an `https://` address, so opening `http://<your-computer's-ip>:3000` on a phone will show the games but not let that one hear you. Put the app online with https to play it on phones.

## Bingo voice chat

Voices travel directly between the players' devices (WebRTC); the server only introduces them. This needs an `https://` address on phones. Some mobile networks block direct connections; if friends can't hear each other there, add a TURN relay in `web/games/slapstorm/config.js`.

Each bingo game has its rules in its own `engine.js`, used by both the server and the browser. `rooms.js` runs the online rooms; `web/room.js`, `web/room.css` and `web/voice.js` are what both games share in the browser.

## Backgrounds

`web/scenes.js` holds the eight animated backgrounds (meadow, frozen world, bathroom, alien farm, kitchen, sea, candy land, dino party). Every game takes the next one from a shared shuffled pile for each round. To add one, add an entry to `LIST` and, if needed, new characters to `CAST`.

## Add a game

Shared colours, buttons and panels are in `web/ui.css`.

1. Put the game in `web/games/<id>/`, with an `index.html`.
2. Put a cover picture in `web/covers/`.
3. Add an entry (title, colour, players, cover, joke, how) to `web/games.js`.
4. Put a short upright gameplay clip in `web/clips/<id>.mp4`, with its first picture as `<id>.jpg`, for the landing page.

## Put it online

Use any host that runs Node 18+ (Render, Railway, Fly.io, a VPS): build with `npm install`, start with `npm start`. Set `ALLOWED_ORIGINS` to your site's address.

If you host `web/` on its own (GitHub Pages, Netlify), everything works except online play. For that, run the server elsewhere and put its URL in `web/games/slapstorm/config.js`.

Before publishing, make sure you have the rights to Slapstorm's music, `web/games/slapstorm/assets/bgm.mp3`.

## Characters and scores

The 24 characters are drawn in `web/faces.js`; add one by adding a line to `LIST`. When a game ends, players get 10, 6, 3, 1 and 1 points. The server keeps the score only while the room is open, and nothing is stored after that.

## Snake Battle

`arenas.js` runs the online arenas and `web/games/snake-battle/engine.js` holds the rules, which the browser also uses for practice. "Play with everyone" puts up to 20 people in one arena and opens another when it is full. Computer snakes fill the space while few people are online.
