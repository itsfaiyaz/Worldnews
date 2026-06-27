// Curated, free RSS feeds from reputable global news sources.
// Grouped by category. No API key required — these are public RSS endpoints.
// Add or remove sources here to customize your news mix.

export const CATEGORIES = [
  "world",
  "business",
  "technology",
  "science",
  "health",
  "sports",
  "entertainment",
];

export const FEEDS = [
  // ---------- WORLD ----------
  { category: "world", source: "BBC", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { category: "world", source: "The Guardian", url: "https://www.theguardian.com/world/rss" },
  { category: "world", source: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { category: "world", source: "NPR", url: "https://feeds.npr.org/1004/rss.xml" },

  // ---------- BUSINESS ----------
  { category: "business", source: "BBC", url: "https://feeds.bbci.co.uk/news/business/rss.xml" },
  { category: "business", source: "The Guardian", url: "https://www.theguardian.com/uk/business/rss" },
  { category: "business", source: "NPR", url: "https://feeds.npr.org/1006/rss.xml" },

  // ---------- TECHNOLOGY ----------
  { category: "technology", source: "BBC", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
  { category: "technology", source: "The Guardian", url: "https://www.theguardian.com/uk/technology/rss" },
  { category: "technology", source: "NPR", url: "https://feeds.npr.org/1019/rss.xml" },

  // ---------- SCIENCE ----------
  { category: "science", source: "BBC", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml" },
  { category: "science", source: "The Guardian", url: "https://www.theguardian.com/science/rss" },
  { category: "science", source: "NPR", url: "https://feeds.npr.org/1007/rss.xml" },

  // ---------- HEALTH ----------
  { category: "health", source: "BBC", url: "https://feeds.bbci.co.uk/news/health/rss.xml" },
  { category: "health", source: "NPR", url: "https://feeds.npr.org/1128/rss.xml" },

  // ---------- SPORTS ----------
  { category: "sports", source: "BBC", url: "https://feeds.bbci.co.uk/sport/rss.xml" },
  { category: "sports", source: "The Guardian", url: "https://www.theguardian.com/uk/sport/rss" },

  // ---------- ENTERTAINMENT ----------
  { category: "entertainment", source: "BBC", url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml" },
  { category: "entertainment", source: "The Guardian", url: "https://www.theguardian.com/uk/culture/rss" },
];
