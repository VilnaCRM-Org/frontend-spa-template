import { defineProblem } from './rule.mjs';

const UNAWAITED =
  'This catch never sees a rejection: await the promise or handle it with .catch().';
const CALLS = new Set(['CallExpression', 'NewExpression', 'AwaitExpression']);

const HANDLER_POSITION = { catch: 1, then: 2 };

const startsWork = ({ type, callee }) =>
  type === 'CallExpression' || (type === 'NewExpression' && callee.name === 'Promise');

const isDiscarded = (node) =>
  startsWork(node) && node.parent.type === 'UnaryExpression' && node.parent.operator === 'void';

const hasHandler = ({ callee, arguments: args }) =>
  callee.type === 'MemberExpression' && args.length >= HANDLER_POSITION[callee.property.name];

const outermostCalls = (visitorKeys, node) => {
  if (CALLS.has(node.type)) return [node];
  if (/Function/.test(node.type)) return [];
  return (visitorKeys[node.type] ?? [])
    .flatMap((key) => node[key])
    .filter(Boolean)
    .flatMap((child) => outermostCalls(visitorKeys, child));
};

export default {
  'no-try-promise': defineProblem(UNAWAITED, (context) => ({
    TryStatement(node) {
      if (!node.handler) return;
      const calls = outermostCalls(context.sourceCode.visitorKeys, node.block);
      if (!calls.every(isDiscarded) || calls.every(hasHandler)) return;
      context.report({ node, message: UNAWAITED });
    },
  })),
};
