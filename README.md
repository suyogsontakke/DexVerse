# DEXVERSE: The Real-World Pokédex

Team Quantum Sparks, VishwaNova 2.0

Scan a real object. DEXVERSE identifies it, picks the right module, and gives facts and next steps.

| Module | For |
| --- | --- |
| EcoDex | Waste and recycling |
| CivicDex | Potholes and city issues |
| PlantDex | Plant ID and care |
| FoodDex | Expiry dates and food waste |
| LearnDex | Daily objects |

## Run it on Windows

Needs Node.js 20.12 or newer. There are no packages to install.

Easy way: double-click `START.bat`. It asks for the key the first time, then opens the app.

By hand:

1. Copy `.env.example` to a new file named `.env`.
2. Get a key from https://aistudio.google.com/apikey and paste it after `GEMINI_API_KEY=` in `.env`.
3. Run `node server.mjs` and open http://localhost:3000
4. Run the tests with `node --test`

Never commit `.env` or share the key.

## How a scan works

1. **Browser** (`public/scan.js`) takes the photo, makes it smaller and sends it to our server.
2. **Vision Agent** (`lib/agents.mjs`) asks Gemini what the object is.
3. **Router Agent** (`lib/agents.mjs`) picks the module with plain rules, no AI.
4. **Module Agent** (`lib/agents.mjs` + `lib/modules.mjs`) asks Gemini for facts and steps with that module's instructions.
5. **FoodDex dates** (`lib/expiry.mjs`): AI reads the printed date, normal code counts the days.

If the main Gemini model is busy, two backup models are tried. If they fail too, the user sees an error. There are no fake results.

Discoveries, XP and badges are saved only in the user's browser (`public/store.js`). Scanned photos are sent to Google Gemini.

## Accuracy on real photos

Goal: 10 real photos per module. Only true results go here.

| Module | Photos tested | Right object | Right module | Notes |
| --- | --- | --- | --- | --- |
| EcoDex | 0 / 10 | Not tested yet | Not tested yet | |
| CivicDex | 0 / 10 | Not tested yet | Not tested yet | |
| PlantDex | 0 / 10 | Not tested yet | Not tested yet | |
| FoodDex | 0 / 10 | Not tested yet | Not tested yet | |
| LearnDex | 0 / 10 | Not tested yet | Not tested yet | |

## Planned (not built)

Leaderboard, missions, city issue map, expiry alerts.

## Put it online (Vercel)

1. Put these files in a private GitHub repository. Never upload `.env`.
2. On vercel.com choose Add New, Project, and import the repository.
3. Before Deploy, add the environment variable `GEMINI_API_KEY`.
4. Open `/api/health` on your new link. It should say `"keyConfigured": true`.
