"use client";

import type { RiskLevel } from "./RiskLevelCard";

export type CompoundType = "hot_dry" | "hot_humid";

interface CompoundEventData {
  type: CompoundType;
  daysPerYear: number;
  trendPerDecade: number | null;
  riskLevel: RiskLevel;
  description: string;
}

interface CompoundRiskCardProps {
  compound: CompoundEventData;
}

const COMPOUND_META: Record<
  CompoundType,
  { icon: string; title: string; longExplanation: string }
> = {
  hot_dry: {
    icon: "☀️🏜️",
    title: "Hot & Dry Days",
    longExplanation:
      "When extreme heat and drought hit at the same time, cooling costs spike, " +
      "vegetation withers, and wildfire risk rises. These events are harder to cope " +
      "with than either hazard alone.",
  },
  hot_humid: {
    icon: "☀️💦",
    title: "Hot & Humid Days",
    longExplanation:
      "High temperatures combined with high humidity make the human body work harder " +
      "to cool down. Outdoor activity becomes dangerous and air conditioning less effective.",
  },
};

const RISK_BADGE: Record<RiskLevel, string> = {
  Low:      "bg-emerald-100 text-emerald-800",
  Moderate: "bg-amber-100   text-amber-800",
  High:     "bg-orange-100  text-orange-800",
  Severe:   "bg-red-100     text-red-800",
};

function TrendArrow({ trend }: { trend: number | null }) {
  if (trend === null) return null;
  const sign  = trend > 0 ? "+" : "";
  const color = trend > 2 ? "text-red-500" : trend > 0 ? "text-amber-500" : "text-emerald-500";
  const arrow = trend > 0 ? "↑" : "↓";
  return (
    <span className={`text-xs font-medium ${color}`}>
      {arrow} {sign}{trend.toFixed(1)} days/decade
    </span>
  );
}

export default function CompoundRiskCard({ compound }: CompoundRiskCardProps) {
  const meta = COMPOUND_META[compound.type];
  if (!meta) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800/50">
      <div className="flex items-start justify-between mb-2 gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{meta.icon}</span>
          <span className="font-semibold text-sm">{meta.title}</span>
        </div>
        <span
          className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${RISK_BADGE[compound.riskLevel]}`}
        >
          {compound.riskLevel}
        </span>
      </div>

      <div className="flex items-center gap-3 mb-3">
        <div className="text-center">
          <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
            {compound.daysPerYear.toFixed(1)}
          </p>
          <p className="text-[10px] text-slate-500 uppercase tracking-wide">days / year</p>
        </div>
        <div className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
        <TrendArrow trend={compound.trendPerDecade} />
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        {meta.longExplanation}
      </p>
    </div>
  );
}
