// scripts/ci/resolve-oxlint-config.mjs
//
// Resolves the effective Oxlint rules for a repository path. `oxlint --print-config` prints the
// root configuration only and knows nothing about one file, so the overrides are folded here the
// way Oxlint folds them: in order, a later entry replacing an earlier one for the same rule.
//
// As a command it reads a JSON array of paths from stdin and prints `{ [path]: { ignored, rules } }`,
// which is how the CommonJS Jest suites call it.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import oxlintConfig from '../../oxlint.config.mts';

const SEVERITIES = { off: 0, allow: 0, warn: 1, error: 2, deny: 2 };

const HIDDEN = '\uE000';
const withoutLeadingDots = (value) => value.replace(/(^|\/)\.(?=[^./])/g, `$1${HIDDEN}`);

const matches = (file, globs = []) =>
  globs.some((glob) => path.matchesGlob(withoutLeadingDots(file), withoutLeadingDots(glob)));

const normalize = (setting) => {
  const [severity, ...options] = Array.isArray(setting) ? setting : [setting];
  return [SEVERITIES[severity] ?? severity, ...options];
};

/**
 * @param {string} file a repository-relative path, which need not exist
 * @returns {{ignored: boolean, rules: Record<string, unknown[]>}} severity first, then options
 */
export const resolveOxlintConfig = (file) => {
  const layers = [
    oxlintConfig.rules ?? {},
    ...oxlintConfig.overrides
      .filter(({ files, excludeFiles }) => matches(file, files) && !matches(file, excludeFiles))
      .map(({ rules = {} }) => rules),
  ];
  const rules = Object.fromEntries(
    Object.entries(Object.assign({}, ...layers)).map(([name, setting]) => [
      name,
      normalize(setting),
    ])
  );
  return { ignored: matches(file, oxlintConfig.ignorePatterns), rules };
};

const readStdin = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = await readStdin();
  const resolved = files.map((file) => [file, resolveOxlintConfig(file)]);
  process.stdout.write(JSON.stringify(Object.fromEntries(resolved)));
}
