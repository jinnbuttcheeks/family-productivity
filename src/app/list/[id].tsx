import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { Confetti } from '@/components/Confetti';
import { Pressy } from '@/components/Pressy';
import { Progress } from '@/components/Progress';
import { canEdit } from '@/lib/editList';
import { useFamily, useMember } from '@/lib/family';
import { supabase, type Item, type List } from '@/lib/supabase';
import { bouncy, c, spring, t } from '@/lib/theme';
import { useLive } from '@/lib/useLive';

export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useFamily();
  const member = useMember();
  const [shot, setShot] = useState(0);
  const [draft, setDraft] = useState('');
  const list = useLive(
    id,
    () => supabase.from('lists').select('*, items(*)').eq('id', id).order('position', { referencedTable: 'items' }).maybeSingle<List>(),
    ['items', 'lists'],
  );

  const l = list.data;
  const items = l?.items ?? [];
  const done = items.filter((i) => i.done).length;
  const complete = items.length > 0 && done === items.length;

  // Celebrate only the transition to complete, not opening an already-finished list.
  const wasComplete = useRef<boolean | null>(null);
  useEffect(() => {
    if (!l) return;
    if (wasComplete.current === false && complete) {
      setShot((n) => n + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    wasComplete.current = complete;
  }, [complete, l]);

  async function toggle(item: Item) {
    if (!l || !me) return;
    const next = !item.done;
    const patch = { done: next, done_by: next ? me.id : null, done_at: next ? new Date().toISOString() : null };
    if (next) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    list.setData({ ...l, items: l.items.map((i) => (i.id === item.id ? { ...i, ...patch } : i)) }); // optimistic
    const { error } = await supabase.from('items').update(patch).eq('id', item.id);
    if (error) {
      Alert.alert('Not saved', error.message);
      list.reload();
    }
  }

  async function add() {
    const text = draft.trim();
    if (!text || !l) return;
    setDraft('');
    const { error } = await supabase.from('items').insert({ list_id: l.id, text, position: items.length + 1 });
    if (error) {
      Alert.alert('Not saved', error.message);
      setDraft(text);
    }
  }

  const remove = () =>
    Alert.alert('Delete this list?', 'This removes it for everyone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('lists').delete().eq('id', id);
          if (error) Alert.alert('Hmm', error.message);
          else router.back();
        },
      },
    ]);

  if (list.data === null && !list.error)
    return <View style={t.screen}>{/* loading: keep it calm, the fetch is ~100ms */}</View>;
  if (!l)
    return (
      <View style={[t.screen, t.pad]}>
        <Text style={t.h1}>List not found</Text>
        <Text style={t.sub}>{list.error ?? 'It may have been deleted.'}</Text>
      </View>
    );

  const from = member(l.created_by);
  const to = member(l.assigned_to);
  const canDelete = me && (me.id === l.created_by || me.id === l.assigned_to);
  const editable = canEdit(me?.id, l);

  return (
    <SafeAreaView edges={['bottom']} style={t.screen}>
      <Stack.Screen
        options={{
          headerRight:
            canDelete || editable
              ? () => (
                  <View style={[t.row, { gap: 20 }]}>
                    {editable && (
                      <Pressy onPress={() => router.push(`/edit-list/${l.id}`)} accessibilityLabel="Edit list" hitSlop={12}>
                        <Text style={{ color: c.accent, fontSize: 17, fontWeight: '600' }}>Edit</Text>
                      </Pressy>
                    )}
                    {canDelete && (
                      <Pressy onPress={remove} accessibilityLabel="Delete list" hitSlop={12}>
                        <Text style={{ color: c.accent, fontSize: 17, fontWeight: '600' }}>Delete</Text>
                      </Pressy>
                    )}
                  </View>
                )
              : undefined,
        }}
      />
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={100} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[t.pad, { paddingBottom: 24 }]} keyboardShouldPersistTaps="handled">
          <Text style={t.h1}>{l.title}</Text>
          <View style={t.row}>
            <Avatar emoji={from.emoji} color={from.color} size={28} />
            <Text style={t.sub}>
              {from.name} → {to.id === me?.id ? 'you' : to.name}
            </Text>
          </View>
          <View style={{ gap: 6, marginVertical: 6 }}>
            <Progress value={items.length ? done / items.length : 0} color={complete ? c.done : to.color} height={10} />
            <Text style={t.sub}>{complete ? 'All done! 🎉' : `${done} of ${items.length} done`}</Text>
          </View>

          {items.map((item, i) => (
            <Animated.View key={item.id} entering={FadeInDown.delay(i * 30).springify().dampingRatio(1)} layout={LinearTransition.springify().dampingRatio(1)}>
              <Row item={item} onToggle={() => toggle(item)} doer={item.done_by ? member(item.done_by) : null} />
            </Animated.View>
          ))}
        </ScrollView>

        <View style={s.addBar}>
          <TextInput
            style={[t.input, { flex: 1 }]}
            placeholder="Add an item"
            placeholderTextColor={c.sub}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={add}
            submitBehavior="submit"
            returnKeyType="done"
            maxLength={200}
          />
        </View>
      </KeyboardAvoidingView>
      <Confetti shot={shot} />
    </SafeAreaView>
  );
}

function Row({ item, onToggle, doer }: { item: Item; onToggle: () => void; doer: { emoji: string; color: string } | null }) {
  const pop = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    if (item.done) pop.value = withSequence(withSpring(1.3, bouncy), withSpring(1, spring));
  }, [item.done, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Pressy
      onPress={onToggle}
      haptic={false}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: item.done }}
      accessibilityLabel={item.text}
      style={[t.card, t.row, { paddingVertical: 14 }]}>
      <Animated.View style={[s.check, item.done && { backgroundColor: c.done, borderColor: c.done }, popStyle]}>
        {item.done && <Text style={s.tick}>✓</Text>}
      </Animated.View>
      <Text style={[t.body, { flex: 1 }, item.done && { color: c.sub, textDecorationLine: 'line-through' }]}>{item.text}</Text>
      {doer && <Avatar emoji={doer.emoji} color={doer.color} size={26} />}
    </Pressy>
  );
}

const s = StyleSheet.create({
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2.5, borderColor: '#CFC8BE', alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#fff', fontSize: 16, fontWeight: '900', marginTop: -1 },
  addBar: { paddingHorizontal: 20, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line, backgroundColor: c.bg },
});
