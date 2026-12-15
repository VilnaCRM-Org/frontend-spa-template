/**
 * Duplicate-key detection for JSON documents (issue #151).
 *
 * JSON.parse keeps the LAST of two identical keys and reports nothing, so a locale file
 * that repeats a key silently loses a translation. The parity gate cannot see that through
 * the parsed object, so it scans the raw text instead.
 *
 * Assumes the text already parsed successfully — callers run JSON.parse first, which makes
 * this a scanner over well-formed input rather than a second JSON implementation.
 */

/**
 * Decodes the literal, so `"ab"` and `"ab"` are recognised as the same key. The caller has
 * already parsed the document, so every literal here is valid JSON.
 */
function decode(raw) {
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    return raw;
  }
}

function readStringLiteral(text, start) {
  let index = start + 1;
  let raw = '';
  while (index < text.length) {
    const char = text[index];
    if (char === '\\') {
      raw += text.slice(index, index + 2);
      index += 2;
      continue;
    }
    if (char === '"') return { value: decode(raw), next: index + 1 };
    raw += char;
    index += 1;
  }
  return { value: decode(raw), next: index };
}

function nextMeaningful(text, from) {
  let index = from;
  while (index < text.length && /\s/.test(text[index])) index += 1;
  return index;
}

function dottedPath(scopes, key) {
  return [...scopes.map((scope) => scope.key).filter(Boolean), key].join('.');
}

/** Records the string at `index` when it is an object key, and returns where it ends. */
function consumeString(state, text, index) {
  const { value, next } = readStringLiteral(text, index);
  const scope = state.scopes[state.scopes.length - 1];
  if (scope?.keys && text[nextMeaningful(text, next)] === ':') {
    if (scope.keys.has(value)) state.duplicates.add(dottedPath(state.scopes, value));
    scope.keys.add(value);
    state.lastKey = value;
  }
  return next;
}

function trackStructure(state, char) {
  if (char === '{') state.scopes.push({ keys: new Set(), key: state.lastKey });
  else if (char === '[') state.scopes.push({ keys: null, key: state.lastKey });
  else if (char === '}' || char === ']') state.scopes.pop();
  else if (char !== ',') return;
  state.lastKey = '';
}

/**
 * @param {string} text raw JSON source
 * @returns {string[]} dotted paths that appear more than once inside the same object
 */
export function findDuplicateKeys(text) {
  const state = { duplicates: new Set(), scopes: [], lastKey: '' };
  let index = 0;

  while (index < text.length) {
    if (text[index] === '"') {
      index = consumeString(state, text, index);
    } else {
      trackStructure(state, text[index]);
      index += 1;
    }
  }

  return [...state.duplicates].sort();
}

export default findDuplicateKeys;
