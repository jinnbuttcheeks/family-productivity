/** Pure helpers for reading Huddle's GitHub releases. No platform code, so node --test can run them. */

export const UPDATE_REPO = 'jinnbuttcheeks/family-productivity';
export const LATEST_RELEASE_API = `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`;
export const DOWNLOAD_PREFIX = `https://github.com/${UPDATE_REPO}/releases/download/`;
export const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
/** SideStore source that the release workflow updates. iPhone updates install from here. */
export const SIDESTORE_SOURCE_URL = `https://raw.githubusercontent.com/${UPDATE_REPO}/main/sidestore/source.json`;
export const RELEASES_PAGE = `https://github.com/${UPDATE_REPO}/releases/latest`;

export type ReleaseAsset = { name: string; browser_download_url: string; size?: number };
export type GithubRelease = {
  tag_name: string;
  body?: string | null;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: ReleaseAsset[];
};

export type AvailableUpdate = {
  version: string;
  notes: string;
  apkName: string;
  apkUrl: string;
  apkSize: number | null;
  checksumsUrl: string | null;
};

/** "v1.9.0" -> [1, 9, 0]. Anything after "-" or "+" is ignored. Null for non-versions. */
export function parseVersion(value: string): number[] | null {
  const core = value.trim().replace(/^v/i, '').split(/[-+]/)[0];
  if (!/^\d+(\.\d+){0,3}$/.test(core)) return null;
  return core.split('.').map(Number);
}

/** Positive when a is newer than b, negative when older, 0 when equal or unreadable. */
export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) return 0;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** The release's APK, only when newer than `current` and served from Huddle's own releases. */
export function pickUpdate(release: GithubRelease, current: string): AvailableUpdate | null {
  if (release.draft || release.prerelease) return null;
  const version = release.tag_name.replace(/^v/i, '');
  if (compareVersions(version, current) <= 0) return null;
  const ours = (a: ReleaseAsset) => a.browser_download_url.startsWith(DOWNLOAD_PREFIX) && !a.browser_download_url.includes('..');
  const assets = release.assets ?? [];
  const apk = assets.find((a) => a.name.toLowerCase().endsWith('.apk') && ours(a));
  if (!apk) return null;
  const sums = assets.find((a) => /^sha256sums.*\.txt$/i.test(a.name) && ours(a));
  return {
    version,
    notes: (release.body ?? '').trim(),
    apkName: apk.name,
    apkUrl: apk.browser_download_url,
    apkSize: typeof apk.size === 'number' ? apk.size : null,
    checksumsUrl: sums ? sums.browser_download_url : null,
  };
}

/** What the iPhone banner needs: sideloaded apps can't install themselves, so SideStore does it. */
export type IosUpdate = { version: string; notes: string; pageUrl: string };

/** SideStore deep link that opens the app's source, where SideStore offers the update. */
export const sideStoreSourceLink = (sourceUrl: string = SIDESTORE_SOURCE_URL) => `sidestore://source?url=${encodeURIComponent(sourceUrl)}`;

/** The release, when newer than `current` and it carries an IPA. The page link falls back to the releases page. */
export function pickIosUpdate(release: GithubRelease, current: string): IosUpdate | null {
  if (release.draft || release.prerelease) return null;
  const version = release.tag_name.replace(/^v/i, '');
  if (compareVersions(version, current) <= 0) return null;
  const ipa = (release.assets ?? []).some((a) => a.name.toLowerCase().endsWith('.ipa') && a.browser_download_url.startsWith(DOWNLOAD_PREFIX));
  if (!ipa) return null;
  const page = release.html_url ?? '';
  return {
    version,
    notes: (release.body ?? '').trim(),
    pageUrl: page.startsWith(`https://github.com/${UPDATE_REPO}/releases/`) ? page : RELEASES_PAGE,
  };
}

/** Reads `sha256sum` output ("<hex>  <name>" or "<hex> *<name>") and returns the hash for `fileName`. */
export function checksumFor(text: string, fileName: string): string | null {
  for (const line of text.split(/\r?\n/)) {
    const match = /^([0-9a-fA-F]{64})\s+\*?(.+?)\s*$/.exec(line.trim());
    if (match && match[2] === fileName) return match[1].toLowerCase();
  }
  return null;
}

/** True when an automatic check is due (or the clock went backwards). */
export function dueForCheck(lastCheck: number | null, now: number): boolean {
  return lastCheck === null || !Number.isFinite(lastCheck) || now < lastCheck || now - lastCheck >= CHECK_EVERY_MS;
}

export function formatSize(bytes: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
