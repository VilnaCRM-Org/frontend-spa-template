const { pages } = require('./constants');
const { lighthouse: lh } = require('../config/performance-budget.json');

module.exports = {
  ci: {
    collect: {
      url: pages,
      numberOfRuns: 3,
      settings: {
        formFactor: 'mobile',
        screenEmulation: {
          mobile: true,
          width: 360,
          height: 640,
          deviceScaleFactor: 3,
          disabled: false,
        },
        emulatedUserAgent:
          'Mozilla/5.0 (Linux; Android 10; Pixel 5) AppleWebKit/537.36 ' +
          '(KHTML, like Gecko) Chrome/144.0.7559.59 Mobile Safari/537.36',
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: 'lhci-reports-mobile',
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['error', { minScore: 0.95 }],
        'categories:seo': ['error', { minScore: 0.95 }],
        // Resource-weight budgets (issue #117): fail CI on large byte regressions
        // independent of the category scores above, which are preserved unchanged.
        // Values sourced from config/performance-budget.json (single source of truth).
        'resource-summary:script:size': [
          'error',
          { maxNumericValue: lh.scriptSizeBytes, aggregationMethod: 'pessimistic' },
        ],
        'resource-summary:total:size': [
          'error',
          { maxNumericValue: lh.totalSizeBytes, aggregationMethod: 'pessimistic' },
        ],
        'resource-summary:script:count': [
          'warn',
          { maxNumericValue: lh.scriptCountWarn, aggregationMethod: 'pessimistic' },
        ],
      },
    },
  },
};
