import exampleListRoutes from '@/modules/example/features/example-list/routes';

import appRoutes from './app-routes';
import type { RouteModuleRegistry } from './types/route-module';

const routeModules: RouteModuleRegistry = {
  items: [appRoutes, exampleListRoutes],
};

export default routeModules;
