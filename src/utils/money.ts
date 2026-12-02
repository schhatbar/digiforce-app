export function formatInr(value: number): string {
  const amount = Number.isFinite(value) ? value : 0;
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
