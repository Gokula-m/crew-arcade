// Online rooms for the two bingo games: runs the game, and introduces players' browsers to each other for voice chat.
// The voices themselves go directly between the players, not through this server.
import { randomUUID } from 'crypto';
import { MAX_PLAYERS } from './web/games/pyramid-bingo/engine.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', GRACE_MS = 25000, MAX_PER_SEC = 60;
export const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Player';
export const pick = n => Number.isInteger(n) && n >= 0 && n < 64 ? n : 0; // character and background, as numbers

export function newCode(taken) { let code; do code = Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); while (taken.has(code)); return code; }

// space: the address players connect to. Table: the rules; Table.MOVES lists what a player may send.
export function openRooms(server, space, Table) {
  const io = server.of(space), rooms = new Map();
  const newRoom = () => {
    const code = newCode(rooms), room = { code, seats: new Map() }; // player id -> { key, socket, timer }
    room.table = new Table(() => io.to(code).emit('state', { ...room.table.view(), code, host: room.table.players[0]?.id }));
    rooms.set(code, room); return room;
  };
  io.on('connection', socket => {
    let room = null, id = null, count = 0, since = Date.now();
    const on = (event, fn) => socket.on(event, (data, reply) => {
      if (Date.now() - since > 1000) { since = Date.now(); count = 0; }
      if (++count > MAX_PER_SEC) return;
      fn(data && typeof data === 'object' ? data : {}, typeof reply === 'function' ? reply : () => {});
    });
    const sit = (r, pid, reply) => {
      room = r; id = pid;
      const seat = r.seats.get(pid); clearTimeout(seat.timer); seat.socket = socket.id;
      const others = [...r.seats].filter(([p, s]) => p !== pid && s.socket).map(([p]) => p);
      socket.join(r.code); reply({ ok: true, code: r.code, id: pid, key: seat.key, others });
    };
    const quit = () => {
      if (!room) return;
      const r = room; room = null; socket.leave(r.code); drop(r, id);
    };
    const drop = (r, pid) => {
      const seat = r.seats.get(pid); if (!seat) return;
      clearTimeout(seat.timer); r.seats.delete(pid);
      if (!r.seats.size) { r.table.close(); rooms.delete(r.code); return; }
      io.to(r.code).emit('gone', { id: pid }); r.table.remove(pid);
    };

    on('create', (d, reply) => {
      if (room) return reply({ ok: false });
      const r = newRoom(); enter(r, d, reply);
    });
    on('join', (d, reply) => {
      if (room) return reply({ ok: false });
      const r = rooms.get(String(d.code ?? '').toUpperCase());
      if (!r) return reply({ ok: false, error: 'No room with that code. Check it and try again.' });
      const seat = r.seats.get(d.id);
      if (seat && d.key === seat.key) { // same person coming back after losing the connection
        sit(r, d.id, reply); io.to(r.code).emit('gone', { id: d.id }); return r.table.setAway(d.id, false);
      }
      if (r.table.playing) return reply({ ok: false, error: 'That game has already started. Ask them to finish first.' });
      if (r.seats.size >= MAX_PLAYERS) return reply({ ok: false, error: 'That room is full (5 players).' });
      enter(r, d, reply);
    });
    const enter = (r, d, reply) => {
      const pid = randomUUID().slice(0, 8);
      r.seats.set(pid, { key: randomUUID() });
      sit(r, pid, reply); r.table.add(pid, cleanName(d.name), { face: pick(d.face), tint: pick(d.tint) });
    };
    on('start', d => { if (room && room.table.players[0]?.id === id) room.table.start(d.size); });
    for (const [move, field] of Object.entries(Table.MOVES)) on(move, d => room?.table[move](id, d[field]));
    on('signal', d => { // voice chat setup, passed on only to someone in the same room
      const to = room?.seats.get(d.to)?.socket;
      if (to) io.to(to).emit('signal', { from: id, data: d.data });
    });
    on('mic', d => { if (room) socket.to(room.code).emit('mic', { id, on: !!d.on }); });
    on('leave', quit);
    socket.on('disconnect', () => {
      if (!room || room.seats.get(id)?.socket !== socket.id) return;
      const r = room, seat = r.seats.get(id); seat.socket = null;
      r.table.setAway(id, true);
      seat.timer = setTimeout(() => drop(r, id), GRACE_MS);
    });
  });
}
