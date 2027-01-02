// The page's side of a shared table: seats turned so that the person is seat 0, and a connection that comes back.
import assert from 'node:assert/strict';
import test from 'node:test';
import { choose } from '../js/bot.js';
import { act, actions, deal, eventsFor, newGame, nextHand, startGame, view } from '../js/game.js';
import { sit, turned } from '../js/remote.js';

const SEATS = [0, 1, 2, 3];
const people = ['Ann', null, 'Cy', null].map((name) => name && { name, here: true, asleep: false, ready: false });
const message = (game, you, events = []) => ({ type: 'state', move: 1, you, host: 2, seats: people, seen: game && view(game, you), events: eventsFor(events, you), left: null });

test('turned to any seat, a game is the same game', () => {
  const game = newGame({ rounds: 1, minFaan: 1 }, 2);
  let wins = 0; let melds = 0;
  for (let hand = 0; hand < 12 && game.phase !== 'end'; hand++) {
    let events = deal(game);
    for (;;) {
      for (const me of SEATS) {
        const now = turned(message(game, me, events)); const { seen } = now;
        const real = (seat) => (seat + me) % 4;
        assert.equal(seen.seat, 0);
        assert.deepEqual(seen.actions, actions(game, me));
        assert.deepEqual(seen.players[0].hand, game.players[me].hand);
        for (const s of SEATS) {
          assert.equal(seen.scores[s], game.scores[real(s)]);
          assert.equal(seen.players[s].count, game.players[real(s)].hand.length);
          assert.equal((s - seen.dealer + 4) % 4, (real(s) - game.dealer + 4) % 4, 'the winds go with the people');
        }
        if (game.phase === 'turn') assert.equal(real(seen.turn), game.turn);
        if (game.last) assert.equal(real(seen.last.seat), game.last.seat);
        seen.players.forEach((p, s) => p.melds.forEach((m, i) => { const { from } = game.players[real(s)].melds[i]; assert.equal(m.from === null ? null : real(m.from), from); melds++; }));
        now.events.forEach((e, i) => { if ('seat' in events[i]) assert.equal(real(e.seat), events[i].seat); });
        if (game.phase === 'over') {
          assert.deepEqual(seen.result.winners.map((w) => real(w.seat)), game.result.winners.map((w) => w.seat));
          assert.equal(seen.result.from === null ? null : real(seen.result.from), game.result.from);
          SEATS.forEach((s) => assert.equal(seen.result.change[s], game.result.change[real(s)]));
          const mine = structuredClone(seen); const whole = structuredClone(game); nextHand(mine); nextHand(whole);
          assert.deepEqual([mine.phase, mine.round, real(mine.dealer)], [whole.phase, whole.round, whole.dealer]);
          wins += game.result.winners.length;
        }
      }
      if (game.phase === 'over') break;
      const seat = SEATS.find((s) => actions(game, s).length);
      events = act(game, seat, choose(view(game, seat)));
    }
    nextHand(game);
  }
  assert.ok(wins && melds);
});

test('names and the host are turned, and the list as it is stays beside them', () => {
  const now = turned({ ...message(null, 2), stage: 'lobby' });
  assert.deepEqual(now.names, ['Cy', 3, 'Ann', 1]);
  assert.equal(now.host, 0);
  assert.deepEqual(now.table, { you: 2, host: 2, seats: people });
});

test('whoever throws for the first dealer is turned like every other seat', () => {
  const game = startGame(); deal(game);
  for (const you of [0, 1, 2, 3]) { const { seen } = turned(message(game, you)); assert.deepEqual(seen.firstThrow, { seat: (4 - you) % 4, dice: game.firstThrow.dice }); assert.equal(seen.dealer, (game.dealer - you + 4) % 4); }
});

// A made-up network: each socket is kept in `made`, to be opened, spoken to and cut by the test.
function network() {
  const made = [];
  class Socket {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; made.push(this); }
    send(text) { this.sent.push(text); }
    close() { this.readyState = 3; }
    open() { this.readyState = 1; this.onopen(); }
    say(data) { this.onmessage({ data: JSON.stringify(data) }); }
    cut(code = 1006) { this.readyState = 3; this.onclose({ code }); }
  }
  return { made, Socket };
}
const lobby = (move) => ({ ...message(null, 0), stage: 'lobby', move });
const setup = (t, options = {}) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const net = network(); const log = [];
  const link = sit({ code: '482915', key: 'k'.repeat(20), name: 'Ann', server: 'http://here', Socket: net.Socket, lost: (yes) => log.push(yes ? 'lost' : 'back'), ended: (why) => log.push(why), ...options });
  return { ...net, log, link };
};

test('a dropped connection comes back to the same seat', async (t) => {
  const { made, log, link } = setup(t);
  assert.equal(made[0].url, 'ws://here/tables/482915');
  made[0].open(); assert.equal(JSON.parse(made[0].sent[0]).back, false);
  made[0].say(lobby(1)); made[0].say(lobby(2));
  assert.equal(link.waiting(), 2);
  assert.deepEqual([(await link.next()).move, (await link.next()).move], [1, 2]);
  assert.equal(link.send({ type: 'start' }), true);
  made[0].cut();
  assert.deepEqual(log, ['lost']);
  assert.equal(link.send({ type: 'start' }), false, 'nothing is sent into the void');
  t.mock.timers.tick(1000); made[1].open();
  assert.equal(JSON.parse(made[1].sent[0]).back, true);
  assert.equal(link.send({ type: 'start' }), false, 'not before the table has answered');
  const next = link.next(); made[1].say(lobby(3));
  assert.equal((await next).move, 3);
  assert.deepEqual(log, ['lost', 'back']);
  link.close();
});

test('someone seated never gives up; someone who never got in does', (t) => {
  const { made, log, link } = setup(t, { back: true });
  for (let i = 0; i < 12; i++) { made.at(-1).cut(); t.mock.timers.tick(20000); }
  assert.equal(made.length, 13); assert.deepEqual(log, ['lost']);
  link.close(); t.mock.timers.tick(60000); assert.equal(made.length, 13);
  t.mock.timers.reset();
  const other = setup(t);
  for (let i = 0; i < 4; i++) { other.made.at(-1).cut(); t.mock.timers.tick(20000); }
  assert.deepEqual(other.log, ['lost', 'offline']); assert.equal(other.made.length, 4);
});

test('a page out of sight does not come back until it is looked at', (t) => {
  const page = Object.assign(new EventTarget(), { hidden: true }); globalThis.document = page; t.after(() => { delete globalThis.document; });
  const { made, link } = setup(t, { back: true }); made[0].open(); made[0].say(lobby(1));
  made[0].cut(); t.mock.timers.tick(600000); assert.equal(made.length, 1);
  page.hidden = false; page.dispatchEvent(new Event('visibilitychange')); assert.equal(made.length, 2);
  link.close();
});

test('leaving is heard by the table, with or without a connection, and then it is over without a word', (t) => {
  const leave = JSON.stringify({ type: 'leave' });
  for (const cut of [false, true, 'silent']) {
    const { made, log, link } = setup(t); made[0].open(); made[0].say(lobby(1));
    if (cut === true) made[0].cut(); const before = log.length;
    link.leave(); link.leave(); assert.equal(link.send({ type: 'start' }) && cut === true, false);
    if (cut) { if (cut === 'silent') made[0].cut(); t.mock.timers.tick(20000); made.at(-1).open(); assert.ok(JSON.parse(made.at(-1).sent[0]).back); made.at(-1).say(lobby(2)); }
    assert.equal(made.at(-1).sent.filter((x) => x === leave).length, 1); made.at(-1).say({ type: 'refused', why: 'left' });
    const n = made.length; t.mock.timers.tick(90000); assert.equal(made.length, n); assert.equal(log.length, before); t.mock.timers.reset();
  }
  const early = setup(t); early.link.leave(); early.made[0].open(); early.made[0].say(lobby(1)); // before the table has answered at all
  assert.equal(early.made[0].sent.at(-1), leave); assert.deepEqual(early.log, []); t.mock.timers.reset();
  const { made, log, link } = setup(t); made[0].open(); made[0].say(lobby(1)); link.leave(); made[0].cut();
  for (let i = 0; i < 9; i++) { t.mock.timers.tick(20000); made.at(-1).cut(); } assert.ok(made.length <= 5, 'it does not try for ever'); assert.deepEqual(log, []);
});

test('whoever waits for the host is told so, and may give up or get in', (t) => {
  let waits = 0; const more = { waits: () => { waits++; } }; const leave = JSON.stringify({ type: 'leave' });
  const one = setup(t, more); one.made[0].open(); one.made[0].say({ type: 'wait' }); assert.equal(waits, 1); assert.equal(one.link.waiting(), 0); one.link.leave(); assert.equal(one.made[0].sent.at(-1), leave); one.made[0].say({ type: 'refused', why: 'left' }); assert.deepEqual(one.log, []); t.mock.timers.reset();
  const two = setup(t, more); two.made[0].open(); two.made[0].say({ type: 'wait' }); two.made[0].cut(); t.mock.timers.tick(1000); two.made[1].open(); assert.equal(JSON.parse(two.made[1].sent[0]).back, false, 'it asks again'); two.made[1].say({ type: 'wait' }); two.made[1].say(lobby(1)); assert.equal(two.link.waiting(), 1); two.link.close();
  assert.equal(turned({ ...message(null, 2), asking: { id: 1, name: 'Bo', by: 2 } }).asking.by, 0);
});

test('a refusal, or the same person on another page, ends it', (t) => {
  for (const [what, why] of [[(s) => s.say({ type: 'refused', why: 'full' }), 'full'], [(s) => s.cut(4002), 'replaced']]) {
    const { made, log } = setup(t); made[0].open(); what(made[0]); t.mock.timers.tick(60000);
    assert.deepEqual(log, [why]); assert.equal(made.length, 1); t.mock.timers.reset();
  }
});
