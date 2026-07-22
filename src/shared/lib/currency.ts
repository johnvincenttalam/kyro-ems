/** Format a peso amount, e.g. peso(12345.5) → "₱12,345.50". */
export function peso(n: number, decimals = 2): string {
  return (
    "₱" +
    n.toLocaleString("en-PH", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

/** Compact peso for tiles, e.g. pesoK(1250000) → "₱1.25M". */
export function pesoK(n: number): string {
  if (Math.abs(n) >= 1_000_000) return "₱" + (n / 1_000_000).toFixed(2) + "M";
  if (Math.abs(n) >= 1_000) return "₱" + (n / 1_000).toFixed(1) + "K";
  return peso(n, 0);
}
