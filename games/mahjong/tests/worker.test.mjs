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
const { Table } = await import('../server/worker.js');

async function table() {
  const sockets = []; const kept = new Map(); const ctx = { rows: 0, alarm: null };
  const storage = { kv: { get: (k) => structuredClone(kept.get(k)), put: (k, v) => { ctx.rows++; kept.set(k, structuredClone(v)); } }, getAlarm: async () => ctx.alarm, setAlarm: async (at) => { ctx.alarm = at; }, deleteAlarm: async () => { ctx.alarm = null; }, deleteAll: async () => kept.clear() };
  Object.assign(ctx, { storage, setWebSocketAutoResponse() {}, acceptWebSocket: (ws) => sockets.push(ws), getWebSockets: () => [...sockets], getWebSocketAutoResponseTimestamp: (ws) => ws.heard && new Date(ws.heard) }); // closed ones stay on the list: the slowest network there is
  const room = new Table(ctx, {}); await room.open('1204');
  const say = (ws, message) => room.webSocketMessage(ws, JSON.stringify(message));
  const connect = async () => { await room.fetch(); return made; };
  const hello = async (name, more = {}) => { const ws = await connect(); if (ws.open) await say(ws, { type: 'hello', protocol: 1, key: name.repeat(20).slice(0, 20), name, ...more }); return ws; };
  const pass = async (ms, awake = []) => { const end = now + ms; while (ctx.alarm !== null && ctx.alarm <= end) { now = Math.max(now, ctx.alarm); ctx.alarm = null; for (const ws of awake) ws.heard = now; await room.alarm(); } now = end; };
  return { ctx, room, say, connect, hello, pass };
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
  const { ctx, say, hello } = await table(); const ann = await hello('Ann'); const before = ctx.rows;
  for (let s = 0; s < 60; s++) { now += 1000; for (let i = 0; i < 5; i++) await say(ann, { type: 'face', face: i % 2 ? 'popo' : 'zai' }); }
  assert.ok(ctx.rows - before <= 36, `${ctx.rows - before} rows`); assert.ok(ann.open);
  now += 90000; const rows = ctx.rows; for (let i = 0; i < 9; i++) await say(ann, { type: 'options', options: { rounds: 1 + i % 4 } }); assert.equal(ctx.rows - rows, 9); assert.equal(ann.last.options.rounds, 1);
});
test('a silent page loses its connection but keeps its seat', async () => {
  const { room, hello, pass } = await table(); const ann = await hello('Ann'); const bo = await hello('Bo'); await pass(70000, [bo]);
  assert.equal(ann.open, false); assert.ok(bo.open); assert.equal(bo.last.seats[0].here, false); assert.equal((await hello('Ann', { back: true })).last.seats[0].here, true); assert.ok(room.room);
});
