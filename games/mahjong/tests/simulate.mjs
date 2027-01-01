/* Computer players play whole games, checking the table after every move.
     node games/mahjong/tests/simulate.mjs [games] [first seed] [options as JSON]
   Prints how often each hand came up. Any broken rule stops it with the seed that shows it. */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { choose } from '../js/bot.js';
import { act, actions, deal, newGame, nextHand, view } from '../js/game.js';
import { kindOf, seededInt, shuffledWall } from '../js/tiles.js';

const SEATS = [0, 1, 2, 3];

// Nothing lost or doubled, everyone holding the right number of tiles, and the scores adding up to nothing.
export function checkTable(game) {
  const everything = [...game.wall];
  game.players.forEach((p, seat) => {
    everything.push(...p.hand, ...p.flowers, ...p.discards, ...p.melds.flatMap((m) => m.tiles));
    const size = p.hand.length + p.melds.length * 3;
    // A dealer dealt seven flowers holds all fourteen tiles while choosing.
    if (game.phase === 'flower' && seat === game.turn) assert.ok(size === 13 || size === 14, `seat ${seat} holds ${size}`);
    else if (game.phase !== 'over') assert.equal(size, game.phase === 'turn' && seat === game.turn || (game.claim?.type === 'rob' && seat === game.claim.from) ? 14 : 13, `seat ${seat} holds ${size}`);
    for (const m of p.melds) {
      const kinds = m.tiles.map(kindOf);
      if (m.type === 'chow') assert.ok(kinds[1] === kinds[0] + 1 && kinds[2] === kinds[0] + 2);
      else assert.ok(kinds.length === (m.type === 'kong' ? 4 : 3) && new Set(kinds).size === 1);
    }
  });
  assert.equal(everything.length, 144);
  assert.equal(new Set(everything).size, 144);
  assert.equal(game.scores.reduce((a, b) => a + b, 0), 0);
}

export function playGame(seed, options = {}, { pick = choose, onOver = () => {} } = {}) {
  const random = seededInt(seed);
  let game = newGame(options, random(4));
  while (game.phase !== 'end') {
    deal(game, shuffledWall(random));
    checkTable(game);
    for (let moves = 0; game.phase !== 'over'; moves++) {
      assert.ok(moves < 1000, 'the hand never ends');
      const asked = SEATS.filter((s) => actions(game, s).length);
      assert.ok(asked.length, `nobody can move in phase ${game.phase}`);
      const seat = asked[random(asked.length)]; // answers arrive in any order
      act(game, seat, pick(view(game, seat), random));
      checkTable(game);
    }
    for (const w of game.result.winners) assert.ok(w.faan >= game.options.minFaan, 'too few faan to win');
    onOver(game);
    game = JSON.parse(JSON.stringify(nextHand(game))); // a table must survive being stored
  }
  return game;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [games = '20', first = '1', options = '{}'] = process.argv.slice(2);
  const tally = {};
  const add = (key) => { tally[key] = (tally[key] ?? 0) + 1; };
  let hands = 0; let faan = 0; let wins = 0;
  const start = Date.now();
  for (let i = 0; i < Number(games); i++) {
    const seed = Number(first) + i;
    try {
      playGame(seed, JSON.parse(options), { onOver: (game) => {
        hands++;
        const { winners, from } = game.result;
        if (!winners.length) add('= draw');
        else add(from === null ? '= self-draw' : '= discard');
        for (const w of winners) { wins++; faan += w.faan; add(`${String(w.faan).padStart(2)} faan`); for (const [key] of w.items) add(key); }
      } });
    } catch (error) { console.error(`Seed ${seed}:`); throw error; }
  }
  console.log(JSON.stringify({ games: Number(games), hands, meanFaan: +(faan / wins).toFixed(2), seconds: Math.round((Date.now() - start) / 1000), tally }));
}
