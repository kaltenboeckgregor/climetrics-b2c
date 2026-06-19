"use client";

// NOTE: This component is currently unused (not imported anywhere in the app).
// If it is ever revived, double-check HAZARD_LABELS below against the live
// score (heat/extreme_rain/drought only, see src/lib/oeks15/engine.ts
// WEIGHTS) — wind has been removed since this component was last wired up.

import type { RiskLevel } from "./RiskLevelCard";
import { penaltyToRiskLevel } from "./RiskLevelCard";

interface HazardScores {
  penalty: number;
  contribution: number;
}

interface ScenarioResult {
  resilienceScore: number;
  riskIndex: number;
  components: Record<string, HazardScores>;
  topDrivers: string[];
}

interface ScenarioDivergenceProps {
  ssp126: ScenarioResult | null;
  ssp245: ScenarioResult | null;
  ssp585: ScenarioResult | null;
  window: string;
}

const SCEN_LABELS: Record<string, { label: string; color: string; dot: string }> = {
  ssp126: { label: "Low emissions (SSP1-2.6)",  color: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  ssp245: { label: "Mid emissions (SSP2-4.5)",  color: "text-blue-700   dark:text-blue-400",     dot: "bg-blue-500" },
  ssp585: { label: "High emissions (SSP5-8.5)", color: "text-red-700    dark:text-red-400",       dot: "bg-red-500" },
};

const HAZARD_LABELS: Record<string, string> = {
  heat:         "Heat",
  extreme_rain: "Rain",
  drought:      "Drought",
};

function ScoreBar({ score, color }: { score: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-slate-100 dark:bg-slate-700 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-xs font-mono w-8 text-right">{score.toFixed(0)}</span>
    </div>
  );
}

export default function ScenarioDivergence({
  ssp126,
  ssp245,
  ssp585,
  window,
}: ScenarioDivergenceProps) {
  const scenarios = { ssp126, ssp245, ssp585 };
  const available = Object.entries(scenarios).filter(([, v]) => v !== null) as [
    string,
    ScenarioResult,
  ][];

  if (available.length < 2) return null;

  // Score divergence
  const s126score = ssp126?.resilienceScore ?? null;
  const s585score = ssp585?.resilienceScore ?? null;
  const divergence = s126score !== null && s585score !== null ? s126score - s585score : null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-5 bg-white dark:bg-slate-800/50">
      <div className="mb-4">
        <h3 className="font-semibold text-sm mb-0.5">Scenario Comparison</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          How much does climate action matter for this location? ({window})
        </p>
      </div>

      {/* Resilience score per scenario */}
      <div className="space-y-2 mb-5">
        {available.map(([scen, data]) => {
          const meta = SCEN_LABELS[scen];
          return (
            <div key={scen}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className={`flex items-center gap-1.5 ${meta.color}`}>
                  <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                  {meta.label}
                </span>
              </div>
              <ScoreBar
                score={data.resilienceScore}
                color={
                  scen === "ssp126"
                    ? "bg-emerald-400"
                    : scen === "ssp245"
                    ? "bg-blue-400"
                    : "bg-red-400"
                }
              />
            </div>
          );
        })}
      </div>

      {/* Divergence callout */}
      {divergence !== null && Math.abs(divergence) >= 2 && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-3 text-xs text-emerald-800 dark:text-emerald-300">
          <span className="font-semibold">Climate action matters: </span>
          Strong emissions reductions (SSP1-2.6 vs SSP5-8.5) could improve
          resilience by <span className="font-bold">{divergence.toFixed(1)} points</span> at
          this location.
        </div>
      )}

      {/* Per-hazard comparison (SSP126 vs SSP585 only) */}
      {ssp126 && ssp585 && (
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
            Hazard comparison: low vs high emissions
          </p>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(HAZARD_LABELS).map(([key, label]) => {
              const p126 = ssp126.components[key]?.penalty ?? 0;
              const p585 = ssp585.components[key]?.penalty ?? 0;
              const rl126 = penaltyToRiskLevel(p126);
              const rl585 = penaltyToRiskLevel(p585);
              const improved = rl126 !== rl585;
              return (
                <div key={key} className="text-xs">
                  <p className="text-slate-500 mb-1 font-medium">{label}</p>
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold
                      ${rl126 === "Low" ? "bg-emerald-100 text-emerald-700" :
                        rl126 === "Moderate" ? "bg-amber-100 text-amber-700" :
                        rl126 === "High" ? "bg-orange-100 text-orange-700" :
                        "bg-red-100 text-red-700"}`}>
                      {rl126}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold
                      ${rl585 === "Low" ? "bg-emerald-100 text-emerald-700" :
                        rl585 === "Moderate" ? "bg-amber-100 text-amber-700" :
                        rl585 === "High" ? "bg-orange-100 text-orange-700" :
                        "bg-red-100 text-red-700"}`}>
                      {rl585}
                    </span>
                    {improved && <span className="text-amber-500">⚠</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
