import ROUTE_PATHS from '@/routes/route-paths';
import type { RouteModule } from '@/routes/types/route-module';

const exampleListRoutes: RouteModule = {
  id: 'example.example-list',
  routes: [
    {
      path: ROUTE_PATHS.exampleList,
      load: () => import(/* webpackChunkName: "example-list" */ '..'),
      meta: { titleKey: 'example_list.title' },
    },
  ],
};

export default exampleListRoutes;
