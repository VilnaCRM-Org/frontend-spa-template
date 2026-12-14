import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  checkQueries,
  checkReadme,
  checkResolution,
  parsePolicy,
  readDeclaredQueries,
  readJson,
  resolveFamilies,
} from './browser-support';
import { reportViolations } from './violation-table';

const GATE = 'browser-support';

/** Fixed repository paths; never taken from argv so the gate stays path-injection safe. */
const ROOT = process.cwd();
const POLICY_PATH = resolve(ROOT, 'config', 'browser-support.json');
const PACKAGE_PATH = resolve(ROOT, 'package.json');
const README_PATH = resolve(ROOT, 'README.md');

const policy = parsePolicy(readJson(POLICY_PATH), POLICY_PATH);
const violations = [
  ...checkQueries(policy, readDeclaredQueries(PACKAGE_PATH)),
  ...checkResolution(policy, resolveFamilies(policy.queries)),
  ...checkReadme(policy, readFileSync(README_PATH, 'utf8')),
];

const familyCount = Object.keys(policy.families).length;
process.exitCode = reportViolations(
  GATE,
  violations,
  `${GATE}: ${familyCount} browser families match ${policy.baseline} ` +
    `with output.polyfill "${policy.polyfill}".`
);
