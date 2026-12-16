const carriedRules = require('./oxlint-carried-rules.js');

/** @type {import('oxlint').DummyRuleMap} */
const rules = {
  // Conditions and branches
  'no-constant-binary-expression': 'error',
  'no-dupe-else-if': 'error',
  'oxc/const-comparisons': 'error',
  'oxc/double-comparisons': 'error',
  'local/comma-or-logical-or-case': 'error',
  'local/no-all-duplicated-branches': 'error',
  'local/no-duplicated-branches': 'error',
  'local/no-gratuitous-expressions': 'error',
  'local/no-inverted-boolean-check': 'error',
  'local/no-redundant-boolean': 'error',
  'local/prefer-single-boolean-return': 'error',
  // Values, collections, and calls
  'array-callback-return': carriedRules['array-callback-return'],
  'for-direction': 'error',
  'no-bitwise': 'error',
  'no-new': 'error',
  'no-useless-assignment': 'error',
  'no-useless-return': 'error',
  'oxc/missing-throw': 'error',
  'typescript/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
  'typescript/no-floating-promises': 'error',
  'local/no-collection-size-mischeck': 'error',
  'local/no-element-overwrite': 'error',
  'local/no-empty-collection': 'error',
  'local/no-ignored-return': 'error',
  'local/no-misleading-array-reverse': 'error',
  'local/no-redundant-assignments': 'error',
  'local/no-try-promise': 'error',
  'local/no-unused-collection': 'error',
  'local/reduce-initial-value': 'error',
  // React
  'react-js/jsx-no-leaked-render': 'error',
  'react/set-state-in-render': 'error',
  'local/no-useless-react-setstate': 'error',
  // Regular-expression correctness (not ReDoS, which #173 owns)
  'local/anchor-precedence': 'error',
  'local/empty-string-repetition': 'error',
  'local/existing-groups': 'error',
  'local/no-empty-alternatives': 'error',
};

module.exports = rules;
