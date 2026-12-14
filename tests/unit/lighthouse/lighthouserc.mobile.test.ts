import desktopConfig from '../../../lighthouse/lighthouserc.desktop';
import mobileConfig from '../../../lighthouse/lighthouserc.mobile';

describe('lighthouse mobile config', () => {
  it('keeps the mobile performance threshold strict enough to catch regressions', () => {
    expect(mobileConfig.ci.assert.assertions['categories:performance']).toEqual([
      'error',
      { minScore: 0.95, aggregationMethod: 'median-run' },
    ]);
  });

  it('holds every category at the 0.95 floor the template shipped with', () => {
    const { assertions } = mobileConfig.ci.assert;

    expect(assertions['categories:accessibility']).toEqual(['error', { minScore: 0.95 }]);
    expect(assertions['categories:bestPractices']).toEqual(['error', { minScore: 0.95 }]);
    expect(assertions['categories:seo']).toEqual(['error', { minScore: 0.95 }]);
  });
});

describe('lighthouse resource budgets', () => {
  it.each([
    ['mobile', mobileConfig],
    ['desktop', desktopConfig],
  ])('fails the %s run when any single run exceeds a byte budget', (_name, config) => {
    const { assertions } = config.ci.assert;

    [assertions['resource-summary:script:size'], assertions['resource-summary:total:size']].forEach(
      (assertion) => {
        expect(assertion).toEqual([
          'error',
          expect.objectContaining({ aggregationMethod: 'pessimistic' }),
        ]);
      }
    );
    expect(assertions['resource-summary:script:count']).toEqual([
      'warn',
      expect.objectContaining({ aggregationMethod: 'pessimistic' }),
    ]);
  });
});
