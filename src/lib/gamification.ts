// src/lib/gamification.ts
"use client";

export type Quest = {
  id: string;
  title: string;
  xp: number;
  type: "daily" | "weekly";
  done?: boolean;
};

export type Gamestate = {
  xp: number; // Gesamt-XP
  streak: number; // aufeinanderfolgende Tage
  badges: string[]; // erreichte Badges
  reports: number; // erzeugte Reports
  lastDay: string; // ISO-Tag "YYYY-MM-DD"
  quests?: {
    daily: Quest[];
    weekly: Quest[];
    lastDaily: string; // YYYY-MM-DD
    lastWeekly: string; // ISO-Woche z. B. 2025-W12
  };
  // Weekly Goal Tracking
  weeklyXp?: number;
  weeklyId?: string; // aktuelle Woche
  weeklyAchieved?: string[]; // Wochen, in denen Ziel erreicht wurde
  lastDailyBonus?: string; // YYYY-MM-DD
};

const KEY = "climetrics:gamestate";

const POOL_DAILY: Omit<Quest, "done">[] = [
  { id: "sunshade", title: "Sonnenschutz planen oder montieren", xp: 40, type: "daily" },
  { id: "two-trees", title: "Zwei Schattenbäume auswählen/pflanzen", xp: 60, type: "daily" },
  { id: "vent-check", title: "Lüftungskonzept für Hitzetage prüfen", xp: 35, type: "daily" },
  { id: "water-barrel", title: "Regenwassertonne installieren", xp: 30, type: "daily" },
  { id: "insure-flood", title: "Starkregen-Versicherung prüfen", xp: 50, type: "daily" },
  { id: "seal-cracks", title: "Risse/Fugen abdichten (Keller/Erdgeschoss)", xp: 45, type: "daily" },
  { id: "blinds", title: "Außenrollos/Jalousien herunterlassen", xp: 20, type: "daily" },
  { id: "cooling-check", title: "Kühlgeräte warten/Filter reinigen", xp: 25, type: "daily" },
];

const POOL_WEEKLY: Omit<Quest, "done">[] = [
  { id: "tree-permit", title: "Baumstandort prüfen (Genehmigung/Abstände)", xp: 120, type: "weekly" },
  { id: "gutter", title: "Dachrinne/Regenablauf reinigen", xp: 100, type: "weekly" },
  { id: "drain", title: "Grundleitungen/Drainage checken", xp: 140, type: "weekly" },
  { id: "shade-plan", title: "Schattenplan für Wohnung/Haus erstellen", xp: 120, type: "weekly" },
  { id: "risk-talk", title: "Beratung zu Klimarisiken einholen", xp: 160, type: "weekly" },
  { id: "neighbours", title: "Nachbarschaftsaktion: Entsiegeln/Begrünen planen", xp: 150, type: "weekly" },
];

export function getGamestate(): Gamestate {
  if (typeof window === "undefined") return baseState();
  const raw = localStorage.getItem(KEY);
  let g: Gamestate = baseState();
  if (raw) {
    try {
      g = { ...g, ...(JSON.parse(raw) as Gamestate) };
    } catch {}
  }
  if (!g.quests) g.quests = { daily: [], weekly: [], lastDaily: "", lastWeekly: "" };
  if (!g.weeklyAchieved) g.weeklyAchieved = [];
  return g;
}

export function getLevelInfo(xp: number) {
  const perLevel = 200; // 200 XP pro Level (Demo)
  const level = Math.floor(xp / perLevel) + 1;
  const current = xp % perLevel;
  const next = perLevel;
  const pct = Math.min(100, Math.round((current / next) * 100));
  return { level, current, next, pct };
}

export function refreshQuestsIfDue(ctx?: { metrics?: { heatDays: number; rainChangePct: number; snowChangePct: number } }): Gamestate {
  const g = getGamestate();
  const todayStr = isoDay(new Date());
  const weekStr = isoWeek(new Date());
  // Weekly rollover bookkeeping
  if (g.weeklyId !== weekStr) {
    g.weeklyId = weekStr;
    g.weeklyXp = 0;
  }
  if (g.quests!.lastDaily !== todayStr) {
    const daily = pickRolling(POOL_DAILY, 3, todayStr).map((q) => ({ ...q, done: false }));
    // dynamische Einmischung je nach Kontext
    if (ctx?.metrics) {
      const m = ctx.metrics;
      if (m.heatDays >= 12 && !daily.find((d) => d.id === "sunshade")) {
        daily[0] = { id: "sunshade", title: "Sonnenschutz planen oder montieren", xp: 40, type: "daily", done: false };
      }
      if (m.rainChangePct >= 20 && !daily.find((d) => d.id === "water-barrel")) {
        daily[1] = { id: "water-barrel", title: "Regenwassertonne installieren", xp: 30, type: "daily", done: false };
      }
    }
    g.quests!.daily = daily;
    g.quests!.lastDaily = todayStr;
  }
  if (g.quests!.lastWeekly !== weekStr) {
    const weekly = pickRolling(POOL_WEEKLY, 2, weekStr).map((q) => ({ ...q, done: false }));
    if (ctx?.metrics && ctx.metrics.rainChangePct >= 20 && !weekly.find((w) => w.id === "drain")) {
      weekly[0] = { id: "drain", title: "Grundleitungen/Drainage checken", xp: 140, type: "weekly", done: false };
    }
    g.quests!.weekly = weekly;
    g.quests!.lastWeekly = weekStr;
  }
  save(g);
  return g;
}

export function getQuests() {
  const g = getGamestate();
  return { daily: g.quests?.daily ?? [], weekly: g.quests?.weekly ?? [] };
}

export function completeQuest(id: string): Gamestate {
  const g = getGamestate();
  const all = [...(g.quests?.daily ?? []), ...(g.quests?.weekly ?? [])];
  const q = all.find((x) => x.id === id);
  if (!q || q.done) return g;
  q.done = true;
  return awardXp(q.xp, { reason: `quest:${id}` });
}

export function bumpGamification(points: number, newBadge?: string): Gamestate {
  const g = getGamestate();
  const todayStr = isoDay(new Date());
  if (!g.lastDay) {
    g.streak = 1;
  } else {
    const diffDays = Math.floor((+new Date(todayStr) - +new Date(g.lastDay)) / 86400000);
    if (diffDays === 0) {
      // gleicher Tag
    } else if (diffDays === 1) {
      g.streak += 1;
    } else {
      g.streak = 1;
    }
  }
  g.lastDay = todayStr;
  g.reports += 1;
  const res = awardXp(Math.max(0, points | 0), { reason: "report", newBadge });
  return res;
}

export function resetGamification(): void {
  if (typeof window === "undefined") return;
  save(baseState());
}

// Bonus einmal pro Tag
export function grantDailyBonus(points = 15): Gamestate {
  const g = getGamestate();
  const today = isoDay(new Date());
  if (g.lastDailyBonus === today) return g;
  g.lastDailyBonus = today;
  return awardXp(points, { reason: "daily-bonus", newBadge: "Daily Starter" });
}

// Level/Titel/Skin
export function getTitleForLevel(level: number): string {
  if (level >= 8) return "Climate Guardian";
  if (level >= 6) return "Resilience Pro";
  if (level >= 4) return "Urban Scout";
  if (level >= 2) return "Starter";
  return "Neuling";
}

export function getUnlockedThemes(level: number): string[] {
  const base = ["default"];
  if (level >= 2) base.push("ocean");
  if (level >= 4) base.push("sunset");
  if (level >= 6) base.push("forest");
  return base;
}

export function setTheme(theme: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("climetrics:theme", theme);
}

export function getTheme(): string {
  if (typeof window === "undefined") return "default";
  return localStorage.getItem("climetrics:theme") || "default";
}

// Export/Import
export function exportState(): string {
  const g = getGamestate();
  return JSON.stringify(g, null, 2);
}

export function importState(raw: string): Gamestate {
  let obj: Gamestate | null = null;
  try { obj = JSON.parse(raw) as Gamestate; } catch {}
  if (!obj) return getGamestate();
  // minimal merge
  const merged: Gamestate = { ...baseState(), ...obj };
  save(merged);
  return merged;
}

// Events (LevelUp/Badge) für visuelles Feedback
type LevelUpEvent = { type: "levelup"; data: { level: number } };
type BadgeEvent = { type: "badge"; data: { badge: string } };
type EventPayload = LevelUpEvent | BadgeEvent;
function pushEvents(evts: EventPayload[]) {
  if (typeof window === "undefined" || evts.length === 0) return;
  const raw = localStorage.getItem("climetrics:events");
  const cur: EventPayload[] = raw ? JSON.parse(raw) : [];
  localStorage.setItem("climetrics:events", JSON.stringify([...cur, ...evts]));
}
export function popEvents(): EventPayload[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem("climetrics:events");
  localStorage.removeItem("climetrics:events");
  try { return raw ? (JSON.parse(raw) as EventPayload[]) : []; } catch { return []; }
}

// Zentrale XP-Vergabe
function awardXp(points: number, opts?: { reason?: string; newBadge?: string }): Gamestate {
  const before = getGamestate();
  const beforeLevel = getLevelInfo(before.xp).level;
  const beforeBadges = new Set(before.badges);

  // XP gesamt + Woche
  before.xp += points;
  const week = isoWeek(new Date());
  if (before.weeklyId !== week) { before.weeklyId = week; before.weeklyXp = 0; }
  before.weeklyXp = (before.weeklyXp || 0) + points;

  // optionaler Badge
  if (opts?.newBadge && !before.badges.includes(opts.newBadge)) before.badges.push(opts.newBadge);

  // Weekly Goal
  const GOAL = 300;
  if (before.weeklyXp >= GOAL) {
    if (!before.weeklyAchieved) before.weeklyAchieved = [];
    if (!before.weeklyAchieved.includes(week)) {
      before.weeklyAchieved.push(week);
      if (!before.badges.includes("Weekly Achiever")) before.badges.push("Weekly Achiever");
    }
  }

  maybeGrantBadges(before);
  save(before);

  const afterLevel = getLevelInfo(before.xp).level;
  const events: EventPayload[] = [];
  if (afterLevel > beforeLevel) events.push({ type: "levelup", data: { level: afterLevel } });
  const newBadges = before.badges.filter((b) => !beforeBadges.has(b));
  newBadges.forEach((b) => events.push({ type: "badge", data: { badge: b } }));
  pushEvents(events);
  return before;
}

// internals
function baseState(): Gamestate {
  return { xp: 0, streak: 0, badges: [], reports: 0, lastDay: "", quests: { daily: [], weekly: [], lastDaily: "", lastWeekly: "" }, weeklyXp: 0, weeklyId: isoWeek(new Date()), weeklyAchieved: [], lastDailyBonus: "" };
}

function save(g: Gamestate) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(g));
}

function maybeGrantBadges(g: Gamestate) {
  const { level } = getLevelInfo(g.xp);
  const add = (b: string) => {
    if (!g.badges.includes(b)) g.badges.push(b);
  };
  if (g.reports >= 1) add("First Report");
  if (g.reports >= 5) add("Explorer");
  if (g.streak >= 3) add("Streak x3");
  if (g.streak >= 7) add("Streak x7");
  if (level >= 3) add("Level 3");
  if (level >= 5) add("Level 5");
}

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

function isoWeek(d: Date): string {
  const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((+tmp - +yearStart) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${weekNum}`;
}

function pickRolling<T>(arr: T[], n: number, key: string): T[] {
  if (arr.length <= n) return [...arr];
  const h = [...key].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);
  const offset = h % arr.length;
  const out: T[] = [];
  for (let i = 0; i < n; i++) out.push(arr[(offset + i) % arr.length]);
  return out;
}
