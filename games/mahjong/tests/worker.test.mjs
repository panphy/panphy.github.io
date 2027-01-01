// The table server itself (server/worker.js), on a small stand-in for Cloudflare with a clock that the tests move.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({ resolve: (name, context, next) => (name === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(name, context)) });
let now = 1e12; Date.now = () => now;
class Socket { // the server's end
  held = null; out = []; open = true; heard = null;
  serializeAttachment(x) { this.held = structuredClone(x); } deserializeAttachment() { return structuredClone(this.held); }
  send(text) { assert.ok(this.open, 'sent to a closed connection'); this.out.push(JSON.parse(text)); } close(code) { this.open = false; this.code = code; }
  get last() { return this.out.at(-1); }
}
let made = null;
Object.assign(globalThis, { WebSocketRequestResponsePair: class {}, WebSocketPair: class { constructor() { this[0] = {}; this[1] = made = new Socket(); } }, Response: class { constructor(body, more) { Object.assign(this, more); } } });
let timer = null; globalThis.setTimeout = (call, ms) => (timer = { call, at: now + ms }); globalThis.clearTimeout = (t) => { if (t && t === timer) timer = null; };
const { Table } = await import('../server/worker.js'); const { choose } = await import('../js/bot.js');

async function table() {
  timer = null; const sockets = []; const kept = new Map(); const ctx = { rows: 0, alarm: null };
  const storage = { kv: { get: (k) => structuredClone(kept.get(k)), put: (k, v) => { ctx.rows++; kept.set(k, structuredClone(v)); } }, getAlarm: async () => ctx.alarm, setAlarm: async (at) => { ctx.rows++; ctx.alarm = at; }, deleteAlarm: async () => { ctx.alarm = null; }, deleteAll: async () => kept.clear() };
  Object.assign(ctx, { storage, setWebSocketAutoResponse() {}, acceptWebSocket: (ws) => sockets.push(ws), getWebSockets: () => [...sockets], getWebSocketAutoResponseTimestamp: (ws) => ws.heard && new Date(ws.heard) }); // closed ones stay on the list: the slowest network there is
  let room = new Table(ctx, {}); await room.open('1204');
  const sleep = () => { room = new Table(ctx, {}); return room; }; // what is not kept somewhere is forgotten
  const restart = () => { for (const ws of sockets.splice(0)) { ws.open = false; ws.held = null; } timer = null; return sleep(); };
  const say = (ws, message) => room.webSocketMessage(ws, JSON.stringify(message));
  const connect = async () => { await room.fetch(); return made; };
  const hello = async (name, more = {}) => { const ws = await connect(); if (ws.open) await say(ws, { type: 'hello', protocol: 1, key: name.repeat(20).slice(0, 20), name, ...more }); return ws; };
  const pass = async (ms, awake = []) => { const end = now + ms; for (;;) { const at = Math.min(ctx.alarm ?? Infinity, timer?.at ?? Infinity); if (at > end) break; now = Math.max(now, at); for (const ws of awake) ws.heard = now; if (timer?.at <= now) { const { call } = timer; timer = null; await call(); } else { ctx.alarm = null; await room.alarm(); } } now = end; };
  // Everybody plays at once, for `ms` or until `stop`.
  const play = async (people, ms, each = () => {}) => { for (const end = now + ms; now < end && room.room.stage === 'play';) { for (const ws of people) { const { seen, move } = ws.last; if (seen?.phase === 'over') await say(ws, { type: 'ready', move }); else if (seen?.actions.length) await say(ws, { type: 'act', move, action: choose(seen) }); } await pass(250, people); each(); } };
  return { ctx, get room() { return room; }, say, connect, hello, pass, play, sleep, restart };
}

test('idle connections cannot keep a player out', async () => {
  const { connect, hello, pass } = await table(); const ann = await hello('Ann');
  const strangers = []; for (let i = 0; i < 30; i++) strangers.push(await connect());
  assert.ok(strangers.filter((ws) => ws.open).length <= 8);
  assert.equal((await hello('Ann', { back: true })).last.type, 'state'); assert.equal((await hello('Bo')).last.type, 'state'); assert.equal(ann.open, false);
  const bo = await hello('Bo', { back: true }); for (let i = 0; i < 4; i++) await pass(20000, [bo, ...strangers]); // even if they answer pings
  assert.equal(strangers.filter((ws) => ws.open).length, 0); assert.ok(bo.open);
});
test('the same player may come back again and again', async () => {
  const { hello } = await table(); for (let i = 0; i < 40; i++) assert.equal((await hello('Ann', { back: i > 0 })).last.type, 'state');
});
test('changes that are not moves are saved only so often', async () => {
  const { ctx, say, hello, pass } = await table(); const ann = await hello('Ann'); await pass(1); const before = ctx.rows;
  for (let s = 0; s < 60; s++) { now += 1000; for (let i = 0; i < 5; i++) await say(ann, { type: 'face', face: i % 2 ? 'popo' : 'zai' }); }
  assert.ok(ctx.rows - before <= 36, `${ctx.rows - before} rows`); assert.ok(ann.open);
  now += 90000; const rows = ctx.rows; for (let i = 0; i < 9; i++) await say(ann, { type: 'options', options: { rounds: 1 + i % 4 } }); assert.equal(ctx.rows - rows, 9); assert.equal(ann.last.options.rounds, 1);
});
test('a silent page loses its connection but keeps its seat', async () => {
  const { room, hello, pass } = await table(); const ann = await hello('Ann'); const bo = await hello('Bo'); await pass(70000, [bo]);
  assert.equal(ann.open, false); assert.ok(bo.open); assert.equal(bo.last.seats[0].here, false); assert.equal((await hello('Ann', { back: true })).last.seats[0].here, true); assert.ok(room.room);
});

test('a table asleep forgets nothing, though few moves are saved', async () => {
  const t = await table(); const people = [await t.hello('Ann'), await t.hello('Bo')]; await t.say(people[0], { type: 'start' }); const { rows } = t.ctx; const first = t.room.room.move; let slept = 0;
  await t.play(people, 15 * 60000, () => { if (timer || slept > 400) return; slept++; const was = JSON.stringify(t.room.room); assert.equal(JSON.stringify(t.sleep().room), was); });
  const moves = t.room.room.move - first; assert.ok(slept > 100 && moves > 200); assert.ok(t.ctx.rows - rows < moves, `${t.ctx.rows - rows} rows for ${moves} moves`);
});
test('a dropped connection that wakes the table still holds the last move', async () => {
  const t = await table(); const ann = await t.hello('Ann'); await t.say(ann, { type: 'start' }); await t.play([ann], 60000); const { move, game } = t.room.room;
  ann.open = false; const list = t.ctx.getWebSockets; t.ctx.getWebSockets = () => []; const room = t.sleep(); await room.webSocketClose(ann); t.ctx.getWebSockets = list;
  assert.equal(room.room.move, move); assert.deepEqual(room.room.game, game); assert.notEqual(room.room.seats.find((s) => s.key).away, null);
  assert.equal(t.sleep().room.seats.find((s) => s.key).away, room.room.seats.find((s) => s.key).away, 'and it is saved');
});
test('after a restart the hand goes back half a minute at most, and everyone can go on', async () => {
  const t = await table(); let people = [await t.hello('Ann'), await t.hello('Bo')]; await t.say(people[0], { type: 'start' }); const past = [];
  await t.play(people, 5 * 60000, () => past.push([now, t.room.room.game.wall.length, t.room.room.game.hands])); const { move } = t.room.room;
  t.restart(); const { game } = t.room.room; assert.ok(past.some(([at, wall, hands]) => now - at <= 31000 && wall === game.wall.length && hands === game.hands)); assert.ok(t.room.room.move > move, 'no page may take it for a move it has seen');
  people = [await t.hello('Ann', { back: true }), await t.hello('Bo', { back: true })]; assert.ok(people.every((ws) => ws.last.seen)); const on = t.room.room.move; await t.play(people, 60000); assert.ok(t.room.room.move > on + 5);
});
