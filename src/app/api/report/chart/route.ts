import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PY_SERVICE_URL = process.env.AUSTRIA_API_URL ?? "http://127.0.0.1:5000";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get("lat") ?? "48.208");
  const lon = parseFloat(searchParams.get("lon") ?? "16.374");
  const variable = searchParams.get("var") ?? "tas";
  const agg = searchParams.get("agg") ?? "annual";
  const unit = searchParams.get("unit") ?? "C";
  const method = searchParams.get("method") ?? "nearest";

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return NextResponse.json({ error: "invalid_location" }, { status: 400 });
  }

  const qs = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    var: variable,
    agg,
    unit,
    method,
  });

  try {
    const upstream = await fetch(`${PY_SERVICE_URL}/chart_embed?${qs.toString()}`, {
      method: "GET",
      cache: "no-store",
      headers: { Accept: "text/html" },
    });
    const html = await upstream.text();
    if (!upstream.ok) {
      return NextResponse.json({ error: "upstream_error", message: html || upstream.statusText }, { status: upstream.status });
    }
    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Proxy-From": "austria/charts",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "bridge_unavailable",
        message: "Austria-Service nicht erreichbar. Bitte python app.py im Ordner austria starten.",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 503 },
    );
  }
}
