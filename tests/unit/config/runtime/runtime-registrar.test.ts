import 'reflect-metadata';

import { container } from 'tsyringe';

import appConfig from '@/config/runtime/app-config';
import runtimeConfigRegistrar from '@/config/runtime/di';
import featureFlagService from '@/config/runtime/feature-flag-service';
import RUNTIME_TOKENS from '@/config/runtime/tokens';

describe('RuntimeConfigRegistrar', () => {
  it('binds both runtime tokens to their module singletons on the given container', () => {
    const child = container.createChildContainer();

    runtimeConfigRegistrar.register(child);

    expect(child.isRegistered(RUNTIME_TOKENS.AppConfig)).toBe(true);
    expect(child.isRegistered(RUNTIME_TOKENS.FeatureFlagService)).toBe(true);
    expect(child.resolve(RUNTIME_TOKENS.AppConfig)).toBe(appConfig);
    expect(child.resolve(RUNTIME_TOKENS.FeatureFlagService)).toBe(featureFlagService);
  });

  it('registers nothing on a container it was not handed', () => {
    const untouched = container.createChildContainer();

    runtimeConfigRegistrar.register(container.createChildContainer());

    expect(untouched.isRegistered(RUNTIME_TOKENS.AppConfig)).toBe(false);
  });
});
