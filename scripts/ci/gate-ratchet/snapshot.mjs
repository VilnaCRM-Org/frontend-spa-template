import { readFileSync } from 'node:fs';

export function emptySnapshot() {
  return { numeric: {}, sets: {} };
}

export function addNumeric(snapshot, key, value, direction) {
  if (typeof value !== 'number' || Number.isNaN(value)) return;
  // Snapshots cross a process boundary as JSON, and JSON.stringify turns ±Infinity into `null`.
  // A null head value makes the weakening test (`head > base` for a ceiling) false, so raising a
  // guarded `maxNumericValue` to Number.POSITIVE_INFINITY — removing the budget outright — would
  // produce no finding. Record the sign in an explicit `infinite` flag that survives the round
  // trip; `compareSnapshots` restores ±Infinity from it. A plain clamp to Number.MAX_VALUE would
  // instead collide with a literal MAX_VALUE and hide the MAX_VALUE → Infinity relaxation.
  if (Number.isFinite(value)) {
    snapshot.numeric[key] = { value, direction };
    return;
  }
  snapshot.numeric[key] = { value: null, direction, infinite: Math.sign(value) };
}

export function effectiveValue(guard) {
  return guard.infinite ? guard.infinite * Infinity : guard.value;
}

export function addSet(snapshot, key, items, rule) {
  snapshot.sets[key] = { items: [...items].map(String).sort(), rule };
}

export function readJson(absolutePath) {
  return JSON.parse(readFileSync(absolutePath, 'utf8'));
}

function jsoncStringEnd(source, start) {
  let index = start + 1;
  while (index < source.length && source[index] !== '"') {
    index += source[index] === '\\' ? 2 : 1;
  }
  return Math.min(index + 1, source.length);
}

function jsoncCommentEnd(source, start) {
  if (source[start + 1] === '/') {
    const newline = source.indexOf('\n', start);
    return newline === -1 ? source.length : newline;
  }
  const close = source.indexOf('*/', start + 2);
  if (close === -1) {
    throw new SyntaxError(`Unterminated block comment at offset ${start}`);
  }
  return close + 2;
}

function startsComment(source, index) {
  return source[index] === '/' && (source[index + 1] === '/' || source[index + 1] === '*');
}

function dropTrailingComma(output, pendingComma, char) {
  const closesCollection = char === ']' || char === '}';
  if (pendingComma === -1 || !closesCollection) return output;
  return output.slice(0, pendingComma) + output.slice(pendingComma + 1);
}

export function stripJsonc(source) {
  let output = '';
  let pendingComma = -1;
  let index = 0;
  while (index < source.length) {
    if (startsComment(source, index)) {
      index = jsoncCommentEnd(source, index);
      continue;
    }
    const char = source[index];
    const end = char === '"' ? jsoncStringEnd(source, index) : index + 1;
    output = dropTrailingComma(output, pendingComma, char);
    if (!/\s/.test(char)) {
      pendingComma = char === ',' ? output.length : -1;
    }
    output += source.slice(index, end);
    index = end;
  }
  return output;
}

export function readJsonc(absolutePath) {
  return JSON.parse(stripJsonc(readFileSync(absolutePath, 'utf8')));
}

export function canonicalJson(value) {
  const entries = Object.entries(value ?? {}).sort(([left], [right]) => left.localeCompare(right));
  return JSON.stringify(Object.fromEntries(entries));
}
