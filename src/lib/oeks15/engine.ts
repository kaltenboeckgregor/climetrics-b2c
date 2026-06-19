/**
 * ÖKS15 / AAR2-CCIP Scoring-Engine  (TypeScript-Port der Python-Engine)
 * =====================================================================
 *
 * Läuft Vercel-nativ in der Next.js-API-Route — kein Python im Live-Pfad.
 * Liest den vorberechneten 1-km-Lookup (src/data/oeks15_grid.bin) und rechnet
 * die identische Scoring-Mathematik wie austria/score/*.py.
 *
 * Quelle der Zahlenkurven (1:1 portiert, climate-data-analyst-freigegeben):
 *   - austria/score/oeks15_penalties.py   (Heat + Extreme-Rain)
 *   - austria/score/drought_spei.py       (SPEI-Dürre-Kern)
 *   - austria/score/scoring_oeks15.py     (Gewichte, Wind raus)
 *   - austria/score/gwl_mapping.py        (Jahr+Szenario -> Warming-Level)
 *
 * WICHTIG: Wind ist NICHT enthalten (ÖKS15 liefert keinen belastbaren
 * Windindikator). Flood-Cap ist ein separater Folgeschritt (A5).
 */
import fs from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------------------
// Grid-Lookup laden (einmal pro Funktions-Instanz, im Modul-Scope gecacht)
// ---------------------------------------------------------------------------
type Meta = {
  n: number;
  gwls: number[];
  indicators: string[];
  layout: string;
  source: string;
};

type Grid = {
  meta: Meta;
  lat: Float32Array;
  lon: Float32Array;
  // indikator -> Float32Array(N*G), index = cell*G + gwlIndex
  blocks: Record<string, Float32Array>;
  G: number;
  N: number;
};

let _grid: Grid | null = null;

function dataDir(): string {
  // src/data liegt relativ zum Projekt-Root; per outputFileTracingIncludes
  // in next.config in das Vercel-Bundle aufgenommen.
  return path.join(process.cwd(), "src", "data");
}

export function loadGrid(): Grid {
  if (_grid) return _grid;
  const dir = dataDir();
  const meta = JSON.parse(
    fs.readFileSync(path.join(dir, "oeks15_grid.meta.json"), "utf-8"),
  ) as Meta;
  const buf = fs.readFileSync(path.join(dir, "oeks15_grid.bin"));
  // 4-Byte-Alignment sicherstellen
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const f32 = new Float32Array(ab);

  const N = meta.n;
  const G = meta.gwls.length;
  const lat = f32.subarray(0, N);
  const lon = f32.subarray(N, 2 * N);
  const blocks: Record<string, Float32Array> = {};
  let off = 2 * N;
  for (const ind of meta.indicators) {
    blocks[ind] = f32.subarray(off, off + N * G);
    off += N * G;
  }
  _grid = { meta, lat, lon, blocks, G, N };
  return _grid;
}

// ---------------------------------------------------------------------------
// Nearest-Cell + Cell-Read  (entspricht pipeline/oeks15_grid.py)
// ---------------------------------------------------------------------------
export function nearestCell(grid: Grid, lat: number, lon: number): { cell: number; dist2: number } {
  let best = 0;
  let bestD = Infinity;
  const la = grid.lat;
  const lo = grid.lon;
  for (let i = 0; i < grid.N; i++) {
    const dy = la[i] - lat;
    const dx = lo[i] - lon;
    const d = dy * dy + dx * dx;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { cell: best, dist2: bestD };
}

export function readCell(grid: Grid, cell: number, gwl: number): Record<string, number> {
  const gi = grid.meta.gwls.indexOf(gwl);
  if (gi < 0) throw new Error(`GWL ${gwl} nicht im Lookup (verfügbar: ${grid.meta.gwls.join(",")})`);
  const out: Record<string, number> = {};
  for (const ind of grid.meta.indicators) {
    out[ind] = grid.blocks[ind][cell * grid.G + gi];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Mathe-Helfer  (score/math_utils.py)
// ---------------------------------------------------------------------------
export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

type Pt = [number, number];
export function scalePiecewise(value: number, pts: Pt[]): number {
  if (pts.length === 0) return 0;
  const x = value;
  if (x <= pts[0][0]) return pts[0][1];
  if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x0 <= x && x <= x1) {
      if (x1 === x0) return y0;
      const t = (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return pts[pts.length - 1][1];
}

const round2 = (v: number) => Math.round(v * 100) / 100;

// ---------------------------------------------------------------------------
// HEAT  (oeks15_penalties.py)
// ---------------------------------------------------------------------------
const HEAT_W = { hw_days: 0.4, vh35: 0.25, tn: 0.2, d5: 0.15 };
const _HW_DAYS: Pt[] = [[0, 0], [5, 20], [15, 50], [30, 80], [50, 100]];
const _VH35: Pt[] = [[0, 0], [1, 20], [4, 50], [8, 80], [12, 100]];
const _TN: Pt[] = [[0, 0], [5, 20], [15, 50], [30, 80], [50, 100]];
const _D5: Pt[] = [[28, 0], [32, 25], [35, 55], [38, 85], [41, 100]];

export function heatPenalty(hw_days: number, vh35: number, tn: number, d5: number): number {
  const parts = {
    hw_days: scalePiecewise(hw_days, _HW_DAYS),
    vh35: scalePiecewise(vh35, _VH35),
    tn: scalePiecewise(tn, _TN),
    d5: scalePiecewise(d5, _D5),
  };
  const s = HEAT_W.hw_days * parts.hw_days + HEAT_W.vh35 * parts.vh35 + HEAT_W.tn * parts.tn + HEAT_W.d5 * parts.d5;
  return round2(clamp(s, 0, 100));
}

// ---------------------------------------------------------------------------
// EXTREME RAIN  (oeks15_penalties.py)
// ---------------------------------------------------------------------------
const RAIN_W = { rx1day: 0.45, r20mm: 0.25, extreme_p: 0.3 };
const _RX1: Pt[] = [[10, 0], [30, 15], [50, 45], [90, 80], [150, 100]];
const _R20: Pt[] = [[0, 0], [3, 20], [8, 50], [15, 85], [25, 100]];
const _EXTP: Pt[] = [[30, 0], [60, 30], [90, 60], [130, 85], [180, 100]];

export function rainPenalty(rx1day: number, r20mm: number, extreme_p: number): number {
  const parts = {
    rx1day: scalePiecewise(rx1day, _RX1),
    r20mm: scalePiecewise(r20mm, _R20),
    extreme_p: scalePiecewise(extreme_p, _EXTP),
  };
  const s = RAIN_W.rx1day * parts.rx1day + RAIN_W.r20mm * parts.r20mm + RAIN_W.extreme_p * parts.extreme_p;
  return round2(clamp(s, 0, 100));
}

// ---------------------------------------------------------------------------
// DROUGHT (SPEI-Kern)  (drought_spei.py)
// ---------------------------------------------------------------------------
const _SPEI_SCALE: Pt[] = [[0.8, 0], [1.0, 20], [1.3, 50], [1.7, 80], [2.2, 100]];
const _CDD_SCALE: Pt[] = [[20, 0], [40, 20], [65, 50], [95, 80], [120, 100]];
const W_SPEI = 0.7;
const W_CDD = 0.3;

export function droughtPenalty(spei: number, consecutive_dry_days: number): number {
  const speiPart = scalePiecewise(-spei, _SPEI_SCALE);
  const cddPart = scalePiecewise(consecutive_dry_days, _CDD_SCALE);
  return round2(clamp(W_SPEI * speiPart + W_CDD * cddPart, 0, 100));
}

// ---------------------------------------------------------------------------
// RESILIENZ-Aggregation  (scoring_oeks15.py) — Wind raus
// ---------------------------------------------------------------------------
export const WEIGHTS = { heat: 0.47, extreme_rain: 0.265, drought: 0.265 };
const DISPLAY: Record<string, string> = {
  heat: "Heatwaves",
  extreme_rain: "Extreme Rain",
  drought: "Drought",
};
export const WIND_NOTICE =
  "Wind is not included in this score (ÖKS15 has no reliable Austria-wide wind indicator; see methodology).";

export type Component = { penalty: number; weight: number; contribution: number };

export type ResilienceCore = {
  resilienceScore: number;
  riskIndex: number;
  components: Record<string, Component>;
  topDrivers: string[];
  mainRiskDrivers: string;
};

export function aggregateResilience(
  heat: number,
  extreme_rain: number,
  drought: number,
): ResilienceCore {
  const pens: Record<string, number> = {
    heat: clamp(heat, 0, 100),
    extreme_rain: clamp(extreme_rain, 0, 100),
    drought: clamp(drought, 0, 100),
  };
  const contrib: Record<string, number> = {};
  for (const k of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) {
    contrib[k] = WEIGHTS[k] * pens[k];
  }
  const riskIndex = contrib.heat + contrib.extreme_rain + contrib.drought;
  const resilience = clamp(100 - riskIndex, 0, 100);

  const components: Record<string, Component> = {};
  for (const k of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) {
    components[k] = {
      penalty: round2(pens[k]),
      weight: WEIGHTS[k],
      contribution: round2(contrib[k]),
    };
  }
  const ordered = Object.entries(contrib).sort((a, b) => b[1] - a[1]);
  const topDrivers = ordered.filter(([, v]) => v > 0).slice(0, 2).map(([k]) => DISPLAY[k]);

  return {
    resilienceScore: round2(resilience),
    riskIndex: round2(riskIndex),
    components,
    topDrivers,
    mainRiskDrivers: topDrivers.length
      ? "Main Risk Drivers: " + topDrivers.join(" and ") + "."
      : "Main Risk Drivers: none.",
  };
}

// ---------------------------------------------------------------------------
// GWL-Mapping + Interpolation  (climate-data-analyst: Conditional GO)
//
// Statt "nächster Level" interpolieren wir zwischen den 5 AAR2-Stützstellen,
// damit Szenarien/Jahre fein & stetig werden. Auflagen des Analysten:
//   * nur zwischen benachbarten Leveln, nie über +4.0 extrapolieren (clamp);
//   * INDIKATOREN mischen, dann scoren (nicht den fertigen Score);
//   * lineare Interpolation; ssp126 als Peak-and-Decline korrigiert (~1.6);
//   * "today" szenario-unabhängig, bei ~1.3 °C verankert;
//   * Scheingenauigkeit vermeiden -> Label nennt Jahr + Grad + Mischung.
// ---------------------------------------------------------------------------
export const AVAILABLE_GWLS = [1.0, 1.5, 2.0, 3.0, 4.0];
const GWL_MIN = AVAILABLE_GWLS[0];
const GWL_MAX = AVAILABLE_GWLS[AVAILABLE_GWLS.length - 1];
const TODAY_WARMING = 1.3; // ~Gegenwart 2025 (AR6-nah), szenario-unabhängig

// Jahr -> erwartetes globales Warming (°C) je Szenario. ssp126 mit Peak-Decline.
const WARMING_ANCHORS: Record<string, Pt[]> = {
  ssp126: [[2020, 1.2], [2030, 1.5], [2040, 1.6], [2050, 1.7], [2060, 1.8], [2070, 1.7], [2100, 1.6]],
  ssp245: [[2020, 1.2], [2030, 1.5], [2040, 1.7], [2050, 2.0], [2070, 2.4], [2080, 2.7], [2100, 2.8]],
  ssp585: [[2020, 1.2], [2030, 1.6], [2040, 1.9], [2050, 2.4], [2070, 3.2], [2080, 3.6], [2100, 4.4]],
};

function interpWarming(year: number, scenario: string): number {
  const a = WARMING_ANCHORS[scenario];
  if (!a) throw new Error(`Unbekanntes Szenario ${scenario}`);
  if (year <= a[0][0]) return a[0][1];
  if (year >= a[a.length - 1][0]) return a[a.length - 1][1];
  for (let i = 0; i < a.length - 1; i++) {
    const [y0, w0] = a[i];
    const [y1, w1] = a[i + 1];
    if (y0 <= year && year <= y1) {
      const frac = (year - y0) / (y1 - y0);
      return w0 + frac * (w1 - w0);
    }
  }
  return a[a.length - 1][1];
}

// Bracketing: zwei benachbarte Stützstellen um ein (geclamptes) Warming + Gewicht t.
function bracketGwl(warming: number): { lo: number; hi: number; t: number } {
  const w = clamp(warming, GWL_MIN, GWL_MAX);
  for (let i = 0; i < AVAILABLE_GWLS.length - 1; i++) {
    const lo = AVAILABLE_GWLS[i];
    const hi = AVAILABLE_GWLS[i + 1];
    if (w >= lo && w <= hi) {
      const t = hi === lo ? 0 : (w - lo) / (hi - lo);
      return { lo, hi, t };
    }
  }
  return { lo: GWL_MAX, hi: GWL_MAX, t: 0 };
}

// Liest die Indikatoren an der Zelle und MISCHT zwei Nachbar-Klimazustände linear.
export function readCellInterp(grid: Grid, cell: number, warming: number) {
  const { lo, hi, t } = bracketGwl(warming);
  const a = readCell(grid, cell, lo);
  const b = readCell(grid, cell, hi);
  const out: Record<string, number> = {};
  for (const k of grid.meta.indicators) out[k] = a[k] * (1 - t) + b[k] * t;
  return { indicators: out, lo, hi, t };
}

export type GwlResult = {
  year: number;
  scenario: string;
  expectedWarming: number; // ungeclamptes erwartetes Warming (Transparenz)
  gwl: number;             // verwendeter (geclampter) Warming-Wert
  gwlLabel: string;        // z. B. "+1.8 °C"
  lo: number;
  hi: number;
  weight: number;          // Mischgewicht t (Anteil hi)
  capped: boolean;
  note: string;
};

function mixNote(lo: number, hi: number, t: number): string {
  if (t <= 0.001) return `matches the +${lo.toFixed(1)} °C climate state`;
  if (t >= 0.999) return `matches the +${hi.toFixed(1)} °C climate state`;
  const pHi = Math.round(t * 100);
  return `blended from the +${lo.toFixed(1)} / +${hi.toFixed(1)} °C climate states (${100 - pHi}/${pHi})`;
}

export function yearScenarioToGwl(year: number, scenario: string): GwlResult {
  const raw = interpWarming(year, scenario);
  const capped = raw < GWL_MIN || raw > GWL_MAX;
  const warming = clamp(raw, GWL_MIN, GWL_MAX);
  const { lo, hi, t } = bracketGwl(warming);
  const label = `+${warming.toFixed(1)} °C`;
  let note: string;
  if (capped && raw > GWL_MAX) {
    note = `~${year}: expected warming ~+${raw.toFixed(1)} °C is above the highest AAR2 level — capped at ${label}.`;
  } else {
    note = `~${year}, ${scenario} (≈ ${label} global warming; ${mixNote(lo, hi, t)}).`;
  }
  return { year, scenario, expectedWarming: raw, gwl: warming, gwlLabel: label, lo, hi, weight: t, capped, note };
}

export function mapModeToGwl(mode: string, scenario: string, year?: number): GwlResult {
  if (mode === "today") {
    const { lo, hi, t } = bracketGwl(TODAY_WARMING);
    return {
      year: 2025,
      scenario,
      expectedWarming: TODAY_WARMING,
      gwl: TODAY_WARMING,
      gwlLabel: `+${TODAY_WARMING.toFixed(1)} °C`,
      lo, hi, weight: t, capped: false,
      note: `Present / recent past (≈ +${TODAY_WARMING.toFixed(1)} °C, scenario-independent; ${mixNote(lo, hi, t)}).`,
    };
  }
  if (mode === "end_century") return yearScenarioToGwl(2090, scenario);
  if (mode === "year") {
    if (year == null) throw new Error("mode='year' benötigt ein Jahr.");
    return yearScenarioToGwl(year, scenario);
  }
  throw new Error(`Unbekannter mode ${mode}`);
}

// ---------------------------------------------------------------------------
// Öffentliche Haupt-API: Standort -> voller Score
// ---------------------------------------------------------------------------
export type ScoreInput = { lat: number; lon: number; mode: string; scenario: string; year?: number };

export type ScoreResult = ResilienceCore & {
  gwl: GwlResult;
  indicators: Record<string, number>;
  cell: { lat: number; lon: number; distKm: number };
};

export function computeScore(input: ScoreInput): ScoreResult {
  const grid = loadGrid();
  const g = mapModeToGwl(input.mode, input.scenario, input.year);
  const { cell } = nearestCell(grid, input.lat, input.lon);
  const v = readCellInterp(grid, cell, g.gwl).indicators;

  const heat = heatPenalty(v["kysely_periods"] ?? 0, v["heatdays_35"] ?? 0, v["tropical_nights_20"] ?? 0, v["d5_mean_tmax"] || 28);
  const rain = rainPenalty(v["prmax"] ?? 0, v["very_heavy_precipitation_days"] ?? 0, v["extreme_precipitation"] ?? 0);
  const drought = droughtPenalty(v["spei"] ?? 0, v["consecutive_dry_days"] ?? 0);

  const core = aggregateResilience(heat, rain, drought);

  const clat = grid.lat[cell];
  const clon = grid.lon[cell];
  const dLatKm = (clat - input.lat) * 111.32;
  const dLonKm = (clon - input.lon) * 111.32 * Math.cos((input.lat * Math.PI) / 180);
  const distKm = Math.sqrt(dLatKm * dLatKm + dLonKm * dLonKm);

  return { ...core, gwl: g, indicators: v, cell: { lat: clat, lon: clon, distKm } };
}
