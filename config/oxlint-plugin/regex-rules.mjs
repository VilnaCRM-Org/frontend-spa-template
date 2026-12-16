import { RegExpParser, visitRegExpAST } from '@eslint-community/regexpp';

import { defineProblem } from './rule.mjs';

const parser = new RegExpParser();

const parsePattern = ({ pattern, flags }) =>
  parser.parsePattern(pattern, 0, pattern.length, {
    unicode: flags.includes('u'),
    unicodeSets: flags.includes('v'),
  });

const regexRule = (message, findOffence) =>
  defineProblem(message, (context) => ({
    'Literal[regex]'(node) {
      let offence = false;
      const report = () => {
        offence = true;
      };
      findOffence(parsePattern(node.regex), report);
      if (offence) context.report({ node, message });
    },
  }));

const isAnchor = (element) =>
  element?.type === 'Assertion' && (element.kind === 'start' || element.kind === 'end');
const startsAnchored = ({ elements }) => isAnchor(elements[0]);
const endsAnchored = ({ elements }) => isAnchor(elements.at(-1));

const hasLooseAnchor = ({ alternatives }) => {
  if (alternatives.length < 2) return false;
  const [first] = alternatives;
  const last = alternatives.at(-1);
  const isTrimIdiom = alternatives.length === 2 && startsAnchored(first) && endsAnchored(last);
  const isAnchoredInside =
    endsAnchored(first) ||
    startsAnchored(last) ||
    alternatives.slice(1, -1).some((inner) => startsAnchored(inner) || endsAnchored(inner));
  return !isTrimIdiom && !isAnchoredInside && (startsAnchored(first) || endsAnchored(last));
};

const isGroup = ({ type }) => type === 'Group' || type === 'CapturingGroup';

const matchesEmpty = (element) => {
  if (element.type === 'Assertion') return true;
  if (element.type === 'Quantifier') return element.min === 0 || matchesEmpty(element.element);
  return (
    isGroup(element) && element.alternatives.some(({ elements }) => elements.every(matchesEmpty))
  );
};

const onAlternatives = (pattern, check) => {
  const visit = (node) => check(node.alternatives);
  visitRegExpAST(pattern, {
    onPatternEnter: visit,
    onGroupEnter: visit,
    onCapturingGroupEnter: visit,
    onAssertionEnter: (node) => node.alternatives && visit(node),
  });
};

const GROUP_REFERENCE = /\$(?:\$|&|`|'|(\d{1,2})|<([^>]*)>)/g;
const MISSING_GROUP = 'The replacement refers to a group the pattern does not have.';

const groupsOf = (pattern) => {
  const names = new Set();
  let count = 0;
  visitRegExpAST(pattern, {
    onCapturingGroupEnter({ name }) {
      count += 1;
      if (name) names.add(name);
    },
  });
  return { count, names };
};

const isMissing = ({ count, names }, [, index, name]) => {
  if (index === undefined) return name !== undefined && !names.has(name);
  const exists = (digits) => Number(digits) >= 1 && Number(digits) <= count;
  return !exists(index) && !exists(index[0]);
};

const existingGroups = defineProblem(MISSING_GROUP, (context) => ({
  'CallExpression[callee.property.name=/^replace(?:All)?$/]'(node) {
    const [search, replacement] = node.arguments;
    if (!search?.regex || typeof replacement?.value !== 'string') return;
    const groups = groupsOf(parsePattern(search.regex));
    const references = [...replacement.value.matchAll(GROUP_REFERENCE)];
    if (references.some((reference) => isMissing(groups, reference))) {
      context.report({ node: replacement, message: MISSING_GROUP });
    }
  },
}));

export default {
  'anchor-precedence': regexRule(
    'An anchor applies to one alternative only; group the alternatives.',
    (pattern, report) => hasLooseAnchor(pattern) && report()
  ),
  'empty-string-repetition': regexRule(
    'This repeats a group that can match the empty string.',
    (pattern, report) =>
      visitRegExpAST(pattern, {
        onQuantifierEnter({ max, element }) {
          if (max > 1 && isGroup(element) && matchesEmpty(element)) report();
        },
      })
  ),
  'existing-groups': existingGroups,
  'no-empty-alternatives': regexRule(
    'An empty alternative matches everywhere; remove it or make the group optional.',
    (pattern, report) =>
      onAlternatives(pattern, (alternatives) => {
        const hasEmpty = alternatives.some(({ elements }) => elements.length === 0);
        if (alternatives.length > 1 && hasEmpty) report();
      })
  ),
};
