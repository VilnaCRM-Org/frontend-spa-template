import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { FEATURE_FILES, MODULE_FILES, fillPath, routePath } from '../../../plopfile';

const ROOT = process.cwd();
const MODULE = 'example';
const FEATURE = 'example-list';

const HELPERS: readonly (readonly [string, string])[] = [
  ['{{routePath module feature}}', routePath(MODULE, FEATURE)],
  ['{{constantCase module}}', 'EXAMPLE'],
  ['{{pascalCase feature}}', 'ExampleList'],
  ['{{camelCase feature}}', 'exampleList'],
  ['{{pascalCase module}}', 'Example'],
  ['{{snakeCase feature}}', 'example_list'],
  ['{{feature}}', FEATURE],
  ['{{module}}', MODULE],
];

const EDITED_AFTER_GENERATION: Readonly<Record<string, string>> = {
  'src/modules/example/package.json': 'the owner placeholder is filled from CODEOWNERS',
  'src/modules/example/README.md': 'the owner placeholder is filled from CODEOWNERS',
  'src/modules/example/features/example-list/i18n/en.json':
    'the title reads "Examples" and the catalog adds the formatting demo keys',
  'src/modules/example/features/example-list/i18n/uk.json':
    'the title is translated and the catalog adds the formatting demo keys',
  'src/modules/example/features/example-list/routes/index.ts':
    'the path is wired to the ROUTE_PATHS.exampleList key the app shell links to',
  'tests/e2e/modules/example/features/example-list/example-list.spec.ts':
    'the spec reads its copy from the catalog and adds the arrival-focus check',
};

const PRETTIER = path.join(ROOT, 'node_modules', 'prettier', 'bin', 'prettier.cjs');

const fillTemplate = (template: string): string =>
  HELPERS.reduce(
    (text, [placeholder, value]) => text.split(placeholder).join(value),
    readFileSync(path.join(ROOT, 'scripts', 'templates', template), 'utf8')
  );

const formatted = (text: string, file: string): string =>
  execFileSync(process.execPath, [PRETTIER, '--stdin-filepath', file], {
    cwd: ROOT,
    input: text,
    encoding: 'utf8',
  });

const generated = [...MODULE_FILES, ...FEATURE_FILES].map(({ template, path: target }) => ({
  template,
  file: fillPath(target, MODULE, FEATURE),
}));

describe('the example module is make new-module output', () => {
  it('checks every file the generator emits', () => {
    expect(generated.length).toBeGreaterThan(25);
  });

  it.each(generated.filter(({ file }) => !(file in EDITED_AFTER_GENERATION)))(
    'matches the rendered $template',
    ({ template, file }) => {
      const source = fillTemplate(template);

      expect(source).not.toContain('{{');
      expect(formatted(source, file)).toBe(readFileSync(path.join(ROOT, file), 'utf8'));
    }
  );

  it.each(Object.entries(EDITED_AFTER_GENERATION))(
    'keeps %s on the edited list only while it really differs (%s)',
    (file) => {
      const entry = generated.find((candidate) => candidate.file === file);
      expect(entry).toBeDefined();

      const source = fillTemplate((entry as { template: string }).template);
      expect(formatted(source, file)).not.toBe(readFileSync(path.join(ROOT, file), 'utf8'));
    }
  );
});
