import { lstatSync, readdirSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';

import type { DocsScanPolicy } from './docs-policy';

const MARKDOWN_EXTENSION = '.md';

const isIgnored = (name: string, policy: DocsScanPolicy): boolean =>
  policy.ignoredPaths.includes(name);

const readEntries = (directory: string): string[] => {
  try {
    return readdirSync(directory);
  } catch (error) {
    throw new Error(
      `lint-docs: cannot read directory "${directory}" — refusing to lint an incomplete ` +
        'documentation inventory.',
      { cause: error }
    );
  }
};

/**
 * lstat, not stat: descending through a symlinked directory can leave the repository or loop
 * forever, and neither is acceptable in a gate.
 */
const isDirectory = (absolute: string): boolean => {
  try {
    return lstatSync(absolute).isDirectory();
  } catch {
    return false;
  }
};

const escapesRoot = (relative: string): boolean =>
  isAbsolute(relative) || relative.split(/[\\/]/).includes('..');

const scanRootIsDirectory = (root: string, scanRoot: string): boolean => {
  const entry = escapesRoot(scanRoot)
    ? null
    : lstatSync(join(root, scanRoot), { throwIfNoEntry: false });

  if (entry === null || (entry !== undefined && !entry.isDirectory())) {
    throw new Error(
      `docs-policy: scan root "${scanRoot}" must be a real directory inside the repository. ` +
        'Refusing to lint documentation outside the checkout.'
    );
  }
  return entry !== undefined;
};

const isRegularFile = (absolute: string): boolean => {
  try {
    return lstatSync(absolute).isFile();
  } catch {
    return false;
  }
};

const walk = (directory: string, policy: DocsScanPolicy, found: Set<string>): void => {
  for (const entry of readEntries(directory)) {
    if (isIgnored(entry, policy) || entry.startsWith('.git')) {
      continue;
    }

    const absolute = join(directory, entry);
    if (isDirectory(absolute)) {
      walk(absolute, policy, found);
    } else if (
      entry.endsWith(MARKDOWN_EXTENSION) &&
      !policy.ignoredFiles.includes(entry) &&
      // A symlinked `*.md` would otherwise pull an external document into the scan.
      isRegularFile(absolute)
    ) {
      found.add(absolute);
    }
  }
};

const underRoot = (repoPath: string, scanRoot: string): boolean =>
  scanRoot === '.' ? !repoPath.includes('/') : repoPath.startsWith(`${scanRoot}/`);

const allowedByPolicy = (repoPath: string, policy: DocsScanPolicy): boolean => {
  const segments = repoPath.split('/');
  const name = segments[segments.length - 1] ?? '';

  if (!name.endsWith(MARKDOWN_EXTENSION) || policy.ignoredFiles.includes(name)) {
    return false;
  }
  if (segments.slice(0, -1).some((segment) => isIgnored(segment, policy))) {
    return false;
  }

  return policy.roots.some((scanRoot) => underRoot(repoPath, scanRoot));
};

/**
 * Every markdown file under the policy roots, ignored directories pruned, sorted for stability.
 * `tracked` (repository-relative paths, normally `git ls-files`) keeps the gate deterministic:
 * without it an untracked scratch file would fail a developer's `make lint` but never CI.
 */
const isMarkdownEntry = (name: string, policy: DocsScanPolicy): boolean =>
  name.endsWith(MARKDOWN_EXTENSION) &&
  !policy.ignoredFiles.includes(name) &&
  !isIgnored(name, policy) &&
  !name.startsWith('.git');

/** Top-level markdown only; the repository root is not descended into as a whole. */
const rootMarkdown = (directory: string, policy: DocsScanPolicy, found: Set<string>): void => {
  for (const entry of readdirSync(directory)) {
    const absolute = join(directory, entry);
    if (isMarkdownEntry(entry, policy) && isRegularFile(absolute)) {
      found.add(absolute);
    }
  }
};

export const listMarkdownFiles = (
  root: string,
  policy: DocsScanPolicy,
  tracked?: readonly string[]
): string[] => {
  if (tracked) {
    return tracked
      .filter((repoPath) => allowedByPolicy(repoPath, policy))
      .sort((a, b) => a.localeCompare(b))
      .map((repoPath) => join(root, repoPath));
  }

  const found = new Set<string>();

  for (const scanRoot of policy.roots) {
    if (scanRoot === '.') {
      rootMarkdown(root, policy, found);
    } else if (scanRootIsDirectory(root, scanRoot)) {
      walk(join(root, scanRoot), policy, found);
    }
  }

  return [...found].sort((a, b) => a.localeCompare(b));
};

export const toRepoPath = (root: string, absolute: string): string =>
  relative(root, absolute).split(sep).join('/');
