import browserslist from 'browserslist';

import type {
  BrowserFamilyPolicy,
  BrowserSupportPolicy,
  ResolvedFamily,
  SupportViolation,
} from './types';

const VERSION_SEPARATOR = /[-–]/;

/**
 * Lower bound of a browserslist version token as a numeric tuple. Tokens are either a plain
 * version (`111`, `16.4`) or a caniuse range (`16.0-16.3`), whose lower bound is what a floor
 * has to be measured against.
 */
export const parseVersion = (token: string): number[] => {
  const [lowerBound = ''] = token.split(VERSION_SEPARATOR);
  return lowerBound
    .trim()
    .split('.')
    .map((part) => Number.parseInt(part, 10))
    .map((part) => (Number.isNaN(part) ? -1 : part));
};

export const compareVersions = (left: string, right: string): number => {
  const a = parseVersion(left);
  const b = parseVersion(right);
  const length = Math.max(a.length, b.length);

  for (let index = 0; index < length; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
};

/** Group a browserslist resolution into per-family lowest supported version and version count. */
export const resolveFamilies = (queries: string[]): Map<string, ResolvedFamily> => {
  const grouped = new Map<string, string[]>();

  for (const entry of browserslist(queries)) {
    const separator = entry.indexOf(' ');
    if (separator === -1) {
      continue;
    }
    const family = entry.slice(0, separator);
    const version = entry.slice(separator + 1);
    grouped.set(family, [...(grouped.get(family) ?? []), version]);
  }

  const resolved = new Map<string, ResolvedFamily>();
  for (const [family, versions] of grouped) {
    const sorted = [...versions].sort(compareVersions);
    resolved.set(family, { floor: sorted[0] ?? '', versions: versions.length });
  }

  return resolved;
};

const describeList = (values: readonly string[]): string => values.join(', ');

/** The declared production query list must be exactly the policy list — order included. */
export const checkQueries = (
  policy: BrowserSupportPolicy,
  declared: readonly string[]
): SupportViolation[] => {
  const matches =
    declared.length === policy.queries.length &&
    declared.every((query, index) => query === policy.queries[index]);

  if (matches) {
    return [];
  }

  return [
    {
      rule: 'query-drift',
      subject: 'package.json browserslist.production',
      message: `expected [${describeList(policy.queries)}], found [${describeList(declared)}]`,
    },
  ];
};

const checkFamily = (
  family: string,
  expected: BrowserFamilyPolicy,
  actual: ResolvedFamily | undefined
): SupportViolation[] => {
  if (!actual) {
    return [
      {
        rule: 'missing-family',
        subject: family,
        message: `${expected.label} is declared in the policy but absent from the resolution`,
      },
    ];
  }

  if (expected.trackLatest) {
    // Resolving to one version is not enough — a pinned old version also resolves to one. The
    // single version must actually be the newest browserslist knows for that family.
    const latest = resolveFamilies([`last 1 ${family} version`]).get(family)?.floor ?? '';
    const isLatest = latest !== '' && compareVersions(actual.floor, latest) === 0;

    return actual.versions === 1 && isLatest
      ? []
      : [
          {
            rule: 'latest-only-drift',
            subject: family,
            message:
              `${expected.label} is declared latest-only but the query resolved ` +
              `${actual.versions} version(s) at ${actual.floor}; the current release is ${latest}`,
          },
        ];
  }

  const floor = expected.floor ?? '';
  return compareVersions(actual.floor, floor) === 0
    ? []
    : [
        {
          rule: 'floor-drift',
          subject: family,
          message: `${expected.label} floor is ${actual.floor}, policy pins ${floor}`,
        },
      ];
};

/** Reconcile a browserslist resolution against the policy in both directions. */
export const checkResolution = (
  policy: BrowserSupportPolicy,
  resolved: Map<string, ResolvedFamily>
): SupportViolation[] => {
  const violations = Object.entries(policy.families).flatMap(([family, expected]) =>
    checkFamily(family, expected, resolved.get(family))
  );

  // hasOwn, not `in`: `constructor` and friends are inherited and would silently pass.
  const unexpected = [...resolved.keys()]
    .filter((family) => !Object.hasOwn(policy.families, family))
    .map<SupportViolation>((family) => ({
      rule: 'unexpected-family',
      subject: family,
      message: 'resolved by the query list but absent from the policy families',
    }));

  return [...violations, ...unexpected];
};
