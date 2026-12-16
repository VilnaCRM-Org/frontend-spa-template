import { readFileSync } from 'node:fs';
import path from 'node:path';

import { parseSync, type Program } from 'oxc-parser';

import { ROOT } from './resolve-specifier';

const parseSource = (file: string): Program => {
  const { program, errors } = parseSync(file, readFileSync(path.join(ROOT, file), 'utf8'));
  const [error] = errors;
  if (error) throw new Error(`${file}: ${error.message}`);
  return program;
};

export default parseSource;
