// Publishes an approved paper: node scripts/publish.mjs <draft.json>
// Copies it to data/editions/<date>.json and adds it to data/index.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { validate } from './validate.mjs';

const f = process.argv[2];
if (!f) { console.error('usage: node scripts/publish.mjs <draft.json>'); process.exit(2); }
const e = JSON.parse(readFileSync(f, 'utf8'));
const errs = validate(e);
if (errs.length) { console.error('Not published. Problems:\n- ' + errs.join('\n- ')); process.exit(1); }
writeFileSync(`data/editions/${e.date}.json`, JSON.stringify(e, null, 2) + '\n');
const idxPath = 'data/index.json';
const idx = existsSync(idxPath) ? JSON.parse(readFileSync(idxPath, 'utf8')) : { editions: [] };
idx.editions = idx.editions.filter((x) => x.date !== e.date);
idx.editions.push({ date: e.date, headline: e.stories[0].title });
idx.editions.sort((a, b) => (a.date < b.date ? 1 : -1));
writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n');
console.log(`Published ${e.date} (${e.stories.length} stories). Papers in index: ${idx.editions.length}`);
