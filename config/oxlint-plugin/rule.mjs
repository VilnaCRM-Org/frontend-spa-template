export const defineProblem = (description, create) => ({
  meta: { type: 'problem', docs: { description }, schema: [] },
  create,
});

export const selectorRule = (description, selector) =>
  defineProblem(description, (context) => ({
    [selector]: (node) => context.report({ node, message: description }),
  }));
