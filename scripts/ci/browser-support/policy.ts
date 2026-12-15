import { readFileSync } from 'node:fs';

import type { BrowserFamilyPolicy, BrowserSupportPolicy } from './types';

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

/** Mirrors the `floor` pattern in config/browser-support.schema.json. */
const FLOOR = /^\d+(?:\.\d+)*$/;

const isVersion = (value: unknown): boolean => typeof value === 'string' && FLOOR.test(value);

const isFamilyPolicy = (value: unknown): value is BrowserFamilyPolicy => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  if (!isNonEmptyString(candidate.label)) {
    return false;
  }
  return 'floor' in candidate
    ? isVersion(candidate.floor) && !('trackLatest' in candidate)
    : candidate.trackLatest === true;
};

/**
 * Mirrors `properties.polyfill.enum` in config/browser-support.schema.json, which is the source
 * of truth `rsbuild.config.ts` reads at build time. A unit test pins this list to that enum, so
 * the two cannot drift apart silently.
 */
export const POLYFILL_MODES = ['off', 'usage', 'entry'] as const;

const isPolyfillMode = (value: unknown): value is BrowserSupportPolicy['polyfill'] =>
  (POLYFILL_MODES as readonly unknown[]).includes(value);

const scalarFailure = ({
  polyfill,
  baseline,
  readmeSection,
}: Record<string, unknown>): string | null => {
  if (!isPolyfillMode(polyfill)) {
    return `"polyfill" must be one of ${POLYFILL_MODES.map((mode) => `"${mode}"`).join(', ')}`;
  }
  if (!isNonEmptyString(baseline)) {
    return '"baseline" must be a non-empty string';
  }
  return isNonEmptyString(readmeSection) ? null : '"readmeSection" must be a non-empty string';
};

const queriesFailure = (queries: unknown): string | null => {
  if (!Array.isArray(queries) || queries.length === 0) {
    return '"queries" must be a non-empty array';
  }
  return queries.every(isNonEmptyString) ? null : '"queries" must contain only non-empty strings';
};

const familiesFailure = (families: unknown): string | null => {
  if (typeof families !== 'object' || families === null) {
    return '"families" must be an object';
  }

  const entries = Object.entries(families as Record<string, unknown>);
  if (entries.length === 0) {
    return '"families" must declare at least one browser';
  }

  const invalid = entries.filter(([, value]) => !isFamilyPolicy(value)).map(([family]) => family);
  return invalid.length === 0
    ? null
    : `families [${invalid.join(', ')}] must each declare a label and exactly one of ` +
        '"floor" or "trackLatest"';
};

/** First failing rule, or null when the shape is sound. */
const shapeFailure = (candidate: Record<string, unknown>): string | null =>
  scalarFailure(candidate) ??
  queriesFailure(candidate.queries) ??
  familiesFailure(candidate.families);

/**
 * Fail fast rather than let a malformed policy silently disable the gate — an unreadable
 * matrix would leave the declared browser range unenforced (issue #153).
 */
export const parsePolicy = (raw: unknown, source: string): BrowserSupportPolicy => {
  const reject = (reason: string): never => {
    throw new Error(`${source}: ${reason}. Refusing to run with an unenforced browser matrix.`);
  };

  if (typeof raw !== 'object' || raw === null) {
    return reject('policy must be a JSON object');
  }

  const candidate = raw as Record<string, unknown>;
  const failure = shapeFailure(candidate);
  if (failure !== null) {
    return reject(failure);
  }

  return candidate as unknown as BrowserSupportPolicy;
};

export const readJson = (path: string): unknown => {
  const raw = readFileSync(path, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`${path} is not valid JSON: ${String(error)}`, { cause: error });
  }
};

// Every entry must already be a string: `String(["chrome >= 111"])` would coerce a nested
// array into a query that compares equal to the policy while meaning something else.
export const readDeclaredQueries = (path: string): string[] => {
  const manifest = readJson(path) as { browserslist?: { production?: unknown } };
  const declared = manifest.browserslist?.production;

  if (!Array.isArray(declared) || !declared.every((query) => typeof query === 'string')) {
    throw new Error(
      `${path}: "browserslist.production" must be an array of strings. ` +
        'Refusing to run with an undeclared browser matrix.'
    );
  }

  return declared;
};
