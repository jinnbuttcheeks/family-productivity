import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatSize } from '@/lib/release';
import { c, t } from '@/lib/theme';
import {
  allowInstalls,
  checkForUpdate,
  hideUpdatePrompt,
  installUpdate,
  openReleasePage,
  openSideStore,
  skipUpdate,
  startUpdateChecks,
  updatesSupported,
  useInstalledVersion,
  useUpdatePromptVisible,
  useUpdateState,
  type UpdateState,
} from '@/lib/updater';
import { Pressy } from './Pressy';

function describe(s: UpdateState, installed: string | null): { title: string; detail: string } {
  switch (s.kind) {
    case 'checking':
      return { title: 'Checking for updates…', detail: '' };
    case 'current':
      return { title: 'You’re up to date', detail: installed ? `Huddle ${installed} is the newest release.` : '' };
    case 'available': {
      const size = formatSize(s.update.apkSize);
      return { title: `Huddle ${s.update.version} is available`, detail: size ? `${size} download from GitHub.` : 'Download from GitHub.' };
    }
    case 'sidestore':
      return { title: `Huddle ${s.update.version} is available`, detail: 'Update it in SideStore. Your lists and calendar are kept.' };
    case 'downloading':
      return { title: `Downloading Huddle ${s.update.version}`, detail: `${s.percent}%` };
    case 'permission':
      return { title: 'Allow Huddle to install updates', detail: 'Turn on “Allow from this source”, then come back. The install carries on.' };
    case 'installing':
      return { title: `Installing Huddle ${s.update.version}`, detail: 'Finish in the Android installer.' };
    case 'error':
      return { title: 'Update didn’t finish', detail: s.message };
    default:
      return { title: installed ? `Huddle ${installed}` : 'Huddle', detail: '' };
  }
}

function Action({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressy onPress={onPress} style={[s.action, primary ? { backgroundColor: c.accent } : { backgroundColor: c.accentSoft }]}>
      <Text style={[s.actionText, { color: primary ? '#fff' : c.accent }]}>{label}</Text>
    </Pressy>
  );
}

function Actions({ state, compact }: { state: UpdateState; compact: boolean }) {
  switch (state.kind) {
    case 'available':
      return (
        <View style={t.row}>
          <Action label="Update" primary onPress={() => void installUpdate()} />
          {compact && <Action label="Later" onPress={skipUpdate} />}
        </View>
      );
    case 'sidestore':
      return (
        <View style={[t.row, { flexWrap: 'wrap' }]}>
          <Action label="Open SideStore" primary onPress={() => void openSideStore()} />
          <Action label={compact ? 'Later' : 'Release page'} onPress={compact ? skipUpdate : openReleasePage} />
        </View>
      );
    case 'permission':
      return <Action label="Allow" primary onPress={() => void allowInstalls()} />;
    case 'error':
      return (
        <View style={t.row}>
          {state.update && <Action label="Try again" primary onPress={() => void installUpdate()} />}
          {compact && <Action label="Close" onPress={hideUpdatePrompt} />}
        </View>
      );
    default:
      return compact ? null : <Action label="Check for updates" onPress={() => void checkForUpdate(false)} />;
  }
}

/** Floating card at the bottom of every screen while an update is ready or installing. On iPhone it points to SideStore. */
export function UpdateBanner() {
  const state = useUpdateState();
  const installed = useInstalledVersion();
  const visible = useUpdatePromptVisible();
  useEffect(startUpdateChecks, []);
  if (!updatesSupported || !visible) return null;
  const { title, detail } = describe(state, installed);
  return (
    <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={s.float}>
      <View style={[t.card, { gap: 10 }]} accessibilityLiveRegion="polite">
        <Text style={[t.body, { fontWeight: '700' }]}>{title}</Text>
        {!!detail && <Text style={t.sub}>{detail}</Text>}
        {state.kind === 'downloading' && (
          <View style={s.track}>
            <View style={[s.fill, { width: `${state.percent}%` }]} />
          </View>
        )}
        <Actions state={state} compact />
      </View>
    </SafeAreaView>
  );
}

/** "App updates" card for the Family tab. */
export function UpdateCard() {
  const state = useUpdateState();
  const installed = useInstalledVersion();
  if (!updatesSupported) return null;
  const { title, detail } = describe(state, installed);
  return (
    <View style={[t.card, { gap: 10 }]}>
      <Text style={t.label}>App updates</Text>
      <Text style={[t.body, { fontWeight: '700' }]}>{title}</Text>
      {!!detail && <Text style={t.sub}>{detail}</Text>}
      {state.kind === 'downloading' && (
        <View style={s.track}>
          <View style={[s.fill, { width: `${state.percent}%` }]} />
        </View>
      )}
      <Actions state={state} compact={false} />
    </View>
  );
}

const s = StyleSheet.create({
  float: { position: 'absolute', left: 12, right: 12, bottom: 84 },
  action: { borderRadius: 12, paddingVertical: 10, paddingHorizontal: 16 },
  actionText: { fontSize: 15, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: c.accent },
});
