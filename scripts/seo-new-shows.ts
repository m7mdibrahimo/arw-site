// New show, recap and nostalgia pages go to the search engines as soon as they are live (owner, 2026-10-06):
//   1. a page new in the live sitemap, or one whose lastmod changed (servers added, a library page with a new
//      show) → IndexNow (Bing, Yandex, Seznam, Naver…) and the sitemap resubmitted in Search Console, so Google
//      crawls it now instead of on its next visit
//   2. from 6 hours on, until Google has it → URL Inspection; still not indexed after 72 hours → a problem
//   3. once indexed → its clicks, impressions and position from the daily report, and a problem when it is
//      still below the first results after five days
//   4. every hour, what people search when Google shows each new page — every query, its position, impressions
//      and clicks (INCIDENTS #365) — and a problem for each query people use where the page isn't in the first 3,
//      so the monitoring round knows exactly which words to work on, show by show
//   5. every page in the sitemap asked about once a week, old shows too: the ones that fell out of Google, or that it never
//      came to, are named in the report and get a notice again (INCIDENTS #1718)
// Only search engines see any of this — nothing on the page changes (the owner's rule).
//   npx tsx scripts/seo-new-shows.ts      (GSC_SERVICE_ACCOUNT for steps 1–2 on Google; IndexNow needs nothing)
// Writes seo/new-shows.json (state) and seo/new-shows.md (what to fix), read by the monitoring rounds.
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { accessToken, api, steadyFetch } from "./search-console-report";

const ORIGIN = "https://arab-wrestling.com";
const HOST = "arab-wrestling.com";
export const INDEXNOW_KEY = "59b53f56b275106f1db31d7a0407d4b9"; // served at /<key>.txt (pages/indexnow-key.njk)
const OUT = path.join(process.cwd(), "seo");
const STATE = path.join(OUT, "new-shows.json");
const WRITE_SCOPE = "https://www.googleapis.com/auth/webmasters";
const READ_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const INDEXING_SCOPE = "https://www.googleapis.com/auth/indexing";
const H = 3600_000;
const INSPECT_PER_RUN = 40;
// Every page of the site Google should have, not only the new ones: asked about again every week, so an old show that falls
// out of Google is seen (INCIDENTS #1718). ~800 pages: two runs a week, far under Google's 2,000 questions a day.
const COVERAGE_PER_RUN = 400;
export const COVERAGE_EVERY_MS = 7 * 24 * H;
/** the day every show's head was cleaned (INCIDENTS #1686): pages Google has not read since still show it the old one */
const CLEANED_AT = Date.parse("2026-12-16T04:00:00Z");

export interface QueryStat { q: string; clicks: number; impressions: number; position: number }
interface Page { firstSeen: string; lastmod: string; pinged?: string; inspected?: string; verdict?: string; coverage?: string; indexedAt?: string; queries?: QueryStat[]; queriesAt?: string; googleCanonical?: string; crawledAt?: string; directAt?: string; lostAt?: string; twinAt?: string; recrawlAt?: string }
interface State { pages: Record<string, Page>; sitemapPinged?: string; indexingApi?: { at: string; sent: number; error?: string } }

/** Watch pages: one show, recap or nostalgia episode, a program's library page, and a live page («بث مباشر», INCIDENTS #1537). */
export function isWatchUrl(u: string): boolean {
  const p = u.replace(ORIGIN, "");
  return /^\/(shows|recaps|nostalgia|library|live)\/[^/]+\/$/.test(p);
}

/** <loc> and <lastmod> of every URL in a sitemap. */
export function parseSitemap(xml: string): { loc: string; lastmod: string }[] {
  const out: { loc: string; lastmod: string }[] = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = (m[1].match(/<loc>\s*([^<\s]+)\s*<\/loc>/) || [])[1];
    const lastmod = (m[1].match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/) || [])[1] || "";
    if (loc) out.push({ loc, lastmod });
  }
  return out;
}

/** Search Console rows (dimensions page, query) → each tracked page's queries, most seen first, at most `max` */
export function queriesByPage(rows: { keys: string[]; clicks: number; impressions: number; position: number }[], pages: string[], max = 15): Record<string, QueryStat[]> {
  const want = new Set(pages);
  const out: Record<string, QueryStat[]> = {};
  for (const r of rows || []) {
    const [page, q] = r.keys || [];
    if (!want.has(page) || !q) continue;
    (out[page] ||= []).push({ q, clicks: r.clicks || 0, impressions: r.impressions || 0, position: Math.round((r.position || 0) * 10) / 10 });
  }
  for (const k of Object.keys(out)) out[k] = out[k].sort((a, b) => b.impressions - a.impressions || a.position - b.position).slice(0, max);
  return out;
}

/** Adult-site searches Google sometimes shows a show page for («اكس ان اكس اكس» = xnxx). They are not wrestling queries:
 *  never a ranking target, and their words never go into a page's head (INCIDENTS #923) */
// «عرب اكس» and a bare «اكس» are the same adult searches (the NXT 27.10 page was listed at 29 for «عرب اكس», INCIDENTS #943)
// «مترجم اكس»: a trailing «اكس» that isn't «ان اكس» (NXT) is the same search (NXT 27.10 at 106.7, INCIDENTS #955)
export const OFF_TOPIC_QUERY = /اكس\s*ان\s*اكس|(?<!ان)\s+اكس\s*$|عرب\s*اكس(?![ء-ي])|^\s*اكس\s*$|اكس\s+اكس\s+ان|^\s*اكس\s+مترجم|(?:^|\s)(?:سكس|نيك)(?=\s|$)|افلام\s+اكس|\b(?:xnxx|xxx|sex|porn\w*)\b/i;
export function isOffTopicQuery(q: string): boolean { return OFF_TOPIC_QUERY.test(String(q)); }

/** The queries people really use (seen `minImpressions` times or more) where the page is not in the first 3 */
export function weakQueries(queries: QueryStat[] = [], minImpressions = 3): QueryStat[] {
  return queries.filter(x => x.impressions >= minImpressions && x.position > 3 && !isOffTopicQuery(x.q));
}

/** Pages to send now: new ones, and known ones whose lastmod moved. The first run only sends the last 3 days. */
export function pagesToSend(entries: { loc: string; lastmod: string }[], state: State, now = Date.now()): string[] {
  const first = !Object.keys(state.pages).length;
  const out: string[] = [];
  for (const e of entries) {
    if (!isWatchUrl(e.loc)) continue;
    const known = state.pages[e.loc];
    if (known && known.lastmod === e.lastmod) continue;
    if (first && (!e.lastmod || now - Date.parse(e.lastmod) > 3 * 24 * H)) {
      state.pages[e.loc] = { firstSeen: new Date(now).toISOString(), lastmod: e.lastmod, pinged: "before tracking" };
      continue;
    }
    out.push(e.loc);
  }
  return out;
}

async function live(url: string): Promise<boolean> {
  const r = await fetch(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(30000) }).catch(() => null);
  return !!r && r.status === 200;
}

async function indexNow(urls: string[]): Promise<string> {
  if (!urls.length) return "nothing";
  const r = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: INDEXNOW_KEY, keyLocation: `${ORIGIN}/${INDEXNOW_KEY}.txt`, urlList: urls.slice(0, 10000) }),
    signal: AbortSignal.timeout(30000),
  }).catch((e: Error) => ({ status: 0, statusText: e.message } as any));
  return `${r.status} ${r.statusText || ""}`.trim();
}

/** Pages worth a direct notice to Google: a show, a recap, a nostalgia episode — the pages people search for the hour
 *  they come out. The sitemap alone left a show out of Google for hours while other sites were already there (owner
 *  2026-10-11, INCIDENTS #428). Library and other pages keep the sitemap. */
// A show's own «بث مباشر» page (/live/raw-30-11-2026/) is searched the hour the show airs too — «عرض سيرفايفر سيريس 2026
// بث مباشر» brought /live/survivor-series-28-11-2026/ 412 clicks — but it only had the sitemap, and /live/raw-30-11-2026/
// and /live/smackdown-27-11-2026/ were still «unknown to Google» 9–11 days later (INCIDENTS #1573). The program pages
// (/live/raw/) are permanent and keep the sitemap.
export const LIVE_SHOW_PAGE = /^https:\/\/arab-wrestling\.com\/live\/[^/]+-\d{2}-\d{2}-\d{4}\/$/;
export function indexingCandidates(urls: string[]): string[] {
  return urls.filter(u => /^https:\/\/arab-wrestling\.com\/(?:shows|recaps|nostalgia)\/[^/]+\/$/.test(u) || LIVE_SHOW_PAGE.test(u)).slice(0, 50);
}

/** Every library page a reader can open: a program's, a federation's and a federation's guide. */
export const LIBRARY_PAGE = /^https:\/\/arab-wrestling\.com\/library\/(?:[^/]+|federation\/[^/]+(?:\/guide)?)\/$/;

/** A library page gets its notice the day it appears, like a show. It used to wait three days, and by 16 December Google had
 *  come to 207 of 215 shows noticed on their first day but to 2 of 21 library pages noticed late (INCIDENTS #1733). */
export function newLibraryPages(urls: string[], max = 10): string[] {
  return urls.filter(u => LIBRARY_PAGE.test(u)).slice(0, max);
}

/** A program's library page Google found in the sitemap but never crawled after 3 days (INCIDENTS #724): it gets the same one-time
 *  direct notice a show gets, a few per run, oldest first. Head/sitemap are fine for these — Google just hasn't come.
 *  A page that got the notice and is still not crawled a week later gets it again: one notice is not a promise, and the
 *  library pages that got theirs on 2026-10-20 were never looked at again while they sat unindexed (2026-10-27).
 *  A show's live page (LIVE_SHOW_PAGE) Google still doesn't know after 3 days gets the same (INCIDENTS #1573). */
export const DIRECT_RETRY_MS = 7 * 24 * H;
// `listed` is checked BEFORE the cut to `max`: filtering after it let /library/njpw/, /roh/, /cmll/ (redirects since
// INCIDENTS #433, out of the sitemap, so never noticed) take the 5 places on every run, and /library/njpw-special-events/
// sat «unknown to Google» for 160h without one notice (INCIDENTS #903).
export function stuckLibraryPages(pages: Record<string, Page>, now: number, max = 5, listed: (u: string) => boolean = () => true): string[] {
  const noticeAge = (p: Page) => (p.directAt ? Date.parse(p.directAt) : 0); // 0 = never noticed, goes first
  return Object.entries(pages)
    .filter(([u, p]) => (LIBRARY_PAGE.test(u) || LIVE_SHOW_PAGE.test(u)) && listed(u) && !p.indexedAt && !p.crawledAt && !!p.inspected
      && now - Date.parse(p.firstSeen) > 72 * H
      && (!p.directAt || now - Date.parse(p.directAt) > DIRECT_RETRY_MS))
    .sort((a, b) => (noticeAge(a[1]) - noticeAge(b[1])) || (Date.parse(a[1].firstSeen) - Date.parse(b[1].firstSeen)))
    .slice(0, max).map(([u]) => u);
}

/** A page Google last crawled BEFORE its sitemap lastmod and still has out of the index: Google is judging an old
 *  version of that address. The panel renames moved /shows/gcw-rock-bottom-25-09-2026/ to /shows/gcw-rock-bottom-2026/
 *  on 2026-11-09; the new address had been a noindex redirect page, it got one notice, and three days later Google still
 *  said «noindex» from its 22 Oct / 5 Nov crawl (INCIDENTS #1255). Such pages get the direct notice again, at most every
 *  48 hours, a few per run, oldest crawl first. */
export const STALE_RETRY_MS = 48 * H;
export function staleCrawlPages(pages: Record<string, Page>, now: number, max = 5, listed: (u: string) => boolean = () => true): string[] {
  return Object.entries(pages)
    .filter(([u, p]) => /^https:\/\/arab-wrestling\.com\/(?:shows|recaps|nostalgia|library)\/[^/]+\/$/.test(u) && listed(u)
      && !p.indexedAt && !!p.inspected && !!p.crawledAt && !!p.lastmod
      && Date.parse(p.crawledAt) < Date.parse(p.lastmod)
      && (!p.directAt || now - Date.parse(p.directAt) > STALE_RETRY_MS))
    .sort((a, b) => Date.parse(a[1].crawledAt!) - Date.parse(b[1].crawledAt!))
    .slice(0, max).map(([u]) => u);
}

/** The pages to ask Google about this run: a page never inspected comes before one inspected hours ago, so a page
 *  created today is not starved by a hundred pages created two weeks ago that are asked about every six hours
 *  (the queue used to be by firstSeen only and recent library pages waited days for their first look, 2026-10-27).
 *  `has` is the live sitemap: only URLs still there are inspected. */
export function inspectionQueue(pages: Record<string, Page>, now: number, has: (u: string) => boolean, max = INSPECT_PER_RUN): string[] {
  return Object.entries(pages)
    .filter(([u, p]) => p.pinged && p.pinged !== "before tracking" && !p.indexedAt && has(u)
      && now - Date.parse(p.firstSeen) >= 6 * H && now - Date.parse(p.firstSeen) <= 10 * 24 * H
      && (!p.inspected || now - Date.parse(p.inspected) >= 6 * H))
    .sort((a, b) => (Date.parse(a[1].inspected || "") || 0) - (Date.parse(b[1].inspected || "") || 0))
    .slice(0, max).map(([u]) => u);
}

/** The weekly look at every listed page (stories aside: they are out of Google on purpose, _data/newsInGoogle.js): never
 *  asked about first, then the one asked longest ago. The new-page queue keeps its own faster rhythm (INCIDENTS #1718). */
/** A page Google lacks is not left for a week: asked about again half an hour after a notice, and every six hours until it is
 *  in (INCIDENTS #1722). */
function coverageDue(p: Page | undefined, now: number): boolean {
  const asked = Date.parse(p?.inspected || "") || 0, sent = Date.parse(p?.directAt || "") || 0;
  if (!p || !asked || p.indexedAt) return now - asked >= COVERAGE_EVERY_MS;
  return now - asked >= 6 * H || (sent >= asked && now - sent >= H / 2);
}

export function coverageQueue(listed: string[], pages: Record<string, Page>, now: number, max = COVERAGE_PER_RUN): string[] {
  const at = (u: string) => Date.parse(pages[u]?.inspected || "") || 0;
  return listed.filter(u => !/\/news\/[^/]+\/$/.test(u) && coverageDue(pages[u], now))
    .sort((a, b) => Number(!!pages[b]?.inspected && !pages[b]?.indexedAt) - Number(!!pages[a]?.inspected && !pages[a]?.indexedAt) || at(a) - at(b)).slice(0, max);
}

/** Write Google's answer on a page. A page that was in Google and is not any more loses its «indexedAt», so the notices for
 *  stuck and stale pages take it up again, and the report names it. */
export function applyInspection(p: Page, r: any, url: string, now: number): void {
  p.inspected = new Date(now).toISOString();
  p.verdict = r.verdict || "";
  p.coverage = r.coverageState || "";
  // the page Google chose as the original, when it isn't this one: why «Duplicate, Google chose a different
  // canonical» happens, page by page (INCIDENTS #366)
  p.googleCanonical = r.googleCanonical && r.googleCanonical !== url ? r.googleCanonical : "";
  p.crawledAt = r.lastCrawlTime || p.crawledAt || "";
  if (r.verdict === "PASS") { p.indexedAt = p.indexedAt || new Date(now).toISOString(); delete p.lostAt; }
  else if (r.verdict && p.indexedAt) { delete p.indexedAt; p.lostAt = new Date(now).toISOString(); }
}

/** A show or nostalgia page Google knows of but never came to, long after its first days: it got its one notice (or none —
 *  /shows/cmll-93-aniversario-2026/ sat «discovered, not indexed» from October) and nobody asked again. One notice a week. */
export function stuckShowPages(pages: Record<string, Page>, now: number, max = 10, listed: (u: string) => boolean = () => true): string[] {
  return Object.entries(pages)
    .filter(([u, p]) => /^https:\/\/arab-wrestling\.com\/(?:shows|nostalgia)\/[^/]+\/$/.test(u) && listed(u) && !p.indexedAt && !p.crawledAt && !!p.inspected
      && now - Date.parse(p.firstSeen) > 72 * H && (!p.directAt || now - Date.parse(p.directAt) > DIRECT_RETRY_MS))
    .sort((a, b) => (Date.parse(a[1].directAt || "") || 0) - (Date.parse(b[1].directAt || "") || 0))
    .slice(0, max).map(([u]) => u);
}

/** Google had read again 25 of 551 show pages two days after the 16 December head cleaning (lib/plain-head.cjs), and it ranks a
 *  page by the head it read last. Every show page last read before the cleaning gets one notice, the newest show first, at
 *  most RECRAWL_PER_DAY a day so Google's 200-a-day allowance keeps room for new shows (INCIDENTS #1759). */
export const RECRAWL_PER_DAY = 130, RECRAWL_PER_RUN = 10;
export function recrawlPages(pages: Record<string, Page>, now: number, listed: (u: string) => boolean = () => true, perRun = RECRAWL_PER_RUN, perDay = RECRAWL_PER_DAY): string[] {
  const today = Object.values(pages).filter(p => now - (Date.parse(p.recrawlAt || "") || 0) < 24 * H).length;
  const room = Math.max(0, Math.min(perRun, perDay - today));
  if (!room) return [];
  const after = (t?: string) => (Date.parse(t || "") || 0) >= CLEANED_AT;
  return Object.entries(pages)
    .filter(([u, p]) => /^https:\/\/arab-wrestling\.com\/shows\/[^/]+\/$/.test(u) && listed(u) && !p.recrawlAt && !after(p.crawledAt) && !after(p.directAt))
    .sort((a, b) => (Date.parse(b[1].firstSeen) || 0) - (Date.parse(a[1].firstSeen) || 0))
    .slice(0, room).map(([u]) => u);
}

/** Google keeps «/shows/tna-lockdown-2026» and calls the real page, with its last slash, a copy. The notices went to the real
 *  page; the address whose permanent move Google has to read is the old one, so that is the one it is told about, weekly (INCIDENTS #1752). */
export function slashTwins(pages: Record<string, Page>, now: number, listed: (u: string) => boolean = () => true): string[] {
  return Object.entries(pages)
    .filter(([u, p]) => listed(u) && !p.indexedAt && !!p.googleCanonical && p.googleCanonical + "/" === u && now - (Date.parse(p.twinAt || "") || 0) > DIRECT_RETRY_MS)
    .map(([u]) => u.slice(0, -1)).slice(0, 10);
}

/** «/fast-lane/index»: the saved shows that are on the live site now, before the full build (worker/src/fast-lane.ts).
 *  The ones Google has never been told of: their notice waited nine minutes for the build, and Google came a minute or two
 *  after it — so it goes out as soon as the page opens (INCIDENTS #1752). */
export function freshShows(index: { url: string }[], known: string[]): string[] {
  const plain = (u: string) => { try { return decodeURI(u); } catch { return u; } };
  const had = new Set(known.map(plain));
  return [...new Set(index.map(p => ORIGIN + plain(String(p?.url || ""))))].filter(u => /^https:\/\/arab-wrestling\.com\/shows\/[^/]+\/$/.test(u) && !had.has(u)).slice(0, 20);
}

export async function noticeFreshShows(sa: any): Promise<number> {
  const index: any = await fetch("https://arw-site-bot.m7mdibrahimpc.workers.dev/fast-lane/index", { signal: AbortSignal.timeout(20000) }).then(r => r.json()).catch(() => null);
  let known: string[] = [];
  try { known = Object.keys(JSON.parse(fs.readFileSync(STATE, "utf-8")).pages || {}); } catch {}
  const open: string[] = [];
  for (const u of freshShows(index?.pages || [], known)) {
    const html = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(30000) }).then(r => (r.status === 200 ? r.text() : "")).catch(() => "");
    if (html && !/<meta name="(?:robots|googlebot)" content="[^"]*noindex/i.test(html)) open.push(u);
  }
  if (!open.length) { console.log("[SEO] no new show on the site since the last notice"); return 0; }
  const res = await accessToken(sa, INDEXING_SCOPE).then(t => notifyGoogle(t, open)).catch((e: any) => ({ ok: 0, error: String(e?.message || e).slice(0, 300) }));
  console.log(`[SEO] first notice, ${new Date().toISOString()}: Google ${res.ok}/${open.length}${res.error ? ` — ${res.error}` : ""}, IndexNow ${await indexNow(open)}: ${open.map(path_).join(" ")}`);
  return res.ok;
}

/** Google's Indexing API: «this URL is new or changed, crawl it». Failure (API not enabled for the service account's
 *  project, or the account isn't an owner of the property) is logged in the report and the sitemap still goes. */
async function notifyGoogle(token: string, urls: string[]): Promise<{ ok: number; error?: string }> {
  let ok = 0;
  for (const u of urls) {
    try { await api(token, "https://indexing.googleapis.com/v3/urlNotifications:publish", { url: u, type: "URL_UPDATED" }); ok++; }
    catch (e: any) { return { ok, error: String(e?.message || e).slice(0, 300) }; }
  }
  return { ok };
}

const path_ = (u: string) => { try { return decodeURI(u.replace(ORIGIN, "")); } catch { return u.replace(ORIGIN, ""); } };

/** A run that waited (a push waits nine minutes, a queued run for the one before it) holds the state of the moment it was asked
 *  for: it sent again what the other run had sent, and its own record was thrown away as a conflict (INCIDENTS #1737). */
export function latestState(run: (args: string[]) => void = args => { execFileSync("git", args, { stdio: "inherit", timeout: 120000 }); }): boolean {
  if (!process.env.GITHUB_ACTIONS) return false;
  try {
    // main only: a plain pull also took the «site» branch, the whole built site — over two minutes here and five more in the
    // workflow's own pull after the commit, which reads the same setting
    run(["config", "remote.origin.fetch", "+refs/heads/main:refs/remotes/origin/main"]);
    run(["pull", "--ff-only", "--autostash"]);
    return true;
  }
  catch (e: any) { console.log(`[SEO] the state could not be brought up to date: ${String(e?.message || e).slice(0, 200)}`); return false; }
}

async function main() {
  latestState();
  const now = Date.now();
  let state: State = { pages: {} };
  try { state = JSON.parse(fs.readFileSync(STATE, "utf-8")); } catch {}
  state.pages = state.pages || {};

  const xml = await (await steadyFetch(`${ORIGIN}/sitemap.xml`)).text();
  const entries = parseSitemap(xml);
  if (!entries.length) throw new Error("the live sitemap has no URLs");
  const lastmodOf = new Map(entries.map(e => [e.loc, e.lastmod]));

  // 1. send new and changed pages
  const candidates = pagesToSend(entries, state, now);
  const ready: string[] = [];
  for (const u of candidates) if (await live(u)) ready.push(u);
  const inRes = await indexNow(ready);
  if (ready.length) console.log(`[SEO] IndexNow ${ready.length} page(s): ${inRes}`);

  const raw = process.env.GSC_SERVICE_ACCOUNT;
  let site = "", readToken = "", writeToken = "";
  let directSent: string[] = [], recrawlSent: string[] = [];
  if (raw) {
    const sa = JSON.parse(raw);
    readToken = await accessToken(sa, READ_SCOPE);
    const sites: any[] = (await api(readToken, "https://www.googleapis.com/webmasters/v3/sites")).siteEntry || [];
    site = process.env.GSC_SITE || sites.find(s => s.siteUrl === "sc-domain:arab-wrestling.com")?.siteUrl || sites.find(s => /arab-wrestling\.com/.test(s.siteUrl))?.siteUrl || "";
    if (ready.length && site) {
      writeToken = await accessToken(sa, WRITE_SCOPE);
      await api(writeToken, `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/sitemaps/${encodeURIComponent(`${ORIGIN}/sitemap.xml`)}`, undefined, "PUT");
      state.sitemapPinged = new Date(now).toISOString();
      console.log("[SEO] sitemap resubmitted to Google");
    }
    // New pages, and pages from the last 3 days Google still doesn't have that never got the direct notice
    const waiting = Object.entries(state.pages).filter(([u, p]) => !p.indexedAt && !p.directAt && lastmodOf.has(u)
      && now - Date.parse(p.firstSeen) < 72 * H).map(([u]) => u);
    const recrawl = recrawlPages(state.pages, now, u => lastmodOf.has(u));
    const direct = [...new Set([...indexingCandidates([...new Set([...ready, ...waiting])]), ...newLibraryPages([...new Set([...ready.filter(u => !state.pages[u]), ...waiting])]), ...stuckLibraryPages(state.pages, now, 5, u => lastmodOf.has(u)), ...stuckShowPages(state.pages, now, 10, u => lastmodOf.has(u)), ...staleCrawlPages(state.pages, now, 5, u => lastmodOf.has(u)), ...slashTwins(state.pages, now, u => lastmodOf.has(u)), ...recrawl])];
    if (site && direct.length) {
      const res = await accessToken(sa, INDEXING_SCOPE).then(t => notifyGoogle(t, direct)).catch((e: any) => ({ ok: 0, error: String(e?.message || e).slice(0, 300) }));
      state.indexingApi = { at: new Date(now).toISOString(), sent: res.ok, ...(res.error ? { error: res.error } : {}) };
      directSent = direct.slice(0, res.ok);
      recrawlSent = directSent.filter(u => recrawl.includes(u));
      if (recrawl.length) console.log(`[SEO] show pages Google last read before the 16 Dec cleaning, asked to read again: ${recrawlSent.length}/${recrawl.length}`);
      console.log(`[SEO] Google Indexing API: ${res.ok}/${direct.length} sent${res.error ? ` — ${res.error}` : ""}`);
    }
  } else console.log("[SEO] GSC_SERVICE_ACCOUNT is not set — Google steps skipped");

  for (const u of ready) {
    const p = state.pages[u];
    state.pages[u] = { ...(p || { firstSeen: new Date(now).toISOString() }), lastmod: lastmodOf.get(u) || "", pinged: new Date(now).toISOString() };
  }
  for (const u of recrawlSent) if (state.pages[u]) state.pages[u].recrawlAt = new Date(now).toISOString();
  for (const u of directSent) {
    if (state.pages[u]) state.pages[u].directAt = new Date(now).toISOString();
    else if (state.pages[u + "/"]) state.pages[u + "/"].twinAt = new Date(now).toISOString();
  }

  // 2. ask Google about pages it may not have yet
  if (site && readToken) {
    const due = inspectionQueue(state.pages, now, (u) => lastmodOf.has(u));
    for (const u of due) {
      const p = state.pages[u];
      try {
        const d = await api(readToken, "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", { inspectionUrl: u, siteUrl: site, languageCode: "ar" });
        applyInspection(p, d.inspectionResult?.indexStatusResult || {}, u, now);
      } catch (e: any) { console.log(`[SEO] inspect ${path_(u)}: ${e.message}`); }
    }
  }

  // 2b. the weekly look at every other page
  if (site && readToken) {
    const queue = coverageQueue(entries.map(e => e.loc), state.pages, now);
    let asked = 0, stop = "";
    const worker = async () => {
      while (queue.length && !stop) {
        const u = queue.shift()!;
        try {
          const d = await api(readToken, "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", { inspectionUrl: u, siteUrl: site, languageCode: "ar" });
          const p = (state.pages[u] ||= { firstSeen: new Date(now).toISOString(), lastmod: lastmodOf.get(u) || "", pinged: "before tracking" });
          applyInspection(p, d.inspectionResult?.indexStatusResult || {}, u, now); asked++;
        } catch (e: any) {
          // over the day's or the minute's allowance: the rest wait for the next run
          if (/429|quota|rate/i.test(String(e?.message))) stop = String(e.message).slice(0, 160);
          else console.log(`[SEO] inspect ${path_(u)}: ${String(e?.message).slice(0, 160)}`);
        }
      }
    };
    await Promise.all(Array.from({ length: 5 }, worker));
    console.log(`[SEO] coverage: ${asked} page(s) asked about${stop ? ` — stopped: ${stop}` : ""}`);
  }

  // 4. what people search when Google shows each page of the last 14 days (the last 7 days, fresh data included)
  const tracked = Object.entries(state.pages).filter(([, p]) => p.pinged && p.pinged !== "before tracking" && now - Date.parse(p.firstSeen) <= 14 * 24 * H).map(([u]) => u);
  if (site && readToken && tracked.length) {
    try {
      const day = (d: number) => new Date(now - d * 24 * H).toISOString().slice(0, 10);
      const d = await api(readToken, `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
        startDate: day(7), endDate: day(0), dimensions: ["page", "query"], rowLimit: 5000, dataState: "all",
        dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "includingRegex", expression: "/(shows|recaps|nostalgia|library)/" }] }],
      });
      const byPage = queriesByPage(d.rows || [], tracked);
      for (const u of tracked) { state.pages[u].queries = byPage[u] || []; state.pages[u].queriesAt = new Date(now).toISOString(); }
      console.log(`[SEO] queries for ${Object.keys(byPage).length}/${tracked.length} page(s)`);
    } catch (e: any) { console.log(`[SEO] queries: ${e.message}`); }
  }

  // 3. report
  let perf: Record<string, { clicks: number; impressions: number; position: number }> = {};
  try {
    const rep = JSON.parse(fs.readFileSync(path.join(OUT, "search-console.json"), "utf-8"));
    for (const r of rep.pages || []) perf[r.keys[0]] = { clicks: r.clicks, impressions: r.impressions, position: r.position };
  } catch {}
  // a page that left the live sitemap (redirected or removed on purpose) is no longer something Google must index —
  // listing it kept «مش متفهرسة» problems on /library/cmll/ etc. after they became redirects (INCIDENTS #433)
  const recent = Object.entries(state.pages)
    .filter(([u, p]) => lastmodOf.has(u) && p.pinged && p.pinged !== "before tracking" && now - Date.parse(p.firstSeen) <= 14 * 24 * H)
    .sort((a, b) => Date.parse(b[1].firstSeen) - Date.parse(a[1].firstSeen));
  const problems: string[] = [];
  for (const [u, p] of recent) {
    const age = (now - Date.parse(p.firstSeen)) / H;
    if (!p.indexedAt && age >= 72 && p.inspected) problems.push(`- مش متفهرسة بعد ${Math.round(age)} ساعة: ${path_(u)} — ${p.coverage || p.verdict || "؟"}${p.crawledAt ? ` (آخر زحف ${p.crawledAt.slice(0, 16).replace("T", " ")})` : " (جوجل لسه مازارهاش)"}`);
    if (p.googleCanonical) problems.push(`- جوجل اختار صفحة تانية أصل ليها: ${path_(u)} ← ${path_(p.googleCanonical)} — خلّي الصفحتين مختلفين بوضوح أو وحّدهم`);
    const pf = perf[u];
    if (p.indexedAt && age >= 5 * 24 && pf && pf.impressions >= 30 && pf.position > 3) problems.push(`- متفهرسة بس ترتيبها ${pf.position.toFixed(1)} (${pf.impressions} ظهور): ${path_(u)} — حسّن العنوان والوصف والبيانات المنظمة`);
    for (const w of weakQueries(p.queries)) problems.push(`- «${w.q}» ترتيبها ${w.position.toFixed(1)} (${w.impressions} ظهور، ${w.clicks} نقرة): ${path_(u)} — خليها في أول ٣`);
  }
  // every listed page, by section: how many Google has, how many it read since the heads were cleaned, and which it lacks
  const SECTIONS: [string, string][] = [["shows", "العروض"], ["nostalgia", "النوستالجيا"], ["library", "المكتبة"], ["live", "البث المباشر"], ["", "باقي الصفحات"]];
  const sectionOf = (u: string) => { const k = u.replace(ORIGIN, "").split("/")[1] || ""; return SECTIONS.some(x => x[0] === k) ? k : ""; };
  const listedPages = entries.map(e => e.loc).filter(u => !/\/news\/[^/]+\/$/.test(u));
  const missing = listedPages.filter(u => state.pages[u]?.inspected && !state.pages[u].indexedAt);
  const coverage = [
    `## كل صفحات الموقع في جوجل`,
    `| القسم | الصفحات | في جوجل | مش في جوجل | لسه ماتسألش عنها | جوجل قراها بعد تنظيف ١٦ ديسمبر |`,
    `|---|---|---|---|---|---|`,
    ...SECTIONS.map(([k, name]) => {
      const l = listedPages.filter(u => sectionOf(u) === k), n = (f: (p: Page) => boolean) => l.filter(u => state.pages[u] && f(state.pages[u])).length;
      const known = n(p => !!p.inspected);
      return `| ${name} | ${l.length} | ${n(p => !!p.indexedAt)} | ${n(p => !!p.inspected && !p.indexedAt)} | ${l.length - known} | ${n(p => Date.parse(p.crawledAt || "") >= CLEANED_AT)} |`;
    }),
    ...missing.map(u => { const p = state.pages[u]; return `- مش في جوجل: ${path_(u)} — ${p.coverage || p.verdict || "؟"}${p.lostAt ? ` (كانت فيه وخرجت، اتعرف ${p.lostAt.slice(0, 10)})` : ""}${p.crawledAt ? ` (آخر زحف ${p.crawledAt.slice(0, 10)})` : ""}`; }),
    ``,
  ];
  if (state.indexingApi?.error) problems.unshift(`- إشعار جوجل المباشر (Indexing API) فشل ${state.indexingApi.at}: ${state.indexingApi.error} — فعّل «Web Search Indexing API» لمشروع حساب الخدمة وخليه «مالك» (Owner) في Search Console`);
  const lines = [
    `# الصفحات الجديدة في البحث`,
    ``,
    `آخر تحديث: ${new Date(now).toISOString()} · آخر إرسال لخريطة الموقع لجوجل: ${state.sitemapPinged || "—"} · إشعار جوجل المباشر: ${state.indexingApi ? `${state.indexingApi.at} (${state.indexingApi.sent} صفحة${state.indexingApi.error ? "، فشل" : ""})` : "—"}`,
    ``,
    `## مشاكل لازم تتصلح`,
    problems.length ? problems.join("\n") : "- مفيش",
    ``,
    ...coverage,
    `## آخر ١٤ يوم`,
    `| الصفحة | ظهرت | اتبعتت | جوجل | نقرات | ظهور | الترتيب |`,
    `|---|---|---|---|---|---|---|`,
    ...recent.slice(0, 80).map(([u, p]) => {
      const pf = perf[u];
      return `| ${path_(u)} | ${p.firstSeen.slice(0, 16).replace("T", " ")} | ${(p.pinged || "").slice(0, 16).replace("T", " ")} | ${p.indexedAt ? "متفهرسة" : p.coverage || (p.inspected ? p.verdict : "لسه")} | ${pf ? pf.clicks : "—"} | ${pf ? pf.impressions : "—"} | ${pf ? pf.position.toFixed(1) : "—"} |`;
    }),
    ``,
    `## الناس بتدوّر بإيه على كل صفحة جديدة (آخر ٧ أيام)`,
    ...recent.filter(([, p]) => p.queries && p.queries.length).slice(0, 40).flatMap(([u, p]) => [
      ``, `### ${path_(u)}`, `| البحث | الترتيب | ظهور | نقرات |`, `|---|---|---|---|`,
      ...p.queries!.map(x => `| ${x.q} | ${x.position.toFixed(1)} | ${x.impressions} | ${x.clicks} |`),
    ]),
    ``,
  ];
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(state, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, "new-shows.md"), lines.join("\n"));
  console.log(`[SEO] sent ${ready.length}, tracking ${recent.length}, problems ${problems.length}`);
}

if (require.main === module) main().catch(e => { console.error("[SEO]", String(e.message).replace(/-----BEGIN[\s\S]*?-----END[^-]*-----/g, "[key]")); process.exit(1); });
