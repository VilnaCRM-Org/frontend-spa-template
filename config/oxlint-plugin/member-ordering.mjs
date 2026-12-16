import { defineProblem } from './rule.mjs';

const GROUPS = [
  'signature',
  'field',
  'static block',
  'constructor',
  'accessor',
  'getter',
  'setter',
  'method',
];
const SCOPES = ['static', 'decorated', 'instance', 'abstract'];
const ACCESS = ['public', 'protected', 'private', '#private'];

const METHOD_GROUPS = {
  constructor: 'constructor',
  get: 'getter',
  set: 'setter',
  method: 'method',
};

const isFunctionField = (node) =>
  node.type === 'PropertyDefinition' &&
  ['ArrowFunctionExpression', 'FunctionExpression'].includes(node.value?.type);

const groupOf = (node) => {
  if (node.type === 'TSIndexSignature') return 'signature';
  if (node.type === 'StaticBlock') return 'static block';
  if (/AccessorProperty$/.test(node.type)) return 'accessor';
  if (/MethodDefinition$/.test(node.type)) return METHOD_GROUPS[node.kind];
  return isFunctionField(node) ? 'method' : 'field';
};

const scopeOf = (node) => {
  if (node.type.startsWith('TSAbstract')) return 'abstract';
  if (node.static) return 'static';
  return node.decorators?.length > 0 ? 'decorated' : 'instance';
};

const accessOf = (node) =>
  node.key?.type === 'PrivateIdentifier' ? '#private' : (node.accessibility ?? 'public');

const describe = (node) => {
  const group = groupOf(node);
  if (['signature', 'static block'].includes(group))
    return { rank: [GROUPS.indexOf(group), 0, 0], label: group };
  const scope = group === 'constructor' ? 'instance' : scopeOf(node);
  const access = accessOf(node);
  return {
    rank: [GROUPS.indexOf(group), SCOPES.indexOf(scope), ACCESS.indexOf(access)],
    label: `${access} ${scope} ${group}`,
  };
};

const compare = (left, right) => {
  const index = left.rank.findIndex((value, position) => value !== right.rank[position]);
  return index === -1 ? 0 : left.rank[index] - right.rank[index];
};

const isOverload = (node) => node.value?.type === 'TSEmptyBodyFunctionExpression';

export default defineProblem('Class members follow one declaration order.', (context) => ({
  ClassBody(body) {
    let highest = null;
    body.body
      .filter((node) => !isOverload(node))
      .forEach((node) => {
        const member = describe(node);
        if (highest && compare(member, highest) < 0) {
          context.report({
            node,
            message: `A ${member.label} must be declared before every ${highest.label}.`,
          });
          return;
        }
        highest = member;
      });
  },
}));
