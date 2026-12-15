export interface MarkdownLink {
  target: string;
  line: number;
}

export interface MarkdownHeading {
  text: string;
  level: number;
}

const FENCE = /^\s{0,3}(`{3,}|~{3,})(.*)$/;

const INLINE_LINK = /(?<!!)\[[^\]]*\]\(\s*<?([^)>\s]+)>?(?:\s+"[^"]*")?\s*\)/g;

// `[^1]: …` is a GitHub footnote definition, not a link reference; matching it produced
// false broken-link failures for a target that is body text.
const REFERENCE_DEFINITION = /^\s{0,3}\[(?!\^)[^\]]+\]:\s*<?([^>\s]+)>?/;

// Four spaces of indent is an indented code block, not a heading; a trailing run of hashes is
// an optional ATX closing sequence and is not part of the heading text.
const HEADING = /^ {0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/;

// Delimiter-aware: a span opened with N backticks closes on a run of exactly N, so a single
// backtick inside a ``double-backtick`` span does not terminate it early and leave the rest of
// the line — including example links — exposed as real markdown. The lookarounds keep both runs
// maximal; without them a longer closing run would be matched N-at-a-time and expose the tail.
const INLINE_CODE_SPAN = /(?<!`)(`+)(?!`)(?:(?!\1)[^\n])*\1(?!`)/g;

export interface FenceScanLine {
  text: string;
  inFence: boolean;
  isFenceMarker: boolean;
}

/**
 * CommonMark fence scanning: a block opened with backticks closes only on backticks, and only
 * on a run at least as long as the opener. Treating ``` and ~~~ as interchangeable desynchronises
 * the scanner on any document that shows one fence style inside the other — which silently
 * disables every downstream check for the rest of the file.
 */
export const scanFences = (markdown: string): FenceScanLine[] => {
  let opener: string | null = null;

  return markdown.split('\n').map((text) => {
    const match = FENCE.exec(text);
    const marker = match?.[1];

    if (marker) {
      if (opener === null) {
        opener = marker;
        return { text, inFence: true, isFenceMarker: true };
      }

      const sameStyle = marker[0] === opener[0];
      const longEnough = marker.length >= opener.length;
      const isInfoString = (match[2] ?? '').trim() !== '';

      if (sameStyle && longEnough && !isInfoString) {
        opener = null;
        return { text, inFence: true, isFenceMarker: true };
      }
    }

    return { text, inFence: opener !== null, isFenceMarker: false };
  });
};

/** Strip fenced code blocks so links and headings inside samples are never treated as real. */
export const stripFencedBlocks = (markdown: string): string[] =>
  scanFences(markdown).map((line) => (line.inFence ? '' : line.text));

/** The complement: only the contents of fenced code blocks, one entry per block. */
export const fencedBlocks = (markdown: string): string[] => {
  const blocks: string[] = [];
  let current: string[] | null = null;

  for (const line of scanFences(markdown)) {
    if (line.isFenceMarker) {
      if (current === null) {
        current = [];
      } else {
        blocks.push(current.join('\n'));
        current = null;
      }
      continue;
    }
    current?.push(line.text);
  }

  if (current !== null) {
    blocks.push(current.join('\n'));
  }

  return blocks;
};

export const extractLinks = (markdown: string): MarkdownLink[] => {
  const links: MarkdownLink[] = [];

  stripFencedBlocks(markdown).forEach((rawLine, index) => {
    // A link shown inside a code span is an example of syntax, not a link to resolve.
    const line = rawLine.replace(INLINE_CODE_SPAN, '');

    for (const match of line.matchAll(INLINE_LINK)) {
      const [, target] = match;
      if (target) {
        links.push({ target, line: index + 1 });
      }
    }

    const definition = REFERENCE_DEFINITION.exec(line);
    if (definition?.[1]) {
      links.push({ target: definition[1], line: index + 1 });
    }
  });

  return links;
};

export const extractHeadings = (markdown: string): MarkdownHeading[] =>
  stripFencedBlocks(markdown).flatMap((line) => {
    const match = HEADING.exec(line);
    return match?.[1] && match[2] ? [{ level: match[1].length, text: match[2].trim() }] : [];
  });

/**
 * GitHub slug for a heading: lowercase, punctuation dropped, then every remaining whitespace
 * character becomes one hyphen. Runs are deliberately not collapsed — GitHub emits `a--b` for
 * a heading whose dropped punctuation sat between two spaces.
 */
export const slugify = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s/g, '-');
