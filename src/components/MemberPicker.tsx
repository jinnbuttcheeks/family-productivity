import { ScrollView, StyleSheet, Text } from 'react-native';
import type { Profile } from '@/lib/supabase';
import { c } from '@/lib/theme';
import { Avatar } from './Avatar';
import { Pressy } from './Pressy';

/** Horizontal avatar chips. `selected` holds member ids. */
export function MemberPicker({
  members,
  selected,
  onToggle,
  meId,
}: {
  members: Profile[];
  selected: string[];
  onToggle: (id: string) => void;
  meId?: string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
      {members.map((m) => {
        const on = selected.includes(m.id);
        return (
          <Pressy
            key={m.id}
            onPress={() => onToggle(m.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={m.name}
            style={[s.chip, on && { borderColor: m.color, backgroundColor: m.color + '1A' }]}>
            <Avatar emoji={m.emoji} color={m.color} size={44} />
            <Text style={[s.name, on && { color: c.ink }]} numberOfLines={1}>
              {m.id === meId ? 'Me' : m.name}
            </Text>
          </Pressy>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  chip: { alignItems: 'center', gap: 6, padding: 10, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', minWidth: 76 },
  name: { fontSize: 13, fontWeight: '600', color: c.sub, maxWidth: 70 },
});
