import type {
  ExportAllDeclaration,
  ExportNamedDeclaration,
  ImportDeclaration,
  ImportDeclarationSpecifier,
} from 'oxc-parser';

import moduleExportName from './module-export-name';
import { ALL_NAMES, type ModuleReference } from './module-reference';

const importedName = (specifier: ImportDeclarationSpecifier): string => {
  if (specifier.type === 'ImportNamespaceSpecifier') return ALL_NAMES;
  return specifier.type === 'ImportDefaultSpecifier'
    ? 'default'
    : moduleExportName(specifier.imported);
};

export const importReference = ({ source, specifiers }: ImportDeclaration): ModuleReference => ({
  specifier: source.value,
  names: specifiers.length > 0 ? specifiers.map(importedName) : [ALL_NAMES],
});

export const exportAllReference = ({ source, exported }: ExportAllDeclaration): ModuleReference =>
  exported
    ? { specifier: source.value, names: [ALL_NAMES] }
    : { specifier: source.value, names: [], forwards: true };

export const exportNamedReference = ({
  source,
  specifiers,
}: ExportNamedDeclaration): ModuleReference | undefined =>
  source
    ? { specifier: source.value, names: specifiers.map(({ local }) => moduleExportName(local)) }
    : undefined;
