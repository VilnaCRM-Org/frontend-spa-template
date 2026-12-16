import { visitorKeys, type Node } from 'oxc-parser';

import { exportAllReference, exportNamedReference, importReference } from './declaration-reference';
import { callReference, literalReference, loaderReference } from './expression-reference';
import type { ModuleReference } from './module-reference';
import parseSource from './parse-source';
import { resolveSpecifier } from './resolve-specifier';

export interface Edge {
  target: string;
  names: string[];
  forwardedBy?: string;
}

type ReferenceReader = (node: Node, parent: Node) => ModuleReference | undefined;
type ReferenceReaders = {
  [Type in Node['type']]?: (
    node: Extract<Node, { type: Type }>,
    parent: Node
  ) => ModuleReference | undefined;
};

const READERS: ReferenceReaders = {
  ImportDeclaration: importReference,
  ExportAllDeclaration: exportAllReference,
  ExportNamedDeclaration: exportNamedReference,
  ImportExpression: ({ source }, parent) => loaderReference(source, parent),
  CallExpression: callReference,
};

const referenceOf: ReferenceReader = (node, parent) =>
  ((READERS[node.type] as ReferenceReader | undefined) ?? literalReference)(node, parent);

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
