import { execFileSync } from 'node:child_process';

import type {
  LintMessage,
  LintSnippet,
  OxlintResolution,
  SnippetLookup,
} from './types/lint-snippets';

const MAX_BUFFER = 64 * 1024 * 1024;

const runScript = (script: string, input: unknown): string =>
  execFileSync(process.execPath, [script], {
    encoding: 'utf8',
    input: JSON.stringify(input),
    maxBuffer: MAX_BUFFER,
  });

export const lintSnippets = (snippets: readonly LintSnippet[]): LintMessage[][] =>
  JSON.parse(runScript('scripts/ci/oxlint-sandbox.mjs', { snippets }));

export const lintFixtures = (
  fixtures: readonly { file: string; code: string }[]
): LintMessage[][] => JSON.parse(runScript('scripts/ci/oxlint-sandbox.mjs', { fixtures }));

export const lintAll = (
  codes: readonly string[],
  selectors: LintSnippet['selectors']
): SnippetLookup => {
  const unique = [...new Set(codes)];
  const reports = lintSnippets(unique.map((code) => ({ code, selectors })));
  const byCode = new Map(unique.map((code, index) => [code, reports[index]]));

  return (code) => {
    const messages = byCode.get(code);
    if (!messages) throw new Error(`Snippet was not linted: ${code}`);
    return messages;
  };
};

export const resolveOxlint = (files: readonly string[]): Record<string, OxlintResolution> =>
  JSON.parse(runScript('scripts/ci/resolve-oxlint-config.mjs', files));
