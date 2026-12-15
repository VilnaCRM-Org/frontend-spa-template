import fs from 'node:fs';
import path from 'node:path';

import { findDuplicateKeys } from '../json-duplicate-keys.mjs';

import {
  CATALOG_DIR,
  describeKeys,
  describeParityDrift,
  flattenLeaves,
  isPlainObject,
  MERGED_FILE,
  relative,
  REQUIRED_LOCALES,
} from './format.mjs';

function findCatalogDirs(dir, generatedDirs, found) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (generatedDirs.has(path.resolve(full))) continue;
    if (entry.name === CATALOG_DIR) found.push(full);
    else findCatalogDirs(full, generatedDirs, found);
  }
  return found;
}

/**
 * JSON.parse keeps the last of two identical keys and reports nothing, so a repeated key
 * silently discards a translation. Returns null when the file cannot be trusted.
 */
export function parseCatalogFile(file, violations, label = '[locale-files]') {
  const raw = fs.readFileSync(file, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    violations.push(`${label} ${relative(file)}: invalid JSON — ${error.message}`);
    return null;
  }
  if (!isPlainObject(parsed)) {
    violations.push(`${label} ${relative(file)}: must contain a JSON object`);
    return null;
  }
  const duplicates = findDuplicateKeys(raw);
  if (duplicates.length > 0) {
    violations.push(
      describeKeys(
        `${label} ${relative(file)}: keys are defined twice, so one translation is ` +
          'silently discarded',
        duplicates
      )
    );
    return null;
  }
  return parsed;
}

function readCatalogLocales(dir, jsonFiles, violations) {
  const locales = {};
  for (const name of jsonFiles) {
    const file = path.join(dir, name);
    const parsed = parseCatalogFile(file, violations);
    if (parsed) locales[path.basename(name, '.json')] = parsed;
  }
  return locales;
}

/** Check 1: every catalog folder holds exactly the required, parseable locales. */
export function readCatalogs(scanRoot, generatedDirs, violations) {
  const dirs = findCatalogDirs(scanRoot, generatedDirs, []).sort();
  return dirs.map((dir) => {
    const jsonFiles = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => entry.name)
      .sort();
    const missing = REQUIRED_LOCALES.filter((locale) => !jsonFiles.includes(`${locale}.json`));
    const extra = jsonFiles.filter(
      (name) => !REQUIRED_LOCALES.includes(path.basename(name, '.json'))
    );
    if (missing.length > 0) {
      const names = missing.map((locale) => `${locale}.json`).join(', ');
      violations.push(`[locale-files] ${relative(dir)}: missing required locale file(s) ${names}`);
    }
    if (extra.length > 0) {
      violations.push(
        `[locale-files] ${relative(dir)}: unexpected file(s) ${extra.join(', ')} — only ` +
          `${REQUIRED_LOCALES.map((locale) => `${locale}.json`).join(', ')} may live in a catalog`
      );
    }
    return { dir, locales: readCatalogLocales(dir, jsonFiles, violations) };
  });
}

/**
 * Check 1b: a generated catalog directory is output only, never a source catalog. Every generated
 * directory is checked, not just the configured one: LocalizationGenerator still merges any
 * locale file it finds in the canonical directory, so a stray there would reach the merged
 * catalog unvalidated even when I18N_OUTPUT_DIR points somewhere else.
 */
export function checkGeneratedDirsHoldOnlyOutput(generatedDirs, violations) {
  for (const dir of [...generatedDirs].sort()) {
    if (!fs.existsSync(dir)) continue;
    const strays = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => !(entry.isFile() && entry.name === MERGED_FILE))
      .map((entry) => entry.name)
      .sort();
    if (strays.length === 0) continue;
    violations.push(
      `[output-dir] ${relative(dir)} may hold only ${MERGED_FILE}, found ` +
        `${strays.join(', ')} — move source translations into a feature ${CATALOG_DIR}/ folder`
    );
  }
}

/** Check 2: en.json and uk.json agree on the key set, folder by folder. */
export function checkFolderParity(catalogs, violations) {
  const [primary, secondary] = REQUIRED_LOCALES;
  for (const catalog of catalogs) {
    const left = catalog.locales[primary];
    const right = catalog.locales[secondary];
    if (!left || !right) continue;
    const drift = describeParityDrift(
      { name: `${primary}.json`, keys: left },
      { name: `${secondary}.json`, keys: right }
    );
    if (drift.length === 0) continue;
    violations.push(
      [`[folder-parity] ${relative(catalog.dir)}: en/uk key sets differ`, ...drift].join('\n')
    );
  }
}

/** Check 2b: every translation resolves to a non-empty string, in every locale. */
export function checkValueQuality(catalogs, violations) {
  for (const catalog of catalogs) {
    for (const locale of REQUIRED_LOCALES) {
      const translation = catalog.locales[locale];
      if (!translation) continue;
      const blank = [...flattenLeaves(translation, '', new Map())]
        .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
        .map(([key]) => key);
      if (blank.length === 0) continue;
      const file = relative(path.join(catalog.dir, `${locale}.json`));
      violations.push(describeKeys(`[locale-values] ${file}: keys hold no usable text`, blank));
    }
  }
}
