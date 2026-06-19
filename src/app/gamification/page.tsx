"use client";

import Header from "@/components/Header";
import { useEffect, useState } from "react";
import {
  getGamestate,
  getLevelInfo,
  refreshQuestsIfDue,
  getQuests,
  completeQuest,
  resetGamification,
  getTitleForLevel,
  getUnlockedThemes,
  setTheme,
  getTheme,
  exportState,
  importState,
  type Quest,
} from "@/lib/gamification";

export default function GamificationPage() {
  const [g, setG] = useState(getGamestate());
  const [daily, setDaily] = useState<Quest[]>([]);
  const [weekly, setWeekly] = useState<Quest[]>([]);

  const refresh = () => {
    refreshQuestsIfDue();
    const gs = getGamestate();
    const qs = getQuests();
    setG(gs);
    setDaily(qs.daily);
    setWeekly(qs.weekly);
  };

  useEffect(() => {
    refresh();
  }, []);

  const level = getLevelInfo(g.xp);
  const title = getTitleForLevel(level.level);
  const unlocked = getUnlockedThemes(level.level);
  const [selectedTheme, setSelectedTheme] = useState<string>(
    typeof window !== "undefined" ? getTheme() : "default"
  );
  const [importErr, setImportErr] = useState<string>("");

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-10 space-y-8">
        <section className="card">
          <h1 className="text-2xl font-bold mb-2">Gamification</h1>
          <p className="text-slate-600 text-sm">
            Small daily actions build long-term climate resilience. Complete quests to earn XP,
            level up, and unlock themes.
          </p>
        </section>

        <section className="grid md:grid-cols-3 gap-6">
          {/* Level & XP */}
          <div className="card">
            <div className="font-semibold mb-1">Level &amp; XP</div>
            <p className="text-sm text-slate-600 mb-3">
              Earn XP by completing actions. Every 200 XP advances you one level.
            </p>
            <div className="border rounded-xl bg-white p-3">
              <div className="flex items-center justify-between text-sm mb-1">
                <div className="font-medium">
                  Level {level.level} · {title}
                </div>
                <div className="text-slate-500">
                  {level.current}/{level.next} XP
                </div>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${level.pct}%`,
                    background: "linear-gradient(90deg, var(--brand-emerald), var(--brand-cyan))",
                  }}
                />
              </div>
              <div className="mt-2 text-xs text-slate-600">
                Weekly progress: {g.weeklyXp ?? 0}/300 XP
              </div>
            </div>
          </div>

          {/* Streak */}
          <div className="card">
            <div className="font-semibold mb-1">Streak</div>
            <p className="text-sm text-slate-600 mb-3">
              Daily activity increases your streak. A missed day resets it.
            </p>
            <div className="text-2xl font-extrabold">{g.streak} days</div>
          </div>

          {/* Badges */}
          <div className="card">
            <div className="font-semibold mb-1">Badges</div>
            <p className="text-sm text-slate-600 mb-3">Reach milestones to unlock badges.</p>
            <div className="flex gap-2 flex-wrap">
              {g.badges.length === 0 && (
                <span className="text-slate-500 text-sm">
                  No badges yet — start completing quests!
                </span>
              )}
              {g.badges.map((b, i) => (
                <span key={i} className="px-2 py-1 border rounded-xl text-sm bg-white">
                  {b}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-6">
          {/* Theme */}
          <div className="card">
            <div className="font-semibold mb-1">Theme</div>
            <p className="text-sm text-slate-600 mb-3">Unlock new themes by levelling up.</p>
            <div className="flex flex-col gap-2 text-sm">
              {unlocked.map((t) => (
                <label key={t} className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="theme"
                    value={t}
                    checked={selectedTheme === t}
                    onChange={() => {
                      setSelectedTheme(t);
                      setTheme(t);
                      document.documentElement.setAttribute("data-theme", t);
                    }}
                  />
                  <span>{t === "default" ? "Default" : t}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Daily quests */}
          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold">Daily quests</div>
              <button className="btn btn-quiet" onClick={refresh}>
                Refresh
              </button>
            </div>
            <QuestList items={daily} onComplete={(id) => { completeQuest(id); refresh(); }} />
            <div className="text-xs text-slate-500 mt-2">Resets daily</div>
          </div>

          {/* Weekly quests */}
          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold">Weekly quests</div>
              <button className="btn btn-quiet" onClick={refresh}>
                Refresh
              </button>
            </div>
            <QuestList items={weekly} onComplete={(id) => { completeQuest(id); refresh(); }} />
            <div className="text-xs text-slate-500 mt-2">Resets weekly</div>
          </div>
        </section>

        {/* Privacy & data */}
        <section className="card">
          <div className="font-semibold mb-1">Privacy</div>
          <p className="text-sm text-slate-600">
            Your progress is stored locally in your browser (LocalStorage) and is never sent to a
            server.
          </p>
          <div className="mt-3 flex gap-2 flex-wrap">
            <button
              className="btn btn-quiet"
              onClick={() => { resetGamification(); refresh(); }}
            >
              Reset progress
            </button>
            <button
              className="btn btn-quiet"
              onClick={() => {
                const data = exportState();
                const blob = new Blob([data], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "climetrics-gamification.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
              }}
            >
              Export
            </button>
            <label className="btn btn-quiet">
              Import
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={async (e) => {
                  setImportErr("");
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const txt = await f.text();
                    importState(txt);
                    refresh();
                  } catch {
                    setImportErr("Import failed — invalid file.");
                  }
                }}
              />
            </label>
            {importErr && <div className="text-sm text-red-600">{importErr}</div>}
          </div>
        </section>
      </main>
    </div>
  );
}

function QuestList({
  items,
  onComplete,
}: {
  items: Quest[];
  onComplete: (id: string) => void;
}) {
  return (
    <div className="space-y-2 text-sm">
      {items.map((q) => (
        <div
          key={q.id}
          className="flex items-center justify-between border rounded-xl px-3 py-2 bg-white"
        >
          <div>
            <div className="font-medium">{q.title}</div>
            <div className="text-slate-500">{q.xp} XP</div>
          </div>
          <button
            className="btn btn-quiet"
            disabled={!!q.done}
            onClick={() => onComplete(q.id)}
          >
            {q.done ? "Done" : "Complete"}
          </button>
        </div>
      ))}
      {items.length === 0 && (
        <div className="text-slate-500">No quests available.</div>
      )}
    </div>
  );
}
