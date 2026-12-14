import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const SOURCE_EXTENSION = /\.(?:[cm]?[jt]sx?)$/;
const NOT_A_HELPER = [
  /\.(?:test|spec)\.[cm]?[jt]sx?$/,
  /\.d\.ts$/,
  /(?:^|\/)(?:__mocks__|__fixtures__|fixtures|types)\//,
  /\.fixture\.[cm]?[jt]sx?$/,
  /(?:^|\/)setup\.ts$/,
];
const CORPUS_ROOTS = ['src', 'tests', 'scripts', '.storybook', 'config', 'docs', 'lighthouse'];
const ROOT_CORPUS_FILE = /\.(?:[cm]?[jt]sx?|md|json)$/;
const SKIPPED_DIRECTORIES = new Set(['node_modules', '.git', 'coverage', 'dist']);

const walk = (directory: string): string[] =>
  readdirSync(path.join(ROOT, directory)).flatMap((entry) => {
    const relative = path.posix.join(directory, entry);
    if (SKIPPED_DIRECTORIES.has(entry)) return [];
    return statSync(path.join(ROOT, relative)).isDirectory() ? walk(relative) : [relative];
  });

const rootFiles = readdirSync(ROOT).filter(
  (entry) => ROOT_CORPUS_FILE.test(entry) && statSync(path.join(ROOT, entry)).isFile()
);
const corpus = new Map(
  [...CORPUS_ROOTS.flatMap(walk), ...rootFiles]
    .filter((file) => ROOT_CORPUS_FILE.test(file))
    .map((file) => [file, readFileSync(path.join(ROOT, file), 'utf8')] as const)
);

const helpers = walk('tests').filter(
  (file) => SOURCE_EXTENSION.test(file) && NOT_A_HELPER.every((pattern) => !pattern.test(file))
);

const othersThan = (file: string): string[] =>
  [...corpus].filter(([other]) => other !== file).map(([, text]) => text);

const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const moduleName = (file: string): string =>
  path.posix.basename(file).replace(SOURCE_EXTENSION, '');

const isImported = (file: string): boolean => {
  const name = escape(moduleName(file));
  const specifier = new RegExp(`['"\`](?:[^'"\`\\n]*/)?${name}(?:\\.[cm]?[jt]sx?)?['"\`]`);
  const directoryIndex = moduleName(file) === 'index';
  const directory = escape(path.posix.basename(path.posix.dirname(file)));
  const indexSpecifier = new RegExp(`['"\`][^'"\`\\n]*/${directory}['"\`]`);
  return othersThan(file).some(
    (text) => specifier.test(text) || (directoryIndex && indexSpecifier.test(text))
  );
};

const exportedValues = (file: string): string[] =>
  [
    ...readFileSync(path.join(ROOT, file), 'utf8').matchAll(
      /^export (?:async )?(?:function\*?|const|let|class) (\w+)/gm
    ),
  ].map((match) => match[1] as string);

const unreferencedExports = (file: string): string[] => {
  const others = othersThan(file);
  return exportedValues(file).filter(
    (name) => !others.some((text) => new RegExp(`\\b${escape(name)}\\b`).test(text))
  );
};

describe('test helpers are live', () => {
  it('finds helper modules to check, so the guard cannot pass vacuously', () => {
    expect(helpers.length).toBeGreaterThan(20);
    expect(helpers).toContain('tests/utils/assert-result.ts');
  });

  it('imports every helper module under tests/ from somewhere', () => {
    expect(helpers.filter((file) => !isImported(file))).toEqual([]);
  });

  it('references every exported helper value outside its own module', () => {
    const unused = helpers.flatMap((file) =>
      unreferencedExports(file).map((name) => `${file}: ${name}`)
    );

    expect(unused).toEqual([]);
  });
});
