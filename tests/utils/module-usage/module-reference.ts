export const ALL_NAMES = '*';

export interface ModuleReference {
  specifier: string;
  names: string[];
  forwards?: boolean;
}
