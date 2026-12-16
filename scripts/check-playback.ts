// Every watch server on recent show, recap and nostalgia pages is played for real in Chrome, inside the live
// page, the way a viewer does it: open the page, pick the server, press play, and look at what the player
// fetches and says. A link that can't play twice in a row is hidden from the page until it plays again, and
// listed in _data/videoLinks.json for the owner to replace (INCIDENTS #304).
// Why: the host-level check (check-video-hosts.ts) only sees whether a host answers. On 2026-10-06 vidtube
// answered fine, but the Raw 05.10.2026 file sat on a stream server (serv-stream-cdn44.cdn-video.xyz) that
// sent no CORS header, so its player showed «This video file cannot be played (Error Code: 232011)» while
// vidtube files on other stream servers played.
//   npx tsx scripts/check-playback.ts                 (pages from the last 7 days)
//   npx tsx scripts/check-playback.ts --days 2
//   npx tsx scripts/check-playback.ts --page https://arab-wrestling.com/shows/wwe-raw-05-10-2026/
import fs from "fs";
import path from "path";
import { spawn } from "child_process";
import matter from "gray-matter";
import { pageTimes } from "../lib/page-dates.cjs";
import { showPath } from "../lib/show-permalink.cjs";
import { arabicSlug } from "../lib/slug.cjs";

const ORIGIN = "https://arab-wrestling.com";
const OUT = path.join(process.cwd(), "_data", "videoLinks.json");
const CHROMES = [process.env.CHROME_PATH || "", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export interface Evidence {
  mediaOk: string[];      // stream requests that came back 2xx
  mediaFail: string[];    // stream requests that failed (CORS, 4xx/5xx, network)
  playerErrors: string[]; // «JW Player Error …» and the like
  frameText: string;      // what the player shows
  progressed: boolean;    // the <video> moved forward
}

const MEDIA = /\.m3u8|\.ts(\?|$)|\.mp4(\?|$)|\.m4s|master\.txt|index-[^/]*\.txt|\/seg-|\/hls\d?\/|vkuser\.net\/expires|\/videoplayback|\/expires\/\d+/i;
const NOT_MEDIA = /videoPreview|get_slides|\.(jpe?g|png|webp|gif|svg|css|js|woff2?)(\?|$)/i;
export const isMedia = (u: string) => MEDIA.test(u) && !NOT_MEDIA.test(u);
// «This video file cannot be played (Error Code: 232011)» is JW Player's own message for a stream it couldn't load (a
// network or CORS failure), not a deleted file: vidmoly showed it on three new shows at 09:05 on 2026-11-14 and the same
// servers played 15 minutes later, so it counts as a player error that gets the second try (INCIDENTS #1295).
const PLAYER_FAIL = /cannot be played/i;
const DEAD = /file (was |has been )?(deleted|removed)|file (is )?not found|video (not found|is not available|has been (removed|deleted)|unavailable)|no longer available|embeds? disabled|has been deleted|does not exist|غير متوفر|تم حذف/i;
const SEGMENT = /\.ts(\?|$)|\/seg-|\.m4s/i;
const CHALLENGE = /just a moment|attention required|checking your browser|verify you are human|cf-chl/i;

const hostOf = (line: string) => { try { return new URL(line.split(" ").pop() || "").host; } catch { return ""; } };
/** StreamHG's fallback server answered with its manifest AND a piece of video, and nothing on that server failed: the
 *  stream reached the player, even if the video hadn't moved yet when the check looked. SmackDown 13.11.2026's hgcloud
 *  server got manifest + first segment from cdn-centaurus.com 20 s after the first source's CORS error, only one segment
 *  in the window, so it was hidden for the third time while it played at home (INCIDENTS #1297). */
export function fallbackArrived(ev: Evidence): boolean {
  const failed = new Set(ev.mediaFail.map(hostOf));
  return ev.mediaOk.some(seg => SEGMENT.test(seg) && !failed.has(hostOf(seg))
    && ev.mediaOk.some(m => /\.m3u8|master\.txt/i.test(m) && hostOf(m) === hostOf(seg)));
}
/** StreamHG / HGCloud and its mirror domains (the same list lib/embed.cjs turns into hgcloud.to/e/<id>). */
export const STREAMHG = /(^|\.)(hgcloud|streamhg|shgcloud|hgplayer|hgstream|hanerix)\.[a-z0-9-]+$/i;
const isStreamHG = (url?: string) => { try { return !!url && STREAMHG.test(new URL(url).host); } catch { return false; } };
/** ok: the stream really came; broken: the player or the stream says no; unknown: can't tell (never hides anything).
 *  `url` is the server being played: on StreamHG, the first source's refused stream and its logged «JW Player Error
 *  232011» are how every working file starts (it then falls back to a second stream server). On the GitHub runner
 *  that fallback often hadn't come inside the window, so four rounds of wider windows (#1293, #1294, #1297) still
 *  hid working hgcloud servers — SmackDown 13.11.2026 four times, and four more pages that played at once on the
 *  owner's Mac (INCIDENTS #1298). So on StreamHG only what the player SHOWS can say broken («file deleted», «cannot
 *  be played»); a logged error or a refused first source with nothing on screen is «still trying» = unknown. */
export function classify(ev: Evidence, url?: string): { status: "ok" | "broken" | "unknown"; reason: string } {
  if (CHALLENGE.test(ev.frameText)) return { status: "unknown", reason: "bot check on the host" };
  if (DEAD.test(ev.frameText)) return { status: "broken", reason: `the player says: ${ev.frameText.replace(/\s+/g, " ").match(DEAD)![0]}` };
  // the video moving forward, or several pieces of video arriving, beats an error the player logged on the way:
  // StreamHG (hgcloud.to) tries a first stream server that sends no CORS header, logs «JW Player Error 232011», then
  // falls back to a second one and plays — the checker hid working hgcloud servers on 40+ pages for that (INCIDENTS #1259)
  if (ev.progressed) return { status: "ok", reason: ev.playerErrors.length ? "the video plays (after the player's first source failed)" : "the video plays" };
  if (ev.playerErrors.length && (ev.mediaOk.filter(u => SEGMENT.test(u)).length >= 2 || fallbackArrived(ev))) return { status: "ok", reason: "the stream arrives (after the player's first source failed)" };
  if (PLAYER_FAIL.test(ev.frameText)) return { status: "broken", reason: `the player says: ${ev.frameText.replace(/\s+/g, " ").match(PLAYER_FAIL)![0]}` };
  if (isStreamHG(url) && (ev.playerErrors.length || ev.mediaFail.length)) return { status: "unknown", reason: `StreamHG's first source failed and its fallback hadn't come yet (${ev.playerErrors[0] || "refused stream"})` };
  if (ev.playerErrors.length) return { status: "broken", reason: ev.playerErrors[0] };
  if (ev.mediaFail.length && !ev.mediaOk.length) return { status: "broken", reason: `the stream is refused: ${ev.mediaFail[0]}` };
  if (ev.mediaOk.length) return { status: "ok", reason: "the stream arrives" };
  return { status: "unknown", reason: "no stream seen" };
}

/** A «broken» that rests only on an error the player logged (no «file deleted» text, no refused stream) gets one more
 *  try before it counts: StreamHG's fallback to its second stream server is slower on the GitHub runner than at home,
 *  so a working hgcloud server (SmackDown 13.11.2026, AEW Dynamite 06.10, Raw 28.06.2010) hit the 9-second window
 *  twice and stayed hidden while it played on the owner's Mac (INCIDENTS #1293). */
/** The second try's wait: a slow fallback (StreamHG on the GitHub runner, and sometimes at home) played in 9 s one
 *  check and not the next, so a working server collected two strikes and was hidden (SmackDown 13.11.2026, INCIDENTS #1294). */
export const RETRY_SETTLE_MS = 25000;

export function worthRetry(ev: Evidence, c: { status: string }): boolean {
  return (c.status === "broken" || c.status === "unknown") && !DEAD.test(ev.frameText) && (ev.playerErrors.length > 0 || PLAYER_FAIL.test(ev.frameText));
}

export interface LinkState { page: string; status: string; reason: string; strikes: number; since?: string; lastOk?: string; checked: string }
export interface State { checkedAt?: string; links: Record<string, LinkState>; broken: string[] }

/** Two broken checks in a row hide a link; one good check brings it back. A run where most links fail is the
 *  checker's own trouble (network, a blocked runner), so it changes nothing. */
export function nextState(prev: State, results: { url: string; page: string; status: string; reason: string }[], now = new Date().toISOString()): State {
  const links: Record<string, LinkState> = JSON.parse(JSON.stringify(prev.links || {}));
  const decided = results.filter(r => r.status !== "unknown");
  const failing = decided.filter(r => r.status === "broken").length;
  const trustworthy = decided.length < 4 || failing / decided.length <= 0.6;
  for (const r of results) {
    const was = links[r.url];
    const strikes = r.status === "broken" ? (trustworthy ? Math.min(2, (was?.strikes || 0) + 1) : was?.strikes || 0) : r.status === "ok" ? 0 : was?.strikes || 0;
    links[r.url] = {
      page: r.page, status: r.status, reason: r.reason, strikes, checked: now,
      since: strikes >= 2 ? was?.since || now : undefined,
      lastOk: r.status === "ok" ? now : was?.lastOk,
    };
  }
  const broken = Object.keys(links).filter(u => links[u].strikes >= 2).sort();
  return { checkedAt: now, links, broken };
}

/** The script that puts one server in the page's player. The button is found by its link, never by its place:
 *  the live page has a locked «سيرفر مميز» row first (no data-srv in the HTML), so «the n-th server of the HTML»
 *  is not the n-th .srv-row — every check clicked the server before it, server 1's check clicked the locked row
 *  and «no stream seen» kept hidden servers hidden for good (INCIDENTS #1236). A hidden link goes on the first
 *  button a visitor can press (never a locked one). */
export function pickServerScript(code: string): string {
  return `(()=>{const code=${JSON.stringify(code)}; const rows=[...document.querySelectorAll('.srv-row')]; const box=document.getElementById('videoEmbedBox');
    const mine=rows.find(r=>(r.dataset.srv||'').trim()===code); if(mine&&!mine.classList.contains('is-locked')){mine.click();return 'own'}
    const free=rows.find(r=>!r.classList.contains('is-locked')&&r.dataset.srv); if(free){free.dataset.srv=code;free.click();return 'borrowed'}
    if(box){box.dataset.initSrv=code;const p=document.getElementById('wdPoster'); if(p) p.click(); return 'poster'} return 'none'})()`;
}

/** The stream a player page hands its player in plain text (vidmoly: `sources: [{file: '…master.m3u8'}]`), if any. */
export function embedStream(html: string): string | null {
  const m = html.match(/sources\s*:\s*\[\s*\{\s*file\s*:\s*["']([^"']+\.(?:m3u8|mp4)[^"']*)["']/i);
  return m ? m[1] : null;
}

/** Second opinion without a browser (INCIDENTS #1235): fetch the player page, its manifest and the first piece of video
 *  the way the player would. A stream that really comes back is playing for viewers, whatever the headless Chrome said
 *  (vidmoly gave the checker «JW Player Error 232011» and later «no stream seen» while its files played at home).
 *  Anything less proves nothing: the result stays as the browser saw it. */
export async function streamProof(url: string, get: (u: string, h: Record<string, string>) => Promise<{ status: number; type: string; body: string; size: number }> = fetchPiece): Promise<boolean> {
  try {
    const origin = new URL(url).origin;
    const h = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", Referer: origin + "/", Origin: origin };
    const page = await get(url, { "User-Agent": h["User-Agent"], Referer: ORIGIN + "/" });
    if (page.status >= 400) return false;
    let next = embedStream(page.body);
    for (let hop = 0; next && hop < 3; hop++) {
      const r = await get(next, h);
      if (r.status >= 400) return false;
      if (!/mpegurl|m3u8/i.test(r.type) && !r.body.startsWith("#EXTM3U")) return /video|octet|mp2t/i.test(r.type) && r.size > 50000;
      const line = r.body.split(/\r?\n/).find(l => l && !l.startsWith("#"));
      if (!line) return false;
      next = new URL(line, next).href;
      if (!/\.m3u8/i.test(line)) { const seg = await get(next, h); return seg.status < 400 && seg.size > 50000; }
    }
  } catch {}
  return false;
}

async function fetchPiece(u: string, headers: Record<string, string>) {
  const media = !/\.m3u8|\.html?(\?|$)|\/e\/|embed/i.test(u);
  const r = await fetch(u, { headers: media ? { ...headers, Range: "bytes=0-262143" } : headers, signal: AbortSignal.timeout(20000) });
  const type = r.headers.get("content-type") || "";
  if (/text|html|mpegurl|json|javascript/i.test(type) || /\.m3u8|\.html?(\?|$)/.test(u)) { const body = await r.text(); return { status: r.status, type, body, size: body.length }; }
  const buf = await r.arrayBuffer(); return { status: r.status, type, body: "", size: buf.byteLength };
}

const deobfuscate = (s: string) => { try { return Buffer.from(s.split("").reverse().join(""), "base64").toString("utf-8"); } catch { return ""; } };
const obfuscate = (s: string) => Buffer.from(s, "utf-8").toString("base64").split("").reverse().join("");

/** The servers a page shows, in order (the page hides a broken one, so those come from the state). */
export function pageServers(html: string): string[] {
  const rows = [...html.matchAll(/class="srv-row[^"]*"[^>]*data-srv="([^"]+)"/g)].map(m => deobfuscate(m[1]));
  if (rows.length) return rows;
  const init = html.match(/data-init-srv="([^"]+)"/);
  return init ? [deobfuscate(init[1])] : [];
}

export const CHROME_START_TRIES = 120;   // × 500 ms = 60 s
export async function waitForDevtools(port: number, tries: number, pause = 500): Promise<any | null> {
  for (let k = 0; k < tries; k++) {
    await sleep(pause);
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return await r.json(); } catch {}
  }
  return null;
}

// A network blip on the sitemap must not fail the whole check: three tries, 10 s apart.
async function fetchText(u: string, tries = 3): Promise<string> {
  let err: any;
  for (let k = 0; k < tries; k++) {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(60000) }); if (r.ok) return await r.text(); err = new Error(`HTTP ${r.status} ${u}`); }
    catch (e) { err = e; }
    if (k < tries - 1) await sleep(10000);
  }
  throw err;
}

/** Every show and nostalgia page's address and when its file last really changed. */
export function contentPages(root = process.cwd()): Map<string, number> {
  const out = new Map<string, number>();
  for (const kind of ["shows", "nostalgia"]) {
    const dir = path.join(root, "content", kind);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith(".md"))) {
      const data: any = matter(fs.readFileSync(path.join(dir, f), "utf-8")).data;
      const url = data.permalink ? String(data.permalink).replace(/index\.html$/, "")
        : kind === "shows" ? showPath(f, data.title, dir) : `/nostalgia/${arabicSlug(data.title || f.replace(/\.md$/, ""))}/`;
      out.set(url, pageTimes(`./content/${kind}/${f}`, data.date, data).modified);
    }
  }
  return out;
}

/** The live pages whose own file changed inside the window. The day comes from the file, never from the sitemap's <lastmod>:
 *  that one says «16 December» on every old show since their heads changed (INCIDENTS #1690), so the check played all 620
 *  pages, ran out of its 90 minutes and saved nothing (INCIDENTS #1700). */
export function pagesInWindow(xml: string, changed: Map<string, number>, days: number, now = Date.now()): string[] {
  const cut = now - days * 86400_000;
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1]).filter(loc => {
    let p = loc.replace(ORIGIN, "");
    try { p = decodeURI(p); } catch {}
    return (changed.get(p) ?? 0) >= cut;
  });
}

async function recentPages(days: number): Promise<string[]> {
  return pagesInWindow(await fetchText(`${ORIGIN}/sitemap.xml`), contentPages(), days);
}

/** No new server is started after this long, so what was checked is always saved before the job's 90 minutes end (INCIDENTS #1700). */
export const RUN_LIMIT_MS = 60 * 60_000;

class Browser {
  ws!: WebSocket; id = 0; pend = new Map<number, (m: any) => void>(); proc: any;
  root = new Map<string, string>();            // any session → the tab it belongs to
  frames = new Map<string, string[]>();        // tab → its iframe sessions
  evidence = new Map<string, Evidence>();      // tab → what we saw
  reqs = new Map<string, string>();
  async start() {
    const bin = CHROMES.find(p => p && fs.existsSync(p));
    if (!bin) throw new Error("no Chrome found (set CHROME_PATH)");
    // Chrome on a busy runner can take longer than 30 s to open its debugging port (run 45000687145
    // died with a bare «fetch failed»): wait up to 60 s, and start a fresh Chrome once more before giving up.
    let ver: any = null;
    for (let attempt = 0; attempt < 2 && !ver; attempt++) {
      if (attempt) { try { this.proc.kill(); } catch {} }
      const port = 9400 + Math.floor(Math.random() * 500);
      const prof = fs.mkdtempSync(path.join(require("os").tmpdir(), "arw-play-"));
      this.proc = spawn(bin, [process.env.HEADLESS_ARG || "--headless", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--window-size=1280,900", "--no-sandbox", "about:blank"], { stdio: "ignore" });
      ver = await waitForDevtools(port, CHROME_START_TRIES);
    }
    if (!ver) throw new Error("Chrome did not open its debugging port (tried twice)");
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    this.ws.onmessage = (e: any) => this.onMessage(JSON.parse(String(e.data)));
    await new Promise(r => (this.ws.onopen = r));
  }
  send(method: string, params: any = {}, sessionId?: string): Promise<any> {
    return new Promise(r => { const i = ++this.id; this.pend.set(i, r); this.ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
  }
  async onMessage(m: any) {
    if (m.id && this.pend.has(m.id)) { this.pend.get(m.id)!(m); this.pend.delete(m.id); return; }
    const tab = this.root.get(m.sessionId) || m.sessionId;
    const ev = tab ? this.evidence.get(tab) : undefined;
    if (m.method === "Target.attachedToTarget") {
      const sid = m.params.sessionId;
      this.root.set(sid, tab);
      if (m.params.targetInfo.type === "iframe") this.frames.get(tab)?.push(sid);
      await this.send("Network.enable", {}, sid); await this.send("Runtime.enable", {}, sid);
      await this.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sid);
      await this.send("Runtime.runIfWaitingForDebugger", {}, sid);
      return;
    }
    if (!ev) return;
    if (m.method === "Network.requestWillBeSent") this.reqs.set(m.params.requestId, m.params.request.url);
    if (m.method === "Network.responseReceived") {
      const u = m.params.response.url, st = m.params.response.status;
      if (isMedia(u)) (st < 400 ? ev.mediaOk : ev.mediaFail).push(`${st} ${u.split("?")[0].slice(0, 120)}`);
    }
    if (m.method === "Network.loadingFailed") {
      const u = this.reqs.get(m.params.requestId) || "";
      if (isMedia(u) && m.params.errorText !== "net::ERR_ABORTED") ev.mediaFail.push(`${m.params.corsErrorStatus?.corsError || m.params.errorText} ${u.split("?")[0].slice(0, 120)}`);
    }
    if (m.method === "Runtime.consoleAPICalled") {
      const t = m.params.args.map((a: any) => a.value ?? "").join(" ");
      if (/JW Player Error \d+|MEDIA_ERR|Video\.js.*error|PLAYER_ERROR/i.test(t)) ev.playerErrors.push(t.replace(/\. For more information.*$/, "").slice(0, 120));
    }
  }
  /** Play one link inside the live page; returns what was seen. */
  /** `settleMs`: how long the video gets to move once play is pressed; the second try of a player-error-only «broken»
   *  waits longer, because StreamHG's fallback to its second stream server can take 15–20 s (INCIDENTS #1294). */
  async play(page: string, url: string, isOnPage: number, settleMs = 9000): Promise<Evidence> {
    const { result: { targetId } } = await this.send("Target.createTarget", { url: "about:blank" });
    const { result: { sessionId } } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    const ev: Evidence = { mediaOk: [], mediaFail: [], playerErrors: [], frameText: "", progressed: false };
    this.evidence.set(sessionId, ev); this.frames.set(sessionId, []); this.root.set(sessionId, sessionId);
    try {
      await this.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, sessionId);
      await this.send("Network.enable", {}, sessionId); await this.send("Runtime.enable", {}, sessionId); await this.send("Page.enable", {}, sessionId);
      await this.send("Page.navigate", { url: page }, sessionId);
      await sleep(5000);
      // the server's own button when the page shows it; a hidden (broken) link is put on the first button
      await this.send("Runtime.evaluate", { expression: pickServerScript(obfuscate(url)) }, sessionId);
      await sleep(7000);
      // a real click in the middle of the player (some players ignore script clicks), then play muted
      const r = await this.send("Runtime.evaluate", { expression: `(()=>{const f=document.getElementById('videoFrame'); if(!f) return ''; f.scrollIntoView({block:'center'}); const b=f.getBoundingClientRect(); return JSON.stringify({x:b.left+b.width/2,y:b.top+b.height/2})})()`, returnByValue: true }, sessionId);
      if (r.result?.result?.value) {
        const { x, y } = JSON.parse(r.result.result.value);
        for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await this.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }, sessionId);
      }
      await sleep(2500);
      // JW players (vidtube, vidmoly…), OK.ru's own play button, else the page's <video>
      const PLAY = `(()=>{try{ if(window.jwplayer&&jwplayer().play){jwplayer().setMute(true);jwplayer().play();return} }catch(e){}
        const ok=document.querySelector('.vid_play,.one-video-player_display-w'); if(ok&&/ok\\.ru$/.test(location.host)){ok.click()}
        const v=document.querySelector('video'); if(v){v.muted=true; v.play().catch(()=>{})} })()`;
      for (const f of this.frames.get(sessionId) || []) await this.send("Runtime.evaluate", { expression: PLAY }, f);
      const STATE = `JSON.stringify({t:(document.body&&document.body.innerText||'').slice(0,400), v:(()=>{const v=document.querySelector('video'); return v?v.currentTime:0})()})`;
      const before: Record<string, number> = {};
      for (const f of this.frames.get(sessionId) || []) { const s = await this.send("Runtime.evaluate", { expression: STATE, returnByValue: true }, f); try { before[f] = JSON.parse(s.result.result.value).v; } catch {} }
      await sleep(settleMs);
      for (const f of this.frames.get(sessionId) || []) {
        const s = await this.send("Runtime.evaluate", { expression: STATE, returnByValue: true }, f);
        try { const o = JSON.parse(s.result.result.value); ev.frameText += " " + o.t; if (o.v > 0.5 && o.v > (before[f] || 0)) ev.progressed = true; } catch {}
      }
    } finally {
      await this.send("Target.closeTarget", { targetId });
      this.evidence.delete(sessionId);
    }
    return ev;
  }
  stop() { try { this.proc.kill(); } catch {} }
}

async function main() {
  const args = process.argv.slice(2);
  const pagesArg = args.flatMap((a, i) => (a === "--page" ? [args[i + 1]] : []));
  const days = Number(args[args.indexOf("--days") + 1]) || 7;
  let prev: State = { links: {}, broken: [] };
  try { prev = JSON.parse(fs.readFileSync(OUT, "utf-8")); } catch {}
  prev.links = prev.links || {};
  const pages = pagesArg.length ? pagesArg : await recentPages(days);
  const b = new Browser(); await b.start();
  const startedAt = Date.now();
  const results: { url: string; page: string; status: string; reason: string }[] = [];
  try {
    const jobs: { page: string; url: string; index: number }[] = [];
    for (const page of pages) {
      const html = await (await fetch(page + `?t=${Date.now()}`, { signal: AbortSignal.timeout(60000) })).text().catch(() => "");
      const shown = pageServers(html);
      const hidden = Object.entries(prev.links).filter(([u, l]) => l.page === page && l.strikes >= 2 && !shown.includes(u)).map(([u]) => u);
      for (const url of [...shown, ...hidden]) jobs.push({ page, url, index: shown.indexOf(url) });
    }
    // a few players at once, each in its own tab
    const workers = Math.max(1, Number(args[args.indexOf("--parallel") + 1]) || 4);
    let next = 0;
    await Promise.all(Array.from({ length: workers }, async () => {
      while (next < jobs.length && Date.now() - startedAt < RUN_LIMIT_MS) {
        const { page, url, index } = jobs[next++];
        const ev = await b.play(page, url, index).catch((e: Error) => ({ mediaOk: [], mediaFail: [], playerErrors: [], frameText: `checker error ${e.message}`, progressed: false }));
        let c = classify(ev, url);
        if (worthRetry(ev, c)) {
          const again = await b.play(page, url, index, RETRY_SETTLE_MS).catch(() => null);
          if (again) { const c2 = classify(again, url); if (c2.status === "ok" || (c.status === "broken" && c2.status !== "broken")) c = { ...c2, reason: c2.reason + " (second try)" }; }
        }
        if (c.status !== "ok" && await streamProof(url)) c = { status: "ok", reason: "the stream comes back when fetched directly (the browser check missed it)" };
        results.push({ url, page, ...c });
        console.log(`[Play] ${c.status.padEnd(7)} ${decodeURI(page.replace(ORIGIN, ""))} ${url} — ${c.reason}`);
      }
    }));
  } finally { b.stop(); }
  const next = nextState(prev, results);
  const changed = JSON.stringify(prev.broken || []) !== JSON.stringify(next.broken)
    || results.some(r => !prev.links[r.url] || (prev.links[r.url]?.strikes || 0) !== next.links[r.url].strikes); // a link seen for the first time is recorded too, so every new show has its servers in the file (INCIDENTS #494)
  if (changed) fs.writeFileSync(OUT, JSON.stringify(next, null, 1) + "\n");
  const summary = [`# Playback check ${next.checkedAt}`, ``, `${results.length} links on ${pages.length} pages: ${results.filter(r => r.status === "ok").length} play, ${results.filter(r => r.status === "broken").length} broken, ${results.filter(r => r.status === "unknown").length} unknown`, ``, `Hidden from the site (broken twice in a row):`, ...(next.broken.length ? next.broken.map(u => `- ${u} on ${decodeURI(next.links[u].page.replace(ORIGIN, ""))} — ${next.links[u].reason}`) : ["- none"])].join("\n");
  console.log("\n" + summary);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
}

if (require.main === module) main().catch(e => { console.error("[Play]", e.message); process.exit(1); });
