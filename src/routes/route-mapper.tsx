import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import RouteError from '@/components/error-boundary/route-error';
import type { FallbackLandmark } from '@/components/types/error-boundary';
import ChunkRetryLoader from '@/lib/reliability/chunk-retry-loader';
import ReloadOnceGuard from '@/lib/reliability/reload-once-guard';
import ReloadingChunkLoader from '@/lib/reliability/reloading-chunk-loader';
import muiThemeShellLoader from '@/providers/mui-theme/mui-theme-shell-loader';
import ThemedChunkLoader from '@/providers/mui-theme/themed-chunk-loader';

import type { AppRouteObject, PageLoader, PageModule } from './types/app-route';

class RouteMapper {
  private readonly reloadGuard = new ReloadOnceGuard();

  public map(route: AppRouteObject, landmark: FallbackLandmark): RouteObject {
    const loader = this.loaderFor(route);
    const Page = lazy(() => loader.load());
    const element = <Page />;
    const errorElement = <RouteError landmark={landmark} />;
    if (route.index) {
      return { index: true, element, errorElement };
    }
    return { path: route.path, element, errorElement, ...this.nested(route, landmark) };
  }

  private loaderFor(route: AppRouteObject): PageLoader {
    const retrying = new ThemedChunkLoader(
      new ChunkRetryLoader<PageModule>(route.load),
      muiThemeShellLoader
    );
    return new ReloadingChunkLoader(route.path ?? 'index', retrying, this.reloadGuard);
  }

  private nested(route: AppRouteObject, landmark: FallbackLandmark): { children?: RouteObject[] } {
    if (!route.children?.length) {
      return {};
    }
    return { children: route.children.map((child) => this.map(child, landmark)) };
  }
}

export default new RouteMapper();
