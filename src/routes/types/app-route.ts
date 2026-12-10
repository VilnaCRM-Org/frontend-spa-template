import type { ComponentType } from 'react';

export type RouteLayout = 'shell' | 'standalone';

export interface PageModule {
  default: ComponentType;
}

export interface PageLoader {
  load(): Promise<PageModule>;
}

export interface RouteMeta {
  readonly titleKey?: string;
}

interface RouteCommon {
  readonly load: () => Promise<PageModule>;
  readonly layout?: RouteLayout;
  readonly meta?: RouteMeta;
}

interface IndexRoute extends RouteCommon {
  readonly index: true;
  readonly path?: never;
  readonly children?: never;
}

interface PathRoute extends RouteCommon {
  readonly path: string;
  readonly index?: never;
  readonly children?: readonly AppRouteObject[];
}

export type AppRouteObject = IndexRoute | PathRoute;
