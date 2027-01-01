/* The table server on Cloudflare: one Durable Object holds one table (room.js) and its connections.

     POST /tables            opens a table: { code }
     GET  /tables/1204       a WebSocket to it

   The first message must be { type: 'hello', protocol, key, name, back }. Later ones: act, ready, leave, remove,
   options, start, again (room.js), or 'here' to show somebody is awake. The text "ping" is answered "pong"
   without waking the table; a page that has sent none for a while is treated as gone.
   The free plan allows 100,000 saved rows and 13,000 GB-s (29 hours awake) a day. So each move is kept on the
   players' connections, which is free and outlives sleep, and is saved at the moments that matter or when the last
   save is KEEP old. Only when Cloudflare restarts the table, which also cuts the connections, does a hand go back to that
   save. The alarm, a row each time, is moved only when it would ring too late, and a short wait is a timer,
   which keeps the table awake. */
import { DurableObject } from 'cloudflare:workers';
import { secureInt } from '../js/tiles.js';
import { PROTOCOL, away, command, dueAt, enter, newRoom, stateFor, tick } from './room.js';

const SILENT = 35000;  // pages ping every 10 s
const CHECK = 20000;   // how often silence is looked for while a person is awaited
const HELLO = 10000;   // how long a new connection has to say who it is
const SOCKETS = 8;     // connections to one table that have not said so yet
const SAVES = 20; const SAVED = 4000; // changes of face or options that one connection may make in a row, and how long until one more
const KEEP = 30000;    // how much play a restart may cost at most
const SOON = 1400;     // waits up to this long are timers: most of the computer players' pauses
const ROOMY = 7000;    // characters of a table that surely fit on a connection, which holds 16 KB
const CODE = /^\/tables\/(\d{4})$/;
export const CLOSE = { refused: 4001, replaced: 4002, closed: 4003, noisy: 4008 };

const allowed = (env, origin) => origin !== null && env.ORIGINS.split(' ').includes(origin);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const headers = { Vary: 'Origin', 'Cache-Control': 'no-store' };
    if (!allowed(env, origin)) return new Response('Not from here', { status: 403, headers });
    headers['Access-Control-Allow-Origin'] = origin;
    const visitor = request.headers.get('CF-Connecting-IP') ?? 'local';
    const code = url.pathname.match(CODE)?.[1];

    if (url.pathname === '/tables' && request.method === 'POST') {
      if (!(await env.OPENING.limit({ key: visitor })).success) return Response.json({ error: 'busy' }, { status: 429, headers });
      for (let i = 0; i < 12; i++) {
        const free = String(secureInt(10000)).padStart(4, '0');
        if (await env.TABLES.getByName(free).open(free)) return Response.json({ code: free }, { headers });
      }
      return Response.json({ error: 'busy' }, { status: 503, headers });
    }
    if (code && request.headers.get('Upgrade') === 'websocket') {
      // Also stops anyone trying codes one after another.
      if (!(await env.JOINING.limit({ key: visitor })).success) return Response.json({ error: 'busy' }, { status: 429, headers });
      return env.TABLES.getByName(code).fetch(request);
    }
    return new Response('Not found', { status: 404, headers });
  }
};

export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.room = ctx.storage.kv.get('room') ?? null;
    if (this.room && !ctx.getWebSockets().filter((ws) => this.catchUp(ws)).length) this.room.move += 1000; // perhaps gone back: no page may take this for a move it has seen
    this.counts = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async open(code) {
    if (this.room) return false;
    this.room = newRoom(code, Date.now());
    await this.settle();
    return true;
  }

  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    if (!this.room) this.refuse(server, 'none');
    else {
      // Whoever has not said who they are makes room first, so that nobody can fill the table with idle connections.
      const open = this.ctx.getWebSockets().map((ws) => [ws, ws.deserializeAttachment()]).filter(([, held]) => held?.at && !held.key).sort((a, b) => a[1].at - b[1].at);
      for (const [ws] of open.slice(0, Math.max(0, open.length + 1 - SOCKETS))) this.refuse(ws, 'full');
      server.serializeAttachment({ key: null, at: Date.now() });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, data) {
    const now = Date.now();
    this.catchUp(ws);
    if (!this.room) { this.refuse(ws, 'none'); return; }
    if (typeof data !== 'string' || data.length > 1000 || this.noisy(ws, now)) { ws.close(CLOSE.noisy, 'noisy'); return; }
    let message;
    try { message = JSON.parse(data); } catch { return; }
    if (message === null || typeof message !== 'object') return;
    const held = ws.deserializeAttachment() ?? {}; const { key } = held;
    if (!key) { if (message.type === 'hello') await this.hello(ws, message, now); return; }
    // Each of these is saved, and the day's share of saved rows is for playing.
    if (message.type === 'face' || message.type === 'options') {
      const spent = Math.max(0, (held.spent ?? 0) - (now - (held.last ?? now)) / SAVED);
      if (spent > SAVES - 1) { this.tell(ws, key, [], now); return; }
      ws.serializeAttachment({ ...held, spent: spent + 1, last: now });
    }
    const done = command(this.room, key, message, now);
    if (!done) {
      // A page that acted on something already past gets the table as it is now.
      if (message.type === 'act' || message.type === 'ready') this.tell(ws, key, [], now);
      return;
    }
    const gone = message.type === 'leave' ? key : done.removed;
    if (gone) for (const other of this.socketsOf(gone)) this.refuse(other, message.type === 'leave' ? 'left' : 'removed');
    this.send(done, now);
    await this.settle();
  }

  async hello(ws, { protocol, key, name, face, back }, now) {
    if (protocol !== PROTOCOL) { this.refuse(ws, 'version'); return; }
    const { seat, error } = enter(this.room, { key, name, face, back }, now);
    if (error) { this.refuse(ws, error); return; }
    // The same person on a newer page, such as after a reload.
    for (const old of this.socketsOf(key)) { old.serializeAttachment({ key: null }); old.close(CLOSE.replaced, 'replaced'); }
    ws.serializeAttachment({ key, at: now });
    this.send({ events: [], to: 'all' }, now);
    await this.settle();
    return seat;
  }

  async webSocketClose(ws) { await this.dropped(ws); }
  async webSocketError(ws) { await this.dropped(ws); }

  async dropped(ws) {
    this.catchUp(ws); // a table woken by this may not find the connection on its list any more
    const { key } = ws.deserializeAttachment() ?? {};
    if (!key || !this.room) return;
    ws.serializeAttachment({ key: null });
    const now = Date.now();
    const done = away(this.room, key, now);
    if (done) { this.send(done, now); await this.settle(); }
  }

  async alarm() {
    if (!this.room) return;
    let now = Date.now();
    let changed = this.dropSilent(now);
    for (let i = 0; i < 8 && (dueAt(this.room, now) ?? Infinity) <= now; i++, now = Date.now()) {
      const done = tick(this.room, now);
      if (!done) break;
      if (done.closed) { await this.close(); return; }
      this.send(done, now);
      changed = true;
    }
    await this.settle(changed);
  }

  // ---- connections ----

  socketsOf(key) { return this.ctx.getWebSockets().filter((ws) => ws.deserializeAttachment()?.key === key); }

  tell(ws, key, events, now) {
    const seat = this.room.seats.findIndex((s) => s.key === key);
    if (seat < 0) return;
    try { ws.send(JSON.stringify(stateFor(this.room, seat, events, now))); } catch { /* closing; its close event follows */ }
  }

  send({ events, to }, now) {
    for (const ws of this.ctx.getWebSockets()) {
      const { key } = ws.deserializeAttachment() ?? {};
      if (!key) continue;
      if (to === 'all' || to.some((seat) => this.room.seats[seat].key === key)) this.tell(ws, key, events, now);
    }
  }

  refuse(ws, why) {
    ws.serializeAttachment({ key: null });
    try { ws.send(JSON.stringify({ type: 'refused', why })); ws.close(CLOSE.refused, why); } catch { /* already gone */ }
  }

  // A phone that is locked or out of range often leaves its connection open but silent.
  dropSilent(now) {
    let changed = false;
    for (const ws of this.ctx.getWebSockets()) {
      const held = ws.deserializeAttachment();
      const heard = Math.max(held?.at ?? 0, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
      if (!held?.at || (held.key ? now - heard < SILENT : now - held.at < HELLO)) continue;
      ws.serializeAttachment({ key: null });
      ws.close(CLOSE.closed, 'silent');
      const done = held.key && away(this.room, held.key, now);
      if (done) { this.send(done, now); changed = true; }
    }
    // After a restart a connection may be gone without ever having closed.
    for (const { key } of this.room.seats) {
      const done = key !== null && !this.socketsOf(key).length && away(this.room, key, now);
      if (done) { this.send(done, now); changed = true; }
    }
    return changed;
  }

  noisy(ws, now) {
    const seen = this.counts.get(ws);
    const count = seen && now - seen.since < 10000 ? seen : { since: now, n: 0 };
    count.n++;
    this.counts.set(ws, count);
    return count.n > 60;
  }

  // ---- keeping it ----

  // Takes the table from a connection if it is newer there. False if it has none.
  catchUp(ws) {
    const { table } = ws.deserializeAttachment() ?? {};
    if (!table || !this.room) return false;
    if (table.n >= (this.room.n ?? 0)) this.room = JSON.parse(table.room);
    return true;
  }

  keep(now) {
    const { room } = this;
    const mark = [room.stage, room.game?.hands, room.game?.phase === 'over', ...room.seats.map((s) => `${s.key} ${s.away === null}`)].join();
    const save = room.stage === 'lobby' || mark !== room.mark || now - (room.saved ?? 0) >= KEEP;
    room.n = (room.n ?? 0) + 1;
    if (save) Object.assign(room, { mark, saved: now });
    const text = JSON.stringify(room); let copies = 0;
    if (text.length <= ROOMY) {
      for (const ws of this.ctx.getWebSockets()) {
        const held = ws.deserializeAttachment();
        if (held?.key) try { ws.serializeAttachment({ ...held, table: { n: room.n, room: text } }); copies++; } catch { /* closing */ }
      }
    }
    if (save || !copies) this.ctx.storage.kv.put('room', room);
  }

  async settle(changed = true) {
    const now = Date.now();
    if (changed) this.keep(now);
    const connected = this.room.seats.some((s) => s.key !== null && s.away === null);
    const next = dueAt(this.room, now) ?? Infinity;
    clearTimeout(this.timer);
    const short = connected && next - now <= SOON; // the alarm then only makes sure of a table that is restarted meanwhile
    if (short) this.timer = setTimeout(() => this.alarm(), Math.max(0, next - now));
    const due = Math.min(short ? Infinity : next, connected ? now + CHECK : Infinity);
    if (due === Infinity) return;
    const set = await this.ctx.storage.getAlarm();
    if (set === null || set > due) await this.ctx.storage.setAlarm(due);
  }

  async close() {
    for (const ws of this.ctx.getWebSockets()) this.refuse(ws, 'closed');
    this.room = null;
    clearTimeout(this.timer);
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
}
