import { defineProblem } from './rule.mjs';

const isUseState = (init) =>
  init?.type === 'CallExpression' &&
  (init.callee.name === 'useState' || init.callee.property?.name === 'useState');

const USELESS_SET = 'Setting state to its current value does nothing.';

const noUselessReactSetstate = defineProblem(USELESS_SET, (context) => ({
  "VariableDeclarator[id.type='ArrayPattern']"(node) {
    const [state, setter] = node.id.elements;
    if (!isUseState(node.init) || state?.type !== 'Identifier' || !setter) return;
    const declared = context.sourceCode.getDeclaredVariables(node);
    const referencesTo = (name) =>
      declared.find((variable) => variable.name === name)?.references ?? [];
    const stateReads = new Set(referencesTo(state.name).map(({ identifier }) => identifier));
    referencesTo(setter.name)
      .map(({ identifier }) => identifier.parent)
      .filter((parent) => parent.type === 'CallExpression' && stateReads.has(parent.arguments[0]))
      .forEach((call) => context.report({ node: call, message: USELESS_SET }));
  },
}));

const REDUNDANT = 'Every assignment gives this variable the value it already holds.';

const noRedundantAssignments = defineProblem(REDUNDANT, (context) => ({
  "VariableDeclarator[id.type='Identifier'][init.type='Literal']"(node) {
    const [variable] = context.sourceCode.getDeclaredVariables(node);
    const writes = variable.references.filter(
      (reference) => reference.isWrite() && !reference.init
    );
    const repeatsInit = ({ identifier }) =>
      identifier.parent.type === 'AssignmentExpression' &&
      identifier.parent.operator === '=' &&
      identifier.parent.right.type === 'Literal' &&
      identifier.parent.right.raw === node.init.raw;
    if (writes.length > 0 && writes.every(repeatsInit)) {
      context.report({ node: writes[0].identifier.parent, message: REDUNDANT });
    }
  },
}));

export default {
  'no-redundant-assignments': noRedundantAssignments,
  'no-useless-react-setstate': noUselessReactSetstate,
};
