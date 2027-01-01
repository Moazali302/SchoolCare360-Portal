import { PlanFeature } from './plan.model';

export interface SidebarMenuItem {
  label: string;
  icon: string;
  /** Route segment relative to the role's basePath, e.g. 'dashboard', 'schools'. */
  route: string;
  /** Left out for what every plan has. */
  feature?: PlanFeature;
}

/** A menu that opens in place to show its own links. */
export interface SidebarMenuGroup {
  label: string;
  icon: string;
  children: SidebarMenuItem[];
  feature?: PlanFeature;
}

/** Optional call-to-action pinned at the bottom of the sidebar (e.g. "Add New School"). */
export interface SidebarFooterAction {
  label: string;
  /** Leave out for a label without the plus sign in front. */
  icon?: string;
  route: string;
  queryParams?: Record<string, string>;
  feature?: PlanFeature;
}

export interface SidebarConfig {
  /** Root path for this role's routes, e.g. '/super-admin'. */
  basePath: string;
  /** Label shown under the logo, e.g. 'Super Admin'. */
  roleLabel: string;
  items: (SidebarMenuItem | SidebarMenuGroup)[];
  footerAction?: SidebarFooterAction;
}