import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import exportedValues from '@tests/utils/module-usage/exported-values';
import { ALL_NAMES } from '@tests/utils/module-usage/module-reference';
import { type Edge, edgesOf } from '@tests/utils/module-usage/module-references';
import { resolveSpecifier, ROOT } from '@tests/utils/module-usage/resolve-specifier';

const CODE_FILE = /\.(?:[cm]?[jt]sx?)$/;
const NOT_A_HELPER = [
  /\.(?:test|spec)\.[cm]?[jt]sx?$/,
  /\.d\.ts$/,
  /(?:^|\/)(?:__mocks__|__fixtures__|fixtures|types)\//,
  /\.fixture\.[cm]?[jt]sx?$/,
  /(?:^|\/)setup\.ts$/,
];
const CORPUS_ROOTS = ['src', 'tests', 'scripts', '.storybook', 'config', 'lighthouse'];
const SKIPPED_DIRECTORIES = new Set(['node_modules', '.git', 'coverage', 'dist']);

interface RuntimeEntry {
  file: string;
  via: string;
  evidence: string;
}

const RUNTIME_ENTRIES: readonly RuntimeEntry[] = [
  { file: '.storybook/main.ts', via: 'Makefile', evidence: '$(BUNX) storybook build' },
  { file: '.storybook/preview.tsx', via: 'Makefile', evidence: '$(BUNX) storybook dev' },
  {
    file: '.storybook/svg-url-loader.cjs',
    via: '.storybook/main.ts',
    evidence: "path.resolve(import.meta.dirname, 'svg-url-loader.cjs')",
  },
  { file: 'tests/load/homepage.js', via: 'Makefile', evidence: '/loadTests/homepage.js' },
  { file: 'tests/load/error-pages.js', via: 'Makefile', evidence: '/loadTests/error-pages.js' },
  {
    file: 'tests/memory-leak/utils/scenario-worker.js',
    via: 'tests/memory-leak/run-memlab-tests.js',
    evidence: "path.join(__dirname, 'utils', 'scenario-worker.js')",
  },
];
const DISCOVERED_DIRECTORIES: readonly RuntimeEntry[] = [
  {
    file: 'tests/memory-leak/tests/',
    via: 'tests/memory-leak/run-memlab-tests.js',
    evidence: "path.join(memoryLeakDir, 'tests')",
  },
];

const isRuntimeEntry = (file: string): boolean =>
  RUNTIME_ENTRIES.some((entry) => entry.file === file) ||
  DISCOVERED_DIRECTORIES.some((entry) => file.startsWith(entry.file));

const walk = (directory: string): string[] =>
  readdirSync(path.join(ROOT, directory)).flatMap((entry) => {
    const relative = path.posix.join(directory, entry);
    if (SKIPPED_DIRECTORIES.has(entry)) return [];
    return statSync(path.join(ROOT, relative)).isDirectory() ? walk(relative) : [relative];
  });

const rootFiles = readdirSync(ROOT).filter(
  (entry) => CODE_FILE.test(entry) && statSync(path.join(ROOT, entry)).isFile()
);
const SELF = 'tests/unit/tooling/test-helper-usage.test.ts';
const codeFiles = [...CORPUS_ROOTS.flatMap(walk), ...rootFiles].filter(
  (file) => CODE_FILE.test(file) && file !== SELF
);

const helpers = [...walk('tests'), ...walk('.storybook')].filter(
  (file) =>
    CODE_FILE.test(file) &&
    NOT_A_HELPER.every((pattern) => !pattern.test(file)) &&
    !isRuntimeEntry(file)
);

const usage = new Map<string, Set<string>>();
const markUsed = (target: string, names: Iterable<string>): boolean => {
  const used = usage.get(target) ?? new Set<string>();
  const before = used.size;
  [...names].forEach((name) => used.add(name));
  usage.set(target, used);
  return used.size !== before;
};
const allEdges = codeFiles.flatMap(edgesOf);
const starForwards = allEdges.filter(
  (edge): edge is Edge & { forwardedBy: string } => edge.forwardedBy !== undefined
);
allEdges.forEach(({ target, names }) => markUsed(target, names));

const forwardStarUsage = (): void => {
  let changed = true;
  while (changed) {
    changed = starForwards
      .map(({ target, forwardedBy }) => {
        const barrelUsage = usage.get(forwardedBy) ?? new Set<string>();
        const own = new Set(exportedValues(forwardedBy));
        return markUsed(
          target,
          [...barrelUsage].filter((name) => name !== 'default' && !own.has(name))
        );
      })
      .some(Boolean);
  }
};
forwardStarUsage();

const unreferencedExports = (file: string): string[] => {
  const used = usage.get(file) ?? new Set<string>();
  if (used.has(ALL_NAMES)) return [];
  return exportedValues(file).filter((name) => !used.has(name));
};

describe('test helpers are live', () => {
  it('finds helper modules to check, so the guard cannot pass vacuously', () => {
    expect(helpers.length).toBeGreaterThan(20);
    expect(helpers).toContain('tests/utils/assert-result.ts');
  });

  it('counts only resolved edges, never a bare name in prose', () => {
    expect(resolveSpecifier('tests/unit/a.test.ts', 'assert-result')).toBeUndefined();
    expect(resolveSpecifier('tests/unit/a.test.ts', '@tests/utils/assert-result')).toBe(
      'tests/utils/assert-result.ts'
    );
    expect(usage.has('tests/utils/assert-result.ts')).toBe(true);
  });

  it('credits a name re-exported through export * only when an importer takes it', () => {
    expect(usage.get('tests/builders/primitives.ts')?.has(ALL_NAMES)).toBe(false);
    expect(usage.get('tests/builders/primitives.ts')?.has('buildToken')).toBe(true);
  });

  it('checks the Storybook helpers as well as the ones under tests/', () => {
    expect(helpers).toContain('.storybook/story-callbacks.ts');
    expect(helpers).not.toContain('.storybook/main.ts');
  });

  it('reads default exports and re-exports as exported values', () => {
    expect(exportedValues('tests/e2e/mobile/utils/layout.ts')).toEqual(['default']);
  });

  it.each([...RUNTIME_ENTRIES, ...DISCOVERED_DIRECTORIES])(
    'keeps the runtime entry $file loaded by $via',
    ({ file, via, evidence }) => {
      expect(existsSync(path.join(ROOT, file))).toBe(true);
      expect(readFileSync(path.join(ROOT, via), 'utf8')).toContain(evidence);
    }
  );

  it('reaches every helper module through an import or a configured path', () => {
    expect(helpers.filter((file) => !usage.has(file))).toEqual([]);
  });

  it('uses every exported helper value, defaults and re-exports included, elsewhere', () => {
    const unused = helpers.flatMap((file) =>
      unreferencedExports(file).map((name) => `${file}: ${name}`)
    );

    expect(unused).toEqual([]);
  });
});
