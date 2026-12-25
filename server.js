import express from 'express';
import http from 'http';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { openRooms } from './rooms.js';
import { openArenas } from './arenas.js';
import { Table } from './web/games/pyramid-bingo/engine.js';
import { Bingo } from './web/games/bingo/engine.js';

const PORT = process.env.PORT || 3000;
const ORIGINS = (process.env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim()).filter(Boolean);
const ROOM = /^ss-[a-z0-9]{5}$/;
const TOPICS = new Set(['hello','img','start','atk','dodge','launch','hit','miss','dd','sync','end','ping','bye']);
const MAX_MSG_BYTES = 4096, MAX_PER_SEC = 80;

const app = express();
app.use(express.static(fileURLToPath(new URL('./web', import.meta.url))));
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: ORIGINS.includes('*') ? '*' : ORIGINS },
  maxHttpBufferSize: 8 * 1024,
});
openRooms(io, '/pyramid', Table);
openRooms(io, '/bingo', Bingo);
openArenas(io);
app.get('/health', (_req, res) => res.json({ ok: true, rooms: [...io.sockets.adapter.rooms.keys()].filter(k => ROOM.test(k)).length }));

io.on('connection', socket => {
  let room = null, count = 0, windowStart = Date.now();
  const leave = () => {
    if (!room) return;
    socket.to(room).emit('msg', { room, t: 'bye', d: {}, from: socket.id });
    socket.leave(room); room = null;
  };
  socket.on('join', (p, cb) => {
    cb = typeof cb === 'function' ? cb : () => {};
    const name = p && typeof p.room === 'string' ? p.room : '';
    if (!ROOM.test(name)) return cb({ ok: false, error: 'bad room' });
    if (room) leave();
    const size = io.sockets.adapter.rooms.get(name)?.size || 0;
    if (size >= 2) return cb({ ok: false, error: 'full' });
    socket.join(name); room = name; cb({ ok: true });
  });
  socket.on('msg', m => {
    const now = Date.now();
    if (now - windowStart > 1000) { windowStart = now; count = 0; }
    if (++count > MAX_PER_SEC) return;
    if (!room || !m || m.room !== room || !TOPICS.has(m.t)) return;
    let size = 0; try { size = Buffer.byteLength(JSON.stringify(m.d ?? null)); } catch { return; }
    if (size > MAX_MSG_BYTES) return;
    socket.to(room).emit('msg', { room, t: m.t, d: m.d, from: socket.id });
  });
  socket.on('leave', leave);
  socket.on('disconnect', leave);
});

// Graceful shutdown
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { io.close(); server.close(() => process.exit(0)); });
server.listen(PORT, () => console.log(`Crew Arcade is running: http://localhost:${PORT}`));
