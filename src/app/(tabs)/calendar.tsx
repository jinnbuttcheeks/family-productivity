import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { Pressy } from '@/components/Pressy';
import { ymd } from '@/lib/days';
import { useMember } from '@/lib/family';
import { supabase, type CalEvent } from '@/lib/supabase';
import { c, t } from '@/lib/theme';
import { useLive } from '@/lib/useLive';

export default function CalendarTab() {
  const member = useMember();
  const [day, setDay] = useState(ymd(new Date()));
  const events = useLive(
    'events',
    // shortcut: loads last 3 months + all future; page by visible month if a family ever has thousands of events.
    () =>
      supabase
        .from('events')
        .select('*')
        .gte('date', ymd(new Date(Date.now() - 90 * 864e5)))
        .order('date')
        .order('time', { nullsFirst: true })
        .returns<CalEvent[]>(),
    ['events'],
  );

  const marked = useMemo(() => {
    const m: Record<string, { dots: { key: string; color: string }[]; selected?: boolean; selectedColor?: string }> = {};
    for (const e of events.data ?? []) {
      const dots = (m[e.date] ??= { dots: [] }).dots;
      for (const id of e.member_ids.length ? e.member_ids : [e.created_by]) {
        if (dots.length < 4 && !dots.some((d) => d.key === id)) dots.push({ key: id, color: member(id).color });
      }
    }
    m[day] = { ...(m[day] ?? { dots: [] }), selected: true, selectedColor: c.accent };
    return m;
  }, [events.data, day, member]);

  const todays = (events.data ?? []).filter((e) => e.date === day);
  const pretty = new Date(day + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const remove = (e: CalEvent) =>
    Alert.alert('Delete event?', e.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('events').delete().eq('id', e.id);
          if (error) Alert.alert('Hmm', error.message);
        },
      },
    ]);

  return (
    <SafeAreaView edges={['top']} style={t.screen}>
      <ScrollView contentContainerStyle={t.pad}>
        <Text style={t.h1}>Calendar</Text>
        <View style={[t.card, { padding: 8 }]}>
          <Calendar
            current={day}
            onDayPress={(d) => setDay(d.dateString)}
            markingType="multi-dot"
            markedDates={marked}
            firstDay={1}
            enableSwipeMonths
            theme={{
              calendarBackground: c.card,
              todayTextColor: c.accent,
              arrowColor: c.accent,
              dayTextColor: c.ink,
              textDisabledColor: '#C9C3BA',
              monthTextColor: c.ink,
              textMonthFontWeight: '800',
              textDayFontWeight: '600',
              textDayHeaderFontWeight: '700',
              textSectionTitleColor: c.sub,
            }}
          />
        </View>

        <Text style={t.h2}>{pretty}</Text>
        {events.error && <Text style={[t.sub, { color: c.accent }]}>Couldn’t load events: {events.error}</Text>}
        {todays.length === 0 && <Text style={t.sub}>Nothing planned.</Text>}
        {todays.map((e) => (
          <Animated.View key={e.id} entering={FadeIn} layout={LinearTransition.springify().dampingRatio(1)}>
            <Pressy onLongPress={() => remove(e)} accessibilityHint="Long press to delete" style={[t.card, t.row]}>
              <Text style={s.time}>{e.time ? e.time.slice(0, 5) : 'All day'}</Text>
              <Text style={[t.body, { flex: 1, fontWeight: '600' }]}>{e.title}</Text>
              <View style={[t.row, { gap: -8 }]}>
                {e.member_ids.slice(0, 4).map((id) => {
                  const p = member(id);
                  return <Avatar key={id} emoji={p.emoji} color={p.color} size={30} />;
                })}
              </View>
            </Pressy>
          </Animated.View>
        ))}
      </ScrollView>

      <Pressy onPress={() => router.push({ pathname: '/new-event', params: { date: day } })} accessibilityLabel="Add event" style={s.fab}>
        <Text style={s.fabText}>＋ Event</Text>
      </Pressy>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  time: { width: 62, fontSize: 15, fontWeight: '700', color: c.accent, fontVariant: ['tabular-nums'] },
  fab: { position: 'absolute', right: 20, bottom: 24, backgroundColor: c.accent, borderRadius: 28, paddingHorizontal: 22, paddingVertical: 16, elevation: 6, shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  fabText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
