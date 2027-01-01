# Doutify — Music Album Explorer

> **English** | [简体中文](./README.zh-CN.md)

<p align="center">
  <img src="./doutify.webp" alt="Doutify logo" width="256" />
</p>

Doutify is a music album exploration platform designed to make it quick and easy to look up album information — especially when you are adding a new music album entry on [Douban Music](https://music.douban.com/). All album metadata is powered by the [Spotify Web API](https://developer.spotify.com/documentation/web-api), fetched server-side and proxied through Next.js API routes.

## ✨ Features

- 🔍 **Smart Search & Direct Link Jump** — Debounced live search with album type filters (`All` / `Albums` / `Singles & EPs`), release date sorting, pagination (10 results per page), `⌘K` / `/` search shortcuts, and instant Spotify album URL / URI detection (`open.spotify.com/album/...` or `spotify:album:...`).
- 💿 **Album Details & Archival Metadata** — View complete album metadata: high-resolution cover art, artists, record label, release date, multi-disc track grouping, explicit markers, UPC / EAN barcodes, copyrights, and Spotify links.
- 📋 **Copy, Download & Douban Workflow** — One-click `Copy All Info`, `Copy Tracklist`, `Copy Timed List`, individual metadata chips, per-track title copy, direct cover art download, and `Search Douban` / `Add to Douban` shortcuts.
- 🎧 **Album & Per-Track Audio Preview** — Play either the full album or any individual track inline via Spotify embeds.
- 🆕 **Daily New Releases & Curated Playlist** — Fresh releases aggregated daily (24h revalidation) from Spotify `tag:new` album search combined with a live curated Spotify playlist (`playlist_cache.json` fallback), filterable on [/new](./app/new/page.tsx) and [/discover](./app/discover/page.tsx).
- ★ **Saved Crate & Recently Viewed** — Bookmark albums into a persistent local Saved Crate and revisit up to 5 recently inspected albums right from the homepage.
- 🎨 **Obsidian Editorial UI** — Minimalist `#050505` dark interface built with [Tailwind CSS](https://tailwindcss.com/) and `Instrument Serif` + `Geist` + `Geist Mono` typography.

## 🛠 Tech Stack

| Layer      | Technology |
| ---------- | ---------- |
| Framework  | [Next.js 16](https://nextjs.org/) (App Router) |
| UI Library | [React 19](https://react.dev/) |
| Language   | [TypeScript](https://www.typescriptlang.org/) |
| Styling    | [Tailwind CSS 4](https://tailwindcss.com/) + [@tailwindcss/typography](https://github.com/tailwindlabs/tailwindcss-typography) |
| Data Source| [Spotify Web API](https://developer.spotify.com/documentation/web-api) (Client Credentials Flow) |
| Markdown   | [react-markdown](https://github.com/remarkjs/react-markdown) |
| Hosting    | [Vercel](https://vercel.com/) with [Analytics](https://vercel.com/docs/analytics) & [Speed Insights](https://vercel.com/docs/speed-insights) |

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18.18+ (or the version required by your Next.js release)
- A free [Spotify Developer](https://developer.spotify.com/dashboard) app (Client Credentials flow only — no user authorization needed)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create a Spotify app and copy your credentials
#    (Dashboard → Your app → Settings → Client ID / Client Secret)

# 3. Configure environment variables
cp .env.local.example .env.local   # or create .env.local
```

`.env.local`:

```env
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
```

### Run locally

```bash
npm run dev           # start the Next.js web app at http://localhost:3000
npm run build         # build the Next.js web app
npm run lint          # lint the web app
npm test              # run unit tests for @doutify/core and extension cache

# Monorepo workspace commands
npm run ext:dev       # run Chrome extension dev server
npm run ext:build     # build Chrome extension (apps/extension/dist)
npm run ext:lint      # lint Chrome extension (ESLint v9)
npm run ext:zip       # package Chrome extension zip
npm run landing:dev   # preview landing page at http://localhost:4173
npm run landing:build # build static landing page (apps/landing/dist)
npm run lint:all      # lint web + extension
npm run build:all     # build web + extension + landing
```

## 🗂 Monorepo Structure

```
doutify/                        # Unified Doutify Monorepo (npm workspaces)
├── DESIGN.md                   # Obsidian Design System specification
├── packages/
│   ├── design-tokens/          # @doutify/design-tokens (shared CSS variables, motion, a11y)
│   └── core/                   # @doutify/core (Spotify URL/URI parser, UPC/EAN, tracklist formatters, retry fetch + unit tests)
├── apps/
│   ├── extension/              # @doutify/extension (Chrome Extension v0.4 for Douban Music)
│   └── landing/                # @doutify/landing (Bilingual Obsidian product landing page)
├── app/                        # Main Next.js 16 Web App (App Router + API routes)
│   ├── page.tsx                # Home: live search, link detector, Saved Crate, Recently Viewed, New Releases
│   ├── not-found.tsx           # Editorial 404 page
│   ├── album/[id]/
│   │   ├── page.tsx            # Server Component with generateMetadata + SSR album fetch
│   │   ├── AlbumDetailClient.tsx # Interactive archival tools, track preview & Douban shortcuts
│   │   └── loading.tsx         # Album detail loading skeleton
│   ├── new/
│   │   ├── page.tsx            # Daily New Releases page with type filters
│   │   └── loading.tsx         # New releases loading skeleton
│   ├── discover/
│   │   ├── page.tsx            # Curated playlist page (ISR, 24h revalidate)
│   │   ├── DiscoverClient.tsx  # Filterable playlist table UI
│   │   ├── loading.tsx         # Playlist loading skeleton
│   │   └── playlist_cache.json # Slimmed (~39KB) local fallback cache of playlist data
│   ├── privacy/page.tsx        # Privacy policy page (renders PRIVACY_POLICY.md)
│   ├── components/             # AlbumCard, Header, Footer, FadeImage, NewReleases
│   └── api/spotify/            # Server-side proxy to the Spotify Web API
├── lib/
│   ├── spotify.ts              # Spotify Client Credentials cache, fetchAlbumWithTracks & retry wrapper
│   ├── recentAlbums.ts         # LocalStorage Recently Viewed shelf helpers
│   └── savedAlbums.ts          # LocalStorage Saved Crate helpers
└── PRIVACY_POLICY.md           # Source of the privacy policy page
```

## 🔌 API Routes

All routes proxy to the [Spotify Web API](https://developer.spotify.com/documentation/web-api) server-side so credentials never leak to the client.

| Route | Description |
| ----- | ----------- |
| `GET /api/spotify/search?q=&type=&limit=&offset=` | Search albums & artists (clamped to Development Mode limits) |
| `GET /api/spotify/album/[id]` | Album details with multi-page track pagination (>50 tracks supported) |
| `GET /api/spotify/artist/[id]/albums` | Latest releases by an artist (top 6) |
| `GET /api/spotify/playlist/[id]` | Spotify playlist details |
| `GET /api/spotify/new-releases` | Daily refreshed hybrid feed (`tag:new` album search + live playlist, with `/browse/new-releases` and local cache fallbacks) |

## ☁️ Deployment

The project is ready to deploy on [Vercel](https://vercel.com/):

```bash
vercel
```

Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` as environment variables in your Vercel project settings. [Vercel Analytics](https://vercel.com/docs/analytics) and [Speed Insights](https://vercel.com/docs/speed-insights) are already wired up in [`app/layout.tsx`](./app/layout.tsx).

## 🔒 Privacy

We take privacy seriously — no personal data is collected or stored. See the [Privacy Policy](./PRIVACY_POLICY.md) or the rendered `app/privacy/page.tsx` page for details.

## 🤝 Related

- [Chinese README](./README.zh-CN.md) (简体中文)
- [Spotify Web API Documentation](https://developer.spotify.com/documentation/web-api)
- [Douban Music](https://music.douban.com/)
