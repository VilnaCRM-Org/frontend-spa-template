import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import moduleShape from '../../../config/module-shape.json';
import {
  FEATURE_FILES,
  MODULE_FILES,
  featurePaths,
  fillPath,
  modulePaths,
  routePath,
} from '../../../plopfile';

const ROOT = process.cwd();
const MODULE = 'example';
const FEATURE = 'example-list';

const HELPERS: readonly (readonly [string, string])[] = [
  ['{{routePath module feature}}', routePath(MODULE, FEATURE)],
  ['{{constantCase module}}', 'EXAMPLE'],
  ['{{pascalCase feature}}', 'ExampleList'],
  ['{{camelCase feature}}', 'exampleList'],
  ['{{pascalCase module}}', 'Example'],
  ['{{camelCase module}}', 'example'],
  ['{{snakeCase feature}}', 'example_list'],
  ['{{feature}}', FEATURE],
  ['{{module}}', MODULE],
];

interface HandEdit {
  reason: string;
  edits: readonly (readonly [string, string])[];
}

const OWNER = '@Kravalg';
const FORMATTING_KEYS_EN = `  },
  "formatting": {
    "updated_at": "Last updated {{value, datetime}}",
    "price": "Price: {{value, currency}}"
  }
}`;
const FORMATTING_KEYS_UK = `  },
  "formatting": {
    "updated_at": "Оновлено {{value, datetime}}",
    "price": "Ціна: {{value, currency}}"
  }
}`;

const EDITED_AFTER_GENERATION: Readonly<Record<string, HandEdit>> = {
  'src/modules/example/package.json': {
    reason: 'the owner placeholder is filled from CODEOWNERS',
    edits: [['"{{owner}}"', `"${OWNER}"`]],
  },
  'src/modules/example/README.md': {
    reason: 'the owner is filled and the intro names this test',
    edits: [
      [
        'feature=example-list`. This document is\n',
        'feature=example-list`; every file is that\n' +
          "generator's output except the hand edits named in\n" +
          '`tests/unit/tooling/example-module-generated.test.ts`, which fails when the two ' +
          'drift. This\n' +
          'document is\n',
      ],
      ['Owner: `{{owner}}`', `Owner: \`${OWNER}\``],
    ],
  },
  'src/modules/example/features/example-list/i18n/en.json': {
    reason: 'the title reads "Examples" and the catalog adds the formatting demo keys',
    edits: [
      ['"title": "{{titleCase feature}}"', '"title": "Examples"'],
      ['"loaded": "{{titleCase feature}} loaded"', '"loaded": "Examples loaded"'],
      ['  }\n}', FORMATTING_KEYS_EN],
    ],
  },
  'src/modules/example/features/example-list/i18n/uk.json': {
    reason: 'the title is translated and the catalog adds the formatting demo keys',
    edits: [
      ['"title": "{{titleCase feature}}"', '"title": "Приклади"'],
      ['  }\n}', FORMATTING_KEYS_UK],
    ],
  },
  'src/modules/example/features/example-list/routes/index.ts': {
    reason: 'the path is wired to the ROUTE_PATHS.exampleList key the app shell links to',
    edits: [
      [
        'import type { RouteModule }',
        "import ROUTE_PATHS from '@/routes/route-paths';\nimport type { RouteModule }",
      ],
      ["path: '/example/example-list',", 'path: ROUTE_PATHS.exampleList,'],
    ],
  },
  'tests/e2e/modules/example/features/example-list/example-list.spec.ts': {
    reason: 'the spec reads its copy from the catalog and adds the arrival-focus check',
    edits: [
      [
        "import { test, expect } from '@tests/e2e/utils/fixtures';\n",
        "import ROUTE_PATHS from '@/routes/route-paths';\n" +
          "import { test, expect } from '@tests/e2e/utils/fixtures';\n" +
          "import { t } from '@tests/e2e/utils/initialize-localization';\n",
      ],
      [
        "const exampleListPath = '/example/example-list';",
        'const exampleListPath = ROUTE_PATHS.exampleList;',
      ],
      [
        'const status = \'[role="status"]\';\n',
        'const status = \'[role="status"]\';\n' +
          "const loadingCopy: string = t('example_list.loading');\n" +
          "const errorCopy: string = t('example_list.error');\n",
      ],
      ["test.describe('{{titleCase feature}} page'", "test.describe('Example-List page'"],
      [
        "  test('announces a settled status",
        "  test('focuses the panel heading on arrival', async ({ page }) => {\n" +
          '    await page.goto(exampleListPath);\n\n' +
          '    await expect(page.locator(`${panel} h1`)).toBeFocused();\n' +
          "    await expect(page.locator(`${panel} h1`)).toHaveAttribute('tabindex', '-1');\n" +
          '  });\n\n' +
          "  test('announces a settled status",
      ],
      [
        '.not.toHaveText(/^(?:Loading…|Завантаження…)$/);\n    await',
        '.not.toHaveText(loadingCopy);\n    await',
      ],
      [
        '.not.toHaveText(/^(?:Loading…|Завантаження…)$/);\n\n    await expectNoAxe',
        '.not.toHaveText(loadingCopy);\n\n    await expectNoAxe',
      ],
      ['.not.toHaveText(/went wrong|Щось пішло не так/);', '.not.toHaveText(errorCopy);'],
    ],
  },
};

const applyEdits = (text: string, edits: HandEdit['edits']): string =>
  edits.reduce((current, [from, to]) => {
    expect(current.split(from)).toHaveLength(2);
    return current.replace(from, () => to);
  }, text);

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
    'reproduces %s from the rendered template plus its named hand edits',
    (file, { edits }) => {
      const entry = generated.find((candidate) => candidate.file === file);
      expect(entry).toBeDefined();

      const rendered = formatted(fillTemplate((entry as { template: string }).template), file);
      expect(rendered).not.toBe(readFileSync(path.join(ROOT, file), 'utf8'));
      expect(applyEdits(rendered, edits)).toBe(readFileSync(path.join(ROOT, file), 'utf8'));
    }
  );

  it.each(
    [
      ...modulePaths(moduleShape, MODULE, FEATURE),
      ...featurePaths(moduleShape, MODULE, FEATURE),
    ].filter((file) => file.endsWith('/.gitignore'))
  )('keeps the empty placeholder %s', (file) => {
    expect(existsSync(path.join(ROOT, file))).toBe(true);
    expect(readFileSync(path.join(ROOT, file), 'utf8')).toBe('');
  });
});
