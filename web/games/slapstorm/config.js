// Slapstorm's 2-player mode and Pyramid Bingo's rooms need the server (server.js) running on the internet.
// Put its address here, e.g. 'https://crew-arcade.onrender.com', then rebuild the app.
// While this is empty, the Android app hides online play. In a browser, the page's own server is used.
var ONLINE_SERVER = '';
// Voice chat connects players directly. Some mobile networks block that; adding a TURN relay here fixes it:
// window.VOICE_RELAY = { urls: 'turn:example.com:3478', username: 'name', credential: 'password' };
window.SLAP_SERVER_URL = ONLINE_SERVER ||
  (/^http/.test(location.protocol) && location.hostname !== 'appassets.androidplatform.net' ? location.origin : '');
