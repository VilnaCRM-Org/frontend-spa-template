type ForbiddenRule = {
  name: string;
  severity: string;
  from: { path: string };
  to: { path: string; pathNot: string };
};

type DepcruiseConfig = { forbidden: ForbiddenRule[] };

const depcruise = require('../../../.dependency-cruiser.js') as DepcruiseConfig;

const rule = depcruise.forbidden.find(
  (candidate) => candidate.name === 'no-routes-import-feature-internals'
) as ForbiddenRule;

const matches = (pattern: string, value: string): boolean => new RegExp(pattern).test(value);

// A module owns its routes; the shell mounts a feature only through its
// routes/index contract barrel. The deep page and component paths are the
// deliberate violations the rule must reject (issue #105).
const barrel = 'src/modules/example/features/example-list/routes/index.ts';
const deepPage = 'src/modules/example/features/example-list/routes/example-list/index.tsx';
const component =
  'src/modules/example/features/example-list/components/example-list-panel/index.tsx';

describe('route registry dependency-cruiser boundary (issue #105)', () => {
  it('errors when the routes shell reaches into a feature internal', () => {
    expect(rule).toBeDefined();
    expect(rule.severity).toBe('error');
    expect(new RegExp(rule.from.path).test('src/routes/registry.ts')).toBe(true);
    expect(new RegExp(rule.to.path).test(deepPage)).toBe(true);
  });

  it('allows only the module-owned route contract barrel', () => {
    expect(matches(rule.to.pathNot, barrel)).toBe(true);
    expect(matches(rule.to.pathNot, component)).toBe(false);
  });

  it('forbids the shell from deep-importing a feature page (bypassing the contract)', () => {
    expect(matches(rule.to.pathNot, deepPage)).toBe(false);
  });
});
