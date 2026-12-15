/**
 * @jest-environment @stryker-mutator/jest-runner/jest-env/node
 */
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { randomBytes } from 'crypto';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const SCRIPT = path.join(REPO_ROOT, 'scripts', 'bundle-size-report.mjs');
const KB = 1024;

type Assets = Readonly<Record<string, number>>;

function makeDist(assets: Assets): string {
  const dist = mkdtempSync(path.join(tmpdir(), 'bundle-size-'));
  Object.entries(assets).forEach(([relative, bytes]) => {
    const file = path.join(dist, 'static', 'js', relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, randomBytes(bytes));
  });
  return dist;
}

function report(args: readonly string[], script = SCRIPT): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}

describe('bundle-size-report gzip budget gate', () => {
  it('passes and says so when every gzip budget holds', () => {
    const dist = makeDist({ 'index.1234abcd.js': 20 * KB, 'async/page.5678abcd.js': 10 * KB });

    const result = report(['--dir', dist]);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('<!-- bundle-size-report -->');
    expect(result.stdout).toContain('Gzip transfer sizes (no base build to diff).');
    expect(result.stdout).toContain('> All gzip budgets satisfied.');
    expect(result.stdout).toContain('**Initial entrypoint** (budget 161.1 KB)');
    expect(result.stdout).toContain('`index.js`');
    expect(result.stdout).toContain('| **Async chunks** (not in entrypoint) | | | |');
  });

  it('fails on an async chunk over the per-asset budget without charging the entrypoint', () => {
    const dist = makeDist({ 'index.1234abcd.js': 10 * KB, 'async/heavy.5678abcd.js': 140 * KB });

    const result = report(['--dir', dist]);

    expect(result.status).toBe(1);
    expect(result.stderr).toBe('bundle-size-report: 1 budget breach(es)\n');
    expect(result.stdout).toMatch(/> - Chunk heavy\.js 140\.\d KB gzip exceeds per-asset budget/);
    expect(result.stdout).not.toContain('Initial entrypoint 1');
    expect(result.stdout).toMatch(
      /\*\*Initial entrypoint\*\* \(budget 161\.1 KB\) \| [\d.]+ KB \| — \| \+[\d.]+ KB ✅/
    );
  });

  it('fails when the eager chunks together exceed the entrypoint budget', () => {
    const dist = makeDist({ 'index.1234abcd.js': 90 * KB, 'lib-react.5678abcd.js': 90 * KB });

    const result = report(['--dir', dist]);

    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(
      /> - Initial entrypoint 180\.\d KB gzip exceeds budget 161\.1 KB/
    );
    expect(result.stdout).toContain(' ❌ |');
  });

  it('diffs against a base build: new, removed and regrouped numeric chunks', () => {
    const base = makeDist({
      'index.1111aaaa.js': 20 * KB,
      'legacy.2222bbbb.js': 5 * KB,
      '17.3333cccc.js': 4 * KB,
    });
    const head = makeDist({
      'index.4444dddd.js': 20 * KB,
      'async/fresh.5555eeee.js': 6 * KB,
      'async/17.6666ffff.js': 4 * KB,
      '42.7777aaaa.js': 3 * KB,
    });

    const result = report(['--dir', head, '--base-dir', base]);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Gzip transfer sizes vs `main`.');
    expect(result.stdout).toContain('`fresh.js` 🆕');
    expect(result.stdout).toContain('`legacy.js` 🗑️');
    expect(result.stdout).toMatch(/_other eager chunks \(2\)_ \| 3\.\d KB \| 4\.\d KB \|/);
    expect(result.stdout).toContain('_other async chunks (1)_');
  });

  it('writes the Markdown and the JSON summary to the requested files', () => {
    const dist = makeDist({ 'index.1234abcd.js': 8 * KB });
    const out = path.join(dist, 'report.md');
    const json = path.join(dist, 'report.json');

    const result = report(['--dir', dist, '--out', out, '--json', json]);

    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
    expect(readFileSync(out, 'utf8')).toContain('## 📦 Bundle size report');
    const summary = JSON.parse(readFileSync(json, 'utf8')) as {
      entryGzip: number;
      totalGzip: number;
      breaches: string[];
    };
    expect(summary.entryGzip).toBe(summary.totalGzip);
    expect(summary.entryGzip).toBeGreaterThan(8 * KB);
    expect(summary.breaches).toEqual([]);
  });

  it('refuses to run without a dist directory or with no JS assets', () => {
    expect(report([]).stderr).toContain('--dir <distDir> is required');
    expect(report([]).status).not.toBe(0);

    const empty = mkdtempSync(path.join(tmpdir(), 'bundle-size-empty-'));
    const result = report(['--dir', empty]);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('no JS assets found under');
  });

  it('keeps the base size of a numeric chunk that left the entrypoint', () => {
    const base = makeDist({ 'index.1111aaaa.js': 20 * KB, '17.3333cccc.js': 4 * KB });
    const head = makeDist({ 'index.4444dddd.js': 20 * KB, 'async/17.6666ffff.js': 4 * KB });

    const { stdout } = report(['--dir', head, '--base-dir', base]);

    expect(stdout).toMatch(/_other eager chunks \(1\)_ \| 0\.0 KB \| 4\.\d KB \|/);
    expect(stdout).toMatch(/_other async chunks \(1\)_ \| 4\.\d KB \| — \|/);
  });

  it('fails when two assets share a name, so neither is dropped from the totals', () => {
    const dist = makeDist({ 'index.1234abcd.js': 8 * KB, 'async/index.5678abcd.js': 8 * KB });

    const result = report(['--dir', dist]);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('two JS assets share the name index.js');
  });

  it.each([
    { tail: ['--base-dir'], message: '--base-dir needs a value' },
    { tail: ['--base-dir', '--out', 'report.md'], message: '--base-dir needs a value' },
    { tail: ['--base', 'dist-base'], message: 'unknown option "--base"' },
  ])('rejects the malformed options $tail', ({ tail, message }) => {
    const dist = makeDist({ 'index.1234abcd.js': 8 * KB });

    const result = report(['--dir', dist, ...tail]);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(message);
  });

  it('fails closed when the gzip budget is missing from the policy file', () => {
    const sandbox = mkdtempSync(path.join(tmpdir(), 'bundle-size-policy-'));
    mkdirSync(path.join(sandbox, 'scripts'));
    mkdirSync(path.join(sandbox, 'config'));
    copyFileSync(SCRIPT, path.join(sandbox, 'scripts', 'bundle-size-report.mjs'));
    cpSync(
      path.join(REPO_ROOT, 'scripts', 'bundle-size'),
      path.join(sandbox, 'scripts', 'bundle-size'),
      { recursive: true }
    );
    writeFileSync(
      path.join(sandbox, 'config', 'performance-budget.json'),
      JSON.stringify({ gzip: { maxInitialEntrypointBytes: 165000 } })
    );
    const dist = makeDist({ 'index.1234abcd.js': 8 * KB });

    const result = report(['--dir', dist], path.join(sandbox, 'scripts', 'bundle-size-report.mjs'));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(
      '"gzip.maxAssetBytes" must be a positive number, got undefined'
    );
  });
});
