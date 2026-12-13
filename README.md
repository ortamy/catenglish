<div align="center">

# Catenglish

**Learn English inside living 3D cat worlds — through spatial exploration, real-time AI chat, physics puzzles, and playable mini-games instead of rote word lists.**

[![Stack](https://img.shields.io/badge/stack-React%20%7C%20TypeScript%20%7C%20Vite%20%7C%20Three.js-111827?style=flat-square)](#tech-stack)
[![Deploy](https://img.shields.io/badge/deploy-Vercel%20%7C%20Cloud%20Run-0ea5e9?style=flat-square)](#live-demo)
[![Status](https://img.shields.io/badge/status-active%20development-10b981?style=flat-square)](#roadmap)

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

* **3D Grammar & Spatial Scenes:** Learn prepositions, tenses, sentence structure, and word nuances inside interactive 3D dioramas with `Slow-Mo` playback, replay controls, and collision-aware movement.
* **Talk with Cat (Cozy Lounge & Writing Practice):** Chat face-to-face with companion cats, track live thinking/typing indicators, get inline writing feedback and natural phrasing upgrades, take quick level-adapted checks, and switch between free, paid, or local AI model setups.
* **Kids ABC & First Words:** Playful early-learning scenes, phonics/audio cues, interactive word assembly, and expressive visual gags.
* **Physics Puzzles, Arcade Mode & Cat Town:** Hands-on spatial challenges, physics-driven interactions, 3D exploration, and minigames that reinforce meaning through action.
* **Click-to-Lookup Popovers & Audio:** Tap words in context for definitions, translations, speech playback, meow audio, and flashcard saving.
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

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/ortamy/catenglish.git
cd catenglish

# 2. Install dependencies
npm install

# 3. Run the development server
npm run dev
```
