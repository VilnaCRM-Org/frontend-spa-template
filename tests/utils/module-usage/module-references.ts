import {
  visitorKeys,
  type CallExpression,
  type ImportDeclarationSpecifier,
  type Node,
} from 'oxc-parser';

import moduleExportName from './module-export-name';
import parseSource from './parse-source';
import { resolveSpecifier } from './resolve-specifier';

export const ALL_NAMES = '*';
const LOADER_CALLS = new Set(['require', 'jest.mock', 'jest.requireActual', 'jest.doMock']);

export interface Edge {
  target: string;
  names: string[];
  forwardedBy?: string;
}

interface ModuleReference {
  specifier: string;
  names: string[];
  forwards?: boolean;
}

const importedName = (specifier: ImportDeclarationSpecifier): string => {
  if (specifier.type === 'ImportNamespaceSpecifier') return ALL_NAMES;
  return specifier.type === 'ImportDefaultSpecifier'
    ? 'default'
    : moduleExportName(specifier.imported);
};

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
    property.type === 'Property' && property.key.type === 'Identifier'
      ? property.key.name
      : ALL_NAMES
  );
};

const isModuleSpecifierPosition = ({ type }: Node): boolean =>
  [
    'ImportDeclaration',
    'ExportNamedDeclaration',
    'ExportAllDeclaration',
    'ImportExpression',
    'CallExpression',
  ].includes(type);

const loaderReference = (argument: Node | undefined, parent: Node): ModuleReference | undefined => {
  const specifier = literalText(argument);
  return specifier === undefined ? undefined : { specifier, names: destructuredNames(parent) };
};

const referenceOf = (node: Node, parent: Node): ModuleReference | undefined => {
  switch (node.type) {
    case 'ImportDeclaration':
      return {
        specifier: node.source.value,
        names: node.specifiers.length > 0 ? node.specifiers.map(importedName) : [ALL_NAMES],
      };
    case 'ExportAllDeclaration':
      return node.exported
        ? { specifier: node.source.value, names: [ALL_NAMES] }
        : { specifier: node.source.value, names: [], forwards: true };
    case 'ExportNamedDeclaration':
      return node.source
        ? {
            specifier: node.source.value,
            names: node.specifiers.map(({ local }) => moduleExportName(local)),
          }
        : undefined;
    case 'ImportExpression':
      return loaderReference(node.source, parent);
    case 'CallExpression':
      return LOADER_CALLS.has(calleeName(node))
        ? loaderReference(node.arguments[0], parent)
        : undefined;
    default: {
      const specifier = isModuleSpecifierPosition(parent) ? undefined : literalText(node);
      return specifier === undefined ? undefined : { specifier, names: [ALL_NAMES] };
    }
  }
};

const childrenOf = (node: Node): Node[] =>
  (visitorKeys[node.type] ?? []).flatMap((key) => {
    const child = (node as unknown as Record<string, Node | (Node | null)[] | null>)[key];
    return [child].flat().filter((entry) => entry !== null && entry !== undefined);
  });

const referencesIn = (node: Node, parent: Node): ModuleReference[] => {
  const own = referenceOf(node, parent);
  const nested = childrenOf(node).flatMap((child) => referencesIn(child, node));
  return own ? [own, ...nested] : nested;
};

export const edgesOf = (file: string): Edge[] => {
  const program = parseSource(file);
  return referencesIn(program, program).flatMap(({ specifier, names, forwards }): Edge[] => {
    const target = resolveSpecifier(file, specifier);
    if (!target || target === file) return [];
    return [forwards ? { target, names, forwardedBy: file } : { target, names }];
  });
};
