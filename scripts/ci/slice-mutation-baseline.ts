import { rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { sliceBaseline } from './mutation-baseline';
import { restoredBaseline } from './restored-baseline';
import { shardMutateFiles } from './mutation-scope.mjs';

/** Fixed path; never taken from argv so it stays path-injection safe. */
const BASELINE = resolve(process.cwd(), 'reports', 'mutation-baseline.json');

function shardSetting(name: string, isValid: (value: number) => boolean, expected: string): number {
  const raw = process.env[name] ?? '';
  const value = /^\d+$/.test(raw) ? Number(raw) : Number.NaN;
  if (!Number.isSafeInteger(value) || !isValid(value)) {
    throw new Error(`${name} must be ${expected}; got "${raw}".`);
  }
  return value;
}

const total = shardSetting('MUTATION_SHARD_TOTAL', (value) => value > 0, 'a positive integer');
const index = shardSetting(
  'MUTATION_SHARD_INDEX',
  (value) => value < total,
  `an integer in [0, ${total})`
);
const incrementalFile = resolve(process.cwd(), 'reports', `stryker-incremental-${index}.json`);

const baseline = restoredBaseline(BASELINE);
if (baseline !== undefined) {
  const files: readonly string[] = (await shardMutateFiles(total, index)) ?? [];
  const slice = sliceBaseline(baseline, files);
  writeFileSync(incrementalFile, JSON.stringify(slice));
  console.log(
    `Shard ${index} of ${total}: ${Object.keys(slice.files).length} of its ${files.length} file(s) ` +
      `have reusable results in the baseline.`
  );
} else {
  rmSync(incrementalFile, { force: true });
  console.log(`Shard ${index} of ${total}: no incremental baseline was restored; it runs cold.`);
}
