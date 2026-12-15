import { compareVersions } from './resolution';
import type { BrowserSupportPolicy, SupportViolation } from './types';

// The trailing run of hashes is an optional ATX closing sequence, not part of the heading text.
const HEADING_LINE = /^#{2,6}\s+(.+?)(?:\s+#+)?\s*$/;

const sectionBody = (markdown: string, heading: string): string => {
  const lines = markdown.split('\n');
  // Exact heading text, not a substring: an earlier heading that merely mentions the configured
  // name would otherwise capture the section and the real matrix would never be read.
  const start = lines.findIndex((line) => HEADING_LINE.exec(line)?.[1] === heading);
  if (start === -1) {
    return '';
  }

  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^#{1,6}\s+/.test(line));
  return (end === -1 ? rest : rest.slice(0, end)).join('\n');
};

const TABLE_DIVIDER = /^[\s|:-]+$/;

const LATEST = 'latest';

const VERSION_CELL = /^[0-9]+(\.[0-9]+)*$/;

/**
 * Emphasis and code markers are presentation; a bolded cell still states the same value.
 * Underscores are stripped from a label but NOT from a version: `1_11` is malformed text, and
 * removing the underscore would let it read as a valid `111`.
 */
const labelText = (cell: string): string => cell.replace(/[*_`]/g, '').trim();

/** Only a matched pair of outer underscores is emphasis; an interior one stays part of the text. */
const versionText = (cell: string): string =>
  cell
    .replace(/[*`]/g, '')
    .trim()
    .replace(/^(_{1,2})([0-9]+(?:\.[0-9]+)*)\1$/, '$2');

const parseMatrixRow = (line: string): { label: string; version: string } | null => {
  const cells = line.slice(1, line.endsWith('|') ? -1 : undefined).split('|');
  const label = labelText(cells[0] ?? '');
  return label === '' || cells[1] === undefined ? null : { label, version: versionText(cells[1]) };
};

/**
 * Row-wise, not substring: a whole-section `includes` would accept a Chrome row reading
 * "latest" purely because some other row happens to contain Chrome's floor, which is exactly
 * the mislabelled-matrix drift this gate exists to catch. A repeated label keeps its LAST
 * value, so `checkReadme` still compares against what a reader sees at the bottom of the table.
 */
export const parseMatrixRows = (body: string): Map<string, string> => {
  const rows = new Map<string, string>();
  let previousLabel = '';

  for (const line of body.split('\n').map((text) => text.trim())) {
    if (!line.startsWith('|')) {
      previousLabel = '';
    } else if (TABLE_DIVIDER.test(line)) {
      // A divider means the row above it was the header, not data.
      rows.delete(previousLabel);
      previousLabel = '';
    } else {
      const row = parseMatrixRow(line);
      if (row) rows.set(row.label, row.version);
      previousLabel = row?.label ?? previousLabel;
    }
  }

  return rows;
};

/** The README matrix is the published promise; every family must have its own correct row. */
export const checkReadme = (policy: BrowserSupportPolicy, readme: string): SupportViolation[] => {
  const body = sectionBody(readme, policy.readmeSection);

  if (body.trim() === '') {
    return [
      {
        rule: 'readme-drift',
        subject: policy.readmeSection,
        message: 'README has no such section — the supported matrix must be published',
      },
    ];
  }

  const rows = parseMatrixRows(body);
  const labels = Object.values(policy.families).map((family) => family.label);
  const declared = new Set(labels);

  const duplicated = [...declared]
    .filter((label) => labels.indexOf(label) !== labels.lastIndexOf(label))
    .map<SupportViolation>((label) => ({
      rule: 'readme-drift',
      subject: label,
      message: `config/browser-support.json gives "${label}" to more than one family`,
    }));

  // A row for a browser the policy does not declare is a published promise nothing enforces.
  const extra = [...rows.keys()]
    .filter((label) => !declared.has(label))
    .map<SupportViolation>((label) => ({
      rule: 'readme-drift',
      subject: label,
      message: `README lists "${label}", which config/browser-support.json does not declare`,
    }));

  const perFamily = Object.entries(policy.families).flatMap<SupportViolation>(
    ([family, expected]) => {
      const stated = rows.get(expected.label);

      if (stated === undefined) {
        return [
          {
            rule: 'readme-drift',
            subject: family,
            message: `README section "${policy.readmeSection}" has no row for ${expected.label}`,
          },
        ];
      }

      const wanted = expected.trackLatest ? LATEST : (expected.floor ?? '');
      const matches = expected.trackLatest
        ? stated.toLowerCase() === LATEST
        : // The whole cell must be the version. `parseVersion` reads a numeric prefix, so
          // without this an annotated cell like "111 (or newer)" would silently compare equal.
          VERSION_CELL.test(stated) && compareVersions(stated, wanted) === 0;

      return matches
        ? []
        : [
            {
              rule: 'readme-drift',
              subject: family,
              message: `README states ${expected.label} "${stated}", policy pins "${wanted}"`,
            },
          ];
    }
  );

  return [...duplicated, ...perFamily, ...extra];
};
