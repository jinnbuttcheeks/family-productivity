import test from 'node:test';
import assert from 'node:assert/strict';
import { addRow, canEdit, canSave, hasChanges, moveRow, removeRow, renameRow, rowsFromItems, toPayload } from './editList.ts';

const original = {
  title: 'Chores',
  items: [
    { id: 'b', text: 'Dishes', position: 2 },
    { id: 'a', text: 'Bins', position: 1 },
    { id: 'c', text: 'Laundry', position: 3 },
  ],
};

test('rowsFromItems keeps saved order and ids', () => {
  assert.deepEqual(rowsFromItems(original.items).map((r) => r.id), ['a', 'b', 'c']);
});

test('add, rename, remove and reorder rows', () => {
  let rows = rowsFromItems(original.items);
  rows = addRow(rows, '  Vacuum  ');
  assert.equal(rows.at(-1).text, 'Vacuum');
  assert.equal(rows.at(-1).id, null);
  assert.equal(addRow(rows, '   '), rows, 'blank adds nothing');
  rows = renameRow(rows, 'b', 'Dishes and pans');
  rows = removeRow(rows, 'c');
  rows = moveRow(rows, rows.at(-1).key, -1);
  assert.deepEqual(toPayload(rows), [
    { id: 'a', text: 'Bins' },
    { id: null, text: 'Vacuum' },
    { id: 'b', text: 'Dishes and pans' },
  ]);
});

test('moveRow ignores moves past either end', () => {
  const rows = rowsFromItems(original.items);
  assert.equal(moveRow(rows, 'a', -1), rows);
  assert.equal(moveRow(rows, 'c', 1), rows);
  assert.equal(moveRow(rows, 'missing', 1), rows);
});

test('toPayload trims, drops blank rows and adds the pending draft', () => {
  const rows = renameRow(rowsFromItems(original.items), 'b', '   ');
  assert.deepEqual(toPayload(rows, ' Mop '), [
    { id: 'a', text: 'Bins' },
    { id: 'c', text: 'Laundry' },
    { id: null, text: 'Mop' },
  ]);
});

test('canSave needs a title and at least one item', () => {
  const rows = rowsFromItems(original.items);
  assert.equal(canSave('Chores', rows), true);
  assert.equal(canSave('  ', rows), false);
  assert.equal(canSave('Chores', []), false);
  assert.equal(canSave('Chores', [], 'Mop'), true);
});

test('hasChanges spots title, text, order, add and remove', () => {
  const rows = rowsFromItems(original.items);
  assert.equal(hasChanges(original, 'Chores', rows), false);
  assert.equal(hasChanges(original, ' Chores ', rows), false);
  assert.equal(hasChanges(original, 'Weekend', rows), true);
  assert.equal(hasChanges(original, 'Chores', renameRow(rows, 'a', 'Bins out')), true);
  assert.equal(hasChanges(original, 'Chores', moveRow(rows, 'a', 1)), true);
  assert.equal(hasChanges(original, 'Chores', removeRow(rows, 'a')), true);
  assert.equal(hasChanges(original, 'Chores', rows, 'Mop'), true);
});

test('only the creator can edit', () => {
  assert.equal(canEdit('me', { created_by: 'me' }), true);
  assert.equal(canEdit('me', { created_by: 'mum' }), false);
  assert.equal(canEdit(null, { created_by: 'me' }), false);
  assert.equal(canEdit('me', null), false);
});
