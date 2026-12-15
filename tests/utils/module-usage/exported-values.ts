import ts from 'typescript';

import parseSource from './parse-source';

const modifierKinds = (node: ts.Node): ts.SyntaxKind[] =>
  ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []).map((modifier) => modifier.kind) : [];

const declaredNames = (statement: ts.Statement): string[] => {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.flatMap((declaration) =>
      ts.isIdentifier(declaration.name) ? [declaration.name.text] : []
    );
  }
  if (
    (ts.isFunctionDeclaration(statement) ||
      ts.isClassDeclaration(statement) ||
      ts.isEnumDeclaration(statement)) &&
    statement.name
  ) {
    return [statement.name.text];
  }
  return [];
};

const reExportedNames = (statement: ts.ExportDeclaration): string[] => {
  const clause = statement.exportClause;
  if (statement.isTypeOnly || !clause || !ts.isNamedExports(clause)) return [];
  return clause.elements.filter((element) => !element.isTypeOnly).map((e) => e.name.text);
};

const statementExports = (statement: ts.Statement): string[] => {
  if (ts.isExportAssignment(statement)) return ['default'];
  if (ts.isExportDeclaration(statement)) return reExportedNames(statement);
  const kinds = modifierKinds(statement);
  if (!kinds.includes(ts.SyntaxKind.ExportKeyword)) return [];
  return kinds.includes(ts.SyntaxKind.DefaultKeyword) ? ['default'] : declaredNames(statement);
};

const exportedValues = (file: string): string[] =>
  parseSource(file).statements.flatMap(statementExports);

export default exportedValues;
