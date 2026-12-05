import { useState } from 'react';
import { Alert, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertsCard } from '@/components/AlertsCard';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Pressy } from '@/components/Pressy';
import { Progress } from '@/components/Progress';
import { UpdateCard } from '@/components/UpdateBanner';
import { signOut, useFamily } from '@/lib/family';
import { supabase } from '@/lib/supabase';
import { c, t } from '@/lib/theme';
import { useLive } from '@/lib/useLive';

export default function FamilyTab() {
  const { me, members } = useFamily();
  const [weekAgo] = useState(() => new Date(Date.now() - 7 * 864e5).toISOString());
  const fam = useLive('family', () => supabase.from('families').select('name, code').single<{ name: string; code: string }>(), []);
  const done = useLive(weekAgo, () => supabase.from('items').select('done_by').gte('done_at', weekAgo), ['items']);

  const score = (id: string) => (done.data ?? []).filter((r) => r.done_by === id).length;
  const board = [...members].sort((a, b) => score(b.id) - score(a.id));
  const top = Math.max(1, ...board.map((m) => score(m.id)));

  const invite = () =>
    fam.data && Share.share({ message: `Join our family on Huddle! Code: ${fam.data.code}` });

  return (
    <SafeAreaView edges={['top']} style={t.screen}>
      <ScrollView contentContainerStyle={t.pad}>
        <Text style={t.h1}>{fam.data?.name ?? 'Family'}</Text>

        <Pressy onPress={invite} accessibilityLabel="Share invite code" style={[t.card, t.row, { backgroundColor: c.accentSoft }]}>
          <View style={{ flex: 1 }}>
            <Text style={t.label}>Invite code</Text>
            <Text style={{ fontSize: 28, fontWeight: '800', letterSpacing: 3, color: c.ink }} selectable>
              {fam.data?.code ?? '········'}
            </Text>
          </View>
          <Text style={[t.body, { color: c.accent, fontWeight: '700' }]}>Share</Text>
        </Pressy>

        {me?.ntfy_topic && <AlertsCard topic={me.ntfy_topic} />}

        <Text style={t.h2}>This week’s champions</Text>
        {board.map((m, i) => (
          <View key={m.id} style={[t.card, { gap: 10 }]}>
            <View style={t.row}>
              <Avatar emoji={m.emoji} color={m.color} />
              <Text style={[t.body, { flex: 1, fontWeight: '700' }]}>
                {m.name}
                {m.id === me?.id ? ' (you)' : ''}
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: c.ink, fontVariant: ['tabular-nums'] }}>
                {i === 0 && score(m.id) > 0 ? '👑 ' : ''}
                {score(m.id)}
              </Text>
            </View>
            <Progress value={score(m.id) / top} color={m.color} />
          </View>
        ))}

        <UpdateCard />

        <View style={{ marginTop: 20 }}>
          <Button
            kind="ghost"
            title="Sign out"
            onPress={() =>
              Alert.alert('Sign out?', undefined, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: signOut },
              ])
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
