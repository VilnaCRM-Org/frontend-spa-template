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
