export const defineProblem = (description, create) => ({
  meta: { type: 'problem', docs: { description }, schema: [] },
  create,
});

export const variableOf = (sourceCode, identifier) =>
  sourceCode.getScope(identifier).references.find((entry) => entry.identifier === identifier)
    ?.resolved;

export const isReassigned = ({ references }) =>
  references.some((reference) => reference.isWrite() && !reference.init);

export const selectorRule = (description, selector) =>
  defineProblem(description, (context) => ({
    [selector]: (node) => context.report({ node, message: description }),
  }));
