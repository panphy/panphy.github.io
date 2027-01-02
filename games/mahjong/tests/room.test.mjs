// The shared table: seats, clocks, dropouts and what each player is told, with time made up by the tests.
import assert from 'node:assert/strict';
import test from 'node:test';
import { choose } from '../js/bot.js';
import { actions } from '../js/game.js';
import { firstTime, openingTime } from '../js/open.js';
import { TIMES, away, cleanName, command, dueAt, enter, hostSeat, newRoom, stateFor, tick, withdraw } from '../server/room.js';
import { checkTable } from './simulate.mjs';

const key = (name) => `${name}-secret-secret-secret`;
const T0 = 1e12;

function open(names, options = {}) {
  const room = newRoom('482915', T0);
  for (const name of names) assert.equal(enter(room, { key: key(name), name }, T0).error, undefined);
  command(room, key(names[0]), { type: 'options', options }, T0);
  return room;
}
function start(names, options) {
  const room = open(names, { pace: 'normal', ...options });
  assert.ok(command(room, key(names[0]), { type: 'start' }, T0));
  return room;
}
const at = (room, name) => room.seats.findIndex((s) => s.key === key(name));
// Somebody new asks to join a game that has started, and the host answers.
const ask = (room, name, now = T0) => enter(room, { key: key(name), name }, now);
const admit = (room, by, yes = true, now = T0) => command(room, key(by), { type: 'admit', id: room.asking?.id, yes }, now);
// Lets time pass until `stop`, or until nothing is due. Returns the time.
function run(room, now, stop, onStep = () => {}) {
  for (let i = 0; i < 20000; i++) {
    if (stop(room, now)) return now;
    const due = dueAt(room, now);
    assert.notEqual(due, null, 'the table is stuck');
    now = Math.max(now, due);
    const done = tick(room, now);
    assert.ok(done, 'something was due but nothing happened');
    if (done.closed) return now;
    onStep(done, now);
  }
  throw new Error('never got there');
}

test('nobody is hurried while the first dealer is chosen, which happens once in a game', () => {
  const room = start(['Ann', 'Bo']); const { game } = room; const flowers = () => game.players.reduce((n, p) => n + p.flowers.length, 0) * 600;
  assert.equal(room.since - T0, firstTime(game.firstThrow.dice) + openingTime(game.dice) + flowers());
  let dealt = 0; run(room, T0, () => dealt, (done, now) => { command(room, key('Ann'), { type: 'here' }, now); if (done.events[0]?.type === 'deal') { dealt = now; assert.equal(room.since - now, openingTime(game.dice) + flowers()); } });
  assert.equal(game.hands, 2);
});

test('choosing between ways to 上 gives the time of a discard, once, and nobody else hears of it', () => {
  const room = start(['Ann', 'Bo']); let now = T0; let seat = -1;
  for (let i = 0; i < 4000 && seat < 0; i++) {
    now = Math.max(now, dueAt(room, now)); tick(room, now); for (const s of room.seats) s.missed = 0;
    if (room.stage === 'play' && room.game.phase === 'claim') seat = [at(room, 'Ann'), at(room, 'Bo')].find((s) => actions(room.game, s).filter((a) => a.type === 'chow').length > 1) ?? -1;
    if (room.stage === 'end') { command(room, key('Ann'), { type: 'again' }, now); command(room, key('Ann'), { type: 'start' }, now); }
  }
  const who = room.seats[seat].key; const { since, move } = room; const later = since + 7000;
  assert.equal(stateFor(room, seat, [], later).left, 1000);
  assert.equal(command(room, who, { type: 'choosing', move: move - 1 }, later), null);
  assert.deepEqual(command(room, who, { type: 'choosing', move }, later), { events: [], to: [seat] });
  assert.equal(command(room, who, { type: 'choosing', move }, later), null);
  assert.equal(stateFor(room, seat, [], later).left, 13000);
  for (const s of [0, 1, 2, 3]) if (s !== seat) assert.ok(!JSON.stringify(stateFor(room, s, [], later)).includes('choosing'));
  const other = room.seats.findIndex((s, i) => i !== seat && s.key); // who may be asked as well, and lets it go
  if (actions(room.game, other).length) command(room, room.seats[other].key, { type: 'act', move, action: { type: 'pass' } }, later);
  while (dueAt(room, now) < since + 20000) { now = dueAt(room, now); tick(room, now); if (room.move !== move) break; }
  if (room.move === move) assert.equal(dueAt(room, later), since + 20000);
});

test('who draws by hand is asked for every tile before theirs, called or not, and nobody else is told', () => {
  const room = start(['Ann', 'Bo'], { pace: 'none' }); const ann = at(room, 'Ann'); let now = T0; let plain = 0; let drawn = 0; let calls = 0;
  assert.deepEqual(command(room, key('Ann'), { type: 'hand', hand: true }, T0), { events: [], to: [ann] });
  assert.equal(command(room, key('Ann'), { type: 'hand', hand: true }, T0), null); assert.equal(command(room, key('Ann'), { type: 'hand', hand: 1 }, T0), null);
  for (let i = 0; i < 6000 && room.stage === 'play'; i++) {
    const { game } = room;
    if (game.phase === 'over') { for (const n of ['Ann', 'Bo']) command(room, key(n), { type: 'ready', move: room.move }, now); tick(room, now); continue; }
    const mine = stateFor(room, ann, [], now).seen;
    if (mine.mayDraw) {
      { const other = stateFor(room, at(room, 'Bo'), [], now); assert.ok(!('mayDraw' in other.seen)); assert.ok(!JSON.stringify(other).includes('draws')); if (!other.seen.actions.length) assert.equal(other.left === null, game.phase === 'claim'); }
      const left = game.wall.length; const letGo = game.players[ann].letGo.length;
      if (mine.actions.length > 1) calls++; else plain++;
      const done = command(room, key('Ann'), { type: 'act', move: room.move, action: { type: 'pass' } }, now);
      if (mine.actions.length === 1 && game.phase !== 'claim') { drawn++; assert.ok(game.wall.length < left); assert.equal(game.players[ann].letGo.length, 0); } else if (game.phase === 'claim') { assert.deepEqual(done.to, [ann]); if (mine.actions.length === 1) assert.equal(game.players[ann].letGo.length, letGo); }
      checkTable(game); continue;
    }
    const asked = [0, 1, 2, 3].find((s) => actions(game, s).length && room.seats[s].key);
    if (asked === undefined) { now = Math.max(now, dueAt(room, now)); tick(room, now); } else command(room, room.seats[asked].key, { type: 'act', move: room.move, action: choose(stateFor(room, asked, [], now).seen) }, now);
    checkTable(room.game);
  }
  assert.ok(plain > 50 && drawn > 50 && calls > 3, `${plain} ${drawn} ${calls}`);
});

test('drawing by hand never holds up a table: the clock draws, and so does whoever stands in', () => {
  const room = start(['Ann']); const ann = at(room, 'Ann'); command(room, key('Ann'), { type: 'hand', hand: true }, T0);
  let now = run(room, T0, () => stateFor(room, ann, [], room.since).seen.mayDraw); const { since, move } = room;
  assert.ok(dueAt(room, now) <= since + TIMES.pace.normal.claim);
  now = run(room, now, () => room.move !== move); assert.ok(now <= since + TIMES.pace.normal.claim);
  away(room, key('Ann'), now); run(room, now + 1, () => room.stage !== 'play' || room.game.hands > 1);
});

test('people sit down, the first is the host, and a fifth is refused', () => {
  const room = open(['Ann', 'Bo', 'Cy', 'Di']);
  assert.equal(hostSeat(room, T0), 0);
  assert.deepEqual(enter(room, { key: key('Ed'), name: 'Ed' }, T0), { error: 'full' });
  assert.deepEqual(enter(room, { key: 'short', name: 'Ed' }, T0), { error: 'key' });
  for (const [more, name] of [[{ name: 'Bobby' }, 'Bobby'], [{ name: ' ' }, 'Bobby'], [{ name: 'Bo', back: true }, 'Bobby']]) {
    assert.equal(enter(room, { key: key('Bo'), ...more }, T0).seat, 1, 'the same device gets its own seat');
    assert.equal(room.seats[1].name, name);
  }
});

test('someone who sits down after the last hand sees the scores, and can go on as host', () => {
  let room = start(['Ann'], { rounds: 1 }); let last; const here = (done, now) => { command(room, key('Ann'), { type: 'here' }, now); if (room.game.phase === 'over') last = [structuredClone(room), now]; };
  run(room, T0, () => room.stage === 'end', here);
  let now; [room, now] = last; // back to when the last hand was over
  ask(room, 'Bo', now); admit(room, 'Ann', true, now); const bo = () => stateFor(room, at(room, 'Bo'), [], now);
  assert.equal(bo().seen.phase, 'over');
  now = run(room, now, () => room.stage === 'end');
  assert.equal(bo().seen.phase, 'end'); assert.deepEqual(ask(room, 'Cy', now), { error: 'over' });
  command(room, key('Ann'), { type: 'leave' }, now); assert.equal(bo().host, at(room, 'Bo'));
  assert.ok(command(room, key('Bo'), { type: 'again' }, now)); assert.equal(room.stage, 'lobby');
});

test('names are tidied', () => {
  assert.equal(cleanName('  陳\u202e師\n奶  '), '陳師奶');
  assert.equal([...cleanName('🀄'.repeat(40))].length, 12);
  assert.deepEqual(enter(newRoom('1', T0), { key: key('x'), name: ' \u200b ' }, T0), { error: 'name' });
});

test('only the host changes the rules or starts, and only to rules that exist', () => {
  const room = open(['Ann', 'Bo']); assert.equal(room.options.pace, 'slow');
  assert.equal(command(room, key('Bo'), { type: 'start' }, T0), null);
  assert.equal(command(room, key('Bo'), { type: 'options', options: { minFaan: 1 } }, T0), null);
  command(room, key('Ann'), { type: 'options', options: { minFaan: 1, rounds: 99, __proto__: { a: 1 }, pace: 'none', level: 'cheat', nonsense: 1 } }, T0);
  assert.equal(room.options.minFaan, 1); assert.equal(room.options.rounds, 4); assert.equal(room.options.pace, 'none'); assert.equal(room.options.level, 'normal');
  command(room, key('Ann'), { type: 'options', options: { level: 'hard' } }, T0);
  assert.equal(room.options.level, 'hard');
  assert.ok(!('nonsense' in room.options));
  command(room, key('Ann'), { type: 'options', options: null }, T0);
  assert.ok(command(room, key('Ann'), { type: 'start' }, T0));
  assert.equal(command(room, key('Ann'), { type: 'options', options: { minFaan: 3 } }, T0), null, 'locked once started');
});

test('the next person is host while the host is gone, and gives it back', () => {
  const room = open(['Ann', 'Bo']);
  away(room, key('Ann'), T0);
  assert.equal(hostSeat(room, T0 + 1000), 0, 'sharing the link takes a moment');
  const now = dueAt(room, T0 + 1000);
  assert.equal(now, T0 + TIMES.hostAway);
  assert.equal(tick(room, now).to, 'all');
  assert.equal(stateFor(room, 1, [], now).host, 1);
  assert.ok(dueAt(room, now) > now);
  enter(room, { key: key('Ann') }, now + 5);
  assert.equal(hostSeat(room, now + 5), 0);
});

test('whole games with four, three, two and one people finish, and nobody is told a secret', () => {
  for (const names of [['Ann', 'Bo', 'Cy', 'Di'], ['Ann', 'Bo', 'Cy'], ['Ann', 'Bo'], ['Ann']]) {
    const room = start(names, { rounds: 1, minFaan: 1, multipleWins: names.length % 2 === 0 });
    let now = T0; let steps = 0;
    const look = (done) => {
      if (room.stage === 'play') checkTable(room.game);
      for (const name of names) {
        const seat = at(room, name);
        const state = stateFor(room, seat, done.events, now);
        const sent = JSON.stringify(state);
        assert.ok(!sent.includes('secret'), 'a key was sent');
        if (['over', 'end'].includes(state.seen.phase)) continue;
        state.seen.players.forEach((p, i) => assert.equal(p.hand === null, i !== seat));
        assert.equal(state.seen.wall, undefined);
        if (room.game.phase === 'claim' && !actions(room.game, seat).length) assert.equal(state.left, null, 'a clock would show that somebody may call');
      }
    };
    while (room.stage === 'play') {
      assert.ok(++steps < 5000);
      const asked = names.find((n) => actions(room.game, at(room, n)).length);
      let done;
      if (room.game.phase === 'over') {
        const waiting = names.filter((n) => !room.seats[at(room, n)].ready);
        done = waiting.length ? command(room, key(waiting[0]), { type: 'ready', move: room.move }, now) : tick(room, now);
      } else if (asked) {
        const { seen } = stateFor(room, at(room, asked), [], now);
        const before = room.game.phase === 'claim';
        done = command(room, key(asked), { type: 'act', move: room.move, action: choose(seen) }, now);
        if (before && room.game.phase === 'claim' && !done.events.length) assert.deepEqual(done.to, [at(room, asked)]);
      } else { now = Math.max(now, dueAt(room, now)); done = tick(room, now); }
      assert.ok(done); look(done);
      Object.assign(room, JSON.parse(JSON.stringify(room))); // it is saved and read back at any moment
    }
    assert.equal(room.game.scores.reduce((a, b) => a + b), 0);
    assert.ok(command(room, key('Ann'), { type: 'again' }, now));
    assert.equal(room.stage, 'lobby');
    assert.ok(command(room, key('Ann'), { type: 'start' }, now));
  }
});

test('moves that are late, repeated, made up or somebody else\'s do nothing', () => {
  const room = start(['Ann', 'Bo', 'Cy', 'Di']);
  if (room.game.phase !== 'turn') return;
  const names = ['Ann', 'Bo', 'Cy', 'Di'];
  const me = names.find((n) => at(room, n) === room.game.turn); const other = names.find((n) => n !== me);
  const action = { type: 'discard', tile: room.game.players[room.game.turn].hand[0] };
  const { move } = room;
  const before = JSON.stringify(room.game);
  assert.equal(command(room, key(other), { type: 'act', move, action }, T0), null);
  assert.equal(command(room, key(me), { type: 'act', move: move - 1, action }, T0), null);
  for (const bad of [undefined, null, 5, {}, { type: 'win', tiles: 'x' }, { type: 'discard' }, { type: 'discard', tile: '3' }, { type: 'discard', tile: 143.5 }, { type: 'chow', tiles: {} }]) {
    assert.equal(command(room, key(me), { type: 'act', move, action: bad }, T0), null);
  }
  assert.equal(command(room, key('stranger'), { type: 'act', move, action }, T0), null);
  assert.equal(JSON.stringify(room.game), before);
  assert.ok(command(room, key(me), { type: 'act', move, action }, T0));
  assert.equal(command(room, key(me), { type: 'act', move, action }, T0), null, 'a second tap');
});

test('computer players keep the pace of a game alone, and answer a discard at once', () => {
  const room = start(['Ann']); const ann = at(room, 'Ann'); let claims = 0; let turns = 0; let before = null;
  const look = () => { before = { phase: room.game.phase, since: room.since, asked: [0, 1, 2, 3].filter((s) => actions(room.game, s).length) }; };
  look();
  run(room, T0, () => claims > 20 && turns > 60, (done, now) => {
    if (before.asked.length && !before.asked.includes(ann)) {
      const pause = now - before.since;
      if (before.phase === 'claim') { claims++; assert.equal(pause, 0); } else { turns++; assert.ok(pause >= 400 && pause < 800, `${pause} ms`); }
    }
    command(room, key('Ann'), { type: 'here' }, now); look();
  });
});

test('out of time: the drawn tile goes', () => {
  const room = start(['Ann']);
  const me = () => at(room, 'Ann');
  let now = run(room, T0, (r) => r.game.phase === 'turn' && r.game.turn === me() && r.game.drawn !== null && !actions(r.game, me()).some((a) => a.type === 'win'),
    () => { room.seats[me()].missed = 0; });
  const { drawn } = room.game;
  assert.equal(dueAt(room, now), room.since + TIMES.pace.normal.turn);
  now = dueAt(room, now);
  assert.deepEqual(tick(room, now).events[0], { type: 'discard', seat: me(), tile: drawn });
});

test('with everybody asleep the game stands still, and one tap wakes it with a full turn', () => {
  const room = start(['Ann']);
  let now = run(room, T0, (r) => r.seats.some((s) => s.missed >= TIMES.asleep));
  assert.equal(dueAt(room, now), room.active + TIMES.empty);
  const { move } = room;
  now += 10 * 60000;
  assert.equal(tick(room, now), null);
  assert.ok(command(room, key('Ann'), { type: 'here' }, now));
  assert.equal(room.move, move);
  assert.equal(room.since, now, 'every clock starts again');
  assert.ok(room.game.phase === 'claim' ? dueAt(room, now) >= now : dueAt(room, now) > now, 'only a computer player answering a discard may be at once');
});

test('a dropped player is played for after a short wait and gets the seat back', () => {
  const room = start(['Ann', 'Bo'], { pace: 'none' });
  const bo = at(room, 'Bo');
  let now = T0;
  const annPlays = () => {
    const ann = at(room, 'Ann');
    return actions(room.game, ann).length ? command(room, key('Ann'), { type: 'act', move: room.move, action: choose(stateFor(room, ann, [], now).seen) }, now) : null;
  };
  while (!(room.game.phase === 'turn' && room.game.turn === bo)) {
    if (room.game.phase === 'over') return; // a very short hand
    if (annPlays()) continue;
    if (actions(room.game, bo).length) { command(room, key('Bo'), { type: 'act', move: room.move, action: { type: room.game.phase === 'claim' ? 'pass' : 'flowerWin' } }, now); continue; }
    now = Math.max(now, dueAt(room, now)); tick(room, now);
  }
  assert.equal(dueAt(room, now), room.active + TIMES.idle, 'no time limit: only the table itself is cleared away in the end');
  now = Math.max(now, room.since) + 60000;
  away(room, key('Bo'), now);
  assert.equal(dueAt(room, now), now + TIMES.grace);
  assert.ok(tick(room, now + TIMES.grace).events.length);
  assert.equal(enter(room, { key: key('Bo') }, now + 20000).seat, bo);
  assert.equal(stateFor(room, bo, [], now + 20000).seen.players[bo].hand.length > 0, true);
});

test('when everyone drops the game waits, then the table is cleared away', () => {
  const room = start(['Ann', 'Bo']);
  away(room, key('Ann'), T0 + 1000); away(room, key('Bo'), T0 + 2000);
  assert.equal(dueAt(room, T0 + 3000), T0 + 2000 + TIMES.empty);
  assert.equal(tick(room, T0 + 60000), null);
  const back = T0 + 20 * 60000;
  enter(room, { key: key('Ann') }, back);
  assert.ok(dueAt(room, back) > back, 'the first one back is not already out of time');
  away(room, key('Ann'), back);
  assert.deepEqual(tick(room, back + TIMES.empty), { closed: true });
});

test('someone new joins a game at once in place of a computer player, if the host agrees', () => {
  const seats = [0, 0, 0, 0];
  for (let i = 0; i < 60; i++) {
    const room = start(['Ann']); const before = structuredClone(room.game); const ann = at(room, 'Ann');
    assert.deepEqual(ask(room, 'Bo'), { asking: true }); assert.equal(at(room, 'Bo'), -1);
    const { asking } = stateFor(room, ann, [], T0); assert.deepEqual([asking.name, asking.by], ['Bo', ann]); assert.ok(!JSON.stringify(asking).includes('secret'));
    assert.deepEqual(admit(room, 'Ann'), { events: [], to: 'all', asker: key('Bo'), why: null });
    const bo = at(room, 'Bo'); assert.notEqual(bo, ann); seats[(bo - ann + 4) % 4]++;
    assert.deepEqual(room.game, before); assert.deepEqual(stateFor(room, bo, [], T0).seen.players[bo].hand, before.players[bo].hand, 'the hand that was being played there');
    assert.equal(stateFor(room, ann, [], T0).asking, null);
  }
  assert.ok(seats.slice(1).every((n) => n > 5), `any of the three seats: ${seats}`);
});

test('the game stands still while the host decides, and goes on with the time that was left', () => {
  const room = start(['Ann', 'Bo']); let now = run(room, T0, (r) => r.game.phase === 'turn' && r.seats[r.game.turn].key, () => { for (const s of room.seats) s.missed = 0; });
  const seat = room.game.turn; const who = room.seats[seat].key; const { move } = room; now = room.since + 5000; const { left } = stateFor(room, seat, [], now); assert.equal(left, 15000);
  ask(room, 'Cy', now); const action = actions(room.game, seat).find((a) => a.type === 'discard'); const still = JSON.stringify(room.game);
  assert.equal(stateFor(room, seat, [], now + 9000).left, null); assert.equal(command(room, who, { type: 'act', move, action }, now + 9000), null); assert.equal(tick(room, now + 20000), null);
  const other = key('Ann') === room.seats[hostSeat(room, now)].key ? 'Bo' : 'Ann'; assert.equal(admit(room, other, true, now + 20000), null, 'only the host is asked');
  assert.equal(command(room, key('Ann'), { type: 'admit', id: room.asking.id + 1, yes: true }, now + 20000), null); assert.equal(command(room, key('Ann'), { type: 'admit', id: room.asking.id }, now + 20000), null);
  assert.equal(admit(room, 'Ann', false, now + 20000).why, 'declined'); assert.equal(at(room, 'Cy'), -1);
  assert.equal(JSON.stringify(room.game), still); assert.equal(stateFor(room, seat, [], now + 20000).left, left); assert.ok(command(room, who, { type: 'act', move, action }, now + 20000));
});

test('a question to the host ends by itself', () => {
  const room = start(['Ann', 'Bo']); ask(room, 'Cy'); assert.deepEqual(ask(room, 'Di'), { error: 'later' }, 'one at a time'); assert.deepEqual(ask(room, 'Cy'), { asking: true }, 'the same person again, on a new connection');
  assert.equal(dueAt(room, T0), T0 + TIMES.ask); assert.equal(tick(room, T0 + TIMES.ask).why, 'noAnswer'); assert.equal(room.asking, null);
  let now = T0 + TIMES.ask; ask(room, 'Cy', now); assert.equal(withdraw(room, key('Bo'), now), null); assert.equal(withdraw(room, key('Cy'), now).why, 'left'); assert.equal(withdraw(room, key('Cy'), now), null);
  ask(room, 'Cy', now); away(room, key('Ann'), now); assert.equal(stateFor(room, at(room, 'Bo'), [], now).asking.by, at(room, 'Bo'), 'the next person answers for a host without a connection');
  away(room, key('Bo'), now); assert.equal(dueAt(room, now), now); assert.equal(tick(room, now).why, 'empty'); assert.deepEqual(ask(room, 'Cy', now), { error: 'empty' });
  for (const name of ['Ann', 'Bo']) enter(room, { key: key(name) }, now);
  command(room, key('Bo'), { type: 'leave' }, now); ask(room, 'Cy', now); admit(room, 'Ann', true, now); assert.deepEqual(ask(room, 'Di', now), { error: 'later' }, 'asked too often');
  now += TIMES.askAgain; ask(room, 'Di', now); assert.ok(room.asking); enter(room, { key: key('Bo'), name: 'Bo' }, now); assert.ok(at(room, 'Bo') >= 0, 'whoever left comes back without asking'); assert.ok(room.asking); admit(room, 'Ann', true, now);
  now += TIMES.askAgain; assert.deepEqual(ask(room, 'Ed', now), { error: 'full' });
});

test('if the last seat goes while somebody asks for it, they are told at once', () => {
  const room = start(['Ann', 'Bo', 'Cy', 'Di']); command(room, key('Di'), { type: 'leave' }, T0); ask(room, 'Ed'); enter(room, { key: key('Di'), name: 'Di' }, T0);
  assert.equal(dueAt(room, T0), T0); assert.equal(tick(room, T0).why, 'full');
});

test('leaving and being removed free the seat; the removed cannot return', () => {
  const room = start(['Ann', 'Bo', 'Cy']);
  assert.equal(command(room, key('Bo'), { type: 'remove', seat: at(room, 'Cy') }, T0), null);
  assert.equal(command(room, key('Ann'), { type: 'remove', seat: at(room, 'Cy') }, T0).removed, key('Cy'));
  assert.deepEqual(enter(room, { key: key('Cy'), name: 'Cy' }, T0), { error: 'removed' });
  assert.ok(command(room, key('Ann'), { type: 'leave' }, T0));
  assert.equal(hostSeat(room, T0), at(room, 'Bo'));
  assert.ok(command(room, key('Bo'), { type: 'leave' }, T0));
  assert.equal(tick(room, T0 + TIMES.vacant), null, 'they may come back to the game'); assert.deepEqual(tick(room, T0 + TIMES.empty), { closed: true });
  const early = open(['Ann']); command(early, key('Ann'), { type: 'leave' }, T0); assert.deepEqual(tick(early, T0 + TIMES.vacant), { closed: true });
});


test('whoever leaves during a game and joins again is back at once in their own seat, with the same hand', () => {
  for (let i = 0; i < 40; i++) {
    const room = start(['Ann', 'Bo']); const seat = at(room, 'Bo'); const { hand } = stateFor(room, seat, [], T0).seen.players[seat]; command(room, key('Bo'), { type: 'hand', hand: true }, T0);
    command(room, key('Bo'), { type: 'leave' }, T0); assert.ok(!JSON.stringify(stateFor(room, at(room, 'Ann'), [], T0)).includes('secret'));
    assert.deepEqual(enter(room, { key: key('Bo'), name: 'Bo' }, T0), { seat }); assert.deepEqual(stateFor(room, seat, [], T0).seen.players[seat].hand, hand);
  }
  const room = start(['Ann']); const seat = at(room, 'Ann'); command(room, key('Ann'), { type: 'leave' }, T0); const later = T0 + 20 * 60000; // also when nobody else was there
  assert.equal(tick(room, later), null); enter(room, { key: key('Ann'), name: 'Ann' }, later); assert.equal(at(room, 'Ann'), seat); assert.ok(dueAt(room, later) >= later && room.since >= later, 'with a full turn');
});

test('the seat of somebody who left is the last to be given away', () => {
  const room = start(['Ann', 'Bo']); const seat = at(room, 'Bo'); command(room, key('Bo'), { type: 'leave' }, T0);
  for (const name of ['Cy', 'Di']) { ask(room, name); admit(room, 'Ann'); assert.notEqual(at(room, name), seat); }
  ask(room, 'Ed'); admit(room, 'Ann'); assert.equal(at(room, 'Ed'), seat); assert.deepEqual(enter(room, { key: key('Bo'), name: 'Bo' }, T0), { error: 'full' });
});

test('who sits next to whom is by chance, also for whoever joins second', () => {
  const next = [0, 0, 0, 0]; for (let i = 0; i < 6000; i++) { const room = start(['Ann', 'Bo']); next[(at(room, 'Bo') - at(room, 'Ann') + 4) % 4]++; }
  assert.ok(next.slice(1).every((n) => Math.abs(n - 2000) < 220), `${next}`);
});

test('nobody is told that a computer player could have called a tile and did not', () => {
  for (const level of ['easy', 'steady']) {
    const room = start(['Ann'], { pace: 'none', minFaan: 1, level }); const ann = at(room, 'Ann'); let now = T0; let calls = 0; let paused = false;
    for (let i = 0; i < 1500 && room.stage === 'play'; i++) {
      const { seen } = stateFor(room, ann, [], now); const asked = seen.phase === 'claim' && seen.actions.length > 0; let done;
      if (seen.phase === 'over') command(room, key('Ann'), { type: 'ready', move: room.move }, now);
      if (seen.actions.length) done = command(room, key('Ann'), { type: 'act', move: room.move, action: choose(seen) }, now); else { now = Math.max(now, dueAt(room, now)); done = tick(room, now); }
      if (room.stage !== 'play' || done.to !== 'all' && !done.to.includes(ann)) continue; // Ann hears nothing
      const told = stateFor(room, ann, done.events, now);
      if (paused) { assert.ok(['chow', 'pong', 'kong', 'over'].includes(told.events[0]?.type), `after a pause: ${told.events[0]?.type}`); calls++; }
      paused = !asked && told.seen.phase === 'claim' && !told.seen.actions.length;
    }
    assert.ok(calls > 3, `${calls} calls`);
  }
});

test('during a game the others are told as soon as somebody else is the host', () => {
  const room = start(['Ann', 'Bo'], { pace: 'none' }); away(room, key('Ann'), T0); let told = null;
  for (let now = T0, i = 0; i < 500 && told === null; i++) { now = Math.max(now, dueAt(room, now)); tick(room, now); command(room, key('Bo'), { type: 'here' }, now); const bo = at(room, 'Bo'); const may = actions(room.game, bo); if (room.host === key('Bo')) told = now; else if (may.length) command(room, key('Bo'), { type: 'act', move: room.move, action: choose(stateFor(room, bo, [], now).seen) }, now); else if (room.game.phase === 'over') command(room, key('Bo'), { type: 'ready', move: room.move }, now); }
  assert.equal(told, T0 + TIMES.hostAway);
});

test('a page that comes back is let in only while it still has its seat', () => {
  const room = open(['Ann', 'Bo']);
  assert.deepEqual(enter(room, { key: key('Bo'), name: 'Bo', back: true }, T0), { seat: 1 });
  command(room, key('Bo'), { type: 'leave' }, T0);
  assert.deepEqual(enter(room, { key: key('Bo'), name: 'Bo', back: true }, T0), { error: 'none' }, 'the code may be other people\'s now');
  assert.deepEqual(enter(room, { key: key('Bo'), name: 'Bo' }, T0), { seat: 1 });
});

test('with no time limit, a table where nobody does anything is cleared away in the end', () => {
  const room = start(['Ann'], { pace: 'none' }); let now = T0;
  now = run(room, now, () => false); // Ann's page is open all the while
  assert.ok(now >= T0 + TIMES.idle && now < T0 + TIMES.idle + 60000);
});

test('nonsense from a page is turned down', () => {
  const odd = { toString: 1, valueOf: 1 };
  assert.deepEqual(enter(newRoom('1', T0), { key: key('x'), name: odd }, T0), { error: 'name' });
  const room = start(['Ann']); const ann = at(room, 'Ann'); run(room, T0, () => actions(room.game, ann).length);
  assert.equal(command(room, key('Ann'), { type: 'act', move: room.move, action: { type: 'chow', tiles: [odd] } }, T0), null);
  for (const seat of [odd, null, '0', 4, -1, 'key']) assert.equal(command(room, key('Ann'), { type: 'remove', seat }, T0), null);
  if (room.game.phase === 'claim' && actions(room.game, ann).filter((a) => a.type === 'chow').length < 2) assert.equal(command(room, key('Ann'), { type: 'choosing', move: room.move }, T0), null, 'nothing to choose');
});

test('everyone is told the face a player has chosen, also when it changes', () => {
  const room = newRoom('482915', 0); const [a, b] = ['a', 'b'].map((x) => x.repeat(20));
  enter(room, { key: a, name: 'Ann', face: 'popo' }, 0); enter(room, { key: b, name: 'Bo' }, 0); // an older page says nothing of a face
  const faces = () => stateFor(room, 1, [], 0).seats.map((s) => s?.face);
  assert.deepEqual(faces(), ['popo', null, undefined, undefined]);
  assert.deepEqual(command(room, b, { type: 'face', face: 'neoi' }, 1), { events: [], to: 'all' }); assert.equal(faces()[1], 'neoi');
  assert.equal(command(room, b, { type: 'face', face: '<b>' }, 2), null); assert.equal(command(room, b, { type: 'face', face: { a: 1 } }, 2), null); assert.equal(faces()[1], 'neoi');
  away(room, a, 3); enter(room, { key: a, back: true, face: 'zai' }, 4); assert.equal(faces()[0], 'zai');
});
