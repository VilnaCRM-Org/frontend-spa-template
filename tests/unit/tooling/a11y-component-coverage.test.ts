import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../../..');
const COMPONENTS = path.join(ROOT, 'src/components');
const A11Y_SUITE = path.join(ROOT, 'tests/unit/a11y/ui-components.a11y.test.tsx');

const uiComponents = fs
  .readdirSync(COMPONENTS)
  .filter((name) => name.startsWith('ui-'))
  .filter((name) => fs.existsSync(path.join(COMPONENTS, name, 'index.tsx')));

describe('component accessibility coverage', () => {
  it('finds the UI components it guards', () => {
    expect(uiComponents).toContain('ui-async-section');
  });

  it.each(uiComponents)('%s is rendered by the component axe suite', (name) => {
    const suite = fs.readFileSync(A11Y_SUITE, 'utf8');
    const binding = new RegExp(`^import (\\w+) from '@/components/${name}';$`, 'm').exec(suite);

    expect(binding).not.toBeNull();
    const cases = suite.slice(suite.indexOf('ComponentCase[] ='), suite.indexOf('\ndescribe('));

    expect(cases).toMatch(new RegExp(`<${binding?.[1]}[\\s/>]`));
  });
});
