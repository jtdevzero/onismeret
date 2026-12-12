/** Deterministic "daily wonder": the same entity for everyone on a given day. No network, no tracking. */
export function dayNumber(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}
export function dailyIndex(d: Date, length: number): number {
  if (length <= 0) return 0;
  return ((dayNumber(d) % length) + length) % length;
}
