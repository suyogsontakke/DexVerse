# DEXVERSE

Scan the world. Discover something rare.

A field guide for everyday problems. Photograph an object or issue and DEXVERSE says what it probably is, files it under one of five Dexes (EcoDex, CivicDex, PlantDex, FoodDex, LearnDex), gives the next few steps, and turns it into a collectible card.

Built with Next.js, TypeScript, Tailwind CSS, Three.js and the Google GenAI SDK.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Demo scans work straight away. Live scans need a Gemini key, see below.

## Turn on scanning

Copy `.env.example` to `.env.local`, then set both values and restart:

| Variable | What it is |
| --- | --- |
| `GEMINI_API_KEY` | Your key from https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | One or more Gemini models that accept images, separated by commas. If the first is busy or slow, the next one helps out. |
| `SITE_URL` | Only when you publish: the public address, such as `https://example.com`, so shared links can load their preview picture. Set it before you build. |

The key is only read in `src/lib/gemini.ts`, on the server. That file is marked `server-only`, so the build fails if browser code ever imports it. `.env.local` is ignored by Git. Never add a `NEXT_PUBLIC_` prefix to it.

## Try the camera on a phone

Browsers only open the camera on `localhost` or HTTPS. Deploy the app to an HTTPS host, or run `npx next dev --experimental-https` and open your computer's network address. Over plain HTTP, "Upload a photo" still works, and most phones offer their camera there.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and server |
| `npm test` | Tests for scan and model parsing, rarity, demos, XP and levels |
| `npm run lint` and `npm run typecheck` | Code checks |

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

Scans and models are each limited to 10 per minute per address, counted in memory. Use a shared store for this if you deploy publicly.
