// The site's own watchdog (INCIDENTS #158). The owner wants everything checked every minute,
// around the clock, forever. An AI round takes minutes and uses the plan's allowance, so the
// minute-by-minute part lives here, in the Worker that already wakes every minute, at no cost:
// it notices; the AI rounds (every half hour) and the owner read what it found and fix the cause.
//
// Every minute: the home page, the news list, the newest story and the sitemap answer 200 with
// a real page. Every five minutes: GitHub runs that failed, how long since the last story, and
// stories that went up on the site but not on every platform. Findings live in KV
// («site_health»), show in the panel's bell, are served (titles only) at /health, and a new
// problem sends the owner one Telegram message when ADMIN_TELEGRAM_CHAT_ID is set.

import { BUDGET_KEY, budgetProblems } from "./budget";
import { FAILED_KEY, jobProblems } from "./jobs";

export interface HealthProblem { key: string; code: string; title: string; detail: string; since: number }
export interface HealthState { checkedAt: number; problems: HealthProblem[]; pages?: Record<string, { status: number; ms: number }>; told?: string[] }

interface HealthEnv {
  SITE_ORIGIN: string;
  GITHUB_TOKEN: string;
  GITHUB_OWNER: string;
  GITHUB_REPO: string;
  TELEGRAM_BOT_TOKEN: string;
  ADMIN_TELEGRAM_CHAT_ID?: string;
  PUSH_KV?: KVNamespace;
}

export const HEALTH_KEY = "site_health";

/** A page counts as up when it answers 200 with an HTML document of real size, within 15 seconds. */
export async function checkPage(url: string, fetcher: typeof fetch = fetch): Promise<{ ok: boolean; status: number; ms: number }> {
  const t = Date.now();
  try {
    const r = await fetcher(url, { headers: { "Cache-Control": "no-cache", "User-Agent": "ARW-Health/1.0" }, signal: AbortSignal.timeout(15_000) });
    const body = r.ok ? await r.text() : "";
    return { ok: r.ok && /<html/i.test(body) && body.length > 1000, status: r.status, ms: Date.now() - t };
  } catch {
    return { ok: false, status: 0, ms: Date.now() - t };
  }
}

/** Workflows whose latest finished run failed (one line per workflow). */
/** Too long without a new story. Only important news is published since 2026-11-22, so a quiet night at the sources is
 *  normal: 17 gaps over 6 hours in five weeks, the longest 10.7 (INCIDENTS #1881). */
export function newsQuiet(lastAt: number, now: number): boolean {
  return lastAt > 0 && now - lastAt > 12 * 3600_000;
}

/** The live site is behind when the commit in /build.json is older than the newest one on main by more than `maxMs`.
 *  The bots push to main every few minutes, so a long gap means Cloudflare builds are failing or stuck (INCIDENTS #368). */
export function deployLag(buildCommitTimeSec: number, mainHeadMs: number, maxMs = 40 * 60_000): number {
  if (!buildCommitTimeSec || !mainHeadMs) return 0;
  const lag = mainHeadMs - buildCommitTimeSec * 1000;
  return lag > maxMs ? lag : 0;
}

/** When the «site» branch already points at a newer main commit than the live build, the visible change was handed to
 *  Cloudflare only when that «site» commit was made: the wait counts from there, not from the live build's (often much
 *  older) commit. A news story pushed 46 minutes after a run of bookkeeping-only commits was called «stuck» one minute
 *  after it went to Cloudflare (INCIDENTS #1158). Returns null when «site» is still on the live commit (old rule applies). */
export function siteHandoffLag(buildCommit: string, siteMessage: string, siteAtMs: number, nowMs: number, maxMs = 40 * 60_000): number | null {
  const of = /site-of: ([0-9a-f]{40})/.exec(String(siteMessage || ""))?.[1];
  if (!of || !buildCommit || !siteAtMs || of === buildCommit) return null;
  const lag = nowMs - siteAtMs;
  return lag > maxMs ? lag : 0;
}

/** Cloudflare FAILS every build while the bots keep moving «site» every few minutes: siteHandoffLag counts from the
 *  newest «site» commit, so the wait never reached 40 minutes and /health stayed empty while the site sat 50+ minutes on
 *  one version (every build out of memory, INCIDENTS #1301). Measured instead between the main commit the newest «site»
 *  carries («site-of: <sha> <time>») and the live build's: when that build failed and the gap is over maxMs, it is
 *  the lag. 0 otherwise (a build still running, a success, or a short gap). */
export function failingSiteLag(siteMessage: string, liveCommitTimeSec: number, staticConclusion: string, maxMs = 30 * 60_000): number {
  const t = Number(/site-of: [0-9a-f]{40} (\d+)/.exec(String(siteMessage || ""))?.[1]) || 0;
  if (!t || !liveCommitTimeSec || staticConclusion !== "failure") return 0;
  const lag = (t - liveCommitTimeSec) * 1000;
  return lag > maxMs ? lag : 0;
}

/** Cloudflare never even started a build of the newest «site» commit: GitHub lost the push webhook to Cloudflare
 *  (GitHub's Webhooks incident, 2026-11-11 20:22 UTC: two «site» commits got no build and no check run at all, and
 *  the site stayed 70 minutes on an older version — the monitor round's fixes among the waiting changes). site-branch.yml
 *  only retries a build that FAILED, and with nothing new to publish nothing would ever move «site» again.
 *  True when the «site» commit is 15+ minutes old, has no «Workers Builds: arw-site-static» check run of any state,
 *  the live build.json is on another main commit, and it is not already a retry (once only) (INCIDENTS #1245). */
/** The check run of a «site» build: Cloudflare's own (Workers Builds) until 2026-11-22, then GitHub's free build
 *  (.github/workflows/site-build.yml): Cloudflare charged for every build minute over 6,000 a month (INCIDENTS #1476). */
export const STATIC_BUILD = /^(Workers Builds|Site Build): arw-site-static$/;

export function missedSiteBuild(siteMessage: string, siteAtMs: number, staticRuns: number, liveCommit: string, nowMs: number, minMs = 15 * 60_000): boolean {
  const msg = String(siteMessage || "");
  const of = /site-of: ([0-9a-f]{40})/.exec(msg)?.[1];
  if (!of || !liveCommit || of === liveCommit || /site-retry/.test(msg)) return false;
  if (!siteAtMs || nowMs - siteAtMs < minMs) return false;
  return staticRuns === 0;
}

/** The retry commit: same tree, same parent (main), same «site-of» line, first line marked [site-retry]. */
export function siteRetryMessage(siteMessage: string): string {
  return String(siteMessage || "").replace(/^([^\n]*)/, "$1 [site-retry]");
}

/** Files whose change makes no visible difference on the site (same list as .github/workflows/site-branch.yml, which skips the rebuild for them). */
const INVISIBLE = /^(_data\/publish-state\.json|_data\/deliveries\/.*|worker\/.*|media-worker\/.*|seo\/.*|reports\/.*|editorial\/.*|content\/images\/.*|dist\/videos\/.*|watcher-state\.json|watcher-outcomes\.json|watcher-feed(-[a-z]+)?\.json|ringsidenews-state\.json|wrestlinginc-state\.json|live-results-state\.json|_data\/duplicate-skips\.json|\.github\/.*)$/;
/** True when every changed file is bookkeeping, so the live site being "behind" main is expected (INCIDENTS #379). */
export function onlyBookkeeping(files: any[] | undefined | null): boolean {
  return Array.isArray(files) && files.length > 0 && files.length < 300 && files.every(f => INVISIBLE.test(String(f?.filename || "")));
}

export function failedWorkflows(runs: any[]): { name: string; at: number; url: string; id: number; attempt: number }[] {
  const latest = new Map<string, any>();
  for (const r of runs) if (r?.status === "completed" && !latest.has(r.name)) latest.set(r.name, r);
  return [...latest.values()].filter(r => r.conclusion === "failure" || r.conclusion === "timed_out")
    .map(r => ({ name: String(r.name), at: Date.parse(r.updated_at || r.created_at) || 0, url: String(r.html_url || ""), id: Number(r.id) || 0, attempt: Number(r.run_attempt) || 1 }));
}

/** Every failed job stopped while fetching the repository, before any step of ours: on 2026-12-19 the daily «Search
 *  Console Report» died in «Checkout repository» (three connection time-outs to github.com) and waited for a person
 *  to start it again (INCIDENTS #1795). */
export function diedBeforeOurSteps(jobs: any[] | undefined | null): boolean {
  const bad = (x: any) => x?.conclusion === "failure" || x?.conclusion === "timed_out";
  const failed = (jobs || []).filter(bad);
  return failed.length > 0 && failed.every(j => /^(Set up job|Checkout( repository)?|Run actions\/checkout@.*)$/i.test(String((j.steps || []).find(bad)?.name || "")));
}

/**
 * A run GitHub never started (zero jobs, «workflow file issue») is GitHub's outage, not the site's: on 2026-11-09
 * an Actions incident failed «SEO New Shows», «Playback Check» and «Publishing regression checks» at startup and
 * each sat in the panel as an open problem. Such a run is re-run (up to the third attempt) and not reported.
 * The same goes for a run whose machine could not reach GitHub to fetch the repository (diedBeforeOurSteps). From the
 * third attempt on that one is reported, in case it isn't an outage after all.
 */
export async function dropGithubOutages<T extends { id: number; attempt: number }>(failed: T[], api: (path: string, init?: RequestInit) => Promise<Response>): Promise<T[]> {
  const kept: T[] = [];
  for (const f of failed) {
    const jobs: any = f.id ? await api(`/actions/runs/${f.id}/jobs?per_page=100`).then(r => (r.ok ? r.json() : null)).catch(() => null) : null;
    if (jobs && jobs.total_count === 0) {
      if (f.attempt < 3) await api(`/actions/runs/${f.id}/rerun`, { method: "POST" }).catch(() => null);
      continue;
    }
    if (f.attempt < 3 && diedBeforeOurSteps(jobs?.jobs)) {
      const again = await api(`/actions/runs/${f.id}/rerun-failed-jobs`, { method: "POST" }).catch(() => null);
      if (again?.ok) continue;
    }
    kept.push(f);
  }
  return kept;
}

/**
 * A news bot's run whose download of the repository hangs (normally 2-4 minutes): on 2026-12-27 «Fightful News Auto Watcher»
 * sat 25 minutes in «Checkout repository» while every newer run waited behind it and was cancelled (INCIDENTS #1898). A run
 * still downloading after maxMs is cancelled, and the one waiting starts at once. Only the news bots, only that step.
 */
export async function cancelHungDownloads(running: any[] | undefined | null, api: (path: string, init?: RequestInit) => Promise<Response>, now: number, maxMs = 9 * 60_000): Promise<number[]> {
  const cancelled: number[] = [];
  for (const r of running || []) {
    if (r?.status !== "in_progress" || !/^(Fightful News|Ringside News|Wrestling Inc) Auto Watcher$/.test(String(r.name)) || !(now - Date.parse(r.run_started_at || r.created_at) > maxMs)) continue;
    const jobs: any = await api(`/actions/runs/${r.id}/jobs`).then(x => (x.ok ? x.json() : null)).catch(() => null);
    const step = (jobs?.jobs || []).flatMap((j: any) => j.steps || []).find((s: any) => s?.status === "in_progress");
    if (!/^Checkout( repository)?$/.test(String(step?.name || "")) || !(now - Date.parse(step.started_at) > maxMs)) continue;
    const res = await api(`/actions/runs/${r.id}/cancel`, { method: "POST" }).catch(() => null);
    if (res?.ok) cancelled.push(Number(r.id));
  }
  return cancelled;
}

const PLATFORMS = ["telegram", "facebook", "instagram"] as const;
const PLATFORM_AR: Record<string, string> = { telegram: "تيليجرام", facebook: "فيسبوك", instagram: "إنستغرام" };

/**
 * Stories that some platform still lacks an hour after they could go out, not held. «Could go out»
 * is the later of publishing and the release from a hold: seven NXT stories the owner released
 * together were called stuck on Instagram eight minutes later (INCIDENTS #158).
 */
/**
 * The GitHub key the panel's server uses for every save, social post and bot trigger. It expired at 05:00 UTC on
 * 2026-10-13 and everything stopped quietly — the panel only said «GitHub 401» and /health said all was fine
 * (INCIDENTS #481). A refused key is a problem at once; a key GitHub says expires within 14 days is one too.
 */
export function githubKeyProblems(status: number, expiration: string | null, now = Date.now()): { key: string; code: string; title: string; detail: string }[] {
  if (status === 401) return [{ key: "github_key", code: "github_key", title: "مفتاح جيت هاب انتهى أو اتلغى: الحفظ من اللوحة والنشر على السوشيال واقفين", detail: "اعمل مفتاح جديد من غير تاريخ انتهاء وحطه في إعدادات خادم اللوحة على كلاودفلير باسم GITHUB_TOKEN" }];
  const at = expiration ? Date.parse(expiration.replace(" UTC", "Z").replace(" ", "T")) : NaN;
  if (Number.isFinite(at) && at - now < 14 * 86400_000) {
    const days = Math.max(0, Math.ceil((at - now) / 86400_000));
    return [{ key: "github_key", code: "github_key", title: `مفتاح جيت هاب هينتهي ${days <= 1 ? "خلال يوم" : `خلال ${days} أيام`}: بعدها الحفظ من اللوحة والنشر على السوشيال هيقفوا`, detail: "اعمل مفتاح جديد من غير تاريخ انتهاء وحطه مكانه في إعدادات خادم اللوحة على كلاودفلير (GITHUB_TOKEN)" }];
  }
  return [];
}

export function stuckOnSocial(items: any[], state: any, keyOf: (it: any) => string, now = Date.now(), igAllows: (priority: unknown) => boolean = () => true, fileOf: (it: any) => string = () => ""): { title: string; missing: string[] }[] {
  const waiting: { title: string; missing: string[]; from: number }[] = [];
  for (const it of items) {
    const pub = Date.parse(it?.published_at || it?.date || "") || 0;
    // Shows and recaps too: the WWE Money in the Bank show sat off social for an hour and nothing said so (INCIDENTS #421)
    const kind = it.kind || "news";
    if (!pub || !["news", "show", "recap"].includes(kind)) continue;
    // A story whose title (and URL) was edited after posting is found by its file, like the poster does —
    // Tony Khan's «Being The Elite» story was called «not on Telegram» after a title fix (INCIDENTS #237)
    const f = fileOf(it);
    const key = (f && state?.byFile?.[f]) || keyOf(it);
    const h = state?.held?.[key];
    if (h && !h.releasedAt) continue;
    const from = Math.max(pub, Number(h?.releasedAt) || 0);
    // Only while the poster can still send it — 3 hours for a story, 12 for a show or recap (runWatcherPoll's windows).
    // Past that it is never coming, and the alert only made the hourly round think the Worker needed a redeploy.
    const window = (kind === "news" ? 3 : 12) * 3600_000;
    if (now - from > window) continue;
    const missing = PLATFORMS.filter(p => !Number(state?.[p]?.[key]));
    // Today's Instagram posts are rationed by importance (#162): a story its priority keeps off
    // Instagram isn't waiting for it.
    // The worker tries Instagram for 3 hours after a story could go out (12 for a show); past that
    // it is never coming, by design, and not «stuck» (INCIDENTS #190).
    const due = missing.filter(p => p !== "instagram" || kind !== "news" || igAllows(it.social_priority));
    if (due.length) waiting.push({ title: String(it.title || "").slice(0, 120), missing: due, from });
  }
  // Instagram takes a limited number of posts a day, so the site sends it the newest stories first
  // and older ones may never go — by design. Missing Instagram is a fault only when Instagram has
  // posted nothing for an hour while stories wait (the 16:30 bell was full of rationed stories).
  const lastIg = Math.max(0, ...Object.values(state?.instagram || {}).map(Number).filter(Number.isFinite));
  const igStalled = now - lastIg > 60 * 60_000;
  return waiting
    .map(w => ({ ...w, missing: w.missing.filter(p => p !== "instagram" || igStalled) }))
    .filter(w => w.missing.length && now - w.from >= 60 * 60_000)
    .map(w => ({ title: w.title, missing: w.missing.map(p => PLATFORM_AR[p]) }));
}

/** Merge this check's findings into the running list: keep «since» for problems still open. */
export function mergeProblems(prev: HealthProblem[], found: Omit<HealthProblem, "since">[], codes: string[], now = Date.now()): HealthProblem[] {
  const kept = prev.filter(p => !codes.includes(p.code)); // problems this check doesn't own stay as they were
  const since = new Map(prev.map(p => [p.key, p.since]));
  return [...kept, ...found.map(p => ({ ...p, since: since.get(p.key) || now }))];
}

async function readHealth(env: HealthEnv): Promise<HealthState> {
  try { return JSON.parse((await env.PUSH_KV!.get(HEALTH_KEY)) || "") as HealthState; } catch { return { checkedAt: 0, problems: [] }; }
}

export async function runSiteHealthCheck(env: HealthEnv, minute: number, keyOf: (it: any) => string, readState: () => Promise<any>, igRule: () => Promise<(priority: unknown) => boolean> = async () => () => true, fileOf: (it: any) => string = () => ""): Promise<void> {
  if (!env.PUSH_KV) return;
  try {
    const now = Date.now();
    const prev = await readHealth(env);
    let problems = prev.problems || [];
    const origin = env.SITE_ORIGIN.replace(/\/+$/, "");
    const bust = (u: string) => `${u}${u.includes("?") ? "&" : "?"}_h=${now}`;

    // ── every minute: the pages people open ──
    const feed: any[] = await fetch(bust(`${origin}/watcher-recent-content.json`)).then(r => (r.ok ? r.json() : [])).catch(() => []) as any[];
    const newest = (Array.isArray(feed) ? feed : []).filter(it => it?.url).sort((a, b) => (Date.parse(b.published_at || b.date) || 0) - (Date.parse(a.published_at || a.date) || 0))[0];
    const pages: [string, string][] = [["الصفحة الرئيسية", "/"], ["صفحة الأخبار", "/news/"], ["خريطة الموقع", "/sitemap.xml"]];
    if (newest) pages.push(["آخر خبر", String(newest.url)]);
    const results = await Promise.all(pages.map(async ([name, p]) => {
      const res = p.endsWith(".xml")
        ? await fetch(bust(origin + encodeURI(decodeURI(p)))).then(r => ({ ok: r.ok, status: r.status, ms: 0 })).catch(() => ({ ok: false, status: 0, ms: 0 }))
        : await checkPage(bust(origin + encodeURI(decodeURI(p))));
      return { name, p, ...res };
    }));
    const pageInfo: Record<string, { status: number; ms: number }> = {};
    for (const r of results) pageInfo[r.p] = { status: r.status, ms: r.ms };
    const down = results.filter(r => !r.ok).map(r => ({ key: `page:${r.p}`, code: "page_down", title: `${r.name} مش بتفتح`, detail: r.status ? `رد الموقع ${r.status}` : "الموقع مردّش خلال ١٥ ثانية" }));
    const slow = results.filter(r => r.ok && r.ms > 8000).map(r => ({ key: `slow:${r.p}`, code: "page_slow", title: `${r.name} بطيئة جدًا`, detail: `فتحت في ${Math.round(r.ms / 1000)} ثانية` }));
    problems = mergeProblems(problems, [...down, ...slow], ["page_down", "page_slow"], now);
    if (!Array.isArray(feed) || !feed.length) problems = mergeProblems(problems, [{ key: "feed", code: "feed_missing", title: "لستة الأخبار الأخيرة مش بتتقرا", detail: "watcher-recent-content.json" }], ["feed_missing"], now);
    else problems = mergeProblems(problems, [], ["feed_missing"], now);

    // ── every five minutes: bots, freshness, platforms ──
    if (minute % 5 === 0) {
      const runsRes = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/actions/runs?per_page=40`, {
        headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot" },
      }).catch(() => null);
      // The key every save and social post goes through: refused, or expiring within two weeks (INCIDENTS #481)
      if (runsRes) problems = mergeProblems(problems, githubKeyProblems(runsRes.status, runsRes.headers.get("github-authentication-token-expiration"), now), ["github_key"], now);
      const runs = runsRes && runsRes.ok ? await runsRes.json().catch(() => null) as any : null;
      if (runs?.workflow_runs) {
        const api = (path: string, init: RequestInit = {}) => fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}${path}`, {
          ...init, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot" },
        });
        const running: any = await api("/actions/runs?status=in_progress&per_page=50").then(r => (r.ok ? r.json() : null)).catch(() => null);
        await cancelHungDownloads(running?.workflow_runs, api, now);
        const failed = (await dropGithubOutages(failedWorkflows(runs.workflow_runs), api)).map(f => ({ key: `ci:${f.name}`, code: "ci_failed", title: `تشغيل «${f.name}» فشل`, detail: f.url }));
        problems = mergeProblems(problems, failed, ["ci_failed"], now);
      }
      const build: any = await fetch(bust(`${origin}/build.json`)).then(r => (r.ok ? r.json() : null)).catch(() => null);
      const head: any = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/commits/main`, {
        headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot" },
      }).then(r => (r.ok ? r.json() : null)).catch(() => null);
      let lag = deployLag(Number(build?.commitTime), Date.parse(head?.commit?.committer?.date || ""));
      if (lag && build?.commit) {
        // the bots push bookkeeping to main all the time and site-branch.yml rightly doesn't rebuild for it
        const cmp: any = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/compare/${build.commit}...main`, {
          headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot" },
        }).then(r => (r.ok ? r.json() : null)).catch(() => null);
        if (onlyBookkeeping(cmp?.files)) lag = 0;
      }
      if (lag && build?.commit) {
        const site: any = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/commits/site`, {
          headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot" },
        }).then(r => (r.ok ? r.json() : null)).catch(() => null);
        const handoff = siteHandoffLag(String(build.commit), String(site?.commit?.message || ""), Date.parse(site?.commit?.committer?.date || ""), now);
        if (handoff !== null) lag = handoff;
      }
      if (!lag && build?.commit) {
        const site: any = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/commits/site`, {
          headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot" },
        }).then(r => (r.ok ? r.json() : null)).catch(() => null);
        if (site?.sha && /site-of: /.test(String(site?.commit?.message || ""))) {
          const runs: any = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/commits/${site.sha}/check-runs?per_page=100`, {
            headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot" },
          }).then(r => (r.ok ? r.json() : null)).catch(() => null);
          const run = (Array.isArray(runs?.check_runs) ? runs.check_runs : []).find((c: any) => STATIC_BUILD.test(String(c?.name)));
          lag = failingSiteLag(String(site.commit.message), Number(build.commitTime), String(run?.conclusion || ""));
        }
      }
      // A «site» commit Cloudflare never heard of (lost webhook): send the same content again as a new «site» commit
      if (build?.commit) {
        const gh = (path: string, init: RequestInit = {}) => fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}${path}`, {
          ...init, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "arw-site-bot", "Content-Type": "application/json" },
        });
        const site: any = await gh(`/commits/site`).then(r => (r.ok ? r.json() : null)).catch(() => null);
        const msg = String(site?.commit?.message || "");
        const siteAt = Date.parse(site?.commit?.committer?.date || "");
        if (site?.sha && /site-of: /.test(msg) && !/site-retry/.test(msg) && now - siteAt >= 15 * 60_000 && String(build.commit) !== (/site-of: ([0-9a-f]{40})/.exec(msg)?.[1] || "")) {
          const runs: any = await gh(`/commits/${site.sha}/check-runs?per_page=100`).then(r => (r.ok ? r.json() : null)).catch(() => null);
          const staticRuns = Array.isArray(runs?.check_runs) ? runs.check_runs.filter((c: any) => STATIC_BUILD.test(String(c?.name))).length : -1;
          if (missedSiteBuild(msg, siteAt, staticRuns, String(build.commit), now)) {
            const made: any = await gh(`/git/commits`, { method: "POST", body: JSON.stringify({ message: siteRetryMessage(msg), tree: site.commit.tree.sha, parents: (site.parents || []).map((p: any) => p.sha) }) }).then(r => (r.ok ? r.json() : null)).catch(() => null);
            // «site» must not have moved meanwhile: a newer «site» commit is never replaced by the retry
            const still: any = await gh(`/git/ref/heads/site`).then(r => (r.ok ? r.json() : null)).catch(() => null);
            if (made?.sha && still?.object?.sha === site.sha) {
              const moved = await gh(`/git/refs/heads/site`, { method: "PATCH", body: JSON.stringify({ sha: made.sha, force: true }) }).then(r => r.ok).catch(() => false);
              console.log(`[health] Cloudflare never built site ${String(site.sha).slice(0, 10)}: sent again as ${String(made.sha).slice(0, 10)} (${moved ? "ok" : "refused"})`);
            }
          }
        }
      }
      problems = mergeProblems(problems, lag ? [{ key: "deploy", code: "deploy_stale", title: "الموقع واقف على نسخة قديمة — بناء Cloudflare بيفشل أو متعطل", detail: `آخر نسخة ظاهرة أقدم من آخر تعديل بـ ${Math.round(lag / 60000)} دقيقة` }] : [], ["deploy_stale"], now);
      const lastAt = newest ? Date.parse(newest.published_at || newest.date) || 0 : 0;
      const quiet = newsQuiet(lastAt, now);
      // the 5-dollar ceiling (worker/src/budget.ts, INCIDENTS #1477)
      const budget = await env.PUSH_KV.get(BUDGET_KEY).then(t => (t ? JSON.parse(t) : null)).catch(() => null);
      problems = mergeProblems(problems, budgetProblems(budget, now), ["budget_high"], now);
      const lost = await env.PUSH_KV.get(FAILED_KEY).then(t => (t ? JSON.parse(t) : null)).catch(() => null);
      problems = mergeProblems(problems, jobProblems(lost, now), ["jobs_failed"], now);
      problems = mergeProblems(problems, quiet ? [{ key: "stale", code: "news_stale", title: "مفيش خبر جديد نزل من أكتر من ١٢ ساعة", detail: `آخر خبر: ${String(newest?.title || "").slice(0, 100)}` }] : [], ["news_stale"], now);
      const state = await readState().catch(() => null);
      // the owner stopped social posting for now (KV social:paused): nothing is «stuck»; and once it's back, what came out
      // while it was off is not owed to the platforms (KV social:resume-from)
      const paused = env.PUSH_KV ? await env.PUSH_KV.get("social:paused").catch(() => null) : null;
      const resumeFrom = env.PUSH_KV ? Number(await env.PUSH_KV.get("social:resume-from").catch(() => null)) || 0 : 0;
      if (paused) problems = mergeProblems(problems, [], ["social_stuck"], now);
      else if (state) {
        const igAllows = await igRule().catch(() => () => true);
        const fresh = (Array.isArray(feed) ? feed : []).filter((it: any) => !resumeFrom || (Date.parse(it.published_at || it.date) || 0) >= resumeFrom);
        const stuck = stuckOnSocial(fresh, state, keyOf, now, igAllows, fileOf)
          .map(s => ({ key: `social:${s.title}`, code: "social_stuck", title: `«${s.title}» منزلش على ${s.missing.join(" و")}`, detail: "عدّى عليه أكتر من ساعة على الموقع ومش محجوز" }));
        problems = mergeProblems(problems, stuck, ["social_stuck"], now);
      }
    }

    // One Telegram message per problem (not one a minute), when the owner's chat is set. A page
    // that fails once is often a blip: it is told only after failing for two minutes.
    const told = (prev.told || []).filter(k => problems.some(p => p.key === k));
    const tell = problems.filter(p => !told.includes(p.key) && (!p.code.startsWith("page_") || now - p.since >= 90_000));
    if (tell.length && env.ADMIN_TELEGRAM_CHAT_ID) {
      const text = `🩺 حارس الموقع:\n${tell.map(p => `• ${p.title}${p.detail && !p.detail.startsWith("http") ? ` (${p.detail})` : ""}`).join("\n")}`;
      const sent = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.ADMIN_TELEGRAM_CHAT_ID, text }),
      }).then(r => r.ok).catch(() => false);
      if (sent) told.push(...tell.map(p => p.key));
    }
    const next: HealthState = { checkedAt: now, problems, pages: pageInfo, told };
    // KV allows a limited number of writes a day: write when something changed, else every 10 minutes.
    const sig = (h: HealthState) => JSON.stringify([(h.problems || []).map(p => p.key).sort(), (h.told || []).slice().sort()]);
    if (sig(next) !== sig(prev) || minute % 10 === 0) await env.PUSH_KV.put(HEALTH_KEY, JSON.stringify(next));
  } catch {
    // A broken watchdog must never break the minute tick.
  }
}

/** What /health and the panel show: open problems, oldest first. */
export async function siteHealth(env: HealthEnv): Promise<HealthState> {
  if (!env.PUSH_KV) return { checkedAt: 0, problems: [] };
  const h = await readHealth(env);
  return { checkedAt: h.checkedAt || 0, problems: (h.problems || []).slice().sort((a, b) => a.since - b.since), pages: h.pages };
}
