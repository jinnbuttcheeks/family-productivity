import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Pressy } from '@/components/Pressy';
import { signOut, useFamily } from '@/lib/family';
import { supabase } from '@/lib/supabase';
import { c, emojis, memberColors, t } from '@/lib/theme';

export default function Onboarding() {
  const { me, reload } = useFamily();
  const [name, setName] = useState(me?.name ?? '');
  const [emoji, setEmoji] = useState(me?.emoji ?? emojis[0]);
  const [color, setColor] = useState(me?.color ?? memberColors[0]);
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);

  async function go() {
    if (!me) return;
    setBusy(true);
    const p = await supabase.from('profiles').update({ name: name.trim(), emoji, color }).eq('id', me.id);
    const r = p.error
      ? p
      : mode === 'create'
        ? await supabase.rpc('create_family', { p_name: value.trim() })
        : await supabase.rpc('join_family', { p_code: value.trim() });
    setBusy(false);
    if (r.error) return Alert.alert('Hmm', r.error.message);
    await reload();
  }

  return (
    <SafeAreaView style={t.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={t.pad} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', gap: 12, marginVertical: 12 }}>
            <Avatar emoji={emoji} color={color} size={96} />
            <Text style={t.h1}>{name.trim() || 'Hello!'}</Text>
          </View>

          <Text style={t.label}>Your name</Text>
          <TextInput style={t.input} value={name} onChangeText={setName} placeholder="e.g. Sam" placeholderTextColor={c.sub} maxLength={40} />

          <Text style={t.label}>Pick your buddy</Text>
          <View style={s.grid}>
            {emojis.map((e) => (
              <Pressy key={e} onPress={() => setEmoji(e)} accessibilityLabel={e} accessibilityState={{ selected: e === emoji }} style={[s.cell, e === emoji && { borderColor: color }]}>
                <Text style={{ fontSize: 28 }}>{e}</Text>
              </Pressy>
            ))}
          </View>

          <Text style={t.label}>Your colour</Text>
          <View style={[t.row, { gap: 14 }]}>
            {memberColors.map((col) => (
              <Pressy key={col} onPress={() => setColor(col)} accessibilityLabel={`Colour ${col}`} accessibilityState={{ selected: col === color }} style={[s.swatch, { backgroundColor: col }, col === color && s.swatchOn]} />
            ))}
          </View>

          <View style={s.seg}>
            {(['create', 'join'] as const).map((m) => (
              <Pressy key={m} onPress={() => { setMode(m); setValue(''); }} accessibilityState={{ selected: mode === m }} style={[s.segItem, mode === m && s.segOn]}>
                <Text style={[t.body, { fontWeight: '700', color: mode === m ? c.ink : c.sub }]}>{m === 'create' ? 'Start a family' : 'Join with code'}</Text>
              </Pressy>
            ))}
          </View>
          <TextInput
            style={t.input}
            value={value}
            onChangeText={setValue}
            placeholder={mode === 'create' ? 'Family name, e.g. The Parkers' : 'Invite code, e.g. 7F3A9C21'}
            placeholderTextColor={c.sub}
            autoCapitalize={mode === 'join' ? 'characters' : 'words'}
            maxLength={mode === 'join' ? 8 : 60}
          />
          <Button title={mode === 'create' ? 'Create family' : 'Join family'} onPress={go} busy={busy} disabled={!name.trim() || !value.trim()} />
          <Button kind="ghost" title="Sign out" onPress={signOut} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 54, height: 54, borderRadius: 16, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  swatch: { width: 40, height: 40, borderRadius: 20 },
  swatchOn: { borderWidth: 4, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  seg: { flexDirection: 'row', backgroundColor: c.line, borderRadius: 14, padding: 4, marginTop: 10 },
  segItem: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  segOn: { backgroundColor: c.card },
});
