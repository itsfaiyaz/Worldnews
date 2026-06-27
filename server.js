import express from "express";
import Parser from "rss-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ProxyAgent, setGlobalDispatcher } from "undici";
import { CATEGORIES, FEEDS } from "./feeds.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Route outbound requests through a proxy if the environment provides one
// (corporate networks, sandboxes). Harmless when no proxy is configured.
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy;
if (PROXY) {
  setGlobalDispatcher(new ProxyAgent(PROXY));
  console.log(`[proxy] routing feed requests through ${PROXY}`);
}

const PORT = process.env.PORT || 3000;
// How often the server refreshes every feed from the source (ms).
const REFRESH_INTERVAL = Number(process.env.REFRESH_INTERVAL || 60_000);
// Max articles kept per fetch round; older items roll off as new ones arrive.
const MAX_ITEMS = Number(process.env.MAX_ITEMS || 600);

const parser = new Parser({
  timeout: 15_000,
  headers: { "User-Agent": "WorldNews/1.0 (+https://github.com)" },
  customFields: {
    item: [
      ["media:thumbnail", "mediaThumbnail", { keepArray: true }],
      ["media:content", "mediaContent", { keepArray: true }],
    ],
  },
});

// In-memory store of the latest aggregated articles, keyed by a stable id.
/** @type {Map<string, any>} */
const store = new Map();
let lastUpdated = null;

function makeId(item, feed) {
  const base = item.guid || item.link || `${feed.source}:${item.title}`;
  return Buffer.from(base).toString("base64url").slice(0, 64);
}

function cleanText(html = "") {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function pickLargest(arr) {
  // media:thumbnail / media:content can be arrays; choose the widest variant.
  const urls = (arr || [])
    .map((m) => m?.$ || m)
    .filter((m) => m?.url)
    .sort((a, b) => Number(b.width || 0) - Number(a.width || 0));
  return urls[0]?.url || null;
}

function extractImage(item) {
  if (item.enclosure?.url && /^image\//.test(item.enclosure.type || "image/")) {
    return item.enclosure.url;
  }
  const fromThumb = pickLargest(item.mediaThumbnail);
  if (fromThumb) return fromThumb;
  const fromContent = pickLargest(item.mediaContent);
  if (fromContent) return fromContent;
  const match = (item["content:encoded"] || item.content || "").match(
    /<img[^>]+src=["']([^"']+)["']/i
  );
  return match ? match[1] : null;
}

async function fetchFeed(feed) {
  try {
    // Fetch the XML ourselves (via global fetch, which honors the proxy
    // dispatcher above) then hand it to the parser, instead of letting
    // rss-parser make its own un-proxied request.
    const resp = await fetch(feed.url, {
      headers: { "User-Agent": "WorldNews/1.0 (+https://github.com)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const xml = await resp.text();
    const parsed = await parser.parseString(xml);
    let added = 0;
    for (const item of parsed.items || []) {
      const id = makeId(item, feed);
      if (store.has(id)) continue; // keep original firstSeen timestamp
      const published = item.isoDate || item.pubDate || null;
      store.set(id, {
        id,
        title: cleanText(item.title || "Untitled"),
        summary: cleanText(item.contentSnippet || item.content || "").slice(0, 280),
        link: item.link,
        source: feed.source,
        category: feed.category,
        image: extractImage(item),
        publishedAt: published ? new Date(published).toISOString() : null,
        firstSeen: new Date().toISOString(),
      });
      added++;
    }
    return { ok: true, source: feed.source, category: feed.category, added };
  } catch (err) {
    return { ok: false, source: feed.source, category: feed.category, error: err.message };
  }
}

function prune() {
  if (store.size <= MAX_ITEMS) return;
  const sorted = [...store.values()].sort(
    (a, b) => time(b) - time(a)
  );
  store.clear();
  for (const item of sorted.slice(0, MAX_ITEMS)) store.set(item.id, item);
}

function time(item) {
  return new Date(item.publishedAt || item.firstSeen).getTime();
}

async function refreshAll() {
  const results = await Promise.all(FEEDS.map(fetchFeed));
  prune();
  lastUpdated = new Date().toISOString();
  const added = results.reduce((n, r) => n + (r.added || 0), 0);
  const failed = results.filter((r) => !r.ok);
  console.log(
    `[refresh] ${new Date().toLocaleTimeString()} — ${added} new, ${store.size} total` +
      (failed.length ? `, ${failed.length} feed(s) failed` : "")
  );
}

// ---------- HTTP API ----------
const app = express();
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/categories", (_req, res) => {
  res.json({ categories: CATEGORIES });
});

app.get("/api/news", (req, res) => {
  const { category, q, limit = 60, since } = req.query;
  let items = [...store.values()];

  if (category && category !== "all") {
    items = items.filter((i) => i.category === category);
  }
  if (q) {
    const needle = String(q).toLowerCase();
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(needle) ||
        i.summary.toLowerCase().includes(needle) ||
        i.source.toLowerCase().includes(needle)
    );
  }
  if (since) {
    const t = new Date(since).getTime();
    items = items.filter((i) => time(i) > t);
  }

  items.sort((a, b) => time(b) - time(a));
  const sliced = items.slice(0, Math.min(Number(limit) || 60, 200));

  res.json({
    lastUpdated,
    total: items.length,
    items: sliced,
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", stored: store.size, lastUpdated });
});

app.listen(PORT, () => {
  console.log(`🌍  World News running at http://localhost:${PORT}`);
  refreshAll();
  setInterval(refreshAll, REFRESH_INTERVAL);
});
