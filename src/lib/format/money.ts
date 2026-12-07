/** Formats whole cents as money. Without a currency, shows a plain amount. */
export function formatCents(cents: number, currency: string | null, locale = "en-US"): string {
  const amount = cents / 100;
  if (!currency) {
    return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
  }
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}
