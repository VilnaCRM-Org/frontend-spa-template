import { faker } from '@faker-js/faker';

import type { AppConfigValues } from '@/config/runtime/types/app-config';

export function buildHttpUrl(path = ''): string {
  return `${faker.internet.url({ appendSlash: false })}${path}`;
}

export function buildAppConfigValues(overrides: Partial<AppConfigValues> = {}): AppConfigValues {
  return { ...overrides };
}

export function buildFeatureFlagConfig(flags: Readonly<Record<string, unknown>>): string {
  return JSON.stringify({ flags });
}
