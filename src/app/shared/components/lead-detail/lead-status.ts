import { StatusBadgeColor } from '@shared/components/data-grid/status-badge-cell-renderer.component';

const DONE: StatusBadgeColor = { bg: '#dcfce7', text: '#15803d', dot: '#22c55e' };

/** Status colours of website leads, the same in the grids and in the detail dialog. */
export const LEAD_STATUS_COLORS: Record<string, StatusBadgeColor> = {
  new: { bg: '#e0e7fb', text: '#17306f', dot: '#17306f' },
  contacted: { bg: '#fef3c7', text: '#92400e', dot: '#f59e0b' },
  converted: DONE,
  replied: DONE,
  approved: DONE,
  rejected: { bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444' },
  closed: { bg: '#f3f4f6', text: '#4b5563', dot: '#9ca3af' },
};
