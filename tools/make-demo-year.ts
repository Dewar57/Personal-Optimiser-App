// Writes the demo year (roadmap x-19): a made-up year of weight, food,
// workouts, tape and supplements, as a JSON backup marked as made-up. Restore
// it only in a browser profile of its own: a restore replaces everything, and
// the app refuses the file where sync is set up.
//
// Usage (Node 22.18 or newer): node tools/make-demo-year.ts [seed] [end date] [folder]
// The same seed and end date give the same file. Defaults: 1, today, this folder.
// The name starts with "backup", so .gitignore keeps the file out of the repo.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseBackup } from '../src/storage/backup.ts';
import { IsoDateSchema } from '../src/storage/schema/primitives.ts';
import { makeDemoYear } from '../src/test/demoYear.ts';

const [seedText = '1', endText = new Date().toISOString().slice(0, 10), folder = '.'] = process.argv.slice(2);
const seed = Number(seedText);
if (!Number.isInteger(seed)) throw new Error(`The seed must be a whole number, not ${seedText}`);
const endDate = IsoDateSchema.parse(endText);

const text = `${JSON.stringify(makeDemoYear(seed, endDate), null, 2)}\n`;
// The app's own check, or the file might not open.
const { tables } = parseBackup(text);

const path = join(folder, `backup-demo-year-${endDate}-seed-${String(seed)}.json`);
writeFileSync(path, text);
console.log(`Wrote ${path} (${(text.length / 1e6).toFixed(1)} MB)`);
for (const [name, records] of Object.entries(tables)) console.log(`  ${name}: ${String(records.length)}`);
