import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

let channelSeq = 0;

/**
 * Runs `query`, then re-runs it whenever a row in `tables` changes (RLS keeps it to this family).
 * `key` must change whenever the query's inputs change.
 */
export function useLive<T>(
  key: string,
  query: () => PromiseLike<{ data: T | null; error: { message: string } | null }>,
  tables: string[],
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  });

  const load = useCallback(async () => {
    const r = await queryRef.current();
    if (r.error) setError(r.error.message);
    else {
      setError(null);
      setData(r.data);
    }
  }, []);

  const tableKey = tables.join(',');
  useEffect(() => {
    load();
    const ch = supabase.channel(`live-${++channelSeq}`);
    for (const t of tableKey.split(',').filter(Boolean))
      ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, load);
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [key, load, tableKey]);

  return { data, setData, error, reload: load };
}
