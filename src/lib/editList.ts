/** Pure helpers for editing a sent list. No platform code, so node --test can run them. */

export const TITLE_MAX = 80;
export const ITEM_MAX = 200;

/** One row in the editor. `id` is null for items added while editing. */
export type DraftRow = { key: string; id: string | null; text: string };

/** What `edit_list` receives: the list's items in their new order. Items left out are deleted. */
export type EditPayloadItem = { id: string | null; text: string };

let counter = 0;
const newKey = () => `new-${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Editor rows for a list's saved items, in their saved order. */
export function rowsFromItems(items: { id: string; text: string; position: number }[]): DraftRow[] {
  return [...items].sort((a, b) => a.position - b.position).map((i) => ({ key: i.id, id: i.id, text: i.text }));
}

export function addRow(rows: DraftRow[], text: string): DraftRow[] {
  const v = text.trim();
  return v ? [...rows, { key: newKey(), id: null, text: v.slice(0, ITEM_MAX) }] : rows;
}

export const removeRow = (rows: DraftRow[], key: string) => rows.filter((r) => r.key !== key);

export const renameRow = (rows: DraftRow[], key: string, text: string) =>
  rows.map((r) => (r.key === key ? { ...r, text: text.slice(0, ITEM_MAX) } : r));

/** Moves a row one place up (-1) or down (+1). Out-of-range moves change nothing. */
export function moveRow(rows: DraftRow[], key: string, by: -1 | 1): DraftRow[] {
  const from = rows.findIndex((r) => r.key === key);
  const to = from + by;
  if (from < 0 || to < 0 || to >= rows.length) return rows;
  const next = [...rows];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Trimmed items in order, with blank rows dropped. A non-empty `draft` (the "Add" box) counts as a new last item. */
export function toPayload(rows: DraftRow[], draft = ''): EditPayloadItem[] {
  const items = rows.map((r) => ({ id: r.id, text: r.text.trim() })).filter((r) => r.text);
  const extra = draft.trim();
  return extra ? [...items, { id: null, text: extra.slice(0, ITEM_MAX) }] : items;
}

export const canSave = (title: string, rows: DraftRow[], draft = '') => !!title.trim() && toPayload(rows, draft).length > 0;

/** True when the edit would change something, so "Save" can stay off for an untouched list. */
export function hasChanges(
  original: { title: string; items: { id: string; text: string; position: number }[] },
  title: string,
  rows: DraftRow[],
  draft = '',
): boolean {
  if (title.trim() !== original.title) return true;
  const before = rowsFromItems(original.items).map((r) => `${r.id}\u0000${r.text}`);
  const after = toPayload(rows, draft).map((r) => `${r.id}\u0000${r.text}`);
  return before.length !== after.length || before.some((v, i) => v !== after[i]);
}

/** Only the person who made a list can edit it. */
export const canEdit = (meId: string | null | undefined, list: { created_by: string } | null | undefined) =>
  !!meId && !!list && list.created_by === meId;
