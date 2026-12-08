import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { Pressy } from '@/components/Pressy';
import { SheetHeader } from '@/components/SheetHeader';
import {
  addRow,
  canEdit,
  canSave,
  hasChanges,
  ITEM_MAX,
  moveRow,
  removeRow,
  renameRow,
  rowsFromItems,
  TITLE_MAX,
  toPayload,
  type DraftRow,
} from '@/lib/editList';
import { useFamily } from '@/lib/family';
import { supabase, type List } from '@/lib/supabase';
import { c, t } from '@/lib/theme';

/** The database function edit_list comes from supabase/migrations/004_edit_list.sql. */
const notInstalled = (message: string) => /edit_list/.test(message) && /(could not find|does not exist|schema cache)/i.test(message);

export default function EditList() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useFamily();
  const [original, setOriginal] = useState<List | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  // Load once: the editor works on a snapshot, so live changes from others don't move rows under your thumb.
  useEffect(() => {
    let live = true;
    supabase
      .from('lists')
      .select('*, items(*)')
      .eq('id', id)
      .maybeSingle<List>()
      .then(({ data, error }) => {
        if (!live) return;
        if (error || !data) return setFailed(error?.message ?? 'It may have been deleted.');
        setOriginal(data);
        setTitle(data.title);
        setRows(rowsFromItems(data.items ?? []));
      });
    return () => {
      live = false;
    };
  }, [id]);

  async function save() {
    if (!original) return;
    setBusy(true);
    const { error } = await supabase.rpc('edit_list', { p_list: original.id, p_title: title.trim(), p_items: toPayload(rows, draft) });
    setBusy(false);
    if (error)
      return Alert.alert(
        'Not saved',
        notInstalled(error.message)
          ? 'Editing lists needs a one-time database update. Run supabase/migrations/004_edit_list.sql in Supabase → SQL Editor.'
          : error.message,
      );
    router.back();
  }

  if (failed)
    return (
      <View style={[t.screen, t.pad, { paddingTop: 20 }]}>
        <SheetHeader title="Edit list" action="Save" onAction={() => undefined} disabled />
        <Text style={t.h2}>List not found</Text>
        <Text style={t.sub}>{failed}</Text>
      </View>
    );
  if (!original)
    return (
      <View style={[t.screen, { justifyContent: 'center' }]}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  if (!canEdit(me?.id, original))
    return (
      <View style={[t.screen, t.pad, { paddingTop: 20 }]}>
        <SheetHeader title="Edit list" action="Save" onAction={() => undefined} disabled />
        <Text style={t.sub}>Only the person who made this list can edit it.</Text>
      </View>
    );

  const ready = canSave(title, rows, draft) && hasChanges(original, title, rows, draft);
  const add = () => {
    setRows((rs) => addRow(rs, draft));
    setDraft('');
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={t.screen}>
      <ScrollView contentContainerStyle={[t.pad, { paddingTop: 20 }]} keyboardShouldPersistTaps="handled">
        <SheetHeader title="Edit list" action="Save" onAction={save} busy={busy} disabled={!ready} />

        <TextInput
          style={[t.input, { fontSize: 20, fontWeight: '700' }]}
          placeholder="Title"
          placeholderTextColor={c.sub}
          value={title}
          onChangeText={setTitle}
          maxLength={TITLE_MAX}
          accessibilityLabel="List title"
        />

        <Text style={t.label}>Items</Text>
        {rows.map((row, i) => (
          <Animated.View
            key={row.key}
            entering={FadeInDown.springify().dampingRatio(1)}
            exiting={FadeOut}
            layout={LinearTransition.springify().dampingRatio(1)}
            style={[t.card, t.row, { paddingVertical: 6, gap: 8 }]}>
            <TextInput
              style={[t.body, s.itemInput]}
              value={row.text}
              onChangeText={(v) => setRows((rs) => renameRow(rs, row.key, v))}
              maxLength={ITEM_MAX}
              placeholder="Empty items are removed"
              placeholderTextColor={c.sub}
              accessibilityLabel={`Item ${i + 1}`}
            />
            <Arrow label="↑" a11y={`Move ${row.text} up`} disabled={i === 0} onPress={() => setRows((rs) => moveRow(rs, row.key, -1))} />
            <Arrow label="↓" a11y={`Move ${row.text} down`} disabled={i === rows.length - 1} onPress={() => setRows((rs) => moveRow(rs, row.key, 1))} />
            <Pressy onPress={() => setRows((rs) => removeRow(rs, row.key))} accessibilityLabel={`Remove ${row.text}`} hitSlop={8} style={s.icon}>
              <Text style={{ color: c.sub, fontSize: 20 }}>✕</Text>
            </Pressy>
          </Animated.View>
        ))}
        <TextInput
          style={t.input}
          placeholder="Add an item, then press return"
          placeholderTextColor={c.sub}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={add}
          submitBehavior="submit"
          returnKeyType="next"
          maxLength={ITEM_MAX}
        />
        <Text style={t.sub}>Ticked items stay ticked. Removing an item removes it for everyone.</Text>

        <Button title="Save changes" onPress={save} busy={busy} disabled={!ready} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Arrow({ label, a11y, disabled, onPress }: { label: string; a11y: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressy onPress={onPress} disabled={disabled} accessibilityLabel={a11y} accessibilityState={{ disabled }} hitSlop={6} style={s.icon}>
      <Text style={{ color: c.accent, fontSize: 20, fontWeight: '700', opacity: disabled ? 0.25 : 1 }}>{label}</Text>
    </Pressy>
  );
}

const s = StyleSheet.create({
  itemInput: { flex: 1, paddingVertical: 8 },
  icon: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
});
