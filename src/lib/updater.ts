import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import Constants from 'expo-constants';
import { AppState, Linking, Platform } from 'react-native';
import { HuddleUpdater } from '../../modules/huddle-updater';
import {
  LATEST_RELEASE_API,
  checksumFor,
  dueForCheck,
  pickIosUpdate,
  pickUpdate,
  sideStoreSourceLink,
  type AvailableUpdate,
  type GithubRelease,
  type IosUpdate,
} from './release';

export type UpdateState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'current' }
  | { kind: 'available'; update: AvailableUpdate }
  | { kind: 'sidestore'; update: IosUpdate }
  | { kind: 'downloading'; update: AvailableUpdate; percent: number }
  | { kind: 'permission'; update: AvailableUpdate }
  | { kind: 'installing'; update: AvailableUpdate }
  | { kind: 'error'; message: string; update: AvailableUpdate | null };

const LAST_CHECK_KEY = 'huddle.update.lastCheck';
const SKIP_KEY = 'huddle.update.skip';

/** Android downloads and installs the APK itself. iPhone can't install sideloaded apps, so it points to SideStore. */
const ios = Platform.OS === 'ios';
export const updatesSupported = ios || (Platform.OS === 'android' && HuddleUpdater !== null);

let state: UpdateState = { kind: 'idle' };
let hidden = false;
let version: string | null = null;
const listeners = new Set<() => void>();

function set(next: UpdateState) {
  state = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export const useUpdateState = () => useSyncExternalStore(subscribe, () => state);
export const useInstalledVersion = () => useSyncExternalStore(subscribe, () => version);
export function useUpdatePromptVisible() {
  const s = useUpdateState();
  useSyncExternalStore(subscribe, () => hidden);
  return !hidden && s.kind !== 'idle' && s.kind !== 'checking' && s.kind !== 'current';
}

const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : typeof e === 'string' ? e : 'Update check failed');

async function installedVersion(): Promise<string> {
  if (!version && ios) {
    version = Constants.expoConfig?.version ?? null;
    listeners.forEach((l) => l());
  } else if (!version && HuddleUpdater) {
    version = (await HuddleUpdater.info()).versionName;
    listeners.forEach((l) => l());
  }
  return version ?? '0';
}

/** Looks at the newest release. Automatic checks run at most every 6 hours, stay quiet on errors and respect "Later". */
export async function checkForUpdate(auto: boolean): Promise<void> {
  if (!updatesSupported) return;
  if (state.kind === 'checking' || state.kind === 'downloading' || state.kind === 'installing') return;
  const now = Date.now();
  const last = Number(await AsyncStorage.getItem(LAST_CHECK_KEY).catch(() => null)) || null;
  if (auto && !dueForCheck(last, now)) return;
  if (!auto) hidden = false;
  const before = state;
  set({ kind: 'checking' });
  try {
    const current = await installedVersion();
    const res = await fetch(LATEST_RELEASE_API, { headers: { Accept: 'application/vnd.github+json' } });
    if (res.status === 404) return set({ kind: 'current' });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    await AsyncStorage.setItem(LAST_CHECK_KEY, String(now)).catch(() => undefined);
    const release = (await res.json()) as GithubRelease;
    if (ios) {
      const update = pickIosUpdate(release, current);
      if (!update) return set({ kind: 'current' });
      if (auto && (await AsyncStorage.getItem(SKIP_KEY).catch(() => null)) === update.version) hidden = true;
      return set({ kind: 'sidestore', update });
    }
    const update = pickUpdate(release, current);
    if (!update) return set({ kind: 'current' });
    if (auto && (await AsyncStorage.getItem(SKIP_KEY).catch(() => null)) === update.version) hidden = true;
    set({ kind: 'available', update });
  } catch (e) {
    set(auto ? before : { kind: 'error', message: errorText(e), update: null });
  }
}

async function expectedHash(update: AvailableUpdate): Promise<string> {
  if (!update.checksumsUrl) throw new Error("This release has no checksum file, so it can't be installed safely");
  const res = await fetch(update.checksumsUrl);
  if (!res.ok) throw new Error(`Couldn't read the checksum (${res.status})`);
  const hash = checksumFor(await res.text(), update.apkName);
  if (!hash) throw new Error("The checksum file doesn't list this APK");
  return hash;
}

export async function installUpdate(): Promise<void> {
  const s = state;
  if ((s.kind !== 'available' && s.kind !== 'error') || !s.update || !HuddleUpdater) return;
  const update = s.update;
  hidden = false;
  set({ kind: 'downloading', update, percent: 0 });
  const sub = HuddleUpdater.addListener('progress', (e) => {
    if (state.kind === 'downloading') set({ kind: 'downloading', update, percent: e.percent });
  });
  try {
    const r = await HuddleUpdater.downloadAndInstall(update.apkUrl, await expectedHash(update));
    set(r.needsPermission ? { kind: 'permission', update } : { kind: 'installing', update });
  } catch (e) {
    set({ kind: 'error', message: errorText(e), update });
  } finally {
    sub.remove();
  }
}

/** Opens Android's "Install unknown apps" switch for Huddle. The install carries on when the app comes back. */
export const allowInstalls = () => HuddleUpdater?.openInstallSettings().catch(() => undefined);

export function hideUpdatePrompt() {
  hidden = true;
  listeners.forEach((l) => l());
}

/** Opens Huddle's source in SideStore, which offers the update. Without SideStore, opens the GitHub release. */
export async function openSideStore(): Promise<void> {
  const s = state;
  if (s.kind !== 'sidestore') return;
  try {
    await Linking.openURL(sideStoreSourceLink());
  } catch {
    await Linking.openURL(s.update.pageUrl).catch(() => undefined);
  }
}

export const openReleasePage = () => {
  const s = state;
  if (s.kind === 'sidestore') void Linking.openURL(s.update.pageUrl).catch(() => undefined);
};

export function skipUpdate() {
  if (state.kind === 'available' || state.kind === 'sidestore') AsyncStorage.setItem(SKIP_KEY, state.update.version).catch(() => undefined);
  hideUpdatePrompt();
}

let started = false;

/** Checks on launch and on return to the app, and finishes an install after the permission screen. */
export function startUpdateChecks() {
  if (started || !updatesSupported) return;
  started = true;
  const native = HuddleUpdater;
  void installedVersion().catch(() => undefined);
  void checkForUpdate(true);
  AppState.addEventListener('change', (app) => {
    if (app !== 'active') return;
    const s = state;
    if (s.kind === 'permission' && native) {
      native
        .installDownloaded()
        .then((r) => set(r.needsPermission ? s : { kind: 'installing', update: s.update }))
        .catch((e) => set({ kind: 'error', message: errorText(e), update: s.update }));
    } else if (s.kind === 'installing') {
      set({ kind: 'available', update: s.update });
    } else {
      void checkForUpdate(true);
    }
  });
}
