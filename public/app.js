// World News — live frontend.
// Polls the server every few seconds, renders newest-first, and flags
// freshly arrived stories so you literally see breaking news land.

const POLL_INTERVAL = 8_000; // how often the browser asks the server for news
const NEW_WINDOW = 90_000; // a story counts as "NEW" for 90s after we first see it

const state = {
  category: "all",
  query: "",
  seen: new Set(), // ids we've already rendered
  firstLoad: true,
};

const els = {
  tabs: document.getElementById("tabs"),
  feed: document.getElementById("feed"),
  search: document.getElementById("search"),
  empty: document.getElementById("empty"),
  count: document.getElementById("count"),
  updatedAt: document.getElementById("updatedAt"),
  ticker: document.getElementById("tickerTrack"),
};

// ---------- Helpers ----------
function timeAgo(iso) {
  if (!iso) return "";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function escapeHtml(str = "") {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Tabs ----------
async function buildTabs() {
  const res = await fetch("/api/categories");
  const { categories } = await res.json();
  const all = ["all", ...categories];
  els.tabs.innerHTML = all
    .map(
      (c) =>
        `<button class="tab ${c === "all" ? "active" : ""}" data-cat="${c}">${c}</button>`
    )
    .join("");
  els.tabs.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      els.tabs.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.category = btn.dataset.cat;
      state.firstLoad = true;
      load();
    });
  });
}

// ---------- Rendering ----------
function cardHtml(item) {
  const isNew =
    !state.firstLoad &&
    Date.now() - new Date(item.firstSeen).getTime() < NEW_WINDOW;
  const img = item.image
    ? `<img class="thumb" src="${escapeHtml(item.image)}" alt="" loading="lazy"
         onerror="this.style.display='none'" />`
    : "";
  return `
    <a class="card ${isNew ? "is-new" : ""}" href="${escapeHtml(item.link)}"
       target="_blank" rel="noopener" data-id="${item.id}">
      ${img}
      <div class="card-body">
        <div class="card-meta">
          <span class="chip">${escapeHtml(item.category)}</span>
          <span class="source">${escapeHtml(item.source)}</span>
          ${isNew ? '<span class="new-badge">NEW</span>' : ""}
        </div>
        <h2>${escapeHtml(item.title)}</h2>
        ${item.summary ? `<p class="summary">${escapeHtml(item.summary)}</p>` : ""}
        <span class="time" data-time="${item.publishedAt || item.firstSeen}">
          ${timeAgo(item.publishedAt || item.firstSeen)}
        </span>
      </div>
    </a>`;
}

function render(items) {
  if (!items.length) {
    els.feed.innerHTML = "";
    els.empty.classList.remove("hidden");
  } else {
    els.empty.classList.add("hidden");
    els.feed.innerHTML = items.map(cardHtml).join("");
  }
  items.forEach((i) => state.seen.add(i.id));
  state.firstLoad = false;
}

function updateTicker(items) {
  els.ticker.innerHTML = items
    .slice(0, 15)
    .map(
      (i) =>
        `<span class="ticker-item"><b>${escapeHtml(i.source)}</b>${escapeHtml(
          i.title
        )}</span>`
    )
    .join("");
}

// keep relative timestamps fresh without re-fetching
function tickTimes() {
  document.querySelectorAll(".time").forEach((el) => {
    el.textContent = timeAgo(el.dataset.time);
  });
}

// ---------- Load ----------
async function load() {
  const params = new URLSearchParams({ limit: "80" });
  if (state.category !== "all") params.set("category", state.category);
  if (state.query) params.set("q", state.query);

  try {
    const res = await fetch(`/api/news?${params}`);
    const data = await res.json();
    render(data.items);
    updateTicker(data.items);
    els.count.textContent = `${data.total} stories in view`;
    if (data.lastUpdated) {
      els.updatedAt.textContent = `· updated ${timeAgo(data.lastUpdated)}`;
    }
  } catch (err) {
    console.error("Failed to load news", err);
  }
}

// ---------- Search (debounced) ----------
let searchTimer;
els.search.addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = e.target.value.trim();
    state.firstLoad = true;
    load();
  }, 300);
});

// ---------- Boot ----------
buildTabs();
load();
setInterval(load, POLL_INTERVAL);
setInterval(tickTimes, 1_000);
