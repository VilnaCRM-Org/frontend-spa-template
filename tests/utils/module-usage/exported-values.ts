import type { ExportNamedDeclaration, Program } from 'oxc-parser';

import moduleExportName from './module-export-name';
import parseSource from './parse-source';

const declaredNames = (declaration: ExportNamedDeclaration['declaration']): string[] => {
  switch (declaration?.type) {
    case 'VariableDeclaration':
      return declaration.declarations.flatMap(({ id }) =>
        id.type === 'Identifier' ? [id.name] : []
      );
    case 'FunctionDeclaration':
    case 'ClassDeclaration':
    case 'TSEnumDeclaration':
      return declaration.id ? [declaration.id.name] : [];
    default:
      return [];
  }
};

const statementExports = (statement: Program['body'][number]): string[] => {
  if (statement.type === 'ExportDefaultDeclaration' || statement.type === 'TSExportAssignment') {
    return ['default'];
  }
  if (statement.type === 'ExportAllDeclaration') {
    return statement.exported && statement.exportKind !== 'type'
      ? [moduleExportName(statement.exported)]
      : [];
  }
  if (statement.type !== 'ExportNamedDeclaration' || statement.exportKind === 'type') return [];
  const reExported = statement.specifiers
    .filter(({ exportKind }) => exportKind !== 'type')
    .map(({ exported }) => moduleExportName(exported));
  return [...declaredNames(statement.declaration), ...reExported];
};

const exportedValues = (file: string): string[] => parseSource(file).body.flatMap(statementExports);

export default exportedValues;
