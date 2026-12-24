// Keeps show-results articles in step with their source while the show is live.
// Fightful / Ringside / Wrestling Inc publish a results page when the show starts
// and keep adding matches until it ends; the article used to freeze at whatever
// was there on first publish (the owner re-published by hand after every show —
// which also changed the URL and re-posted to social). For HOURS after publish,
// every watcher run re-reads the source and, when it has grown, rewrites the
// article in place (keepUrl: same file/URL, no social re-post).
//   npx tsx scripts/live-results-updater.ts [--dry-run]
import fs from "fs";
import path from "path";
import crypto from "crypto";
import matter from "gray-matter";
import { processPost, htmlToPlainText, countResultLines, geminiQuotaExhausted } from "./fightful-watcher";
import { extractRingsideArticle } from "./ringsidenews-watcher";
import { extractWrestlingIncArticle } from "./wrestlinginc-watcher";

const NEWS_DIR = path.join(process.cwd(), "content", "news");
const STATE_FILE = path.join(process.cwd(), "live-results-state.json");
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36";

export const LIVE_WINDOW_HOURS = 8;     // follow a results article this long after it went live
const SETTLE_MS = 20 * 60_000;          // source unchanged this long = the show is over
const MIN_GAP_MS = 15 * 60_000;         // never rewrite the same article more often
const REFUSED_GAP_MS = 9 * 60_000;      // a refused rewrite waits: one every 3 minutes used up the day's Gemini requests (INCIDENTS #1738)
const NEW_RESULTS_STEP = 2;             // mid-show: rewrite once 2+ new finishes arrived
const MAX_REWRITES = 8;
const MAX_PER_RUN = 2;

export interface LiveEntry {
  lastSeenHash: string;
  lastChangeAt: number;
  generatedHash: string;
  generatedResults: number;
  generatedLength: number;
  lastRegenAt: number;
  rewrites: number;
  lastRefusedAt?: number;
}

/**
 * What the article was written from. The story's own source_results wins over the saved state when it is higher: a report
 * completed by hand would otherwise be rewritten from the same source (INCIDENTS #1845).
 */
export function liveBaseline(saved: LiveEntry | undefined, sourceResults: number, snap: SourceSnapshot, now: number): LiveEntry {
  if (saved && saved.generatedResults >= sourceResults) return saved;
  const same = snap.results === sourceResults;
  return {
    lastSeenHash: "", lastChangeAt: now, lastRegenAt: 0, rewrites: 0,
    generatedResults: sourceResults,
    generatedHash: same ? snap.hash : "",
    generatedLength: same ? snap.length : 0,
  };
}

export interface SourceSnapshot { hash: string; results: number; length: number }

/** Pure decision: should this article be rewritten from the current source? */
export function decideLiveUpdate(entry: LiveEntry, snap: SourceSnapshot, now: number): { entry: LiveEntry; rewrite: boolean; reason: string } {
  const e = { ...entry };
  if (snap.hash !== e.lastSeenHash) { e.lastSeenHash = snap.hash; e.lastChangeAt = now; }
  if (snap.hash === e.generatedHash) return { entry: e, rewrite: false, reason: "unchanged" };
  if (snap.results === 0 || snap.results < e.generatedResults) return { entry: e, rewrite: false, reason: "source has fewer results (bad fetch?)" };
  if (e.rewrites >= MAX_REWRITES) return { entry: e, rewrite: false, reason: "rewrite cap reached" };
  if (now - e.lastRegenAt < MIN_GAP_MS) return { entry: e, rewrite: false, reason: "rewritten recently" };
  if (e.lastRefusedAt && now - e.lastRefusedAt < REFUSED_GAP_MS) return { entry: e, rewrite: false, reason: "refused recently" };
  if (snap.results >= e.generatedResults + NEW_RESULTS_STEP) return { entry: e, rewrite: true, reason: `${snap.results - e.generatedResults} new results` };
  // The show is over: the page stopped changing and holds more than the article was written from.
  const grew = snap.results > e.generatedResults || snap.length > e.generatedLength * 1.1;
  if (grew && now - e.lastChangeAt >= SETTLE_MS) return { entry: e, rewrite: true, reason: "final results settled" };
  return { entry: e, rewrite: false, reason: "waiting" };
}

async function fetchSource(url: string): Promise<{ title?: string; html: string; image?: string } | null> {
  if (/fightful\.com/.test(url)) {
    const id = url.match(/[?&]p=(\d+)/)?.[1];
    const slug = url.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
    const api = id ? `https://www.fightful.com/wp-json/wp/v2/posts/${id}?_embed=1&_cb=${Date.now()}` : `https://www.fightful.com/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug || "")}&_embed=1&_cb=${Date.now()}`; // _cb: Fightful's CDN keeps an answer 30 minutes, and each server its own copy (INCIDENTS #1845)
    const res = await fetch(api, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const data: any = await res.json();
    const post = Array.isArray(data) ? data[0] : data;
    if (!post?.content?.rendered) return null;
    return { title: post.title?.rendered, html: post.content.rendered, image: post._embedded?.["wp:featuredmedia"]?.[0]?.source_url };
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": UA } });
  if (!res.ok) return null;
  const page = await res.text();
  const image = page.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i)?.[1];
  const html = /ringsidenews\.com/.test(url) ? extractRingsideArticle(page) : /wrestlinginc\.com/.test(url) ? extractWrestlingIncArticle(page) : null;
  return html ? { html, image } : null;
}

const snapshotOf = (html: string): SourceSnapshot => {
  const text = htmlToPlainText(html).replace(/\s+/g, " ").trim();
  return { hash: crypto.createHash("sha1").update(text).digest("hex"), results: countResultLines(text), length: text.length };
};

export async function runLiveResultsUpdater(options: { dryRun?: boolean } = {}): Promise<number> {
  if (!fs.existsSync(NEWS_DIR)) return 0;
  let state: Record<string, LiveEntry> = {};
  try { state = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8")); } catch {}
  const now = Date.now();
  const next: Record<string, LiveEntry> = {};
  let rewritten = 0;

  // Newest first by the YYYYMMDDHHMMSS name prefix. A plain name sort put ~800 old
  // Arabic-named files ahead of every timestamped one, so the newest 200 were all old and
  // no live results article was ever followed (AEW All Out 26/09 — INCIDENTS #69).
  const files = fs.readdirSync(NEWS_DIR).filter(f => /^\d{14}-.*\.md$/.test(f)).sort().reverse().slice(0, 200);
  for (const file of files) {
    const filePath = path.join(NEWS_DIR, file);
    const { data } = matter(fs.readFileSync(filePath, "utf-8"));
    if (data.source_results === undefined || !data.source_url) continue;
    const liveSince = new Date(data.published_at || data.date).getTime();
    if (!Number.isFinite(liveSince) || now - liveSince > LIVE_WINDOW_HOURS * 3600_000) continue;

    const src = await fetchSource(String(data.source_url)).catch(() => null);
    if (!src) { if (state[file]) next[file] = state[file]; continue; }
    const snap = snapshotOf(src.html);
    // First sighting: if the source still says what the article was written from, that's the baseline.
    const base = liveBaseline(state[file], Number(data.source_results) || 0, snap, now);
    const decision = decideLiveUpdate(base, snap, now);
    next[file] = decision.entry;
    console.log(`[Live Results] ${file.slice(0, 70)} — ${snap.results} results (article: ${base.generatedResults}) → ${decision.reason}`);
    if (!decision.rewrite || options.dryRun || rewritten >= MAX_PER_RUN) continue;
    if (geminiQuotaExhausted()) { console.warn("[Live Results] Gemini quota exhausted — next run."); break; }

    // The rewrite is generated with the article's ORIGINAL date — it is the show's date
    // Gemini writes into the title; passing "now" turned «AEW All Out (26 سبتمبر)» into
    // «(27 سبتمبر)» (INCIDENTS #82). The update time is stamped after the write, below.
    // `date` itself is re-stamped on every update, so the generation date is the first
    // publication time (published_at never changes) — the show's own date.
    const date = new Date(data.published_at || data.date).toISOString();
    const oldImage = String(data.image || "");
    const post = {
      id: Number(data.source_id),
      title: { rendered: src.title || String(data.source_title || "") },
      content: { rendered: src.html + (src.image ? `<img src="${src.image}">` : "") },
      link: String(data.source_url),
      date_gmt: date,
      date,
    };
    const ok = await processPost(post, date, false, { manual: true, keepUrl: true }).catch(e => { console.error("[Live Results]", e.message); return false; });
    if (!ok) { console.warn(`[Live Results] ⚠️ Rewrite refused for ${file}; keeping the published version.`); next[file] = { ...decision.entry, lastRefusedAt: now }; continue; }
    rewritten++;
    // Every update shows as fresh on the site: `date` = the time of this update (owner,
    // 2026-09-27). published_at is untouched, so the social window never reopens.
    const stamped = fs.readFileSync(filePath, "utf-8").replace(/^date:\s*.+$/m, `date: ${new Date().toISOString()}`);
    fs.writeFileSync(filePath, stamped);
    next[file] = { ...decision.entry, generatedHash: snap.hash, generatedResults: snap.results, generatedLength: snap.length, lastRegenAt: now, rewrites: decision.entry.rewrites + 1, lastRefusedAt: 0 };
    console.log(`[Live Results] ✅ Rewrote ${file} from the updated source (${decision.reason}).`);
    // The rewrite stores a fresh copy of the cover image; drop the old one if nothing else uses it.
    const newImage = String(matter(fs.readFileSync(filePath, "utf-8")).data.image || "");
    if (oldImage && oldImage !== newImage && oldImage.startsWith("/content/images/")) {
      const stillUsed = fs.readdirSync(NEWS_DIR).some(f => fs.readFileSync(path.join(NEWS_DIR, f), "utf-8").includes(oldImage));
      const oldPath = path.join(process.cwd(), oldImage);
      if (!stillUsed && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
  }

  if (!options.dryRun) fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 2) + "\n");
  return rewritten;
}

if (require.main === module) {
  runLiveResultsUpdater({ dryRun: process.argv.includes("--dry-run") })
    .then(n => console.log(`[Live Results] Done: ${n} article(s) rewritten.`))
    // «نزالات العرض» for the show pages, from the settled results stories (INCIDENTS #1784)
    .then(() => import("./show-cards")).then(async m => { const n = await m.runShowCards(); console.log(`[Show Cards] Done: ${n} card(s), ${await m.runOutsideCards()} from English reports.`); })
    .catch(e => { console.error("[Live Results] Fatal:", e); process.exit(0); });
}
