/**
 * @jest-environment @stryker-mutator/jest-runner/jest-env/node
 */

import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '..', '..', '..');

const readRepoFile = (relativePath: string): string =>
  fs.readFileSync(path.join(repoRoot, relativePath), 'utf-8');

const HOOK_SCRIPT = 'scripts/agent-session-start.sh';
const LOCAL_BMAD_DIRS = ['/_bmad/', '/.agents/', '/.claude/commands/'];

describe('agent process wiring (issue #146)', () => {
  it('keeps every bmalph-generated directory out of the repository', () => {
    const ignored = readRepoFile('.gitignore').split('\n');

    LOCAL_BMAD_DIRS.forEach((entry) => expect(ignored).toContain(entry));
  });

  it('documents the BMAD directories as local installs, never as repository paths', () => {
    ['CLAUDE.md', 'AGENTS.md', 'specs/README.md'].forEach((doc) => {
      const contents = readRepoFile(doc);

      expect(contents).toContain('bmalph init');
      expect(contents).toMatch(/gitignored|\.gitignore/);
    });
  });

  it('keeps repository-controlled hooks out of the committed Claude Code settings', () => {
    const settings = JSON.parse(readRepoFile('.claude/settings.json')) as {
      permissions: { allow: string[] };
      hooks?: unknown;
    };

    expect(settings.hooks).toBeUndefined();
    expect(settings.permissions.allow).toContain('Bash(make:*)');
    expect(readRepoFile('CLAUDE.md')).toContain(`sh ${HOOK_SCRIPT}`);
  });

  it('asks before any make target that publishes, files issues, or rewrites pinned digests', () => {
    const settings = JSON.parse(readRepoFile('.claude/settings.json')) as {
      permissions: { ask: string[] };
    };
    const SIDE_EFFECT = new RegExp(
      [
        'gh issue (?:create|edit|comment|close)',
        'gh release (?:create|upload)',
        'upsert-audit',
        'docker push',
      ].join('|')
    );
    const mutatingScripts = fs
      .readdirSync(path.join(repoRoot, 'scripts', 'ci'))
      .filter(
        (name) =>
          name.endsWith('.sh') &&
          SIDE_EFFECT.test(readRepoFile(path.posix.join('scripts', 'ci', name)))
      );
    const makefile = readRepoFile('Makefile');
    const scriptVariables = [...makefile.matchAll(/^(\w+)\s*=\s*scripts\/ci\/([\w.-]+)$/gm)]
      .filter(([, , script]) => mutatingScripts.includes(script as string))
      .map(([, variable]) => `$(${variable})`);
    const recipes = makefile.split(/\n(?=[a-z][\w-]*:)/);
    const mutatingTargets = recipes
      .filter((recipe) =>
        recipe
          .split('\n')
          .slice(1)
          .some((line) => scriptVariables.some((variable) => line.includes(variable)))
      )
      .map((recipe) => recipe.slice(0, recipe.indexOf(':')));

    expect(mutatingTargets).toEqual(
      expect.arrayContaining(['publish-image', 'report-dependency-audit', 'check-release-health'])
    );
    [...mutatingTargets, 'update-ui-toolkit'].forEach((target) => {
      expect(settings.permissions.ask).toContain(`Bash(make ${target}:*)`);
    });
  });

  it('asks before any make target that rewrites the lockfile or the visual baselines', () => {
    const settings = JSON.parse(readRepoFile('.claude/settings.json')) as {
      permissions: { ask: string[] };
    };
    const REWRITE = /\$\(BUN\) (?:update|add)\b|--update-snapshots/;
    const makefile = readRepoFile('Makefile');
    const rewritingVariables = [...makefile.matchAll(/^(\w+)\s*[:?]?=\s*(.*)$/gm)]
      .filter(([, , value]) => REWRITE.test(value as string))
      .map(([, variable]) => `$(${variable})`);
    const rewritingTargets = makefile
      .split(/\n(?=[a-z][\w-]*:)/)
      .filter((recipe) => {
        const lines = recipe.split('\n').filter((line) => line.startsWith('\t'));
        return lines.some(
          (line) =>
            REWRITE.test(line) || rewritingVariables.some((variable) => line.includes(variable))
        );
      })
      .map((recipe) => recipe.slice(0, recipe.indexOf(':')));

    expect(rewritingTargets).toEqual(expect.arrayContaining(['update', 'test-visual-update']));
    rewritingTargets.forEach((target) => {
      expect(settings.permissions.ask).toContain(`Bash(make ${target}:*)`);
    });
  });

  it('asks before any make invocation that can inject a recipe or switch the makefile', () => {
    const settings = JSON.parse(readRepoFile('.claude/settings.json')) as {
      permissions: { ask: string[] };
    };

    expect(settings.permissions.ask).toEqual(
      expect.arrayContaining([
        'Bash(make *--eval*)',
        'Bash(make *-E*)',
        'Bash(make *-f *)',
        'Bash(make -f*)',
        'Bash(make *--file*)',
        'Bash(make *--makefile*)',
        'Bash(make *-C *)',
        'Bash(make -C*)',
        'Bash(make *--directory*)',
        'Bash(make *=*)',
      ])
    );
  });

  it('ships a diagnostic that reports and never blocks', () => {
    const script = readRepoFile(HOOK_SCRIPT);

    expect(script.startsWith('#!/usr/bin/env sh\n')).toBe(true);
    expect(script).not.toMatch(/^set -e/m);
    expect(script.trimEnd().endsWith('exit 0')).toBe(true);
    expect(script).toContain('make check-node-version');
    expect(script).toContain('bmalph init');
  });

  it('mirrors the conventions for GitHub Copilot', () => {
    const instructions = readRepoFile('.github/copilot-instructions.md');

    ['make format', 'make lint', 'make test-unit-all', 'useService'].forEach((token) =>
      expect(instructions).toContain(token)
    );
  });
});
