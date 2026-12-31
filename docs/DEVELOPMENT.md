# How DEXVERSE works inside

Notes for anyone changing the code. To set up and run the app, see the [README](../README.md).

## Try the cards without a key

Open **Scan** and pick one under "Try a demo scan":

- **Aluminum can** (EcoDex), **Pothole** (CivicDex), **Golden pothos** (PlantDex), **Tomatoes** (FoodDex) and **Moka pot** (LearnDex) give a standard card.
- **Moldavite specimen** gives a full-art rare card.

All of them are labelled "Demo result" and end with a "Why this matters" box. Save one to see it in My Dex. The results are fixed in `src/lib/demos.ts`. Each demo pays XP once. To see the XP and badge messages again, use Profile, then "Reset progress".

## How rarity works

Every clear scan gets a rarity. `src/lib/rarity.ts` first compares the name with a short curated list. A match needs at least 85% identification confidence, the right Dex and the exact name, and is shown as "checked against our list". Everything else keeps Gemini's estimate of how often people come across that kind of object, shown as "estimated by Gemini". Below 60% confidence the card says "Rarity unknown". The Rare Eye badge only counts checked finds. A photo never proves value or authenticity.

Scan results carry `rarity`, `rarityReason` and `rarityVerified`. Missing or damaged values are read as "unknown".

## The guide

`src/lib/catalogue.ts` lists 50 everyday things, ten per Dex. They are the "Not found" entries in My Dex, and "complete" means all 50. Gemini picks the matching entry during a scan, and the server only accepts one from the same Dex. Everything else is saved as an extra find. To add an entry, add it to the list and give it a shape in `src/components/silhouette.tsx`.

A scan also returns facts, materials, uses and similar (`about` in `scan-schema.ts`). Finds saved before that don't have it, and their page leaves those parts out.

Every scan also returns `whyItMatters`, `impactAreas` and `nextAction` for the "Why this matters" box. The allowed labels per Dex are in `scan-schema.ts`, and the server drops any that don't fit the Dex. Older finds don't have these fields, so their page has no box.

## The look

Colours, fonts and the device parts (`.device`, `.lcd`, `.quest`, `.book`, `.btn`) are in `src/app/globals.css`. The pixel font is hard to read in small sizes and its digits look alike, so use it only for short status words.

## The 3D cartoons

After a scan, `/api/model` asks Gemini for a parts list: shapes, sizes, positions and colours. `src/lib/recipe.ts` checks and limits it, and `src/lib/sculpt.ts` builds it in the browser. It usually takes 5 to 10 seconds. Results vary, so every find has a "Make it again" button. The parts list is saved with the find.

`src/lib/cast.ts` holds the hand-made models for the home page, and `toon.ts` gives them all the ink outline and flat shading. `src/lib/models.ts` picks a hand-made one for an older find whose name matches exactly. The pictures in `public/models` are stills of the hand-made models. If you change one, replace its still too.

All 3D runs in a background worker (`stage.worker.ts`), so drawing never holds up scrolling or touch. `studio.ts` is the page's side of it, and does the work on the page itself where a browser has no 3D in workers. The worker keeps one engine for the whole visit, and `fuse` in `toon.ts` melts each model into a few meshes, because phones slow down with the number of meshes. Only one model per page moves. The others are still pictures that bounce with CSS.

## Good to know

- XP, levels, missions and badges are calculated from your own actions.
- CivicDex prepares a draft to copy or download. It doesn't submit anything to a city.

## Data

Finds and progress live in this browser's local storage under the key `dexverse`. Photos are resized and stripped of metadata in the browser, sent through the server to Gemini, and not stored by DEXVERSE. A small copy is kept on the device only if you tick the box when saving. Location is only requested from the CivicDex report form.

Scans and models are each limited to 10 per minute per address, and to 60 per minute for all visitors together. Both are counted in memory, per server process. Use a shared store for this if the site gets busy.
