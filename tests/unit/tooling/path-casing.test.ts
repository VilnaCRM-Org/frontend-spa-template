// @jest-environment @stryker-mutator/jest-runner/jest-env/node

import fs from 'fs';
import path from 'path';

function normalizeDirName(name: string): string {
  return name.replace(/[-_]/g, '').toLowerCase();
}

function groupByNormalizedName(names: string[]): string[][] {
  const groups = new Map<string, string[]>();
  names.forEach((name) => {
    const key = normalizeDirName(name);
    groups.set(key, [...(groups.get(key) ?? []), name]);
  });
  return [...groups.values()];
}

function mixesCasings(names: string[]): boolean {
  return names.some((name) => name.includes('-')) && names.some((name) => /[A-Z]/.test(name));
}

function getDuplicatePathPairs(directory: string): string[] {
  const children = fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  const here = groupByNormalizedName(children)
    .filter((names) => names.length >= 2 && mixesCasings(names))
    .map((names) => `${directory}: ${names.sort().join(', ')}`);
  const below = children.flatMap((name) => getDuplicatePathPairs(path.join(directory, name)));

  return [...here, ...below].sort();
}

describe('path casing hygiene', () => {
  it('does not keep PascalCase directory aliases when a kebab-case path already exists', () => {
    expect(getDuplicatePathPairs(path.resolve(process.cwd(), 'src'))).toEqual([]);
  });
});
