import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Share, Switch, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { NTFY_ON } from '@/lib/background';
import { supabase } from '@/lib/supabase';
import { c, t } from '@/lib/theme';

const STORE =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/us/app/ntfy/id1625396347'
    : 'https://play.google.com/store/apps/details?id=io.heckel.ntfy';

/** Instant alerts through the free ntfy app: get the app, subscribe to my private topic, test it. */
export function AlertsCard({ topic }: { topic: string }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(NTFY_ON).then((v) => setOn(v === '1'), () => {});
  }, []);

  const setUsing = (v: boolean) => {
    setOn(v);
    AsyncStorage.setItem(NTFY_ON, v ? '1' : '0').catch(() => {});
  };

  const subscribe = () => {
    setUsing(true);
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
      <View style={t.row}>
        <Text style={[t.sub, { flex: 1 }]}>I get alerts in ntfy (turns off Huddle’s slower backup alerts so you don’t get each one twice)</Text>
        <Switch value={on} onValueChange={setUsing} trackColor={{ true: c.accent }} />
      </View>
    </View>
  );
}
