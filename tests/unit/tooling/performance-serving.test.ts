// @jest-environment @stryker-mutator/jest-runner/jest-env/node

import fs from 'fs';
import path from 'path';

import { parseSync, type Declaration, type Expression, type Statement } from 'oxc-parser';

const projectRoot = path.resolve(__dirname, '..', '..', '..');

const readFile = (relativePath: string): string =>
  fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');

const readJson = <T>(relativePath: string): T => JSON.parse(readFile(relativePath)) as T;

const unwrapExpression = (node: Expression): Expression => {
  switch (node.type) {
    case 'ParenthesizedExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
    case 'TSTypeAssertion':
      return unwrapExpression(node.expression);
    default:
      return node;
  }
};

const constructsChunkRetryLoader = (node: Expression | null): boolean => {
  const inner = node === null ? null : unwrapExpression(node);
  return (
    inner?.type === 'NewExpression' &&
    inner.callee.type === 'Identifier' &&
    inner.callee.name === 'ChunkRetryLoader'
  );
};

const chunkLoaderNamesIn = (declaration: Statement | Declaration | null): string[] =>
  declaration?.type === 'VariableDeclaration'
    ? declaration.declarations
        .filter(({ init }) => constructsChunkRetryLoader(init))
        .flatMap(({ id }) => (id.type === 'Identifier' ? [id.name] : []))
    : [];

const chunkLoadersInStatement = (statement: Statement): string[] => {
  if (statement.type === 'TSExportAssignment') {
    return constructsChunkRetryLoader(statement.expression) ? ['default'] : [];
  }
  if (statement.type === 'ExportDefaultDeclaration') {
    return constructsChunkRetryLoader(statement.declaration as Expression) ? ['default'] : [];
  }
  return chunkLoaderNamesIn(
    statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
  );
};

const moduleLevelChunkLoadersOf = (source: string): string[] =>
  parseSync('probe.ts', source).program.body.flatMap(chunkLoadersInStatement);

// Static value-level module edges only: `import type` and an all-`type` specifier list are
// erased, and `import()` is a chunk boundary.
const TYPE_ONLY_SPECIFIERS = /^\{\s*type\s[^,}]+(?:,\s*type\s[^,}]+)*,?\s*\}$/;

const staticImportsOf = (source: string): string[] =>
  [...source.matchAll(/^(?:import|export)\s+(?!type\s)(?:([^'";]*?)\s+from\s+)?'([^']+)';$/gms)]
    .filter((match) => !TYPE_ONLY_SPECIFIERS.test((match[1] ?? '').trim()))
    .map((match) => match[2] ?? '');

const MODULE_EXTENSIONS = ['.ts', '.tsx', '.js', '/index.ts', '/index.tsx', '/index.js'];

const resolveLocalModule = (importer: string, specifier: string): string | null => {
  const aliased = specifier.replace(/^@\//, 'src/');
  const isLocal = aliased.startsWith('src/') || specifier.startsWith('.');
  if (!isLocal || /\.(css|json|svg)$/.test(aliased)) return null;
  const base = specifier.startsWith('.') ? path.join(path.dirname(importer), specifier) : aliased;
  const found = MODULE_EXTENSIONS.map((extension) => `${base}${extension}`).find((candidate) =>
    fs.existsSync(path.join(projectRoot, candidate))
  );
  if (!found) throw new Error(`Unresolved eager import ${specifier} in ${importer}`);
  return found;
};

interface EagerGraph {
  readonly files: ReadonlySet<string>;
  readonly muiEdges: readonly string[];
}

const eagerGraphOf = (entry: string, read: (file: string) => string = readFile): EagerGraph => {
  const files = new Set<string>();
  const muiEdges: string[] = [];
  const pending = [entry];

  while (pending.length > 0) {
    const file = pending.pop() ?? '';
    if (!files.has(file)) {
      files.add(file);
      for (const specifier of staticImportsOf(read(file))) {
        const local = resolveLocalModule(file, specifier);
        if (local) pending.push(local);
        else if (specifier.startsWith('@mui/')) muiEdges.push(`${file} -> ${specifier}`);
      }
    }
  }

  return { files, muiEdges };
};

describe('performance serving config', () => {
  it('ships immutable cache headers for built static assets', () => {
    const serveConfig = readJson<{
      headers?: Array<{
        source?: string;
        headers?: Array<{ key?: string; value?: string }>;
      }>;
    }>('serve.json');

    const staticAssetRule = serveConfig.headers?.find((rule) => rule.source === '/static/**');

    expect(staticAssetRule).toBeDefined();
    expect(staticAssetRule?.headers).toContainEqual({
      key: 'Cache-Control',
      value: 'public, max-age=31536000, immutable',
    });
  });

  it('loads the explicit serve config in the production image', () => {
    const dockerfile = readFile('Dockerfile');

    expect(dockerfile).toContain('COPY --chown=node:node serve.json ./serve.json');
    expect(dockerfile).toContain('"/app/serve.json"');
  });

  it('renders runtime configuration at container start without changing the serve command', () => {
    const dockerfile = readFile('Dockerfile');

    // The ENTRYPOINT renders APP_CONFIG_* into the built HTML shell, then execs CMD (issue #145).
    expect(dockerfile).toContain(
      'COPY --chown=node:node scripts/docker-entrypoint.sh scripts/render-app-config.js ' +
        'scripts/render-security-headers.js scripts/security-headers.js ./scripts/'
    );
    expect(dockerfile).toContain('ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]');

    // The serve command itself must stay byte-identical: the entrypoint wraps it, never
    // replaces it, so the production image keeps serving `dist` with the explicit serve config.
    expect(dockerfile).toContain(
      'CMD ["serve", "-s", "dist", "-l", "tcp://0.0.0.0:3001", "-c", "/app/serve.json", ' +
        '"--no-request-logging"]'
    );
  });

  it('reads runtime configuration at boot synchronously, free of fetch, zod and tsyringe', () => {
    // Issue #145. The runtime config lives inline in the HTML shell precisely so that reading it
    // costs nothing on the critical path. Two regressions this pins against, both of which would
    // blow the auth-page Lighthouse mobile budget (lighthouse/lighthouserc.mobile.js):
    //   * an `await fetch('/app-config.json')` before render() is invisible to the preload
    //     scanner, so it serializes a full round trip onto FCP and LCP;
    //   * importing `@/config/runtime/app-config` (zod), or the tsyringe composition root, from
    //     the entry module drags both into the eager entrypoint chunk — the exact cost the
    //     deferred-DI auth store was built to avoid.
    const entrySource = readFile('src/index.tsx');
    const guardSource = readFile('src/config/runtime/runtime-config-bootstrap-guard.ts');
    // Comments legitimately discuss `await` and `fetch`; the gate is about executable code.
    const stripComments = (code: string): string =>
      code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

    expect(entrySource).toContain(
      "import runtimeConfigBootstrapGuard from '@/config/runtime/runtime-config-bootstrap-guard';"
    );
    expect(entrySource).toContain('runtimeConfigBootstrapGuard.check()');
    expect(guardSource).toContain("import appConfigSource from './app-config-source';");
    expect(guardSource).toContain('appConfigSource.load()');

    for (const code of [entrySource, guardSource].map(stripComments)) {
      expect(code).not.toMatch(/\bawait\b/);
      expect(code).not.toContain('fetch(');
      expect(code).not.toContain("'@/config/dependency-injection-config'");
      expect(code).not.toContain("'@/config/runtime/app-config'");
      expect(code).not.toContain("from 'zod'");
      expect(code).not.toContain("'./app-config'");
    }
  });

  it('does not inject preload hints for every async chunk into the HTML shell', () => {
    const rsbuildConfigSource = readFile('rsbuild.config.ts');

    expect(rsbuildConfigSource).not.toContain('preload: true');
  });

  it('preloads only the three Golos weights the home page paints with', () => {
    const rsbuildConfigSource = readFile('rsbuild.config.ts');
    const preload = /preload: \{\s*type: '([^']+)',\s*include: \[\/(.+)\/\],\s*\}/.exec(
      rsbuildConfigSource
    );
    const include = new RegExp(preload?.[2] ?? '(?!)');

    expect(preload?.[1]).toBe('initial');
    expect(
      [
        'static/font/golos-text-regular.2164d6851e61f5db.woff2',
        'static/font/golos-text-semi-bold.32b28e4dfd8e3b25.woff2',
        'static/font/golos-text-bold.396338c5cc35a2e3.woff2',
      ].every((file) => include.test(file))
    ).toBe(true);
    expect(
      [
        'static/font/golos-text-extra-bold.0a1b2c3d4e5f6a7b.woff2',
        'static/font/golos-text-medium.0a1b2c3d4e5f6a7b.woff2',
        'static/font/golos-text-black.0a1b2c3d4e5f6a7b.woff2',
        'static/font/inter-regular.0a1b2c3d4e5f6a7b.woff2',
        'static/js/index.0a1b2c3d.js',
      ].some((file) => include.test(file))
    ).toBe(false);
  });

  it('does not enable global async chunk prefetching for the HTML shell', () => {
    const rsbuildConfigSource = readFile('rsbuild.config.ts');

    expect(rsbuildConfigSource).not.toContain('prefetch: {');
    expect(rsbuildConfigSource).not.toContain("type: 'async-chunks'");
  });

  it('keeps route-level code splitting via the module-owned route contracts', () => {
    const mapperSource = readFile('src/routes/route-mapper.tsx');
    const appRoutesSource = readFile('src/routes/app-routes.ts');
    const exampleRoutesSource = readFile(
      'src/modules/example/features/example-list/routes/index.ts'
    );
    const routesSource = readFile('src/routes/routes.tsx');
    const rootLayoutSource = readFile('src/components/layouts/root-layout.tsx');

    expect(mapperSource).toContain('lazy(() => loader.load())');
    expect(mapperSource).toContain('new ChunkRetryLoader<PageModule>(route.load)');

    expect(appRoutesSource).toMatch(
      /import\(\s*\/\* webpackChunkName: "home" \*\/\s*'@\/features\/home'\)/
    );
    ['privacy-policy', 'terms-of-use'].forEach((page) => {
      expect(appRoutesSource).toMatch(
        new RegExp(
          String.raw`import\(\s*/\* webpackChunkName: "legal-page" \*/\s*` +
            String.raw`'@/features/${page}'\)`
        )
      );
      expect(staticImportsOf(appRoutesSource)).not.toContain(`@/features/${page}`);
    });
    ['not-found/not-found', 'forbidden/forbidden', 'server-error/server-error'].forEach((page) => {
      expect(appRoutesSource).toMatch(
        new RegExp(
          String.raw`import\(\s*/\* webpackChunkName: "error-page" \*/\s*` +
            String.raw`'@/components/${page}'\)`
        )
      );
    });
    expect(exampleRoutesSource).toMatch(
      /import\(\s*\/\* webpackChunkName: "example-list" \*\/\s*'\.\.'\)/
    );
    expect(staticImportsOf(readFile('src/routes/registry.ts'))).toContain(
      '@/modules/example/features/example-list/routes'
    );

    expect(staticImportsOf(routesSource).filter((source) => source.includes('features'))).toEqual(
      []
    );
    expect(staticImportsOf(appRoutesSource)).not.toContain('@/features/home');
    expect(staticImportsOf(exampleRoutesSource)).not.toContain('..');
    expect(staticImportsOf("import Home from './home';\n")).toEqual(['./home']);

    expect(rootLayoutSource).toContain('<RouteFallback />');
    expect(rootLayoutSource).not.toContain('fallback={null}');
  });

  it('keeps the MUI theme engine off the eager path', () => {
    const { muiEdges } = eagerGraphOf('src/index.tsx');

    expect(muiEdges).toEqual(['src/providers/app-providers.tsx -> @mui/material/styles']);
    expect(readFile('src/providers/app-providers.tsx')).toContain(
      "import { StyledEngineProvider } from '@mui/material/styles';"
    );

    expect(readFile('src/routes/route-mapper.tsx')).toContain('new ThemedChunkLoader(');
    expect(readFile('src/components/layouts/footer-loader.ts')).toContain('new ThemedChunkLoader(');
    expect(readFile('src/components/error-boundary/error-page-loader.ts')).toContain(
      'new ThemedChunkLoader<ErrorPageProps>('
    );
    expect(readFile('src/components/error-boundary/error-page-loader.ts')).toMatch(
      /import\(\s*\/\* webpackChunkName: "error-page" \*\/\s*'@\/components\/error-page'\)/
    );
    expect(readFile('src/providers/mui-theme/mui-theme-shell-loader.ts')).toContain(
      'webpackChunkName: "mui-theme"'
    );
  });

  it('warms the shared error-page chunk and its font faces after load', () => {
    const appRoutesSource = readFile('src/routes/app-routes.ts');
    const errorPageLoaderSource = readFile('src/components/error-boundary/error-page-loader.ts');
    const entrySource = readFile('src/index.tsx');
    const errorRouteChunks = appRoutesSource.match(
      /webpackChunkName: "error-page" \*\/\s*'@\/components\/(not-found|forbidden|server-error)\//g
    );

    expect(errorRouteChunks).toHaveLength(3);
    expect(appRoutesSource.match(/webpackChunkName: "/g)).toHaveLength(6);
    expect(errorPageLoaderSource).toContain('webpackChunkName: "error-page"');

    const renderAt = entrySource.lastIndexOf('root.render(');
    const prefetchAt = entrySource.indexOf(
      [
        'new PostLoadPrefetcher<ErrorPageModule | void>({',
        '    items: [errorPageLoader, new FontFaceLoader(document.fonts, ERROR_PAGE_FONT_FACES)],',
        '  }).attach(window);',
      ].join('\n')
    );

    expect(prefetchAt).toBeGreaterThan(renderAt);
    expect(renderAt).toBeGreaterThan(entrySource.indexOf('} else {'));
    expect(entrySource).toContain(
      "import errorPageLoader from '@/components/error-boundary/error-page-loader';"
    );
    expect(entrySource).toContain(
      "import ERROR_PAGE_FONT_FACES from '@/components/error-page/config/error-page-fonts';"
    );
    expect(entrySource).not.toContain('ReloadingChunkLoader');
  });

  it('finds every module-level chunk-retry loader shape and ignores one built per mount', () => {
    const source = [
      "const plain = new ChunkRetryLoader(() => import('./a'));",
      "export const typed: ChunkRetryLoader<Module> = new ChunkRetryLoader(() => import('./b'));",
      'let multiline =',
      '  new ChunkRetryLoader(',
      "    () => import('./c')",
      '  );',
      "const cast = (new ChunkRetryLoader(() => import('./d')) as Loader);",
      "export default new ChunkRetryLoader(() => import('./e'));",
      'export function useLoader(): Loader {',
      "  const local = new ChunkRetryLoader(() => import('./f'));",
      '  return local;',
      '}',
      "const other = new OtherLoader(() => import('./g'));",
    ].join('\n');

    expect(moduleLevelChunkLoadersOf(source)).toEqual([
      'plain',
      'typed',
      'multiline',
      'cast',
      'default',
    ]);
    expect(
      moduleLevelChunkLoadersOf("export = new ChunkRetryLoader(() => import('./h'));")
    ).toEqual(['default']);
  });
});
