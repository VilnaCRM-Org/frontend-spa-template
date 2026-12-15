import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  type IndexedShardReport,
  type MutationReport,
  ownedShardReports,
  type ScoreResult,
  scoreReports,
  unreportedOwnedFiles,
} from './mutation-report';

const SHARD_FILE = /^mutation-shard-(\d+)\.json$/;

interface ShardPacking {
  shards: readonly (readonly string[])[];
  /** Scope files that hold no runnable mutant, so no shard runs or owns them. */
  unsharded: readonly string[];
}

export interface MutationGateOptions {
  reportsDir: string;
  shardTotal: string | undefined;
  loadConfig: () => Promise<{ thresholds?: { break?: number | null | undefined } | undefined }>;
  packShards: (total: number) => Promise<ShardPacking>;
  write: (text: string) => void;
  writeError: (text: string) => void;
}

interface ShardReport extends IndexedShardReport {
  name: string;
}

function parseShardTotal(raw: string | undefined): number {
  const total = Number.parseInt(raw ?? '', 10);
  if (!Number.isInteger(total) || total <= 0) {
    throw new Error(
      'MUTATION_SHARD_TOTAL must be a positive integer so the gate can verify every shard.'
    );
  }
  return total;
}

function listReports(dir: string): string[] {
  try {
    return readdirSync(dir);
  } catch (error) {
    throw new Error(`Could not read mutation report directory "${dir}": ${String(error)}`, {
      cause: error,
    });
  }
}

function parseReport(dir: string, name: string): MutationReport {
  const raw = readFileSync(join(dir, name), 'utf8');
  try {
    return JSON.parse(raw) as MutationReport;
  } catch (error) {
    throw new Error(`Mutation report "${name}" is not valid JSON: ${String(error)}`, {
      cause: error,
    });
  }
}

/** Read and parse every `mutation-shard-*.json` report in `dir`, sorted by name. */
function loadShardReports(dir: string): ShardReport[] {
  return listReports(dir)
    .filter((name) => SHARD_FILE.test(name))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      name,
      index: Number(SHARD_FILE.exec(name)?.[1]),
      report: parseReport(dir, name),
    }));
}

function requireEveryShard(shards: readonly ShardReport[], total: number, dir: string): void {
  if (shards.length !== total) {
    throw new Error(
      `Expected ${total} shard reports but found ${shards.length} (${
        shards.map(({ name }) => name).join(', ') || 'none'
      }). A missing shard must not pass the gate vacuously.`
    );
  }

  const seen = new Set(shards.map(({ index }) => index));
  const missing = shards.findIndex((_, index) => !seen.has(index));
  if (missing !== -1) {
    throw new Error(`Mutation shard ${missing} of ${total} is missing from "${dir}".`);
  }
}

/** Read the canonical `thresholds.break` from the real Stryker config so it can never drift. */
async function resolveBreakThreshold({ loadConfig }: MutationGateOptions): Promise<number> {
  const breakThreshold = (await loadConfig()).thresholds?.break;
  if (typeof breakThreshold !== 'number') {
    throw new TypeError(
      'stryker.config.mjs has no numeric thresholds.break; refusing to gate without a threshold.'
    );
  }
  return breakThreshold;
}

/** Map every sharded file to the one shard that owns it. */
function ownersOf({ shards }: ShardPacking): Map<string, number> {
  return new Map(shards.flatMap((files, index) => files.map((file) => [file, index] as const)));
}

function requireOwnedResults(
  shards: readonly ShardReport[],
  owner: ReadonlyMap<string, number>
): void {
  const unreported = unreportedOwnedFiles(shards, owner);
  if (unreported.length > 0) {
    throw new Error(
      `${unreported.length} mutated file(s) are missing from the shard that owns them ` +
        `(first: ${unreported[0]}); the merge packed the scope differently from the shards.`
    );
  }
}

function requireValidMutants(result: ScoreResult, shardCount: number): void {
  if (!Number.isFinite(result.mutationScore) || result.tally.valid === 0) {
    throw new Error(
      `No valid mutants found across ${shardCount} shard(s) over ${result.fileCount} file(s); ` +
        'the mutation run is misconfigured.'
    );
  }
}

function summaryOf(
  { tally, fileCount, mutationScore }: ScoreResult,
  counts: { shards: number; discarded: number; unsharded: number }
): string {
  return [
    `Merged ${counts.shards} mutation shard(s) over ${fileCount} source file(s):`,
    `  killed=${tally.killed} timeout=${tally.timeout} ` +
      `survived=${tally.survived} noCoverage=${tally.noCoverage}`,
    `  compileError=${tally.compileError} runtimeError=${tally.runtimeError} ` +
      `ignored=${tally.ignored}`,
    `  detected=${tally.detected} valid=${tally.valid} mutationScore=${mutationScore.toFixed(2)}%`,
    `  discarded ${counts.discarded} file result(s) reported by a shard that no longer owns them`,
    `  ${counts.unsharded} scope file(s) hold no runnable mutant and ran in no shard`,
    '',
  ].join('\n');
}

async function mergeAndGate(options: MutationGateOptions): Promise<number> {
  const total = parseShardTotal(options.shardTotal);
  const shards = loadShardReports(options.reportsDir);
  requireEveryShard(shards, total, options.reportsDir);

  const breakThreshold = await resolveBreakThreshold(options);
  const packing = await options.packShards(total);
  const owner = ownersOf(packing);
  requireOwnedResults(shards, owner);

  const { reports, discarded } = ownedShardReports(shards, (path) => owner.get(path));
  const result = scoreReports(reports);
  requireValidMutants(result, shards.length);
  options.write(
    summaryOf(result, {
      shards: shards.length,
      discarded,
      unsharded: packing.unsharded.length,
    })
  );

  const score = result.mutationScore.toFixed(2);
  if (result.mutationScore < breakThreshold) {
    options.writeError(
      `Mutation score ${score}% is below the break threshold ${breakThreshold}%. Gate failed.\n`
    );
    return 1;
  }
  options.write(
    `Mutation score ${score}% meets the break threshold ${breakThreshold}%. Gate passed.\n`
  );
  return 0;
}

/**
 * Merge the shard reports, recompute the score and return the exit code: 0 only when every shard
 * reported every file it owns and the score meets the break threshold.
 */
export async function runMutationGate(options: MutationGateOptions): Promise<number> {
  try {
    return await mergeAndGate(options);
  } catch (error) {
    options.writeError(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}
