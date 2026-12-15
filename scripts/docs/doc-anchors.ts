import { readFileSync } from 'node:fs';

import { extractHeadings, slugify, stripFencedBlocks } from './markdown';

const EXPLICIT_ANCHOR = /<a\s+[^>]*\b(?:name|id)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

export interface DocumentAnchors {
  /** Generated heading slugs: GitHub lowercases these, so the lookup is case-insensitive. */
  slugs: Set<string>;
  /** Author-written HTML ids: the DOM matches these exactly, so the lookup is case-sensitive. */
  ids: Set<string>;
}

const anchorsOf = (markdown: string): DocumentAnchors => {
  const slugs = new Set<string>();
  const ids = new Set<string>();
  const seen = new Map<string, number>();

  for (const heading of extractHeadings(markdown)) {
    const base = slugify(heading.text);
    const occurrence = seen.get(base) ?? 0;
    seen.set(base, occurrence + 1);
    slugs.add(occurrence === 0 ? base : `${base}-${occurrence}`);
  }

  // Scanned over the stripped source: an `<a id=…>` shown inside a fenced example is
  // illustration, and accepting it would let a link to a non-existent anchor pass.
  for (const match of stripFencedBlocks(markdown).join('\n').matchAll(EXPLICIT_ANCHOR)) {
    const id = match[1] ?? match[2];
    if (id !== undefined && id !== '') {
      ids.add(id);
    }
  }

  return { slugs, ids };
};

export const readAnchors = (path: string, cache: Map<string, DocumentAnchors>): DocumentAnchors => {
  const cached = cache.get(path);
  if (cached) {
    return cached;
  }
  const anchors = anchorsOf(readFileSync(path, 'utf8'));
  cache.set(path, anchors);
  return anchors;
};

export const hasAnchor = (anchors: DocumentAnchors, fragment: string): boolean =>
  anchors.ids.has(fragment) || anchors.slugs.has(fragment.toLowerCase());
