import path from 'node:path';

import { pluralFamily } from '../i18n-key-scan.mjs';

export const REQUIRED_LOCALES = ['en', 'uk'];

export const CATALOG_DIR = 'i18n';

export const MERGED_FILE = 'localization.json';

export const REMEDY = 'node scripts/ci/check-i18n-parity.mjs --write';

const REPORT_LIMIT = 20;

export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function flattenLeaves(value, prefix, into) {
  for (const [key, child] of Object.entries(value)) {
    const dotted = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(child)) flattenLeaves(child, dotted, into);
    else into.set(dotted, child);
  }
  return into;
}

export function leafKeys(value) {
  return new Set(flattenLeaves(value, '', new Map()).keys());
}

export function pluralFamilies(value) {
  return new Set([...leafKeys(value)].map(pluralFamily));
}

function formatKeys(keys) {
  const lines = keys.slice(0, REPORT_LIMIT).map((key) => `    - ${key}`);
  if (keys.length > REPORT_LIMIT) {
    lines.push(`    … ${keys.length - REPORT_LIMIT} more suppressed`);
  }
  return lines.join('\n');
}

export function describeKeys(label, keys) {
  return `${label} (${keys.length}):\n${formatKeys(keys.slice().sort())}`;
}

export function relative(target) {
  const rel = path.relative(process.cwd(), target);
  if (rel === '') return '.';
  return rel.startsWith('..') ? target : rel;
}

/** One violation line per direction in which two locales' key sets differ; empty when equal. */
export function describeParityDrift(left, right) {
  const leftKeys = pluralFamilies(left.keys);
  const rightKeys = pluralFamilies(right.keys);
  const onlyLeft = [...leftKeys].filter((key) => !rightKeys.has(key));
  const onlyRight = [...rightKeys].filter((key) => !leftKeys.has(key));
  return [
    { missingFrom: right.name, keys: onlyLeft },
    { missingFrom: left.name, keys: onlyRight },
  ]
    .filter(({ keys }) => keys.length > 0)
    .map(({ missingFrom, keys }) => describeKeys(`  missing from ${missingFrom}`, keys));
}
