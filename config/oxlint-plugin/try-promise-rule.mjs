import { defineProblem } from './rule.mjs';

const UNAWAITED =
  'This catch never sees a rejection: await the promise or handle it with .catch().';
const CALLS = new Set(['CallExpression', 'NewExpression', 'AwaitExpression']);

const isDiscarded = ({ type, parent }) =>
  type === 'CallExpression' && parent.type === 'UnaryExpression' && parent.operator === 'void';

const hasHandler = ({ callee }) =>
  callee.type === 'MemberExpression' && ['then', 'catch'].includes(callee.property.name);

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
      if (calls.length === 0 || !calls.every(isDiscarded)) return;
      if (calls.some(hasHandler)) return;
      context.report({ node, message: UNAWAITED });
    },
  })),
};
