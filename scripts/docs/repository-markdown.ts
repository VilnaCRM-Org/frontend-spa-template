import { execFileSync } from 'node:child_process';
import { lstatSync } from 'node:fs';
import { resolve } from 'node:path';

import type { DocsScanPolicy } from './docs-policy';
import { listMarkdownFiles, toRepoPath } from './markdown-files';

/** Static inventory only: architecture drift still requires real Git history. */
const repositoryMarkdown = (root: string, policy: DocsScanPolicy): string[] => {
  // DinD copies source without .git. Existing metadata, even a broken worktree
  // file or dangling symlink, must not turn a Git failure into an archive scan.
  if (lstatSync(resolve(root, '.git'), { throwIfNoEntry: false }) === undefined) {
    const files = listMarkdownFiles(root, policy).map((file) => toRepoPath(root, file));
    if (files.length === 0) {
      throw new Error(
        'lint-docs: source archive contains no markdown under the documentation policy — ' +
          'refusing to pass vacuously.'
      );
    }
    return files;
  }

  // Scope safe.directory to the host-owned checkout mounted into the dev container.
  const listed = execFileSync('git', ['-c', `safe.directory=${root}`, 'ls-files', '-z', '*.md'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (listed === '') {
    throw new Error(
      'lint-docs: `git ls-files` returned no markdown. Run the gate inside the repository — ' +
        'refusing to pass vacuously.'
    );
  }

  const present = listed
    .split('\0')
    .filter((file) => file !== '')
    .filter((file) => {
      const entry = lstatSync(resolve(root, file), { throwIfNoEntry: false });
      if (entry?.isSymbolicLink()) {
        throw new Error(
          `lint-docs: tracked markdown "${file}" is a symlink. Documentation must be a regular ` +
            'file in the checkout — refusing to read through it.'
        );
      }
      if (entry !== undefined && !entry.isFile()) {
        throw new Error(
          `lint-docs: tracked markdown "${file}" is not a regular file — refusing to read it.`
        );
      }
      return entry !== undefined;
    });
  if (present.length === 0) {
    throw new Error(
      'lint-docs: every tracked markdown file is missing from the worktree — ' +
        'refusing to pass vacuously.'
    );
  }
  return present;
};

export default repositoryMarkdown;
