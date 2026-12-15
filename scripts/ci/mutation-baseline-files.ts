import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  type BaselineReport,
  isBaselineReport,
  mergeBaseline,
  sliceBaseline,
} from './mutation-baseline';
import restoredBaseline from './restored-baseline';

const SHARD_FILE = /^mutation-shard-\d+\.json$/;

export interface SliceOptions {
  root: string;
  env: Readonly<Record<string, string | undefined>>;
  shardFiles: (total: number, index: number) => Promise<readonly string[] | undefined>;
}

const baselinePath = (root: string): string => resolve(root, 'reports', 'mutation-baseline.json');

function shardSetting(
  env: SliceOptions['env'],
  name: string,
  rule: { isValid: (value: number) => boolean; expected: string }
): number {
  const raw = env[name] ?? '';
  const value = /^\d+$/.test(raw) ? Number(raw) : Number.NaN;
  if (!Number.isSafeInteger(value) || !rule.isValid(value)) {
    throw new Error(`${name} must be ${rule.expected}; got "${raw}".`);
  }
  return value;
}

/** Write the part of the restored baseline one shard can reuse, and describe what it found. */
export async function writeShardSlice({ root, env, shardFiles }: SliceOptions): Promise<string> {
  const total = shardSetting(env, 'MUTATION_SHARD_TOTAL', {
    isValid: (value) => value > 0,
    expected: 'a positive integer',
  });
  const index = shardSetting(env, 'MUTATION_SHARD_INDEX', {
    isValid: (value) => value < total,
    expected: `an integer in [0, ${total})`,
  });
  const incrementalFile = resolve(root, 'reports', `stryker-incremental-${index}.json`);

  const baseline = restoredBaseline(baselinePath(root));
  if (baseline === undefined) {
    rmSync(incrementalFile, { force: true });
    return `Shard ${index} of ${total}: no incremental baseline was restored; it runs cold.`;
  }

  const files = (await shardFiles(total, index)) ?? [];
  const slice = sliceBaseline(baseline, files);
  writeFileSync(incrementalFile, JSON.stringify(slice));
  return (
    `Shard ${index} of ${total}: ${Object.keys(slice.files).length} of its ` +
    `${files.length} file(s) have reusable results in the baseline.`
  );
}

/** A shard report this run produced; one that is not a Stryker report fails the job. */
function readShardReport(file: string): BaselineReport {
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isBaselineReport(parsed)) throw new Error(`${file} is not shaped like a Stryker report.`);
  return parsed;
}

function shardReports(dir: string): BaselineReport[] {
  const names = existsSync(dir) ? readdirSync(dir) : [];
  return names
    .filter((name) => SHARD_FILE.test(name))
    .sort((a, b) => a.localeCompare(b, 'en'))
    .map((name) => readShardReport(join(dir, name)));
}

/** Union this run's shard reports into the baseline file, and describe what was kept. */
export function refreshBaseline(root: string): string {
  const baseline = baselinePath(root);
  const previous = restoredBaseline(baseline);
  const reports = shardReports(resolve(root, 'reports', 'mutation'));
  const { report, summary } = mergeBaseline(reports, previous, (file) =>
    existsSync(resolve(root, file))
  );
  writeFileSync(baseline, JSON.stringify(report));
  return (
    `Mutation incremental baseline: ${summary.fromShards} file(s) from ${reports.length} shard ` +
    `report(s), ${summary.carriedForward} carried forward from the previous baseline, ` +
    `${summary.droppedStale} dropped because a covering test file changed or the file is gone; ` +
    `${summary.tests} test(s).`
  );
}
