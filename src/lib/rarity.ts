import { z } from "zod";
import type { ModuleId } from "./scan-schema.ts";

export const RARITIES = ["unknown", "common", "uncommon", "rare", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

const ratingSchema = z.object({ rarity: z.enum(RARITIES), rarityReason: z.string(), rarityVerified: z.boolean() });
export type Rating = z.infer<typeof ratingSchema>;

export const isPremium = (rarity: Rarity) => rarity === "rare" || rarity === "legendary";

const NOT_RATED = "This find was saved before finds had a rarity estimate.";
const NOT_SURE = "We're not sure enough what this is to say how rare it is.";
const unknown = (rarityReason: string): Rating => ({ rarity: "unknown", rarityReason, rarityVerified: false });

type Rule = { module: ModuleId; names: string[]; rarity: Exclude<Rarity, "unknown">; reason: string };

/**
 * The whole curated list. Only things a photo can settle belong here. Gems, coins and antiques don't: a picture
 * can't tell a real one from a copy.
 */
const RULES: Rule[] = [
  { module: "EcoDex", names: ["aluminum can", "aluminium can", "plastic bottle", "glass bottle", "cardboard box"], rarity: "common", reason: "Everyday packaging, found almost everywhere." },
  { module: "CivicDex", names: ["pothole"], rarity: "common", reason: "One of the most frequent road problems." },
  { module: "FoodDex", names: ["banana", "apple", "tomato"], rarity: "common", reason: "Grown and sold all over the world." },
  { module: "PlantDex", names: ["snake plant", "pothos", "golden pothos"], rarity: "common", reason: "A very popular houseplant." },
  { module: "LearnDex", names: ["mug", "coffee mug"], rarity: "common", reason: "An everyday household object." },
  { module: "PlantDex", names: ["four-leaf clover", "four leaf clover"], rarity: "uncommon", reason: "Most clovers have three leaves. Only about one in several thousand has four." },
  { module: "PlantDex", names: ["corpse flower", "titan arum", "amorphophallus titanum"], rarity: "rare", reason: "Endangered in the wild, and a plant can take years to flower for just a day or two." },
  { module: "PlantDex", names: ["ghost orchid", "dendrophylax lindenii"], rarity: "rare", reason: "A protected, leafless orchid that grows wild only in Florida, Cuba and the Bahamas." },
  { module: "PlantDex", names: ["corpse lily", "rafflesia arnoldii"], rarity: "legendary", reason: "The largest single flower on Earth. It blooms for about a week in a few Southeast Asian rainforests." },
];

const tidy = (name: string) => name.toLowerCase().replace(/^(an?|the)\s+/, "").replace(/\s+/g, " ").trim();
const singular = (name: string) => name.replace(/(?<=o|sh|ch|x)es$|(?<!s)s$/, "");

type Scan = { objectName: string; module: ModuleId; confidence: number; needsRescan: boolean; rarity: Exclude<Rarity, "unknown">; rarityReason: string };

/**
 * Rates an identified item. A name that matches the curated list exactly gets that rating, marked as verified.
 * Everything else gets Gemini's estimate, marked as unverified. A blurry guess gets none.
 */
export function rate(scan: Scan): Rating {
  if (scan.needsRescan || scan.confidence < 60) return unknown(NOT_SURE);
  // "Titan arum (Amorphophallus titanum)" counts under either name.
  const names = scan.objectName.split(/[()]/).map(tidy).filter(Boolean).flatMap((n) => [n, singular(n)]);
  const rule = scan.confidence >= 85 && RULES.find((r) => r.module === scan.module && r.names.some((n) => names.includes(n)));
  if (rule) return { rarity: rule.rarity, rarityReason: rule.reason, rarityVerified: true };
  return { rarity: scan.rarity, rarityReason: scan.rarityReason.trim() || "Estimated from the kind of object.", rarityVerified: false };
}

/** Reads rarity from stored or received data. Missing or damaged ratings become "unknown". */
export function readRating(value: unknown): Rating {
  const { data } = ratingSchema.safeParse(value);
  return data ?? unknown(NOT_RATED);
}
