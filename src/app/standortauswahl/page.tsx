"use client";

import { useMemo, useState } from "react";
import Header from "@/components/Header";
import MapPicker from "@/components/MapPicker";
import Link from "next/link";
import { Info, MapPin, Search } from "lucide-react";

type GeocodeResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

const POPULAR_CITIES: { name: string; lat: number; lon: number }[] = [
  { name: "Vienna", lat: 48.208, lon: 16.374 },
  { name: "Graz", lat: 47.0707, lon: 15.4395 },
  { name: "Linz", lat: 48.3069, lon: 14.2858 },
  { name: "Salzburg", lat: 47.8095, lon: 13.055 },
  { name: "Innsbruck", lat: 47.2692, lon: 11.4041 },
  { name: "Klagenfurt", lat: 46.6249, lon: 14.3053 },
];

export default function LocationPicker() {
  const [lat, setLat] = useState(48.208);
  const [lon, setLon] = useState(16.374);
  const [selectedLabel, setSelectedLabel] = useState("Vienna");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const dashboardHref = useMemo(
    () => `/dashboard?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`,
    [lat, lon]
  );

  const runSearch = async () => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearchError("Please enter a location or address.");
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams({
        q,
        format: "jsonv2",
        limit: "5",
        countrycodes: "at",
        addressdetails: "1",
      });
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) {
        throw new Error("Search is temporarily unavailable.");
      }
      const json = (await res.json()) as GeocodeResult[];
      if (!Array.isArray(json) || json.length === 0) {
        setResults([]);
        setSearchError("No results found. Try a more specific search.");
        return;
      }
      setResults(json);
    } catch (err) {
      setResults([]);
      setSearchError(
        err instanceof Error ? err.message : "Search failed."
      );
    } finally {
      setSearchLoading(false);
    }
  };

  const selectResult = (item: GeocodeResult) => {
    const nLat = Number(item.lat);
    const nLon = Number(item.lon);
    if (!Number.isFinite(nLat) || !Number.isFinite(nLon)) {
      setSearchError("Could not resolve this result to coordinates.");
      return;
    }
    setLat(nLat);
    setLon(nLon);
    setQuery(item.display_name);
    setSelectedLabel(item.display_name);
    setResults([]);
    setSearchError(null);
  };

  const selectCity = (city: { name: string; lat: number; lon: number }) => {
    setLat(city.lat);
    setLon(city.lon);
    setQuery(city.name);
    setSelectedLabel(city.name);
    setResults([]);
    setSearchError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-12 md:py-16 space-y-8">
        {/* Friendly, inviting hero */}
        <div className="text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border border-[var(--brand-emerald)]/30 text-[var(--brand-emerald)] bg-[var(--brand-emerald)]/5">
            Free &middot; no account needed
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Where should we check?
          </h1>
          <p className="text-slate-600 max-w-xl mx-auto">
            Enter your address or city, pick a popular city, or click the map. We&apos;ll show
            your Climate Resilience Score in seconds.
          </p>
        </div>

        {/* Main search card - the one obvious action */}
        <div className="card space-y-5">
          <div className="space-y-2">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void runSearch();
                  }
                }}
                className="w-full border rounded-xl pl-10 pr-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[var(--brand-emerald)]/40 focus:border-[var(--brand-emerald)]"
                placeholder="Enter your address or city"
                aria-label="Enter your address or city"
              />
            </div>
            <button
              className="btn btn-primary w-full sm:w-auto"
              onClick={() => void runSearch()}
              disabled={searchLoading}
            >
              {searchLoading ? "Searching..." : "Search"}
            </button>
            {searchError && (
              <div className="text-sm text-amber-700">{searchError}</div>
            )}
            {results.length > 0 && (
              <div className="border rounded-xl bg-white overflow-hidden">
                {results.map((item) => (
                  <button
                    key={item.place_id}
                    onClick={() => selectResult(item)}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b last:border-b-0"
                  >
                    <div className="text-sm font-medium text-slate-800">
                      {item.display_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {Number(item.lat).toFixed(4)}, {Number(item.lon).toFixed(4)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Popular city chips */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Or pick a popular city
            </div>
            <div className="flex flex-wrap gap-2">
              {POPULAR_CITIES.map((city) => {
                const active = selectedLabel === city.name;
                return (
                  <button
                    key={city.name}
                    onClick={() => selectCity(city)}
                    className={
                      "inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full border transition " +
                      (active
                        ? "border-[var(--brand-emerald)] bg-[var(--brand-emerald)]/10 text-[var(--brand-emerald)] font-medium"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")
                    }
                  >
                    <MapPin size={14} aria-hidden="true" />
                    {city.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Map */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium">{selectedLabel}</div>
              <div className="text-xs text-slate-500 tabular-nums">
                {lat.toFixed(3)}, {lon.toFixed(3)}
              </div>
            </div>
            <MapPicker
              lat={lat}
              lon={lon}
              onChange={({ lat: clat, lon: clon }) => {
                setLat(clat);
                setLon(clon);
                setSelectedLabel("Selected point on map");
                setQuery("");
                setResults([]);
              }}
            />
            <div className="text-xs text-slate-500 text-center">
              or click anywhere on the map within the marked Austria boundary
            </div>
          </div>

          {/* Primary CTA */}
          <Link
            className="btn btn-primary w-full justify-center text-base py-3"
            href={dashboardHref}
          >
            Show my score &rarr;
          </Link>
        </div>

        {/* Quiet helper info, de-emphasized */}
        <div className="space-y-2 text-sm text-slate-500 max-w-xl mx-auto">
          <div className="flex items-start gap-2">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Your score covers heat, heavy rain, and drought stress, with official flood zones
              acting as a cap where relevant.
            </span>
          </div>
          <div className="flex items-start gap-2 text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>Only locations within Austria are currently supported.</span>
          </div>
        </div>
      </main>
    </div>
  );
}
