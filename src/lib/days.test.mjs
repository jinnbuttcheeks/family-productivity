import test from 'node:test';
import assert from 'node:assert/strict';
import { monthDays, occursOn, streak, weekOf, ymd } from './days.ts';

const now = new Date(2026, 10, 14, 12);
const at = (daysAgo) => new Date(2026, 10, 14 - daysAgo, 9).toISOString();

test('ymd pads', () => assert.equal(ymd(new Date(2026, 0, 5)), '2026-01-05'));
test('empty', () => assert.equal(streak([], now), 0));
test('today + yesterday + 2 ago', () => assert.equal(streak([at(0), at(1), at(2), at(2)], now), 3));
test('not yet today keeps streak', () => assert.equal(streak([at(1), at(2)], now), 2));
test('gap breaks it', () => assert.equal(streak([at(0), at(2), at(3)], now), 1));
test('two days ago only = 0', () => assert.equal(streak([at(2)], now), 0));

const ev = (date, repeat, repeat_until = null) => ({ date, repeat, repeat_until });

test('one-off', () => {
  assert.equal(occursOn(ev('2026-11-14', 'none'), '2026-11-14'), true);
  assert.equal(occursOn(ev('2026-11-14', 'none'), '2026-11-21'), false);
});
test('never before start', () => assert.equal(occursOn(ev('2026-11-14', 'daily'), '2026-11-13'), false));
test('weekly across DST and year end', () => {
  assert.equal(occursOn(ev('2026-10-20', 'weekly'), '2026-11-03'), true);
  assert.equal(occursOn(ev('2026-12-29', 'weekly'), '2027-01-05'), true);
  assert.equal(occursOn(ev('2026-12-29', 'weekly'), '2027-01-06'), false);
});
test('monthly skips missing 31st', () => {
  assert.equal(occursOn(ev('2026-01-31', 'monthly'), '2026-03-31'), true);
  assert.equal(occursOn(ev('2026-01-31', 'monthly'), '2026-02-28'), false);
});
test('yearly birthday', () => assert.equal(occursOn(ev('2020-03-08', 'yearly'), '2027-03-08'), true));
test('until is inclusive', () => {
  assert.equal(occursOn(ev('2026-11-01', 'daily', '2026-11-10'), '2026-11-10'), true);
  assert.equal(occursOn(ev('2026-11-01', 'daily', '2026-11-10'), '2026-11-11'), false);
});
test('monthDays', () => {
  assert.equal(monthDays('2028-02').length, 29);
  assert.equal(monthDays('2026-11').at(-1), '2026-11-30');
});

test('weekOf: Mon–Sun, across month and year end', () => {
  assert.deepEqual(weekOf('2026-11-15'), ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15']);
  assert.equal(weekOf('2026-11-16')[0], '2026-11-16');
  assert.deepEqual([weekOf('2026-12-31')[0], weekOf('2026-12-31')[6]], ['2026-12-28', '2027-01-03']);
});
