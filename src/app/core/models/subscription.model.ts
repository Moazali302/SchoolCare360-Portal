export type SubscriptionPlan = 'basic' | 'advanced' | 'premium';
export type SubscriptionListPlan = SubscriptionPlan | 'free_trial';
export type BillingCycle = 'monthly' | 'annual';
export type SubscriptionStatus = string;

/** One row of the super-admin Subscriptions listing (snake_case, like every API response). */
export interface SubscriptionListItem {
  id: number;
  school_id: number;
  school_name: string;
  plan: SubscriptionListPlan;
  billing_cycle: BillingCycle;
  amount: number;
  expires_at?: string;
  status?: SubscriptionStatus;
}

export interface AssignPackagePayload {
  school_id: number;
  plan: SubscriptionPlan;
  billing_cycle: BillingCycle;
}

export const SUBSCRIPTION_PLAN_OPTIONS: { value: SubscriptionPlan; label: string }[] = [
  { value: 'basic', label: 'Basic' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'premium', label: 'Premium' },
];

export const SUBSCRIPTION_LIST_PLAN_OPTIONS: { value: SubscriptionListPlan; label: string }[] = [
  { value: 'free_trial', label: 'Free Trial' },
  ...SUBSCRIPTION_PLAN_OPTIONS,
];

export const BILLING_CYCLE_OPTIONS: { value: BillingCycle; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
];
