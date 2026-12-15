import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';

import { refreshBaseline, writeShardSlice } from '../../scripts/ci/mutation-baseline-files';

const report = (...files: string[]): string =>
  JSON.stringify({
    schemaVersion: '2',
    files: Object.fromEntries(
      files.map((file) => [file, { source: file, mutants: [{ id: '1', status: 'Killed' }] }])
    ),
    testFiles: {},
  });

describe('mutation baseline files', () => {
  let root: string;
  const at = (...parts: string[]): string => path.join(root, ...parts);
  const filesIn = (file: string): string[] =>
    Object.keys((JSON.parse(readFileSync(file, 'utf8')) as { files: object }).files).sort();

  beforeEach(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'mutation-baseline-files-'));
    mkdirSync(at('reports', 'mutation'), { recursive: true });
    mkdirSync(at('src'));
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  describe('writeShardSlice', () => {
    const env = { MUTATION_SHARD_TOTAL: '4', MUTATION_SHARD_INDEX: '2' };
    const shardFiles = jest.fn<Promise<readonly string[] | undefined>, [number, number]>();

    beforeEach(() => shardFiles.mockResolvedValue(['src/a.ts', 'src/new.ts']));

    it('writes only the results of the files the shard owns', async () => {
      writeFileSync(at('reports', 'mutation-baseline.json'), report('src/a.ts', 'src/b.ts'));

      await expect(writeShardSlice({ root, env, shardFiles })).resolves.toBe(
        'Shard 2 of 4: 1 of its 2 file(s) have reusable results in the baseline.'
      );

      expect(shardFiles).toHaveBeenCalledWith(4, 2);
      expect(filesIn(at('reports', 'stryker-incremental-2.json'))).toEqual(['src/a.ts']);
    });

    it('removes a leftover slice and runs cold without a baseline', async () => {
      const leftover = at('reports', 'stryker-incremental-2.json');
      writeFileSync(leftover, report('src/old.ts'));

      await expect(writeShardSlice({ root, env, shardFiles })).resolves.toContain('it runs cold');

      expect(existsSync(leftover)).toBe(false);
    });

    it.each(['', '0', '-1', '1.5', 'four'])('rejects the shard total "%s"', async (total) => {
      await expect(
        writeShardSlice({ root, env: { ...env, MUTATION_SHARD_TOTAL: total }, shardFiles })
      ).rejects.toThrow(`MUTATION_SHARD_TOTAL must be a positive integer; got "${total}".`);
    });

    it.each(['', '4', '-1', 'two'])('rejects the shard index "%s"', async (index) => {
      await expect(
        writeShardSlice({ root, env: { ...env, MUTATION_SHARD_INDEX: index }, shardFiles })
      ).rejects.toThrow(`MUTATION_SHARD_INDEX must be an integer in [0, 4); got "${index}".`);
    });
  });

  describe('refreshBaseline', () => {
    const baseline = (): string => at('reports', 'mutation-baseline.json');
    const shard = (index: number, content: string): void =>
      writeFileSync(at('reports', 'mutation', `mutation-shard-${index}.json`), content);

    it('unions the shard reports and keeps previous results only for files that exist', () => {
      writeFileSync(baseline(), report('src/kept.ts', 'src/deleted.ts'));
      writeFileSync(at('src', 'kept.ts'), '');
      shard(0, report('src/a.ts'));
      shard(1, report('src/b.ts'));

      const summary = refreshBaseline(root);

      expect(filesIn(baseline())).toEqual(['src/a.ts', 'src/b.ts', 'src/kept.ts']);
      expect(summary).toContain('2 file(s) from 2 shard report(s), 1 carried forward');
      expect(summary).toContain('1 dropped');
    });

    it('fails on a shard report that is not a Stryker report and leaves the baseline alone', () => {
      const previous = report('src/kept.ts');
      writeFileSync(baseline(), previous);
      shard(0, '{"files":[]}');

      expect(() => refreshBaseline(root)).toThrow('is not shaped like a Stryker report');
      expect(readFileSync(baseline(), 'utf8')).toBe(previous);
    });
  });
});
