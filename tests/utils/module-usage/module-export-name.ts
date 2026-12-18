import type { ModuleExportName } from 'oxc-parser';

const moduleExportName = (node: ModuleExportName): string =>
  node.type === 'Literal' ? node.value : node.name;

export default moduleExportName;
