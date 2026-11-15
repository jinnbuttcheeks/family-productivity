import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { c, t } from '@/lib/theme';
import { Pressy } from './Pressy';

/** Cancel · Title · Action — keeps the save action reachable even when the keyboard covers the form. */
export function SheetHeader({ title, action, onAction, disabled, busy }: { title: string; action: string; onAction: () => void; disabled?: boolean; busy?: boolean }) {
  const off = disabled || busy;
  return (
    <View style={[t.row, { justifyContent: 'space-between' }]}>
      <Pressy onPress={() => router.back()} accessibilityLabel="Cancel" hitSlop={12}>
        <Text style={{ color: c.accent, fontSize: 17 }}>Cancel</Text>
      </Pressy>
      <Text style={[t.body, { fontWeight: '700' }]}>{title}</Text>
      <Pressy onPress={onAction} disabled={off} accessibilityLabel={action} accessibilityState={{ disabled: off, busy }} hitSlop={12} style={{ minWidth: 52, alignItems: 'flex-end' }}>
        {busy ? <ActivityIndicator color={c.accent} /> : <Text style={{ color: c.accent, fontSize: 17, fontWeight: '700', opacity: off ? 0.35 : 1 }}>{action}</Text>}
      </Pressy>
    </View>
  );
}
