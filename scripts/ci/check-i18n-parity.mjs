#!/usr/bin/env node
/**
 * Localization parity gate (issue #151).
 *
 * Fails CI on any localization drift, reporting every violation it finds:
 *
 *   1. locale-file completeness — every `i18n/` catalog folder holds exactly
 *      en.json + uk.json, each parseable as a JSON object, and the generated
 *      output directory holds nothing but the merged catalog.
 *   2. catalog health — en/uk expose the same keys inside each folder, every
 *      translation is usable text, and no two folders claim the same key.
 *   3. merged-catalog freshness — the committed src/i18n/localization.json is
 *      semantically identical to what LocalizationGenerator produces today, and
 *      its own en/uk key sets match.
 *   4. undefined keys — no t() call site, and no key held in a *Key-named
 *      binding, references a key absent from either locale.
 *
 * Usage:
 *   node scripts/ci/check-i18n-parity.mjs            verify only (exit 1 on drift)
 *   node scripts/ci/check-i18n-parity.mjs --write     regenerate the merged catalog
 *
 * I18N_SCAN_ROOT (default `src`) and I18N_OUTPUT_DIR (default `<scanRoot>/i18n`)
 * are resolved against process.cwd() so the gate can be driven against fixtures.
 */

import fs from 'node:fs';
import path from 'node:path';

import { checkKeyOwnership, checkKeyPrefixes } from './i18n-key-claims.mjs';
import { checkCallSites } from './i18n-parity/call-sites.mjs';
import { loadPolicy, markLazyCatalogs } from './i18n-parity/catalog-policy.mjs';
import {
  checkFolderParity,
  checkGeneratedDirsHoldOnlyOutput,
  checkValueQuality,
  readCatalogs,
} from './i18n-parity/catalogs.mjs';
import {
  CATALOG_DIR,
  leafKeys,
  MERGED_FILE,
  pluralFamilies,
  relative,
  REMEDY,
  REQUIRED_LOCALES,
} from './i18n-parity/format.mjs';
import {
  checkMergedFreshness,
  checkMergedLocaleParity,
  localeTranslation,
  readMerged,
  regenerateInMemory,
  writeMerged,
} from './i18n-parity/merged-catalog.mjs';

function usage() {
  return [
    'Usage: node scripts/ci/check-i18n-parity.mjs [--write]',
    '',
    '  (no flags)  verify locale parity read-only; exit 1 on any violation',
    `  --write     regenerate ${MERGED_FILE} from the per-folder catalogs, then verify`,
    '',
    'Env: I18N_SCAN_ROOT (default src), I18N_OUTPUT_DIR (default <scanRoot>/i18n),',
    '     I18N_CATALOG_POLICY (default config/i18n-catalog-policy.json)',
  ].join('\n');
}

function parseArgs(argv) {
  let write = false;
  for (const arg of argv) {
    if (arg !== '--write') return null;
    write = true;
  }
  return { write };
}

/** A gate that finds nothing to check must fail, never report a vacuous pass. */
function checkCoverageFloor(summary, scanRoot, violations) {
  if (summary.catalogs === 0) {
    violations.push(
      `[no-coverage] no ${CATALOG_DIR}/ catalog folder found under ${relative(scanRoot)} — ` +
        'the gate would pass without verifying anything'
    );
  }
  if (summary.keys === 0) {
    violations.push(
      '[no-coverage] the merged catalog defines no keys — the gate would pass without ' +
        'verifying anything'
    );
  }
}

function report(violations, summary) {
  if (violations.length === 0) {
    process.stdout.write(
      `check-i18n-parity: OK — ${summary.catalogs} catalog folder(s) (${summary.lazy} lazy), ` +
        `${summary.keys} merged key(s) per locale, ${summary.references} translation ` +
        `reference(s) verified across ${REQUIRED_LOCALES.join('/')}.\n`
    );
    return;
  }
  process.stderr.write(`check-i18n-parity: ${violations.length} violation(s) found.\n\n`);
  for (const violation of violations) process.stderr.write(`${violation}\n`);
  process.stderr.write(
    '\nFix the source catalogs (never widen the gate). Regenerate the merged ' +
      `catalog with: ${REMEDY}\n`
  );
  process.exitCode = 1;
}

function resolveScanRoot() {
  const scanRoot = path.resolve(process.cwd(), process.env.I18N_SCAN_ROOT || 'src');
  if (!fs.existsSync(scanRoot)) return { error: `scan root not found: ${scanRoot}` };
  if (!fs.statSync(scanRoot).isDirectory()) {
    return { error: `scan root is not a directory: ${scanRoot}` };
  }
  const canonicalOutput = path.join(scanRoot, CATALOG_DIR);
  const outputDir = process.env.I18N_OUTPUT_DIR
    ? path.resolve(process.cwd(), process.env.I18N_OUTPUT_DIR)
    : canonicalOutput;
  // The canonical directory is generator output whether or not it is the configured target, so
  // an overridden I18N_OUTPUT_DIR must not turn src/i18n into a discovered source catalog.
  const generatedDirs = new Set([path.resolve(outputDir), path.resolve(canonicalOutput)]);
  return { scanRoot, outputDir, generatedDirs, mergedPath: path.join(outputDir, MERGED_FILE) };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args) {
    process.stderr.write(`${usage()}\n`);
    process.exitCode = 2;
    return;
  }

  const roots = resolveScanRoot();
  const policy = roots.error ? roots : loadPolicy();
  if (policy.error) {
    process.stderr.write(`check-i18n-parity: ${policy.error}\n`);
    process.exitCode = 1;
    return;
  }
  const { scanRoot, generatedDirs, mergedPath } = roots;

  const violations = [];
  const catalogs = markLazyCatalogs(
    readCatalogs(scanRoot, generatedDirs, violations),
    policy,
    scanRoot,
    violations
  );
  checkGeneratedDirsHoldOnlyOutput(generatedDirs, violations);
  checkFolderParity(catalogs, violations);
  checkValueQuality(catalogs, violations);
  const claims = { locales: REQUIRED_LOCALES, leafKeys, relative };
  checkKeyOwnership(catalogs, violations, claims);
  if (checkKeyPrefixes(catalogs, violations, claims) > 0) {
    report(violations);
    return;
  }

  const regenerated = regenerateInMemory(
    scanRoot,
    policy.lazyCatalogs.map((entry) => entry.catalog)
  );
  // Before any write: a scan that found no catalogs or keys merges to an empty object, and writing
  // that would erase the committed file.
  const coverage = {
    catalogs: catalogs.length,
    keys: pluralFamilies(localeTranslation(regenerated, REQUIRED_LOCALES[0]) ?? {}).size,
  };
  checkCoverageFloor(coverage, scanRoot, violations);
  if (args.write) {
    // Writing a catalog built from unhealthy sources would commit the damage — an unparseable
    // locale file merges as an absent locale, silently stripping it from the committed file.
    if (violations.length > 0) {
      process.stderr.write(
        `check-i18n-parity: refusing to write ${relative(mergedPath)} — ` +
          'fix the catalog violations below first.\n\n'
      );
    } else {
      writeMerged(mergedPath, regenerated);
      process.stdout.write(
        `check-i18n-parity: wrote ${relative(mergedPath)} from ` +
          `${catalogs.length} catalog folder(s).\n`
      );
    }
  } else {
    const committed = readMerged(mergedPath, violations);
    if (committed) {
      checkMergedFreshness(regenerated, committed, mergedPath, violations);
      checkMergedLocaleParity(committed, violations);
    }
  }

  // Call sites resolve against the catalogs, not the committed merge: a developer who edited
  // both locales but has not regenerated yet gets the staleness report, not a phantom
  // undefined-key report naming locales that do define the key.
  const references = checkCallSites(scanRoot, regenerated, catalogs, policy.file, violations);
  const lazy = catalogs.filter((catalog) => catalog.lazy).length;
  report(violations, { ...coverage, lazy, references });
}

main();
