// @jest-environment @stryker-mutator/jest-runner/jest-env/node

import { lintSnippets } from '@tests/utils/lint-snippets';

interface TypedBoundaryPolicy {
  TB_FUNCTION_HOLDERS: string[];
  TB_CODE_POSITIONS: string[];
  TB_TYPE_FILE_ROOTS: string[];
}

interface PositionCase {
  position: string;
  code: string;
}

const policy = require('../../../config/typed-boundary-policy.js') as TypedBoundaryPolicy;

const LITERAL = '{ x: string }';

const HOLDER_SNIPPETS: ReadonlyArray<(params: string, annotation: string) => string> = [
  (params, annotation): string => `class C { public m(${params})${annotation} {} }`,
  (params, annotation): string => `export function f(${params})${annotation} {}`,
  (params, annotation): string => `export default function f(${params})${annotation} {}`,
  (params, annotation): string => `export default (${params})${annotation} => null;`,
  (params, annotation): string => `export const f = (${params})${annotation} => null;`,
  (params, annotation): string => `function f(${params})${annotation} {}`,
  (params, annotation): string => `const f = (${params})${annotation} => null;`,
  (params, annotation): string => `class C { public f = (${params})${annotation} => null; }`,
  (params, annotation): string => `export default (function (${params})${annotation} {});`,
  (params, annotation): string => `export const f = function (${params})${annotation} {};`,
  (params, annotation): string => `const f = function (${params})${annotation} {};`,
  (params, annotation): string => `class C { public f = function (${params})${annotation} {}; }`,
];

const SLOT_SNIPPETS: Readonly<Record<string, readonly [string, string]>> = {
  ' > TSTypeAnnotation': ['', `: ${LITERAL}`],
  ' > Identifier > TSTypeAnnotation': [`a: ${LITERAL}`, ''],
  ' > ObjectPattern > TSTypeAnnotation': [`{ x }: ${LITERAL}`, ''],
  ' > ArrayPattern > TSTypeAnnotation': [`[a]: ${LITERAL}`, ''],
  ' > AssignmentPattern > Identifier > TSTypeAnnotation': [`a: ${LITERAL} = { x: "" }`, ''],
  ' > AssignmentPattern > ObjectPattern > TSTypeAnnotation': [`{ x }: ${LITERAL} = { x: "" }`, ''],
  ' > AssignmentPattern > ArrayPattern > TSTypeAnnotation': [`[a]: ${LITERAL} = []`, ''],
  ' > RestElement > TSTypeAnnotation': [`...a: ${LITERAL}`, ''],
};

const holderCase = (position: string): PositionCase | null => {
  const index = policy.TB_FUNCTION_HOLDERS.findIndex((holder) =>
    Object.keys(SLOT_SNIPPETS).some((slot) => position === `${holder}${slot}`)
  );
  const holder = policy.TB_FUNCTION_HOLDERS[index];
  const snippet = HOLDER_SNIPPETS[index];
  const slot = holder === undefined ? undefined : SLOT_SNIPPETS[position.slice(holder.length)];

  return snippet && slot ? { position, code: snippet(slot[0], slot[1]) } : null;
};

const classMemberCase = (position: string): PositionCase | null => {
  if (position.includes('TSParameterProperty > AssignmentPattern')) {
    return { position, code: `class C { constructor(public a: ${LITERAL} = { x: "" }) {} }` };
  }

  if (position.includes('TSParameterProperty')) {
    return { position, code: `class C { constructor(public a: ${LITERAL}) {} }` };
  }

  return position.startsWith('PropertyDefinition') && position.endsWith('> TSTypeAnnotation')
    ? { position, code: `class C { public p: ${LITERAL} = { x: "" }; }` }
    : null;
};

const codeCases = policy.TB_CODE_POSITIONS.map(
  (position) => holderCase(position) ?? classMemberCase(position) ?? { position, code: '' }
);

const TYPE_FILE_SNIPPETS: Readonly<Record<string, string>> = {
  'Program > ExportNamedDeclaration': `export interface T { m: ${LITERAL} }`,
  'Program > ExportDefaultDeclaration': `export default interface T { m: ${LITERAL} }`,
  'Program > TSInterfaceDeclaration': `interface T { m: ${LITERAL} }`,
  'Program > TSTypeAliasDeclaration': `type T = Item | ${LITERAL};\nexport type { T };`,
};

const AUGMENTATION = [
  `declare module "x" { interface T { m: ${LITERAL} }`,
  `type U = ${LITERAL}; }`,
].join('\n');

const countReports = (cases: readonly PositionCase[]): number[] =>
  lintSnippets(
    cases.map(({ position, code }) => ({ code, selectors: [`${position} TSTypeLiteral`] }))
  ).map(
    (messages) =>
      messages.filter(({ ruleId }) => ruleId === 'eslint-js/no-restricted-syntax').length
  );

const typeFileCases = policy.TB_TYPE_FILE_ROOTS.map((position) => ({
  position,
  code: TYPE_FILE_SNIPPETS[position] ?? '',
}));
const augmentationCases = policy.TB_TYPE_FILE_ROOTS.map((position) => ({
  position,
  code: AUGMENTATION,
}));
const counts = countReports([...codeCases, ...typeFileCases, ...augmentationCases]);
const typeFileStart = codeCases.length;
const augmentationStart = typeFileStart + typeFileCases.length;

describe('TB-1 selector alternatives (issue #332)', () => {
  it('has a snippet for every code position the policy generates', () => {
    expect(codeCases.filter((testCase) => testCase.code === '').map((c) => c.position)).toEqual([]);
    expect(codeCases).toHaveLength(
      policy.TB_FUNCTION_HOLDERS.length * Object.keys(SLOT_SNIPPETS).length + 3
    );
  });

  it.each(codeCases.map(({ position }, index) => ({ position, reports: counts[index] })))(
    'fires for an anonymous object at $position',
    ({ reports }) => {
      expect(reports).toBe(1);
    }
  );

  it('has a snippet for every type-file root the policy generates', () => {
    expect(Object.keys(TYPE_FILE_SNIPPETS)).toEqual(policy.TB_TYPE_FILE_ROOTS);
  });

  it('fires for a nested literal under every type-file root', () => {
    expect(counts.slice(typeFileStart, augmentationStart)).toEqual(typeFileCases.map(() => 1));
  });

  it('never reaches into a module augmentation from any type-file root', () => {
    expect(counts.slice(augmentationStart)).toEqual(augmentationCases.map(() => 0));
  });
});

describe('TB-1 documentation mirrors (issue #332)', () => {
  const { readFileSync } = require('node:fs') as typeof import('node:fs');
  const { join } = require('node:path') as typeof import('node:path');

  it.each(['CLAUDE.md', 'AGENTS.md', '.github/copilot-instructions.md'])(
    'documents the rule and its policy source in %s',
    (file) => {
      const text = readFileSync(join(__dirname, '..', '..', '..', file), 'utf8');

      expect(text).toContain('Typed boundaries (TB-1, issue #332)');
      expect(text).toContain('config/typed-boundary-policy.js');
    }
  );
});
