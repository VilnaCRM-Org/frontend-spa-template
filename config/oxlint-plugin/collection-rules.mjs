import { defineProblem, selectorRule } from './rule.mjs';

const COLLECTION_CLASSES = new Set(['Map', 'Set', 'WeakMap', 'WeakSet', 'Array']);
const WRITERS = new Set(['push', 'unshift', 'add', 'set', 'delete', 'clear', 'splice', 'fill']);
const FILLERS = new Set(['push', 'unshift', 'add', 'set', 'splice']);

const PURE_METHODS = [
  'trim|trimStart|trimEnd|toUpperCase|toLowerCase|padStart|padEnd|charAt|substring|replaceAll',
  'slice|concat|split|join|flat|toSorted|toReversed|toSpliced|toFixed',
  'includes|indexOf|lastIndexOf|startsWith|endsWith',
].join('|');
const CALLBACK_METHODS = 'map|filter|flatMap|some|every|findIndex';

const isEmptyCollection = (init) =>
  (init?.type === 'ArrayExpression' && init.elements.length === 0) ||
  (init?.type === 'NewExpression' &&
    COLLECTION_CLASSES.has(init.callee.name) &&
    init.arguments.length === 0);

const isCollection = (init) =>
  init?.type === 'ArrayExpression' ||
  (init?.type === 'NewExpression' && COLLECTION_CLASSES.has(init.callee.name));

const calledMethod = ({ identifier }) => {
  const member = identifier.parent;
  const isCall =
    member.type === 'MemberExpression' &&
    member.object === identifier &&
    !member.computed &&
    member.parent.type === 'CallExpression' &&
    member.parent.callee === member;
  return isCall ? member : null;
};

const isElementWrite = ({ identifier }) => {
  const member = identifier.parent;
  return (
    member.type === 'MemberExpression' &&
    member.object === identifier &&
    member.parent.type === 'AssignmentExpression' &&
    member.parent.left === member
  );
};

const isDiscardedWrite = (reference) => {
  const member = calledMethod(reference);
  if (member) {
    return WRITERS.has(member.property.name) && member.parent.parent.type === 'ExpressionStatement';
  }
  return (
    isElementWrite(reference) &&
    reference.identifier.parent.parent.parent.type === 'ExpressionStatement'
  );
};

const isElementRead = (reference) => {
  const { parent } = reference.identifier;
  return (
    parent.type === 'MemberExpression' &&
    parent.object === reference.identifier &&
    parent.computed &&
    !isElementWrite(reference) &&
    !['UpdateExpression', 'CallExpression'].includes(parent.parent.type)
  );
};

const isIterated = (parent, identifier) =>
  ['ForOfStatement', 'ForInStatement'].includes(parent.type) && parent.right === identifier;

const isContentRead = (reference) => {
  const { parent } = reference.identifier;
  const member = calledMethod(reference);
  if (member) return !FILLERS.has(member.property.name);
  return isElementRead(reference) || isIterated(parent, reference.identifier);
};

const collectionRule = (message, matches, isOffence) =>
  defineProblem(message, (context) => ({
    VariableDeclarator(node) {
      if (node.id.type !== 'Identifier' || !matches(node.init)) return;
      if (node.parent.parent.type === 'ExportNamedDeclaration') return;
      const [variable] = context.sourceCode.getDeclaredVariables(node);
      const uses = variable.references.filter((reference) => !reference.init);
      if (uses.length > 0 && uses.every(isOffence)) context.report({ node, message });
    },
  }));

export default {
  'no-empty-collection': collectionRule(
    'This collection is always empty where it is read.',
    isEmptyCollection,
    isContentRead
  ),
  'no-unused-collection': collectionRule(
    'This collection is filled but never read.',
    isCollection,
    isDiscardedWrite
  ),
  'no-collection-size-mischeck': selectorRule(
    'A length or size is never negative, so this comparison has one outcome.',
    'BinaryExpression[operator=/^(?:>=|<)$/][left.property.name=/^(?:length|size)$/][right.value=0]'
  ),
  'no-ignored-return': selectorRule(
    'This call only returns a value; use the result or remove the call.',
    [
      `ExpressionStatement > CallExpression[callee.property.name=/^(?:${PURE_METHODS})$/]`,
      `ExpressionStatement > CallExpression[callee.property.name=/^(?:${CALLBACK_METHODS})$/][arguments.0.type=/Function/]`,
    ].join(', ')
  ),
  'no-misleading-array-reverse': selectorRule(
    'reverse() and sort() change the array in place; copy it or use toReversed()/toSorted().',
    ':matches(VariableDeclarator, AssignmentExpression, ReturnStatement) > CallExpression[callee.property.name=/^(?:reverse|sort)$/][callee.object.type=/^(?:Identifier|MemberExpression)$/]'
  ),
  'reduce-initial-value': selectorRule(
    'reduce() without an initial value throws on an empty array.',
    'CallExpression[callee.property.name=/^reduce(?:Right)?$/][arguments.length=1]'
  ),
};
