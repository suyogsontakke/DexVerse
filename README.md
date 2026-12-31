<div align="center">
  <img src="public/icon.svg" alt="DEXVERSE logo" width="120" />
  <h1>DEXVERSE - The Real-World Field Guide</h1>
  <p>
    Point your camera at an everyday object or problem. DEXVERSE uses AI to say what it probably is, what to do next, and turns it into a collectible 3D card.
  </p>

  <p>
    <a href="https://dexverse-ai.vercel.app"><img src="https://img.shields.io/badge/Live%20demo-online-d92f35?style=flat-square" alt="Live demo"/></a>
    <a href="https://github.com/suyogsontakke/DexVerse/stargazers"><img src="https://img.shields.io/github/stars/suyogsontakke/DexVerse?style=flat-square" alt="Stars"/></a>
    <a href="https://github.com/suyogsontakke/DexVerse/forks"><img src="https://img.shields.io/github/forks/suyogsontakke/DexVerse?style=flat-square" alt="Forks"/></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT"/></a>
    <img src="https://img.shields.io/github/languages/top/suyogsontakke/DexVerse?style=flat-square&logo=typescript&logoColor=white&color=3178C6" alt="Top language: TypeScript"/>
    <img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=nextdotjs" alt="Next.js 16"/>
    <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square" alt="PRs welcome"/>
  </p>

  <strong>Live Demo: <a href="https://dexverse-ai.vercel.app">dexverse-ai.vercel.app</a></strong>
  <p>No account needed. Try a demo scan first.</p>
</div>

![DEXVERSE home page](docs/images/home.webp)

---

## 📖 Table of Contents

<details><summary>Table of Contents</summary>

* [🚀 About This Project](#-about-this-project)
* [📚 The Five Dexes](#-the-five-dexes)
* [✨ Key Features](#-key-features)
* [📸 Screenshots](#-screenshots)
* [🧱 Technologies Used](#-technologies-used)
* [🔗 System Architecture](#-system-architecture)
* [🧰 Getting Started](#-getting-started)
  * [📋 Prerequisites](#-prerequisites)
  * [📦 Installation](#-installation)
  * [💻 Run Locally](#-run-locally)
  * [🧪 Commands](#-commands)
* [🔒 Environment Variables](#-environment-variables)
* [🌍 Deployment](#-deployment)
* [🤝 Contributing](#-contributing)
* [📄 License](#-license)
* [💎 Acknowledgements](#-acknowledgements)

</details>

---

## 🚀 About This Project

We walk past hundreds of things every day without knowing what they are made of, how to throw them away, or who to tell when they are broken. **DEXVERSE** turns that into a game of discovery.

Take a photo of one object or issue. **Google Gemini** identifies it, the app files it under one of five Dexes, and you get a short list of next steps, a reason why it matters, and a card with its own little 3D character to keep.

Built by **Team Quantum Sparks** for VishwaNova 2.0.

---

## 📚 The Five Dexes

| Dex | What it covers | What you get | SDG |
| --- | --- | --- | --- |
| ♻️ **EcoDex** | Waste and materials | What it is made of and how to dispose of or reuse it | 12 |
| 🚧 **CivicDex** | Streets and shared places | A severity estimate and a report draft to send yourself | 11 |
| 🌿 **PlantDex** | Plants, indoors and out | Likely name, care tips and what a photo can't confirm | 15 |
| 🍅 **FoodDex** | Whatever is in your fridge | Storage tips and ideas for using it soon | 12.3 |
| 💡 **LearnDex** | Everyday objects | How it works, what it is for and a few short facts | 4 |

---

## ✨ Key Features

* **AI Photo Scan:** Use the camera, or upload, drop or paste a photo. Scanning starts by itself.
* **Honest Confidence:** Every result shows how sure the AI is. A weak scan asks for a better photo instead of guessing.
* **What to Do Next:** Clear steps, a safety note and a "Why this matters" box with one small thing to do now.
* **Collectible 3D Cards:** Gemini designs a parts list for each find and **Three.js** builds it into a cartoon you can spin.
* **My Dex:** A book with 50 everyday entries to fill, plus search, sorting and filters by Dex and rarity.
* **Rarity:** Common, uncommon, rare and legendary finds. Rarity is checked against a curated list or marked as an estimate.
* **XP, Levels and Badges:** Daily and weekly missions, field quests and seven badges.
* **Civic Reports:** Prepares a draft to copy or download. You check it and send it to your city yourself.
* **Six Demo Scans:** Try everything without a photo or an API key.
* **Private by Design:** No account. Finds stay in your browser, and location metadata is stripped from photos before they are sent.

---

## 📸 Screenshots

| Scan result | My Dex |
| --- | --- |
| ![Scan result for an aluminum can](docs/images/result.webp) | ![My Dex collection book](docs/images/dex.webp) |

![Daily, weekly and field missions](docs/images/missions.webp)

---

## 🧱 Technologies Used

<details><summary>This project utilizes the following technologies and services:</summary>

* [**Next.js 16**](https://nextjs.org/): App Router pages and the two server routes, `/api/scan` and `/api/model`.
* [**React 19**](https://react.dev/): The user interface.
* [**TypeScript**](https://www.typescriptlang.org/): Types across the app and server.
* [**Tailwind CSS 4**](https://tailwindcss.com/): Styling and responsive layout.
* [**Three.js**](https://threejs.org/): The 3D cartoons, drawn in a background worker so the page stays smooth.
* [**Google Gemini API**](https://ai.google.dev/): Identifies the photo and designs the 3D model, through the Google GenAI SDK.
* [**Zod**](https://zod.dev/): Checks every AI answer before it reaches the screen.
* [**Lucide**](https://lucide.dev/): Icons.
* [**Vercel**](https://vercel.com/): Hosting.

</details>

[![Technologies used](https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,threejs,vercel)](https://skillicons.dev)

---

## 🔗 System Architecture

```mermaid
flowchart LR
    A[Photo] --> B[Browser<br/>resize, strip metadata]
    B --> C["/api/scan<br/>rate limit"]
    C --> D[Google Gemini]
    D --> E[Zod check<br/>rarity and guide match]
    E --> F[Result card]
    F --> G["/api/model"]
    G --> H[Three.js cartoon]
    F --> I[(Browser storage<br/>finds, XP, missions)]
```

1. **Browser:** Resizes the photo and removes its metadata.
2. **Server:** Sends it to Gemini. The API key never reaches the browser.
3. **Check:** Validates the answer, matches it to the guide and sets the rarity.
4. **Card:** Shows the result, then asks for a 3D model to go with it.
5. **Storage:** Saves finds and progress in the browser. There is no database, and DEXVERSE does not store your photos on a server.

More detail for developers is in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

---

## 🧰 Getting Started

To get DEXVERSE running locally.

### 📋 Prerequisites

* [Node.js](https://nodejs.org/en/) 22 or newer
* [Git](https://git-scm.com/downloads)
* A [Gemini API key](https://aistudio.google.com/apikey), for live scans only. Demo scans work without one.

### 📦 Installation

1. **Clone the repo**

   ```bash
   git clone https://github.com/suyogsontakke/DexVerse.git
   ```

   ```bash
   cd DexVerse
   ```

2. **Install the packages**

   ```bash
   npm install
   ```

3. **Turn on live scans (optional):** copy `.env.example` to `.env.local` and fill in the values from [Environment Variables](#-environment-variables).

### 💻 Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

**Camera on a phone:** browsers only open the camera on `localhost` or HTTPS. Use the live site, or run `npx next dev --experimental-https` and open your computer's network address. Uploading a photo works either way.

### 🧪 Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and server |
| `npm test` | Tests for scans, rarity, saved finds, XP and levels |
| `npm run lint` and `npm run typecheck` | Code checks |

---

## 🔒 Environment Variables

| Variable | What it is |
| --- | --- |
| `GEMINI_API_KEY` | Your Gemini key. **Treat this as secret.** |
| `GEMINI_MODEL` | One or more Gemini models that accept images, separated by commas. If the first is busy or slow, the next one helps out. |
| `SITE_URL` | Only when you publish: the public address, so shared links can load their preview picture. Set it before you build. |

The key is only read on the server. Git ignores `.env.local`. Never add a `NEXT_PUBLIC_` prefix to the key, because that would send it to the browser.

---

## 🌍 Deployment

The app needs a host that runs Next.js, because the AI calls happen on the server. Static hosting such as GitHub Pages won't work.

**Vercel:** import this repository, add `GEMINI_API_KEY` and `GEMINI_MODEL` under Environment Variables, and deploy. `vercel.json` already holds the build settings. On the live project, every push to `main` updates the site.

---

## 🤝 Contributing

Contributions, issues and feature requests are welcome! Feel free to check the [issues page](https://github.com/suyogsontakke/DexVerse/issues).

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Run `npm test`, `npm run lint` and `npm run typecheck`
4. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
5. Push to the branch (`git push origin feature/AmazingFeature`)
6. Open a pull request

---

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for the full text.

---

## 💎 Acknowledgements

* [Google AI](https://ai.google.dev/)
* [Next.js](https://nextjs.org/) and [Vercel](https://vercel.com/)
* [Three.js](https://threejs.org/)
* [Tailwind CSS](https://tailwindcss.com/)
* [Lucide](https://lucide.dev/)
* [Shields.io](https://shields.io/) for badges
* [Skill Icons](https://skillicons.dev/)

<div align="center">
  <strong>Scan the World. Discover Everything. Make the World Better.</strong>
</div>
