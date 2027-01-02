// The table server itself (server/worker.js), on a small stand-in for Cloudflare with a clock that the tests move.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({ resolve: (name, context, next) => (name === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(name, context)) });
let now = 1e12; Date.now = () => now; let stored = null; // the saved table and the one in memory, looked at whenever anybody is told how it stands
class Socket { // the server's end
  held = null; out = []; open = true; heard = null;
  serializeAttachment(x) { this.held = structuredClone(x); } deserializeAttachment() { return structuredClone(this.held); }
  send(text) { assert.ok(this.open, 'sent to a closed connection'); this.out.push(JSON.parse(text)); if (this.last.type === 'state') { const [saved, room] = stored(); early ||= JSON.stringify({ ...saved, active: 0 }) !== JSON.stringify({ ...room, active: 0 }); } } close(code) { this.open = false; this.code = code; }
  get last() { return this.out.at(-1); }
}
let made = null, early = false; // early: somebody was told of a change before it was saved
test.afterEach(() => { const was = early; early = false; assert.equal(was, false, 'told before it was saved'); });
Object.assign(globalThis, { WebSocketRequestResponsePair: class {}, WebSocketPair: class { constructor() { this[0] = {}; this[1] = made = new Socket(); } }, Response: class { constructor(body, more) { Object.assign(this, more); } static json(body, more) { return { status: 200, ...more, body }; } } });
let timer = null; globalThis.setTimeout = (call, ms) => (timer = { call, at: now + ms }); globalThis.clearTimeout = (t) => { if (t && t === timer) timer = null; };
const { default: server, Table } = await import('../server/worker.js'); const { choose } = await import('../js/bot.js');

async function table() {
  timer = null; const sockets = []; const kept = new Map(); const ctx = { rows: 0, alarm: null };
  const storage = { kv: { get: (k) => structuredClone(kept.get(k)), put: (k, v) => { ctx.rows++; kept.set(k, structuredClone(v)); } }, getAlarm: async () => ctx.alarm, setAlarm: async (at) => { ctx.rows++; ctx.alarm = at; }, deleteAlarm: async () => { ctx.alarm = null; }, deleteAll: async () => kept.clear() };
  Object.assign(ctx, { storage, setWebSocketAutoResponse() {}, acceptWebSocket: (ws) => sockets.push(ws), getWebSockets: () => [...sockets], getWebSocketAutoResponseTimestamp: (ws) => ws.heard && new Date(ws.heard) }); // closed ones stay on the list: the slowest network there is
  let room = new Table(ctx, {}); await room.open('482915');
  stored = () => [kept.get('room'), room.room];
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
  assert.ok(ctx.rows - before <= 56, `${ctx.rows - before} rows`); assert.ok(ann.open);
  now += 90000; const rows = ctx.rows; for (let i = 0; i < 9; i++) await say(ann, { type: 'options', options: { rounds: 1 + i % 4 } }); assert.equal(ctx.rows - rows, 9); assert.equal(ann.last.options.rounds, 1);
});

test('a new connection, or leaving and joining, brings no new share of changes', async () => {
  const { ctx, say, hello } = await table(); await hello('Ann'); let rows = 0;
  for (let j = 0; j < 40; j++) { const bo = await hello('Bo'); const before = ctx.rows; for (let i = 0; i < 20; i++) await say(bo, { type: 'hand', hand: i % 2 === 0 }); rows += ctx.rows - before; if (j % 2) await say(bo, { type: 'leave' }); }
  assert.ok(rows <= 42, `${rows} rows`);
});
test('a silent page loses its connection but keeps its seat', async () => {
  const { room, hello, pass } = await table(); const ann = await hello('Ann'); const bo = await hello('Bo'); await pass(70000, [bo]);
  assert.equal(ann.open, false); assert.ok(bo.open); assert.equal(bo.last.seats[0].here, false); assert.equal((await hello('Ann', { back: true })).last.seats[0].here, true); assert.ok(room.room);
});

test('a table asleep forgets nothing', async () => {
  const t = await table(); const people = [await t.hello('Ann'), await t.hello('Bo')]; await t.say(people[0], { type: 'start' }); const first = t.room.room.move; let slept = 0;
  await t.play(people, 15 * 60000, () => { if (timer || slept > 400) return; slept++; const was = structuredClone(t.room.room); assert.deepEqual(t.sleep().room, was); });
  assert.ok(slept > 100 && t.room.room.move - first > 200);
});
test('a restart at any moment takes back nothing that anybody has seen', async () => {
  const t = await table(); let people = [await t.hello('Ann'), await t.hello('Bo')]; await t.say(people[0], { type: 'start' }); const first = t.room.room.move;
  for (let i = 0; i < 60; i++) {
    await t.play(people, 1000 + i * 370); const { move, game } = structuredClone(t.room.room); const seen = people.map((ws) => ws.last);
    t.restart(); assert.equal(t.room.room.move, move); assert.deepEqual(t.room.room.game, game); assert.ok(seen.every((state) => state.move <= move));
    people = [await t.hello('Ann', { back: true }), await t.hello('Bo', { back: true })]; assert.ok(people.every((ws) => ws.last.seen && ws.last.move >= move));
  }
  assert.ok(t.room.room.move - first > 200, 'and the game goes on');
});
test('a restart during a computer player\'s pause only makes it longer', async () => {
  const t = await table(); const ann = await t.hello('Ann'); await t.say(ann, { type: 'start' }); for (let i = 0; i < 5000 && !timer; i++) await t.play([ann], 250); assert.ok(timer); const { move } = t.room.room;
  t.restart(); const back = await t.hello('Ann', { back: true }); await t.pass(21000, [back]); assert.ok(t.room.room.move > move);
});
test('a table gets six digits, and only whole codes reach one', async () => {
  const asked = []; const env = { ORIGINS: 'https://here', OPENING: { limit: async () => ({ success: true }) }, JOINING: { limit: async () => ({ success: true }) }, TABLES: { getByName: (code) => { asked.push(code); return { open: async () => asked.length > 2, fetch: async () => ({ status: 101 }) }; } } };
  const ask = (path, more = {}) => server.fetch({ url: `https://server${path}`, method: 'GET', ...more, headers: new Headers({ Origin: 'https://here', Upgrade: 'websocket' }) }, env);
  const { body } = await ask('/tables', { method: 'POST' }); assert.equal(asked.length, 3, 'a code in use is passed over'); assert.ok(asked.every((code) => /^\d{6}$/.test(code))); assert.equal(body.code, asked[2]);
  for (const [code, status] of [['482915', 101], ['1204', 404], ['48291', 404], ['4829156', 404], ['48291a', 404]]) assert.equal((await ask(`/tables/${code}`)).status, status, code);
});
test('a phrase reaches the others, once in a while, and is never saved', async () => {
  const { ctx, say, connect, hello, pass } = await table(); const ann = await hello('Ann'); const bo = await hello('Bo'); const stranger = await connect();
  await say(ann, { type: 'say', word: 'nice' }); assert.equal(bo.last.type, 'state'); // not before the game
  await say(ann, { type: 'start' }); const rows = ctx.rows; const states = ann.out.length; const seat = ann.last.you;
  await say(ann, { type: 'say', word: 'nice' }); assert.deepEqual(bo.last, { type: 'say', seat, word: 'nice' });
  await say(ann, { type: 'say', word: 'sorry' }); await say(bo, { type: 'say', word: '<b>' }); await say(bo, { type: 'say', word: ['nice'] }); await say(bo, { type: 'say' }); await say(stranger, { type: 'say', word: 'nice' });
  assert.equal(bo.out.filter((m) => m.type === 'say').length, 1); assert.equal(ann.out.length, states); assert.deepEqual(stranger.out, []); assert.equal(ctx.rows, rows);
  await pass(4000, [ann, bo]); await say(ann, { type: 'say', word: 'sorry' }); assert.equal(bo.out.filter((m) => m.type === 'say').at(-1).word, 'sorry');
});
test('somebody new waits for the host, who lets them in or not, and is not cut off meanwhile', async () => {
  const t = await table(); const ann = await t.hello('Ann'); const bo = await t.hello('Bo'); await t.say(ann, { type: 'start' }); const { move } = t.room.room;
  const cy = await t.hello('Cy'); assert.deepEqual(cy.out, [{ type: 'wait' }]); const { asking } = ann.last; assert.equal(asking.name, 'Cy'); assert.equal(asking.by, ann.last.you); assert.equal(bo.last.asking.by, ann.last.you);
  await t.pass(25000, [ann, bo, cy]); assert.ok(cy.open); assert.equal(t.room.room.move, move, 'the game stands still'); await t.say(cy, { type: 'act', move, action: { type: 'pass' } }); assert.equal(cy.out.length, 1);
  await t.say(bo, { type: 'admit', id: asking.id, yes: true }); assert.equal(cy.out.length, 1); t.sleep();
  await t.say(ann, { type: 'admit', id: asking.id, yes: true }); assert.equal(cy.last.type, 'state'); assert.ok(cy.last.seen.players[cy.last.you].hand.length >= 13); assert.equal(cy.last.seats[cy.last.you].name, 'Cy'); assert.equal(ann.last.asking, null);
  await t.play([ann, bo, cy], 60000); assert.ok(t.room.room.move > move + 10);
});
test('whoever asks can give up, is refused, or is told that nobody answered', async () => {
  const t = await table(); const ann = await t.hello('Ann'); await t.say(ann, { type: 'start' }); const why = (ws) => [ws.last.why, ws.open];
  let cy = await t.hello('Cy'); await t.say(cy, { type: 'leave' }); assert.deepEqual(why(cy), ['left', false]); assert.equal(ann.last.asking, null);
  cy = await t.hello('Cy'); await t.say(ann, { type: 'admit', id: ann.last.asking.id, yes: false }); assert.deepEqual(why(cy), ['declined', false]);
  cy = await t.hello('Cy'); await t.pass(31000, [ann, cy]); assert.deepEqual(why(cy), ['noAnswer', false]); assert.equal(ann.last.asking, null);
  cy = await t.hello('Cy'); cy.held = { ...cy.held }; await t.room.webSocketClose(cy); assert.equal(ann.last.asking, null, 'the page was closed');
});
test('a restart while somebody asks does not hold up the table', async () => {
  const t = await table(); await t.say(await t.hello('Ann'), { type: 'start' }); await t.hello('Cy'); t.restart(); const ann = await t.hello('Ann', { back: true }); assert.ok(ann.last.asking); await t.pass(31000, [ann]); assert.equal(ann.last.asking, null);
});
test('leaving a game and joining again brings back the same hand at once', async () => {
  const t = await table(); const ann = await t.hello('Ann'); let bo = await t.hello('Bo'); await t.say(ann, { type: 'start' }); await t.play([ann, bo], 20000); const { you, seen } = bo.last;
  await t.say(bo, { type: 'leave' }); bo = await t.hello('Bo'); assert.equal(bo.last.type, 'state'); assert.equal(bo.last.you, you); assert.deepEqual(bo.last.seen.players[you].hand, seen.players[you].hand);
});
