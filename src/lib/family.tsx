import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase, type Profile } from './supabase';

type Family = {
  session: Session | null;
  me: Profile | null;
  members: Profile[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

const Ctx = createContext<Family | null>(null);

export function FamilyProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
      if (!data.session) {
        setMe(null);
        setMembers([]);
      } else {
        const p = await supabase.from('profiles').select('*').eq('id', data.session.user.id).single();
        if (p.error) throw p.error;
        setMe(p.data);
        if (p.data.family_id) {
          const m = await supabase.from('profiles').select('*').eq('family_id', p.data.family_id).order('created_at');
          if (m.error) throw m.error;
          setMembers(m.data);
        }
      }
      setError(null);
    } catch (e) {
      // Never fall through to onboarding on a network blip: that would create a second family.
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fires INITIAL_SESSION right away, which does the first load.
    // Supabase warns against awaiting its own calls inside this callback, hence the timeout.
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== 'TOKEN_REFRESHED') setTimeout(reload, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [reload]);

  // New member joins or changes their avatar → every phone updates.
  const familyId = me?.family_id;
  useEffect(() => {
    if (!familyId) return;
    const ch = supabase
      .channel('family-profiles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => reload())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [familyId, reload]);

  return <Ctx.Provider value={{ session, me, members, loading, error, reload }}>{children}</Ctx.Provider>;
}

export function useFamily() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFamily outside FamilyProvider');
  return v;
}

/** Stop pushes to this phone for this account, then sign out. */
export async function signOut() {
  const { data } = await supabase.auth.getSession();
  if (data.session) await supabase.from('profiles').update({ push_token: null }).eq('id', data.session.user.id);
  await supabase.auth.signOut();
}

/** Member lookup with a safe fallback for someone who left. */
export function useMember() {
  const { members } = useFamily();
  return (id: string | null | undefined) =>
    members.find((m) => m.id === id) ?? { id: '', name: 'Someone', emoji: '👤', color: '#9A96A8' };
}
