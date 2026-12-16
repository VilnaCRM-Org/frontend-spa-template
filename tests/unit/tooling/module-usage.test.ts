import exportedValues from '@tests/utils/module-usage/exported-values';
import { ALL_NAMES } from '@tests/utils/module-usage/module-reference';
import { edgesOf } from '@tests/utils/module-usage/module-references';

describe('module usage analyser', () => {
  it('records the names an import takes from a module', () => {
    expect(edgesOf('src/components/route-fallback/index.tsx')).toContainEqual({
      target: 'src/components/route-fallback/styles.ts',
      names: ['default'],
    });
  });

  it('records the original name behind a renamed re-export', () => {
    expect(edgesOf('src/config/env/index.ts')).toContainEqual({
      target: 'src/config/env/env.ts',
      names: ['default'],
    });
  });

  it('credits every name to a dynamic import that does not destructure', () => {
    expect(edgesOf('src/routes/app-routes.ts')).toContainEqual({
      target: 'src/features/home/index.tsx',
      names: [ALL_NAMES],
    });
  });

  it('ignores package imports', () => {
    const targets = edgesOf('src/components/route-fallback/index.tsx').map(({ target }) => target);

    expect(targets.every((target) => target.startsWith('src/'))).toBe(true);
  });

  it('lists named, default and re-exported values', () => {
    expect(exportedValues('src/styles/colors.ts')).toEqual(
      expect.arrayContaining(['paletteColors', 'customColors'])
    );
    expect(exportedValues('src/routes/app-routes.ts')).toEqual(['default']);
    expect(exportedValues('src/config/env/index.ts')).toEqual(
      expect.arrayContaining(['env', 'EnvSchema'])
    );
  });
});
