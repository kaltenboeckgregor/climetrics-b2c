"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import ScoreRing from "@/components/ScoreRing";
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

type EncodedState = {
  lat?: number;
  lon?: number;
  scenario?: Scenario;
  mode?: Mode;
  year?: number;
  label?: string;
};

const DEFAULT_STATE: Required<EncodedState> = {
  lat: 48.208,
  lon: 16.374,
  scenario: "ssp245",
  mode: "today",
  year: 2050,
  label: "Vienna",
};

function decodeState(id: string): EncodedState {
  try {
    const padded =
      id.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (id.length % 4)) % 4);
    const raw = atob(padded);
    return JSON.parse(raw) as EncodedState;
  } catch {
    return {};
  }
}

export default function ReportClient({ id }: { id: string }) {
  const decoded = decodeState(id);
  const [data, setData] = useState<ResilienceResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lat = decoded.lat ?? DEFAULT_STATE.lat;
  const lon = decoded.lon ?? DEFAULT_STATE.lon;
  const scenario = decoded.scenario ?? DEFAULT_STATE.scenario;
  const mode = decoded.mode ?? DEFAULT_STATE.mode;
  const year = decoded.year ?? DEFAULT_STATE.year;
  const label = decoded.label ?? "Report";

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          lat: String(lat),
          lon: String(lon),
          scenario,
          mode,
        });
        if (mode === "year") params.set("year", String(year));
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
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [lat, lon, scenario, mode, year]);

  // The backend translates year + scenario into a Global Warming Level (GWL) and
  // interpolates between official AAR2 climate states — it is not a fixed calendar window.
  const windowLabel = data?.window ?? (data?.gwl?.label ?? "calculating warming level…");

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm uppercase tracking-wide text-slate-500">Report</div>
            <h1 className="text-2xl font-bold">{label}</h1>
            <div className="text-sm text-slate-600">
              Scenario {scenario.toUpperCase()} · {windowLabel}
            </div>
            <div className="text-xs text-slate-500">
              Location: {lat.toFixed(3)}, {lon.toFixed(3)}
            </div>
          </div>
          <div className="flex gap-2">
            <Link className="btn btn-quiet" href="/dashboard">
              ← Back to dashboard
            </Link>
          </div>
        </div>

        {loading && (
          <div className="card text-sm text-slate-600">Loading climate data…</div>
        )}
        {error && (
          <div className="card text-sm text-red-700 border-red-200 bg-red-50">{error}</div>
        )}

        {data && (
          <>
            <div className="grid md:grid-cols-[1.2fr_1fr] gap-6">
              <div className="card grid sm:grid-cols-2 gap-4 items-center">
                <ScoreRing score={data.resilienceScore} />
                <div className="space-y-2">
                  <div className="text-sm text-slate-600">{data.explanations.scoreMeaning}</div>
                  <div className="text-lg font-semibold">
                    Resilience Score: {Math.round(data.resilienceScore)}/100
                  </div>
                  <div className="text-sm text-slate-600">
                    Risk index: {data.riskIndex.toFixed(1)}
                  </div>
                  <div className="text-sm text-slate-600">Top risk drivers:</div>
                  <ul className="list-disc pl-4 text-sm text-slate-700 space-y-1">
                    {data.topDrivers.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="card space-y-2 text-sm text-slate-700">
                <div className="font-semibold">Explanation</div>
                <p>{data.explanations.austriaContext}</p>
                <p>
                  Heat is Austria&apos;s most significant climate risk, alongside extreme rain
                  and drought. Wind is not currently included.
                </p>
              </div>
            </div>

            <div className="card space-y-3">
              <h3 className="font-semibold text-lg">Component breakdown</h3>
              <div className="grid md:grid-cols-4 gap-3 text-sm">
                {Object.entries(data.components)
                  .filter(([key]) => key !== "flood")
                  .map(([key, comp]) => (
                    <div key={key} className="border rounded-xl p-3 bg-white">
                      <div className="font-semibold capitalize">{key}</div>
                      <div className="text-xs text-slate-500 mb-1">
                        Hazard score {comp.penalty.toFixed(1)}/100
                      </div>
                      <div className="space-y-1">
                        {Object.entries(comp.metrics).map(([mKey, val]) => (
                          <div
                            key={mKey}
                            className="flex items-center justify-between"
                          >
                            <span className="text-slate-600">{mKey}</span>
                            <span className="font-semibold">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
