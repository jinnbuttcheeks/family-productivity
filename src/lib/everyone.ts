type Item = { done: boolean; done_at: string | null };
type List = { id: string; assigned_to: string; created_at: string; items: Item[] };

export type PersonLists<L> = { id: string; left: number; open: L[]; finished: L[] };

export const isDone = (l: { items: Item[] }) => l.items.length > 0 && l.items.every((i) => i.done);

/** When the list was finished: the last tick, or when it was sent if no tick has a time. */
const finishedAt = (l: List) =>
  l.items.reduce((max, i) => (i.done_at && i.done_at > max ? i.done_at : max), l.created_at);

/**
 * Groups family lists by the person they were sent to. `meId` comes first, then the other
 * members in `memberIds` order, then anyone who has lists but is no longer a member.
 * Open lists keep the input order; finished lists are newest first, capped at `finishedCap`.
 * With `only` set, returns just that person.
 */
export function groupByPerson<L extends List>(
  lists: L[],
  memberIds: string[],
  meId: string | null | undefined,
  { only, finishedCap = 3 }: { only?: string | null; finishedCap?: number } = {},
): PersonLists<L>[] {
  const ids = [...(meId ? [meId] : []), ...memberIds.filter((id) => id !== meId)];
  for (const l of lists) if (!ids.includes(l.assigned_to)) ids.push(l.assigned_to);

  return ids
    .filter((id) => !only || id === only)
    .map((id) => {
      const theirs = lists.filter((l) => l.assigned_to === id);
      const open = theirs.filter((l) => !isDone(l));
      const finished = theirs
        .filter(isDone)
        .sort((a, b) => finishedAt(b).localeCompare(finishedAt(a)))
        .slice(0, finishedCap);
      const left = open.reduce((n, l) => n + l.items.filter((i) => !i.done).length, 0);
      return { id, left, open, finished };
    });
}
