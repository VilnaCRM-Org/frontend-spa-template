import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';

import { type MutationGateOptions, runMutationGate } from '../../scripts/ci/mutation-gate';

const PACKING = { shards: [['src/a.ts'], ['src/b.ts']], unsharded: ['src/barrel.ts'] };

const report = (file: string, statuses: readonly string[]): string =>
  JSON.stringify({
    files: { [file]: { mutants: statuses.map((status, id) => ({ id: String(id), status })) } },
  });

describe('mutation gate', () => {
  let dir: string;
  let output: string[];
  let errors: string[];

  const shard = (index: number, content: string): void =>
    writeFileSync(path.join(dir, `mutation-shard-${index}.json`), content);

  const run = (overrides: Partial<MutationGateOptions> = {}): Promise<number> =>
    runMutationGate({
      reportsDir: dir,
      shardTotal: '2',
      loadConfig: async () => ({ thresholds: { break: 100 } }),
      packShards: async () => PACKING,
      write: (text) => output.push(text),
      writeError: (text) => errors.push(text),
      ...overrides,
    });

  beforeEach(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), 'mutation-gate-'));
    output = [];
    errors = [];
    shard(0, report('src/a.ts', ['Killed', 'Timeout']));
    shard(1, report('src/b.ts', ['Killed', 'Ignored']));
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('passes when every shard reported and the score meets the threshold', async () => {
    await expect(run()).resolves.toBe(0);

    expect(errors).toEqual([]);
    expect(output.join('')).toContain('Merged 2 mutation shard(s) over 2 source file(s):');
    expect(output.join('')).toContain('killed=2 timeout=1 survived=0 noCoverage=0');
    expect(output.join('')).toContain('1 scope file(s) hold no runnable mutant');
    expect(output.join('')).toContain('meets the break threshold 100%. Gate passed.');
  });

  it('packs the scope with the shard total the reports came from', async () => {
    const packShards = jest.fn().mockResolvedValue(PACKING);

    await run({ packShards });

    expect(packShards).toHaveBeenCalledWith(2);
  });

  it('fails when one mutant survives a 100% threshold', async () => {
    shard(1, report('src/b.ts', ['Killed', 'Survived']));

    await expect(run()).resolves.toBe(1);

    expect(errors).toEqual([
      'Mutation score 75.00% is below the break threshold 100%. Gate failed.\n',
    ]);
    expect(output.join('')).not.toContain('Gate passed');
  });

  it('passes a score equal to the threshold', async () => {
    shard(1, report('src/b.ts', ['Killed', 'Survived']));

    await expect(run({ loadConfig: async () => ({ thresholds: { break: 75 } }) })).resolves.toBe(0);
  });

  it.each([undefined, '', '0', '-1', 'two'])('rejects the shard total %p', async (shardTotal) => {
    await expect(run({ shardTotal })).resolves.toBe(1);

    expect(errors.join('')).toContain('MUTATION_SHARD_TOTAL must be a positive integer');
  });

  it('fails when fewer shards reported than ran', async () => {
    await expect(run({ shardTotal: '3' })).resolves.toBe(1);

    expect(errors.join('')).toContain(
      'Expected 3 shard reports but found 2 (mutation-shard-0.json, mutation-shard-1.json).'
    );
  });

  it('fails when the count matches but an index is missing', async () => {
    rmSync(path.join(dir, 'mutation-shard-1.json'));
    shard(2, report('src/b.ts', ['Killed']));

    await expect(run()).resolves.toBe(1);

    expect(errors.join('')).toContain('Mutation shard 1 of 2 is missing');
  });

  it('fails when the report directory holds no report or does not exist', async () => {
    rmSync(dir, { recursive: true });
    await expect(run()).resolves.toBe(1);
    expect(errors.join('')).toContain('Could not read mutation report directory');
  });

  it('fails on a shard report that is not valid JSON', async () => {
    shard(1, '{');

    await expect(run()).resolves.toBe(1);

    expect(errors.join('')).toContain('"mutation-shard-1.json" is not valid JSON');
  });

  it('fails when a shard does not report a file it owns', async () => {
    shard(1, report('src/a.ts', ['Killed']));

    await expect(run()).resolves.toBe(1);

    expect(errors.join('')).toContain('1 mutated file(s) are missing from the shard');
    expect(errors.join('')).toContain('(first: src/b.ts)');
  });

  it('fails when no mutant counts towards the score', async () => {
    shard(0, report('src/a.ts', ['Ignored']));
    shard(1, report('src/b.ts', ['CompileError']));

    await expect(run()).resolves.toBe(1);

    expect(errors.join('')).toContain('No valid mutants found across 2 shard(s)');
  });

  it.each([{}, { thresholds: {} }, { thresholds: { break: null } }])(
    'refuses to gate without a numeric threshold: %j',
    async (config) => {
      await expect(run({ loadConfig: async () => config })).resolves.toBe(1);

      expect(errors.join('')).toContain('refusing to gate without a threshold');
    }
  );
});
