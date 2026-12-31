"use client";

import { useSyncExternalStore } from "react";
import { entryFor } from "./catalogue";
import { BADGES, dailyFor, dayKey, inWeek, isDone, levelOf, MISSIONS, onDay, totalXp, weeklyFor, XP, type DexEvent } from "./progress";
import type { DemoId } from "./demos";
import { isPremium, readRating } from "./rarity";
import { readRecipe, type Recipe } from "./recipe";
import type { ModelId } from "./models";
import { aboutSchema, impactSchema, usableFinds, type ScanResult } from "./scan-schema";
import { toast } from "./toast";

export type Find = ScanResult & {
  id: string;
  /** ISO time of the scan. */
  at: string;
  /** Collection number. Never reused, even after a find is removed. */
  no: number;
  photo?: string;
  /** The 3D model, once it has been built. */
  model?: Recipe;
  /** Set on demo results, which come from demos.ts instead of Gemini. */
  demo?: DemoId;
};

/** Shown on this device only. There are no accounts. */
export type Profile = { name: string; avatar: ModelId };
export const AVATARS = ["bulb", "cone", "snakeplant", "tomatoes", "bottle", "moka", "bananas", "box"] as const satisfies readonly ModelId[];
export const NAME_MAX = 20;

export type DexState = {
  version: 1;
  /** The highest card number handed out so far. */
  cards: number;
  finds: Find[];
  events: DexEvent[];
  feedback: Record<string, "yes" | "no">;
  prefs: { keepPhotos: boolean };
  profile: Profile;
};

const KEY = "dexverse";
const EMPTY: DexState = { version: 1, cards: 0, finds: [], events: [], feedback: {}, prefs: { keepPhotos: false }, profile: { name: "Explorer", avatar: "bulb" } };

function readProfile(value: Partial<Profile> | undefined): Profile {
  const name = typeof value?.name === "string" ? value.name.trim().slice(0, NAME_MAX) : "";
  return { name: name || EMPTY.profile.name, avatar: AVATARS.find((a) => a === value?.avatar) ?? EMPTY.profile.avatar };
}

let cache: DexState | null = null;
const listeners = new Set<() => void>();

/** Brings data from earlier versions up to date: no sample finds, no damaged 3D models, and every card has a number and a rating. */
function upgrade(saved: DexState): DexState {
  const old = usableFinds(saved.finds).filter((f: Find & { source?: string }) => f.source !== "starter" && f.source !== "demo");
  let cards = Math.max(Number(saved.cards) || 0, ...old.map((f) => f.no || 0));
  // Finds are stored newest first, so the oldest gets the lowest number.
  const finds = old.reverse().map((f) => {
    const find = { ...f, ...readRating(f), no: f.no || (f.demo ? 0 : ++cards) };
    find.about = aboutSchema.safeParse(f.about).data;
    find.entry = entryFor(find);
    if (!impactSchema.safeParse(f).success) {
      delete find.whyItMatters;
      delete find.impactAreas;
      delete find.nextAction;
    }
    try {
      if (find.model) find.model = readRecipe(find.model);
    } catch {
      delete find.model;
    }
    return find;
  }).reverse();
  return { ...EMPTY, ...saved, cards, finds, prefs: { keepPhotos: Boolean(saved.prefs?.keepPhotos) }, profile: readProfile(saved.profile) };
}

function load(): DexState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.version === 1 && Array.isArray(saved.finds) && Array.isArray(saved.events)) {
      return upgrade(saved);
    }
  } catch {
    // Blocked storage or damaged data: start empty.
  }
  return EMPTY;
}

const snapshot = () => (cache ??= load());

function onStorage(e: StorageEvent) {
  if (e.key !== KEY && e.key !== null) return;
  cache = null;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Returns false, and changes nothing, when the browser refuses to store the data. */
function commit(next: DexState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    toast("This browser's storage is full or blocked, so nothing was saved. Remove some finds or photos and try again.", "error");
    return false;
  }
  cache = next;
  listeners.forEach((l) => l());
  return true;
}

export function useDex() {
  const state = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  // False during prerender and hydration, when saved data isn't known yet.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return { state, ready, today: ready ? dayKey() : "2026-01-01" };
}

/** The number the next scanned card gets. It counts as used once that scan is recorded. */
export const nextNumber = () => snapshot().cards + 1;

/** Adds one event to a state and returns it with the news worth announcing. */
function withEvent(state: DexState, type: DexEvent["type"], find: Find) {
  if (state.events.some((e) => e.type === type && e.key === find.id)) return { state, news: null };
  const day = dayKey();
  const before = state.events;
  const events = [...before, { type, key: find.id, module: find.module, name: find.objectName, day, ...(isPremium(find.rarity) && find.rarityVerified && { rare: true }) }];
  const daily = dailyFor(day);
  const news = [`+${XP[type]} XP`];
  if (isDone(daily, onDay(events, day)) && !isDone(daily, onDay(before, day))) news.push(`Daily mission done, +${daily.reward} XP`);
  const weekly = weeklyFor(day);
  if (isDone(weekly, inWeek(events, day)) && !isDone(weekly, inWeek(before, day))) news.push(`Weekly mission done, +${weekly.reward} XP`);
  for (const m of MISSIONS) if (isDone(m, events) && !isDone(m, before)) news.push(`${m.title} done, +${m.reward} XP`);
  for (const b of BADGES) if (isDone(b, events) && !isDone(b, before)) news.push(`Badge earned: ${b.name}`);
  const level = levelOf(totalXp(events));
  if (level.level > levelOf(totalXp(before)).level) news.push(`Level ${level.level}: ${level.title}`);
  return { state: { ...state, events, cards: Math.max(state.cards, find.no) }, news };
}

export function record(type: "scan" | "report", find: Find, message: string) {
  const { state, news } = withEvent(snapshot(), type, find);
  if (!news) toast(message);
  else if (commit(state)) toast(message, "xp", news);
}

export function saveFind(find: Find) {
  const now = snapshot();
  if (now.finds.some((f) => f.id === find.id)) return;
  const { state, news } = withEvent(now, "save", find);
  if (commit({ ...state, finds: [find, ...state.finds] })) toast("Saved to My Dex", "xp", news ?? []);
}

/** Adds the finished model to a saved find. Does nothing if the find was not saved, or is gone. */
export function attachModel(id: string, model: Recipe) {
  const now = snapshot();
  if (now.finds.some((f) => f.id === id)) commit({ ...now, finds: now.finds.map((f) => (f.id === id ? { ...f, model } : f)) });
}

export function removeFind(id: string) {
  const now = snapshot();
  if (commit({ ...now, finds: now.finds.filter((f) => f.id !== id) })) toast("Removed from My Dex");
}

export function clearFinds() {
  if (commit({ ...snapshot(), finds: [] })) toast("My Dex is now empty");
}

export function resetProgress() {
  if (commit({ ...snapshot(), events: [], feedback: {} })) toast("XP, missions and badges are back to zero");
}

export function setFeedback(find: Find, value: "yes" | "no") {
  const { state, news } = withEvent(snapshot(), "feedback", find);
  if (commit({ ...state, feedback: { ...state.feedback, [find.id]: value } })) {
    toast("Noted. Your rating stays on this device.", news ? "xp" : "info", news ?? []);
  }
}

export function setProfile(profile: Profile) {
  if (commit({ ...snapshot(), profile: readProfile(profile) })) toast("Profile updated");
}

export function setPrefs(prefs: Partial<DexState["prefs"]>) {
  const now = snapshot();
  commit({ ...now, prefs: { ...now.prefs, ...prefs } });
}
