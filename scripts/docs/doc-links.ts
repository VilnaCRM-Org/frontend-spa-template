import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, normalize, resolve, sep } from 'node:path';

import { type DocumentAnchors, hasAnchor, readAnchors } from './doc-anchors';
import type { DocsScanPolicy, DocsViolation } from './docs-policy';
import { extractLinks } from './markdown';
import { listMarkdownFiles, toRepoPath } from './markdown-files';

const REMOTE_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

const PROTOCOL_RELATIVE = /^\/\//;

export const isRemoteTarget = (target: string): boolean =>
  REMOTE_SCHEME.test(target) || PROTOCOL_RELATIVE.test(target);

const within = (root: string, absolute: string): boolean =>
  absolute === resolve(root) || absolute.startsWith(resolve(root) + sep);

/**
 * Reject paths that escape the repository so a link can never smuggle a traversal. The lexical
 * check is not sufficient on its own: an in-repository symlink can resolve outside the root, and
 * the anchor reader would follow it, so the real path is checked too when the target exists.
 */
const containedPath = (root: string, candidate: string): string | null => {
  const absolute = resolve(candidate);
  if (!within(root, absolute)) {
    return null;
  }

  try {
    // Both sides canonicalised: comparing a resolved target against a symlinked spelling of the
    // root would reject every in-repository link when the checkout itself is reached by a link.
    return within(realpathSync(root), realpathSync(absolute)) ? absolute : null;
  } catch {
    // Nonexistent target: the caller reports that separately.
    return absolute;
  }
};

/** A malformed percent-escape must be reported, not thrown out of the gate. */
const decode = (value: string): string | null => {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
};

const MALFORMED_ESCAPE = 'link contains a malformed percent-escape';

interface LinkParts {
  path: string;
  anchor: string;
}

// Split at the *first* `#` only. `split('#')` drops everything after a second one, so
// `guide.md#intro#more` would be validated against the anchor `intro` and pass while its real
// fragment resolves to nothing. A relative documentation path carries no query string; `?` is
// part of the file name only in pathological cases, and treating it as a query keeps
// `./x.md?plain=1` resolvable.
const splitTarget = (target: string): LinkParts => {
  const fragmentStart = target.indexOf('#');
  const beforeAnchor = fragmentStart === -1 ? target : target.slice(0, fragmentStart);
  const [path = ''] = beforeAnchor.split('?');
  return { path, anchor: fragmentStart === -1 ? '' : target.slice(fragmentStart + 1) };
};

const resolveLinkedFile = (
  root: string,
  file: string,
  rawPath: string
): { path: string } | { failure: string } => {
  const decoded = decode(rawPath);
  if (decoded === null) {
    return { failure: MALFORMED_ESCAPE };
  }

  const relativeBase = decoded === '' ? file : normalize(join(dirname(file), decoded));
  const path = containedPath(root, decoded.startsWith('/') ? join(root, decoded) : relativeBase);
  if (path === null) {
    return { failure: 'link escapes the repository root' };
  }
  return existsSync(path) ? { path } : { failure: 'target path does not exist' };
};

const anchorFailure = (
  path: string,
  rawAnchor: string,
  cache: Map<string, DocumentAnchors>
): string | null => {
  if (!path.endsWith('.md')) {
    return `anchor "#${rawAnchor}" points at a non-markdown target, which has no headings`;
  }

  const anchor = decode(rawAnchor);
  if (anchor === null) {
    return MALFORMED_ESCAPE;
  }
  return hasAnchor(readAnchors(path, cache), anchor)
    ? null
    : `no heading anchors to "#${rawAnchor}"`;
};

const checkFileLink = (
  root: string,
  file: string,
  target: string,
  cache: Map<string, DocumentAnchors>
): string | null => {
  const { path, anchor } = splitTarget(target);
  const linked = resolveLinkedFile(root, file, path);
  if ('failure' in linked) {
    return linked.failure;
  }
  return anchor === '' ? null : anchorFailure(linked.path, anchor, cache);
};

/**
 * Offline half of the link gate: every relative path and in-document anchor must resolve on
 * disk. Deterministic by construction, so it is safe as a required pull-request check; remote
 * URLs are audited separately by the scheduled lychee run (issue #122).
 */
export const checkDocLinks = (
  root: string,
  scan: DocsScanPolicy,
  tracked?: readonly string[]
): DocsViolation[] => {
  const cache = new Map<string, DocumentAnchors>();

  return listMarkdownFiles(root, scan, tracked).flatMap<DocsViolation>((file) => {
    const markdown = readFileSync(file, 'utf8');
    const subject = toRepoPath(root, file);

    return extractLinks(markdown).flatMap<DocsViolation>((link) => {
      if (isRemoteTarget(link.target) || link.target.startsWith('mailto:')) {
        return [];
      }

      const reason = checkFileLink(root, file, link.target, cache);
      return reason === null
        ? []
        : [
            {
              rule: 'broken-link',
              subject: `${subject}:${link.line}`,
              message: `${reason} — ${link.target}`,
            },
          ];
    });
  });
};
