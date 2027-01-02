/* One shared table: who sits where, whose turn is timed, and computer players for empty seats and for
   people who drop out. No network or clock of its own here: every function is given the time in
   milliseconds, so tests can play a whole evening in a moment. worker.js puts it on Cloudflare.

   A room is one plain object that survives JSON.
     const room = newRoom(code, now)
     enter(room, { key, name, face, back }, now) sits down or comes back: { seat }, { error }, or { asking } while
                                           the game waits for the host's word. `back`: only to a seat still held
     away(room, key, now)                  the connection dropped; the seat is kept
     withdraw(room, key, now)              whoever was asking to join has gone
     command(room, key, message, now)      what a player asked for
     dueAt(room, now)                      when tick should next be called, or null
     tick(room, now)                       does one thing that is due
     stateFor(room, seat, events, now)     what that seat may know. Nothing else is ever sent
   away, withdraw, command and tick return null when nothing changed, else { events, to }: who to tell, a list of
   seats or 'all'; with { asker, why } when that is settled: the key of who asked, and why not, or null if they sit down. tick returns { closed } when the table should be cleared away. A `key` is the secret a device made for itself. It proves who is who, so it never leaves here. */
import { DEFAULTS, act, actions, deal, eventsFor, nextHand, startGame, view } from '../js/game.js';
import { firstTime, openingTime } from '../js/open.js';
import { LEVELS, choose } from '../js/bot.js';
import { secureInt } from '../js/tiles.js';

export const PROTOCOL = 1; // raise when an open page could no longer follow the messages
const MINUTE = 60000;
export const TIMES = {
  pace: { normal: { turn: 20000, claim: 8000 }, slow: { turn: 45000, claim: 20000 }, none: { turn: null, claim: null } },
  results: 30000,      // then the next hand comes without waiting for everyone
  grace: 8000,         // a dropped player's seat is left alone this long
  think: [400, 800],   // computer players, as long as when playing alone; they answer a discard at once
  asleep: 2,           // turns missed in a row before the computer stops waiting
  hostAway: MINUTE,    // then the next person can start the game
  empty: 30 * MINUTE,  // a table with nobody awake is cleared away
  vacant: 2 * MINUTE,  // sooner if every seat has been given up, except during a game, which they may come back to
  ask: 30000,          // the host has this long to answer somebody who wants to join
  askAgain: MINUTE,    // until a table that has been asked often may be asked once more
  idle: 120 * MINUTE   // so is one where nobody does anything
};
// How long the page takes to show each event; nobody's time runs during it.
const SHOW = { flowers: 600, discard: 500, draw: 250, chow: 650, pong: 650, kong: 650, kongCall: 650, over: 2600 };

const CHOICES = {
  rounds: [1, 2, 4], minFaan: [1, 3], payment: ['full', 'half'], multipleWins: [true, false],
  dealerStaysOnDraw: [true, false], liability: [true, false], flowerWins: [true, false], swapCalls: [true, false], level: LEVELS, pace: Object.keys(TIMES.pace)
};
const SEATS = [0, 1, 2, 3];
const ASKS = 4; // in a row, as the game stands still each time
const empty = () => ({ key: null, name: null });

export function newRoom(code, now) {
  return {
    code, stage: 'lobby', options: { ...DEFAULTS, pace: 'normal' }, seats: SEATS.map(empty),
    game: null, move: 0, joined: 0, asking: null, removed: [], host: null, since: now, think: TIMES.think[0], active: now
  };
}

export function cleanName(name) {
  const text = (typeof name === 'string' ? name : '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return [...text].slice(0, 12).join('');
}

// The page decides what the faces and the phrases are; here one is only a short word that the others are told.
export const isWord = (word) => typeof word === 'string' && /^[a-z]{2,12}$/.test(word);

// ---- who is at the table ----

const person = (seat) => seat.key !== null;
const awake = (seat) => person(seat) && seat.away === null && seat.missed < TIMES.asleep;
const seatOf = (room, key) => (typeof key === 'string' ? room.seats.findIndex((s) => s.key === key) : -1);

// The person who has been here longest, passing over anyone gone for a while.
export function hostSeat(room, now) {
  const people = SEATS.filter((i) => person(room.seats[i])).sort((a, b) => room.seats[a].joined - room.seats[b].joined);
  return people.find((i) => room.seats[i].away === null || now < room.seats[i].away + TIMES.hostAway) ?? people[0] ?? null;
}

const setHost = (room, now) => { room.host = room.seats[hostSeat(room, now)]?.key ?? null; };

// With nobody awake the game stands still, so the first one back gets a full turn.
function resume(room, now) {
  if (!room.seats.some(awake)) room.since = Math.max(room.since, room.asking?.at ?? now);
}

// ---- joining a game that has started: it stands still until the host has answered ----

const freeSeats = (room) => SEATS.filter((i) => !person(room.seats[i]));
// The host answers, or whoever would be next while the host has no connection.
function answerer(room, now) {
  const host = hostSeat(room, now);
  if (host === null || room.seats[host].away === null) return host;
  return SEATS.filter((i) => person(room.seats[i]) && room.seats[i].away === null).sort((a, b) => room.seats[a].joined - room.seats[b].joined)[0] ?? null;
}

function ask(room, { key, name, face }, now) {
  if (room.asking) return room.asking.key === key ? { asking: true } : { error: 'later' };
  if (answerer(room, now) === null) return { error: 'empty' };
  const { n, at } = room.asks ?? { n: 0, at: now }; const spent = Math.max(0, n - (now - at) / TIMES.askAgain);
  if (spent > ASKS - 1) return { error: 'later' };
  room.asks = { n: spent + 1, at: now };
  room.asking = { id: room.joined++, key, name, face: isWord(face) ? face : null, at: now };
  room.active = now;
  return { asking: true };
}

// The game goes on from where it stood, and `why` is null if whoever asked may sit down.
function settle(room, why, now) {
  const { key, name, face, at } = room.asking;
  room.asking = null;
  room.since += now - at;
  room.active = now;
  const free = freeSeats(room);
  if (!why && !free.length) why = 'full';
  if (!why) {
    const open = free.filter((i) => !room.seats[i].was); // the seat of somebody who left is the last to go
    const from = open.length ? open : free;
    resume(room, now);
    room.seats[from[secureInt(from.length)]] = { key, name, face, joined: room.joined++, away: null, missed: 0, ready: false };
    setHost(room, now);
  }
  return { events: [], to: 'all', asker: key, why };
}

export const withdraw = (room, key, now) => (room.asking && room.asking.key === key ? settle(room, 'left', now) : null);

export function enter(room, { key, name, face, back }, now) {
  if (typeof key !== 'string' || !/^[\w-]{16,64}$/.test(key)) return { error: 'key' };
  if (room.removed.includes(key)) return { error: 'removed' };
  let seat = seatOf(room, key);
  if (seat < 0) {
    if (back) return { error: 'none' }; // the code may have gone to other people since
    const free = freeSeats(room);
    const own = free.find((i) => room.seats[i].was === key); // whoever left during the game comes back to their own seat, hand and score
    if (room.stage === 'end' && own === undefined) return { error: 'over' };
    const tidy = cleanName(name);
    if (!tidy) return { error: 'name' };
    if (!free.length) return { error: 'full' };
    if (room.stage === 'play' && own === undefined) return ask(room, { key, name: tidy, face }, now);
    seat = own ?? free[0];
    room.seats[seat] = { key, name: tidy, joined: room.joined++ };
  } else if (!back) room.seats[seat].name = cleanName(name) || room.seats[seat].name; // joined again by its code, perhaps under a new name
  resume(room, now);
  if (isWord(face)) room.seats[seat].face = face;
  Object.assign(room.seats[seat], { away: null, missed: 0, ready: room.seats[seat].ready ?? false });
  room.active = now;
  setHost(room, now);
  return { seat };
}

export function away(room, key, now) {
  const seat = seatOf(room, key);
  if (seat < 0 || room.seats[seat].away !== null) return null;
  room.seats[seat].away = now;
  room.active = now;
  return { events: [], to: 'all' };
}

function leaveSeat(room, seat, now) {
  room.seats[seat] = room.stage === 'play' ? { ...empty(), was: room.seats[seat].key } : empty();
  setHost(room, now);
  return { events: [], to: 'all' };
}

// ---- what a player may ask for ----

export function command(room, key, message, now) {
  const seat = seatOf(room, key);
  if (seat < 0) return null;
  const me = room.seats[seat];
  room.active = now;
  const slept = me.missed >= TIMES.asleep;
  resume(room, now);
  me.missed = 0;
  const done = obey(room, seat, me, message, now);
  return done ?? (slept ? { events: [], to: 'all' } : null);
}

function obey(room, seat, me, message, now) {
  const host = hostSeat(room, now) === seat;
  switch (message.type) {
    case 'act': {
      if (room.stage !== 'play' || room.asking || message.move !== room.move) return null;
      const action = actions(room.game, seat).find((a) => same(a, message.action));
      return action ? play(room, seat, action, now) : null;
    }
    case 'choosing': // which of several ways to 上: as long as for a discard, counted from the same moment
      if (room.stage !== 'play' || room.asking || room.game.phase !== 'claim' || message.move !== room.move || me.choosing === room.move || actions(room.game, seat).filter((a) => a.type === 'chow').length < 2) return null;
      me.choosing = room.move;
      return { events: [], to: [seat] };
    case 'ready':
      if (room.stage !== 'play' || room.asking || room.game.phase !== 'over' || me.ready || message.move !== room.move) return null;
      me.ready = true;
      return { events: [], to: 'all' };
    case 'face':
      if (!isWord(message.face) || message.face === me.face) return null;
      me.face = message.face;
      return { events: [], to: 'all' };
    case 'hand': // takes each tile from the wall themselves, so that the time it takes says nothing about who could call the last one
      if (typeof message.hand !== 'boolean' || message.hand === Boolean(me.hand)) return null;
      me.hand = message.hand;
      return { events: [], to: [seat] };
    case 'admit': // somebody who wants to join, or not
      if (!room.asking || message.id !== room.asking.id || typeof message.yes !== 'boolean' || seat !== answerer(room, now)) return null;
      return settle(room, message.yes ? null : 'declined', now);
    case 'leave': return leaveSeat(room, seat, now);
    case 'remove': {
      if (!host || message.seat === seat || !SEATS.includes(message.seat)) return null;
      const other = room.seats[message.seat];
      if (!person(other)) return null;
      room.removed = [...room.removed, other.key].slice(-20);
      leaveSeat(room, message.seat, now);
      delete room.seats[message.seat].was; // they cannot come back to it
      return { events: [], to: 'all', removed: other.key };
    }
    case 'options': {
      if (!host || room.stage !== 'lobby' || typeof message.options !== 'object') return null;
      for (const [name, value] of Object.entries(message.options ?? {})) {
        if (Object.hasOwn(CHOICES, name) && CHOICES[name].includes(value)) room.options[name] = value;
      }
      return { events: [], to: 'all' };
    }
    case 'start': return host && room.stage === 'lobby' ? start(room, now) : null;
    case 'again': // the same people, back in the lobby
      if (!host || room.stage !== 'end') return null;
      room.seats = SEATS.map((i) => room.seats.filter(person)[i] ?? empty());
      Object.assign(room, { stage: 'lobby', game: null });
      room.move++;
      return { events: [], to: 'all' };
    default: return null;
  }
}

const list = (x) => (Array.isArray(x) && x.every(Number.isInteger) ? x.join() : '');
const same = (a, b) => a.type === b?.type && (a.tile ?? null) === (b.tile ?? null) && (a.kind ?? null) === (b.kind ?? null) && list(a.tiles) === list(b.tiles);

// ---- playing ----

// Who sits next to whom, whichever seat comes first.
const circle = (room) => { const keys = room.seats.map((s) => s.key); const first = keys.indexOf(keys.filter(Boolean).sort()[0]); return SEATS.map((i) => keys[(first + i) % 4] ?? '').join(); };

function start(room, now) {
  // 執位: everyone, computer players too, gets a seat by chance, but the same people are not left as they sat in the last game.
  // The dice choose the first dealer.
  do for (let i = 3; i > 0; i--) { const j = secureInt(i + 1); [room.seats[i], room.seats[j]] = [room.seats[j], room.seats[i]]; }
  while (room.seats.filter(person).length > 1 && circle(room) === room.sat);
  room.sat = circle(room);
  for (const s of room.seats) delete s.was;
  room.asks = null;
  const { pace, ...rules } = room.options;
  room.game = startGame(rules);
  room.stage = 'play';
  return dealNext(room, now);
}

function dealNext(room, now) {
  for (const s of room.seats) s.ready = false;
  return moved(room, deal(room.game), now);
}

const dealTime = ({ hands, firstThrow, dice }) => (hands === 1 ? firstTime(firstThrow.dice) : 0) + openingTime(dice);

function moved(room, events, now) {
  room.move++;
  // Two things in one go, such as a discard and the next draw, are shown one after the other.
  room.since = now + events.reduce((sum, e) => sum + (e.type === 'deal' ? dealTime(room.game) : SHOW[e.type] ?? 0) * (e.type === 'flowers' ? e.tiles.length : 1), 0);
  room.think = TIMES.think[0] + secureInt(TIMES.think[1] - TIMES.think[0]);
  return { events, to: 'all' };
}

function play(room, seat, action, now) {
  const asking = room.game.phase === 'claim';
  room.game.byHand = room.seats.map((s) => Boolean(s.hand) && awake(s));
  const events = act(room.game, seat, action);
  // Others are still thinking about the tile. Only the one who answered hears of it, or the rest would learn who could call.
  if (asking && room.game.phase === 'claim' && !events.length) return { events, to: [seat] };
  events.push(...silence(room, now));
  return moved(room, events, now);
}

// The computer plays for that seat, without waiting for anyone.
const stoodIn = (room, seat, now) => { const s = room.seats[seat]; return !person(s) || s.missed >= TIMES.asleep || (s.away !== null && s.away + TIMES.grace <= now); };
// Whoever stands in for a person plays well, whatever the level of the computer players.
const answerFor = (room, seat) => choose(view(room.game, seat), secureInt, person(room.seats[seat]) ? 'steady' : room.options.level);

// When only computer players could call a tile and none of them will, that is settled at once. The pause would tell everybody that
// somebody could have called it. Where one of them does call, their answers are kept for tick, so that nobody thinks twice.
function silence(room, now) {
  const events = []; room.answers = null;
  while (room.game.phase === 'claim') {
    const asked = askedSeats(room);
    if (!asked.every((s) => stoodIn(room, s, now))) break;
    const answers = asked.map((s) => [s, answerFor(room, s)]);
    if (answers.some(([, a]) => a.type !== 'pass')) { room.answers = Object.fromEntries(answers); break; }
    for (const [s, a] of answers) events.push(...act(room.game, s, a));
  }
  return events;
}

function carryOn(room, now) {
  nextHand(room.game);
  if (room.game.phase === 'end') {
    room.stage = 'end';
    room.active = now;
    return moved(room, [], now);
  }
  return dealNext(room, now);
}

const askedSeats = (room) => SEATS.filter((s) => actions(room.game, s).length);

// When the seat's move is made for it: { at, by }, by 'computer' or 'clock'. at is null with no time limit.
function deadline(room, seat) {
  const s = room.seats[seat];
  const computer = room.since + (room.game.phase === 'claim' ? 0 : room.think);
  if (!person(s) || s.missed >= TIMES.asleep) return { at: computer, by: 'computer' };
  const limit = TIMES.pace[room.options.pace][room.game.phase === 'claim' && s.choosing !== room.move ? 'claim' : 'turn'];
  const clock = limit === null ? null : room.since + limit;
  if (s.away !== null) {
    const taken = Math.max(computer, s.away + TIMES.grace);
    if (clock === null || taken <= clock) return { at: taken, by: 'computer' };
  }
  return { at: clock, by: 'clock' };
}

const waitedFor = (room) => room.seats.filter(awake);

// When the table is cleared away if nothing more happens.
function closesAt(room) {
  if (!room.seats.some(person)) return room.active + (room.stage === 'play' ? TIMES.empty : TIMES.vacant);
  if (!room.seats.some(awake)) return room.active + TIMES.empty; // the game waits for someone to come back
  return room.stage === 'play' && room.options.pace !== 'none' ? null : room.active + TIMES.idle; // with a time limit, everyone who has gone is soon asleep
}

export function dueAt(room, now) {
  if (room.asking) return freeSeats(room).length && answerer(room, now) !== null ? room.asking.at + TIMES.ask : now;
  const closes = closesAt(room);
  if (!room.seats.some(awake)) return closes;
  if (room.seats[hostSeat(room, now)].key !== room.host) return now;
  const passes = room.seats.filter((s) => person(s) && s.away !== null).map((s) => s.away + TIMES.hostAway).filter((at) => at > now && room.seats[hostSeat(room, at)].key !== room.host); // when somebody else becomes the host
  if (room.stage !== 'play') return Math.min(closes, ...passes);
  if (room.game.phase === 'over') {
    const ready = waitedFor(room);
    return ready.length && ready.every((s) => s.ready) ? now : Math.min(closes ?? Infinity, room.since + TIMES.results, ...passes);
  }
  const times = [...passes, ...askedSeats(room).map((s) => deadline(room, s).at).filter((at) => at !== null)];
  if (closes !== null) times.push(closes);
  return times.length ? Math.min(...times) : null;
}

export function tick(room, now) {
  if (room.asking) return dueAt(room, now) > now ? null : settle(room, !freeSeats(room).length ? 'full' : answerer(room, now) === null ? 'empty' : 'noAnswer', now);
  if ((closesAt(room) ?? Infinity) <= now) return { closed: true };
  if ((dueAt(room, now) ?? Infinity) > now) return null;
  if (room.stage !== 'play' || room.seats[hostSeat(room, now)].key !== room.host) { setHost(room, now); return { events: [], to: 'all' }; }
  if (room.game.phase === 'over') return carryOn(room, now);
  const next = askedSeats(room).map((seat) => ({ seat, ...deadline(room, seat) }))
    .filter((d) => d.at !== null).sort((a, b) => a.at - b.at)[0];
  if (next.by === 'clock') room.seats[next.seat].missed++;
  return play(room, next.seat, next.by === 'clock' ? outOfTime(room.game, next.seat) : (room.game.phase === 'claim' && room.answers?.[next.seat]) || answerFor(room, next.seat), now);
}

// Never throws a win away; otherwise lets the tile go, or puts back the one just drawn.
function outOfTime(game, seat) {
  const may = actions(game, seat);
  return may.find((a) => a.type === 'win' || a.type === 'flowerWin') ?? may.find((a) => a.type === 'pass')
    ?? may.find((a) => a.type === 'discard' && a.tile === game.drawn)
    ?? choose({ ...view(game, seat), actions: may.filter((a) => a.type === 'discard') }, secureInt, 'steady');
}

// ---- what one player is told ----

export function stateFor(room, seat, events, now) {
  const { code, stage, options, move, game } = room;
  const seen = game ? view(game, seat) : null;
  let left = null;
  if (seen && !room.asking) {
    let at = null; // stays so while others may call a tile: that is known only to them
    if (seen.phase === 'over') at = room.since + TIMES.results;
    else if (seen.actions.length) at = deadline(room, seat).at;
    else if (seen.phase === 'turn' || seen.phase === 'flower') at = person(room.seats[game.turn]) ? deadline(room, game.turn).at : null;
    if (at !== null) left = Math.max(0, at - now);
  }
  return {
    type: 'state', code, stage, options, move, you: seat, host: hostSeat(room, now),
    seats: room.seats.map((s) => (person(s)
      ? { name: s.name, face: s.face ?? null, here: s.away === null, asleep: s.missed >= TIMES.asleep, ready: Boolean(s.ready) }
      : null)),
    asking: room.asking && { id: room.asking.id, name: room.asking.name, face: room.asking.face, by: answerer(room, now) }, // somebody wants to join
    seen, events: seen ? eventsFor(events, seat) : [], left
  };
}
