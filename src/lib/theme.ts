import { StyleSheet } from 'react-native';

export const c = {
  bg: '#FBF7F2',
  card: '#FFFFFF',
  ink: '#1C1A27',
  sub: '#6E6A7C',
  line: '#ECE6DD',
  accent: '#E5461E',
  accentSoft: '#FFE7DF',
  done: '#1F9D6B',
};

export const memberColors = ['#E5461E', '#2F6FEB', '#1F9D6B', '#9B4DEB', '#D98A00', '#D9437F'];
export const emojis = ['🦊', '🐻', '🐼', '🦁', '🐸', '🐙', '🦄', '🐝', '🐧', '🐢', '🦖', '🌻'];

/** Apple-style critically damped spring (response ≈ 0.35s, no overshoot). */
export const spring = { dampingRatio: 1, duration: 350 } as const;
/** A little bounce, reserved for "you did it" moments. */
export const bouncy = { dampingRatio: 0.55, duration: 450 } as const;

export const t = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  pad: { padding: 20, paddingBottom: 120, gap: 14 },
  h1: { fontSize: 34, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8, color: c.ink },
  h2: { fontSize: 20, lineHeight: 24, fontWeight: '700', letterSpacing: -0.3, color: c.ink, marginTop: 10 },
  body: { fontSize: 17, lineHeight: 22, color: c.ink },
  sub: { fontSize: 15, lineHeight: 20, color: c.sub },
  card: {
    backgroundColor: c.card,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#3A2A1A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  input: {
    backgroundColor: c.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    color: c.ink,
    borderWidth: 1,
    borderColor: c.line,
  },
  label: { fontSize: 13, fontWeight: '700', color: c.sub, letterSpacing: 0.4, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
