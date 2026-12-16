// scripts/ci/bug-pattern-gate-fixtures.mjs
//
// Must-fail / must-pass coverage for the bug-pattern set in config/bug-pattern-rules.js (issue
// #136). `make lint-oxlint` proves `src/` obeys the rules AS CONFIGURED; it cannot tell a rule that
// is quiet because the code is clean from one that is quiet because an upgrade renamed it, a typed
// rule lost its type information, or a later override stopped reaching a scope. Every adopted rule
// is silent on `src/` today, so without this runner the whole set could go dead with CI green.
//
// Each rule gets one violating and one corrected snippet, linted by the real Oxlint binary under
// the repository's own configuration (scripts/ci/oxlint-sandbox.mjs). The universe is read from
// the configuration, never from a transcript. Spawned by tests/unit/tooling/bug-pattern-gate.test.ts.
import bugPatternRules from '../../config/bug-pattern-rules.js';

import { lintFixtures } from './oxlint-sandbox.mjs';
import { resolveOxlintConfig } from './resolve-oxlint-config.mjs';

// Representative paths per scope; the files need not exist. `src` probes must carry every adopted
// rule at error.
const PROBES = {
  src: {
    logic: 'src/services/__probe__.ts',
    component: 'src/components/__probe__.tsx',
    hook: 'src/modules/example/features/example-list/stores/use-__probe__.ts',
    featureComponent: 'src/modules/example/features/example-list/components/__probe__.tsx',
    routes: 'src/routes/__probe__.tsx',
    typeOnly: 'src/modules/example/types/__probe__.ts',
  },
  outOfScope: {
    unitTest: 'tests/unit/__probe__.test.ts',
    story: 'src/components/__probe__.stories.tsx',
  },
};

// One violating (`fail`) and one corrected (`pass`) snippet per case. The corrected snippet is the
// remediation the rule asks for, so it doubles as the documented fix pattern.
const FIXTURES = [
  {
    rule: 'local/no-all-duplicated-branches',
    ext: 'ts',
    fail: 'export const pick = (flag: boolean): number => (flag ? 1 : 1);',
    pass: 'export const pick = (flag: boolean): number => (flag ? 1 : 2);',
  },
  {
    rule: 'local/no-duplicated-branches',
    ext: 'ts',
    fail: [
      'export function route(kind: string, log: (m: string) => void): void {',
      "  if (kind === 'a') {",
      "    log('first');",
      "    log('second');",
      "  } else if (kind === 'b') {",
      "    log('third');",
      "  } else if (kind === 'c') {",
      "    log('first');",
      "    log('second');",
      '  }',
      '}',
    ].join('\n'),
    pass: [
      'export function route(kind: string, log: (m: string) => void): void {',
      "  if (kind === 'a' || kind === 'c') {",
      "    log('first');",
      "    log('second');",
      "  } else if (kind === 'b') {",
      "    log('third');",
      '  }',
      '}',
    ].join('\n'),
  },
  {
    rule: 'no-dupe-else-if',
    ext: 'ts',
    fail: [
      'export function label(code: number): string {',
      "  if (code === 1) return 'one';",
      "  else if (code === 1) return 'uno';",
      "  return 'other';",
      '}',
    ].join('\n'),
    pass: [
      'export function label(code: number): string {',
      "  if (code === 1) return 'one';",
      "  else if (code === 2) return 'two';",
      "  return 'other';",
      '}',
    ].join('\n'),
  },
  {
    rule: 'oxc/const-comparisons',
    ext: 'ts',
    fail: 'export const both = (a: number, b: number): boolean => a > b && a > b;',
    pass: 'export const both = (a: number, b: number): boolean => a > b && b > 0;',
  },
  {
    rule: 'local/no-gratuitous-expressions',
    ext: 'ts',
    fail: [
      'export function f(ready: boolean): string {',
      '  if (ready) {',
      "    if (ready) return 'go';",
      '  }',
      "  return 'wait';",
      '}',
    ].join('\n'),
    pass: [
      'export function f(ready: boolean, armed: boolean): string {',
      '  if (ready) {',
      "    if (armed) return 'go';",
      '  }',
      "  return 'wait';",
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/no-inverted-boolean-check',
    ext: 'ts',
    fail: 'export const differs = (a: number, b: number): boolean => !(a === b);',
    pass: 'export const differs = (a: number, b: number): boolean => a !== b;',
  },
  {
    rule: 'local/no-redundant-boolean',
    ext: 'ts',
    fail: 'export const on = (flag: boolean): boolean => flag && true;',
    pass: 'export const on = (flag: boolean): boolean => flag;',
  },
  {
    rule: 'local/prefer-single-boolean-return',
    ext: 'ts',
    fail: [
      'export function positive(n: number): boolean {',
      '  if (n > 0) {',
      '    return true;',
      '  } else {',
      '    return false;',
      '  }',
      '}',
    ].join('\n'),
    pass: 'export function positive(n: number): boolean {\n  return n > 0;\n}',
  },
  {
    rule: 'no-useless-return',
    ext: 'ts',
    fail: 'export function f(log: () => void): void {\n  log();\n  return;\n}',
    pass: 'export function f(log: () => void): void {\n  log();\n}',
  },
  {
    rule: 'local/comma-or-logical-or-case',
    ext: 'ts',
    fail: [
      'export function f(k: string): number {',
      '  switch (k) {',
      "    case 'a' || 'b':",
      '      return 1;',
      '    default:',
      '      return 0;',
      '  }',
      '}',
    ].join('\n'),
    pass: [
      'export function f(k: string): number {',
      '  switch (k) {',
      "    case 'a':",
      "    case 'b':",
      '      return 1;',
      '    default:',
      '      return 0;',
      '  }',
      '}',
    ].join('\n'),
  },
  {
    rule: 'no-bitwise',
    ext: 'ts',
    fail: [
      'export function f(a: boolean, b: boolean): string {',
      "  if (a & b) return 'both';",
      "  return 'not both';",
      '}',
    ].join('\n'),
    pass: [
      'export function f(a: boolean, b: boolean): string {',
      "  if (a && b) return 'both';",
      "  return 'not both';",
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: 'export function f(list: number[]): void {\n  list[0] = 1;\n  list[0] = 2;\n}',
    pass: 'export function f(list: number[]): void {\n  list[0] = 1;\n  list[1] = 2;\n}',
  },
  {
    rule: 'local/no-empty-collection',
    ext: 'ts',
    fail: [
      'export function f(log: (n: number) => void): void {',
      '  const items: number[] = [];',
      '  items.forEach((n) => log(n));',
      '}',
    ].join('\n'),
    pass: [
      'export function f(log: (n: number) => void, seed: number): void {',
      '  const items: number[] = [];',
      '  items.push(seed);',
      '  items.forEach((n) => log(n));',
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/no-unused-collection',
    ext: 'ts',
    fail: 'export function f(n: number): void {\n  const seen: number[] = [];\n  seen.push(n);\n}',
    pass: [
      'export function f(n: number): number[] {',
      '  const seen: number[] = [];',
      '  seen.push(n);',
      '  return seen;',
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/no-collection-size-mischeck',
    ext: 'ts',
    fail: 'export const any = (list: string[]): boolean => list.length >= 0;',
    pass: 'export const any = (list: string[]): boolean => list.length > 0;',
  },
  {
    rule: 'local/no-ignored-return',
    ext: 'ts',
    fail: 'export function f(name: string): string {\n  name.trim();\n  return name;\n}',
    pass: 'export function f(name: string): string {\n  return name.trim();\n}',
  },
  {
    rule: 'typescript/no-confusing-void-expression',
    ext: 'ts',
    fail: [
      'function notify(sink: (m: string) => void): void {',
      "  sink('done');",
      '}',
      'export function f(sink: (m: string) => void): unknown {',
      '  const result = notify(sink);',
      '  return result;',
      '}',
    ].join('\n'),
    pass: [
      'function notify(sink: (m: string) => void): void {',
      "  sink('done');",
      '}',
      'export function f(sink: (m: string) => void): void {',
      '  notify(sink);',
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/no-misleading-array-reverse',
    ext: 'ts',
    fail: [
      'export function f(list: number[]): number[] {',
      '  const reversed = list.reverse();',
      '  return reversed;',
      '}',
    ].join('\n'),
    pass: [
      'export function f(list: number[]): number[] {',
      '  const reversed = [...list].reverse();',
      '  return reversed;',
      '}',
    ].join('\n'),
  },
  {
    rule: 'array-callback-return',
    ext: 'ts',
    fail: 'export const doubled = (list: number[]): unknown[] => list.map((n) => {\n  n * 2;\n});',
    pass: 'export const doubled = (list: number[]): number[] => list.map((n) => n * 2);',
  },
  {
    rule: 'local/reduce-initial-value',
    ext: 'ts',
    fail: 'export const sum = (list: number[]): number => list.reduce((a, b) => a + b);',
    pass: 'export const sum = (list: number[]): number => list.reduce((a, b) => a + b, 0);',
  },
  {
    rule: 'no-useless-assignment',
    ext: 'ts',
    fail: [
      'export function f(a: number, b: number): number {',
      '  let total = a + b;',
      '  total = a * b;',
      '  return total;',
      '}',
    ].join('\n'),
    pass: [
      'export function f(a: number, b: number): number {',
      '  let total = a + b;',
      '  total = total * b;',
      '  return total;',
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/no-redundant-assignments',
    ext: 'ts',
    fail: [
      'export function f(busy: boolean): string {',
      "  let mode = 'idle';",
      '  if (busy) {',
      "    mode = 'idle';",
      '  }',
      '  return mode;',
      '}',
    ].join('\n'),
    pass: [
      'export function f(busy: boolean): string {',
      "  let mode = 'idle';",
      '  if (busy) {',
      "    mode = 'busy';",
      '  }',
      '  return mode;',
      '}',
    ].join('\n'),
  },
  {
    rule: 'no-useless-assignment',
    ext: 'ts',
    fail: 'export function f(n: number): number {\n  let i = n;\n  i = i++;\n  return i;\n}',
    pass: 'export function f(n: number): number {\n  let i = n;\n  i++;\n  return i;\n}',
  },
  {
    rule: 'no-useless-assignment',
    ext: 'ts',
    fail: 'export function f(n: number): number {\n  let x = n;\n  x =+ 1;\n  return x;\n}',
    pass: 'export function f(n: number): number {\n  let x = n;\n  x += 1;\n  return x;\n}',
  },
  {
    rule: 'for-direction',
    ext: 'ts',
    fail: [
      'export function f(log: (i: number) => void): void {',
      '  for (let i = 0; i < 10; i--) {',
      '    log(i);',
      '  }',
      '}',
    ].join('\n'),
    pass: [
      'export function f(log: (i: number) => void): void {',
      '  for (let i = 0; i < 10; i++) {',
      '    log(i);',
      '  }',
      '}',
    ].join('\n'),
  },
  {
    rule: 'oxc/missing-throw',
    ext: 'ts',
    fail: [
      'export function f(ok: boolean): void {',
      '  if (!ok) {',
      "    new Error('not ok');",
      '  }',
      '}',
    ].join('\n'),
    pass: [
      'export function f(ok: boolean): void {',
      '  if (!ok) {',
      "    throw new Error('not ok');",
      '  }',
      '}',
    ].join('\n'),
  },
  {
    rule: 'no-new',
    ext: 'ts',
    fail: [
      'class ConnectivityAdapter {',
      '  public attach(): void {',
      '    // wires listeners',
      '  }',
      '}',
      'export function boot(): void {',
      '  new ConnectivityAdapter();',
      '}',
    ].join('\n'),
    pass: [
      'class ConnectivityAdapter {',
      '  public attach(): void {',
      '    // wires listeners',
      '  }',
      '}',
      'export function boot(): void {',
      '  new ConnectivityAdapter().attach();',
      '}',
    ].join('\n'),
  },
  {
    rule: 'typescript/no-floating-promises',
    ext: 'ts',
    fail: [
      'declare function load(): Promise<string>;',
      'export function run(report: (e: unknown) => void): void {',
      '  try {',
      '    load();',
      '  } catch (error) {',
      '    report(error);',
      '  }',
      '}',
    ].join('\n'),
    pass: [
      'declare function load(): Promise<string>;',
      'export async function run(report: (e: unknown) => void): Promise<void> {',
      '  try {',
      '    await load();',
      '  } catch (error) {',
      '    report(error);',
      '  }',
      '}',
    ].join('\n'),
  },
  {
    rule: 'react-js/jsx-no-leaked-render',
    ext: 'tsx',
    fail: [
      'export const Badge = ({ count }: { count: number }) => (',
      '  <div>{count && <span>{count}</span>}</div>',
      ');',
    ].join('\n'),
    pass: [
      'export const Badge = ({ count }: { count: number }) => (',
      '  <div>{count > 0 && <span>{count}</span>}</div>',
      ');',
    ].join('\n'),
  },
  {
    rule: 'react/set-state-in-render',
    ext: 'tsx',
    fail: [
      "import { useState } from 'react';",
      'export function Counter() {',
      '  const [count, setCount] = useState(0);',
      '  setCount(1);',
      '  return <p>{count}</p>;',
      '}',
    ].join('\n'),
    pass: [
      "import { useState } from 'react';",
      'export function Counter() {',
      '  const [count, setCount] = useState(0);',
      '  return <button onClick={() => setCount(count + 1)}>{count}</button>;',
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/no-useless-react-setstate',
    ext: 'tsx',
    fail: [
      "import { useState } from 'react';",
      'export function Counter() {',
      '  const [count, setCount] = useState(0);',
      '  return <button onClick={() => setCount(count)}>{count}</button>;',
      '}',
    ].join('\n'),
    pass: [
      "import { useState } from 'react';",
      'export function Counter() {',
      '  const [count, setCount] = useState(0);',
      '  return <button onClick={() => setCount(count + 1)}>{count}</button>;',
      '}',
    ].join('\n'),
  },
  {
    rule: 'local/anchor-precedence',
    ext: 'ts',
    fail: 'export const isKind = (s: string): boolean => /^draft|review|final$/.test(s);',
    pass: 'export const isKind = (s: string): boolean => /^(?:draft|review|final)$/.test(s);',
  },
  {
    rule: 'local/existing-groups',
    ext: 'ts',
    fail: "export const swap = (s: string): string => s.replace(/(a)(b)/, '$3$1');",
    pass: "export const swap = (s: string): string => s.replace(/(a)(b)/, '$2$1');",
  },
  {
    rule: 'local/empty-string-repetition',
    ext: 'ts',
    fail: 'export const isRun = (s: string): boolean => /^(?:x?)*$/.test(s);',
    pass: 'export const isRun = (s: string): boolean => /^x*$/.test(s);',
  },
  {
    rule: 'local/no-empty-alternatives',
    ext: 'ts',
    fail: 'export const isKind = (s: string): boolean => /^(?:draft||final)$/.test(s);',
    pass: 'export const isKind = (s: string): boolean => /^(?:draft|final)$/.test(s);',
  },
  {
    rule: 'no-constant-binary-expression',
    ext: 'ts',
    fail: "export const nameOf = (name: string): string => `${name}` ?? 'b';",
    pass: "export const nameOf = (name?: string): string => name ?? 'b';",
  },
  {
    rule: 'oxc/double-comparisons',
    ext: 'ts',
    fail: 'export const atLeast = (a: number, b: number): boolean => a === b || a > b;',
    pass: 'export const atLeast = (a: number, b: number): boolean => a >= b;',
  },
  {
    rule: 'local/no-duplicated-branches',
    ext: 'ts',
    fail: 'export function f(a: boolean, b: boolean, log: () => void): void {\n  if (a) log();\n  else if (b) log();\n}',
    pass: 'export function f(a: boolean, b: boolean, c: boolean): number {\n  if (a) return 1;\n  else if (b) return 2;\n  else if (c) return 1;\n  return 3;\n}',
  },
  {
    rule: 'local/no-gratuitous-expressions',
    ext: 'ts',
    fail: 'export const f = (ready: boolean, armed: boolean): number => (ready ? (ready && armed ? 1 : 2) : 3);',
    pass: 'export function f(ready: boolean, list: boolean[]): number {\n  if (ready) {\n    for (const ready of list) if (ready) return 1;\n  }\n  return 2;\n}',
  },
  {
    rule: 'local/no-gratuitous-expressions',
    ext: 'ts',
    fail: 'export function f(ready: boolean): number {\n  if (ready) return 1;\n  else if (!ready) return 2;\n  return 3;\n}',
    pass: 'export function f(ready: boolean, armed: boolean): number {\n  if (ready && armed) return 1;\n  else if (ready) return 2;\n  return 3;\n}',
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: 'export function f(list: number[]): void {\n  list[0] = 1;\n  list[1] = 2;\n  list[0] = 3;\n}',
    pass: 'export function f(list: number[], log: (n: number[]) => void): void {\n  list[0] = 1;\n  log(list);\n  list[0] = 3;\n}',
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: "export function f(seen: Map<string, number>): void {\n  seen.set('a', 1);\n  seen.set('a', 2);\n}",
    pass: "export function f(seen: Map<string, number>): void {\n  seen.set('a', 1);\n  seen.set('b', 2);\n}",
  },
  {
    rule: 'local/no-empty-collection',
    ext: 'ts',
    fail: 'export function f(): number | undefined {\n  const items: number[] = [];\n  return items[0];\n}',
    pass: 'export function f(n: number): number | undefined {\n  const items: number[] = [];\n  items[0] = n;\n  return items[0];\n}',
  },
  {
    rule: 'local/no-redundant-assignments',
    ext: 'ts',
    fail: 'export function f(busy: boolean): number {\n  let size = 1;\n  if (busy) size = 1;\n  return size;\n}',
    pass: 'export function f(busy: boolean): RegExp {\n  let pattern = /a/g;\n  if (busy) pattern = /a/g;\n  return pattern;\n}',
  },
  {
    rule: 'local/no-useless-react-setstate',
    ext: 'tsx',
    fail: "import * as React from 'react';\nexport function Counter() {\n  const [count, setCount] = React.useState(0);\n  return <button onClick={() => setCount(count)}>{count}</button>;\n}",
    pass: 'const store = { useState: (n: number): [number, (n: number) => void] => [n, () => undefined] };\nexport function Counter() {\n  const [count, setCount] = store.useState(0);\n  return <button onClick={() => setCount(count)}>{count}</button>;\n}',
  },
  {
    rule: 'local/anchor-precedence',
    ext: 'ts',
    fail: 'export const isKind = (s: string): boolean => /^draft|review/.test(s);',
    pass: "export const trim = (s: string): string => s.replace(/^\\s+|\\s+$/g, '');",
  },
  {
    rule: 'local/existing-groups',
    ext: 'ts',
    fail: "export const tag = (s: string): string => s.replace(/(a)/, '$23');",
    pass: "export const tag = (s: string): string => s.replace(/(a)/, '$12');",
  },
  {
    rule: 'local/empty-string-repetition',
    ext: 'ts',
    fail: 'export const isRun = (s: string): boolean => /^(?:a*|b)+$/.test(s);',
    pass: 'export const isRun = (s: string): boolean => /^(a)(\\1){2,}$/.test(s);',
  },
  {
    rule: 'local/no-try-promise',
    ext: 'ts',
    fail: 'export function f(load: () => Promise<void>, log: (e: unknown) => void): void {\n  try {\n    void load();\n  } catch (error) {\n    log(error);\n  }\n}',
    pass: 'export async function f(load: () => Promise<void>, log: (e: unknown) => void): Promise<void> {\n  try {\n    await load();\n  } catch (error) {\n    log(error);\n  }\n}',
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: 'export function f(list: number[]): void {\n  list[0] = 1;\n  list[0] = 2;\n}',
    pass: 'export function f(list: number[]): void {\n  list[0] = 1;\n  list[0] = Math.max(...list);\n}',
  },
  {
    rule: 'local/no-try-promise',
    ext: 'ts',
    fail: 'export function f(load: () => Promise<void>, log: (e: unknown) => void): void {\n  try {\n    void new Promise<void>(() => load());\n  } catch (error) {\n    log(error);\n  }\n}',
    pass: 'export function f(load: () => Promise<void>, log: (e: unknown) => void): void {\n  try {\n    load();\n    void load();\n  } catch (error) {\n    log(error);\n  }\n}',
  },
  {
    rule: 'local/no-try-promise',
    ext: 'ts',
    fail: 'export function f(load: () => Promise<void>, log: (e: unknown) => void): void {\n  try {\n    void load();\n    void load().catch(log);\n  } catch (error) {\n    log(error);\n  }\n}',
    pass: 'export function f(load: () => Promise<void>, log: (e: unknown) => void): void {\n  try {\n    void load().catch(log);\n  } catch (error) {\n    log(error);\n  }\n}',
  },
  {
    rule: 'local/no-try-promise',
    ext: 'ts',
    fail: 'export function f(load: () => Promise<void>, log: (e: unknown) => void): void {\n  try {\n    void load().then(() => undefined);\n  } catch (error) {\n    log(error);\n  }\n}',
    pass: 'export function f(load: () => Promise<void>, log: (e: unknown) => void): void {\n  try {\n    void load().then(() => undefined, log);\n  } catch (error) {\n    log(error);\n  }\n}',
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: "export function f(list: string[]): void {\n  list[0] = 'a';\n  list[0] = 'a list';\n}",
    pass: "export function f(list: string[]): void {\n  list[0] = 'a';\n  list[0] = `${list[0]}b`;\n}",
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: 'export function f(list: number[], start: number): void {\n  let i = start;\n  list[5] = i++;\n  list[i] = 1;\n  list[5] = 2;\n}',
    pass: 'export function f(list: number[]): void {\n  let i = 0;\n  list[i] = 1;\n  list[5] = i++;\n  list[i] = 2;\n}',
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: 'export function f(list: (() => void)[], start: number): void {\n  let i = start;\n  list[i] = () => {\n    i += 1;\n  };\n  list[i] = () => undefined;\n}',
    pass: 'export function f(list: (() => void)[], make: (n: number) => () => void): void {\n  let i = 0;\n  list[i] = make((i += 1));\n  list[i] = () => undefined;\n}',
  },
  {
    rule: 'local/no-gratuitous-expressions',
    ext: 'ts',
    fail: "export function f(user: string, ready: boolean): string {\n  if (user) {\n    if ((ready && user) as boolean) return 'go';\n  }\n  return 'wait';\n}",
    pass: "export function f(user: string, ready: boolean): string {\n  if (user) {\n    return (ready && user) as string;\n  }\n  return 'wait';\n}",
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: 'export function f(list: number[], key: number, next: () => number): void {\n  list[key] = next();\n  list[key] = next();\n}',
    pass: 'export function f(list: number[]): void {\n  list.length = 0;\n  list[0] = 1;\n  list.length = 0;\n  list[0] = 2;\n}',
  },
  {
    rule: 'local/no-empty-collection',
    ext: 'ts',
    fail: 'export function f(log: (n?: number) => void): void {\n  const items: number[] = [];\n  log(items[0]);\n}',
    pass: 'export function f(log: (n?: number) => void, n: number): void {\n  const items: number[] = [n];\n  log(items[0]);\n}',
  },
  {
    rule: 'local/no-gratuitous-expressions',
    ext: 'ts',
    fail: "export function f(user: string, ready: boolean): string {\n  if (user) {\n    if (ready && user) return 'go';\n  }\n  return 'wait';\n}",
    pass: "export function f(user: string, ready: boolean): string | boolean {\n  if (user) {\n    return ready && user;\n  }\n  return 'wait';\n}",
  },
  {
    rule: 'local/no-element-overwrite',
    ext: 'ts',
    fail: 'export function f(seen: Map<unknown, number>): void {\n  seen.set(1, 1);\n  seen.set(1, 2);\n}',
    pass: "export function f(seen: Map<unknown, number>): void {\n  seen.set(1, 1);\n  seen.set('1', 2);\n}",
  },
  {
    rule: 'local/no-ignored-return',
    ext: 'ts',
    fail: 'export function f(list: number[]): void {\n  list.filter((n) => n > 1);\n}',
    pass: 'export function f(mapper: { map: (a: object, b: object) => void }, a: object, b: object): void {\n  mapper.map(a, b);\n}',
  },
  {
    rule: 'local/no-useless-react-setstate',
    ext: 'tsx',
    fail: "import { useState } from 'react';\nexport function Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count)}>{count}</button>;\n}",
    pass: "import { useState } from 'react';\nexport function Counter({ apply }: { apply: (n: number, set: (n: number) => void) => void }) {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => apply(count, setCount)}>{count}</button>;\n}",
  },
  {
    rule: 'local/no-empty-alternatives',
    ext: 'ts',
    fail: 'export const isB = (s: string): boolean => /(?=a|)b/.test(s);',
    pass: 'export const isB = (s: string): boolean => /(?=a)b/.test(s);',
  },
];

const universe = Object.keys(bugPatternRules).sort();

const severitiesOf = (file) => {
  const { ignored, rules } = resolveOxlintConfig(file);
  const severities = universe.filter((name) => name in rules).map((name) => [name, rules[name][0]]);
  return { ignored, rules: Object.fromEntries(severities) };
};

const resolveScopes = (paths) =>
  Object.fromEntries(Object.entries(paths).map(([key, file]) => [key, severitiesOf(file)]));

const cases = FIXTURES.flatMap(({ rule, ext, ...snippets }) =>
  ['fail', 'pass'].map((expect) => ({
    rule,
    expect,
    file: `src/services/__probe__.${ext}`,
    code: `${snippets[expect]}\n`,
  }))
);
const messages = lintFixtures(cases, { typeAware: true });

process.stdout.write(
  JSON.stringify({
    universe,
    scopes: { src: resolveScopes(PROBES.src), outOfScope: resolveScopes(PROBES.outOfScope) },
    fixtures: cases.map(({ rule, expect }, index) => ({ rule, expect, messages: messages[index] })),
  })
);
