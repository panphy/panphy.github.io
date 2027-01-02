/* A seat at a table on the server (server/worker.js lists the messages): keeps the connection, comes back after a
   dropout, and turns each message so that the person here is seat 0, as in a game against the computer. */

// The table server, for the pages it lets in (ORIGINS in server/wrangler.jsonc). Elsewhere there is only the computer to play.
export const SERVER = { 'panphy.app': 'https://panphy-mahjong.panphy.workers.dev', localhost: 'http://localhost:8791', '127.0.0.1': 'http://localhost:8791' }[globalThis.location?.hostname] ?? '';
const PROTOCOL = 1; // the same as in server/room.js
export const CODE = /^\d{6}$/; // a table's code
const PING = 10000; const PATIENCE = 8000; // a connection that leaves a ping unanswered this long is dead
const AGAIN = [500, 1500, 3000, 6000, 10000, 15000]; // before each new attempt
const TRIES = 4; // to get in at all, or to say goodbye; someone already seated never gives up

// Turns the seats of a state message by `you` places. A computer player is a number, the same for everyone at the table.
export function turned(message) {
  const me = message.you;
  const to = (seat) => (typeof seat === 'number' ? (seat - me + 4) % 4 : seat);
  const round = (list) => list.map((_, i) => list[(i + me) % 4]);
  const { seen } = message;
  const state = {
    ...message, host: to(message.host), asking: message.asking && { ...message.asking, by: to(message.asking.by) }, seats: round(message.seats), names: round(message.seats.map((s, i) => s?.name ?? i)),
    table: { you: me, host: message.host, seats: message.seats }, // as they are, the same for everyone
    events: message.events.map((e) => ({ ...e, ...('seat' in e ? { seat: to(e.seat) } : {}), ...('from' in e ? { from: to(e.from) } : {}) }))
  };
  if (!seen) return state;
  state.seen = { ...seen, seat: 0, dealer: to(seen.dealer), firstDealer: to(seen.firstDealer), scores: round(seen.scores) };
  if (!seen.players) return state;
  Object.assign(state.seen, {
    ...(seen.firstThrow ? { firstThrow: { ...seen.firstThrow, seat: to(seen.firstThrow.seat) } } : {}), turn: to(seen.turn), last: seen.last && { ...seen.last, seat: to(seen.last.seat) },
    players: round(seen.players).map((p) => ({ ...p, melds: p.melds.map((m) => ({ ...m, from: to(m.from) })) })),
    result: seen.result && { ...seen.result, from: to(seen.result.from), change: round(seen.result.change), winners: seen.result.winners.map((w) => ({ ...w, seat: to(w.seat) })) }
  });
  return state;
}

// Opens a table: { code } or { why: 'busy' | 'offline' }.
export async function openTable() {
  try {
    const reply = await fetch(`${SERVER}/tables`, { method: 'POST' });
    return reply.ok ? { code: (await reply.json()).code } : { why: 'busy' };
  } catch { return { why: 'offline' }; }
}

/* Sits down at a table, or with `back` returns to a seat already held.
     next()        the next state, turned, in order. `at` is when it came
     waiting()     how many have come that next() has not given yet
     send(message) true if it could be sent
     leave()       gives the seat up, or no longer asks for one, if need be as soon as there is a connection again
     close()       hangs up without a word
   lost(true) is called when the connection drops and lost(false) when it is back, came() when a state arrives,
   waits() when the host is asked whether to let this person into a game, said({ seat, word }) when somebody else says something, and ended(why) once, when there is no way back in. */
export function sit({ code, key, name, face = () => null, back = false, server = SERVER, Socket = globalThis.WebSocket, came = () => {}, waits = () => {}, said = () => {}, lost = () => {}, ended = () => {} }) {
  const queue = []; let taker = null; let ws = null; let over = false; let seated = back; let failed = 0; let down = false; let leaving = false; let gone = false; let you = 0;
  let timer = 0; let pinger = 0; let pinged = 0;
  const finish = (why) => { if (over) return; close(); if (!leaving) ended(why); };

  function open() {
    clearTimeout(timer);
    const mine = ws = new Socket(`${server.replace(/^http/, 'ws')}/tables/${code}`);
    timer = setTimeout(() => { if (mine === ws) drop(); }, PATIENCE);
    mine.onopen = () => { if (mine === ws) { clearTimeout(timer); mine.send(JSON.stringify({ type: 'hello', protocol: PROTOCOL, key, name, face: face(), back: seated })); beat(); } };
    mine.onmessage = ({ data }) => {
      if (mine !== ws) return;
      pinged = 0;
      if (data === 'pong') return;
      const message = JSON.parse(data);
      if (message.type === 'refused') { finish(message.why); return; }
      if (leaving) { if (message.type === 'state') { down = false; goodbye(); } return; }
      if (message.type === 'say') { said({ seat: (message.seat - you + 4) % 4, word: message.word }); return; }
      if (message.type === 'wait') waits();
      if (message.type !== 'state') return;
      you = message.you;
      seated = true; failed = 0;
      if (down) { down = false; lost(false); }
      const state = { ...turned(message), at: performance.now() };
      came(state);
      if (taker) { const give = taker; taker = null; give(state); } else queue.push(state);
    };
    mine.onclose = ({ code: reason }) => { if (mine === ws) { if (reason === 4002) finish('replaced'); else drop(); } };
  }
  // Pings also find out that a connection is dead when nothing says so.
  function beat() {
    clearInterval(pinger); pinged = 0;
    const tick = () => {
      const now = performance.now();
      if (pinged && now - pinged > PATIENCE) { drop(); return; }
      if (ws?.readyState === 1 && !pinged) { pinged = now; ws.send('ping'); }
    };
    let n = 0;
    pinger = setInterval(() => { if (pinged || ++n % (PING / 1000) === 0) tick(); }, 1000);
    tick();
  }
  function drop() {
    if (over) return;
    clearInterval(pinger); clearTimeout(timer); pinged = 0; gone = false;
    const old = ws; ws = null; try { old?.close(); } catch { /* already closed */ }
    if (!down) { down = true; if (!leaving) lost(true); }
    if (++failed >= TRIES && (!seated || leaving)) { finish('offline'); return; }
    timer = setTimeout(() => { if (!globalThis.document?.hidden) open(); }, AGAIN[Math.min(failed, AGAIN.length) - 1] * (.8 + Math.random() * .4));
  }
  // A phone that wakes up, or finds its network again, does not wait for its turn. A page out of sight waits for this, or a
  // forgotten tab would come back again and again and keep its friends waiting.
  function wake() {
    if (over || globalThis.document?.hidden) return;
    if (!ws) { failed = 0; open(); } else if (ws.readyState === 1 && !pinged) { pinged = performance.now(); ws.send('ping'); }
  }
  globalThis.addEventListener?.('online', wake); globalThis.document?.addEventListener('visibilitychange', wake);
  function close() {
    over = true; clearTimeout(timer); clearInterval(pinger); queue.length = 0;
    globalThis.removeEventListener?.('online', wake); globalThis.document?.removeEventListener('visibilitychange', wake);
    const old = ws; ws = null; try { old?.close(); } catch { /* already closed */ }
  }
  // The table answers by hanging up. Until then the seat may still be held, and the others would wait for somebody who has gone.
  function goodbye() { if (ws?.readyState === 1 && !down && !gone) { gone = true; ws.send(JSON.stringify({ type: 'leave' })); } }
  open();
  return {
    code, close, leave: () => { if (over || leaving) return; leaving = true; failed = 0; goodbye(); }, waiting: () => queue.length,
    next: () => (queue.length ? Promise.resolve(queue.shift()) : new Promise((give) => { taker = give; })),
    send: (message) => { if (ws?.readyState !== 1 || down) return false; ws.send(JSON.stringify(message)); return true; }
  };
}
