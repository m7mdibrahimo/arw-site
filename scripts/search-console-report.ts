// Daily Search Console report for arab-wrestling.com, read by the monitoring rounds (access granted 2026-10-06).
// Auth: a Google service account (JSON key in GSC_SERVICE_ACCOUNT) that the owner added
// as a user of the Search Console property. Read-only scope — this script never changes
// anything in Search Console.
//   npx tsx scripts/search-console-report.ts
// Writes seo/search-console.json (full data) and seo/search-console.md (what to fix).
import fs from "fs";
import path from "path";
import crypto from "crypto";
import matter from "gray-matter";
import { isOffTopicQuery, latestState, noticeFreshShows } from "./seo-new-shows";

const OUT_DIR = path.join(process.cwd(), "seo");
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
// Write scope is used for one thing only: keeping the submitted sitemaps equal to the ones
// robots.txt declares (the owner gave the account «كامل» on 2026-10-06 for this).
const WRITE_SCOPE = "https://www.googleapis.com/auth/webmasters";
const ORIGIN = "https://arab-wrestling.com";
const INSPECT_LIMIT = 60; // URL Inspection API allows 2,000/day per property; stay far below

interface ServiceAccount { client_email: string; private_key: string }

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** fetch that outlives a dropped connection: one «fetch failed» ended the whole notice run (INCIDENTS #1756). Only a request
 *  that got no answer is tried again; any answer, an error too, is returned as it is. Each try has its own time limit. */
export async function steadyFetch(url: string, init: RequestInit = {}, ms = 60000, waits = [3000, 10000, 30000]): Promise<Response> {
  for (let i = 0; ; i++) {
    try { return await fetch(url, { ...init, signal: AbortSignal.timeout(ms) }); }
    catch (e: any) {
      if (i >= waits.length) throw new Error(`${e?.message || e} (${url.split("?")[0]})`);
      await new Promise(r => setTimeout(r, waits[i]));
    }
  }
}

export async function accessToken(sa: ServiceAccount, scope = SCOPE): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = b64url(crypto.createSign("RSA-SHA256").update(`${header}.${claims}`).sign(sa.private_key));
  const res = await steadyFetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${sig}` }),
  });
  const data: any = await res.json();
  if (!data.access_token) throw new Error(`token: ${JSON.stringify(data).slice(0, 300)}`);
  return data.access_token;
}

export async function api(token: string, url: string, body?: unknown, method?: string): Promise<any> {
  const res = await steadyFetch(url, {
    method: method || (body ? "POST" : "GET"),
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${url.split("?")[0]}: ${JSON.stringify(data.error?.message || data).slice(0, 300)}`);
  return data;
}

const day = (offset: number) => new Date(Date.now() - offset * 86400_000).toISOString().slice(0, 10);

/** The site's newest article URLs (permalink, or the title slug the build uses). */
function newestUrls(limit: number): { url: string; published: number }[] {
  // hidden from Google on purpose: «not indexed» is what they should be, never a problem to fix (INCIDENTS #1688)
  if (require(path.join(process.cwd(), "_data", "newsInGoogle.js")) === false) return [];
  const { arabicSlug } = require(path.join(process.cwd(), "lib", "slug.cjs"));
  const dir = path.join(process.cwd(), "content", "news");
  return fs.readdirSync(dir).filter(f => /^\d{14}-.*\.md$/.test(f)).sort().reverse().slice(0, limit).map(f => {
    const d = matter(fs.readFileSync(path.join(dir, f), "utf-8")).data;
    const p = d.permalink ? String(d.permalink).replace(/index\.html$/, "") : `/news/${arabicSlug(String(d.title || ""))}/`;
    return { url: ORIGIN + encodeURI(p), published: new Date(d.published_at || d.date).getTime() };
  });
}

/** A run the worker started for a new show (INCIDENTS #1752) has no report to write when the last one is of the same half-day;
 *  the daily one, started by hand or by the clock, finds an older report and goes on. */
export function noticeOnly(event: string | undefined, lastReport: string | undefined, now = Date.now()): boolean {
  return event === "workflow_dispatch" && now - (Date.parse(lastReport || "") || 0) < 12 * 3600_000;
}

/** Turn the raw data into a short list of problems worth acting on. */
export function findProblems(r: any): string[] {
  const out: string[] = [];
  for (const s of r.sitemaps || []) {
    if (Number(s.errors) > 0) out.push(`خريطة الموقع ${s.path} فيها ${s.errors} خطأ`);
    if (Number(s.warnings) > 0) out.push(`خريطة الموقع ${s.path} فيها ${s.warnings} تحذير`);
  }
  const now = Date.parse(r.generatedAt || "") || Date.now();
  for (const i of r.inspections || []) {
    const v = i.result?.indexStatusResult;
    if (!v) { if (i.error) out.push(`فحص الرابط فشل: ${decodeURI(i.url)} — ${i.error}`); continue; }
    // A story from the last 3 days that Google hasn't met yet is just new, not a problem
    const fresh = i.published && now - i.published < 3 * 86400_000;
    if (fresh && (!v.coverageState || /unknown|لم يتعرّف|لم يتعرف/i.test(v.coverageState))) continue;
    if (v.verdict !== "PASS") out.push(`مش متفهرس (${v.coverageState || v.verdict}): ${decodeURI(i.url)}`);
    if (v.googleCanonical && v.userCanonical && v.googleCanonical !== v.userCanonical) out.push(`جوجل اختار صفحة أساسية تانية: ${decodeURI(i.url)} ← ${decodeURI(v.googleCanonical)}`);
    if (v.pageFetchState && v.pageFetchState !== "SUCCESSFUL") out.push(`جوجل مقدرش يجيب الصفحة (${v.pageFetchState}): ${decodeURI(i.url)}`);
    const mob = i.result?.mobileUsabilityResult;
    if (mob && mob.verdict === "FAIL") out.push(`مشكلة في عرض الموبايل: ${decodeURI(i.url)}`);
    const rich = i.result?.richResultsResult;
    if (rich && rich.verdict === "FAIL") out.push(`مشكلة في البيانات المنظمة: ${decodeURI(i.url)}`);
  }
  // Pages that show up a lot but almost nobody clicks: the title/description needs work.
  for (const d of r.deadPages || []) out.push(`صفحة جوجل لسه بيبعت لها ناس ورابطها واقع (${d.impressions} ظهور): ${decodeURI(d.url)}`);
  // Only articles and show pages: listings and /about/ at position 1–2 are sitelinks under the
  // brand result, where few clicks is normal.
  for (const p of r.pages || []) {
    const path = decodeURI(new URL(p.keys[0]).pathname);
    const article = /^\/(?:news|shows|nostalgia)\/[^/]*[^\d/][^/]*\/?$/.test(path);
    if (article && p.impressions >= 300 && p.ctr < 0.01 && p.position >= 3 && p.position <= 15) out.push(`ظهور كتير ونقرات قليلة (${p.impressions} ظهور، ${(p.ctr * 100).toFixed(1)}٪، ترتيب ${p.position.toFixed(1)}): ${decodeURI(p.keys[0])}`);
  }
  return out;
}

async function main() {
  const raw = process.env.GSC_SERVICE_ACCOUNT;
  if (!raw) { console.log("[GSC] GSC_SERVICE_ACCOUNT is not set — nothing to do."); return; }
  const sa: ServiceAccount = JSON.parse(raw);
  latestState();
  await noticeFreshShows(sa).catch((e: any) => console.log("[SEO] first notice failed:", String(e?.message || e).slice(0, 200)));
  let last: string | undefined;
  try { last = JSON.parse(fs.readFileSync(path.join(OUT_DIR, "search-console.json"), "utf-8")).generatedAt; } catch {}
  if (noticeOnly(process.env.GITHUB_EVENT_NAME, last)) { console.log(`[GSC] the report of ${last} is recent: the new shows' notice only`); return; }
  const token = await accessToken(sa);

  const sites: any[] = (await api(token, "https://www.googleapis.com/webmasters/v3/sites")).siteEntry || [];
  const site = process.env.GSC_SITE
    || sites.find(s => s.siteUrl === "sc-domain:arab-wrestling.com")?.siteUrl
    || sites.find(s => /arab-wrestling\.com/.test(s.siteUrl))?.siteUrl;
  if (!site) throw new Error(`the service account has no access to arab-wrestling.com (sees: ${sites.map(s => s.siteUrl).join(", ") || "nothing"})`);
  const S = encodeURIComponent(site);
  console.log(`[GSC] Property: ${site}`);

  // Search data lags ~2 days.
  const range = { startDate: day(30), endDate: day(2) };
  const prev = { startDate: day(58), endDate: day(31) };
  const query = (dims: string[], r = range, rowLimit = 250) => api(token, `https://searchconsole.googleapis.com/webmasters/v3/sites/${S}/searchAnalytics/query`, { ...r, dimensions: dims, rowLimit, dataState: "all" }).then(d => d.rows || []);

  const [totals, totalsPrev, queries, pages, countries, devices, sitemaps] = await Promise.all([
    query([], range, 1), query([], prev, 1), query(["query"], range, 1000), query(["page"], range, 500), query(["country"], range, 40), query(["device"], range, 5),
    api(token, `https://www.googleapis.com/webmasters/v3/sites/${S}/sitemaps`).then(d => d.sitemap || []),
  ]);

  const inspections: any[] = [];
  for (const { url, published } of [{ url: ORIGIN + "/", published: 0 }, ...newestUrls(INSPECT_LIMIT)]) {
    try {
      const d = await api(token, "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", { inspectionUrl: url, siteUrl: site, languageCode: "ar" });
      inspections.push({ url, published, result: d.inspectionResult });
    } catch (e: any) { inspections.push({ url, published, error: String(e.message).slice(0, 200) }); }
  }

  // Which page answers each of the top searches — what to strengthen to reach #1.
  const queryPages = await query(["query", "page"], range, 2000);
  const topQueries = new Set(queries.slice(0, 40).map((q: any) => q.keys[0]));
  const bestPage: Record<string, any> = {};
  for (const row of queryPages) if (topQueries.has(row.keys[0]) && (!bestPage[row.keys[0]] || row.clicks > bestPage[row.keys[0]].clicks)) bestPage[row.keys[0]] = row;

  // Keep the submitted sitemaps equal to what robots.txt declares: drop one the site no longer
  // serves (video-sitemap.xml, removed 2026-10-05, kept 500 warnings — INCIDENTS #273) and
  // submit a declared one that is missing.
  const actions: string[] = [];
  try {
    const robots = await (await fetch(`${ORIGIN}/robots.txt`, { signal: AbortSignal.timeout(20000) })).text();
    const declared = [...robots.matchAll(/^Sitemap:\s*(\S+)/gim)].map(m => m[1]);
    const writeToken = await accessToken(sa, WRITE_SCOPE);
    for (const sm of sitemaps) {
      const res = await fetch(sm.path, { method: "GET", signal: AbortSignal.timeout(20000) }).catch(() => null);
      if (res && (res.status === 404 || res.status === 410) && !declared.includes(sm.path)) {
        await api(writeToken, `https://www.googleapis.com/webmasters/v3/sites/${S}/sitemaps/${encodeURIComponent(sm.path)}`, undefined, "DELETE");
        actions.push(`اتشالت خريطة مش موجودة على الموقع: ${sm.path}`);
      }
    }
    for (const d of declared) if (!sitemaps.some((sm: any) => sm.path === d)) {
      await api(writeToken, `https://www.googleapis.com/webmasters/v3/sites/${S}/sitemaps/${encodeURIComponent(d)}`, undefined, "PUT");
      actions.push(`اتسجلت خريطة جديدة: ${d}`);
    }
  } catch (e: any) { actions.push(`ماقدرتش أظبط الخرائط: ${String(e.message).slice(0, 200)}`); }

  // Pages Google still sends people to that no longer answer: each one is lost traffic (INCIDENTS #274)
  const deadPages: any[] = [];
  for (const p of pages) {
    const res = await fetch(p.keys[0], { method: "GET", redirect: "follow", signal: AbortSignal.timeout(25000) }).catch(() => null);
    if (res && (res.status === 404 || res.status === 410)) deadPages.push({ url: p.keys[0], clicks: p.clicks, impressions: p.impressions });
  }

  // Searches where the site shows up but is not #1 yet — the work list for reaching #1 (INCIDENTS #275)
  const allBest: Record<string, any> = {};
  for (const row of queryPages) if (!allBest[row.keys[0]] || row.impressions > allBest[row.keys[0]].impressions) allBest[row.keys[0]] = row;
  const opportunities = queries
    .filter((q: any) => q.impressions >= 40 && q.position > 1.4 && !isOffTopicQuery(q.keys[0]))
    .map((q: any) => ({ query: q.keys[0], impressions: q.impressions, clicks: q.clicks, position: q.position, page: allBest[q.keys[0]]?.keys[1] || "", score: q.impressions * (q.position - 1) }))
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, 40);

  // Pages Google shows often that people skip (low CTR near the top): which searches each one answers, so its
  // title/description can be fixed for what people actually typed (owner 2026-12-10: «كمّل شغل على باقي الصفحات»).
  // Page 2+ listings (/federations/N/ …) are noindex on purpose and left out.
  const weakPages: any[] = [];
  for (const pg of pages.filter((x: any) => x.impressions >= 250 && x.ctr < 0.05 && x.position <= 12 && !/\/\d+\/$/.test(x.keys[0])).sort((x: any, y: any) => y.impressions - x.impressions).slice(0, 15)) {
    try {
      const rows = await api(token, `https://searchconsole.googleapis.com/webmasters/v3/sites/${S}/searchAnalytics/query`, { ...range, dimensions: ["query"], rowLimit: 8, dataState: "all", dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "equals", expression: pg.keys[0] }] }] }).then(d => d.rows || []);
      weakPages.push({ url: pg.keys[0], clicks: pg.clicks, impressions: pg.impressions, ctr: pg.ctr, position: pg.position, queries: rows.sort((x: any, y: any) => y.impressions - x.impressions).map((r: any) => ({ query: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position })) });
    } catch (e: any) { weakPages.push({ url: pg.keys[0], error: String(e.message).slice(0, 200) }); }
  }

  // The Gulf (owner 2026-12-10: «الخليج وكل الدول»): what each Gulf country searches and where the site stands there.
  const GULF: Record<string, string> = { sau: "السعودية", are: "الإمارات", kwt: "الكويت", qat: "قطر", bhr: "البحرين", omn: "عمان" };
  const gulf: any[] = [];
  for (const [code, name] of Object.entries(GULF)) {
    try {
      const rows = await api(token, `https://searchconsole.googleapis.com/webmasters/v3/sites/${S}/searchAnalytics/query`, { ...range, dimensions: ["query"], rowLimit: 60, dataState: "all", dimensionFilterGroups: [{ filters: [{ dimension: "country", operator: "equals", expression: code }] }] }).then(d => d.rows || []);
      const c = countries.find((x: any) => x.keys[0] === code);
      gulf.push({ code, name, clicks: c?.clicks ?? 0, impressions: c?.impressions ?? 0, position: c?.position ?? null, queries: rows.sort((x: any, y: any) => y.impressions - x.impressions).slice(0, 25).map((r: any) => ({ query: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position })) });
    } catch (e: any) { gulf.push({ code, name, error: String(e.message).slice(0, 200) }); }
  }

  // Day by day for six weeks (owner 2026-12-14: «انا مش متصدر نهائي … وعروضي مش بتظهر خالص في جوجل»): the 28-day sums
  // above hide a drop of the last days — the whole site, the show searches («عرض الرو الاخير مترجم»…), and the pages
  // by section, each day on its own
  const daily = { startDate: day(44), endDate: day(0) };
  const SHOW_Q = "(رو|راو|سماك|داون|nxt|اكس تي|داينامايت|كوليجن|raw|smackdown|dynamite|collision).*(مترجم|الاخير|الأخير|اخر|آخر|تحميل|مشاهدة)|(مترجم|الاخير|الأخير|اخر|آخر|تحميل|مشاهدة).*(رو|راو|سماك|داون|raw|smackdown)|عروض المصارع";
  const qf = (dimension: string, operator: string, expression: string) => ({ dimensionFilterGroups: [{ filters: [{ dimension, operator, expression }] }] });
  const ask = (body: any) => api(token, `https://searchconsole.googleapis.com/webmasters/v3/sites/${S}/searchAnalytics/query`, { ...daily, dataState: "all", ...body }).then(d => d.rows || []).catch(() => []);
  const [byDay, showQDay, showPDay, homeDay] = await Promise.all([
    ask({ dimensions: ["date"], rowLimit: 60 }),
    ask({ dimensions: ["date"], rowLimit: 60, ...qf("query", "includingRegex", SHOW_Q) }),
    ask({ dimensions: ["date"], rowLimit: 60, ...qf("page", "includingRegex", "/shows/[^/]+/$") }),
    ask({ dimensions: ["date"], rowLimit: 60, ...qf("page", "equals", ORIGIN + "/") }),
  ]);
  const dayRows = byDay.map((d: any) => {
    const k = d.keys[0], at = (rows: any[]) => rows.find((x: any) => x.keys[0] === k);
    const q = at(showQDay), p = at(showPDay), h = at(homeDay);
    return { date: k, clicks: d.clicks, impressions: d.impressions, position: Number(d.position.toFixed(1)),
      showSearch: q ? { clicks: q.clicks, impressions: q.impressions, position: Number(q.position.toFixed(1)) } : null,
      showPages: p ? { clicks: p.clicks, impressions: p.impressions, position: Number(p.position.toFixed(1)) } : null,
      home: h ? { clicks: h.clicks, impressions: h.impressions, position: Number(h.position.toFixed(1)) } : null };
  });
  // the show searches of the last ten days, each with its page and place
  const recentShowQ = await ask({ startDate: day(10), endDate: day(0), dimensions: ["query", "page"], rowLimit: 300, ...qf("query", "includingRegex", SHOW_Q) })
    .then(rows => rows.filter((x: any) => x.impressions >= 20).sort((a: any, b: any) => b.impressions - a.impressions).slice(0, 40)
      .map((x: any) => ({ query: x.keys[0], page: x.keys[1].replace(ORIGIN, ""), clicks: x.clicks, impressions: x.impressions, position: Number(x.position.toFixed(1)) })));

  // The big show searches, each day on its own: a ten-day average hid the day the home page left the first page of
  // Google for «عروض المصارعة الحرة» (owner 2026-12-24: «شوف ليه الزوار قلّوا وحلها»). By device too, and what the
  // home page answers, two weeks beside each other.
  const BIG = ["عروض المصارعة الحرة", "عروض المصارعة", "عرض الرو الاخير", "عرض سماك داون الاخير", "عرض الرو الاخير مترجم", "عروض المصارعه", "عرب ريسلينج", "مصارعة حرة"];
  const bigDays: any[] = await Promise.all(BIG.map(q => ask({ dimensions: ["date"], rowLimit: 60, ...qf("query", "equals", q) })
    .then(rows => ({ query: q, days: Object.fromEntries(rows.map((x: any) => [x.keys[0], [x.clicks, x.impressions, Number(x.position.toFixed(1))]])) }))));
  const homeOnly = qf("page", "equals", ORIGIN + "/");
  const span = (a: number, b: number) => ({ startDate: day(a), endDate: day(b) });
  const [homeNow, homeBefore, devNow, devBefore, ctryNow, ctryBefore] = await Promise.all([
    ask({ ...span(6, 1), dimensions: ["query"], rowLimit: 500, ...homeOnly }), ask({ ...span(20, 15), dimensions: ["query"], rowLimit: 500, ...homeOnly }),
    ask({ ...span(6, 1), dimensions: ["device"], rowLimit: 5 }), ask({ ...span(20, 15), dimensions: ["device"], rowLimit: 5 }),
    ask({ ...span(6, 1), dimensions: ["country"], rowLimit: 40 }), ask({ ...span(20, 15), dimensions: ["country"], rowLimit: 40 })]);
  const beside = (now: any[], before: any[]) => [...new Set([...before, ...now].map((x: any) => x.keys[0]))].map(k => {
    const n = now.find((x: any) => x.keys[0] === k), b = before.find((x: any) => x.keys[0] === k);
    return { key: k, before: b ? [b.clicks, b.impressions, Number(b.position.toFixed(1))] : [0, 0, null], now: n ? [n.clicks, n.impressions, Number(n.position.toFixed(1))] : [0, 0, null] };
  }).sort((a: any, b: any) => (b.before[0] - b.now[0]) - (a.before[0] - a.now[0]));
  const homeLoss = { queries: beside(homeNow, homeBefore).slice(0, 40), devices: beside(devNow, devBefore), countries: beside(ctryNow, ctryBefore).slice(0, 12) };

  // what the show pages lost: their searches of the last 6 days beside the 6 days before (a page that drops out of
  // a search shows here first), and how each kind of result (video, rich result…) did day by day
  const win = (a: number, b: number) => ({ startDate: day(a), endDate: day(b) });
  const showPage = qf("page", "includingRegex", "/shows/[^/]+/$");
  const [lostNow, lostBefore, lostPagesNow, lostPagesBefore, looks] = await Promise.all([
    ask({ ...win(6, 0), dimensions: ["query"], rowLimit: 500, ...showPage }),
    ask({ ...win(12, 7), dimensions: ["query"], rowLimit: 500, ...showPage }),
    ask({ ...win(6, 0), dimensions: ["page"], rowLimit: 200, ...showPage }),
    ask({ ...win(12, 7), dimensions: ["page"], rowLimit: 200, ...showPage }),
    // the kind of result can only be asked alone (Google refuses it beside the date): the same two windows
    Promise.all([ask({ ...win(6, 0), dimensions: ["searchAppearance"], rowLimit: 50 }), ask({ ...win(12, 7), dimensions: ["searchAppearance"], rowLimit: 50 })])
      .then(([n, b]) => [...n.map((x: any) => ({ ...x, keys: ["الـ٦ أيام دي", x.keys[0]] })), ...b.map((x: any) => ({ ...x, keys: ["الـ٦ اللي قبلها", x.keys[0]] }))]),
  ]);
  const diff = (now: any[], before: any[]) => {
    const m = new Map<string, any>();
    for (const x of before) m.set(x.keys[0], { key: x.keys[0], before: x.impressions, beforeClicks: x.clicks, beforePos: Number(x.position.toFixed(1)), now: 0, nowClicks: 0, nowPos: null });
    for (const x of now) { const o = m.get(x.keys[0]) || { key: x.keys[0], before: 0, beforeClicks: 0, beforePos: null }; Object.assign(o, { now: x.impressions, nowClicks: x.clicks, nowPos: Number(x.position.toFixed(1)) }); m.set(x.keys[0], o); }
    return [...m.values()].sort((a, b) => (b.before - b.now) - (a.before - a.now)).slice(0, 25);
  };
  const showLoss = { queries: diff(lostNow, lostBefore), pages: diff(lostPagesNow, lostPagesBefore).map((p: any) => ({ ...p, key: p.key.replace(ORIGIN, "") })), appearance: looks.map((x: any) => ({ date: x.keys[0], kind: x.keys[1], clicks: x.clicks, impressions: x.impressions, position: Number(x.position.toFixed(1)) })) };

  // A search for one show by its date («عرض تي ان ايه امباكت 17.12.2026 مترجم»): which of our pages Google picks for it,
  // the home page or the show's own (owner 2026-12-18: «جايلي الموقع الرئيسية مش الموضوع بتاع العرض نفسه», INCIDENTS
  // #1782). The four weeks before the show pages fell (2026-12-09) beside the days since, then the newest searches.
  const DATED_Q = "[0-9]{1,2} *[./-] *[0-9]{1,2}|[0-9]{1,2} *(يناير|فبراير|مارس|[اأإ]بريل|مايو|يونيو|يوليو|[اأ]غسطس|سبتمبر|[اأ]كتوبر|نوفمبر|ديسمبر)";
  const kindOf = (u: string) => { const p = u.replace(ORIGIN, ""); return p === "/" ? "الرئيسية" : /^\/shows\/[^/]+\/$/.test(p) ? "صفحة العرض" : /^\/live\//.test(p) ? "البث" : /^\/library\//.test(p) ? "المكتبة" : "صفحات تانية"; };
  const [datedBefore, datedSince] = await Promise.all([{ startDate: "2026-11-10", endDate: "2026-12-08" }, { startDate: "2026-12-09", endDate: day(0) }]
    .map(w => ask({ ...w, dimensions: ["query", "page"], rowLimit: 5000, ...qf("query", "includingRegex", DATED_Q) })));
  const byKind = (rows: any[]) => Object.entries(rows.reduce((m: any, x: any) => { const o = (m[kindOf(x.keys[1])] ||= { impressions: 0, clicks: 0, pos: 0, queries: 0 }); o.impressions += x.impressions; o.clicks += x.clicks; o.pos += x.position * x.impressions; o.queries++; return m; }, {}))
    .map(([kind, o]: any) => ({ kind, impressions: o.impressions, clicks: o.clicks, queries: o.queries, position: Number((o.pos / Math.max(1, o.impressions)).toFixed(1)) })).sort((a, b) => b.impressions - a.impressions);
  const dated = { before: byKind(datedBefore), since: byKind(datedSince), queries: [...datedSince].sort((a: any, b: any) => b.impressions - a.impressions).slice(0, 60)
    .map((x: any) => ({ query: x.keys[0], page: x.keys[1].replace(ORIGIN, ""), clicks: x.clicks, impressions: x.impressions, position: Number(x.position.toFixed(1)) })) };

  // Week by week since the site opened: which kind of page Google shows, for which searches, and where the show pages stood.
  // Kept in its own file for finding when a fall began (owner 2026-12-19: «زي ما كانت ظاهرة قبل كدا واختفت»).
  try {
    const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
    const sum = (rows: any[], key: (x: any) => string) => Object.fromEntries(Object.entries(rows.reduce((m: any, x: any) => { const o = (m[key(x)] ||= [0, 0, 0, 0]); o[0] += x.impressions; o[1] += x.clicks; o[2] += x.position * x.impressions; o[3]++; return m; }, {}))
      .map(([k, o]: any) => [k, { imp: o[0], clicks: o[1], pos: Number((o[2] / Math.max(1, o[0])).toFixed(1)), rows: o[3] }]).sort((x: any, y: any) => y[1].imp - x[1].imp));
    const weeks: any[] = [];
    for (let t = Date.UTC(2026, 7, 11); t <= Date.now(); t += 7 * 864e5) {
      const w = { startDate: iso(t), endDate: iso(t + 6 * 864e5) };
      const [pages, pairs, dev, ctry, video, image] = await Promise.all([
        ask({ ...w, dimensions: ["page"], rowLimit: 5000 }), ask({ ...w, dimensions: ["query", "page"], rowLimit: 10000 }),
        ask({ ...w, dimensions: ["device"], rowLimit: 5, ...showPage }), ask({ ...w, dimensions: ["country"], rowLimit: 12, ...showPage }),
        ask({ ...w, dimensions: ["page"], rowLimit: 1000, type: "video" }), ask({ ...w, dimensions: ["page"], rowLimit: 1000, type: "image" })]);
      const shows = pairs.filter((x: any) => kindOf(x.keys[1]) === "صفحة العرض");
      weeks.push({ from: w.startDate, kinds: sum(pages, (x) => kindOf(x.keys[0])), video: sum(video, (x) => kindOf(x.keys[0])), image: sum(image, (x) => kindOf(x.keys[0])),
        showDevices: sum(dev, (x) => x.keys[0]), showCountries: sum(ctry, (x) => x.keys[0]),
        showBands: sum(shows, (x) => x.position <= 3.5 ? "1-3" : x.position <= 10.5 ? "4-10" : x.position <= 20.5 ? "11-20" : "21+"),
        showQueries: Object.entries(sum(shows, (x) => x.keys[0])).slice(0, 40), showPages: Object.entries(sum(pages.filter((x: any) => kindOf(x.keys[0]) === "صفحة العرض"), (x) => x.keys[0].replace(ORIGIN, ""))).slice(0, 25),
        showWords: sum(pairs.filter((x: any) => new RegExp(SHOW_Q).test(x.keys[0])), (x) => kindOf(x.keys[1])) });
    }
    const daysByPage = await ask({ startDate: "2026-12-01", endDate: day(0), dimensions: ["date", "page"], rowLimit: 10000, ...showPage });
    fs.writeFileSync(path.join(OUT_DIR, "weeks.json"), JSON.stringify({ generatedAt: new Date().toISOString(), weeks, daysByPage: daysByPage.map((x: any) => [x.keys[0], x.keys[1].replace(ORIGIN, ""), x.impressions, x.clicks, Number(x.position.toFixed(1))]) }) + "\n");
  } catch (e: any) { console.warn("[Search Console] weeks:", e.message); }

  // Daily history, to see whether a change moved a search up or down.
  const histFile = path.join(OUT_DIR, "search-history.json");
  let history: any[] = [];
  try { history = JSON.parse(fs.readFileSync(histFile, "utf-8")); } catch {}
  const today = new Date().toISOString().slice(0, 10);
  history = history.filter(h => h.date !== today);
  history.push({ date: today, clicks: totals[0]?.clicks ?? 0, impressions: totals[0]?.impressions ?? 0, position: totals[0]?.position ?? null, queries: Object.fromEntries(queries.slice(0, 60).map((q: any) => [q.keys[0], Number(q.position.toFixed(1))])) });
  history = history.slice(-180);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(histFile, JSON.stringify(history, null, 1) + "\n");
  const prevDay = history.length > 1 ? history[history.length - 2] : null;

  const report = { generatedAt: new Date().toISOString(), site, range, deadPages, opportunities, daily: dayRows, bigDays, homeLoss, recentShowQ, showLoss, dated, totals: totals[0] || null, totalsPrev: totalsPrev[0] || null, queries, pages, countries, devices, sitemaps, inspections, bestPage, actions, weakPages, gulf, queryPages: queryPages.filter((r: any) => r.impressions >= 15).sort((a: any, b: any) => b.impressions - a.impressions).slice(0, 600).map((r: any) => ({ query: r.keys[0], page: r.keys[1].replace(ORIGIN, ""), clicks: r.clicks, impressions: r.impressions, position: Number(r.position.toFixed(1)) })) };
  const problems = findProblems(report);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.rmSync(path.join(OUT_DIR, "search-console-error.txt"), { force: true });
  fs.writeFileSync(path.join(OUT_DIR, "search-console.json"), JSON.stringify({ ...report, problems }, null, 1) + "\n");

  const t = report.totals, tp = report.totalsPrev;
  const pct = (a?: number, b?: number) => (a != null && b ? `${(((a - b) / b) * 100).toFixed(0)}٪` : "—");
  const md = [
    `# تقرير أدوات جوجل للمواقع — ${report.generatedAt.slice(0, 10)}`,
    "",
    `آخر ٢٨ يوم (${range.startDate} ← ${range.endDate}):`,
    `- النقرات: ${t?.clicks ?? 0} (التغيير عن الفترة اللي قبلها: ${pct(t?.clicks, tp?.clicks)})`,
    `- مرات الظهور: ${t?.impressions ?? 0} (${pct(t?.impressions, tp?.impressions)})`,
    `- نسبة النقر: ${t ? (t.ctr * 100).toFixed(2) : 0}٪ — متوسط الترتيب: ${t ? t.position.toFixed(1) : "—"}`,
    "",
    "## يوم بيوم (آخر ٦ أسابيع)",
    "اليوم | نقرات الموقع | ظهور | ترتيب | بحث العروض: نقرات/ظهور/ترتيب | صفحات العروض: نقرات/ظهور/ترتيب | الرئيسية: نقرات/ترتيب",
    ...dayRows.slice().reverse().map((d: any) => `- ${d.date} | ${d.clicks} | ${d.impressions} | ${d.position} | ${d.showSearch ? `${d.showSearch.clicks}/${d.showSearch.impressions}/${d.showSearch.position}` : "—"} | ${d.showPages ? `${d.showPages.clicks}/${d.showPages.impressions}/${d.showPages.position}` : "—"} | ${d.home ? `${d.home.clicks}/${d.home.position}` : "—"}`),
    "",
    "## الكلمات الكبيرة يوم بيوم (آخر ٢٠ يوم): نقرات/ظهور/ترتيب",
    ...bigDays.flatMap((b: any) => [`- «${b.query}»: ${Object.entries(b.days).sort().slice(-20).map(([d, v]: any) => `${d.slice(5)} ${v.join("/")}`).join("، ")}`]),
    "",
    "## الرئيسية: آخر ٦ أيام قصاد نفس الأيام قبلها بأسبوعين (الأكتر خسارة فوق) — نقرات/ظهور/ترتيب",
    ...homeLoss.queries.slice(0, 25).map((x: any) => `- «${x.key}»: ${x.before.join("/")} ← ${x.now.join("/")}`),
    `- الأجهزة: ${homeLoss.devices.map((x: any) => `${x.key} ${x.before.join("/")} ← ${x.now.join("/")}`).join("، ")}`,
    `- الدول: ${homeLoss.countries.map((x: any) => `${x.key} ${x.before.join("/")} ← ${x.now.join("/")}`).join("، ")}`,
    "",
    "## بحث العروض في آخر ١٠ أيام",
    ...recentShowQ.map((x: any) => `- «${x.query}» ← ${decodeURI(x.page)} — ترتيب ${x.position}، ${x.impressions} ظهور، ${x.clicks} نقرة`),
    "",
    "## البحث باسم العرض وتاريخه: جوجل بيختار أنهي صفحة؟",
    ...[["قبل ٩ ديسمبر (١٠ نوفمبر ← ٨ ديسمبر)", dated.before], ["من ٩ ديسمبر", dated.since]].flatMap(([h, rows]: any) => [`${h}:`, ...rows.map((x: any) => `- ${x.kind}: ${x.impressions} ظهور، ${x.clicks} نقرة، ${x.queries} بحث، ترتيب ${x.position}`)]),
    "",
    ...dated.queries.map((x: any) => `- «${x.query}» ← ${decodeURI(x.page)} — ترتيب ${x.position}، ${x.impressions} ظهور، ${x.clicks} نقرة`),
    "",
    "## صفحات العروض: آخر ٦ أيام قصاد الـ٦ اللي قبلهم",
    "الأكتر خسارة فوق — ظهور قبل ← ظهور دلوقتي (ترتيب قبل ← ترتيب دلوقتي)",
    ...showLoss.queries.map((x: any) => `- «${x.key}»: ${x.before} ← ${x.now} (${x.beforePos ?? "—"} ← ${x.nowPos ?? "—"})`),
    "",
    ...showLoss.pages.map((x: any) => `- ${decodeURI(x.key)}: ${x.before} ← ${x.now} (${x.beforePos ?? "—"} ← ${x.nowPos ?? "—"})`),
    "",
    "## شكل النتيجة (فيديو، نتيجة مميزة…): الـ٦ أيام دي والـ٦ اللي قبلها — ظهور/نقرات",
    ...Object.entries(showLoss.appearance.reduce((m: any, x: any) => { (m[x.kind] ||= []).push(x); return m; }, {})).map(([k, v]: any) => `- ${k}: ${v.sort((a: any, b: any) => a.date < b.date ? -1 : 1).map((x: any) => `${x.date} ${x.impressions}/${x.clicks}`).join("، ")}`),
    "",
    "## أكتر عمليات بحث",
    ...queries.slice(0, 20).map((q: any) => `- ${q.keys[0]} — ${q.clicks} نقرة، ${q.impressions} ظهور، ترتيب ${q.position.toFixed(1)}${bestPage[q.keys[0]] ? ` ← ${decodeURI(bestPage[q.keys[0]].keys[1]).replace(ORIGIN, "")}` : ""}`),
    "",
    `## اللي اتعمل تلقائي (${actions.length})`,
    ...(actions.length ? actions.map(a => `- ${a}`) : ["- مفيش"]),
    "",
    `## فرص للوصول للمركز الأول (${opportunities.length})`,
    "عمليات بحث الموقع بيظهر فيها بس مش الأول. الأهم فوق. الهدف تقوية الصفحة اللي جنبها (العنوان، الوصف، الروابط الداخلية، المحتوى) أو عمل صفحة مخصوصة لو مفيش.",
    ...opportunities.map((o: any) => {
      const was = prevDay?.queries?.[o.query];
      const move = was != null ? ` (كان ${was})` : "";
      return `- ${o.query} — ترتيب ${o.position.toFixed(1)}${move}، ${o.impressions} ظهور، ${o.clicks} نقرة${o.page ? ` ← ${decodeURI(o.page).replace(ORIGIN, "")}` : ""}`;
    }),
    "",
    `## صفحات بتظهر كتير والناس مش بتدوس عليها (${weakPages.length})`,
    "كل صفحة وعمليات البحث اللي بتظهر فيها: العنوان والوصف لازم يردوا على اللي الناس كتبته.",
    ...weakPages.map((w: any) => `- ${decodeURI(w.url).replace(ORIGIN, "")} — ${w.impressions ?? "?"} ظهور، ${w.ctr != null ? (w.ctr * 100).toFixed(1) : "?"}٪، ترتيب ${w.position != null ? w.position.toFixed(1) : "?"}: ${(w.queries || []).map((q: any) => `«${q.query}» ${q.impressions}/${q.position.toFixed(1)}`).join("، ") || w.error || "—"}`),
    "",
    "## الخليج",
    ...gulf.map((g: any) => `- ${g.name}: ${g.clicks} نقرة، ${g.impressions} ظهور، ترتيب ${g.position != null ? g.position.toFixed(1) : "—"} — ${(g.queries || []).filter((q: any) => q.position > 1.4).slice(0, 10).map((q: any) => `«${q.query}» ${q.impressions}/${q.position.toFixed(1)}`).join("، ") || g.error || "—"}`),
    "",
    `## مشاكل لازم تتصلح (${problems.length})`,
    ...(problems.length ? problems.map(p => `- ${p}`) : ["- مفيش"]),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(OUT_DIR, "search-console.md"), md);
  console.log(`[GSC] ✅ ${queries.length} queries, ${pages.length} pages, ${inspections.length} URLs inspected, ${problems.length} problems.`);
}

if (require.main === module) {
  main().catch(e => {
    console.error("[GSC] ❌", e.message);
    // The run log needs a login to read; leave the reason where the monitoring rounds look.
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(path.join(OUT_DIR, "search-console-error.txt"), `${new Date().toISOString()}\n${String(e.message).replace(/-----BEGIN[\s\S]*?-----END[^-]*-----/g, "[key]").slice(0, 1000)}\n`);
    process.exit(1);
  });
}
