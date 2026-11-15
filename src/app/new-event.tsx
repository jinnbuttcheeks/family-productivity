import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { MemberPicker } from '@/components/MemberPicker';
import { Pressy } from '@/components/Pressy';
import { SheetHeader } from '@/components/SheetHeader';
import { TimeField } from '@/components/TimeField';
import { weekOf, ymd, type Repeat } from '@/lib/days';
import { useFamily } from '@/lib/family';
import { supabase } from '@/lib/supabase';
import { c, t } from '@/lib/theme';

const hm = (h: number, m = 0) => `${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

export default function NewEvent() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : ymd(new Date());
  const start = new Date(date + 'T12:00');
  const weekday = start.toLocaleDateString(undefined, { weekday: 'long' });
  const pretty = start.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const { me, members } = useFamily();
  const [title, setTitle] = useState('');
  const [allDay, setAllDay] = useState(true);
  const nextHour = Math.min(new Date().getHours() + 1, 22);
  const [from, setFrom] = useState(hm(nextHour));
  const [to, setTo] = useState(hm(nextHour + 1));
  // 'week' = pick days of this week (e.g. work shifts); saved as one plain event per day.
  const [repeat, setRepeat] = useState<Repeat | 'week'>('none');
  const [days, setDays] = useState<string[]>([date]);
  const [ends, setEnds] = useState<0 | 1 | 3 | 12>(0); // months; 0 = never
  const [who, setWho] = useState<string[]>(me ? [me.id] : []);
  const [busy, setBusy] = useState(false);

  const rangeOk = allDay || to > from; // "HH:MM" strings compare correctly
  const canSave = !!title.trim() && rangeOk && (repeat !== 'week' || days.length > 0);

  const setStart = (v: string) => {
    // Keep the event's length when the start moves, like Apple/Google Calendar.
    const len = toMin(to) - toMin(from);
    setFrom(v);
    const end = toMin(v) + Math.max(len, 15);
    if (end < 24 * 60) setTo(hm(Math.floor(end / 60), end % 60));
  };

  const repeats: { v: Repeat | 'week'; label: string }[] = [
    { v: 'none', label: 'Never' },
    { v: 'week', label: 'This week' },
    { v: 'daily', label: 'Every day' },
    { v: 'weekly', label: `Every ${weekday}` },
    { v: 'monthly', label: `Monthly on the ${ordinal(start.getDate())}` },
    { v: 'yearly', label: 'Every year' },
  ];

  async function save() {
    let until: string | null = null;
    if (repeat !== 'none' && repeat !== 'week' && ends) {
      const u = new Date(start);
      u.setMonth(u.getMonth() + ends);
      until = ymd(u);
    }
    setBusy(true);
    const row = {
      family_id: me!.family_id,
      title: title.trim(),
      time: allDay ? null : from,
      end_time: allDay ? null : to,
      member_ids: who,
    };
    const { error } = await supabase
      .from('events')
      .insert(
        repeat === 'week'
          ? days.map((d) => ({ ...row, date: d, repeat: 'none' as Repeat, repeat_until: null }))
          : [{ ...row, date, repeat, repeat_until: until }],
      );
    setBusy(false);
    if (error) return Alert.alert('Not saved', error.message);
    router.back();
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={t.screen}>
      <ScrollView contentContainerStyle={[t.pad, { paddingTop: 20 }]} keyboardShouldPersistTaps="handled">
        <SheetHeader title="New event" action="Add" onAction={save} busy={busy} disabled={!canSave} />
        <Text style={[t.h1, { marginTop: 8 }]}>{pretty}</Text>

        <TextInput style={[t.input, { fontSize: 20, fontWeight: '700' }]} placeholder="What's happening?" placeholderTextColor={c.sub} value={title} onChangeText={setTitle} maxLength={80} autoFocus />

        <View style={[t.card, { gap: 14 }]}>
          <View style={[t.row, { justifyContent: 'space-between' }]}>
            <Text style={[t.body, { fontWeight: '600' }]}>All day</Text>
            <Switch value={allDay} onValueChange={setAllDay} trackColor={{ true: c.accent, false: c.line }} accessibilityLabel="All day" />
          </View>
          {!allDay && (
            <Animated.View entering={FadeIn} exiting={FadeOut} style={{ gap: 10 }}>
              <View style={[t.row, { justifyContent: 'space-between' }]}>
                <Text style={t.body}>Starts</Text>
                <TimeField label="Start time" value={from} onChange={setStart} />
              </View>
              <View style={[t.row, { justifyContent: 'space-between' }]}>
                <Text style={t.body}>Ends</Text>
                <TimeField label="End time" value={to} onChange={setTo} />
              </View>
              {!rangeOk && <Text style={[t.sub, { color: c.accent }]}>End time must be after the start.</Text>}
            </Animated.View>
          )}
        </View>

        <Text style={t.label}>Repeat</Text>
        <Animated.View layout={LinearTransition.springify().dampingRatio(1)} style={s.wrap}>
          {repeats.map((r) => (
            <Chip key={r.v} on={repeat === r.v} label={r.label} onPress={() => setRepeat(r.v)} />
          ))}
        </Animated.View>
        {repeat === 'week' && (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={{ gap: 10 }}>
            <Text style={t.label}>Which days</Text>
            <View style={s.wrap}>
              {weekOf(date).map((d) => {
                const dt = new Date(d + 'T12:00');
                return (
                  <Chip
                    key={d}
                    on={days.includes(d)}
                    label={`${dt.toLocaleDateString(undefined, { weekday: 'short' })} ${dt.getDate()}`}
                    onPress={() => setDays((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]))}
                  />
                );
              })}
            </View>
          </Animated.View>
        )}
        {repeat !== 'none' && repeat !== 'week' && (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={{ gap: 10 }}>
            <Text style={t.label}>Until</Text>
            <View style={s.wrap}>
              {([0, 1, 3, 12] as const).map((m) => (
                <Chip key={m} on={ends === m} label={m === 0 ? 'Forever' : m === 12 ? '1 year' : `${m} month${m > 1 ? 's' : ''}`} onPress={() => setEnds(m)} />
              ))}
            </View>
          </Animated.View>
        )}

        <Text style={t.label}>Who’s going</Text>
        <MemberPicker members={members} selected={who} meId={me?.id} onToggle={(id) => setWho((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]))} />

        <Button
          title={repeat === 'week' && days.length > 1 ? `Add to ${days.length} days` : 'Add to calendar'}
          onPress={save}
          busy={busy}
          disabled={!canSave}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressy onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressy>
  );
}

const toMin = (v: string) => {
  const [h, m] = v.split(':').map(Number);
  return h * 60 + m;
};
const ordinal = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  chipOn: { backgroundColor: c.accent, borderColor: c.accent },
  chipText: { fontSize: 15, fontWeight: '600', color: c.ink },
});
