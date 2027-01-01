import test from 'node:test'; import assert from 'node:assert/strict';
import { almanac, day, holidays, today, untilMidnight } from '../js/almanac.js';

const dates = (y) => [...holidays(y).keys()].filter((n) => new Date(n * 864e5).getUTCDay()).sort((a, b) => a - b).map((n) => new Date(n * 864e5).toISOString().slice(5, 10)).join(' ');
test('general holidays match the government list', () => { // gov.hk, 2026 and 2027; it leaves out festivals that fall on a Sunday
  assert.equal(dates(2026), '01-01 02-17 02-18 02-19 04-03 04-04 04-06 04-07 05-01 05-25 06-19 07-01 09-26 10-01 10-19 12-25 12-26');
  assert.equal(dates(2027), '01-01 02-06 02-08 02-09 03-26 03-27 03-29 04-05 05-01 05-13 06-09 07-01 09-16 10-01 10-08 12-25 12-27');
});
test('a holiday that falls on a Sunday moves, and its name with it', () => {
  const y = holidays(2029); const at = (m, d) => y.get(day(2029, m, d)); assert.equal(at(9, 23), '中秋節翌日'); assert.equal(at(9, 24), '中秋節後第二日');
});
test('lunar dates, including a New Year that browsers put a day late', () => {
  const at = (y, m, d) => { const a = almanac(day(y, m, d)); return `${a.lunarYear}${a.lunarMonth}${a.lunarDay}`; };
  assert.match(at(2027, 2, 6), /^丁未正月.初一$/); assert.equal(at(2027, 1, 1), '丙午十一月大廿四'); assert.match(at(2022, 1, 14), /^辛丑十二月.十二$/);
});
test('the day changes at midnight in Hong Kong', () => {
  const noon = Date.UTC(2026, 11, 31, 15, 59, 59); assert.equal(today(noon), day(2026, 12, 31)); assert.equal(today(noon + 1000), day(2027, 1, 1)); assert.equal(untilMidnight(noon), 1000);
});
