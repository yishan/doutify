# Doutify Obsidian Design System

Single source of truth for visual language, tokens, motion, and accessibility across all Doutify surfaces:
- **Web App** (Next.js App Router at repo root)
- **Chrome Extension** (`apps/extension`)
- **Landing Page** (`apps/landing`)

## Color Palette (`@doutify/design-tokens/tokens.css`)

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| Canvas | `--background` / `--doutify-bg` | `#050505` | Page background, deep obsidian canvas |
| Surface 1 | `--surface` / `--doutify-surface` | `#0e0e0e` | Cards, panels, sidebar, header backdrop |
| Surface 2 | `--surface-2` / `--doutify-surface-2` | `#161616` | Hover states, elevated chips, inputs |
| Border Subtle | `--border-subtle` | `rgba(255, 255, 255, 0.08)` | Hairline dividers and card outlines |
| Border Hover | `--border-hover` | `rgba(255, 255, 255, 0.16)` | Interactive hover/focus containers |
| Text Primary | `--foreground` | `#e8e6e3` | Warm off-white primary copy |
| Text Secondary | `--text-dim` | `#a3a3a3` | Artist names, metadata labels |
| Text Muted | `--text-muted` | `#8e8e8e` | Captions, placeholders, timestamps (WCAG AA on `#050505`) |
| Accent | `--accent` | `#1db954` | Spotify action accent, active indicators |
| Accent Hover | `--accent-hover` | `#1ed760` | Focus rings, primary CTA hover |
| Accent Dim | `--accent-dim` | `#1aa34a` | Pressed accent states |
| Accent Glow | `--accent-glow` | `rgba(29, 185, 84, 0.15)` | Subtle ambient highlight |

## Typography

- **Display Serif**: `Instrument Serif`, Georgia, serif — editorial titles, album headings, hero statements.
- **UI Sans**: `Geist` (Web) / `DM Sans` + `Noto Sans SC` (Landing) / system-ui fallback — body copy, controls, navigation.
- **Monospace**: `Geist Mono`, `ui-monospace`, SFMono-Regular, Menlo, monospace — track numbers, durations (`tabular-nums`), UPC/EAN codes, keyboard hints.

## Motion & Accessibility

- **Easing**: `--ease-out-expo: cubic-bezier(0.22, 1, 0.36, 1)` for entrances and state transitions.
- **Restraint**: Respect `@media (prefers-reduced-motion: reduce)` globally across all surfaces.
- **Focus**: High-contrast `:focus-visible` outline (`2px solid var(--accent-hover)` with `2px` offset) and keyboard shortcuts (`⌘K` / `/`).
- **Touch**: `touch-action: manipulation` on interactive controls; minimum 40–44px touch targets where space permits.
