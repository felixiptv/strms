# Streamr Clone

A faithful clone of streamr.pages.dev — built for Cloudflare Pages.

## Quick Start

### 1. Get a free TMDB API Key
https://www.themoviedb.org/settings/api → Create account → Request API key (v3)

### 2. Add your key
Open `app.js`, line 9:
```js
KEY: "YOUR_TMDB_API_KEY",   // ← replace this
```

### 3. Deploy to Cloudflare Pages
1. Push this folder to GitHub
2. Go to https://pages.cloudflare.com → New project → Connect GitHub
3. Settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Output directory: `/`
4. Save & Deploy ✅

## Pages
- **Home** — Hero carousel + Trending, Movies, TV, Top Rated rows
- **Movies** — Genre filter + Now Playing, Popular, Top Rated, Upcoming
- **TV Shows** — Genre filter + Airing Today, On The Air, Popular, Top Rated
- **Anime** — Trending anime + Popular series + Anime movies
- **Search** — Full-text search across all content types

## Watch Player
- 3 embed sources: VidSrc, 2Embed, EmbedSu (switchable)
- TV season/episode selector with episode names from TMDB
- "More Like This" related content row
- Full cast, genres, runtime, match % info

## APIs
| | Key needed | Cost |
|---|---|---|
| TMDB | ✅ Yes | Free |
| VidSrc / 2Embed / EmbedSu | ❌ No | Free |

## Files
```
streamr-clone/
├── index.html   ← single-page shell
├── style.css    ← all styles
├── app.js       ← ⚠️ add your TMDB key here
├── _headers     ← Cloudflare security headers
└── README.md
```
