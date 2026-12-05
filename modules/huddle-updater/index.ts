import { requireOptionalNativeModule, type EventSubscription } from 'expo';

type HuddleUpdaterModule = {
  info(): Promise<{ versionName: string; versionCode: number; canInstall: boolean }>;
  openInstallSettings(): Promise<void>;
  downloadAndInstall(url: string, sha256: string): Promise<{ needsPermission: boolean }>;
  installDownloaded(): Promise<{ needsPermission: boolean }>;
  addListener(event: 'progress', listener: (event: { percent: number }) => void): EventSubscription;
};

/** Android only (null elsewhere): downloads Huddle's release APK and opens the system installer. */
export const HuddleUpdater = requireOptionalNativeModule<HuddleUpdaterModule>('HuddleUpdater');
