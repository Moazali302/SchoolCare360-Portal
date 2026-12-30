import { Injectable, Injector, inject } from '@angular/core';
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy, Router } from '@angular/router';

/** `info` of a navigation that must build its page anew, even if it is already open. */
export const RELOAD_PAGE = 'reload-page';

/** The usual reuse of open pages, unless the navigation asks for a new one. */
@Injectable()
export class PageReuseStrategy extends BaseRouteReuseStrategy {
  // The router needs this strategy first, so it can only be asked for later.
  private readonly injector = inject(Injector);

  override shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot): boolean {
    return super.shouldReuseRoute(future, current) && !(this.isReload() && isPage(future));
  }

  private isReload(): boolean {
    return this.injector.get(Router).currentNavigation()?.extras.info === RELOAD_PAGE;
  }
}

/** Not the layout around it, which holds the header and the sidebar. */
const isPage = ({ routeConfig }: ActivatedRouteSnapshot): boolean =>
  !!routeConfig && !routeConfig.children && !routeConfig.loadChildren;
