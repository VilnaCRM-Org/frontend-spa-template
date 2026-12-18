// @jest-environment @stryker-mutator/jest-runner/jest-env/node
//
// tests/unit/tooling/bug-pattern-gate.test.ts
//
// Pins the bug-pattern set in config/bug-pattern-rules.js (issue #136). Every adopted rule is
// silent on `src/` today, so `make lint-oxlint` alone cannot tell a working gate from a dead one:
// an upgrade that renames a rule, a typed rule that loses its type information, or a later
// override that stops reaching a scope all leave CI green. This suite closes that in three layers:
//
//   1. Wiring — every src scope resolves every adopted rule at error; no ported rule leaks out.
//   2. Behavior — a must-fail snippet fires each rule and its corrected twin stays clean.
//   3. Rot-guard — the fixtures cover the adopted set exactly, and CLAUDE.md names every rule.
//
// The real Oxlint binary runs in a child process (scripts/ci/bug-pattern-gate-fixtures.mjs).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

interface FixtureResult {
  rule: string;
  expect: 'fail' | 'pass';
  messages: { ruleId: string | null; message: string; line: number }[];
}

interface ScopeReport {
  ignored: boolean;
  rules: Record<string, number>;
}

interface GateReport {
  universe: string[];
  scopes: {
    src: Record<string, ScopeReport>;
    outOfScope: Record<string, ScopeReport>;
  };
  fixtures: FixtureResult[];
}

const report: GateReport = JSON.parse(
  execFileSync('node', ['scripts/ci/bug-pattern-gate-fixtures.mjs'], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 16,
  })
);

const ruleMessages = (fx: FixtureResult): FixtureResult['messages'] =>
  fx.messages.filter((m) => m.ruleId === fx.rule);

describe('bug-pattern gate (issue #136)', () => {
  describe('wiring: every src scope carries the adopted set at error', () => {
    it('adopts a non-empty set that includes the load-bearing bug patterns', () => {
      expect(report.universe).toEqual(
        expect.arrayContaining([
          'no-dupe-else-if',
          'oxc/const-comparisons',
          'local/no-all-duplicated-branches',
          'local/no-ignored-return',
          'react-js/jsx-no-leaked-render',
        ])
      );
    });

    it.each(Object.entries(report.scopes.src))(
      'scope %s resolves each rule at error',
      (_s, { ignored, rules }) => {
        expect(ignored).toBe(false);
        expect(Object.keys(rules).sort()).toEqual(report.universe);
        expect(new Set(Object.values(rules))).toEqual(new Set([2]));
      }
    );

    it.each(Object.entries(report.scopes.outOfScope))(
      'scope %s carries no ported rule',
      (_s, { rules }) => {
        expect(Object.keys(rules).filter((rule) => rule.startsWith('local/'))).toEqual([]);
      }
    );
  });

  describe('behavior: violations fire, corrected code stays clean', () => {
    const fail = report.fixtures.filter((f) => f.expect === 'fail');
    const pass = report.fixtures.filter((f) => f.expect === 'pass');

    it.each(fail.map((f) => [f.rule, f] as const))('must-fail fixture %s fires', (_r, fx) => {
      expect(ruleMessages(fx).length).toBeGreaterThan(0);
      expect(fx.messages.filter((m) => m.ruleId === null)).toEqual([]);
    });

    it.each(pass.map((f) => [f.rule, f] as const))('corrected fixture %s is clean', (_r, fx) => {
      expect(ruleMessages(fx)).toEqual([]);
      expect(fx.messages.filter((m) => m.ruleId === null)).toEqual([]);
    });
  });

  describe('rot-guard: fixtures and docs track the adopted universe exactly', () => {
    it.each(['fail', 'pass'] as const)('covers the adopted set with %s fixtures', (expected) => {
      const covered = report.fixtures.filter((f) => f.expect === expected).map((f) => f.rule);
      expect([...new Set(covered)].sort()).toEqual(report.universe);
    });

    it('names every adopted rule in the CLAUDE.md section', () => {
      const claude = readFileSync('CLAUDE.md', 'utf8');
      const start = claude.indexOf('### Code-health bug patterns (issue #136)');
      expect(start).toBeGreaterThan(-1);
      const rest = claude.slice(start + 1);
      const next = rest.search(/\n#{1,3} /);
      const section = next === -1 ? rest : rest.slice(0, next);
      const missing = report.universe.filter((rule) => !section.includes(`\`${rule}\``));
      expect(missing).toEqual([]);
    });
  });
});
