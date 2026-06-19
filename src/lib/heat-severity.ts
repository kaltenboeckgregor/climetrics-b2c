export function getHeatSeverityTier(penalty: number): string {
  const p = Math.max(0, Math.min(100, penalty));
  if (p < 20) return "Very Low";
  if (p < 40) return "Low";
  if (p < 60) return "Moderate";
  if (p < 80) return "High";
  if (p < 90) return "Very High";
  return "Extreme";
}

export function percentileRankFromSorted(value: number, sortedSamples: number[]): number {
  if (sortedSamples.length === 0 || !Number.isFinite(value)) return NaN;
  const v = Math.max(0, Math.min(100, value));
  let lo = 0;
  let hi = sortedSamples.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedSamples[mid] <= v) lo = mid + 1;
    else hi = mid;
  }
  return (100 * lo) / sortedSamples.length;
}

export function getHeatTopPercentInAustria(value: number, sortedSamples: number[]): number {
  const pct = percentileRankFromSorted(value, sortedSamples);
  if (!Number.isFinite(pct)) return NaN;
  return Math.max(1, Math.round(100 - pct + 0.5));
}

/** Interpolate percentile rank from a p-table, return "Top X% in Austria" integer. */
export function getTopPercentFromTable(
  value: number,
  table: Record<string, number>
): number {
  if (!Number.isFinite(value)) return NaN;
  const entries: [number, number][] = Object.entries(table)
    .filter(([k]) => /^p\d+$/.test(k))
    .map(([k, v]) => [parseInt(k.slice(1), 10), v] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  if (entries.length < 2) return NaN;
  const [firstP, firstV] = entries[0];
  const [, lastV] = entries[entries.length - 1];
  if (value <= firstV) return Math.max(1, 100 - firstP);
  if (value >= lastV) return 1;
  for (let i = 0; i < entries.length - 1; i++) {
    const [p0, v0] = entries[i];
    const [p1, v1] = entries[i + 1];
    if (value >= v0 && value <= v1) {
      const t = v1 === v0 ? 1 : (value - v0) / (v1 - v0);
      return Math.max(1, Math.round(100 - (p0 + t * (p1 - p0)) + 0.5));
    }
  }
  return 1;
}

if (process.env.NODE_ENV !== "production") {
  const sample = [10, 20, 30, 40, 50];
  console.assert(getHeatSeverityTier(95) === "Extreme", "heat tier sanity failed");
  console.assert(percentileRankFromSorted(30, sample) === 60, "percentile sanity failed");
}
