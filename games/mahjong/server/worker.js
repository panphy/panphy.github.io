/* The table server on Cloudflare: one Durable Object holds one table (room.js) and its connections.

     POST /tables            opens a table: { code }
     GET  /tables/482915     a WebSocket to it

   The first message must be { type: 'hello', protocol, key, name, face, back }. Later ones: act, choosing, face, hand, ready,
   leave, remove, admit, options, start, again (room.js), 'here' to show somebody is awake, or say, a phrase for the others to see. The text "ping" is answered "pong"
   without waking the table. Somebody who wants to join a game that has started is told { type: 'wait' } until the host has answered; a page that has sent none for a while is treated as gone.
   Every change is saved before anyone is told of it, so that a restart by Cloudflare can never take back a move
   that somebody has seen.
   The free plan allows 100,000 saved rows and 13,000 GB-s (29 hours awake) a day. The alarm, a row each time, is
   moved only when it would ring too late, and a short wait is a timer, which keeps the table awake. */
import { DurableObject } from 'cloudflare:workers';
import { secureInt } from '../js/tiles.js';
import { PROTOCOL, away, command, dueAt, enter, isWord, newRoom, stateFor, tick, withdraw } from './room.js';

const SILENT = 35000;  // pages ping every 10 s
const CHECK = 20000;   // how often silence is looked for while a person is awaited
const HELLO = 10000;   // how long a new connection has to say who it is
const SOCKETS = 8;     // connections to one table that have not said so yet
const SAVES = 40; const SAVED = 4000; // changes of face, hand or options that one table may make in a row, and how long until one more
const SAID = 4000;     // between two phrases from one person
const SOON = 1600;     // waits up to this long are timers: nearly all of the computer players' pauses
const CODE = /^\/tables\/(\d{6})$/;
const CLOSE = { refused: 4001, replaced: 4002, closed: 4003, noisy: 4008 };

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
        const free = String(secureInt(1000000)).padStart(6, '0');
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
      const open = this.ctx.getWebSockets().map((ws) => [ws, ws.deserializeAttachment()]).filter(([, held]) => held?.at && !held.key && !held.asking).sort((a, b) => a[1].at - b[1].at);
      for (const [ws] of open.slice(0, Math.max(0, open.length + 1 - SOCKETS))) this.refuse(ws, 'full');
      server.serializeAttachment({ key: null, at: Date.now() });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, data) {
    const now = Date.now();
    if (!this.room) { this.refuse(ws, 'none'); return; }
    if (typeof data !== 'string' || data.length > 1000 || this.noisy(ws, now)) { ws.close(CLOSE.noisy, 'noisy'); return; }
    let message;
    try { message = JSON.parse(data); } catch { return; }
    if (message === null || typeof message !== 'object') return;
    const held = ws.deserializeAttachment() ?? {}; const { key } = held;
    if (held.asking) { if (message.type === 'leave') { const done = withdraw(this.room, held.asking, now); this.refuse(ws, 'left'); await this.finish(done, now); } return; }
    if (!key) { if (message.type === 'hello') await this.hello(ws, message, now); return; }
    if (message.type === 'say') { this.pass(ws, held, message.word, now); return; }
    // Each of these is saved, and the day's share of saved rows is for playing.
    let changes = null;
    if (message.type === 'face' || message.type === 'hand' || message.type === 'options') {
      // Counted for the table, as anyone could start afresh with a new connection or another seat.
      const { n, at } = this.room.changes ?? { n: 0, at: now }; const spent = Math.max(0, n - (now - at) / SAVED);
      if (spent > SAVES - 1) { this.tell(ws, key, [], now); return; }
      changes = { n: spent + 1, at: now };
    }
    const done = command(this.room, key, message, now);
    if (!done) {
      // A page that acted on something already past gets the table as it is now.
      if (message.type === 'act' || message.type === 'ready') this.tell(ws, key, [], now);
      return;
    }
    if (changes) this.room.changes = changes;
    const gone = message.type === 'leave' ? key : done.removed;
    if (gone) for (const other of this.socketsOf(gone)) this.refuse(other, message.type === 'leave' ? 'left' : 'removed');
    await this.finish(done, now);
  }

  // Lets everybody know, first of all whoever was asking to join.
  async finish(done, now) { if (done) { this.relay(done, now); await this.settle(); } }
  relay(done, now) {
    for (const ws of done.asker ? this.askersOf(done.asker) : []) { if (done.why) this.refuse(ws, done.why); else ws.serializeAttachment({ key: done.asker, at: now }); }
    this.send(done, now);
  }

  // Tells the others what somebody says. It changes nothing at the table, so nothing is saved.
  pass(ws, held, word, now) {
    const seat = this.room.seats.findIndex((s) => s.key === held.key);
    if (seat < 0 || this.room.stage === 'lobby' || !isWord(word) || now - (held.said ?? 0) < SAID) return;
    ws.serializeAttachment({ ...held, said: now });
    for (const other of this.ctx.getWebSockets()) {
      if (other === ws || !other.deserializeAttachment()?.key) continue;
      try { other.send(JSON.stringify({ type: 'say', seat, word })); } catch { /* closing; its close event follows */ }
    }
  }

  async hello(ws, { protocol, key, name, face, back }, now) {
    if (protocol !== PROTOCOL) { this.refuse(ws, 'version'); return; }
    const { error, asking } = enter(this.room, { key, name, face, back }, now);
    if (error) { this.refuse(ws, error); return; }
    // The same person on a newer page, such as after a reload.
    for (const old of [...this.socketsOf(key), ...this.askersOf(key)]) { old.serializeAttachment({ key: null }); old.close(CLOSE.replaced, 'replaced'); }
    ws.serializeAttachment(asking ? { key: null, asking: key, at: now } : { key, at: now });
    if (asking) ws.send(JSON.stringify({ type: 'wait' }));
    this.send({ events: [], to: 'all' }, now);
    await this.settle();
  }

  async webSocketClose(ws) { await this.dropped(ws); }
  async webSocketError(ws) { await this.dropped(ws); }

  async dropped(ws) {
    const { key, asking } = ws.deserializeAttachment() ?? {};
    if (!key && !asking || !this.room) return;
    ws.serializeAttachment({ key: null });
    const now = Date.now();
    await this.finish(key ? away(this.room, key, now) : withdraw(this.room, asking, now), now);
  }

  async alarm() {
    if (!this.room) return;
    let now = Date.now();
    let changed = this.dropSilent(now);
    for (let i = 0; i < 8 && (dueAt(this.room, now) ?? Infinity) <= now; i++, now = Date.now()) {
      const done = tick(this.room, now);
      if (!done) break;
      if (done.closed) { await this.close(); return; }
      this.relay(done, now);
      changed = true;
    }
    await this.settle(changed);
  }

  // ---- connections ----

  socketsOf(key) { return this.ctx.getWebSockets().filter((ws) => ws.deserializeAttachment()?.key === key); }
  askersOf(key) { return this.ctx.getWebSockets().filter((ws) => ws.deserializeAttachment()?.asking === key); }

  tell(ws, key, events, now) {
    const seat = this.room.seats.findIndex((s) => s.key === key);
    if (seat < 0) return;
    try { ws.send(JSON.stringify(stateFor(this.room, seat, events, now))); } catch { /* closing; its close event follows */ }
  }

  send({ events, to }, now) {
    this.saved = false;
    for (const ws of this.ctx.getWebSockets()) {
      const { key } = ws.deserializeAttachment() ?? {};
      if (!key || to !== 'all' && !to.some((seat) => this.room.seats[seat].key === key)) continue;
      if (!this.saved) this.save();
      this.tell(ws, key, events, now);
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
      if (!held?.at || (held.key || held.asking ? now - heard < SILENT : now - held.at < HELLO)) continue;
      ws.serializeAttachment({ key: null });
      ws.close(CLOSE.closed, 'silent');
      const done = held.key ? away(this.room, held.key, now) : withdraw(this.room, held.asking, now);
      if (done) { this.relay(done, now); changed = true; }
    }
    // After a restart a connection may be gone without ever having closed.
    for (const { key } of this.room.seats) {
      const done = key !== null && !this.socketsOf(key).length && away(this.room, key, now);
      if (done) { this.send(done, now); changed = true; }
    }
    const { asking } = this.room;
    if (asking && !this.askersOf(asking.key).length) { this.relay(withdraw(this.room, asking.key, now), now); changed = true; }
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

  save() { this.ctx.storage.kv.put('room', this.room); this.saved = true; }

  async settle(changed = true) {
    const now = Date.now();
    if (changed && !this.saved) this.save();
    this.saved = false;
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
