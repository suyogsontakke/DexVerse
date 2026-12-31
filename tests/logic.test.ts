import assert from "node:assert/strict";
import { test } from "node:test";
import { modelFor } from "../src/lib/models.ts";
import { CATALOGUE, completion, entryFor } from "../src/lib/catalogue.ts";
import { DAILY, dailyFor, dayKey, finished, levelOf, totalXp, weeklyFor, weekOf, xpOf, type DexEvent } from "../src/lib/progress.ts";
import { DEMOS } from "../src/lib/demos.ts";
import { rate, readRating } from "../src/lib/rarity.ts";
import { parseRecipe, readRecipe } from "../src/lib/recipe.ts";
import { areasFor, impactSchema, parseScan, severityOf, usableFinds } from "../src/lib/scan-schema.ts";

const scan = {
  objectName: "Drinks bottle", summary: "A clear plastic bottle.", module: "EcoDex", confidence: 94, confidenceLabel: "High",
  details: ["Screw cap"], actions: ["Rinse it."], safetyNote: "", needsRescan: false,
  whyItMatters: " Sorting this bottle can make recycling easier. ", impactAreas: ["Waste and recycling"], nextAction: "Check the local rules.",
  rarity: "common", rarityReason: "Sold everywhere.",
  about: { classification: "Packaging", facts: [" It floats. ", ""], materials: ["PET"], foundIn: "", uses: [], significance: "" }, entry: "plastic-bottle",
};

test("the confidence label follows the number and weak scans ask for a rescan", () => {
  const weak = parseScan(JSON.stringify({ ...scan, confidence: 20, confidenceLabel: "High" }));
  assert.equal(weak.confidenceLabel, "Low");
  assert.equal(weak.needsRescan, true);
  assert.equal(parseScan(JSON.stringify({ ...scan, confidence: 80 })).confidenceLabel, "High");
});

test("malformed model output is rejected", () => {
  for (const bad of ["", "not json", "{}", JSON.stringify({ ...scan, module: "PetDex" }), JSON.stringify({ ...scan, confidence: 140 })]) {
    assert.throws(() => parseScan(bad));
  }
});

test("the curated list wins, other finds keep Gemini's estimate, and a blurry guess gets no rarity", () => {
  const orchid = { objectName: "Ghost orchid", module: "PlantDex" as const, confidence: 93, needsRescan: false, rarity: "common" as const, rarityReason: "Estimate." };
  assert.deepEqual([rate(orchid).rarity, rate(orchid).rarityVerified], ["rare", true]);
  assert.equal(rate({ ...orchid, objectName: "Titan arum (Amorphophallus titanum)" }).rarity, "rare");
  assert.equal(rate({ ...orchid, objectName: "The tomatoes", module: "FoodDex", rarity: "rare" }).rarity, "common");
  for (const miss of [{ confidence: 84 }, { module: "LearnDex" as const }, { objectName: "Toy ghost orchid" }]) {
    assert.deepEqual([rate({ ...orchid, ...miss }).rarity, rate({ ...orchid, ...miss }).rarityVerified], ["common", false]);
  }
  for (const vague of [{ confidence: 59 }, { needsRescan: true }]) assert.equal(rate({ ...orchid, ...vague }).rarity, "unknown");
});

test("Gemini can't mark its own rarity as checked, and bad stored rarity becomes unknown", () => {
  const claimed = parseScan(JSON.stringify({ ...scan, objectName: "Odd stone", rarity: "rare", rarityVerified: true }));
  assert.deepEqual([claimed.rarity, claimed.rarityVerified], ["rare", false]);
  assert.throws(() => parseScan(JSON.stringify({ ...scan, rarity: "mythic" })));
  for (const bad of [undefined, {}, { rarity: "mythic", rarityReason: "", rarityVerified: true }]) assert.equal(readRating(bad).rarity, "unknown");
});

test("a model recipe keeps its good parts, clamps wild numbers and rejects an empty result", () => {
  const ball = { shape: "ball", color: "#aa5522", at: [0, 9999, 0], size: [-50, 0, 40], turn: [0, 0, 0], points: [], round: 5, taper: 1, shiny: false, mirror: false };
  const recipe = parseRecipe(JSON.stringify({ parts: [ball, { ...ball, color: "url(x)" }, { ...ball, shape: "pyramid" }, { ...ball, shape: "lathe" }], faceY: 40, faceSize: 9 }));
  assert.equal(recipe.parts.length, 1);
  assert.deepEqual([recipe.parts[0].at, recipe.parts[0].size, recipe.parts[0].round, recipe.faceSize], [[0, 200, 0], [50, 1, 40], 1, 1.6]);
  assert.deepEqual(readRecipe(recipe), recipe);
  for (const bad of [null, { parts: [], faceY: 0, faceSize: 1 }]) assert.throws(() => readRecipe(bad));
});

test("the impact part is required, trimmed, and only keeps labels that fit the Dex", () => {
  assert.equal(parseScan(JSON.stringify(scan)).whyItMatters, "Sorting this bottle can make recycling easier.");
  const areas = (impactAreas: string[]) => parseScan(JSON.stringify({ ...scan, impactAreas })).impactAreas;
  assert.deepEqual(areas(["Plant care", "Reuse", "Reuse", "Responsible habits", "Waste and recycling"]), ["Reuse", "Responsible habits"]);
  assert.deepEqual(areas([]), ["Waste and recycling"]);
  for (const bad of [{ whyItMatters: " " }, { nextAction: undefined }, { impactAreas: ["Saves the planet"] }]) assert.throws(() => parseScan(JSON.stringify({ ...scan, ...bad })));
});

test("text about a plant always says what a photo can't confirm, once", () => {
  const why = (whyItMatters: string, module = "PlantDex") => parseScan(JSON.stringify({ ...scan, module, whyItMatters })).whyItMatters;
  assert.equal(why("Checking leaves early can help"), "Checking leaves early can help. One photo can't confirm a plant's health.");
  assert.equal(why("It may be thirsty. One photo cannot confirm the cause."), "It may be thirsty. One photo cannot confirm the cause.");
  assert.equal(why("It can be reused.", "EcoDex"), "It can be reused.");
});

test("there is a demo for every Dex, each with a complete impact part", () => {
  assert.equal(new Set(Object.values(DEMOS).map((d) => d.module)).size, 5);
  for (const demo of Object.values(DEMOS)) {
    const impact = impactSchema.parse(demo);
    assert.deepEqual(areasFor(demo.module, impact.impactAreas), impact.impactAreas);
    // A saved demo is matched to the guide again on load, and must not change then.
    assert.equal(entryFor(demo), demo.entry);
  }
});

test("the home page demos stay one common and one rare EcoDex card", () => {
  assert.deepEqual([DEMOS.can.module, DEMOS.can.rarity], ["EcoDex", "common"]);
  assert.deepEqual([DEMOS.moldavite.module, DEMOS.moldavite.rarity], ["EcoDex", "rare"]);
  for (const demo of Object.values(DEMOS)) assert.deepEqual(readRating(demo).rarity, demo.rarity);
});

test("XP counts actions, missions and each day's daily mission once", () => {
  assert.equal(totalXp([]), 0);
  // Pick a day whose daily mission is one EcoDex scan.
  const day = [1, 2, 3, 4, 5].map((d) => `2026-03-0${d}`).find((d) => dailyFor(d).id === "d-bin")!;
  const event = (key: string): DexEvent => ({ type: "scan", key, module: "EcoDex", day });
  assert.equal(totalXp([event("a")]), 10 + 20);
  // The third EcoDex scan also finishes "Sort it out" (40).
  assert.equal(totalXp([event("a"), event("b"), event("c")]), 30 + 20 + 40);
});

test("weeks start on Monday, and a weekly mission pays once", () => {
  assert.deepEqual(["2026-12-28", "2026-12-31", "2027-01-03", "2027-01-04"].map(weekOf), ["2026-12-28", "2026-12-28", "2026-12-28", "2027-01-04"]);
  // Find a week whose mission is saving five finds.
  const monday = ["2026-03-02", "2026-03-09", "2026-03-16", "2026-03-23"].find((d) => weeklyFor(d).id === "w-shelf")!;
  const saves = [1, 2, 3, 4, 5, 6].map((n): DexEvent => ({ type: "save", key: `k${n}`, module: "CivicDex", day: monday }));
  assert.equal(finished(saves.slice(0, 4)).some((f) => f.mission.id === "w-shelf"), false);
  assert.equal(finished(saves).filter((f) => f.mission.id === "w-shelf").length, 1);
  assert.equal(xpOf([...saves, { ...saves[0], type: "scan" }], "k1"), 25);
});

test("the guide has ten different entries per Dex, and a find only fills one of its own Dex", () => {
  assert.equal(new Set(CATALOGUE.map((e) => e.id)).size, 50);
  assert.deepEqual(completion([], "FoodDex"), { found: 0, total: 10 });
  const mug = { objectName: "Red coffee thing", module: "LearnDex" as const, needsRescan: false, entry: "mug" };
  assert.equal(entryFor(mug), "mug");
  for (const wrong of [{ module: "FoodDex" as const }, { entry: "spaceship" }, { needsRescan: true }]) assert.equal(entryFor({ ...mug, ...wrong }), undefined);
  assert.equal(entryFor({ objectName: "Bananas", module: "FoodDex", needsRescan: false }), "banana");
  assert.deepEqual(completion([{ entry: "mug" }, { entry: "mug" }, {}]), { found: 1, total: 50 });
  const parsed = parseScan(JSON.stringify(scan));
  assert.deepEqual([parsed.entry, parsed.about?.facts], ["plastic-bottle", ["It floats."]]);
});

test("levels change exactly at their thresholds", () => {
  assert.equal(levelOf(99).level, 1);
  assert.deepEqual([levelOf(100).level, levelOf(100).into, levelOf(100).size], [2, 0, 150]);
  assert.equal(levelOf(250).level, 3);
});

test("day keys use the local calendar and always map to a daily mission", () => {
  assert.equal(dayKey(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.ok(DAILY.includes(dailyFor("2026-12-30")));
});

test("a cartoon only appears for a name it really matches", () => {
  assert.equal(modelFor("Bananas"), "bananas");
  assert.equal(modelFor("Aluminum can"), "can");
  assert.equal(modelFor("Plastic water bottle (empty)"), "bottle");
  for (const name of ["Banana bread", "Can opener", "Trash can", "Box turtle", "Rose"]) assert.equal(modelFor(name), undefined);
});

test("severity is read as a whole word", () => {
  assert.equal(severityOf(["Estimated severity: low, beside a highway"]), "Low");
  assert.equal(severityOf(["Deep hole", "Estimated severity: high"]), "High");
  assert.equal(severityOf(["Estimated severity: moderate. Highly visible."]), "Moderate");
  assert.equal(severityOf([]), "Moderate");
});

test("a damaged stored find never costs the others", () => {
  const good = { id: "a", at: "2026-12-31T10:00:00.000Z", ...scan, photo: "data:x" };
  assert.deepEqual(usableFinds([good, null, { id: "bad" }]), [good]);
  assert.deepEqual(usableFinds([{ ...good, details: undefined }])[0].details, []);
});
