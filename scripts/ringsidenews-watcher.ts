// ── Third-source watcher: Ringside News (ringsidenews.com) ───────────────
// Same design as wrestlinginc-watcher.ts: parse the source's public RSS
// feed into a WordPress-post-shaped object and hand it to the existing,
// already-tested processPost() pipeline (spoiler shield, AI title crafting,
// sanitizer, image handling, cross-source duplicate check all reused
// as-is — see wrestlinginc-watcher.ts for how each of those works).
import fs from "fs";
import path from "path";
import { newsBotsPaused, processPost, writingOrder, deduplicateNewsFiles, findKnownArabicNames, geminiQuotaExhausted, lastPostShouldRetry, englishCatchUp } from "./fightful-watcher";
import { RUN_MINUTES, runTimeUp, waitingAfter, withWaiting, type WaitingStory } from "./waiting-stories";

if (fs.existsSync(".env")) {
  try {
    // @ts-ignore
    if (typeof process.loadEnvFile === "function") process.loadEnvFile(".env");
  } catch (e) {}
}

const FEED_URL = "https://www.ringsidenews.com/feed/";
const STATE_FILE = path.join(process.cwd(), "ringsidenews-state.json");
const NEWS_DIR = path.join(process.cwd(), "content", "news");

// Ringside News guids are "https://www.ringsidenews.com/?p=<id>" — the real
// WordPress post ID is right there, no hashing needed like Wrestling Inc
// (whose feed has no such id). Offset well clear of both Fightful's small
// sequential IDs and Wrestling Inc's hash range (900,000,000+).
function idFromGuid(guid: string): number {
  const m = guid.match(/[?&]p=(\d+)/);
  if (m) return 800_000_000 + Number(m[1]);
  let hash = 2166136261;
  for (let i = 0; i < guid.length; i++) {
    hash ^= guid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return 800_000_000 + (hash >>> 0);
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractTag(block: string, tag: string): string {
  const cdataMatch = block.match(new RegExp(`<${tag}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tag}>`, "i"));
  if (cdataMatch) return cdataMatch[1].trim();
  const plainMatch = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return plainMatch ? decodeXmlEntities(plainMatch[1].trim()) : "";
}

interface RsnFeedItem {
  title: string;
  link: string;
  guid: string;
  pubDate: string;
  contentHtml: string;
  thumbnail: string;
  categories?: string[];
}

export function parseRingsideNewsFeed(xml: string): RsnFeedItem[] {
  const items: RsnFeedItem[] = [];
  const itemBlocks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  for (const block of itemBlocks) {
    const link = extractTag(block, "link");
    const guid = extractTag(block, "guid") || link;
    if (!link || !guid) continue;
    const contentHtml = extractTag(block, "content:encoded") || extractTag(block, "description");
    // Ringside News' feed has no media:thumbnail tag (unlike Wrestling
    // Inc's) — the featured image is just the first <img> embedded at the
    // start of the article body itself.
    const imgMatch = contentHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
    items.push({
      title: extractTag(block, "title"),
      link,
      guid,
      pubDate: extractTag(block, "pubDate"),
      contentHtml,
      thumbnail: imgMatch ? imgMatch[1] : "",
      // the promotion desk the story is filed under («TNA Wrestling News») — processPost trusts it (INCIDENTS #1327)
      categories: [...block.matchAll(/<category[^>]*>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/category>/gi)].map(m => decodeXmlEntities(m[1].trim())).filter(Boolean),
    });
  }
  return items;
}

async function fetchRingsideNewsFeed(): Promise<RsnFeedItem[]> {
  // Three tries: one failed fetch (a timeout, a 5xx from the site) failed the whole run and raised the panel's alarm
  // (INCIDENTS #360)
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, attempt * 5000));
    try {
      const res = await fetch(FEED_URL, {
        signal: AbortSignal.timeout(15000),
        headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
      });
      if (res.ok) return parseRingsideNewsFeed(await res.text());
      last = new Error(`Failed to fetch Ringside News feed: HTTP ${res.status}`);
    } catch (e) { last = e; }
    console.warn(`[RSN Watcher] Feed try ${attempt + 1}/3 failed: ${(last as any)?.message || last}`);
  }
  throw last;
}

function loadState(): { processedIds: number[]; lastChecked: string; feedFailures?: number; waiting?: WaitingStory[] } {
  try {
    if (fs.existsSync(STATE_FILE)) return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
  } catch (e) {}
  return { processedIds: [], lastChecked: "" };
}

function saveState(state: { processedIds: number[]; lastChecked: string; feedFailures?: number; waiting?: WaitingStory[] }) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
}

function extractTitleField(header: string): string {
  const quoted = header.match(/^title:\s*"(.+?)"\s*$/m);
  if (quoted) return quoted[1];
  const bare = header.match(/^title:\s*(.+?)\s*$/m);
  return bare ? bare[1] : "";
}

function extractDateField(header: string): number {
  const m = header.match(/^date:\s*(\S+)/m);
  if (!m) return NaN;
  const t = new Date(m[1]).getTime();
  return Number.isNaN(t) ? NaN : t;
}

// Identical logic to wrestlinginc-watcher.ts's version — kept in sync
// deliberately rather than shared, since each watcher is meant to stay a
// single, readable file someone can delete independently if a source ever
// needs to be dropped.
export function isLikelyDuplicateOfRecentCoverage(candidateTitle: string, hoursWindow = 48): boolean {
  const candidateNames = findKnownArabicNames(candidateTitle);
  if (candidateNames.length === 0) return false;
  if (!fs.existsSync(NEWS_DIR)) return false;
  const cutoff = Date.now() - hoursWindow * 60 * 60 * 1000;
  const neededMatches = Math.min(candidateNames.length, 2);

  for (const file of fs.readdirSync(NEWS_DIR)) {
    if (!file.endsWith(".md")) continue;
    let header = "";
    try {
      header = fs.readFileSync(path.join(NEWS_DIR, file), "utf-8").slice(0, 1000);
    } catch (e) {
      continue;
    }
    const publishedAt = extractDateField(header);
    if (Number.isNaN(publishedAt) || publishedAt < cutoff) continue;
    const targetTitle = extractTitleField(header);
    if (!targetTitle) continue;
    const matches = candidateNames.filter(name => targetTitle.includes(name)).length;
    if (matches >= neededMatches) return true;
  }
  return false;
}

/** The article body of a Ringside News page (live results pages grow here during the show). */
export function extractRingsideArticle(page: string): string | null {
  const start = page.indexOf('<div class="entry-content rsn-single-content"');
  if (start < 0) return null;
  let end = page.indexOf("rsn-laai-ad-below-article-content", start);
  if (end < 0) end = page.indexOf("Add as a preferred source", start);
  // The end marker sits inside the ad div's class attribute: cut before that tag opens,
  // or Gemini receives a half tag («<div class="rsn-laai-ad …») as article text.
  if (end > start) { const tagOpen = page.lastIndexOf("<", end); if (tagOpen > start) end = tagOpen; }
  return page.slice(start, end > start ? end : start + 80000);
}

async function fetchRingsideArticle(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(20000),
      headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
    });
    return res.ok ? extractRingsideArticle(await res.text()) : null;
  } catch { return null; }
}

function toWpPost(item: { title: string; link: string; pubDate: string; contentHtml: string; thumbnail: string; categories?: string[] }, id: number) {
  return {
    id,
    source_categories: item.categories || [],
    title: { rendered: item.title },
    content: { rendered: item.contentHtml },
    link: item.link,
    date_gmt: new Date(item.pubDate).toISOString(),
    date: new Date(item.pubDate).toISOString(),
  };
}

/** Manual add/update from the admin panel (fightful-watcher.yml routes this source's URLs here). */
export async function processRingsideNewsUrl(url: string): Promise<boolean> {
  const norm = (u: string) => u.replace(/[?#].*$/, "").replace(/\/+$/, "").toLowerCase();
  const item = (await fetchRingsideNewsFeed()).find(i => norm(i.link) === norm(url));
  if (!item) {
    console.warn(`[RSN Watcher] ${url} is no longer in the RSS feed, so its full text can't be fetched.`);
    return false;
  }
  const id = idFromGuid(item.guid);
  const ok = await processPost(toWpPost(item, id), new Date(), false, { manual: true });
  const state = loadState();
  if (!state.processedIds.includes(id)) state.processedIds.push(id);
  saveState(state);
  return ok;
}

export async function runRingsideNewsWatcher(options: { dryRun?: boolean; maxPerRun?: number } = {}): Promise<void> {
  const state = loadState();
  // The feed down for one run is the site's hiccup, not ours: the next run (minutes away) tries again. Three runs in a
  // row (about an hour) is a real problem: then the run fails and the panel says so (INCIDENTS #360).
  let items: Awaited<ReturnType<typeof fetchRingsideNewsFeed>>;
  try {
    items = await fetchRingsideNewsFeed();
    if (state.feedFailures) { state.feedFailures = 0; saveState(state); }
  } catch (e) {
    state.feedFailures = (state.feedFailures || 0) + 1;
    saveState(state);
    if (state.feedFailures < 3) {
      console.warn(`[RSN Watcher] ⏭️ Ringside News feed unavailable (${state.feedFailures} run(s) in a row) — trying again next run.`);
      return;
    }
    throw e;
  }
  console.log(`[RSN Watcher] Fetched ${items.length} items from Ringside News.`);

  // Same purpose as fightful-watcher.ts's watcher-feed.json: lets
  // admin/watcher.html show this source's latest posts too.
  try {
    const feedPath = path.join(process.cwd(), "watcher-feed-ringsidenews.json");
    const cleanFeed = items.slice(0, 30).map(item => ({
      id: idFromGuid(item.guid),
      link: item.link,
      date: item.pubDate,
      date_gmt: item.pubDate ? new Date(item.pubDate).toISOString() : item.pubDate,
      title: { rendered: item.title },
      featured_image: item.thumbnail || "",
    }));
    fs.writeFileSync(feedPath, JSON.stringify(cleanFeed, null, 2), "utf-8");
  } catch (err) {
    console.warn("[RSN Watcher] Warning: could not write watcher-feed-ringsidenews.json:", err);
  }

  // One pause switch for all news bots (watcher-state.json → «إيقاف سحب الأخبار» in the panel).
  // The feed above is still refreshed, so the panel keeps showing what the source posted.
  if (newsBotsPaused()) {
    console.log("[RSN Watcher] Paused from the panel — not adding news this run.");
    saveState(state);
    return;
  }

  let processedCount = 0;
  const maxPerRun = options.maxPerRun ?? 5;

  // Unfinished stories that already left the short feed are still tried, until they are 24 hours old (INCIDENTS #1673)
  const candidates = withWaiting(items, state, idFromGuid);
  if (!options.dryRun) state.waiting = waitingAfter(candidates, state, idFromGuid);

  for (const item of writingOrder([...candidates].reverse(), (i) => i.title, (i) => i.link)) {
    const id = idFromGuid(item.guid);
    if (state.processedIds.includes(id)) continue;

    const ageHours = item.pubDate ? (Date.now() - new Date(item.pubDate).getTime()) / 3600000 : 999;
    if (ageHours > 24) continue;

    // No title-name pre-filter here: it dropped any story whose title shared a
    // single wrestler name with ANY article of the last 48h (every Roman Reigns
    // story, for example) and left no trace (INCIDENTS #43). processPost's own
    // duplicate guard compares the content, asks Gemini to confirm, and records
    // real duplicates in _data/duplicate-skips.json.

    if (options.dryRun) {
      console.log(`[RSN Watcher] [dry-run] Would process: "${item.title}" (${item.link})`);
      processedCount++;
      if (processedCount >= maxPerRun) break;
      continue;
    }

    if (runTimeUp()) {
      console.log(`[RSN Watcher] ⏱️ ${RUN_MINUTES} minutes used — the remaining stories wait for the next run (INCIDENTS #1684).`);
      break;
    }
    // Out of the feed, so its text comes from its page (the cover is outside the article body there)
    let contentHtml = "contentHtml" in item ? item.contentHtml : "";
    if (!contentHtml) {
      const text = await fetchRingsideArticle(item.link);
      if (!text) { console.warn(`[RSN Watcher] ⏭️ Full text unavailable, skipping for now: "${item.title}"`); continue; }
      contentHtml = (item.thumbnail ? `<img src="${item.thumbnail}">` : "") + text;
    }
    const fakeWpPost = toWpPost({ ...item, contentHtml }, id);

    const ok = await processPost(fakeWpPost);
    if (!ok && geminiQuotaExhausted()) {
      // Gemini is out of quota: the article was never really tried. Leave it
      // unprocessed so the next run picks it up (INCIDENTS #37 — these used to
      // be marked processed and lost for good).
      console.warn(`[RN Watcher] ⏸️ Gemini quota exhausted — "${item.title}" left for the next run.`);
      break;
    }
    if (!ok && lastPostShouldRetry()) continue; // e.g. results not posted yet — retry next run
    state.processedIds.push(id);
    saveState(state);
    if (ok) {
      processedCount++;
      await new Promise(r => setTimeout(r, 3500));
    }
    if (processedCount >= maxPerRun) break;
  }

  if (!options.dryRun) state.waiting = waitingAfter(candidates, state, idFromGuid);
  state.lastChecked = new Date().toISOString();
  saveState(state);
  deduplicateNewsFiles();
  if (!options.dryRun) await englishCatchUp(["Ringside News"]); // English editions an earlier run could not write (INCIDENTS #354)
  console.log(`[RSN Watcher] Done. Published ${processedCount} new article(s).`);
}

if (require.main === module) {
  const dryRun = process.argv.includes("--dry-run");
  runRingsideNewsWatcher({ dryRun }).catch(err => {
    console.error("[RSN Watcher] Fatal error:", err);
    process.exit(1);
  });
}
