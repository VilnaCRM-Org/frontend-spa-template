export interface RestrictedSyntaxEntry {
  selector: string;
  message: string;
}

export interface LintSnippet {
  code: string;
  selectors: readonly (string | RestrictedSyntaxEntry)[];
}

export interface LintMessage {
  ruleId: string | null;
  message: string;
  severity: string;
  line: number;
}

export interface OxlintResolution {
  ignored: boolean;
  rules: Record<string, unknown[]>;
}

export type SnippetLookup = (code: string) => LintMessage[];
