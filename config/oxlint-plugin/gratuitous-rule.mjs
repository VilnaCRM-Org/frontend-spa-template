import { defineProblem, isReassigned, variableOf } from './rule.mjs';

const GRATUITOUS = 'An enclosing branch already decided this condition.';

const isNegation = ({ type, operator }) => type === 'UnaryExpression' && operator === '!';
const isLogical = (node, operator) =>
  node.type === 'LogicalExpression' && node.operator === operator;
const isBranch = ({ type }) => type === 'IfStatement' || type === 'ConditionalExpression';

const decidedBy = (test) => {
  if (isLogical(test, '&&')) return [...decidedBy(test.left), ...decidedBy(test.right)];
  const operand = isNegation(test) ? test.argument : test;
  return operand.type === 'Identifier' ? [operand] : [];
};

const decidedIn = (branch, child) => {
  if (branch.consequent === child) return decidedBy(branch.test);
  return branch.alternate === child && branch.test.type === 'Identifier' ? [branch.test] : [];
};

const enclosingDecisions = (node) => {
  const decisions = [];
  let child = node;
  while (child.parent && !/Function/.test(child.parent.type)) {
    if (isBranch(child.parent)) decisions.push(...decidedIn(child.parent, child));
    child = child.parent;
  }
  return decisions;
};

const TRANSPARENT = /^(?:Parenthesized|TSAs|TSSatisfies|TSNonNull)Expression$/;

const isTested = (node) => {
  const { parent } = node;
  if (parent.type === 'LogicalExpression') {
    return (isLogical(parent, '&&') && parent.left === node) || isTested(parent);
  }
  if (TRANSPARENT.test(parent.type)) return isTested(parent);
  return isNegation(parent) || parent.test === node;
};

const isCondition = (node) => {
  const { parent } = node;
  if (isBranch(parent)) return parent.test === node;
  if (isLogical(parent, '||')) return parent.left === node;
  return isNegation(parent) || (isLogical(parent, '&&') && isTested(node));
};

const noGratuitousExpressions = defineProblem(GRATUITOUS, (context) => {
  const { sourceCode } = context;
  return {
    Identifier(node) {
      if (!isCondition(node)) return;
      const variable = variableOf(sourceCode, node);
      if (!variable || isReassigned(variable)) return;
      const isSame = (decision) => variableOf(sourceCode, decision) === variable;
      if (enclosingDecisions(node).some(isSame)) context.report({ node, message: GRATUITOUS });
    },
  };
});

export default { 'no-gratuitous-expressions': noGratuitousExpressions };
