/* Two computer players of one level against two of another, to see which is stronger.
     node games/mahjong/tests/levels.mjs hard normal [games] [first seed] [options as JSON]
   Prints the points a hand that each player of the first level gains, with the standard error, and how often each level
   won a hand and threw a winning tile. */
import { choose } from '../js/bot.js';
import { playGame } from './simulate.mjs';

const [one = 'hard', two = 'normal', games = '100', first = '1', options = '{}'] = process.argv.slice(2);
const gains = []; const tally = { [one]: { won: 0, threw: 0 }, [two]: { won: 0, threw: 0 } };
for (let i = 0; i < Number(games); i++) {
  const seats = [[one, one, two, two], [one, two, one, two], [one, two, two, one], [two, two, one, one], [two, one, two, one], [two, one, one, two]][i % 6];
  playGame(Number(first) + i, { rounds: 1, ...JSON.parse(options) }, { pick: (seen, random) => choose(seen, random, seats[seen.seat]), onOver: ({ result }) => {
    gains.push(result.change.reduce((sum, points, seat) => sum + (seats[seat] === one ? points / 2 : 0), 0));
    for (const w of result.winners) tally[seats[w.seat]].won++;
    if (result.winners.length && result.from !== null) tally[seats[result.from]].threw++;
  } });
}
const mean = gains.reduce((a, b) => a + b, 0) / gains.length;
const spread = Math.sqrt(gains.reduce((a, g) => a + (g - mean) ** 2, 0) / gains.length / gains.length);
console.log(JSON.stringify({ hands: gains.length, gain: +mean.toFixed(3), error: +spread.toFixed(3), ...tally }));
