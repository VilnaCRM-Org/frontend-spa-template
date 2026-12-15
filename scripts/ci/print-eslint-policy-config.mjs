// scripts/ci/print-eslint-policy-config.mjs
//
// Resolves the effective flat-config for a fixed set of representative source paths and
// prints one JSON blob to stdout. Consumed by tests/unit/config/eslint-policy.test.ts via a
// single child_process spawn (issue #165).
//
// WHY A CHILD PROCESS: jest.config.ts runs CJS Jest with no --experimental-vm-modules, and
// ESLint v9 loads the flat `eslint.config.mjs` via a native dynamic import() that fails inside
// Jest's vm context. Resolving the config in a plain `node` process here sidesteps that
// entirely; the test only parses this blob and asserts on it.
import { ESLint } from 'eslint';

// One representative real path per load-bearing override scope in eslint.config.mjs,
// including the hook EXEMPTION so a config edit that accidentally applies the no-static gate
// (issue #100) to hooks also goes red.
const SAMPLES = [
  'src/services/https-client/fetch-https-client.ts', // non-hook logic .ts — no-static gate (#100)
  'src/modules/example/features/example-list/components/example-list-panel/index.tsx', // component
  'src/lib/api-errors/types/validation-error.ts', // type-only file — type-purity gate (#88)
  'src/modules/example/features/example-list/hooks/use-example-list.ts', // hook — EXEMPT from #100
  'src/modules/example/config/tokens.ts', // module-shared layer — feature public-API ban (#107)
  'tests/e2e/modules/home.spec.ts', // Playwright spec — test-liveness gates (#167, #118, #144)
  'src/routes/route-composer.tsx', // route shell carve-out — TB-1 route block (#332)
  'src/services/locale-formatter/locale-formatter-core.ts', // sanctioned Intl boundary (#155, #332)
  'src/config/env/raw-env.ts', // process.env boundary (#112, #332)
];

const eslint = new ESLint({ cwd: process.cwd() });
const entries = await Promise.all(
  SAMPLES.map(async (file) => [file, { rules: (await eslint.calculateConfigForFile(file)).rules }])
);
process.stdout.write(JSON.stringify(Object.fromEntries(entries)));
