import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByPerson, isDone } from './everyone.ts';

const item = (done, done_at = null) => ({ done, done_at });
const list = (id, assigned_to, items, created_at = '2026-12-01T00:00:00Z') => ({ id, assigned_to, created_at, items });

const lists = [
  list('a1', 'amy', [item(false), item(true, '2026-12-02T00:00:00Z'), item(false)]),
  list('b1', 'bob', [item(true, '2026-12-03T00:00:00Z')]),
  list('b2', 'bob', [item(true, '2026-12-05T00:00:00Z')]),
  list('b3', 'bob', [item(true, '2026-12-04T00:00:00Z')]),
  list('b4', 'bob', [item(true, '2026-12-01T00:00:00Z')]),
  list('b5', 'bob', [item(false)]),
  list('g1', 'gone', [item(false)]),
  list('e1', 'amy', []),
];

test('isDone needs at least one item', () => {
  assert.equal(isDone({ items: [] }), false);
  assert.equal(isDone({ items: [item(true)] }), true);
});

test('me first, then members in order, then former members', () => {
  const g = groupByPerson(lists, ['amy', 'bob', 'cat'], 'bob');
  assert.deepEqual(g.map((p) => p.id), ['bob', 'amy', 'cat', 'gone']);
});

test('counts items left on open lists only', () => {
  const g = groupByPerson(lists, ['amy', 'bob', 'cat'], 'bob');
  const by = Object.fromEntries(g.map((p) => [p.id, p]));
  assert.equal(by.amy.left, 2);
  assert.equal(by.bob.left, 1);
  assert.equal(by.cat.left, 0);
  assert.deepEqual(by.amy.open.map((l) => l.id), ['a1', 'e1']);
});

test('three most recently finished, newest first', () => {
  const [bob] = groupByPerson(lists, ['bob'], 'bob');
  assert.deepEqual(bob.finished.map((l) => l.id), ['b2', 'b3', 'b1']);
});

test('only one person, with a larger finished cap', () => {
  const g = groupByPerson(lists, ['amy', 'bob'], 'amy', { only: 'bob', finishedCap: 10 });
  assert.equal(g.length, 1);
  assert.deepEqual(g[0].finished.map((l) => l.id), ['b2', 'b3', 'b1', 'b4']);
});
