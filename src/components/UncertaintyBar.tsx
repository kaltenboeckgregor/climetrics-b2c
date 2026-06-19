"use client";

interface UncertaintyBarProps {
  p10: number;
  p25: number;
  median: number;
  p75: number;
  p90: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
  showNumbers?: boolean;
  height?: number;
}

/**
 * Horizontal uncertainty range bar visualising:
 *   - Light shaded region: p10–p90 (full model spread)
 *   - Darker region:       p25–p75 (likely range)
 *   - Tick mark:           median
 *
 * Purely Tailwind — no extra dependencies.
 */
export default function UncertaintyBar({
  p10,
  p25,
  median,
  p75,
  p90,
  min = 0,
  max = 100,
  label,
  unit,
  showNumbers = true,
  height = 10,
}: UncertaintyBarProps) {
  const range = max - min || 1;

  const pct = (v: number) => `${Math.max(0, Math.min(100, ((v - min) / range) * 100)).toFixed(2)}%`;

  const left90  = pct(p10);
  const left75  = pct(p25);
  const leftMed = pct(median);
  const width90 = pct(p90 - p10);
  const width75 = pct(p75 - p25);

  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between mb-1 text-xs text-slate-500">
          <span>{label}</span>
          {showNumbers && (
            <span className="font-mono">
              {p10.toFixed(1)}–{p90.toFixed(1)} {unit ?? ""}
            </span>
          )}
        </div>
      )}

      {/* Track */}
      <div
        className="relative w-full rounded-full bg-slate-100 dark:bg-slate-800"
        style={{ height: `${height}px` }}
      >
        {/* p10–p90 outer range */}
        <div
          className="absolute h-full rounded-full bg-blue-200 dark:bg-blue-900/60"
          style={{ left: left90, width: width90 }}
        />

        {/* p25–p75 inner range */}
        <div
          className="absolute h-full rounded-full bg-blue-400/70 dark:bg-blue-600/70"
          style={{ left: left75, width: width75 }}
        />

        {/* Median tick */}
        <div
          className="absolute top-0 h-full w-0.5 bg-blue-700 dark:bg-blue-300 rounded-full"
          style={{ left: leftMed }}
        />
      </div>

      {showNumbers && (
        <div className="flex justify-between mt-0.5 text-[10px] text-slate-400">
          <span>{min}</span>
          <span className="font-medium text-blue-700 dark:text-blue-300">
            median {median.toFixed(1)}{unit ? ` ${unit}` : ""}
          </span>
          <span>{max}</span>
        </div>
      )}
    </div>
  );
}
