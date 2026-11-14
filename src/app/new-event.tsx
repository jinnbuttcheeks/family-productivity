import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { MemberPicker } from '@/components/MemberPicker';
import { Pressy } from '@/components/Pressy';
import { ymd } from '@/lib/days';
import { useFamily } from '@/lib/family';
import { supabase } from '@/lib/supabase';
import { c, t } from '@/lib/theme';

const TIME = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/;

export default function NewEvent() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : ymd(new Date());
  const { me, members } = useFamily();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [who, setWho] = useState<string[]>(me ? [me.id] : []);
  const [busy, setBusy] = useState(false);

  const timeOk = time.trim() === '' || TIME.test(time.trim());
  const pretty = new Date(date + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  async function save() {
    const m = time.trim().match(TIME);
    setBusy(true);
    const { error } = await supabase.from('events').insert({
      family_id: me!.family_id,
      title: title.trim(),
      date,
      time: m ? `${m[1].padStart(2, '0')}:${m[2]}` : null,
      member_ids: who,
    });
    setBusy(false);
    if (error) return Alert.alert('Not saved', error.message);
    router.back();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={t.screen}>
      <ScrollView contentContainerStyle={[t.pad, { paddingTop: 28 }]} keyboardShouldPersistTaps="handled">
        <View style={[t.row, { justifyContent: 'space-between' }]}>
          <Text style={t.h1}>New event</Text>
          <Pressy onPress={() => router.back()} accessibilityLabel="Cancel" hitSlop={12}>
            <Text style={{ color: c.accent, fontSize: 17, fontWeight: '600' }}>Cancel</Text>
          </Pressy>
        </View>
        <Text style={t.sub}>{pretty}</Text>

        <TextInput style={[t.input, { fontSize: 20, fontWeight: '700' }]} placeholder="What's happening?" placeholderTextColor={c.sub} value={title} onChangeText={setTitle} maxLength={80} autoFocus />

        <Text style={t.label}>Time (optional)</Text>
        <TextInput
          style={[t.input, !timeOk && { borderColor: c.accent }]}
          placeholder="18:30 — leave empty for all day"
          placeholderTextColor={c.sub}
          value={time}
          onChangeText={setTime}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
        />
        {!timeOk && <Text style={[t.sub, { color: c.accent }]}>Use 24-hour time, like 07:45 or 18:30.</Text>}

        <Text style={t.label}>Who’s going</Text>
        <MemberPicker members={members} selected={who} meId={me?.id} onToggle={(id) => setWho((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]))} />

        <Button title="Add to calendar" onPress={save} busy={busy} disabled={!title.trim() || !timeOk} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
