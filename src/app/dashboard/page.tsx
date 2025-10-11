"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { computeReport, encodeId, type InputPayload } from "@/lib/compute";
import {
  bumpGamification,
  getGamestate,
  getLevelInfo,
  refreshQuestsIfDue,
  getQuests,
  completeQuest,
  grantDailyBonus,
  popEvents,
  type Quest,
} from "@/lib/gamification";
import { saveLocal } from "@/lib/storage";
import ScoreRing from "@/components/ScoreRing";
import TrendChart from "@/components/TrendChart";

type Leader = { rank: number; place: string; score: number };

export default function Dashboard() {
  // Eingaben (passen zu InputPayload)
  const [address, setAddress] = useState("");
  const [horizon, setHorizon] = useState(2050);
  const [homeType, setHomeType] = useState<"apartment" | "house" | "multi">(
    "apartment"
  );
  const [scenario, setScenario] = useState<"ssp245" | "ssp585">("ssp245");
  const [addrError, setAddrError] = useState<string>("");

  // Vorschau aus aktuellen Eingaben
  const previewInput: InputPayload = {
    address: address || "Wien 1070",
    horizon,
    homeType,
    scenario,
  };
  const preview = computeReport(previewInput);

  // Leaderboard (Demo)
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [loadingLeaders, setLoadingLeaders] = useState(true);
  // Quests + Daily Bonus reagieren auf Metrik-Änderungen in der Vorschau
  const [toasts, setToasts] = useState<string[]>([]);
  useEffect(() => {
    refreshQuestsIfDue({ metrics: preview.metrics });
    grantDailyBonus();
    const evts = popEvents();
    if (evts.length) {
      const msgs = evts.map((e) => (e.type === "levelup" ? `Level ${e.data.level} erreicht!` : `Neues Badge: ${e.data.badge}`));
      setToasts((t) => [...t, ...msgs]);
      setTimeout(() => setToasts([]), 3000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview.metrics.heatDays, preview.metrics.rainChangePct, preview.metrics.snowChangePct]);

  // Leaderboard nur einmal laden
  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((d) => setLeaders((d?.items as Leader[]) ?? []))
      .catch(() => setLeaders([]))
      .finally(() => setLoadingLeaders(false));
  }, []);

  // Gamification (Level/Quests) – client state
  const [gstate, setGstate] = useState(() => (typeof window !== "undefined" ? getGamestate() : { xp: 0, streak: 0, badges: [], reports: 0, lastDay: "" }));
  const [dailyQuests, setDailyQuests] = useState<Quest[]>([]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const g = getGamestate();
    const { daily } = getQuests();
    setGstate(g);
    setDailyQuests(daily);
  }, [address, horizon, homeType, scenario]);

  // keine weitere ungebundene Event-Schleife

  // Submit mit Adress-Validierung
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!address || address.trim().length < 3) {
      setAddrError("Bitte Adresse oder PLZ (min. 3 Zeichen) eingeben.");
      return;
    } else {
      setAddrError("");
    }

    const input: InputPayload = { address, horizon, homeType, scenario };
    const id = encodeId(input);
    const report = computeReport(input);

    bumpGamification(50, report.score >= 70 ? "Resilience Starter" : undefined);
    saveLocal(`climetrics:report:${id}`, report);

    window.location.href = `/report/${id}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-10 space-y-8">
        {!!toasts.length && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50">
            <div className="px-4 py-2 rounded-xl shadow-md text-white" style={{ background: "linear-gradient(90deg, var(--brand-emerald), var(--brand-cyan))" }}>
              {toasts[0]}
            </div>
          </div>
        )}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Formular */}
          <form onSubmit={onSubmit} className="card space-y-4">
            <h2 className="text-xl font-semibold">Dein Standort</h2>

            <div>
              <label className="text-sm font-medium">Adresse / PLZ</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full border rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="z. B. Wien 1070, Neubaugasse 12"
              />
              {addrError && (
                <div className="mt-1 text-sm text-red-600">{addrError}</div>
              )}
            </div>

            <div>
              <label className="text-sm font-medium">Zeithorizont: {horizon}</label>
              <input
                type="range"
                min={2025}
                max={2100}
                step={5}
                value={horizon}
                onChange={(e) => setHorizon(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Gebäudetyp</label>
              <select
                value={homeType}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  setHomeType(e.target.value as "apartment" | "house" | "multi")
                }
                className="mt-1 w-full border rounded-xl px-3 py-2"
              >
                <option value="apartment">Wohnung</option>
                <option value="house">Einfamilienhaus</option>
                <option value="multi">Mehrfamilienhaus</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Szenario</label>
              <select
                value={scenario}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  setScenario(e.target.value as "ssp245" | "ssp585")
                }
                className="mt-1 w-full border rounded-xl px-3 py-2"
              >
                <option value="ssp245">SSP2-4.5 (mittel)</option>
                <option value="ssp585">SSP5-8.5 (hoch)</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button
                className="btn btn-primary w-full"
                type="submit"
                disabled={!address || address.trim().length < 3}
              >
                Report erstellen
              </button>
              <Link className="btn btn-quiet w-full" href="/">
                Zur Landing
              </Link>
            </div>
          </form>

          {/* Live-Vorschau + Gamification */}
          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Live-Vorschau</h3>
              <div className="text-sm">
                XP: <b>{gstate.xp}</b> • Streak: <b>{gstate.streak}</b> • Badges: {gstate.badges.length}
              </div>
            </div>

            {/* Level-Progess */}
            <LevelBar xp={gstate.xp} />

            <div className="grid sm:grid-cols-2 gap-4">
              {/* dynamischer Ring zeigt preview.score */}
              <ScoreRing score={preview.score} />
              <div className="grid grid-cols-2 gap-3">
                <Tile k={`${preview.metrics.heatDays}`} t="Hitzetage >35°C" />
                <Tile k={`${preview.metrics.rainChangePct}%`} t="Starkregen (Änderung)" />
                <Tile k={`${preview.metrics.snowChangePct}%`} t="Schneetage (Änderung)" />
                <Tile k={`${preview.metrics.coolingCostDeltaEur} €`} t="Kühlkosten/Jahr (Änderung)" />
              </div>
            </div>

            <div>
              <div className="font-semibold mb-2">Trend Hitzetage</div>
              <TrendChart data={preview.trend} />
            </div>

            <div>
              <div className="font-semibold mb-2">Tagesquests</div>
              <div className="space-y-2 text-sm">
                {dailyQuests.map((q) => (
                  <div key={q.id} className="flex items-center justify-between border rounded-xl px-3 py-2 bg-white">
                    <div>
                      <div className="font-medium">{q.title}</div>
                      <div className="text-slate-500">{q.xp} XP</div>
                    </div>
                    <button
                      className="btn btn-quiet"
                      disabled={!!q.done}
                      onClick={() => {
                        completeQuest(q.id);
                        const g = getGamestate();
                        const { daily } = getQuests();
                        setGstate(g);
                        setDailyQuests(daily);
                        const evts = popEvents();
                        if (evts.length) {
                          const msgs = evts.map((e) => (e.type === "levelup" ? `Level ${e.data.level} erreicht!` : `Neues Badge: ${e.data.badge}`));
                          setToasts((t) => [...t, ...msgs]);
                          setTimeout(() => setToasts([]), 3000);
                        }
                      }}
                    >
                      {q.done ? "Erledigt" : "Erledigen"}
                    </button>
                  </div>
                ))}
              </div>
              <div className="text-xs text-slate-500 mt-2">Neue Quests täglich • Größere Quests wöchentlich</div>
            </div>
          </div>
        </div>

        {/* Leaderboard */}
        <section className="mt-10">
          <h2 className="font-semibold mb-2">🏆 Leaderboard (Demo)</h2>
          <div className="overflow-x-auto border rounded-xl bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-2 px-3">#</th>
                  <th className="px-3">Ort</th>
                  <th className="px-3">Score</th>
                </tr>
              </thead>
              <tbody>
                {loadingLeaders && leaders.length === 0 && (
                  <tr>
                    <td className="py-2 px-3 text-slate-500" colSpan={3}>Lade…</td>
                  </tr>
                )}
                {leaders.map((r) => (
                  <tr key={r.rank} className="border-t">
                    <td className="py-2 px-3">{r.rank}</td>
                    <td className="px-3">{r.place}</td>
                    <td className="px-3">{r.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Coming Soon Box */}
        <section className="mt-6">
          <div className="card">
            <div className="text-sm font-semibold mb-2">🚧 Coming Soon</div>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
              <li>Adresse-Autovervollständigung (Map-Picker)</li>
              <li>Risiko-Heatmap & Straßen-Level-Hinweise</li>
              <li>Maßnahmen-Konfigurator mit Kosten/Nutzen</li>
              <li>Vergleich: Zwei Adressen nebeneinander</li>
              <li>Account-Sync (Reports auf allen Geräten)</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}

function Tile({ k, t }: { k: string; t: string }) {
  return (
    <div className="p-4 border rounded-xl bg-white">
      <div className="text-2xl font-extrabold">{k}</div>
      <div className="text-slate-600 text-sm">{t}</div>
    </div>
  );
}

function LevelBar({ xp }: { xp: number }) {
  const { level, current, next, pct } = getLevelInfo(xp);
  return (
    <div className="border rounded-xl bg-white p-3">
      <div className="flex items-center justify-between text-sm mb-1">
        <div className="font-medium">Level {level}</div>
        <div className="text-slate-500">{current}/{next} XP</div>
      </div>
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full"
          style={{ width: `${pct}%`, background: "linear-gradient(90deg, var(--brand-emerald), var(--brand-cyan))" }}
        />
      </div>
    </div>
  );
}
