// @jest-environment @stryker-mutator/jest-runner/jest-env/node

import { lintFixtures } from '@tests/utils/lint-snippets';

const directive = (tool: string): string => `${tool}-disable`;
const file = 'src/services/__probe__.ts';
const service =
  'export default class ProbeService {\n  public run(): number {\n    return 1;\n  }\n}';

const DIRECTIVES: [string, number][] = [
  [`/* ${directive('eslint')} no-console */`, 1],
  [`// ${directive('oxlint')}-next-line no-console`, 1],
  [`// ${directive('eslint')}-line`, 1],
  [`// ${directive('eslint')}-rule is a name, not a directive`, 0],
];

const CLASSES: [string, string, number][] = [
  [
    'an abstract method before the constructor',
    'protected abstract go(): void;\n  public constructor() {}',
    1,
  ],
  ['overload signatures', 'public run(): void;\n  public run(n?: number): void {}', 0],
];

const TYPES: [string, string, number][] = [
  ['an interface method before a field', 'interface Probe { run(): void; value: string }', 1],
  ['an interface field before a method', 'interface Probe { value: string; run(): void }', 0],
  ['a type literal method before a field', 'type Probe = { run(): void; value: string };', 1],
  [
    'interface overload signatures',
    'interface Probe { run(): void; run(n: number): void; stop(): void }',
    0,
  ],
  [
    'an interface setter before its getter',
    'interface Probe { set value(next: string); get value(): string }',
    1,
  ],
];

const SCRIPTS = ['scripts/ci/__probe__.mjs', 'scripts/__probe__.js', 'tests/__probe__.cjs'];

const reports = lintFixtures([
  ...DIRECTIVES.map(([comment]) => ({ file, code: `${comment}\n${service}\n` })),
  ...CLASSES.map(([, body]) => ({
    file,
    code: `export default abstract class ProbeService {\n  ${body}\n}\n`,
  })),
  ...TYPES.map(([, code]) => ({ file: 'src/types/__probe__.ts', code: `export ${code}\n` })),
  ...SCRIPTS.map((script) => ({ file: script, code: `/* ${directive('oxlint')} no-console */\n` })),
]);

const countOf = (index: number, rule: string): number =>
  (reports[index] ?? []).filter(({ ruleId }) => ruleId === rule).length;

describe('local lint rules', () => {
  it.each(DIRECTIVES.map(([comment, count], index) => ({ comment, count, index })))(
    'reports $count directive in "$comment"',
    ({ count, index }) => {
      expect(countOf(index, 'local/no-suppression-directives')).toBe(count);
    }
  );

  it.each(CLASSES.map(([name, , count], index) => ({ name, count, index })))(
    'reports $count ordering problem for $name',
    ({ count, index }) => {
      expect(countOf(DIRECTIVES.length + index, 'local/member-ordering')).toBe(count);
    }
  );

  it.each(TYPES.map(([name, , count], index) => ({ name, count, index })))(
    'reports $count ordering problem for $name',
    ({ count, index }) => {
      const position = DIRECTIVES.length + CLASSES.length + index;
      expect(countOf(position, 'local/member-ordering')).toBe(count);
    }
  );

  it.each(SCRIPTS.map((script, index) => ({ script, index })))(
    'reports a directive in $script',
    ({ index }) => {
      const position = DIRECTIVES.length + CLASSES.length + TYPES.length + index;
      expect(countOf(position, 'local/no-suppression-directives')).toBe(1);
    }
  );
});
