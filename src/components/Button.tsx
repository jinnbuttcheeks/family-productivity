import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { c } from '@/lib/theme';
import { Pressy } from './Pressy';

export function Button({
  title,
  onPress,
  busy,
  disabled,
  kind = 'primary',
}: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  kind?: 'primary' | 'ghost';
}) {
  const ghost = kind === 'ghost';
  return (
    <Pressy
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityState={{ disabled: disabled || busy, busy }}
      style={[s.btn, ghost ? s.ghost : s.primary, (disabled || busy) && { opacity: 0.5 }]}>
      {busy ? (
        <ActivityIndicator color={ghost ? c.accent : '#fff'} />
      ) : (
        <Text style={[s.text, { color: ghost ? c.accent : '#fff' }]}>{title}</Text>
      )}
    </Pressy>
  );
}

const s = StyleSheet.create({
  btn: { borderRadius: 16, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', minHeight: 54 },
  primary: { backgroundColor: c.accent },
  ghost: { backgroundColor: c.accentSoft },
  text: { fontSize: 17, fontWeight: '700' },
});
