import ts from 'typescript';

import parseSource from './parse-source';
import { resolveSpecifier } from './resolve-specifier';

export const ALL_NAMES = '*';
const LOADER_CALLS = new Set(['require', 'jest.mock', 'jest.requireActual', 'jest.doMock']);

export interface Edge {
  target: string;
  names: string[];
  forwardedBy?: string;
}

interface Reference {
  specifier: string;
  names: string[];
  forwards?: boolean;
}

const importClauseNames = (clause: ts.ImportClause | undefined): string[] => {
  if (!clause) return [ALL_NAMES];
  const bindings = clause.namedBindings;
  if (bindings && ts.isNamespaceImport(bindings)) return [ALL_NAMES];
  const named = bindings
    ? bindings.elements.map((element) => (element.propertyName ?? element.name).text)
    : [];
  return clause.name ? ['default', ...named] : named;
};

const exportClauseNames = (node: ts.ExportDeclaration): string[] => {
  const clause = node.exportClause;
  return clause && ts.isNamedExports(clause)
    ? clause.elements.map((element) => (element.propertyName ?? element.name).text)
    : [ALL_NAMES];
};

const isLoaderCall = (node: ts.CallExpression, source: ts.SourceFile): boolean =>
  node.expression.kind === ts.SyntaxKind.ImportKeyword ||
  LOADER_CALLS.has(node.expression.getText(source));

const destructuredNames = (call: ts.CallExpression): string[] => {
  const declaration = call.parent;
  if (!ts.isVariableDeclaration(declaration) || !ts.isObjectBindingPattern(declaration.name)) {
    return [ALL_NAMES];
  }
  return declaration.name.elements.map((element) => {
    const key = element.propertyName ?? element.name;
    return ts.isIdentifier(key) ? key.text : ALL_NAMES;
  });
};

const isModuleSpecifierPosition = (node: ts.Node): boolean =>
  ts.isImportDeclaration(node.parent) ||
  ts.isExportDeclaration(node.parent) ||
  ts.isCallExpression(node.parent);

const importReference = (node: ts.Node): Reference | undefined =>
  ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)
    ? { specifier: node.moduleSpecifier.text, names: importClauseNames(node.importClause) }
    : undefined;

const exportReference = (node: ts.Node): Reference | undefined => {
  if (!ts.isExportDeclaration(node) || !node.moduleSpecifier) return undefined;
  if (!ts.isStringLiteral(node.moduleSpecifier)) return undefined;
  const specifier = node.moduleSpecifier.text;
  return node.exportClause === undefined
    ? { specifier, names: [], forwards: true }
    : { specifier, names: exportClauseNames(node) };
};

const loaderReference = (node: ts.Node, source: ts.SourceFile): Reference | undefined => {
  if (!ts.isCallExpression(node) || !isLoaderCall(node, source)) return undefined;
  const [first] = node.arguments;
  return first && ts.isStringLiteralLike(first)
    ? { specifier: first.text, names: destructuredNames(node) }
    : undefined;
};

const literalReference = (node: ts.Node): Reference | undefined =>
  ts.isStringLiteralLike(node) && !isModuleSpecifierPosition(node)
    ? { specifier: node.text, names: [ALL_NAMES] }
    : undefined;

const referencesIn = (node: ts.Node, source: ts.SourceFile): Reference[] => {
  const own =
    importReference(node) ??
    exportReference(node) ??
    loaderReference(node, source) ??
    literalReference(node);
  const nested: Reference[] = [];
  ts.forEachChild(node, (child) => {
    nested.push(...referencesIn(child, source));
  });
  return own ? [own, ...nested] : nested;
};

export const edgesOf = (file: string): Edge[] => {
  const source = parseSource(file);
  return referencesIn(source, source).flatMap(({ specifier, names, forwards }): Edge[] => {
    const target = resolveSpecifier(file, specifier);
    if (!target || target === file) return [];
    return [forwards ? { target, names, forwardedBy: file } : { target, names }];
  });
};
