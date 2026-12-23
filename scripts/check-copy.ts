import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findAccusatoryTerms } from '../src/i18n';

const en = JSON.parse(readFileSync(join(process.cwd(), 'src', 'i18n', 'en.json'), 'utf-8')) as Record<string, string>;
const ta = JSON.parse(readFileSync(join(process.cwd(), 'src', 'i18n', 'ta.json'), 'utf-8')) as Record<string, string>;

let issues = 0;

for (const key of Object.keys(en)) {
  if (!(key in ta)) {
    console.error(`[MISSING TA KEY] ${key}`);
    issues++;
  }
}

for (const [lang, bundle] of [
  ['en', en],
  ['ta', ta],
] as const) {
  for (const [key, val] of Object.entries(bundle)) {
    const hits = findAccusatoryTerms(val);
    if (hits.length > 0) {
      console.error(`[ACCUSATORY COPY] (${lang}) ${key}: ${hits.join(', ')}`);
      issues++;
    }
  }
}

console.log(`Checked ${Object.keys(en).length} EN and ${Object.keys(ta).length} TA translation keys. Issues: ${issues}`);
if (issues > 0) process.exit(1);
