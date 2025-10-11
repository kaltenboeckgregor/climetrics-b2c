// src/lib/compute.ts
export type InputPayload = {
  address: string;
  horizon: number;
  homeType: "apartment" | "house" | "multi";
  // Optional: Klimaszenario (Demo); wenn nicht gesetzt, default "ssp245"
  scenario?: "ssp245" | "ssp585";
};

export type Report = {
  id: string;
  input: InputPayload; // <- wichtig für report-client
  score: number; // 0..100
  metrics: {
    heatDays: number; // >35°C
    rainChangePct: number; // %
    snowChangePct: number; // %
    coolingCostDeltaEur: number;
  };
  trend: { year: number; heatDays: number }[];
  // Einfache Unsicherheits-Spannen (Demo)
  uncertainty?: {
    heatDays: [number, number];
    rainChangePct: [number, number];
    snowChangePct: [number, number];
    coolingCostDeltaEur: [number, number];
  };
};

export function computeReport(input: InputPayload): Report {
  // Defaults & Boundaries
  const scenario = input.scenario ?? "ssp245";
  const horizon = Math.max(2025, Math.min(2100, Math.round(input.horizon)));

  // Stabile Pseudozufallsbasis aus Adresse (Demo-Varianz, keine echte Geodaten)
  const seed = stableHash(input.address || "unknown");
  const rng = mulberry32(seed);

  // Region-/Urbanitätsfaktoren
  const regionFactor = 0.9 + rng() * 0.4; // 0.9..1.3
  const urbanHeatFactor =
    input.homeType === "apartment" ? 1.08 : input.homeType === "multi" ? 1.04 : 1.0;

  // Szenario-Intensität: SSP5-8.5 stärker als SSP2-4.5
  const scenarioIntensity = scenario === "ssp585" ? 1.35 : 1.0;

  // Zeitfaktor relativ zu 2030 (0 bei 2030, ~1 bei 2100)
  const t = Math.max(0, (horizon - 2030) / 70);

  // Baselines aus Seed
  const baseHeat = 4 + Math.floor(rng() * 6); // 4..9 Basis-Hitzetage
  const baseRainPct = 8 + Math.floor(rng() * 6); // 8..13 %
  const baseSnowLoss = 10 + Math.floor(rng() * 8); // 10..17 %

  const heatDays = Math.max(
    0,
    Math.round(baseHeat * regionFactor * urbanHeatFactor * (1 + 2.0 * scenarioIntensity * t))
  );

  const rainChangePct = Math.round(
    baseRainPct * regionFactor * (1 + 0.8 * scenarioIntensity * t)
  );

  const snowChangePct = -Math.round(
    baseSnowLoss * regionFactor * (1 + 1.2 * scenarioIntensity * t)
  );

  const homeCoolingFactor =
    input.homeType === "house" ? 1.15 : input.homeType === "apartment" ? 0.95 : 1.05;
  const coolingCostDeltaEur = Math.max(
    0,
    Math.round(50 * regionFactor + heatDays * 4.2 * homeCoolingFactor)
  );

  // Score (0..100, höher ist besser)
  const penaltyHeat = Math.min(heatDays * 1.1, 45);
  const penaltyRain = Math.max(0, rainChangePct - 10);
  const penaltySnow = Math.max(0, (-(snowChangePct) - 10) / 2);
  const penaltyCost = Math.min(coolingCostDeltaEur / 6, 22);
  const base = 100 - penaltyHeat - penaltyRain - penaltySnow - penaltyCost;
  const score = Math.max(0, Math.min(100, Math.round(base)));

  // Trend 2030..2070
  const trend = Array.from({ length: 5 }).map((_, i) => ({
    year: 2030 + i * 10,
    heatDays: Math.max(
      0,
      Math.round(
        baseHeat * regionFactor * urbanHeatFactor * (1 + 2.0 * scenarioIntensity * ((i * 10) / 70))
      )
    ),
  }));

  // Unsicherheiten (±15% relativ)
  const u = 0.15;
  const uncertainty = {
    heatDays: [Math.max(0, Math.round(heatDays * (1 - u))), Math.round(heatDays * (1 + u))],
    rainChangePct: [Math.round(rainChangePct * (1 - u)), Math.round(rainChangePct * (1 + u))],
    snowChangePct: [Math.round(snowChangePct * (1 - u)), Math.round(snowChangePct * (1 + u))],
    coolingCostDeltaEur: [Math.max(0, Math.round(coolingCostDeltaEur * (1 - u))), Math.round(coolingCostDeltaEur * (1 + u))],
  };

  return {
    id: encodeId({ ...input, scenario }),
    input: { ...input, scenario },
    score,
    metrics: { heatDays, rainChangePct, snowChangePct, coolingCostDeltaEur },
    trend,
    uncertainty,
  };
}

// ---- URL-safe Base64 (Browser/Node) ----
function toBase64Url(s: string) {
  const b64 =
    typeof window !== "undefined"
      ? btoa(unescape(encodeURIComponent(s)))
      : Buffer.from(s, "utf8").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(s: string) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const raw =
    typeof window !== "undefined"
      ? decodeURIComponent(escape(atob(padded)))
      : Buffer.from(padded, "base64").toString("utf8");
  return raw;
}

export function encodeId(input: InputPayload) {
  const raw = JSON.stringify(input);
  return toBase64Url(raw);
}

export function decodeId(id: string): InputPayload {
  const raw = fromBase64Url(id);
  const parsed = JSON.parse(raw) as InputPayload;
  if (!parsed.scenario) parsed.scenario = "ssp245"; // Backfill
  return parsed;
}

// ---- Hilfsfunktionen: Seed & PRNG ----
function stableHash(s: string): number {
  let h = 2166136261 >>> 0; // FNV-1a basis
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

