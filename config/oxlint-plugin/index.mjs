import branchRules from './branch-rules.mjs';
import collectionRules from './collection-rules.mjs';
import memberOrdering from './member-ordering.mjs';
import noSuppressionDirectives from './no-suppression-directives.mjs';
import regexRules from './regex-rules.mjs';
import valueRules from './value-rules.mjs';

export default {
  meta: { name: 'local' },
  rules: {
    ...branchRules,
    ...collectionRules,
    ...regexRules,
    ...valueRules,
    'member-ordering': memberOrdering,
    'no-suppression-directives': noSuppressionDirectives,
  },
};
