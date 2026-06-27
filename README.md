# 🌍 World News — Live

A realtime global news website. It pulls the **latest news from around the world**,
groups it by **category**, sorts it **newest-first**, and refreshes **live** so you
see breaking stories the moment they land — you "know it first."

No paid API keys needed. It aggregates **public RSS feeds** from trusted global
outlets (BBC, The Guardian, Al Jazeera, NPR).

## Features

- 🔴 **Live updates** — the browser polls every few seconds; new stories get a `NEW` badge.
- 🗂️ **Categories** — World, Business, Technology, Science, Health, Sports, Entertainment.
- 🔎 **Search** across every headline and source.
- 📰 **News ticker** of the freshest headlines scrolling across the top.
- ⏱️ **Live timestamps** ("2 min ago") that update every second.
- 🌐 **Multi-source** — de-duplicated and merged from many outlets.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

## How it works

```
RSS sources ──▶ server.js (fetch + parse + merge + cache)
                     │
                     ├── GET /api/news?category=&q=&since=
                     ├── GET /api/categories
                     └── GET /api/health
                     │
public/ (browser) ──▶ polls /api/news every 8s and renders the live feed
```

- The **server** refreshes every feed every 60s (configurable) and keeps the
  latest articles in memory, remembering when it first saw each one.
- The **browser** asks the server for news every 8s and highlights anything new.

## Configure

Edit **`feeds.js`** to add/remove sources or categories — just drop in any RSS URL.

Environment variables:

| Variable           | Default | Meaning                                   |
| ------------------ | ------- | ----------------------------------------- |
| `PORT`             | `3000`  | Port the site runs on                     |
| `REFRESH_INTERVAL` | `60000` | How often (ms) the server re-fetches feeds|
| `MAX_ITEMS`        | `600`   | Max articles kept in memory               |

## Notes

- Articles come from the sources' public RSS feeds and link back to the original
  outlet — this is an aggregator/reader, not a content host.
- "Realtime" is as fast as the sources publish; truly per-second updates depend on
  how often each outlet posts. The UI is built to surface new items instantly.
