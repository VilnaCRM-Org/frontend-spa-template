// scripts/ci/oxlint-sandbox.mjs
//
// Runs the real Oxlint binary over in-memory snippets, so a gate test proves a rule fires instead
// of proving that a config file mentions it. Oxlint has no Node linting API: every snippet is
// written to a throwaway project under the OS temp directory, at the repository-relative path
// whose overrides it must resolve.
//
// As a command it reads `{ "fixtures": [...] }` or `{ "snippets": [...] }` from stdin and prints
// one message list per entry, which is how the CommonJS Jest suites call it.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OXLINT = path.join(REPO_ROOT, 'node_modules', 'oxlint', 'bin', 'oxlint');
const COPIED = [
  'oxlint.config.mts',
  'config',
  'package.json',
  'tsconfig.json',
  'tsconfig.paths.json',
];
const SANDBOX_CONFIG = 'sandbox.config.mts';
const MAX_BUFFER = 64 * 1024 * 1024;
const PROBE = '__probe__';

const write = (root, file, content) => {
  const absolute = path.join(root, file);
  mkdirSync(path.dirname(absolute), { recursive: true });
  writeFileSync(absolute, content);
};

const ruleIdOf = (code) => {
  const match = /^(.+)\((.+)\)$/.exec(code ?? '');
  if (!match) return null;
  return match[1] === 'eslint' ? match[2] : `${match[1]}/${match[2]}`;
};

const toMessage = ({ code, message, severity, labels }) => ({
  ruleId: ruleIdOf(code),
  message,
  severity,
  line: labels?.[0]?.span?.line ?? 0,
});

const runOxlint = (root) => {
  const result = spawnSync(
    process.execPath,
    [OXLINT, '--config', SANDBOX_CONFIG, '--format', 'json', '.'],
    { cwd: root, encoding: 'utf8', maxBuffer: MAX_BUFFER }
  );
  if (result.error) throw result.error;
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error(`oxlint printed no report: ${result.stdout}${result.stderr}`);
  }
};

const lintProject = (files, config, copied) => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'oxlint-sandbox-'));
  try {
    copied.forEach((entry) =>
      cpSync(path.join(REPO_ROOT, entry), path.join(root, entry), { recursive: true })
    );
    symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(root, 'node_modules'), 'dir');
    write(root, SANDBOX_CONFIG, config);
    files.forEach(({ file, code }) => write(root, file, code));
    const report = runOxlint(root);
    if (report.number_of_files < files.length) {
      throw new Error(`oxlint read ${report.number_of_files} of ${files.length} sandbox files`);
    }
    return files.map(({ file }) =>
      report.diagnostics
        .filter(({ filename }) => path.normalize(filename) === path.normalize(file))
        .map(toMessage)
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

const uniquePath = (file, index) => file.replaceAll(PROBE, `${PROBE}${index}`);

const toRounds = (entries) => {
  const rounds = [];
  entries.forEach((entry) => {
    const free = rounds.find((round) => !round.some(({ file }) => file === entry.file));
    if (free) free.push(entry);
    else rounds.push([entry]);
  });
  return rounds;
};

/**
 * Lint each fixture under the repository's own configuration, at its repository path. A path that
 * contains `__probe__` is made unique per fixture; a fixed path that repeats gets its own run.
 * @param {{file: string, code: string}[]} fixtures virtual files
 * @param {{typeAware?: boolean}} options `typeAware` also runs the rules that need a program
 * @returns {{ruleId: string|null, message: string, severity: string, line: number}[][]} messages
 */
export const lintFixtures = (fixtures, { typeAware = false } = {}) => {
  const config = [
    "import repository from './oxlint.config.mts';",
    `const ignorePatterns = [...repository.ignorePatterns, 'config/**', '*.config.mts'];`,
    `const options = { ...repository.options, typeAware: ${typeAware} };`,
    'export default { ...repository, ignorePatterns, options };',
  ].join('\n');
  const entries = fixtures.map(({ file, code }, index) => ({
    index,
    file: uniquePath(file, index),
    code,
  }));
  const results = [];
  toRounds(entries).forEach((round) =>
    lintProject(round, config, COPIED).forEach((messages, position) => {
      results[round[position].index] = messages;
    })
  );
  return results;
};

/**
 * Lint each snippet against its own `no-restricted-syntax` selectors and nothing else.
 * @param {{code: string, selectors: (string|{selector: string, message: string})[]}[]} snippets
 * @returns {{ruleId: string|null, message: string, severity: string, line: number}[][]} messages
 */
export const lintSnippets = (snippets) => {
  const files = snippets.map(({ code }, index) => ({ file: `snippets/s${index}.ts`, code }));
  const config = {
    plugins: [],
    jsPlugins: [{ name: 'eslint-js', specifier: 'oxlint-plugin-eslint' }],
    categories: { correctness: 'off' },
    ignorePatterns: [SANDBOX_CONFIG],
    overrides: snippets.map(({ selectors }, index) => ({
      files: [`snippets/s${index}.ts`],
      rules: { 'eslint-js/no-restricted-syntax': ['error', ...selectors] },
    })),
  };
  return lintProject(files, `export default ${JSON.stringify(config)};`, ['package.json']);
};

const readStdin = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { fixtures, snippets, options } = await readStdin();
  const results = snippets ? lintSnippets(snippets) : lintFixtures(fixtures, options);
  process.stdout.write(JSON.stringify(results));
}
