<div align="center">

# Catenglish

**Learn English inside living 3D cat worlds — through spatial exploration, real-time AI chat, physics puzzles, and playable mini-games instead of rote word lists.**

[![Stack](https://img.shields.io/badge/stack-React%20%7C%20TypeScript%20%7C%20Vite%20%7C%20Three.js-111827?style=flat-square)](#tech-stack)
[![Deploy](https://img.shields.io/badge/deploy-Cloud%20Run%20(main%20only)-0ea5e9?style=flat-square)](#getting-started)
[![Status](https://img.shields.io/badge/status-active%20development-10b981?style=flat-square)](#getting-started)

<p align="center">
  <img src="./preview.png" alt="Catenglish 3D scene and interface preview" width="100%" />
</p>

</div>

<!-- INSERT YOUR HERO IMAGE HERE -->
<!-- Example:
<p align="center">
  <img src="./docs/hero-preview.png" alt="Catenglish 3D scene and interactive English learning interface" width="100%" />
</p>
-->

## Why Catenglish

Most language apps trap you in static flashcards and multiple-choice repetition. **Catenglish** turns grammar, prepositions, vocabulary, and conversation into physical, visual, and interactive moments inside 3D cat environments—complete with slow-motion physics, character personas, word popovers, and a conversational lounge.

---

## Core Features

* **3D Grammar, Lessons & Word Anatomy (`Dictionary`):** Learn prepositions, tenses, sentence structure, and word roots inside interactive 3D dioramas with `Slow-Mo` playback, replay controls, and `i+1` word breakdown cards.
* **Meowland & Meowhub (3D Open World & Speaking Clubs):** Explore 7 interconnected biomes + Lighthouse Port Archipelago in **Meowland**, or join co-op 3D Speaking Club rooms in **Meowhub** with live AI co-hosts.
* **PurrChat, Tinkerdeny & Sleuthpawy:** Chat with an AI cat tutor in **PurrChat**, experiment with verbs, spatial arcade & physics puzzles in **Tinkerdeny**, and decode prefixes/roots in **Sleuthpawy**.
* **Meowbloxy, Meowscreeny & Meowclawy:** Play A–Z 3D letter cubes in **Meowbloxy**, watch 3D mini-series with tappable subtitles in **Meowscreeny**, and challenge speed rounds in **Meowclawy**.
* **Click-to-Lookup Popovers & Audio:** Tap words in context for definitions, translations, neural TTS playback, meow audio, and flashcard saving to your **Vocab Deck**.
* **Outfit Shop & TRON Storefront:** Customize cats and scenes with outfits, trails, auras, and drops—including a crypto storefront flow on `TRON` (`USDT TRC-20` / `TRX`).

---

## Tech Stack

* **Frontend & UI:** React, TypeScript, Vite, Tailwind CSS
* **3D & Visualization:** Three.js, D3.js
* **Quality & Testing:** Automated unit and collision test suites + TypeScript strict checking + production Vite builds

---

## Engineering & Architecture Docs

* [`AGENTS.md`](./AGENTS.md) — Persistent repository rules for pre-flight audits, anchored physical entities, cat animations, Three.js performance, and doc-sync checks.
* [`docs/MEOWLAND_PHYSICS.md`](./docs/MEOWLAND_PHYSICS.md) — *Meowland* terrain elevation, single-source biome colliders (*Pine Peaks*, *Emerald Cove*, placed props), and bidirectional social interaction animations.
* [`docs/ARCHITECTURE_AND_PRELAUNCH.md`](./docs/ARCHITECTURE_AND_PRELAUNCH.md) — Bundle splitting, lazy dataset architecture, neural TTS fallback resilience, and release verification commands.
* [`docs/MONETIZATION_EXPERIMENT_01.md`](./docs/MONETIZATION_EXPERIMENT_01.md) — Adult-only learning-first offer experiment, evidence and measurement contract (no live change).

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/ortamy/catenglish.git
cd catenglish

# 2. Install dependencies
npm install

# 3. Configure the three required server-only Supabase values from .env.example
# Use a dedicated authorized test project; do not test accounts against production.
# 4. Run the development server
npm run dev
```


Account registration, login, sessions, progress, economy and Studio use the
single dedicated Supabase database. The server fails before listening if its
approved project configuration is missing, mismatched or unreachable. See
[database and release notes](docs/CATENGLISH_DATABASE_STUDIO.md). No database
is reset on startup. For UI-only local development without an account store,
use `npx vite --host 127.0.0.1`; server APIs will be unavailable and guest
progress remains device-local. The test suite uses isolated fixtures, never
production credentials.
