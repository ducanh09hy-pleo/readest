// Point the OAuth redirect scheme in the platform manifests at this fork's own
// Google client. Usage: node scripts/set-google-client.mjs <id>.apps.googleusercontent.com
import { readFileSync, writeFileSync } from 'node:fs';

const match = /^([\w-]+)\.apps\.googleusercontent\.com$/.exec(process.argv[2] ?? '');
if (!match) {
  console.error('Expected a client ID ending in .apps.googleusercontent.com');
  process.exit(1);
}
const scheme = `com.googleusercontent.apps.${match[1].toLowerCase()}`;
for (const path of [
  'src-tauri/tauri.conf.json',
  'src-tauri/gen/android/app/src/main/AndroidManifest.xml',
]) {
  const url = new URL(`../${path}`, import.meta.url);
  const text = readFileSync(url, 'utf8');
  const next = text.replace(/com\.googleusercontent\.apps\.[\w-]+/g, scheme);
  if (!next.includes(scheme)) throw new Error(`No Google redirect scheme found in ${path}`);
  writeFileSync(url, next);
  console.log(`Updated ${path}`);
}
