import path from 'node:path';

import config from '../../../jest.config';

const ROOT = path.resolve(__dirname, '../../..');

const roots = (config.roots ?? []).map((root) => path.resolve(ROOT, root));

const included = (config.collectCoverageFrom ?? [])
  .filter((pattern) => !pattern.startsWith('!'))
  .map((pattern) => pattern.replace('<rootDir>', ROOT))
  .map((pattern) => pattern.split('/*')[0] ?? pattern);

describe('unit coverage roots', () => {
  it('collects coverage from source files', () => {
    expect(included).toContain(path.join(ROOT, 'src'));
  });

  it.each(included)('reports %s even when no test imports it', (base) => {
    expect(roots.some((root) => base === root || base.startsWith(`${root}${path.sep}`))).toBe(true);
  });
});
