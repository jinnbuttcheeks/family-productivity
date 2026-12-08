import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECK_EVERY_MS, RELEASES_PAGE, SIDESTORE_SOURCE_URL, checksumFor, compareVersions, dueForCheck, parseVersion, pickIosUpdate, pickUpdate, sideStoreSourceLink } from './release.ts';

const base = 'https://github.com/jinnbuttcheeks/family-productivity/releases/download/v1.2.0/';
const release = (over = {}) => ({
  tag_name: 'v1.2.0',
  body: 'Notes',
  assets: [
    { name: 'Huddle-1.2.0.apk', browser_download_url: `${base}Huddle-1.2.0.apk`, size: 30_000_000 },
    { name: 'Huddle-1.2.0-unsigned.ipa', browser_download_url: `${base}Huddle-1.2.0-unsigned.ipa` },
    { name: 'SHA256SUMS.txt', browser_download_url: `${base}SHA256SUMS.txt` },
  ],
  ...over,
});

test('parse and compare versions', () => {
  assert.deepEqual(parseVersion('v1.10.2'), [1, 10, 2]);
  assert.equal(parseVersion('nope'), null);
  assert.ok(compareVersions('1.10.0', '1.9.9') > 0);
  assert.ok(compareVersions('1.0.5', '1.1.0') < 0);
  assert.equal(compareVersions('1.1', '1.1.0'), 0);
  assert.equal(compareVersions('junk', '1.0.0'), 0);
});

test('pickUpdate returns the newer apk', () => {
  const u = pickUpdate(release(), '1.1.0');
  assert.equal(u.version, '1.2.0');
  assert.equal(u.apkName, 'Huddle-1.2.0.apk');
  assert.equal(u.checksumsUrl, `${base}SHA256SUMS.txt`);
  assert.equal(u.apkSize, 30_000_000);
});

test('pickUpdate ignores same, older, drafts, prereleases and foreign hosts', () => {
  assert.equal(pickUpdate(release(), '1.2.0'), null);
  assert.equal(pickUpdate(release(), '2.0.0'), null);
  assert.equal(pickUpdate(release({ draft: true }), '1.0.0'), null);
  assert.equal(pickUpdate(release({ prerelease: true }), '1.0.0'), null);
  const evil = release({ assets: [{ name: 'Huddle.apk', browser_download_url: 'https://evil.example/Huddle.apk' }] });
  assert.equal(pickUpdate(evil, '1.0.0'), null);
});

test('checksumFor reads sha256sum output', () => {
  const hash = 'a'.repeat(64);
  const text = `${'b'.repeat(64)}  Huddle-1.2.0-unsigned.ipa\n${hash}  Huddle-1.2.0.apk\n`;
  assert.equal(checksumFor(text, 'Huddle-1.2.0.apk'), hash);
  assert.equal(checksumFor(`${hash.toUpperCase()} *Huddle-1.2.0.apk`, 'Huddle-1.2.0.apk'), hash);
  assert.equal(checksumFor(text, 'Other.apk'), null);
});

test('dueForCheck throttles', () => {
  assert.equal(dueForCheck(null, 1000), true);
  assert.equal(dueForCheck(1000, 1000 + CHECK_EVERY_MS - 1), false);
  assert.equal(dueForCheck(1000, 1000 + CHECK_EVERY_MS), true);
  assert.equal(dueForCheck(5000, 1000), true);
});

test('pickIosUpdate offers newer releases that carry an IPA', () => {
  const page = 'https://github.com/jinnbuttcheeks/family-productivity/releases/tag/v1.2.0';
  const u = pickIosUpdate(release({ html_url: page }), '1.1.0');
  assert.deepEqual(u, { version: '1.2.0', notes: 'Notes', pageUrl: page });
  assert.equal(pickIosUpdate(release(), '1.2.0'), null);
  assert.equal(pickIosUpdate(release({ prerelease: true }), '1.0.0'), null);
  assert.equal(pickIosUpdate(release({ assets: release().assets.filter((a) => !a.name.endsWith('.ipa')) }), '1.0.0'), null);
  assert.equal(pickIosUpdate(release({ html_url: 'https://evil.example/x' }), '1.0.0').pageUrl, RELEASES_PAGE);
  assert.equal(pickIosUpdate(release(), '1.0.0').pageUrl, RELEASES_PAGE);
});

test('sideStoreSourceLink opens the source in SideStore', () => {
  assert.equal(
    sideStoreSourceLink(),
    'sidestore://source?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjinnbuttcheeks%2Ffamily-productivity%2Fmain%2Fsidestore%2Fsource.json',
  );
  assert.equal(decodeURIComponent(sideStoreSourceLink().split('url=')[1]), SIDESTORE_SOURCE_URL);
});
