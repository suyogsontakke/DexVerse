# DEXVERSE notes for Claude

- The user is a student on Windows. Reply in simple Hinglish and explain steps they must do.
- Work in phases: 1 run, 2 real scans, 3 accuracy, 4 polish, 5 Vercel (ask before deploy), 6 submission. Stop after each and wait for "next".
- Never open or print `.env`. Never ask for the key in chat. Never put it in browser code or Git.
- No fake scan results, no invented numbers. README accuracy table gets only true results.
- No npm packages without the user's yes. Plain Node.js and plain browser JavaScript.
- Leaderboard, missions, city map and expiry alerts stay "Planned" until Phases 1 to 3 are done.
- Look: quiet dark navy with one teal accent. Teal glow in three steps: cards faint, buttons soft, scan frame strongest. No gradient text. Module icons keep their colours.

Run: `node server.mjs`. Test: `node --test`.
`lib/` is shared by `server.mjs` (laptop) and `api/` (Vercel). Module instructions are in `lib/modules.mjs`.
