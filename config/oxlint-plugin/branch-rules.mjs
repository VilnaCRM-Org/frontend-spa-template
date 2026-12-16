import { defineProblem, selectorRule } from './rule.mjs';

const EMPTY_BODIES = new Set(['', '{}', ';']);

const bodyText = (sourceCode, nodes) => nodes.map((node) => sourceCode.getText(node)).join('\n');

const ifBranches = (node) => {
  const branches = [];
  let current = node;
  while (current?.type === 'IfStatement') {
    branches.push(current.consequent);
    current = current.alternate;
  }
  return { branches: current ? [...branches, current] : branches, exhaustive: Boolean(current) };
};

const isElseIf = (node) => node.parent.type === 'IfStatement' && node.parent.alternate === node;

const statementsOf = (node) => (node.type === 'BlockStatement' ? node.body : [node]);

const caseBody = (clause) => {
  const statements = clause.consequent.flatMap(statementsOf);
  return statements.at(-1)?.type === 'BreakStatement' ? statements.slice(0, -1) : statements;
};

const allEqual = (texts) =>
  texts.length > 1 && !EMPTY_BODIES.has(texts[0]) && texts.every((text) => text === texts[0]);

const spansLines = (statements) =>
  statements.length > 0 && statements.at(-1).loc.end.line > statements[0].loc.start.line;

const ifBodies = (node) => {
  const { branches, exhaustive } = ifBranches(node);
  return { bodies: branches.map(statementsOf), exhaustive };
};

const switchBodies = (node) => ({
  bodies: node.cases.filter((clause) => clause.consequent.length > 0).map(caseBody),
  exhaustive: node.cases.some((clause) => clause.test === null),
});

const isExhaustivelyEqual = (sourceCode, { bodies, exhaustive }) =>
  exhaustive && allEqual(bodies.map((body) => bodyText(sourceCode, body)));

const ALL_DUPLICATED = 'Every branch does the same thing; remove the condition or fix a branch.';
const DUPLICATED = 'This branch repeats an earlier one; merge the conditions or fix the body.';

const noAllDuplicatedBranches = defineProblem(ALL_DUPLICATED, (context) => {
  const { sourceCode } = context;
  const report = (node) => context.report({ node, message: ALL_DUPLICATED });
  return {
    ConditionalExpression(node) {
      if (sourceCode.getText(node.consequent) === sourceCode.getText(node.alternate)) report(node);
    },
    IfStatement(node) {
      if (!isElseIf(node) && isExhaustivelyEqual(sourceCode, ifBodies(node))) report(node);
    },
    SwitchStatement(node) {
      if (isExhaustivelyEqual(sourceCode, switchBodies(node))) report(node);
    },
  };
});

const noDuplicatedBranches = defineProblem(DUPLICATED, (context) => {
  const { sourceCode } = context;
  const check = (chain) => {
    if (isExhaustivelyEqual(sourceCode, chain)) return;
    const seen = new Set();
    chain.bodies.filter(spansLines).forEach((body) => {
      const text = bodyText(sourceCode, body);
      if (seen.has(text)) context.report({ node: body[0], message: DUPLICATED });
      seen.add(text);
    });
  };
  return {
    IfStatement: (node) => !isElseIf(node) && check(ifBodies(node)),
    SwitchStatement: (node) => check(switchBodies(node)),
  };
});

const GRATUITOUS = 'An enclosing branch already decided this condition.';

const isReassigned = (sourceCode, identifier) => {
  const reference = sourceCode
    .getScope(identifier)
    .references.find((candidate) => candidate.identifier === identifier);
  const writes = reference?.resolved?.references.filter((candidate) => candidate.isWrite()) ?? [];
  return writes.some((write) => !write.init);
};

const isInsideBranchOf = (node, name) => {
  let child = node;
  let { parent } = node;
  while (parent) {
    if (
      parent.type === 'IfStatement' &&
      parent.test.type === 'Identifier' &&
      parent.test.name === name &&
      child !== parent.test
    ) {
      return true;
    }
    if (/Function/.test(parent.type)) return false;
    child = parent;
    parent = parent.parent;
  }
  return false;
};

const noGratuitousExpressions = defineProblem(GRATUITOUS, (context) => ({
  ':matches(IfStatement, ConditionalExpression) > Identifier.test'(node) {
    if (isReassigned(context.sourceCode, node)) return;
    if (isInsideBranchOf(node.parent, node.name)) context.report({ node, message: GRATUITOUS });
  },
}));

const booleanStatement =
  ':matches(ReturnStatement[argument.value=true], ReturnStatement[argument.value=false])';
const booleanBranch = `:matches(${booleanStatement}, BlockStatement[body.length=1]:has(> ${booleanStatement}))`;

export default {
  'no-all-duplicated-branches': noAllDuplicatedBranches,
  'no-duplicated-branches': noDuplicatedBranches,
  'no-gratuitous-expressions': noGratuitousExpressions,
  'no-inverted-boolean-check': selectorRule(
    'Use the opposite operator instead of negating a comparison.',
    "UnaryExpression[operator='!'] > BinaryExpression[operator=/^(?:===?|!==?)$/]"
  ),
  'no-redundant-boolean': selectorRule(
    'A boolean literal in this expression is redundant or decides it outright.',
    "LogicalExpression[operator=/^(?:&&|\\|\\|)$/] > Literal[raw=/^(?:true|false)$/], UnaryExpression[operator='!'] > Literal[raw=/^(?:true|false)$/]"
  ),
  'prefer-single-boolean-return': selectorRule(
    'Return the condition itself instead of branching to boolean literals.',
    `IfStatement:has(> ${booleanBranch}.consequent):has(> ${booleanBranch}.alternate)`
  ),
  'comma-or-logical-or-case': selectorRule(
    'A case label must be one value; list the values as separate cases.',
    "SwitchCase > LogicalExpression.test[operator='||'], SwitchCase > SequenceExpression.test"
  ),
};
