import 'reflect-metadata';
import '@testing-library/jest-dom';
import '@testing-library/react';
import { toHaveNoViolations } from 'jest-axe';

import { seedFaker } from './tests/builders/seed';
import { installConsoleGate } from './tests/console-gate/install';

seedFaker();
installConsoleGate();
expect.extend(toHaveNoViolations);

// jsdom does not provide a global fetch. The stub rejects every call so a unit test cannot reach
// the network by accident; tests that exercise network code stub it.
if (!globalThis.fetch) {
  globalThis.fetch = (() =>
    Promise.reject(new Error('fetch is not implemented in this test environment'))) as typeof fetch;
}
