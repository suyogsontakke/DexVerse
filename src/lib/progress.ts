import type { ModuleId } from "./scan-schema.ts";

/** Everything the player earns is derived from this log, so XP can't drift from real actions. */
export type DexEvent = {
  type: "scan" | "save" | "report" | "feedback";
  /** Id of the find. One reward per type and find. */
  key: string;
  module: ModuleId;
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  /** Set when the find is a verified rare or legendary one. */
  rare?: boolean;
  /** The name of the find, for the activity list. Missing on older events. */
  name?: string;
};

export const XP: Record<DexEvent["type"], number> = { scan: 10, save: 15, report: 25, feedback: 5 };

export type Mission = {
  id: string;
  title: string;
  detail: string;
  goal: number;
  reward: number;
  count: (events: DexEvent[]) => number;
};

const tally = (type: DexEvent["type"], module?: ModuleId) => (events: DexEvent[]) =>
  events.filter((e) => e.type === type && (!module || e.module === module)).length;

const modulesIn = (type: DexEvent["type"]) => (events: DexEvent[]) =>
  new Set(events.filter((e) => e.type === type).map((e) => e.module)).size;

export const DAILY: Mission[] = [
  { id: "d-bin", title: "Check one thing before you bin it", detail: "Scan a piece of packaging or waste and see where it goes.", goal: 1, reward: 20, count: tally("scan", "EcoDex") },
  { id: "d-two", title: "Look twice today", detail: "Scan things that belong to two different Dexes.", goal: 2, reward: 30, count: modulesIn("scan") },
  { id: "d-food", title: "Use something up", detail: "Scan food that needs eating soon and pick one idea.", goal: 1, reward: 20, count: tally("scan", "FoodDex") },
  { id: "d-keep", title: "Keep two finds", detail: "Save two discoveries to your Dex.", goal: 2, reward: 30, count: tally("save") },
  { id: "d-plant", title: "Check on a plant", detail: "Scan a plant at home or on your street.", goal: 1, reward: 20, count: tally("scan", "PlantDex") },
];

export const WEEKLY: Mission[] = [
  { id: "w-shelf", title: "Fill a shelf", detail: "Save five discoveries before the week is over.", goal: 5, reward: 60, count: tally("save") },
  { id: "w-round", title: "The grand tour", detail: "Scan something for four different Dexes.", goal: 4, reward: 70, count: modulesIn("scan") },
  { id: "w-green", title: "Green patrol", detail: "Scan three plants, indoors or out.", goal: 3, reward: 60, count: tally("scan", "PlantDex") },
  { id: "w-street", title: "Know your street", detail: "Scan two things that belong to the CivicDex.", goal: 2, reward: 50, count: tally("scan", "CivicDex") },
];

export const MISSIONS: Mission[] = [
  { id: "sort", title: "Sort it out", detail: "Scan three waste items and read the disposal steps.", goal: 3, reward: 40, count: tally("scan", "EcoDex") },
  { id: "street", title: "Speak up for your street", detail: "Prepare one CivicDex report and copy or download it.", goal: 1, reward: 50, count: tally("report", "CivicDex") },
  { id: "fridge", title: "Empty the fridge first", detail: "Save two foods with ideas for using them soon.", goal: 2, reward: 30, count: tally("save", "FoodDex") },
  { id: "how", title: "Ask how it works", detail: "Save two everyday objects from LearnDex.", goal: 2, reward: 30, count: tally("save", "LearnDex") },
];

export type Badge = { id: string; name: string; how: string; goal: number; count: (events: DexEvent[]) => number };

export const BADGES: Badge[] = [
  { id: "first", name: "First Discovery", how: "Save your first find", goal: 1, count: tally("save") },
  { id: "plant", name: "Plant Friend", how: "Save 2 PlantDex finds", goal: 2, count: tally("save", "PlantDex") },
  { id: "eco", name: "Eco Explorer", how: "Save 3 EcoDex finds", goal: 3, count: tally("save", "EcoDex") },
  { id: "civic", name: "Civic Hero", how: "Prepare a CivicDex report", goal: 1, count: tally("report", "CivicDex") },
  { id: "pantry", name: "Pantry Keeper", how: "Save 2 FoodDex finds", goal: 2, count: tally("save", "FoodDex") },
  { id: "rare", name: "Rare Eye", how: "Save a verified rare find", goal: 1, count: (events) => events.filter((e) => e.type === "save" && e.rare).length },
  { id: "all", name: "Full Field Guide", how: "Save a find in all 5 Dexes", goal: 5, count: modulesIn("save") },
];

export function dayKey(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const dailyFor = (day: string) => DAILY[(Date.parse(day) / 86_400_000) % DAILY.length];

const DAY_MS = 86_400_000;
/** The Monday of a day's week. Day 0 of the epoch was a Thursday. */
export function weekOf(day: string) {
  const n = Date.parse(day) / DAY_MS;
  return new Date((n - ((n + 3) % 7)) * DAY_MS).toISOString().slice(0, 10);
}
export const weeklyFor = (day: string) => WEEKLY[Math.floor((Date.parse(day) / DAY_MS + 3) / 7) % WEEKLY.length];
export const inWeek = (events: DexEvent[], day: string) => events.filter((e) => weekOf(e.day) === weekOf(day));

/** Every daily and weekly mission finished so far, newest first. */
export function finished(events: DexEvent[]) {
  const days = [...new Set(events.map((e) => e.day))].filter((d) => isDone(dailyFor(d), onDay(events, d))).map((d) => ({ day: d, mission: dailyFor(d) }));
  const weeks = [...new Set(events.map((e) => weekOf(e.day)))].filter((d) => isDone(weeklyFor(d), inWeek(events, d))).map((d) => ({ day: d, mission: weeklyFor(d) }));
  return [...days, ...weeks].sort((a, b) => b.day.localeCompare(a.day));
}

/** XP one find has earned by itself. Mission rewards are not part of it. */
export const xpOf = (events: DexEvent[], key: string) => events.reduce((sum, e) => sum + (e.key === key ? XP[e.type] : 0), 0);

export const onDay = (events: DexEvent[], day: string) => events.filter((e) => e.day === day);

export const isDone = (goal: { goal: number; count: Mission["count"] }, events: DexEvent[]) =>
  goal.count(events) >= goal.goal;

export function totalXp(events: DexEvent[]) {
  let xp = events.reduce((sum, e) => sum + XP[e.type], 0);
  for (const m of MISSIONS) if (isDone(m, events)) xp += m.reward;
  return finished(events).reduce((sum, { mission }) => sum + mission.reward, xp);
}

const TITLES = ["Passer-by", "Noticer", "Observer", "Field Scout", "Naturalist", "Cataloguer", "Keeper of the Guide"];

/** Level 2 needs 100 XP, and each later level needs 50 more than the one before. */
export function levelOf(xp: number) {
  let level = 1;
  let floor = 0;
  let size = 100;
  while (xp >= floor + size) {
    floor += size;
    size += 50;
    level++;
  }
  return { level, title: TITLES[Math.min(level, TITLES.length) - 1], into: xp - floor, size };
}
