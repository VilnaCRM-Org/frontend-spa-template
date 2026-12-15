import { resolve } from 'node:path';

import { runMutationGate } from './mutation-gate';
import { packMutateShards } from './mutation-scope.mjs';

process.exitCode = await runMutationGate({
  /** Fixed shard-report directory; never taken from argv so it stays path-injection safe. */
  reportsDir: resolve(process.cwd(), 'reports', 'mutation'),
  shardTotal: process.env.MUTATION_SHARD_TOTAL,
  loadConfig: async () => (await import('../../stryker.config.mjs')).default,
  packShards: packMutateShards,
  write: (text) => process.stdout.write(text),
  writeError: (text) => process.stderr.write(text),
});
