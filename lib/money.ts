/** Shared by server and browser code. */
export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount} ${currency.toUpperCase()}`;
  }
}

/** Nepali rupees, e.g. "Rs 1,299". */
export function formatNpr(amount: number): string {
  return `Rs ${amount.toLocaleString('en-IN')}`;
}
