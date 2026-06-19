"use client";

export type RiskLevel = "Low" | "Moderate" | "High" | "Severe";
export type HazardType = "heat" | "flood" | "drought";

interface RiskLevelCardProps {
  hazard: HazardType;
  riskLevel: RiskLevel;
  headline: string;
  plainExplanation: string;
  iconEmoji?: string;
  uncertaintyRange?: { low: RiskLevel; high: RiskLevel };
  onClick?: () => void;
  compact?: boolean;
}

const LEVEL_STYLES: Record<RiskLevel, string> = {
  Low:      "border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40",
  Moderate: "border-amber-300   bg-amber-50   dark:border-amber-700   dark:bg-amber-950/40",
  High:     "border-orange-400  bg-orange-50  dark:border-orange-700  dark:bg-orange-950/40",
  Severe:   "border-red-400     bg-red-50     dark:border-red-700     dark:bg-red-950/40",
};

const LEVEL_BADGE: Record<RiskLevel, string> = {
  Low:      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300",
  Moderate: "bg-amber-100   text-amber-800   dark:bg-amber-900/50   dark:text-amber-300",
  High:     "bg-orange-100  text-orange-800  dark:bg-orange-900/50  dark:text-orange-300",
  Severe:   "bg-red-100     text-red-800     dark:bg-red-900/50     dark:text-red-300",
};

const DEFAULT_ICONS: Record<HazardType, string> = {
  heat:    "🌡️",
  flood:   "🌊",
  drought: "💧",
};

/** Convert a raw penalty value (0–100) to a risk level label. */
export function penaltyToRiskLevel(penalty: number): RiskLevel {
  if (penalty < 30) return "Low";
  if (penalty < 55) return "Moderate";
  if (penalty < 75) return "High";
  return "Severe";
}

/** Plain-language explanation per hazard + level. No technical jargon. */
export function hazardExplanation(
  hazard: HazardType,
  level: RiskLevel,
  scenario: string = "ssp245",
  mode: string = "today",
): string {
  const future = mode === "end_century" ? "by end of century" : "in coming decades";

  const texts: Record<HazardType, Record<RiskLevel, string>> = {
    heat: {
      Low:      "Summers remain manageable. Heat stress events are infrequent.",
      Moderate: "Warmer summers with occasional heatwaves. Cooling demand will rise.",
      High:     `Extended heatwaves become common ${future}. Nights stay hot, making recovery harder.`,
      Severe:   `Extreme heat dominates summers ${future}. Many days above 35 °C with little overnight relief.`,
    },
    flood: {
      Low:      "Flood risk at this location is low based on available hazard data.",
      Moderate: "Some exposure to periodic flooding. Consider property-level resilience measures.",
      High:     "Elevated flood risk. Heavier rainfall will put pressure on drainage and nearby waterways.",
      Severe:   "High flood exposure. This location faces significant inundation risk in extreme events.",
    },
    drought: {
      Low:      "Water balance remains mostly positive. Dry spells are short and infrequent.",
      Moderate: "Longer dry periods expected. Summer water shortages may occur occasionally.",
      High:     `Drought stress increases substantially ${future}. Soil moisture and groundwater levels under pressure.`,
      Severe:   `Severe and prolonged droughts projected ${future}. Water scarcity becomes a significant annual concern.`,
    },
  };

  return texts[hazard]?.[level] ?? `${level} ${hazard} risk.`;
}

export default function RiskLevelCard({
  hazard,
  riskLevel,
  headline,
  plainExplanation,
  iconEmoji,
  uncertaintyRange,
  onClick,
  compact = false,
}: RiskLevelCardProps) {
  const icon = iconEmoji ?? DEFAULT_ICONS[hazard];

  return (
    <div
      onClick={onClick}
      className={[
        "rounded-xl border-2 p-4 transition-all",
        LEVEL_STYLES[riskLevel],
        onClick ? "cursor-pointer hover:shadow-md" : "",
      ].join(" ")}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${LEVEL_BADGE[riskLevel]}`}>
          {riskLevel}
        </span>
      </div>

      <p className="font-semibold text-sm leading-tight mb-1">{headline}</p>

      {!compact && (
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          {plainExplanation}
        </p>
      )}

      {uncertaintyRange && (
        <p className="text-xs text-slate-500 dark:text-slate-500 mt-2 italic">
          Model range: {uncertaintyRange.low} – {uncertaintyRange.high}
        </p>
      )}
    </div>
  );
}
