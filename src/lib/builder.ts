"use client";

import { useSyncExternalStore } from "react";
import { shrink, toBlob } from "./image";
import type { Recipe } from "./recipe";
import { attachModel, type Find } from "./store";
import { toast } from "./toast";

/** "busy" or "failed" for this visit. A failed find only retries when the person asks. */
const states = new Map<string, "busy" | "failed">();
/** Finished models of finds that may not be saved yet. */
const built = new Map<string, Recipe>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useBuild(find: Find) {
  const state = useSyncExternalStore(subscribe, () => states.get(find.id), () => undefined);
  const model = useSyncExternalStore(subscribe, () => built.get(find.id) ?? find.model, () => find.model);
  return { state, model };
}

export const canBuild = (find: Find) => !find.demo && !find.needsRescan && !find.model && !built.has(find.id) && !states.has(find.id);

/** Has the 3D model of a find designed from its photo, or from its name when no photo was kept. */
export async function buildModel(find: Find) {
  if (states.get(find.id) === "busy") return;
  states.set(find.id, "busy");
  changed();
  try {
    const body = new FormData();
    body.append("name", `${find.objectName}. ${find.summary}`);
    if (find.photo) body.append("image", await toBlob(await shrink(await toBlob(find.photo), 768)), "find.jpg");
    const response = await fetch("/api/model", { method: "POST", body });
    if (!response.ok) throw new Error(String(response.status));
    const model: Recipe = await response.json();
    built.set(find.id, model);
    states.delete(find.id);
    attachModel(find.id, model);
  } catch {
    states.set(find.id, "failed");
    if (built.has(find.id) || find.model) toast("The new model couldn't be made, so the old one stays. Try again in a moment.", "error");
  } finally {
    changed();
  }
}
