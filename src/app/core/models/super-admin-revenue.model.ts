export interface SuperAdminRevenueTrendPoint {
  period: string;
  label: string;
  available: boolean;
  partial: boolean;
  /** The amounts are null for months before tracking started. */
  expected: number | null;
  collected: number | null;
  collectionRate: number | null;
  assignmentCount: number | null;
}

export interface SuperAdminRevenueAnalytics {
  summary: {
    expected: number;
    collected: number;
    collectionRate: number | null;
    assignmentCount: number;
  };
  trend: SuperAdminRevenueTrendPoint[];
  currency: string;
  trackingStartedAt: string | null;
}
