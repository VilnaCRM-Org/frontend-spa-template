import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { parseCatalogFile } from './catalogs.mjs';
import {
  CATALOG_DIR,
  describeKeys,
  describeParityDrift,
  flattenLeaves,
  isPlainObject,
  MERGED_FILE,
  relative,
  REMEDY,
  REQUIRED_LOCALES,
} from './format.mjs';

const requireCjs = createRequire(import.meta.url);

const LocalizationGenerator = requireCjs('../../localization-generator.js');

const catalogMerger = new LocalizationGenerator();

/** LocalizationGenerator warns about gaps Check 1 already reports authoritatively. */
function silenceWarnings(run) {
  const original = console.warn;
  console.warn = () => {};
  try {
    return run();
  } finally {
    console.warn = original;
  }
}

/**
 * generateLocalizationFile() always writes its result, so both modes aim it at a throwaway
 * directory: verification never touches the working tree, and --write goes through
 * writeMerged() so the committed file matches the repository's Prettier gate.
 */
export function regenerateInMemory(scanRoot, lazyCatalogs) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-parity-'));
  try {
    const generator = new LocalizationGenerator({
      i18nFolderName: CATALOG_DIR,
      modulesPath: scanRoot,
      localizationFile: MERGED_FILE,
      outputPath: path.relative(process.cwd(), temp),
      requiredLocales: REQUIRED_LOCALES,
      lazyCatalogs,
    });
    const result = silenceWarnings(() => generator.generateLocalizationFile());
    return result ? result.localizationObj : {};
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

// The trailing newline is required: src/i18n/localization.json is covered by make lint-prettier,
// and JSON.stringify alone would leave the file that gate reports as unformatted.
export function writeMerged(mergedPath, merged) {
  fs.mkdirSync(path.dirname(mergedPath), { recursive: true });
  fs.writeFileSync(mergedPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
}

export function readMerged(mergedPath, violations) {
  if (!fs.existsSync(mergedPath)) {
    violations.push(`[merged-catalog] ${relative(mergedPath)} is missing — run ${REMEDY}`);
    return null;
  }
  return parseCatalogFile(mergedPath, violations, '[merged-catalog]');
}

/** Check 3a: the committed merged catalog matches a fresh regeneration, key order aside. */
export function checkMergedFreshness(expected, actual, mergedPath, violations) {
  const wanted = flattenLeaves(expected, '', new Map());
  const found = flattenLeaves(actual, '', new Map());
  const missing = [];
  const mismatched = [];
  for (const [key, value] of wanted) {
    if (!found.has(key)) missing.push(key);
    else if (JSON.stringify(found.get(key)) !== JSON.stringify(value)) mismatched.push(key);
  }
  const surplus = [...found.keys()].filter((key) => !wanted.has(key));
  if (missing.length === 0 && surplus.length === 0 && mismatched.length === 0) return;
  const parts = [`[merged-catalog] ${relative(mergedPath)} is stale — regenerate with ${REMEDY}`];
  if (missing.length > 0) parts.push(describeKeys('  missing from the committed catalog', missing));
  if (surplus.length > 0) parts.push(describeKeys('  no longer produced by any catalog', surplus));
  if (mismatched.length > 0) parts.push(describeKeys('  value differs', mismatched));
  violations.push(parts.join('\n'));
}

export function localeTranslation(catalog, locale) {
  const entry = catalog[locale];
  return isPlainObject(entry) && isPlainObject(entry.translation) ? entry.translation : null;
}

/** Check 3b: the merged catalog itself exposes the same keys for every locale. */
export function checkMergedLocaleParity(catalog, violations) {
  const [primary, secondary] = REQUIRED_LOCALES;
  const left = localeTranslation(catalog, primary);
  const right = localeTranslation(catalog, secondary);
  for (const [locale, translation] of [
    [primary, left],
    [secondary, right],
  ]) {
    if (!translation) {
      violations.push(`[merged-parity] merged catalog has no "${locale}.translation" object`);
    }
  }
  if (!left || !right) return;
  const drift = describeParityDrift(
    { name: primary, keys: left },
    { name: secondary, keys: right }
  );
  if (drift.length === 0) return;
  violations.push(['[merged-parity] merged catalog en/uk key sets differ', ...drift].join('\n'));
}

export function translationsWith(merged, lazyCatalogs) {
  return new Map(
    REQUIRED_LOCALES.map((locale) => [
      locale,
      lazyCatalogs.reduce(
        (translation, catalog) => catalogMerger.deepMerge(translation, catalog.locales[locale]),
        structuredClone(localeTranslation(merged, locale) ?? {})
      ),
    ])
  );
}
