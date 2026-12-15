import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../../..');

const components = fs
  .readdirSync(path.join(ROOT, 'src/components'))
  .filter((name) => name.startsWith('ui-'));

const registered = fs
  .readFileSync(path.join(ROOT, 'docs/ui-toolkit.md'), 'utf8')
  .split('\n')
  .filter((line) => /^\|.*\|\s*(?:adopted|local)\s*\|/.test(line))
  .map((line) => line.split('|')[1] ?? '')
  .flatMap((cell) => cell.replace(/\([^)]*\)/g, '').match(/`[^`]+`/g) ?? [])
  .map((name) => name.slice(1, -1));

describe('ui-toolkit register', () => {
  it('lists every UI component exactly once', () => {
    expect(components).not.toHaveLength(0);
    expect(registered.filter((name) => name.startsWith('ui-')).sort()).toEqual(components.sort());
  });
});
