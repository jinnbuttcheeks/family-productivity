import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { Pressy } from '@/components/Pressy';
import { Progress } from '@/components/Progress';
import { streak } from '@/lib/days';
import { useFamily, useMember } from '@/lib/family';
import { supabase, type List } from '@/lib/supabase';
import { c, t } from '@/lib/theme';
import { useLive } from '@/lib/useLive';

const twoMonthsAgo = () => new Date(Date.now() - 60 * 864e5).toISOString();
const isDone = (l: List) => l.items.length > 0 && l.items.every((i) => i.done);

export default function Todos() {
  const { me } = useFamily();
  const member = useMember();
  const lists = useLive(
    'lists',
    () => supabase.from('lists').select('*, items(*)').order('created_at', { ascending: false }).returns<List[]>(),
    ['lists', 'items'],
  );
  const mine = useLive(
    me?.id ?? '',
    () => supabase.from('items').select('done_at').eq('done_by', me!.id).gte('done_at', twoMonthsAgo()),
    ['items'],
  );

  const all = lists.data ?? [];
  const forMe = all.filter((l) => l.assigned_to === me?.id);
  const open = forMe.filter((l) => !isDone(l));
  const finished = forMe.filter(isDone).slice(0, 5);
  const sent = all.filter((l) => l.created_by === me?.id && l.assigned_to !== me?.id).slice(0, 10);
  const left = open.reduce((n, l) => n + l.items.filter((i) => !i.done).length, 0);
  const days = streak((mine.data ?? []).map((r) => r.done_at!));
  const today = (mine.data ?? []).filter((r) => new Date(r.done_at!).toDateString() === new Date().toDateString()).length;

  useEffect(() => {
    Notifications.setBadgeCountAsync(open.length).catch(() => {});
  }, [open.length]);

  const card = (l: List, who: string | null, i: number) => {
    const p = member(who ?? l.created_by);
    const done = l.items.filter((x) => x.done).length;
    return (
      <Animated.View key={l.id} entering={FadeInDown.delay(i * 40).springify().dampingRatio(1)} layout={LinearTransition.springify().dampingRatio(1)}>
        <Pressy onPress={() => router.push(`/list/${l.id}`)} style={[t.card, { gap: 12 }, isDone(l) && { opacity: 0.6 }]}>
          <View style={t.row}>
            <Avatar emoji={p.emoji} color={p.color} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={[t.body, { fontWeight: '700' }]} numberOfLines={1}>
                {l.title}
              </Text>
              <Text style={t.sub} numberOfLines={1}>
                {who ? `for ${p.name}` : `from ${p.name}`} · {done}/{l.items.length}
              </Text>
            </View>
            {isDone(l) && <Text style={{ fontSize: 22 }}>✅</Text>}
          </View>
          <Progress value={l.items.length ? done / l.items.length : 0} color={isDone(l) ? c.done : p.color} />
        </Pressy>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={t.screen}>
      <ScrollView contentContainerStyle={t.pad} refreshControl={<RefreshControl refreshing={false} onRefresh={lists.reload} />}>
        <Text style={t.sub}>Hi {me?.name} {me?.emoji}</Text>
        <Text style={t.h1}>{left === 0 ? 'All clear!' : `${left} thing${left === 1 ? '' : 's'} to do`}</Text>

        <View style={[t.row, { marginVertical: 4 }]}>
          <Stat big={`🔥 ${days}`} small="day streak" tint={days > 0 ? c.accentSoft : c.line} />
          <Stat big={`${today}`} small="done today" tint="#E3F5EC" />
        </View>

        {lists.error && <Text style={[t.sub, { color: c.accent }]}>Couldn’t load lists: {lists.error}</Text>}

        <Text style={t.h2}>For you</Text>
        {open.length === 0 && <Text style={t.sub}>Nothing waiting. Enjoy it, or send someone a list.</Text>}
        {open.map((l, i) => card(l, null, i))}

        {sent.length > 0 && <Text style={t.h2}>You sent</Text>}
        {sent.map((l, i) => card(l, l.assigned_to, i))}

        {finished.length > 0 && <Text style={t.h2}>Recently finished</Text>}
        {finished.map((l, i) => card(l, null, i))}
      </ScrollView>

      <Pressy onPress={() => router.push('/new-list')} accessibilityLabel="Send a new to-do list" style={s.fab}>
        <Text style={s.fabText}>＋ New list</Text>
      </Pressy>
    </SafeAreaView>
  );
}

function Stat({ big, small, tint }: { big: string; small: string; tint: string }) {
  return (
    <View style={[s.stat, { backgroundColor: tint }]}>
      <Text style={s.statBig}>{big}</Text>
      <Text style={t.sub}>{small}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  stat: { flex: 1, borderRadius: 18, padding: 14, gap: 2 },
  statBig: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6, color: c.ink, fontVariant: ['tabular-nums'] },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    backgroundColor: c.accent,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingVertical: 16,
    shadowColor: c.accent,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
