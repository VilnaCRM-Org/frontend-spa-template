import branchRules from './branch-rules.mjs';
import collectionRules from './collection-rules.mjs';
import gratuitousRule from './gratuitous-rule.mjs';
import memberOrdering from './member-ordering.mjs';
import noSuppressionDirectives from './no-suppression-directives.mjs';
import overwriteRule from './overwrite-rule.mjs';
import regexRules from './regex-rules.mjs';
import tryPromiseRule from './try-promise-rule.mjs';
import valueRules from './value-rules.mjs';

export default {
  meta: { name: 'local' },
  rules: {
    ...branchRules,
    ...collectionRules,
    ...gratuitousRule,
    ...overwriteRule,
    ...regexRules,
    ...tryPromiseRule,
    ...valueRules,
    'member-ordering': memberOrdering,
    'no-suppression-directives': noSuppressionDirectives,
  },
};
