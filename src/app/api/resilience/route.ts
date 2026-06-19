import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { computeScore, WIND_NOTICE } from "@/lib/oeks15/engine";
import { floodHazard, applyFloodCap } from "@/lib/oeks15/flood";

/**
 * Resilience-Score — ÖKS15 / AAR2-CCIP + HORA-Flood-Cap, Vercel-nativ.
 *
 * Rechnet selbst (kein Python im Live-Pfad): liest die vorberechneten Lookups
 * (src/data/oeks15_grid.bin + flood.bin) und führt die identische Mathematik
 * aus wie austria/score/*.py (gegen Python verifiziert).
 *   - Klima-Score: GWL-Interpolation zwischen den 5 AAR2-Leveln.
 *   - Flood: exaktes Punkt-in-Polygon auf HORA-Zonen, wirkt als CAP.
 */
export const runtime = "nodejs";

type Mode = "today" | "end_century" | "year";
type Scenario = "ssp126" | "ssp245" | "ssp585";
const SUPPORTED_SCENARIOS: Scenario[] = ["ssp126", "ssp245", "ssp585"];

const responseCache = new Map<string, unknown>();

function componentMetrics(ind: Record<string, number>) {
  return {
    heat: {
      hw_days: ind["kysely_periods"],
      very_hot35: ind["heatdays_35"],
      tmax_p99: ind["d5_mean_tmax"],
      tropical_nights: ind["tropical_nights_20"],
    },
    extreme_rain: {
      rx1day: ind["prmax"],
      r20mm: ind["very_heavy_precipitation_days"],
    },
    drought: {
      max_cdd: ind["consecutive_dry_days"],
    },
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const lat = parseFloat(searchParams.get("lat") ?? "48.208");
  const lon = parseFloat(searchParams.get("lon") ?? "16.374");
  const scenario = (searchParams.get("scenario") ?? "ssp245").toLowerCase() as Scenario;
  const mode = (searchParams.get("mode") ?? "today").toLowerCase() as Mode;
  const yearParam = searchParams.get("year");
  const year = yearParam ? Number(yearParam) : undefined;
  const plan = (searchParams.get("plan") ?? "pro").toLowerCase();

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return NextResponse.json({ error: "invalid_location", message: "lat/lon müssen Zahlen sein" }, { status: 400 });
  }
  if (!SUPPORTED_SCENARIOS.includes(scenario)) {
    return NextResponse.json({ error: "invalid_scenario", message: "Nur ssp126/ssp245/ssp585 werden unterstützt" }, { status: 400 });
  }
  if (!["today", "end_century", "year"].includes(mode)) {
    return NextResponse.json({ error: "invalid_mode", message: "mode muss today, end_century oder year sein" }, { status: 400 });
  }
  if (mode === "year" && !Number.isFinite(year)) {
    return NextResponse.json({ error: "missing_year", message: "Für mode=year muss ein Jahr übergeben werden" }, { status: 400 });
  }

  const cacheKey = JSON.stringify({ lat, lon, scenario, mode, year: mode === "year" ? year : undefined, plan });
  if (responseCache.has(cacheKey)) {
    return NextResponse.json(responseCache.get(cacheKey) as object, { headers: { "X-Resilience-Cache": "hit" } });
  }

  try {
    const r = computeScore({ lat, lon, mode, scenario, year });
    const metricsByComp = componentMetrics(r.indicators);

    // Klima-Komponenten + Roh-Metriken fürs Detailpanel
    // Only expose the per-hazard penalty + raw indicators. Weights/contributions
    // (our engine's aggregation logic) are intentionally NOT sent to the client.
    const climateComponents: Record<string, unknown> = {};
    for (const [key, comp] of Object.entries(r.components)) {
      climateComponents[key] = { penalty: comp.penalty, metrics: (metricsByComp as Record<string, unknown>)[key] ?? {} };
    }

    // Flood-Cap anwenden
    const flood = floodHazard(lon, lat);
    const capped = applyFloodCap(
      { resilienceScore: r.resilienceScore, riskIndex: r.riskIndex, components: climateComponents, topDrivers: r.topDrivers, mainRiskDrivers: r.mainRiskDrivers },
      flood,
    );

    const austriaContext =
      `${r.gwl.note} ${WIND_NOTICE} ` +
      "The drought score reflects intensity; the rise in drought frequency projected by AAR2 is not yet included. " +
      "Flood is a HORA flood-zone classification (overview model) — not a probability or a water level.";

    const payload = {
      mode,
      year: mode === "year" ? year : undefined,
      window: r.gwl.note,
      scenario,
      location: { lat: Math.round(lat * 1e4) / 1e4, lon: Math.round(lon * 1e4) / 1e4 },
      resilienceScore: capped.resilienceScore,
      baseResilienceScore: capped.baseResilienceScore,
      finalResilienceScore: capped.finalResilienceScore,
      riskIndex: r.riskIndex,
      risk_index: r.riskIndex,
      cap_applied: capped.cap_applied,
      components: capped.components,
      topDrivers: capped.topDrivers,
      mainRiskDrivers: capped.mainRiskDrivers,
      explanations: {
        scoreMeaning: "0 = low resilience, 100 = high resilience.",
        austriaContext,
      },
      data_source: {
        name: "oeks15",
        label: "ÖKS15 / AAR2-CCIP + HORA",
        resolution_km: 1,
        model_type: "Bias-corrected regional climate projections (Global Warming Levels) + HORA flood zones",
        description: "Österreichische Klimaszenarien (ÖKS15), AAR2-CCIP, 1 km; Hochwasser: HORA-Zonen.",
        ensemble_size: "34",
      },
      gwl: {
        level: r.gwl.gwl,
        label: r.gwl.gwlLabel,
        expected_warming_c: Math.round(r.gwl.expectedWarming * 100) / 100,
        capped: r.gwl.capped,
      },
      grid_cell: {
        lat: Math.round(r.cell.lat * 1e4) / 1e4,
        lon: Math.round(r.cell.lon * 1e4) / 1e4,
        dist_km: Math.round(r.cell.distKm * 10) / 10,
      },
      engine_version: "oeks15-ts-1.1-flood",
      wind_removed: true,
      warnings: [],
      source: "oeks15_lookup",
    };

    responseCache.set(cacheKey, payload);
    return NextResponse.json(payload, { headers: { "X-Resilience-Cache": "miss" } });
  } catch (err) {
    return NextResponse.json(
      {
        error: "scoring_failed",
        message: "ÖKS15-Score konnte nicht berechnet werden.",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
