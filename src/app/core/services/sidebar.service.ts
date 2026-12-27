import { Injectable, signal } from '@angular/core';

/** Below 1024px the sidebar is a drawer: the header opens it, the sidebar closes itself. */
@Injectable({ providedIn: 'root' })
export class SidebarService {
  readonly isOpen = signal(false);
}
