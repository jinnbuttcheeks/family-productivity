import { useState } from 'react';
import { Alert, Linking, Platform, Share, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';
import { c, t } from '@/lib/theme';

const STORE =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/us/app/ntfy/id1625396347'
    : 'https://play.google.com/store/apps/details?id=io.heckel.ntfy';

/** Instant alerts through the free ntfy app: get the app, subscribe to my private topic, test it. */
export function AlertsCard({ topic }: { topic: string }) {
  const [busy, setBusy] = useState(false);

  const subscribe = () => {
    if (Platform.OS === 'android')
      Linking.openURL(`ntfy://ntfy.sh/${topic}?display=Huddle`).catch(() =>
        Alert.alert('Install ntfy first', 'Then tap Subscribe again.'),
      );
    else Share.share({ message: topic });
  };

  const test = async () => {
    setBusy(true);
    const { error } = await supabase.rpc('send_test_notification');
    setBusy(false);
    Alert.alert(error ? 'Couldn’t send' : 'Sent!', error ? error.message : 'It should arrive in a few seconds.');
  };

  return (
    <View style={[t.card, { gap: 12 }]}>
      <Text style={t.label}>Instant alerts</Text>
      <Text style={t.body}>
        Get a notification the moment someone sends you a list or finishes yours, with the free ntfy app.
      </Text>
      <Button kind="ghost" title="1. Get the ntfy app" onPress={() => Linking.openURL(STORE).catch(() => {})} />
      <Button kind="ghost" title={Platform.OS === 'ios' ? '2. Copy my topic' : '2. Subscribe in ntfy'} onPress={subscribe} />
      {Platform.OS === 'ios' && (
        <Text style={t.sub}>
          In ntfy, tap <Text style={{ fontWeight: '700' }}>+</Text> and paste your topic:{' '}
          <Text selectable style={{ fontWeight: '700', color: c.ink }}>
            {topic}
          </Text>
        </Text>
      )}
      <Button kind="ghost" title="3. Send me a test" busy={busy} onPress={test} />
    </View>
  );
}
