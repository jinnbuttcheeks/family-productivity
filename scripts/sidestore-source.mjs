// Adds a release to sidestore/source.json (newest first; replaces an entry with the same version).
// Usage: node scripts/sidestore-source.mjs <version> <buildVersion> <downloadURL> <size> <minOSVersion> <description>
import { readFileSync, writeFileSync } from 'node:fs';

const [version, buildVersion, downloadURL, size, minOSVersion, description] = process.argv.slice(2);
if (!version || !downloadURL || !/^https:\/\/github\.com\//.test(downloadURL)) {
  console.error('usage: sidestore-source.mjs <version> <build> <https://github.com/... url> <size> <minOS> <notes>');
  process.exit(1);
}
const path = new URL('../sidestore/source.json', import.meta.url);
const source = JSON.parse(readFileSync(path, 'utf8'));
const app = source.apps[0];
const entry = {
  version,
  buildVersion: buildVersion || '1',
  date: new Date().toISOString().slice(0, 10),
  localizedDescription: description || `Huddle ${version}`,
  downloadURL,
  size: Number(size) || 0,
  minOSVersion: minOSVersion || '15.1',
};
app.versions = [entry, ...(app.versions ?? []).filter((v) => v.version !== version)].slice(0, 10);
writeFileSync(path, JSON.stringify(source, null, 2) + '\n');
console.log(`sidestore/source.json: added Huddle ${version}`);
