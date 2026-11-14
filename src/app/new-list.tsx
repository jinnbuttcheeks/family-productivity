import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { MemberPicker } from '@/components/MemberPicker';
import { Pressy } from '@/components/Pressy';
import { useFamily } from '@/lib/family';
import { supabase } from '@/lib/supabase';
import { c, t } from '@/lib/theme';

export default function NewList() {
  const { me, members } = useFamily();
  const [title, setTitle] = useState('');
  const [to, setTo] = useState(members.find((m) => m.id !== me?.id)?.id ?? me?.id ?? '');
  const [items, setItems] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const add = () => {
    const v = draft.trim();
    if (v) setItems((xs) => [...xs, v]);
    setDraft('');
  };

  async function send() {
    const all = draft.trim() ? [...items, draft.trim()] : items;
    setBusy(true);
    const { error } = await supabase.rpc('send_list', { p_title: title.trim(), p_assigned_to: to, p_items: all });
    setBusy(false);
    if (error) return Alert.alert('Not sent', error.message);
    router.back();
  }

  const who = members.find((m) => m.id === to);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={t.screen}>
      <ScrollView contentContainerStyle={[t.pad, { paddingTop: 28 }]} keyboardShouldPersistTaps="handled">
        <View style={[t.row, { justifyContent: 'space-between' }]}>
          <Text style={t.h1}>New list</Text>
          <Pressy onPress={() => router.back()} accessibilityLabel="Cancel" hitSlop={12}>
            <Text style={{ color: c.accent, fontSize: 17, fontWeight: '600' }}>Cancel</Text>
          </Pressy>
        </View>

        <TextInput style={[t.input, { fontSize: 20, fontWeight: '700' }]} placeholder="Title, e.g. Saturday chores" placeholderTextColor={c.sub} value={title} onChangeText={setTitle} maxLength={80} autoFocus />

        <Text style={t.label}>For</Text>
        <MemberPicker members={members} selected={[to]} onToggle={setTo} meId={me?.id} />

        <Text style={t.label}>Items</Text>
        {items.map((it, i) => (
          <Animated.View key={`${i}-${it}`} entering={FadeInDown.springify().dampingRatio(1)} exiting={FadeOut} layout={LinearTransition.springify().dampingRatio(1)} style={[t.card, t.row, { paddingVertical: 12 }]}>
            <View style={s.dot} />
            <Text style={[t.body, { flex: 1 }]}>{it}</Text>
            <Pressy onPress={() => setItems((xs) => xs.filter((_, j) => j !== i))} accessibilityLabel={`Remove ${it}`} hitSlop={10}>
              <Text style={{ color: c.sub, fontSize: 20 }}>✕</Text>
            </Pressy>
          </Animated.View>
        ))}
        <TextInput
          style={t.input}
          placeholder={items.length ? 'Add another…' : 'First item, then press return'}
          placeholderTextColor={c.sub}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={add}
          submitBehavior="submit"
          returnKeyType="next"
          maxLength={200}
        />

        <Button
          title={who && who.id !== me?.id ? `Send to ${who.name} ${who.emoji}` : 'Save for me'}
          onPress={send}
          busy={busy}
          disabled={!title.trim() || !to || (items.length === 0 && !draft.trim())}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({ dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent } });
