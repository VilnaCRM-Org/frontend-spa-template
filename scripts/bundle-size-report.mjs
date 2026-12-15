#!/usr/bin/env node
/**
 * Bundle-size report + gzip budget gate (issue #117).
 *
 * Computes gzip transfer sizes for the built JS assets, compares a head build
 * against an optional base build, and enforces the gzip budgets declared in
 * config/performance-budget.json (the single source of truth). Emits a sticky
 * Markdown comment body and exits non-zero when a gzip budget is breached.
 *
 * Usage:
 *   node scripts/bundle-size-report.mjs --dir <headDist> [--base-dir <baseDist>] \
 *        [--out <markdownFile>] [--json <jsonFile>]
 *
 * "Initial entrypoint" = eager JS emitted directly under <dist>/static/js
 * (async route/vendor chunks live under <dist>/static/js/async and never count
 * toward the entrypoint budget). Chunk identity across builds is by content
 * hash-stripped name; numeric-only chunk ids are aggregated because Rspack may
 * renumber them, while named chunks (index, lib-*, and webpackChunkName routes)
 * are matched individually.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { collectAssets, sumGzip } from './bundle-size/assets.mjs';
import { kb, renderMarkdown } from './bundle-size/markdown.mjs';
import buildRows from './bundle-size/rows.mjs';

const scriptDir = dirname(fileURLToPath(import.meta.url));

const budget = JSON.parse(
  readFileSync(resolve(scriptDir, '..', 'config', 'performance-budget.json'), 'utf8')
);

// Fail closed, mirroring rsbuild.config.ts's raw-budget guard: an absent or malformed gzip
// limit would compare against `undefined` (never breaching) and render `NaN KB`, turning the
// gate green while enforcing nothing.
function requireBudget(value, key) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(
      `config/performance-budget.json: "${key}" must be a positive number, got ${String(value)}. ` +
        'Refusing to report an unenforced size budget.'
    );
  }
  return value;
}

const gzipBudget = {
  maxInitialEntrypointBytes: requireBudget(
    budget.gzip?.maxInitialEntrypointBytes,
    'gzip.maxInitialEntrypointBytes'
  ),
  maxAssetBytes: requireBudget(budget.gzip?.maxAssetBytes, 'gzip.maxAssetBytes'),
};

const OPTIONS = new Map([
  ['--dir', 'dir'],
  ['--base-dir', 'baseDir'],
  ['--out', 'out'],
  ['--json', 'json'],
]);

function parseArgs(argv) {
  const args = { dir: null, baseDir: null, out: null, json: null };
  for (let i = 0; i < argv.length; i += 2) {
    const [option, value] = argv.slice(i, i + 2);
    const key = OPTIONS.get(option);
    if (!key) throw new Error(`bundle-size-report: unknown option "${option}"`);
    if (!value || value.startsWith('--')) {
      throw new Error(`bundle-size-report: ${option} needs a value`);
    }
    args[key] = value;
  }
  if (!args.dir) throw new Error('bundle-size-report: --dir <distDir> is required');
  return args;
}

function evaluateBudgets(head) {
  const entryGzip = sumGzip(head, (a) => a.eager);
  const breaches = [];
  if (entryGzip > gzipBudget.maxInitialEntrypointBytes) {
    breaches.push(
      `Initial entrypoint ${kb(entryGzip)} gzip exceeds budget ` +
        `${kb(gzipBudget.maxInitialEntrypointBytes)}`
    );
  }
  for (const asset of head.values()) {
    if (asset.gzip > gzipBudget.maxAssetBytes) {
      breaches.push(
        `Chunk ${asset.name} ${kb(asset.gzip)} gzip exceeds per-asset budget ` +
          `${kb(gzipBudget.maxAssetBytes)}`
      );
    }
  }
  return { entryGzip, totalGzip: sumGzip(head, () => true), breaches };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const headAssets = collectAssets(args.dir);
  if (headAssets.size === 0) {
    throw new Error(`bundle-size-report: no JS assets found under ${args.dir}/static/js`);
  }
  const baseAssets = args.baseDir ? collectAssets(args.baseDir) : new Map();
  const hasBase = baseAssets.size > 0;

  const head = evaluateBudgets(headAssets);
  const base = hasBase ? evaluateBudgets(baseAssets) : null;
  const rows = buildRows(headAssets, baseAssets);
  const markdown = renderMarkdown({ rows, head, base, budgets: gzipBudget, hasBase });

  if (args.out) writeFileSync(args.out, `${markdown}\n`);
  else process.stdout.write(`${markdown}\n`);
  if (args.json) {
    writeFileSync(
      args.json,
      `${JSON.stringify({ entryGzip: head.entryGzip, totalGzip: head.totalGzip, breaches: head.breaches }, null, 2)}\n`
    );
  }

  if (head.breaches.length > 0) {
    process.stderr.write(`bundle-size-report: ${head.breaches.length} budget breach(es)\n`);
    process.exitCode = 1;
  }
}

main();
