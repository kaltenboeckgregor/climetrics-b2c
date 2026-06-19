"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

type Mode = "today" | "end_century" | "year";
type Scenario = "ssp126" | "ssp245" | "ssp585";
type ComponentKey = "heat" | "extreme_rain" | "drought";

type ResilienceComponent = {
  penalty: number;
  weight: number;
  metrics: Record<string, number>;
};

type ResilienceResponse = {
  mode: Mode;
  year?: number;
  window: string;
  scenario: Scenario;
  location: { lat: number; lon: number; name?: string };
  resilienceScore: number;
  riskIndex: number;
  components: Record<ComponentKey, ResilienceComponent>;
  topDrivers: string[];
  explanations: { scoreMeaning: string; austriaContext: string };
  data_source?: { name: string; label: string; resolution_km: number };
  gwl?: { level: number; label: string; expected_warming_c: number; capped: boolean };
};

export default function DetailReportPage() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<ResilienceResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lat = parseFloat(searchParams.get("lat") ?? "48.208");
  const lon = parseFloat(searchParams.get("lon") ?? "16.374");
  const scenario = (searchParams.get("scenario") ?? "ssp245") as Scenario;
  const mode = (searchParams.get("mode") ?? "today") as Mode;
  const year = searchParams.get("year") ? Number(searchParams.get("year")) : undefined;

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      try {
        const params = new URLSearchParams({
          lat: String(lat),
          lon: String(lon),
          scenario,
          mode,
        });
        if (mode === "year" && year) params.set("year", String(year));
        const res = await fetch(`/api/resilience?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(txt || "Request failed");
        }
        const json = (await res.json()) as ResilienceResponse;
        setData(json);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message);
        setData(null);
      }
    };
    run();
    return () => controller.abort();
  }, [lat, lon, scenario, mode, year]);

  const onPrint = () => {
    window.print();
  };

  const dashboardHref = `/dashboard?lat=${lat}&lon=${lon}&scenario=${scenario}&mode=${mode}${
    mode === "year" && year ? `&year=${year}` : ""
  }`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm uppercase tracking-wide text-slate-500">Report</div>
            <h1 className="text-2xl font-bold">Detailed Resilience Report</h1>
            <div className="text-sm text-slate-600">
              {mode} · {data?.window ?? "…"} · Scenario {scenario.toUpperCase()} ·
              Location {lat.toFixed(3)}, {lon.toFixed(3)}
            </div>
          </div>
          <div className="flex gap-2">
            <Link className="btn btn-quiet" href={dashboardHref}>
              ← Back to dashboard
            </Link>
            <button className="btn btn-quiet" onClick={onPrint}>
              Print / PDF
            </button>
          </div>
        </div>

        {error && (
          <div className="card text-sm text-red-700 bg-red-50 border-red-200">{error}</div>
        )}

        {data ? (
          <div className="space-y-4">
            {/* Score summary */}
            <div className="card grid md:grid-cols-3 gap-3">
              <div>
                <div className="text-sm text-slate-500">Resilience Score</div>
                <div className="text-3xl font-bold">
                  {Math.round(data.resilienceScore)}/100
                </div>
                <div className="text-xs text-slate-500">
                  Risk index: {data.riskIndex.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-sm text-slate-500">Top risk drivers</div>
                <ul className="list-disc pl-4 text-sm space-y-1">
                  {data.topDrivers.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-sm text-slate-500">Warming level / window</div>
                <div className="text-lg font-semibold">{data.window}</div>
                {data.gwl && (
                  <div className="text-xs text-slate-500">
                    ≈ +{data.gwl.expected_warming_c.toFixed(1)} °C global warming
                  </div>
                )}
              </div>
            </div>

            {/* Component breakdown */}
            <div className="card space-y-3">
              <div className="font-semibold">Component breakdown</div>
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                {Object.entries(data.components)
                  .filter(([key]) => key !== "flood")
                  .map(([key, comp]) => (
                    <div
                      key={key}
                      className="p-3 border rounded-xl bg-white space-y-1"
                    >
                      <div className="font-semibold capitalize">{key}</div>
                      <div className="text-xs text-slate-500">
                        Hazard score {comp.penalty.toFixed(1)}/100
                      </div>
                      {Object.entries(comp.metrics).map(([mKey, val]) => (
                        <div key={mKey} className="flex justify-between">
                          <span>{mKey}</span>
                          <span className="font-semibold">{val}</span>
                        </div>
                      ))}
                    </div>
                  ))}
              </div>
            </div>

            {/* Methodology */}
            <div className="card space-y-2 text-sm text-slate-700 leading-relaxed">
              <div className="font-semibold">Methodology</div>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Data source: ÖKS15 / AAR2-CCIP (1 km resolution), the official Austrian
                  climate-change projections prepared by GeoSphere Austria for the Austrian
                  Assessment Report (AAR2). Flood zones: HORA.
                </li>
                <li>
                  Time/scenario: we use Global Warming Levels (GWL), not fixed calendar years.
                  Your chosen year and emissions scenario are translated into an expected
                  warming level (e.g. ≈ +2 °C), and the score is interpolated between the
                  official AAR2 climate states for that level. &quot;Today&quot; ≈ +1.3 °C and
                  does not depend on scenario.
                </li>
                <li>
                  Metrics: heatwave days, very hot days (≥35 °C), tropical nights, peak
                  temperature (P99) for heat; max 1-day rainfall and heavy-rain-day counts for
                  extreme rain; max dry-spell length (CDD) and SPEI intensity for drought.
                </li>
                <li>
                  Wind is not included — Austria-wide wind projections are not yet reliable enough.
                </li>
                <li>
                  The hazard sub-scores are combined by our scoring engine into a single
                  Resilience Score (0–100), then capped if the location lies in a HORA flood
                  zone. Top drivers are ranked by their impact.
                </li>
              </ul>
              <div className="text-xs text-slate-500">
                Calibrated for Austria, where heat is the most significant climate risk. Drought reflects intensity only — how
                often droughts occur is not yet part of the score.
              </div>
            </div>
          </div>
        ) : (
          !error && (
            <div className="card text-sm text-slate-500">Loading resilience data…</div>
          )
        )}
      </main>
    </div>
  );
}
