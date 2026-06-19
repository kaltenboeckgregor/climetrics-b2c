import { NextRequest, NextResponse } from "next/server";

const PY_SERVICE_URL =
  process.env.AUSTRIA_API_URL ?? "http://127.0.0.1:5000";

const VALID_TYPES = new Set([
  "baseline",
  "trends",
  "return_periods",
  "compound",
  "scenario_divergence",
  "uncertainty",
]);

/**
 * Proxy route for all Flask analytics endpoints.
 *
 * GET /api/analytics?type=<endpoint>&<...params>
 *
 * type=uncertainty       → /resilience/uncertainty
 * type=baseline          → /analytics/baseline
 * type=trends            → /analytics/trends
 * type=return_periods    → /analytics/return_periods
 * type=compound          → /analytics/compound
 * type=scenario_divergence → /analytics/scenario_divergence
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") ?? "";

  if (!VALID_TYPES.has(type)) {
    return NextResponse.json(
      { error: "invalid_type", message: `Unknown analytics type: ${type}` },
      { status: 400 }
    );
  }

  // Build upstream path
  const flaskPath =
    type === "uncertainty" ? "/resilience/uncertainty" : `/analytics/${type}`;

  // Forward all remaining query params except "type"
  const upstream = new URL(PY_SERVICE_URL + flaskPath);
  searchParams.forEach((value, key) => {
    if (key !== "type") upstream.searchParams.set(key, value);
  });

  try {
    const res = await fetch(upstream.toString(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "upstream_error" }));
      return NextResponse.json(body, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("[analytics proxy] fetch failed:", err);
    return NextResponse.json(
      {
        error: "bridge_unavailable",
        message:
          "The climate analytics service is currently unavailable. Please try again shortly.",
      },
      { status: 503 }
    );
  }
}
