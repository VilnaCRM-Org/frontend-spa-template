import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { NodePlopAPI } from 'plop';

import plopfile, { addPublicTypes, addRegistrarBinding, addTokenEntry } from '../../../plopfile';

const ROOT = process.cwd();
const TEMPLATES = path.join('scripts', 'templates');
const CONFIG = path.join('src', 'modules', 'orders', 'config');

const BINDING = {
  module: 'orders',
  feature: 'order-detail',
  tokens: 'ORDERS_TOKENS',
  tokenBase: 'OrderDetailRepository',
};

type Action = () => unknown;
type FeatureGenerator = { actions: (answers: Record<string, string>) => Action[] };

const words = (input: string): string[] => input.split('-');
const pascal = (input: string): string =>
  words(input)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
const camel = (input: string): string => pascal(input).replace(/^./, (c) => c.toLowerCase());
const constant = (input: string): string => words(input).join('_').toUpperCase();

const fillTemplate = (template: string, feature: string): string =>
  readFileSync(path.join(ROOT, TEMPLATES, template), 'utf8')
    .replaceAll('{{constantCase module}}', 'ORDERS')
    .replaceAll('{{pascalCase module}}', 'Orders')
    .replaceAll('{{pascalCase feature}}', pascal(feature))
    .replaceAll('{{module}}', 'orders')
    .replaceAll('{{feature}}', feature);

const tokens = fillTemplate('module/config/tokens.ts.hbs', 'order-list');
const registrar = fillTemplate('module/config/di.ts.hbs', 'order-list');
const barrel = fillTemplate('module/index.ts.hbs', 'order-list');
const INDEX = path.join('src', 'modules', 'orders', 'index.ts');

describe('addTokenEntry', () => {
  it('adds the token beside the one the module template generates', () => {
    const result = addTokenEntry(tokens, BINDING.tokenBase);

    expect(result).toContain("  OrderDetailRepository: Symbol('OrderDetailRepository'),\n");
    expect(result).toContain("  OrderListRepository: Symbol('OrderListRepository'),\n");
  });

  it('leaves a module that already has the token unchanged', () => {
    const once = addTokenEntry(tokens, BINDING.tokenBase);

    expect(addTokenEntry(once, BINDING.tokenBase)).toBe(once);
  });

  it('fails when the generated anchor is gone', () => {
    expect(() => addTokenEntry('export default {};\n', BINDING.tokenBase)).toThrow(
      'config/tokens.ts no longer exposes the generated Object.freeze anchor'
    );
  });
});

describe('addRegistrarBinding', () => {
  it('imports and registers the repository inside the generated register()', () => {
    const result = addRegistrarBinding(registrar, BINDING);
    const body = result.slice(result.indexOf('public register('), result.indexOf('\n  }\n'));

    expect(result).toContain(
      'import { OrderDetailRepositoryImpl } from ' +
        "'@/modules/orders/features/order-detail/repositories';\n"
    );
    expect(body).toContain('OrderListRepositoryImpl');
    expect(body).toContain(
      'container.registerSingleton(ORDERS_TOKENS.OrderDetailRepository, OrderDetailRepositoryImpl);'
    );
  });

  it('leaves a registrar that already has the binding unchanged', () => {
    const once = addRegistrarBinding(registrar, BINDING);

    expect(addRegistrarBinding(once, BINDING)).toBe(once);
  });

  it.each([
    ['imports', registrar.replace(/^import .*\n/gm, ''), 'import / register anchors'],
    ['register()', registrar.replace('public register(', 'public bind('), 'register anchors'],
    ['a closing line', registrar.split('\n  }\n')[0] ?? '', 'no longer closes register()'],
  ])('fails when the registrar has lost its %s', (_anchor, source, message) => {
    expect(() => addRegistrarBinding(source, BINDING)).toThrow(message);
  });
});

describe('addPublicTypes', () => {
  it('exports the types exactly as the module template does, after the existing ones', () => {
    expect(addPublicTypes(barrel, 'order-detail', 'OrderDetail')).toBe(
      `${barrel}\n${fillTemplate('module/index.ts.hbs', 'order-detail')}`
    );
  });

  it('leaves a module that already exports the types unchanged', () => {
    expect(addPublicTypes(barrel, 'order-list', 'OrderList')).toBe(barrel);
  });
});

describe('the feature generator', () => {
  let root: string;

  const read = (file: string): string => readFileSync(path.join(root, file), 'utf8');

  const write = (file: string, content: string): void => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), content);
  };

  const featureActions = (): Action[] => {
    const generators = new Map<string, FeatureGenerator>();
    const helpers: Record<string, (input: string) => string> = {
      camelCase: camel,
      pascalCase: pascal,
      constantCase: constant,
    };
    plopfile({
      getPlopfilePath: () => root,
      getHelper: (name: string) => helpers[name],
      setHelper: () => undefined,
      renderString: (template: string) => template,
      setGenerator: (name: string, config: FeatureGenerator) => generators.set(name, config),
    } as unknown as NodePlopAPI);
    return generators.get('feature')?.actions({ module: 'orders', feature: 'order-detail' }) ?? [];
  };

  beforeEach(() => {
    jest.spyOn(process.stdout, 'write').mockReturnValue(true);
    root = mkdtempSync(path.join(tmpdir(), 'feature-generator-'));
    cpSync(path.join(ROOT, TEMPLATES), path.join(root, TEMPLATES), { recursive: true });
    write('config/module-shape.json', readFileSync('config/module-shape.json', 'utf8'));
    write('src/i18n/localization.json', '{}\n');
    write(path.join(CONFIG, 'tokens.ts'), tokens);
    write(path.join(CONFIG, 'di.ts'), registrar);
    write(INDEX, barrel);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    rmSync(root, { recursive: true, force: true });
  });

  it('writes the feature and wires its repository into the module config', () => {
    const [writeFiles, writePlaceholders, wire] = featureActions();

    [writeFiles, writePlaceholders, wire].forEach((action) => action?.());

    expect(existsSync(path.join(root, 'src/modules/orders/features/order-detail/index.tsx'))).toBe(
      true
    );
    expect(read(path.join(CONFIG, 'tokens.ts'))).toBe(addTokenEntry(tokens, BINDING.tokenBase));
    expect(read(path.join(CONFIG, 'di.ts'))).toBe(addRegistrarBinding(registrar, BINDING));
    expect(read(INDEX)).toBe(addPublicTypes(barrel, 'order-detail', 'OrderDetail'));
  });

  it('removes the feature and restores the config when the wiring fails', () => {
    write(path.join(CONFIG, 'di.ts'), 'export default {};\n');
    const [writeFiles, writePlaceholders, wire] = featureActions();
    writeFiles?.();
    writePlaceholders?.();

    expect(() => wire?.()).toThrow('no longer exposes the generated import / register anchors');

    expect(read(path.join(CONFIG, 'tokens.ts'))).toBe(tokens);
    expect(read(path.join(CONFIG, 'di.ts'))).toBe('export default {};\n');
    expect(read(INDEX)).toBe(barrel);
    ['src', 'tests/unit', 'tests/e2e'].forEach((tree) => {
      expect(existsSync(path.join(root, tree, 'modules/orders/features/order-detail'))).toBe(false);
    });
  });
});
