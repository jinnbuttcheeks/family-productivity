import test from 'node:test';
import assert from 'node:assert/strict';
import { streak, ymd } from './days.ts';

const now = new Date(2026, 10, 14, 12);
const at = (daysAgo) => new Date(2026, 10, 14 - daysAgo, 9).toISOString();

test('ymd pads', () => assert.equal(ymd(new Date(2026, 0, 5)), '2026-01-05'));
test('empty', () => assert.equal(streak([], now), 0));
test('today + yesterday + 2 ago', () => assert.equal(streak([at(0), at(1), at(2), at(2)], now), 3));
test('not yet today keeps streak', () => assert.equal(streak([at(1), at(2)], now), 2));
test('gap breaks it', () => assert.equal(streak([at(0), at(2), at(3)], now), 1));
test('two days ago only = 0', () => assert.equal(streak([at(2)], now), 0));
