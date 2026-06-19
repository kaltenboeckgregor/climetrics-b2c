/**
 * HORA Flood-Cap — Vercel-nativ (climate-data-analyst: GO für Option 1).
 *
 * Liest die exakten, nach WGS84 reprojizierten HORA-Hochwasserzonen
 * (src/data/flood.bin, ~53 MB, aus austria/hora_flood.gpkg gebaut) und macht
 * exaktes Punkt-in-Polygon (Ray-Casting, Löcher via Even-Odd). Bbox-Vorfilter
 * statt schwerer Geo-Bibliothek. Flood ist ein CAP (Obergrenze), kein Penalty.
 *
 * Ehrlichkeit (Analyst-Auflage): Das ist eine Zonen-Zugehörigkeit (HQ30/100/300)
 * aus der HORA-Übersichtsmodellierung — KEINE Wahrscheinlichkeit, kein Wasserstand,
 * kein Ersatz für einen amtlichen Gefahrenzonenplan.
 */
import fs from "node:fs";
import path from "node:path";

type FloodMeta = {
  nPolys: number; nRings: number; nPairs: number;
  levels: { name: string; sev: number; category: string; cap: number }[];
  byteOffsets: { polys: number; rings: number; bbox: number; coords: number };
  crs: string;
};

type FloodData = {
  meta: FloodMeta;
  polys: Int32Array;  // [level, ringStart, ringCount] * nPolys
  rings: Int32Array;  // [startPair, count] * nRings
  bbox: Float32Array; // [minLon, minLat, maxLon, maxLat] * nPolys
  coords: Float32Array; // [lon, lat] * nPairs
};

// Cap je Hochwasser-Stufe (entspricht FLOOD_CAPS in austria/score/flood.py)
export const FLOOD_CAPS: Record<string, number> = {
  none: 100, medium: 75, high: 50, very_high: 30,
};

let _flood: FloodData | null = null;

export function loadFlood(): FloodData {
  if (_flood) return _flood;
  const dir = path.join(process.cwd(), "src", "data");
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "flood.meta.json"), "utf-8")) as FloodMeta;
  const buf = fs.readFileSync(path.join(dir, "flood.bin"));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const o = meta.byteOffsets;
  const polys = new Int32Array(ab, o.polys, meta.nPolys * 3);
  const rings = new Int32Array(ab, o.rings, meta.nRings * 2);
  const bbox = new Float32Array(ab, o.bbox, meta.nPolys * 4);
  const coords = new Float32Array(ab, o.coords, meta.nPairs * 2);
  _flood = { meta, polys, rings, bbox, coords };
  return _flood;
}

// Ein Polygon (mit Löchern) per Even-Odd-Ray-Cast testen.
function pointInPoly(d: FloodData, pi: number, lon: number, lat: number): boolean {
  const ringStart = d.polys[pi * 3 + 1];
  const ringCount = d.polys[pi * 3 + 2];
  let cross = 0;
  for (let r = ringStart; r < ringStart + ringCount; r++) {
    const sp = d.rings[r * 2];
    const cnt = d.rings[r * 2 + 1];
    const base = sp * 2;
    let j = cnt - 1;
    for (let i = 0; i < cnt; i++) {
      const xi = d.coords[base + i * 2], yi = d.coords[base + i * 2 + 1];
      const xj = d.coords[base + j * 2], yj = d.coords[base + j * 2 + 1];
      if ((yi > lat) !== (yj > lat)) {
        const xint = ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
        if (lon < xint) cross++;
      }
      j = i;
    }
  }
  return (cross & 1) === 1;
}

export type FloodResult = {
  hazard_level: "none" | "medium" | "high" | "very_high";
  hq30: boolean; hq100: boolean; hq300: boolean;
  min_return_period: number | null;
  cap: number;
  explain: string;
  explain_short: string;
};

// sev 2 = hq30 (very_high), 1 = hq100 (high), 0 = hq300 (medium)
export function floodHazard(lon: number, lat: number): FloodResult {
  const d = loadFlood();
  let in30 = false, in100 = false, in300 = false;
  for (let pi = 0; pi < d.meta.nPolys; pi++) {
    const sev = d.polys[pi * 3];
    if ((sev === 2 && in30) || (sev === 1 && in100) || (sev === 0 && in300)) continue;
    const b = pi * 4;
    if (lon < d.bbox[b] || lon > d.bbox[b + 2] || lat < d.bbox[b + 1] || lat > d.bbox[b + 3]) continue;
    if (pointInPoly(d, pi, lon, lat)) {
      if (sev === 2) in30 = true;
      else if (sev === 1) in100 = true;
      else in300 = true;
      if (in30 && in100 && in300) break;
    }
  }
  // Schachtelung erzwingen (HQ30 ⊆ HQ100 ⊆ HQ300)
  if (in30) { in100 = true; in300 = true; }
  else if (in100) { in300 = true; }

  let hazard_level: FloodResult["hazard_level"] = "none";
  let rp: number | null = null;
  if (in30) { hazard_level = "very_high"; rp = 30; }
  else if (in100) { hazard_level = "high"; rp = 100; }
  else if (in300) { hazard_level = "medium"; rp = 300; }

  const explain =
    hazard_level === "none"
      ? "No mapped HORA flood zone at this location (overview model — not a substitute for an official hazard-zone plan)."
      : `Located in the HORA HQ${rp} flood zone (statistically a flood of this size about every ${rp} years for the modelled river reach — not a per-building probability or water level).`;
  return {
    hazard_level, hq30: in30, hq100: in100, hq300: in300,
    min_return_period: rp, cap: FLOOD_CAPS[hazard_level],
    explain,
    explain_short: hazard_level !== "none" ? "This location lies in a mapped flood zone." : "No mapped flood zone at this location.",
  };
}

// Wendet den Flood-Cap auf ein bestehendes Score-Resultat an (wie apply_flood_cap).
export function applyFloodCap(
  base: { resilienceScore: number; riskIndex: number; components: Record<string, unknown>; topDrivers: string[]; mainRiskDrivers: string },
  flood: FloodResult,
) {
  const cap = flood.cap;
  const baseRes = base.resilienceScore;
  const finalRes = Math.min(baseRes, cap);
  const capApplied = finalRes < baseRes;

  let cap_reason: string | null = null;
  let topDrivers = base.topDrivers.slice(0, 2);
  let mainRiskDrivers = base.mainRiskDrivers;
  if (capApplied) {
    const rp = flood.min_return_period;
    cap_reason =
      rp === 30 ? "Score limited due to high flood exposure (HQ30)."
      : rp === 100 ? "Score limited due to flood exposure (HQ100)."
      : "Score limited due to flood exposure (HQ300).";
    topDrivers = [`Flood exposure (CAP HQ${rp})`, ...base.topDrivers].slice(0, 2);
    mainRiskDrivers = `Main Risk Drivers: Flood exposure (CAP) and ${topDrivers[1] ?? "local climate factors"}.`;
  }

  const components = { ...base.components };
  components["flood"] = {
    hazard_level: flood.hazard_level,
    hq30: flood.hq30, hq100: flood.hq100, hq300: flood.hq300,
    min_return_period: flood.min_return_period,
    cap, cap_applied: capApplied,
    explain: flood.explain, explain_short: flood.explain_short,
    cap_reason,
  };

  return {
    baseResilienceScore: Math.round(baseRes * 100) / 100,
    finalResilienceScore: Math.round(finalRes * 100) / 100,
    resilienceScore: Math.round(finalRes * 100) / 100,
    cap_applied: capApplied,
    components, topDrivers, mainRiskDrivers,
  };
}
