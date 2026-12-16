import { defineProblem } from './rule.mjs';

const OVERWRITE = 'This element is overwritten before its first value is read.';
const KEYED_WRITES = { add: 1, set: 2 };

const keyOf = (node) => {
  if (node?.type === 'Identifier') return `name ${node.name}`;
  return node?.type === 'Literal' ? `value ${node.value}` : undefined;
};

const assignedElement = ({ type, operator, left, right }) =>
  type === 'AssignmentExpression' && operator === '=' && left.type === 'MemberExpression'
    ? {
        collection: left.object,
        key: left.computed ? keyOf(left.property) : `value ${left.property.name}`,
        values: [right],
      }
    : undefined;

const keyedCall = ({ type, callee, arguments: args }) => {
  if (type !== 'CallExpression' || callee.type !== 'MemberExpression' || callee.computed) return;
  if (KEYED_WRITES[callee.property.name] !== args.length) return;
  const key = keyOf(args[0]);
  return {
    collection: callee.object,
    key: key && `${typeof args[0].value} ${key}`,
    values: args.slice(1),
  };
};

const mentions = (sourceCode, node, target) => {
  const textsOf = (part) => sourceCode.getTokens(part).map(({ value }) => value);
  const wanted = textsOf(target);
  const found = textsOf(node);
  return found.some((_, start) => wanted.every((text, offset) => found[start + offset] === text));
};

const writeIn = (sourceCode, { type, expression }) => {
  const write =
    type === 'ExpressionStatement'
      ? (assignedElement(expression) ?? keyedCall(expression))
      : undefined;
  if (write?.key === undefined) return undefined;
  const isRead = write.values.some((value) => mentions(sourceCode, value, write.collection));
  return isRead ? undefined : { collection: sourceCode.getText(write.collection), key: write.key };
};

export default {
  'no-element-overwrite': defineProblem(OVERWRITE, (context) => {
    const check = (statements) => {
      let written = { collection: undefined, keys: new Set() };
      statements.forEach((statement) => {
        const write = writeIn(context.sourceCode, statement);
        if (!write || write.collection !== written.collection) {
          written = { collection: write?.collection, keys: new Set() };
        }
        if (!write) return;
        if (written.keys.has(write.key)) context.report({ node: statement, message: OVERWRITE });
        written.keys.add(write.key);
      });
    };
    return {
      Program: ({ body }) => check(body),
      BlockStatement: ({ body }) => check(body),
      SwitchCase: ({ consequent }) => check(consequent),
    };
  }),
};
