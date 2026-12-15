import ROUTE_PATHS from './route-paths';
import type { RouteModule } from './types/route-module';

const appRoutes: RouteModule = {
  id: 'app.shell',
  routes: [
    {
      index: true,
      load: () => import(/* webpackChunkName: "home" */ '@/features/home'),
    },
    {
      path: ROUTE_PATHS.privacyPolicy,
      load: () => import(/* webpackChunkName: "legal-page" */ '@/features/privacy-policy'),
    },
    {
      path: ROUTE_PATHS.termsOfUse,
      load: () => import(/* webpackChunkName: "legal-page" */ '@/features/terms-of-use'),
    },
    {
      path: ROUTE_PATHS.forbidden,
      layout: 'standalone',
      load: () => import(/* webpackChunkName: "error-page" */ '@/components/forbidden/forbidden'),
    },
    {
      path: ROUTE_PATHS.serverError,
      layout: 'standalone',
      load: () =>
        import(/* webpackChunkName: "error-page" */ '@/components/server-error/server-error'),
    },
    {
      path: ROUTE_PATHS.notFound,
      layout: 'standalone',
      load: () => import(/* webpackChunkName: "error-page" */ '@/components/not-found/not-found'),
    },
  ],
};

export default appRoutes;
