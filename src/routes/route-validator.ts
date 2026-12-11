import type { AppRouteObject } from './types/app-route';
import type { RouteModule, RouteModuleRegistry } from './types/route-module';

class RouteValidator {
  public validate({ items: modules }: RouteModuleRegistry): void {
    this.assertUniqueIds(modules);
    modules.forEach((module) => module.routes.forEach((route) => this.assertRoute(route, false)));
  }

  private assertUniqueIds(modules: readonly RouteModule[]): void {
    const ids = modules.map((module) => module.id);
    const duplicate = ids.find((id, index) => ids.indexOf(id) !== index);
    if (duplicate !== undefined) {
      throw new Error(`Duplicate route module id: ${duplicate}`);
    }
  }

  private assertRoute(route: AppRouteObject, nested: boolean): void {
    if (route.index !== true && route.path === undefined) {
      throw new Error('Route must declare a path or be an index route');
    }
    if (nested && route.layout !== undefined) {
      throw new Error('Only a top-level route may declare a layout');
    }
    route.children?.forEach((child) => this.assertRoute(child, true));
  }
}

export default new RouteValidator();
