// Online arenas for Snake Battle. "Play now" puts everyone into the same open arena until it is full; friends can make their own with a code.
import { Arena, keepTime, MAX_PEOPLE } from './web/games/snake-battle/engine.js';
import { cleanName, pick, newCode } from './rooms.js';

const MAX_PER_SEC = 45;
export function openArenas(server) {
  const io = server.of('/snake'), arenas = new Map(); // code -> { code, open, arena, stop }
  const make = (open, bots) => {
    const code = newCode(arenas), r = { code, open, arena: new Arena(people => bots ? Math.max(open ? 3 : 2, (open ? 10 : 7) - people) : 0) };
    r.stop = keepTime(() => io.to(code).emit('snap', r.arena.tick()));
    arenas.set(code, r); return r;
  };
  io.on('connection', socket => {
    let room = null, who = null, snake = 0, count = 0, since = Date.now();
    const on = (event, fn) => socket.on(event, (data, reply) => {
      if (Date.now() - since > 1000) { since = Date.now(); count = 0; }
      if (++count > MAX_PER_SEC) return;
      fn(data && typeof data === 'object' ? data : {}, typeof reply === 'function' ? reply : () => {});
    });
    const leave = () => {
      if (!room) return;
      const r = room; room = null; socket.leave(r.code); r.arena.remove(snake);
      if (--r.arena.people === 0) { r.stop(); arenas.delete(r.code); }
    };
    on('enter', (d, reply) => {
      if (room) return reply({ ok: false });
      let r;
      if (d.how === 'join') {
        r = arenas.get(String(d.code ?? '').toUpperCase());
        if (!r) return reply({ ok: false, error: 'No arena with that code. Check it and try again.' });
        if (r.arena.people >= MAX_PEOPLE) return reply({ ok: false, error: 'That arena is full (' + MAX_PEOPLE + ' players).' });
      } else if (d.how === 'create') r = make(false, d.bots !== false);
      else r = [...arenas.values()].find(a => a.open && a.arena.people < MAX_PEOPLE) || make(true, true);
      room = r; r.arena.people++; who = { name: cleanName(d.name), face: pick(d.face), tint: pick(d.tint) % 8 };
      snake = r.arena.add(who); socket.join(r.code);
      reply({ ok: true, code: r.open ? '' : r.code, id: snake, state: r.arena.state() });
    });
    on('go', d => { if (room) room.arena.steer(snake, d.a, d.b); });
    on('again', (d, reply) => { if (!room || room.arena.snakes.has(snake)) return reply({ ok: false }); snake = room.arena.add(who); reply({ ok: true, id: snake }); });
    on('leave', leave);
    socket.on('disconnect', leave);
  });
}
