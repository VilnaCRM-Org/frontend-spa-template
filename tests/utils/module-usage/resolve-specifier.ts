import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

export const ROOT = process.cwd();

const RESOLVE_SUFFIXES = [
  '',
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '/index.ts',
  '/index.tsx',
  '/index.js',
];
const ALIASES: readonly (readonly [string, string])[] = [
  ['@tests/', 'tests/'],
  ['@stories/', '.storybook/'],
  ['@/', 'src/'],
  ['<rootDir>/', ''],
];

const isFile = (candidate: string): boolean => {
  const absolute = path.join(ROOT, candidate);
  return existsSync(absolute) && statSync(absolute).isFile();
};

const basePath = (from: string, specifier: string): string | undefined => {
  const alias = ALIASES.find(([prefix]) => specifier.startsWith(prefix));
  if (alias) return alias[1] + specifier.slice(alias[0].length);
  if (specifier.startsWith('.')) return path.posix.join(path.posix.dirname(from), specifier);
  return specifier.startsWith('tests/') ? specifier : undefined;
};

export const resolveSpecifier = (from: string, specifier: string): string | undefined => {
  const base = basePath(from, specifier);
  if (base === undefined) return undefined;
  const normalized = path.posix.normalize(base);
  return [normalized, normalized.replace(/\.[cm]?js$/, '')]
    .flatMap((candidate) => RESOLVE_SUFFIXES.map((suffix) => candidate + suffix))
    .find(isFile);
};
