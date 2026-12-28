/** "8,500" */
export const formatAmount = (amount: number): string =>
  amount.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** "PKR 8,500" */
export const formatPkr = (amount: number): string => `PKR ${formatAmount(amount)}`;

/** A positive amount with at most two decimals. */
export const isMoneyAmount = (amount: number | null): amount is number =>
  amount !== null && amount > 0 && /^\d+(\.\d{1,2})?$/.test(String(amount));
