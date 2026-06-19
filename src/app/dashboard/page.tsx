"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ThermometerSun,
  CloudRain,
  Droplets,
  Waves,
  Info,
  AlertTriangle,
  ShieldCheck,
  ChevronDown,
  Sun,
  Handshake,
  Wrench,
} from "lucide-react";
import Header from "@/components/Header";
import ScoreRing from "@/components/ScoreRing";
import heatBaseline from "@/lib/baselines/heat_penalty_austria_baseline.json";
import { getHeatSeverityTier, getHeatTopPercentInAustria } from "@/lib/heat-severity";
import { penaltyToRiskLevel, hazardExplanation, type HazardType } from "@/components/RiskLevelCard";
import UncertaintyBar from "@/components/UncertaintyBar";
import CompoundRiskCard from "@/components/CompoundRiskCard";

type Mode = "today" | "end_century" | "year";
type Scenario = "ssp126" | "ssp245" | "ssp585";
type Plan = "basic" | "pro" | "ultra" | "enterprise";

type ResilienceComponent = {
  penalty: number;
  weight?: number;
  contribution?: number;
  explain?: string;
  metrics: Record<string, number>;
};

type FloodComponent = {
  hazard_level: "none" | "medium" | "high" | "very_high";
  hq30: boolean;
  hq100: boolean;
  hq300: boolean;
  min_return_period: 30 | 100 | 300 | null;
  cap: number;
  cap_applied: boolean;
  explain: string;
  explain_short?: string;
  cap_reason?: string | null;
};

type DataSourceBlock = {
  name: "oeks15" | "cmip6" | "euro_cordex";
  label: string;
  resolution_km: number;
  model_type: string;
  description?: string;
  ensemble_size?: string;
  plan_tier?: string;
};

type GwlBlock = {
  level: number;
  label: string;
  expected_warming_c: number;
  capped: boolean;
};

type ResilienceResponse = {
  mode: Mode;
  year?: number;
  window: string;
  scenario: Scenario;
  plan?: Record<string, unknown>;
  location: { lat: number; lon: number; name?: string };
  resilienceScore: number;
  baseResilienceScore?: number;
  finalResilienceScore?: number;
  riskIndex: number;
  cap_applied?: boolean;
  mainRiskDrivers?: string;
  components: Record<string, ResilienceComponent | FloodComponent>;
  topDrivers: string[];
  explanations: { scoreMeaning: string; austriaContext: string };
  data_source?: DataSourceBlock;
  gwl?: GwlBlock;
  fallback_applied?: boolean;
  execution_profile?: Record<string, string | number | boolean>;
};

type UncertaintyMetric = {
  p10: number; p25: number; median: number; p75: number; p90: number;
  spread: number; n_models: number; cv: number;
};
type UncertaintyData = {
  metrics: Record<string, UncertaintyMetric>;
  hazard_agreement: Record<string, number>;
};
type CompoundEventResult = {
  days_per_year: number;
  trend_per_decade: number | null;
  risk_level: "Low" | "Moderate" | "High" | "Severe";
  description: string;
  available: boolean;
};
type CompoundData = {
  compound_events: {
    hot_dry: CompoundEventResult;
    hot_humid: CompoundEventResult | null;
  };
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

function componentKeyToHazard(key: string): HazardType {
  if (key === "extreme_rain") return "flood";
  return key as HazardType;
}

const DEFAULT_LAT = 48.208;
const DEFAULT_LON = 16.374;

const componentNames: Record<string, string> = {
  heat: "Heat",
  extreme_rain: "Extreme Rain",
  drought: "Drought",
};

const componentIcons: Record<string, typeof ThermometerSun> = {
  heat: ThermometerSun,
  extreme_rain: CloudRain,
  drought: Droplets,
};

const metricLabels: Record<string, string> = {
  hw_days: "Heatwave days",
  hw_max_len: "Longest heatwave",
  very_hot35: ">=35C days",
  tmax_p99: "P99 Tmax (C)",
  tropical_nights: "Tropical nights",
  rx1day: "Max 1-day rain (mm)",
  rx5day: "Max 5-day rain (mm)",
  r20mm: ">=20mm events (proxy)",
  r30mm: ">=30mm events (proxy)",
  max_cdd: "Max dry streak",
  dry_days: "Dry days",
  deficit_months: "Deficit months",
  water_balance_mean: "Water balance mean",
};

const simpleMetricLabels: Record<string, string> = {
  hw_days:              "Heatwave days",
  hw_max_len:           "Longest heatwave (days)",
  very_hot35:           "Extreme hot days (>35°C)",
  tmax_p99:             "Peak temperature P99 (°C)",
  tropical_nights:      "Tropical nights",
  rx1day:               "Max 1-day rainfall (mm)",
  rx5day:               "Max 5-day rainfall (mm)",
  r20mm:                ">=20mm counts (proxy)",
  r30mm:                ">=30mm counts (proxy)",
  rx10day:              "Max 10-period rainfall (mm)",
  r10mm_3day_run_days:  "3-period rain-run days",
  max_r10mm_run_len:    "Longest persistent rain (periods)",
  r10mm_days:           "Rain frequency (periods)",
  max_cdd:              "Max dry streak (periods)",
  dry_days:             "Dry days",
  deficit_months:       "Deficit months",
  water_balance_mean:   "Mean water balance",
};

const METRIC_GROUPS: Record<string, Array<{ label: string; keys: string[]; proxy?: boolean }>> = {
  heat: [
    { label: "Heat intensity",      keys: ["hw_days", "hw_max_len", "very_hot35", "tmax_p99"] },
    { label: "Night-time stress",   keys: ["tropical_nights"] },
  ],
  extreme_rain: [
    { label: "Intense rainfall",    keys: ["rx1day", "rx5day", "r20mm", "r30mm"], proxy: true },
    { label: "Persistent rainfall", keys: ["rx10day", "r10mm_3day_run_days", "max_r10mm_run_len", "r10mm_days"] },
  ],
  drought: [
    { label: "Dry period",          keys: ["max_cdd", "dry_days"] },
    { label: "Water stress",        keys: ["deficit_months", "water_balance_mean"] },
  ],
};

// Generic, non-quantified adaptation suggestions per hazard driver. These are
// frontend-only content (the API does not provide measures) — derived from
// whichever components have the highest penalty for this location. No score-,
// euro-, or ROI-effect claims, per analyst review (must stay generic).
const MEASURES_BY_DRIVER: Record<string, { driverLabel: string; icon: typeof Sun; items: string[] }> = {
  heat: {
    driverLabel: "Heat",
    icon: Sun,
    items: [
      "Exterior shading (blinds, awnings)",
      "Greening & shade trees nearby",
      "Heat pump — for cooling & efficiency, not a fix for outdoor heat exposure",
    ],
  },
  extreme_rain: {
    driverLabel: "Heavy rain",
    icon: CloudRain,
    items: [
      "Backflow valve — helps protect against sewer backup",
      "Rainwater harvesting / retention",
    ],
  },
  drought: {
    driverLabel: "Drought",
    icon: Droplets,
    items: ["Cistern for water storage", "Smart irrigation systems"],
  },
};

// Placeholder-only marketplace content. No real providers, ratings or funding
// amounts — illustrative preview per analyst review (must stay clearly labeled).
const PREVIEW_PROVIDERS: Array<{ name: string; trade: string }> = [
  { name: "Example Installer", trade: "Shading & greening" },
  { name: "Sample Roofer", trade: "Rainwater systems" },
  { name: "Demo Heat Pump Co.", trade: "Cooling & efficiency" },
];

function PreviewBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200 ${className}`}>
      Illustrative preview — coming soon
    </span>
  );
}

const FLOOD_BADGE: Record<string, { label: string; bg: string; text: string }> = {
  none:      { label: "No risk",           bg: "bg-emerald-50", text: "text-emerald-700" },
  medium:    { label: "Medium (HQ300)",    bg: "bg-amber-50",   text: "text-amber-700"   },
  high:      { label: "High (HQ100)",      bg: "bg-orange-50",  text: "text-orange-700"  },
  very_high: { label: "Very high (HQ30)",  bg: "bg-red-50",     text: "text-red-700"     },
};

const SCENARIO_LABELS: Record<string, { short: string; long: string }> = {
  ssp126: { short: "SSP1-2.6", long: "Low emissions"      },
  ssp245: { short: "SSP2-4.5", long: "Moderate emissions" },
  ssp585: { short: "SSP5-8.5", long: "High emissions"     },
};

// ---------------------------------------------------------------------------
// Preset planning windows (anchor year → 10-year window)
// These are user-facing input buttons only. The backend translates the chosen
// year + scenario into a Global Warming Level (GWL) and interpolates between
// official AAR2 climate states — it does NOT read a fixed calendar window.
// ---------------------------------------------------------------------------
const PRESET_WINDOWS = [
  { year: 2040, sublabel: "2035–2044" },
  { year: 2050, sublabel: "2045–2054" },
  { year: 2060, sublabel: "2055–2064" },
  { year: 2070, sublabel: "2065–2074" },
  { year: 2080, sublabel: "2075–2084" },
  { year: 2090, sublabel: "2085–2094" },
  { year: 2100, sublabel: "2095–2100" },
] as const;

// ---------------------------------------------------------------------------
// Plan metadata — label + data source used in read-only display.
// All plans use the same ÖKS15 / AAR2-CCIP data (1 km) — plans differ only in
// feature scope, never in data resolution or model quality.
// ---------------------------------------------------------------------------
const PLAN_META: Record<Plan, { label: string; dataSource: "oeks15" }> = {
  basic:      { label: "Basic",      dataSource: "oeks15" },
  pro:        { label: "Pro",        dataSource: "oeks15" },
  ultra:      { label: "Ultra",      dataSource: "oeks15" },
  enterprise: { label: "Enterprise", dataSource: "oeks15" },
};

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

function resilienceCategory(score: number) {
  if (score >= 75) return { label: "Resilient",     color: "text-emerald-700", bg: "bg-emerald-50",  border: "border-emerald-200" };
  if (score >= 55) return { label: "Moderate Risk", color: "text-amber-700",   bg: "bg-amber-50",    border: "border-amber-200"   };
  if (score >= 35) return { label: "Elevated Risk", color: "text-orange-700",  bg: "bg-orange-50",   border: "border-orange-300"  };
  return             { label: "High Risk",      color: "text-red-700",     bg: "bg-red-50",      border: "border-red-200"     };
}

// Score is shown as a ~5-point band rather than a false-precision single number,
// to avoid implying more accuracy than the underlying climate models support.
function scoreBand(score: number): string {
  const lo = Math.max(0, Math.floor(score / 5) * 5);
  const hi = Math.min(100, lo + 5);
  return `${lo}–${hi}`;
}

function heroSentence(score: number, flood: FloodComponent | undefined): string {
  if (flood?.cap_applied) return "Flood risk is the main factor limiting the score at this location.";
  if (score >= 75) return "This location shows strong resilience under the selected scenario.";
  if (score >= 55) return "This location faces moderate climate risks under the selected scenario.";
  if (score >= 35) return "This location faces elevated climate risks. Some adaptation is advisable.";
  return "This location faces high climate risks. Targeted adaptation is recommended.";
}

function severityBadge(penalty: number) {
  if (penalty >= 75) return { label: "Severe",   cls: "bg-red-100 text-red-700 border border-red-200" };
  if (penalty >= 55) return { label: "High",     cls: "bg-orange-100 text-orange-700 border border-orange-200" };
  if (penalty >= 35) return { label: "Moderate", cls: "bg-amber-100 text-amber-700 border border-amber-200" };
  return               { label: "Low",      cls: "bg-emerald-100 text-emerald-700 border border-emerald-200" };
}

function scenarioBarColor(score: number): string {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-lime-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-red-500";
}

function fmtMetric(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export default function Dashboard() {
  const searchParams = useSearchParams();
  const [latInput, setLatInput] = useState(DEFAULT_LAT.toFixed(3));
  const [lonInput, setLonInput] = useState(DEFAULT_LON.toFixed(3));
  const [lat, setLat] = useState(DEFAULT_LAT);
  const [lon, setLon] = useState(DEFAULT_LON);
  const [scenario, setScenario] = useState<Scenario>("ssp245");
  const [mode, setMode] = useState<Mode>("today");
  const [year, setYear] = useState(2050);
  const [plan, setPlan] = useState<Plan>("pro");
  const [data, setData] = useState<ResilienceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scenarioScores, setScenarioScores] = useState<Record<string, number | null>>({ ssp126: null, ssp245: null, ssp585: null });
  const [scenarioLoading, setScenarioLoading] = useState(false);
  const [todayScore, setTodayScore] = useState<number | null>(null);
  const [uncertainty, setUncertainty] = useState<UncertaintyData | null>(null);
  const [compoundEvents, setCompoundEvents] = useState<CompoundData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    const qLat = searchParams.get("lat");
    const qLon = searchParams.get("lon");
    const qScenario = searchParams.get("scenario") as Scenario | null;
    const qMode = searchParams.get("mode") as Mode | null;
    const qYear = searchParams.get("year");
    if (qLat && !Number.isNaN(Number(qLat))) {
      const v = Number(qLat);
      setLat(v);
      setLatInput(v.toFixed(3));
    }
    if (qLon && !Number.isNaN(Number(qLon))) {
      const v = Number(qLon);
      setLon(v);
      setLonInput(v.toFixed(3));
    }
    if (qScenario && ["ssp126", "ssp245", "ssp585"].includes(qScenario)) setScenario(qScenario);
    if (qMode && ["today", "end_century", "year"].includes(qMode)) setMode(qMode);
    if (qYear && !Number.isNaN(Number(qYear))) setYear(Number(qYear));
    const qPlan = searchParams.get("plan") as Plan | null;
    if (qPlan && ["basic", "pro", "ultra", "enterprise"].includes(qPlan)) setPlan(qPlan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyLocation = () => {
    const latVal = parseFloat(latInput);
    const lonVal = parseFloat(lonInput);
    if (!Number.isFinite(latVal) || !Number.isFinite(lonVal)) {
      setError("Please enter valid coordinates (e.g. 48.208 / 16.374).");
      return;
    }
    setLat(latVal);
    setLon(lonVal);
  };

  // Single sequential effect — avoids concurrent NetCDF access on the Austria Flask server.
  // Uses AbortController to cancel in-flight HTTP requests when dependencies change
  // (e.g. user switches plan or scenario before the previous request completes).
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const run = async () => {
      // 1. Main fetch
      setLoading(true);
      setError(null);
      setScenarioLoading(true);
      setScenarioScores({ ssp126: null, ssp245: null, ssp585: null });
      setTodayScore(null);
      setUncertainty(null);
      setCompoundEvents(null);
      try {
        const params = new URLSearchParams({ lat: String(lat), lon: String(lon), scenario, mode, plan });
        if (mode === "year") params.set("year", String(year));
        const res = await fetch(`/api/resilience?${params.toString()}`, { cache: "no-store", signal });
        if (signal.aborted) return;
        if (!res.ok) throw new Error((await res.text()) || "API call failed");
        setData((await res.json()) as ResilienceResponse);
      } catch (err) {
        if (signal.aborted) return;
        setData(null);
        setError((err as Error).message);
      } finally {
        if (!signal.aborted) setLoading(false);
      }

      if (signal.aborted) return;

      // 2. Today-baseline delta (only when mode !== today)
      if (mode !== "today") {
        try {
          const p = new URLSearchParams({ lat: String(lat), lon: String(lon), scenario, mode: "today", plan });
          const r = await fetch(`/api/resilience?${p}`, { signal });
          if (signal.aborted) return;
          const d = r.ok ? (await r.json() as ResilienceResponse) : null;
          if (!signal.aborted) setTodayScore(d?.resilienceScore ?? null);
        } catch { /* ignore */ }
      }

      if (signal.aborted) return;

      // 3. Scenario comparison — one at a time to limit backend load
      const scenarioList = ["ssp126", "ssp245", "ssp585"] as const;
      const out: Record<string, number | null> = { ssp126: null, ssp245: null, ssp585: null };
      for (const s of scenarioList) {
        if (signal.aborted) break;
        try {
          const p = new URLSearchParams({ lat: String(lat), lon: String(lon), scenario: s, mode, plan });
          if (mode === "year") p.set("year", String(year));
          const r = await fetch(`/api/resilience?${p}`, { signal });
          if (signal.aborted) break;
          const d = r.ok ? (await r.json() as ResilienceResponse) : null;
          out[s] = d?.resilienceScore ?? null;
        } catch { /* ignore */ }
      }
      if (!signal.aborted) { setScenarioScores(out); setScenarioLoading(false); }

      if (signal.aborted) return;

      // 4. Lazy analytics — loaded after primary score is shown, parallel but lower priority
      setAnalyticsLoading(true);
      const analyticsBase = new URLSearchParams({ lat: String(lat), lon: String(lon), scenario, mode, plan });
      if (mode === "year") analyticsBase.set("year", String(year));
      const [unc, cmp] = await Promise.all([
        fetch(`/api/analytics?type=uncertainty&${analyticsBase}`, { cache: "no-store", signal })
          .then(r => r.ok ? r.json() as Promise<UncertaintyData> : null)
          .catch(() => null),
        fetch(`/api/analytics?type=compound&${analyticsBase}`, { cache: "no-store", signal })
          .then(r => r.ok ? r.json() as Promise<CompoundData> : null)
          .catch(() => null),
      ]);
      if (!signal.aborted) {
        setUncertainty(unc ?? null);
        setCompoundEvents(cmp ?? null);
        setAnalyticsLoading(false);
      }
    };
    run();
    // Abort all in-flight requests when the user changes lat/lon/scenario/mode/year/plan
    return () => { controller.abort(); };
  }, [lat, lon, scenario, mode, year, plan]);

  // ---------------------------------------------------------------------------
  // Derived values
  // ---------------------------------------------------------------------------

  const presetWindow = mode === "year" ? PRESET_WINDOWS.find(w => w.year === year) : null;
  const todayLabel = data?.mode === "today" && data?.gwl ? `Today (≈ +${data.gwl.expected_warming_c.toFixed(1)} °C)` : "Today (≈ +1.3 °C)";
  const activeWindow = data?.window ?? (
    mode === "today" ? todayLabel :
    presetWindow ? presetWindow.sublabel :
    `${year - 2}–${year + 2}`
  );
  const flood = data?.components?.flood as FloodComponent | undefined;
  const floodBadge = FLOOD_BADGE[flood?.hazard_level ?? "none"];
  const componentRows = Object.entries(data?.components ?? {}).filter(([k]) => k !== "flood") as Array<[string, ResilienceComponent]>;
  const heatRow = componentRows.find(([k]) => k.toLowerCase() === "heat");
  const heatPenaltyInfo = heatRow?.[1]?.penalty;
  const heatTierInfo = typeof heatPenaltyInfo === "number" ? getHeatSeverityTier(heatPenaltyInfo) : null;
  const heatTopPercentInfo = typeof heatPenaltyInfo === "number"
    ? getHeatTopPercentInAustria(heatPenaltyInfo, heatBaseline.samples_sorted as number[])
    : null;
  const deltaVsToday = mode !== "today" && todayScore !== null && data
    ? data.resilienceScore - todayScore
    : null;

  const cat = resilienceCategory(data?.resilienceScore ?? 0);
  const sentence = data ? heroSentence(data.resilienceScore, flood) : "";

  const topDrivers = componentRows
    .slice()
    .sort((a, b) => b[1].penalty - a[1].penalty)
    .slice(0, 3);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />
      <main className="mx-auto max-w-5xl px-6 md:px-8 py-10 space-y-5">

        {/* ================================================================== */}
        {/* ROW 1 — Controls (left) + Hero Summary (right)                     */}
        {/* ================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">

          {/* LEFT: Controls */}
          <section className="card h-full flex flex-col">
            {/* Top: interactive controls */}
            <div className="space-y-5">
              <div className="grid grid-cols-[1fr_1fr_auto] gap-3 items-end">
                <div>
                  <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Latitude</label>
                  <input
                    value={latInput}
                    onChange={(e) => setLatInput(e.target.value)}
                    className="mt-1 w-full border rounded-xl px-3 py-2 text-sm"
                    inputMode="decimal"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Longitude</label>
                  <input
                    value={lonInput}
                    onChange={(e) => setLonInput(e.target.value)}
                    className="mt-1 w-full border rounded-xl px-3 py-2 text-sm"
                    inputMode="decimal"
                  />
                </div>
                <button className="btn btn-primary h-[38px] mt-5" onClick={applyLocation}>Update</button>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Scenario</div>
                <div className="flex flex-wrap gap-2">
                  {(["ssp126", "ssp245", "ssp585"] as Scenario[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setScenario(s)}
                      disabled={mode === "today"}
                      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                        mode === "today"
                          ? "bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed"
                          : scenario === s
                          ? "bg-[var(--brand-emerald)] text-white border-[var(--brand-emerald)]"
                          : "bg-white border-slate-200 text-slate-600 hover:border-[var(--brand-emerald)]"
                      }`}
                    >
                      {SCENARIO_LABELS[s]?.short}
                    </button>
                  ))}
                </div>
                {mode === "today" ? (
                  <p className="text-xs text-slate-400 mt-2">For the present, scenario choice has no effect — emissions pathways only diverge in the future.</p>
                ) : (
                  <p className="text-xs text-slate-400 mt-2">The scenario changes how fast this year&apos;s warming level is reached — year + scenario together map to a Global Warming Level, not a fixed calendar date.</p>
                )}
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Time window</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setMode("today")}
                    className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                      mode === "today"
                        ? "bg-[var(--brand-graphite)] text-white border-[var(--brand-graphite)]"
                        : "bg-white border-slate-200 text-slate-600 hover:border-[var(--brand-graphite)]"
                    }`}
                  >
                    Today (≈ +1.3 °C)
                  </button>
                  {PRESET_WINDOWS.map((w) => (
                    <button
                      key={w.year}
                      onClick={() => { setMode("year"); setYear(w.year); }}
                      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                        mode === "year" && year === w.year
                          ? "bg-[var(--brand-graphite)] text-white border-[var(--brand-graphite)]"
                          : "bg-white border-slate-200 text-slate-600 hover:border-[var(--brand-graphite)]"
                      }`}
                    >
                      {w.year}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Year is translated into a warming level (Global Warming Level, GWL) for the chosen scenario — the score is interpolated between official AAR2 climate states, not read from a fixed calendar window.
                </p>
              </div>

              {error && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </div>
              )}
            </div>

            {/* Bottom: current selection summary — fills remaining height intentionally */}
            <div className="mt-auto pt-5 border-t border-slate-100 space-y-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                Current selection
              </p>
              <dl className="space-y-1.5 text-xs">
                <div className="flex items-baseline gap-3">
                  <dt className="text-slate-400 w-16 shrink-0">Plan</dt>
                  <dd className="font-medium text-slate-700">{PLAN_META[plan].label}</dd>
                </div>
                <div className="flex items-baseline gap-3">
                  <dt className="text-slate-400 w-16 shrink-0">Location</dt>
                  <dd className="font-medium text-slate-700 tabular-nums">
                    {data?.location?.name ?? `${lat.toFixed(3)}, ${lon.toFixed(3)}`}
                  </dd>
                </div>
                <div className="flex items-baseline gap-3">
                  <dt className="text-slate-400 w-16 shrink-0">Scenario</dt>
                  <dd className="font-medium text-slate-700">
                    {SCENARIO_LABELS[scenario]?.long}
                    <span className="text-slate-400 font-normal ml-1">{SCENARIO_LABELS[scenario]?.short}</span>
                  </dd>
                </div>
                <div className="flex items-baseline gap-3">
                  <dt className="text-slate-400 w-16 shrink-0">Window</dt>
                  <dd className="font-medium text-slate-700">{activeWindow}</dd>
                </div>
              </dl>
              <Link
                href="/standortauswahl"
                className="inline-block text-xs text-emerald-600 hover:underline pt-1"
              >
                ← Back to map
              </Link>
            </div>
          </section>

          {/* RIGHT: Hero Summary */}
          <section className={`card h-full border-2 ${cat.border} flex flex-col`}>
            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4">
                <div className="w-16 h-16 rounded-full bg-slate-100 animate-pulse" />
                <div className="text-sm text-slate-400">Loading climate data…</div>
              </div>
            ) : data ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-4">
                {/* 1. Score ring — primary visual anchor */}
                <ScoreRing score={data.resilienceScore} />
                <p className="text-[11px] text-slate-400 -mt-1">
                  Shown as a band (<span className="font-medium text-slate-500 tabular-nums">{scoreBand(data.resilienceScore)}</span>) to reflect model uncertainty — not an exact prediction.
                </p>

                {/* 2. Risk category — dominant label */}
                <div className={`flex items-center gap-2 text-2xl font-bold tracking-tight ${cat.color}`}>
                  {cat.label === "Resilient" ? <ShieldCheck className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                  {cat.label}
                </div>

                {/* 3. Context: window + scenario */}
                <div className="text-xs uppercase tracking-widest text-slate-400">
                  {activeWindow} · {SCENARIO_LABELS[scenario]?.long}
                </div>

                {/* 4. Interpretation sentence */}
                <p className="text-sm text-slate-600 leading-relaxed max-w-xs mt-1">
                  {sentence}
                </p>

                {/* 5a. Data source badge — always derived from backend data_source object */}
                {(() => {
                  // data.data_source is an object: { name: "oeks15", resolution_km, ... }
                  const srcName: "oeks15" | "cmip6" | "euro_cordex" =
                    data.data_source?.name ?? PLAN_META[plan].dataSource;
                  const resKm = data.data_source?.resolution_km;
                  const isOeks15 = srcName === "oeks15";
                  const badgeLabel = isOeks15
                    ? `ÖKS15 / AAR2-CCIP · ${resKm ?? 1} km`
                    : `${srcName === "euro_cordex" ? "EURO-CORDEX" : "CMIP6"} · ~${resKm ?? 100} km`;
                  return (
                    <div className="flex flex-col items-center gap-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        isOeks15
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}>
                        {badgeLabel}
                      </span>
                      {!isOeks15 && (
                        <p className="text-xs text-amber-600 text-center max-w-xs leading-snug">
                          Climate indicators from ÖKS15 / AAR2-CCIP (1 km); flood zones from HORA.
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* 5b. Delta vs today — secondary context */}
                {deltaVsToday !== null && (
                  <div className="text-xs text-slate-500">
                    <span className={`font-semibold ${deltaVsToday >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                      {deltaVsToday >= 0 ? "+" : ""}{deltaVsToday.toFixed(1)}
                    </span>{" "}compared to today (≈ +1.3 °C)
                  </div>
                )}

                {/* 6. Flood cap alert — only when relevant */}
                {flood?.cap_applied && (
                  <div className="w-full flex items-start gap-2 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-red-700 mt-1">
                    <Waves className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      <span className="font-bold uppercase tracking-wide">Flood risk cap. </span>
                      Score capped at {flood.cap}/100 — this location sits in a HORA flood zone,
                      which limits resilience regardless of the climate-only score.
                    </span>
                  </div>
                )}

                {/* 7. Honesty footnotes — what's NOT in the score, kept visible not hidden */}
                <div className="w-full text-left text-[11px] text-slate-400 leading-relaxed mt-2 pt-2 border-t border-slate-100 space-y-1">
                  <p className="flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-300" />
                    <span><strong className="text-slate-500">Wind</strong> is not included in this score — Austria-wide wind projections are not yet reliable enough.</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-300" />
                    <span><strong className="text-slate-500">Drought</strong> reflects intensity only — how often droughts occur is not yet part of the score.</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-400 text-sm text-center px-6">
                Enter coordinates and press Update to see your climate risk score.
              </div>
            )}
          </section>
        </div>

        {/* ================================================================== */}
        {/* ROW 2 — Main Risk Drivers (left) + Scenario Comparison (right)     */}
        {/* ================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">

          {/* LEFT: Main Risk Drivers */}
          <section className="card h-full flex flex-col space-y-4">
            <div>
              <h2 className="font-semibold text-sm text-slate-700">Main Risk Drivers</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                The climate hazards with the biggest impact on this score.
                {flood && (
                  <> Flood is shown separately below — it works as a cap, not part of the hazard score.</>
                )}
              </p>
            </div>
            {!data ? (
              <div className="space-y-3 flex-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="h-14 rounded-xl bg-slate-50 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="divide-y divide-slate-50 flex-1 flex flex-col justify-center">
                {topDrivers.map(([key, comp]) => {
                  const sb = severityBadge(comp.penalty);
                  const hazard = componentKeyToHazard(key);
                  const riskLevel = penaltyToRiskLevel(comp.penalty);
                  const explanation = hazardExplanation(hazard, riskLevel, scenario, mode);
                  const Icon = componentIcons[key] ?? Info;
                  return (
                    <div key={key} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 text-slate-500">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-semibold text-sm text-slate-800">
                            {componentNames[key] ?? key}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${sb.cls}`}>
                            {sb.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">{explanation}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold tabular-nums text-slate-700 text-sm">
                          {comp.penalty.toFixed(0)}
                        </div>
                        <div className="text-xs text-slate-400">risk score</div>
                      </div>
                    </div>
                  );
                })}
                {flood && (
                  <div className="flex items-start gap-3 py-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 text-slate-500">
                      <Waves className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-semibold text-sm text-slate-800">Flood (HORA zone)</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${floodBadge.bg} ${floodBadge.text}`}>
                          {floodBadge.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {flood.cap_applied
                          ? `Capped at ${flood.cap}/100 — it limits the score regardless of the hazards above.`
                          : "Acts as a ceiling only when flood risk is significant."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* RIGHT: Scenario Comparison */}
          <section className="card h-full flex flex-col space-y-4">
            <div>
              <h2 className="font-semibold text-sm text-slate-700">Scenario Comparison</h2>
              <p className="text-xs text-slate-400 mt-0.5">{mode === "today"
                ? "At present all scenarios are identical — today's climate doesn't depend on the future emissions path. Pick a future year to compare."
                : "How climate risk may change under different emissions scenarios."}</p>
            </div>
            <div className="flex-1 flex flex-col justify-center space-y-4">
              {(["ssp126", "ssp245", "ssp585"] as const).map(s => {
                const score = scenarioScores[s];
                const isActive = s === scenario;
                const barColor = score != null ? scenarioBarColor(score) : "bg-slate-200";
                return (
                  <div key={s}>
                    <div className="flex items-center justify-between mb-1.5">
                      <button
                        type="button"
                        onClick={() => setScenario(s)}
                        className="text-left"
                      >
                        <span className={`text-xs font-semibold transition-colors ${isActive ? "text-emerald-700" : "text-slate-500 hover:text-slate-700"}`}>
                          {SCENARIO_LABELS[s]?.long}
                        </span>
                        <span className="text-xs text-slate-400 ml-1.5">{SCENARIO_LABELS[s]?.short}</span>
                      </button>
                      <span className="text-sm font-bold tabular-nums text-slate-800">
                        {score != null ? Math.round(score) : scenarioLoading ? "…" : "—"}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      {score != null && (
                        <div
                          className={`h-full transition-all ${barColor}`}
                          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-slate-400">
              Higher score means better resilience. Click a scenario to update the view.
            </p>
          </section>
        </div>

        {/* ================================================================== */}
        {/* ROW 3 — Adaptation Priorities (full width)                         */}
        {/* ================================================================== */}
        {data && componentRows.length > 0 && (
          <section className="card">
            <div className="mb-1">
              <h2 className="font-semibold text-sm text-slate-700">Where to Focus Adaptation</h2>
            </div>
            <p className="text-xs text-slate-400 mb-5">Ranked by impact — highest-impact hazards first.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {componentRows
                .slice()
                .sort((a, b) => b[1].penalty - a[1].penalty)
                .map(([key, comp], idx) => {
                  const sb = severityBadge(comp.penalty);
                  const Icon = componentIcons[key] ?? Info;
                  return (
                    <div
                      key={key}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-100 bg-slate-50/50 text-center"
                    >
                      <span className="text-xs text-slate-400 font-mono tabular-nums">{idx + 1}</span>
                      <Icon className="w-5 h-5 text-slate-500" />
                      <span className="font-semibold text-sm text-slate-800">{componentNames[key] ?? key}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${sb.cls}`}>
                        {sb.label}
                      </span>
                    </div>
                  );
                })}
            </div>
          </section>
        )}

        {/* ================================================================== */}
        {/* ROW 4 — Always-visible honesty band (context that must never be    */}
        {/* hidden behind a collapsed section — GWL/window, flood cap,         */}
        {/* drought intensity, wind scope, data source, license, no-Gutachten) */}
        {/* ================================================================== */}
        {data && (
          <section className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              <strong className="text-slate-600">This score is for {activeWindow}</strong>
              {data.gwl ? <> at a warming level of <strong className="text-slate-600">+{data.gwl.expected_warming_c.toFixed(1)} °C</strong> ({data.gwl.label})</> : null}
              {" "}under {SCENARIO_LABELS[scenario]?.long}.{" "}
              {flood?.cap_applied
                ? <>Flood sits in an official HORA zone and <strong className="text-slate-600">caps</strong> the score at {flood.cap}/100 — a zone fact, not a percentage.{" "}</>
                : <>Flood is shown as a zone-based cap, not a percentage.{" "}</>}
              Drought reflects <strong className="text-slate-600">intensity</strong> of dry spells, not how often they occur. Wind is not included.{" "}
              Data: {data.data_source?.label ?? "ÖKS15 / AAR2-CCIP"} ({data.data_source?.resolution_km ?? 1} km) + HORA flood zones, licensed CC BY-SA 4.0.{" "}
              <strong className="text-slate-600">This is not an official assessment (Gutachten)</strong> of your specific building.
            </p>
          </section>
        )}

        {/* ================================================================== */}
        {/* ROW 5 — Measures + Marketplace (replaces old Technical Metrics box) */}
        {/* ================================================================== */}
        {data && (
          <section className="card space-y-8">
            {/* Measures */}
            <div className="space-y-4">
              <div>
                <h2 className="font-semibold text-sm text-slate-700 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[var(--brand-emerald)]" />
                  Measures worth considering
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Common, sensible measures for homes where these hazards are the main pressure.
                  General suggestions, not a personalised engineering plan — we don&apos;t claim a
                  specific point or euro effect on your score.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {topDrivers
                  .filter(([key]) => key in MEASURES_BY_DRIVER)
                  .map(([key]) => {
                    const m = MEASURES_BY_DRIVER[key];
                    const Icon = m.icon;
                    return (
                      <div key={key} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-8 h-8 rounded-full bg-[var(--brand-emerald)]/10 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 text-[var(--brand-emerald)]" />
                          </div>
                          <span className="font-semibold text-sm text-slate-800">{m.driverLabel}-driven</span>
                        </div>
                        <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside leading-relaxed">
                          {m.items.map((it) => (
                            <li key={it}>{it}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Marketplace / Vermittlung */}
            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="font-semibold text-sm text-slate-700 flex items-center gap-2">
                    <Handshake className="w-4 h-4 text-[var(--brand-emerald)]" />
                    Connect with local providers & funding — coming soon
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
                    We&apos;re building a network of local providers and a funding navigator that
                    points you to official programmes — KPC and your state&apos;s{" "}
                    <i>Wohnbauförderung</i> — rather than promising specific amounts.
                  </p>
                </div>
                <PreviewBadge />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                {PREVIEW_PROVIDERS.map((p) => (
                  <div key={p.name} className="relative rounded-xl border border-slate-100 bg-white p-4">
                    <div className="absolute top-3 right-3">
                      <PreviewBadge />
                    </div>
                    <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                      <Handshake className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="font-semibold text-sm text-slate-800 mb-0.5">{p.name}</div>
                    <p className="text-slate-500 text-xs">{p.trade}</p>
                    <p className="text-slate-400 text-[11px] mt-2">Not real providers or amounts yet.</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-[var(--brand-cloud)] px-4 py-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Business model: </span>
                if you hire a provider through us, we may earn a commission. This never changes
                your climate score or which measures we show you.
              </div>
            </div>
          </section>
        )}

        {/* ================================================================== */}
        {/* ROW 6 — Technical details (for the curious) — collapsed by default */}
        {/* ================================================================== */}
        <section className="card">
          <button
            type="button"
            onClick={() => setDetailsOpen(!detailsOpen)}
            className="w-full flex items-center justify-between text-sm font-semibold text-slate-600 hover:text-slate-800 transition-colors"
          >
            <div className="text-left">
              <div>Technical details (for the curious)</div>
              <div className="text-xs font-normal text-slate-400 mt-0.5">Raw climate indicators behind the score — not needed to understand your result.</div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 ml-3 transition-transform ${detailsOpen ? "rotate-180" : ""}`}
            />
          </button>

          {detailsOpen && data && (
            <div className="space-y-8 pt-6 mt-4 border-t border-slate-100">

              {/* Score components table */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Score breakdown</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b text-left text-slate-500">
                        <th className="py-2 font-medium">Component</th>
                        <th className="py-2 font-medium">Hazard score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {componentRows.map(([key, comp]) => {
                        const isHeatRow = key.toLowerCase() === "heat";
                        const heatTierLocal = isHeatRow ? getHeatSeverityTier(comp.penalty) : null;
                        const heatTopPctLocal = isHeatRow
                          ? getHeatTopPercentInAustria(comp.penalty, heatBaseline.samples_sorted as number[])
                          : null;
                        return (
                          <tr key={key} className="border-b last:border-b-0">
                            <td className="py-2 font-medium">{componentNames[key] ?? key}</td>
                            <td className="py-2">
                              <div>{comp.penalty.toFixed(1)}</div>
                              {isHeatRow && heatTierLocal && (
                                <div className="text-xs text-slate-400">
                                  {heatTierLocal}
                                  {Number.isFinite(heatTopPctLocal ?? NaN) ? ` — top ${heatTopPctLocal}% in AT` : ""}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      <tr>
                        <td className="py-2 font-medium">Flood (cap)</td>
                        <td className="py-2">{flood?.cap_applied ? `Capped at ${flood.cap}/100` : "Not applied"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {heatTierInfo && (
                  <p className="text-xs text-slate-400">
                    Heat level compared to typical conditions in Austria.
                  </p>
                )}
              </div>

              {/* Flood hazard */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Flood risk (HORA data)</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${floodBadge.bg} ${floodBadge.text}`}>
                    {floodBadge.label}
                  </span>
                </div>
                {flood ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex gap-2">
                      {(["hq30", "hq100", "hq300"] as const).map((k) => (
                        <span
                          key={k}
                          className={`px-2 py-0.5 rounded text-xs font-mono font-semibold border ${
                            flood[k]
                              ? "bg-red-50 border-red-300 text-red-700"
                              : "bg-slate-50 border-slate-200 text-slate-400"
                          }`}
                        >
                          {k.toUpperCase()} {flood[k] ? "yes" : "—"}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">{flood.explain_short ?? flood.explain}</p>
                    {flood.cap_applied && flood.cap_reason && (
                      <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        {flood.cap_reason}
                      </div>
                    )}
                    <div className="flex gap-4 text-xs text-slate-600 pt-1">
                      <span>Score cap: <strong>{flood.cap}/100</strong></span>
                      <span>Applied: <strong className={flood.cap_applied ? "text-red-700" : "text-emerald-700"}>{flood.cap_applied ? "Yes" : "No"}</strong></span>
                    </div>
                  </div>
                ) : (
                  <div className="h-10 rounded bg-slate-50 animate-pulse" />
                )}
              </div>

              {/* Component metrics — 2-column grid to use wider space */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  Detailed metrics — {activeWindow}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  {componentRows.map(([key, comp]) => {
                    const UNCERTAINTY_KEYS: Record<string, { mKey: string; label: string; unit: string }> = {
                      heat:         { mKey: "hw_days",   label: "Heatwave days",  unit: "days" },
                      extreme_rain: { mKey: "rx1day",    label: "Max 1-day rain", unit: "mm"   },
                      drought:      { mKey: "max_cdd",   label: "Max dry streak", unit: "days" },
                    };
                    const um = UNCERTAINTY_KEYS[key];
                    const u = um ? uncertainty?.metrics?.[um.mKey] : null;
                    return (
                      <div key={key} className="p-3 border rounded-xl bg-white space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{componentNames[key] ?? key}</span>
                          <span className="text-xs text-slate-400">{comp.penalty.toFixed(1)} penalty</span>
                        </div>
                        {(METRIC_GROUPS[key] ?? []).map(group => {
                          const present = group.keys.filter(k => k in comp.metrics);
                          if (present.length === 0) return null;
                          return (
                            <div key={group.label}>
                              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1 flex items-center gap-1">
                                {group.label}
                                {group.proxy && (
                                  <span
                                    className="normal-case font-normal text-slate-300 cursor-help"
                                    title="Derived from monthly precipitation proxy metrics in the Austria MVP."
                                  >
                                    (proxy)
                                  </span>
                                )}
                              </div>
                              <div className="space-y-0.5">
                                {present.map(k => (
                                  <div key={k} className="flex items-center justify-between py-0.5">
                                    <span className="text-slate-600">{simpleMetricLabels[k] ?? metricLabels[k] ?? k}</span>
                                    <span className="font-semibold">{fmtMetric(comp.metrics[k] as number)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                        {u && (
                          <div className="pt-2 border-t border-slate-100">
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                              Uncertainty range
                            </div>
                            <UncertaintyBar
                              p10={u.p10} p25={u.p25} median={u.median} p75={u.p75} p90={u.p90}
                              label={um!.label}
                              unit={um!.unit}
                              min={Math.max(0, u.p10 - (u.p90 - u.p10) * 0.2)}
                              max={u.p90 + (u.p90 - u.p10) * 0.2}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Compound events */}
              {(compoundEvents || analyticsLoading) && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    Combined climate events
                  </h3>
                  <p className="text-xs text-slate-500">
                    Periods when multiple climate risks occur at the same time.
                  </p>
                  {analyticsLoading && !compoundEvents && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[0, 1].map(i => <div key={i} className="h-24 rounded-xl bg-slate-50 animate-pulse" />)}
                    </div>
                  )}
                  {compoundEvents && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {compoundEvents.compound_events.hot_dry && (
                        <CompoundRiskCard compound={{
                          type: "hot_dry",
                          daysPerYear: compoundEvents.compound_events.hot_dry.days_per_year,
                          trendPerDecade: compoundEvents.compound_events.hot_dry.trend_per_decade,
                          riskLevel: compoundEvents.compound_events.hot_dry.risk_level,
                          description: compoundEvents.compound_events.hot_dry.description,
                        }} />
                      )}
                      {compoundEvents.compound_events.hot_humid?.available && (
                        <CompoundRiskCard compound={{
                          type: "hot_humid",
                          daysPerYear: compoundEvents.compound_events.hot_humid!.days_per_year,
                          trendPerDecade: compoundEvents.compound_events.hot_humid!.trend_per_decade,
                          riskLevel: compoundEvents.compound_events.hot_humid!.risk_level,
                          description: compoundEvents.compound_events.hot_humid!.description,
                        }} />
                      )}
                    </div>
                  )}
                </div>
              )}

            </div>
          )}
        </section>

        {/* ================================================================== */}
        {/* ROW 7 — Trust & sources footer                                     */}
        {/* ================================================================== */}
        {data && (
          <section className="text-center px-4">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Climate data: <strong className="text-slate-500">{data.data_source?.label ?? "ÖKS15 / AAR2-CCIP"}</strong>
              {" "}({data.data_source?.resolution_km ?? 1} km resolution) · Flood zones: HORA.{" "}
              ÖKS15/AAR2 data is published under CC BY-SA 4.0.{" "}
              This score estimates relative climate risk and is not a guarantee of future conditions.
            </p>
          </section>
        )}

      </main>
    </div>
  );
}
