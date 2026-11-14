import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Text } from 'react-native';
import { fmtTime } from '@/lib/days';
import { c, t } from '@/lib/theme';
import { Pressy } from './Pressy';

const toDate = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m);
};
const toHm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Native time picker: compact wheel on iOS, system clock dialog on Android. Value is "HH:MM". */
export function TimeField({ value, onChange, label }: { value: string; onChange: (hm: string) => void; label: string }) {
  if (Platform.OS === 'ios')
    return (
      <DateTimePicker
        accessibilityLabel={label}
        value={toDate(value)}
        mode="time"
        display="compact"
        minuteInterval={5}
        accentColor={c.accent}
        onChange={(_, d) => d && onChange(toHm(d))}
      />
    );
  return (
    <Pressy
      accessibilityLabel={`${label}, ${fmtTime(value)}`}
      onPress={() =>
        DateTimePickerAndroid.open({
          value: toDate(value),
          mode: 'time',
          onChange: (e, d) => e.type === 'set' && d && onChange(toHm(d)),
        })
      }
      style={[t.input, { paddingVertical: 10, minWidth: 96, alignItems: 'center' }]}>
      <Text style={[t.body, { fontWeight: '700', color: c.accent, fontVariant: ['tabular-nums'] }]}>{fmtTime(value)}</Text>
    </Pressy>
  );
}
