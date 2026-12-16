import { defineProblem } from './rule.mjs';

const DIRECTIVE = /^\s*(?:eslint|oxlint)-(?:disable|enable)(?:-(?:next-)?line)?\b/;
const MESSAGE = 'Lint suppression directives are not allowed; fix the finding at its source.';

export default defineProblem(MESSAGE, (context) => ({
  Program() {
    context.sourceCode
      .getAllComments()
      .filter((comment) => DIRECTIVE.test(comment.value))
      .forEach((comment) => context.report({ loc: comment.loc, message: MESSAGE }));
  },
}));
