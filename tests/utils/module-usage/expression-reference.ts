import type { CallExpression, Node } from 'oxc-parser';

import { ALL_NAMES, type ModuleReference } from './module-reference';

const LOADER_CALLS = new Set(['require', 'jest.mock', 'jest.requireActual', 'jest.doMock']);
const SPECIFIER_POSITIONS = new Set<Node['type']>([
  'ImportDeclaration',
  'ExportNamedDeclaration',
  'ExportAllDeclaration',
  'ImportExpression',
  'CallExpression',
]);

const literalText = (node: Node | undefined): string | undefined => {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
  return node?.type === 'TemplateLiteral' && node.expressions.length === 0
    ? (node.quasis[0]?.value.cooked ?? undefined)
    : undefined;
};

const calleeName = ({ callee }: CallExpression): string => {
  if (callee.type === 'Identifier') return callee.name;
  return callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    callee.property.type === 'Identifier'
    ? `${callee.object.name}.${callee.property.name}`
    : '';
};

const destructuredNames = (parent: Node): string[] => {
  if (parent.type !== 'VariableDeclarator' || parent.id.type !== 'ObjectPattern') {
    return [ALL_NAMES];
  }
  return parent.id.properties.map((property) =>
    property.type === 'Property' && !property.computed && property.key.type === 'Identifier'
      ? property.key.name
      : ALL_NAMES
  );
};

export const loaderReference = (
  argument: Node | undefined,
  parent: Node
): ModuleReference | undefined => {
  const specifier = literalText(argument);
  return specifier === undefined ? undefined : { specifier, names: destructuredNames(parent) };
};

export const callReference = (node: CallExpression, parent: Node): ModuleReference | undefined =>
  LOADER_CALLS.has(calleeName(node)) ? loaderReference(node.arguments[0], parent) : undefined;

export const literalReference = (node: Node, parent: Node): ModuleReference | undefined => {
  const specifier = SPECIFIER_POSITIONS.has(parent.type) ? undefined : literalText(node);
  return specifier === undefined ? undefined : { specifier, names: [ALL_NAMES] };
};
