import type { RouteModule } from '@/routes/types/route-module';

const exampleListRoutes: RouteModule = {
  id: 'example.example-list',
  routes: [
    {
      path: '/example/example-list',
      load: () => import(/* webpackChunkName: "example-list" */ '..'),
      meta: { titleKey: 'example_list.title' },
    },
  ],
};

export default exampleListRoutes;
