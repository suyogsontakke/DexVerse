import { z } from "zod";
import { entryFor } from "./catalogue.ts";
import { rate, RARITIES, type Rating } from "./rarity.ts";

export const MODULE_IDS = ["EcoDex", "CivicDex", "PlantDex", "FoodDex", "LearnDex"] as const;
export type ModuleId = (typeof MODULE_IDS)[number];

/** The encyclopedia part of a find. Anything that isn't known stays empty and is not shown. */
export const aboutSchema = z.object({
  classification: z.string(),
  facts: z.array(z.string()),
  materials: z.array(z.string()),
  foundIn: z.string(),
  uses: z.array(z.string()),
  significance: z.string(),
});
export type About = z.infer<typeof aboutSchema>;

/** What a scan can be good for, per Dex. The last two fit any Dex. */
const IMPACT = {
  EcoDex: ["Waste and recycling", "Reuse", "Environmental awareness"],
  CivicDex: ["Civic reporting", "Safer public spaces", "Cleaner public spaces"],
  PlantDex: ["Plant health", "Plant care"],
  FoodDex: ["Less food waste", "Household budget"],
  LearnDex: ["Everyday learning"],
} as const satisfies Record<ModuleId, readonly string[]>;
const SHARED_IMPACT = ["Responsible habits", "Everyday problem-solving"] as const;

export const impactSchema = z.object({
  whyItMatters: z.string().trim().min(1),
  impactAreas: z.array(z.enum([...Object.values(IMPACT).flat(), ...SHARED_IMPACT])),
  nextAction: z.string().trim().min(1),
});
export type Impact = z.infer<typeof impactSchema>;

/** At most two labels that belong to the Dex, and always at least one. */
export function areasFor(module: ModuleId, areas: Impact["impactAreas"]): Impact["impactAreas"] {
  const allowed: readonly string[] = [...IMPACT[module], ...SHARED_IMPACT];
  const fitting = [...new Set(areas)].filter((a) => allowed.includes(a)).slice(0, 2);
  return fitting.length ? fitting : [IMPACT[module][0]];
}

/** Text about a plant's condition always says what a photo can't show, even when Gemini forgets. */
function withCaution(module: ModuleId, text: string) {
  if (module !== "PlantDex" || /(can't|can’t|cannot|can not) (confirm|tell|show)/i.test(text)) return text;
  return `${text.replace(/[^.!?]$/, "$&.")} One photo can't confirm a plant's health.`;
}

/** What Gemini is asked for. Its rarity is only an estimate: our own list wins where it has an answer. */
export const scanSchema = z.object({
  objectName: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  module: z.enum(MODULE_IDS),
  confidence: z.number().min(0).max(100).describe("Integer percentage from 0 to 100"),
  confidenceLabel: z.enum(["High", "Medium", "Low"]),
  details: z.array(z.string()),
  actions: z.array(z.string()),
  safetyNote: z.string(),
  ...impactSchema.shape,
  needsRescan: z.boolean(),
  rarity: z.enum(RARITIES).exclude(["unknown"]),
  rarityReason: z.string(),
  about: aboutSchema,
  entry: z.string().describe("Id from the guide list, or an empty string"),
});

/** Older finds have no `about` or impact part. `entry` is the guide slot a find fills, if any. */
export type ScanResult = Omit<z.infer<typeof scanSchema>, keyof Rating | keyof Impact | "about" | "entry"> & Rating & Partial<Impact> & { about?: About; entry?: string };

/** What a stored find can't do without. Smaller gaps are filled in, so one odd field doesn't cost the find. */
const storedFind = z.looseObject({
  id: z.string().min(1),
  at: z.string(),
  objectName: z.string().min(1),
  module: z.enum(MODULE_IDS),
  summary: z.string().catch(""),
  confidence: z.number().catch(0),
  confidenceLabel: z.enum(["High", "Medium", "Low"]).catch("Low"),
  details: z.array(z.string()).catch([]),
  actions: z.array(z.string()).catch([]),
  safetyNote: z.string().catch(""),
  needsRescan: z.boolean().catch(false),
});

/** Leaves out damaged finds, so one bad record never takes the whole collection with it. */
export const usableFinds = <T>(finds: T[]): T[] =>
  finds.flatMap((find) => {
    const { data } = storedFind.safeParse(find);
    return data ? [data as T] : [];
  });

/** The severity named in a find's details. Whole words only: "highway" is not "high". */
export function severityOf(details: string[]) {
  const found = details.join("\n").match(/severity\W+(?:is\W+)?(low|moderate|high)\b/i)?.[1].toLowerCase();
  return found === "high" ? "High" : found === "low" ? "Low" : "Moderate";
}

/** Parses raw model text. Throws when it is not the JSON we asked for. */
export function parseScan(text: string): ScanResult {
  const scan = scanSchema.parse(JSON.parse(text));
  const confidence = Math.round(scan.confidence);
  const clean = (items: string[], max: number) =>
    items.map((item) => item.trim()).filter(Boolean).slice(0, max);
  const needsRescan = scan.needsRescan || confidence < 35;
  return {
    ...scan,
    confidence,
    // The label follows the number, so the two can never disagree on screen.
    confidenceLabel: confidence >= 80 ? "High" : confidence >= 50 ? "Medium" : "Low",
    details: clean(scan.details, 6),
    actions: clean(scan.actions, 4),
    whyItMatters: withCaution(scan.module, scan.whyItMatters),
    impactAreas: areasFor(scan.module, scan.impactAreas),
    needsRescan,
    about: { ...scan.about, facts: clean(scan.about.facts, 4), materials: clean(scan.about.materials, 6), uses: clean(scan.about.uses, 4) },
    entry: entryFor({ ...scan, needsRescan }),
    ...rate({ ...scan, confidence, needsRescan }),
  };
}
