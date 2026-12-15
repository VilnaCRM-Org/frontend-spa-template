export interface BrowserFamilyPolicy {
  label: string;
  floor?: string;
  trackLatest?: true;
}

export interface BrowserSupportPolicy {
  polyfill: 'off' | 'usage' | 'entry';
  baseline: string;
  queries: string[];
  families: Record<string, BrowserFamilyPolicy>;
  readmeSection: string;
}

export interface SupportViolation {
  rule:
    | 'query-drift'
    | 'missing-family'
    | 'unexpected-family'
    | 'floor-drift'
    | 'latest-only-drift'
    | 'readme-drift';
  subject: string;
  message: string;
}

export interface ResolvedFamily {
  floor: string;
  versions: number;
}
