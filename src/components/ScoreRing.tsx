// src/components/ScoreRing.tsx
"use client";

import { useMemo } from "react";

// Ring stroke color — matches the severity palette used in the dashboard
function ringColor(score: number): string {
  if (score >= 80) return "#10b981"; // emerald-500
  if (score >= 60) return "#84cc16"; // lime-500
  if (score >= 40) return "#f59e0b"; // amber-500
  return "#ef4444"; // red-500
}

// Score number color — darker shade of the ring color for legibility
function scoreTextColor(score: number): string {
  if (score >= 80) return "#065f46"; // emerald-900
  if (score >= 60) return "#365314"; // lime-900
  if (score >= 40) return "#78350f"; // amber-900
  return "#7f1d1d"; // red-900
}

export default function ScoreRing({ score }: { score: number }) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const size = 160;
  // Active arc slightly thicker than the track — creates depth without adding weight
  const strokeTrack = 10;
  const strokeArc   = 14;
  const r = (size - strokeArc) / 2;
  const c = 2 * Math.PI * r;
  const dash = useMemo(() => ((100 - s) / 100) * c, [s, c]);

  const arcColor  = ringColor(s);
  const textColor = scoreTextColor(s);

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Ring + centered score overlay */}
      <div className="relative">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-label={`Resilience score: ${s} out of 100`}
        >
          {/* Track ring — slate-100, slightly thinner */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="#f1f5f9"
            strokeWidth={strokeTrack}
            fill="none"
          />
          {/* Active arc — score-responsive color, round caps */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={arcColor}
            strokeWidth={strokeArc}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={dash}
            style={{ transition: "stroke-dashoffset 600ms ease" }}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>

        {/* Score number centered inside the ring */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span
            className="text-3xl font-extrabold tabular-nums leading-none"
            style={{ color: textColor }}
          >
            {s}
          </span>
          <span className="text-xs text-slate-400 mt-0.5 tabular-nums">/100</span>
        </div>
      </div>

      {/* Label below ring */}
      <div className="text-xs text-slate-400 uppercase tracking-widest">
        Resilience Score
      </div>
    </div>
  );
}
