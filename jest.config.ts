import type { Config } from 'jest';

const { TEST_ENV } = process.env;
const defaultRoots = ['./tests/unit', './src', './scripts'];
const rootsMap: Record<string, string[]> = {
  integration: ['./tests/integration'],
};

const roots = rootsMap[TEST_ENV ?? ''] ?? defaultRoots;

const testEnvironment = '<rootDir>/tests/jsdom-fetch-environment.cjs';

const defaultTestMatch = ['<rootDir>/tests/unit/**/*.test.{ts,tsx,js,jsx}'];
const testMatchMap: Record<string, string[]> = {
  integration: ['<rootDir>/tests/integration/**/*.integration.test.{ts,tsx}'],
};

const testMatch = testMatchMap[TEST_ENV ?? ''] ?? defaultTestMatch;

const isIntegration = TEST_ENV === 'integration';
const coverageThreshold = {
  global: {
    branches: 100,
    functions: 100,
    lines: 100,
    statements: 100,
  },
};

const setupFiles: string[] = isIntegration
  ? ['<rootDir>/tests/integration/setup.ts']
  : ['<rootDir>/jest.setup.ts'];

const swcJest = (tsx: boolean): [string, Record<string, unknown>] => [
  '@swc/jest',
  {
    jsc: {
      target: 'es2022',
      parser: { syntax: 'typescript', tsx, decorators: true },
      transform: {
        legacyDecorator: true,
        decoratorMetadata: true,
        useDefineForClassFields: false,
        react: { runtime: 'automatic' },
      },
    },
    module: { type: 'commonjs' },
  },
];

const config: Config = {
  clearMocks: true,
  workerIdleMemoryLimit: '1500MB',
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageProvider: 'babel',
  coveragePathIgnorePatterns: ['/node_modules/'],
  collectCoverageFrom: [
    '<rootDir>/src/**/*.{ts,tsx}',
    '<rootDir>/scripts/localization-generator.js',
    '<rootDir>/scripts/ci/ui-toolkit/**/*.mjs',
    '!<rootDir>/src/**/types/**',
    '!<rootDir>/src/**/types.ts',
    '!<rootDir>/src/**/*.d.ts',
    '!<rootDir>/src/**/*.stories.{ts,tsx}',
    '!<rootDir>/src/**/*.test.{ts,tsx}',
    '!<rootDir>/src/**/__mocks__/**',
    '!<rootDir>/src/**/__fixtures__/**',
    '!<rootDir>/src/test-utils/**',
    '!<rootDir>/src/index.tsx',
  ],

  roots,
  testEnvironment,
  testEnvironmentOptions: { customExportConditions: [''] },
  testMatch,
  transform: {
    '^.+\\.ts$': swcJest(false),
    '^.+\\.tsx$': swcJest(true),
    '/node_modules/oxc-parser/.+\\.js$': swcJest(false),
    '^.+\\.(js|mjs)$': [
      'babel-jest',
      {
        presets: [['@babel/preset-env', { targets: { node: 'current' } }]],
        plugins: ['./tests/babel-import-meta-plugin.cjs'],
      },
    ],
    '^.+\\.jsx$': [
      'babel-jest',
      {
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
        plugins: ['./tests/babel-import-meta-plugin.cjs'],
      },
    ],
  },
  transformIgnorePatterns: [
    [
      '/node_modules/(?!',
      '@faker-js/|msw/|@msw/|@mswjs/|@bundled-es-modules/|until-async/|rettime/|',
      'outvariant/|strict-event-emitter/|headers-polyfill/|is-node-process/|@open-draft/|',
      '@vilnacrm/ui-toolkit/|uuid/|react-router/|@remix-run/route-pattern/|cookie-es/|',
      'cookie/|set-cookie-parser/|tough-cookie/|oxc-parser/',
      ')',
    ].join(''),
    '\\.pnp\\.[^\\/]+$',
  ],
  setupFilesAfterEnv: setupFiles,
  modulePathIgnorePatterns: ['<rootDir>/.stryker-tmp/'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'mts', 'json', 'node'],
  moduleNameMapper: {
    '^@tests/(.*)$': '<rootDir>/tests/$1',
    '\\.svg$': '<rootDir>/tests/__mocks__/svg-stub.ts',
    '^@scripts/(.*)$': '<rootDir>/scripts/$1',
    '^@stories/(.*)$': '<rootDir>/.storybook/$1',
    '^@vilnacrm/ui-toolkit/([a-z-]+)$': '<rootDir>/node_modules/@vilnacrm/ui-toolkit/build/$1.mjs',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^(\\.{1,2}/.+)\\.js$': '$1',
  },
  coverageThreshold,
};

export default config;
