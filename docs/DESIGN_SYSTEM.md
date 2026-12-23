# Catenglish Design System (`docs/DESIGN_SYSTEM.md`)

This document defines the canonical design tokens, typography hierarchy, component contracts, and spatial layout rules for **Catenglish**.

---

## 1. Core Principles & Design Tokens

### A. Color Tokens (60-30-10 Rule)
- **60% Dominant Canvas:** `#f8faf9` (Light) / `var(--surface-canvas)` (`#0b0d10` in Dark mode).
- **30% Structural Surfaces:** `#ffffff` / `var(--surface-card)` (Light) and `var(--surface-subtle)` / `var(--surface-muted)` (Dark) with hairline borders (`1px solid var(--border-hairline)`).
- **10% Accent Budget:** Emerald (`#059669` / `#10B981` / `#6ED3A7`) reserved strictly for primary CTAs, active states, and key interactive affordances.

### B. Typography & Font Families
- **Display / Brand / Hero:** `Outfit`, `Plus Jakarta Sans`, `Bricolage Grotesque` (Geometric neo-grotesque sans).
- **Body Prose:** `Plus Jakarta Sans`, `DM Sans`, `Manrope` (High legibility, line-height `1.5`–`1.7`).
- **Data & Telemetry:** `JetBrains Mono` / `font-mono tabular-nums` for streaks, XP, coins, and timers.

### C. Component Height & Spacing Contract
- **Top Bar / Header Pills & Buttons:** Uniform fixed height (`h-9` on mobile / `h-10` on desktop; `36px`–`40px`), `inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border`.
- **Card Radius:** `rounded-2xl` for primary containers, `rounded-xl` for interactive items and inputs.
- **Inner Padding:** Container outer padding $\ge$ inner padding (minimum `16px`).

---

## 2. Interactive Component Showcase (`DesignSystemView.tsx`)
- Accessible via the "Design System" link under **Support** in `SiteFooter.tsx`.
- Renders live samples of typography, buttons, header pills, color swatches, and 3D card components directly from the application's active CSS and TypeScript tokens.
