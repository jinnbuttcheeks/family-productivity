import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import type { Repeat } from './days';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
if (!url || !key) throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY (see .env.example)');

export const supabase = createClient(url, key, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// Only refresh tokens while the app is in the foreground.
AppState.addEventListener('change', (s) =>
  s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh(),
);

export type Profile = {
  id: string;
  family_id: string | null;
  name: string;
  emoji: string;
  color: string;
  push_token: string | null;
  ntfy_topic?: string; // missing until migration 003 is run
};
export type Item = {
  id: string;
  list_id: string;
  text: string;
  position: number;
  done: boolean;
  done_by: string | null;
  done_at: string | null;
};
export type List = {
  id: string;
  title: string;
  assigned_to: string;
  created_by: string;
  created_at: string;
  items: Item[];
};
export type CalEvent = {
  id: string;
  title: string;
  date: string;
  time: string | null;
  end_time: string | null;
  repeat: Repeat;
  repeat_until: string | null;
  member_ids: string[];
  created_by: string;
};
