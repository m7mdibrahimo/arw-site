// arw-media: serves the site's original pictures (/content/images/*) and show reels (/videos/*) at their usual
// addresses, so the Pages build no longer carries ~800 MB of them (INCIDENTS #312). A file comes from R2; the first
// request for a file R2 doesn't have yet takes it from the repo (the bots and the panel keep committing there) and
// stores it in R2 for every request after.
import { WIDTHS, widthFor } from "./sizes";
import { backupMedia } from "./backup";
import LEGACY from "./legacy-img.json";
export interface Env { MEDIA?: R2Bucket; MEDIA_BACKUP?: R2Bucket; REPO_RAW: string; GITHUB_OWNER: string; GITHUB_REPO: string }

// The resized copies the build used to make (/img/<hash>-<width>.<ext>, INCIDENTS #369): Google, shares and old pages
// still ask for them. Each name → its original and width, so they are served by the same resizing as «?w=».
const LEGACY_IMG = LEGACY as unknown as Record<string, [string, number]>;
const RESIZED_CACHE = "public, max-age=2592000, stale-while-revalidate=86400";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml",
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", json: "application/json",
};
const CACHE = "public, max-age=86400, stale-while-revalidate=3600";

/** «/content/images/a.jpg» → «content/images/a.jpg», «/videos/r.mp4» → «dist/videos/r.mp4»; anything else → null. */
export function repoPathOf(pathname: string): string | null {
  let p: string;
  try { p = decodeURIComponent(pathname); } catch { return null; }
  if (p.includes("..") || p.includes("\\")) return null;
  const m = p.match(/^\/(content\/images|videos)\/(.+)$/);
  if (!m || !m[2] || m[2].endsWith("/")) return null;
  return (m[1] === "videos" ? "dist/videos/" : "content/images/") + m[2];
}

const typeOf = (key: string) => TYPES[(key.split(".").pop() || "").toLowerCase()] || "application/octet-stream";

function headersFor(key: string, extra: Record<string, string> = {}): Headers {
  const h = new Headers({ "Content-Type": typeOf(key), "Cache-Control": CACHE, "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff", "Access-Control-Allow-Origin": "*", "X-Served-By": "arw-media", ...extra });
  return h;
}

/** A GitHub token that can write to the repo: GitHub Actions' own token (the bots) or the panel's. The collaborators
 *  list answers only to write access, public repo or not (the same check as worker/src/delivery.ts authorizeAdmin). */
async function canWriteRepo(auth: string | null, env: Env): Promise<boolean> {
  if (!auth?.startsWith("Bearer ") || auth.length < 15) return false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/collaborators?per_page=1`, {
      headers: { Authorization: auth, Accept: "application/vnd.github+json", "User-Agent": "arw-media" },
    }).catch(() => null);
    if (r?.ok) return true;
    if (r && r.status < 500 && r.status !== 429) return false;
    await new Promise(res => setTimeout(res, 500 * (attempt + 1)));
  }
  return false;
}

/** PUT /upload/content/images/<name> or /upload/videos/<name> — the bots and the panel store a new file in R2.
 *  DELETE the same path removes one. A file is never overwritten unless «?replace=1». */
async function upload(req: Request, env: Env): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
  if (!env.MEDIA) return json({ ok: false, error: "no R2 binding" }, 500);
  const url = new URL(req.url);
  const key = repoPathOf(url.pathname.replace(/^\/upload/, ""));
  if (!key) return json({ ok: false, error: "bad path" }, 400);
  if (!(await canWriteRepo(req.headers.get("Authorization"), env))) return json({ ok: false, error: "forbidden" }, 403);
  // a replaced or deleted picture's stored sizes go too (made again from the new one on the next request)
  const dropSized = () => (isPicture(key) ? env.MEDIA!.delete(WIDTHS.map((w) => sizedKeyOf(key, w))).catch(() => {}) : Promise.resolve());
  if (req.method === "DELETE") {
    await env.MEDIA.delete(key); await dropSized();
    // «?backup=1»: the backup copy goes too — only for a story's picture the 30-day expiry removed (scripts/expire-news.ts),
    // so the backup keeps what the site still has instead of growing forever (INCIDENTS #1507)
    const backup = url.searchParams.get("backup") === "1" && key.startsWith("content/images/") && env.MEDIA_BACKUP;
    if (backup) await backup.delete(key);
    return json({ ok: true, key, deleted: true, backup: !!backup });
  }
  let body = await req.arrayBuffer();
  if (!body.byteLength || body.byteLength > 95 * 1024 * 1024) return json({ ok: false, error: "empty or too big" }, 400);
  if (url.searchParams.get("replace") !== "1" && (await env.MEDIA.head(key))) return json({ ok: true, key, existed: true });
  // a big picture is stored small, whoever sends it (INCIDENTS #372)
  let contentType = typeOf(key);
  const before = body.byteLength;
  if (isPicture(key)) {
    try {
      const { compressOriginal } = await import("./resize");
      const small = await compressOriginal(body, contentType);
      if (small) { body = small; contentType = "image/jpeg"; }
    } catch (e: any) { console.log(`[media] compress ${key}: ${e?.message || e}`); }
  }
  await env.MEDIA.put(key, body, { httpMetadata: { contentType, cacheControl: CACHE }, customMetadata: { checked: "1" } });
  if (url.searchParams.get("replace") === "1") await dropSized();
  return json({ ok: true, key, bytes: body.byteLength, ...(before !== body.byteLength ? { compressedFrom: before } : {}) });
}

/** Reels are needed only while they're posted to the social networks (which keep their own copy): R2 keeps them
 *  30 days, so the bucket stays inside its free 10 GB for good (pictures grow ~2 GB a year, reels ~5 GB). */
// (not exported: the Workers runtime refuses a module whose exports aren't handlers or functions — INCIDENTS #369)
const REEL_DAYS = 30;
async function pruneReels(env: Env): Promise<number> {
  if (!env.MEDIA) return 0;
  const cut = Date.now() - REEL_DAYS * 86400_000;
  let cursor: string | undefined, gone = 0;
  do {
    const page = await env.MEDIA.list({ prefix: "dist/videos/", cursor, limit: 1000 });
    const old = page.objects.filter(o => o.key.endsWith(".mp4") && o.uploaded.getTime() < cut).map(o => o.key);
    if (old.length) { await env.MEDIA.delete(old); gone += old.length; }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return gone;
}

/** A stored file, read through R2's passing hiccups: R2 answered «internal error (10001)» for a minute on 7 Dec 2026 and
 *  102 pictures failed for visitors (INCIDENTS #1572). One more try, then the backup bucket, which holds every picture
 *  the site uses; null only when the file truly isn't there. */
export async function readStored(env: Env, key: string, opts: R2GetOptions = {}): Promise<R2ObjectBody | R2Object | null> {
  let failed: unknown = null;
  for (let i = 0; i < 2 && env.MEDIA; i++) {
    try { return await env.MEDIA.get(key, opts); } catch (e) { failed = e; await new Promise(r => setTimeout(r, 150)); }
  }
  if (env.MEDIA_BACKUP && key.startsWith("content/images/")) {
    try { const b = await env.MEDIA_BACKUP.get(key, opts); if (b) return b; } catch {}
  }
  if (failed) throw failed;
  return null;
}

/** The original, from R2 or (first time) the repo — the same two places as a plain request */
async function original(key: string, env: Env, ctx: ExecutionContext): Promise<{ buf: ArrayBuffer; type: string } | null> {
  if (env.MEDIA) {
    const obj = await readStored(env, key) as R2ObjectBody | null;
    if (obj) return { buf: await obj.arrayBuffer(), type: obj.httpMetadata?.contentType || typeOf(key) };
  }
  const res = await fetch(`${env.REPO_RAW.replace(/\/$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`, { cache: "no-store" });
  if (!res.ok) return null;
  const buf = await res.arrayBuffer();
  if (env.MEDIA) ctx.waitUntil(env.MEDIA.put(key, buf, { httpMetadata: { contentType: typeOf(key), cacheControl: CACHE } }));
  return { buf, type: typeOf(key) };
}

/** Where a resized copy is kept in R2: «sized/<width>/<name>.webp». Not under «content/», so the hourly backup leaves
 *  it alone (it is made again from the original whenever it's missing). */
export function sizedKeyOf(key: string, width: number): string {
  return `sized/${width}/${key.replace(/^content\/images\//, "")}.webp`;
}

/** One picture at one width, as WebP. Made ONCE and kept in R2 (sized/…), then in the edge cache of each data centre.
 *  Before, only the edge cache kept it: every data centre resized every picture again, ~67 million CPU-milliseconds a
 *  month, over twice what the 5-dollar plan includes (INCIDENTS #1477). If resizing fails the original is sent, so a
 *  picture is never missing. */
async function serveSized(req: Request, env: Env, ctx: ExecutionContext, key: string, width: number): Promise<Response> {
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  const cacheKey = new Request(`${new URL(req.url).origin}/${key}?w=${width}`, { method: "GET" });
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return req.method === "HEAD" ? new Response(null, hit) : hit;
  }
  const keep = (r: Response) => { if (cache) ctx.waitUntil(cache.put(cacheKey, r.clone())); return req.method === "HEAD" ? new Response(null, r) : r; };
  const stored = env.MEDIA ? await env.MEDIA.get(sizedKeyOf(key, width)).catch(() => null) : null;
  if (stored) {
    return keep(new Response(stored.body, { status: 200, headers: headersFor(key, { "Content-Type": "image/webp", "Cache-Control": RESIZED_CACHE, "Content-Length": String(stored.size), "X-Resized": String(width), "X-Sized-From": "r2" }) }));
  }
  if (await resizeBraked(env)) return new Response(null, { status: 302, headers: { Location: "/" + key.split("/").map(encodeURIComponent).join("/"), "Cache-Control": "public, max-age=600" } });
  const src = await original(key, env, ctx);
  if (!src) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  let res: Response;
  try {
    // (loaded only when a size is asked for: the codecs are WebAssembly, and the module stays importable in tests)
    const { resizedWebp } = await import("./resize");
    const webp = await resizedWebp(src.buf, src.type, width);
    res = new Response(webp, { status: 200, headers: headersFor(key, { "Content-Type": "image/webp", "Cache-Control": RESIZED_CACHE, "Content-Length": String(webp.byteLength), "X-Resized": String(width) }) });
    if (env.MEDIA) ctx.waitUntil(env.MEDIA.put(sizedKeyOf(key, width), webp, { httpMetadata: { contentType: "image/webp", cacheControl: RESIZED_CACHE } }).catch(() => {}));
  } catch (e: any) {
    console.log(`[media] resize ${key} @${width}: ${e?.message || e}`);
    return new Response(req.method === "HEAD" ? null : src.buf, { status: 200, headers: headersFor(key, { "Content-Type": src.type, "Cache-Control": "public, max-age=3600", "X-Resized": "failed" }) });
  }
  return keep(res);
}

/** The usage brake (INCIDENTS #1477): «status/budget.json» in R2, written by arw-site-bot's daily usage check, says
 *  whether this month's CPU time is close to what the 5-dollar plan includes. While it is, a picture that has no stored
 *  copy yet is not resized: the visitor gets the original (already ≤1280×720, ~150 KB), which costs no CPU. Read at most
 *  once every 10 minutes per isolate. */
let brake = { at: 0, on: false };
async function resizeBraked(env: Env, now = Date.now()): Promise<boolean> {
  if (now - brake.at < 600_000) return brake.on;
  let on = false;
  try { const o = await env.MEDIA?.get("status/budget.json"); const b: any = o ? await o.json() : null; on = !!(b && b.brakeCpu); } catch { on = false; }
  brake = { at: now, on };
  return on;
}

const isPicture = (key: string) => /^content\/images\/.+\.(jpe?g|png|webp)$/i.test(key);

/** The pictures stored before uploads were compressed (INCIDENTS #372): each hour a few of the big ones are made small
 *  in place — same address, so nothing on the site changes — and every picture checked is marked so it is never read
 *  twice. A few per hour keeps each run well inside the Worker's CPU time. */
const COMPRESS_PER_RUN = 5;
const BIG_PICTURE_BYTES = 150 * 1024; // the same line as ORIGINAL_MAX_BYTES in resize.ts
// `again`: also the big ones a run already looked at — for the pictures a failing codec left untouched; only those still
// larger than 1280×720 are redone (INCIDENTS #372)
async function compressStored(env: Env, perRun = COMPRESS_PER_RUN, report: string[] = [], again = false): Promise<number> {
  if (!env.MEDIA) return 0;
  let cursor: string | undefined, done = 0;
  do {
    const page = await env.MEDIA.list({ prefix: "content/images/", cursor, limit: 1000, include: ["customMetadata"] } as R2ListOptions);
    for (const o of page.objects) {
      if (done >= perRun) return done;
      // only the big ones, each once (a small one is never read or rewritten)
      const meta = o.customMetadata || {};
      if (!isPicture(o.key) || o.size <= BIG_PICTURE_BYTES || Number(meta.tries || 0) >= 3) continue;
      if (meta.checked === "1" && !(again && meta.redone !== "1")) continue;
      const obj = await env.MEDIA.get(o.key);
      if (!obj) continue;
      const buf = await obj.arrayBuffer();
      const type = obj.httpMetadata?.contentType || typeOf(o.key);
      let small: ArrayBuffer | null = null, failed = false;
      try { const { compressOriginal } = await import("./resize"); small = await compressOriginal(buf, type, meta.checked === "1"); }
      catch (e: any) { failed = true; console.log(`[media] compress ${o.key}: ${e?.message || e}`); report.push(`${o.key}: failed — ${e?.message || e}`); }
      // a failure is tried again next run, three times at most; a success is never looked at again
      const next: Record<string, string> = failed ? { tries: String(Number(meta.tries || 0) + 1) } : { checked: "1", ...(meta.checked === "1" ? { redone: "1" } : {}) };
      await env.MEDIA.put(o.key, small || buf, { httpMetadata: { contentType: small ? "image/jpeg" : type, cacheControl: CACHE }, customMetadata: next });
      done++;
      if (small) console.log(`[media] ${o.key}: ${buf.byteLength} → ${small.byteLength} bytes`);
      report.push(`${o.key}: ${buf.byteLength} → ${small ? small.byteLength : "kept"}`);
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return done;
}

export default {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    // hourly: a few big stored pictures made small; once a day (03:17 UTC): reels older than 30 days removed
    // (status/compress.json: when the hourly job last ran and what it did — read by the monitoring round)
    // while the usage brake holds (INCIDENTS #1477/#1478) the pictures aren't recompressed: that is CPU time
    ctx.waitUntil(resizeBraked(env).then((braked) => braked ? 0 : compressStored(env)).then(async (n) => {
      if (n) console.log(`[media] ${n} stored pictures made smaller`);
      await env.MEDIA?.put("status/compress.json", JSON.stringify({ at: new Date().toISOString(), done: n }), { httpMetadata: { contentType: "application/json" } });
    }).catch((e) => console.log(`[media] hourly compress failed: ${e?.stack || e}`)));
    if (new Date(event.scheduledTime).getUTCHours() === 3) ctx.waitUntil(pruneReels(env).then(n => console.log(`[media] ${n} old reels removed`)));
    // hourly: new and changed pictures copied to «arw-media-backup», which never deletes (INCIDENTS #483);
    // status/backup.json says when it last ran and how many are still waiting
    ctx.waitUntil(backupMedia(env).then(async (r) => {
      if (r.copied) console.log(`[media] backup: ${r.copied} copied, ${r.waiting} waiting, ${r.total} in all`);
      await env.MEDIA?.put("status/backup.json", JSON.stringify({ at: new Date().toISOString(), ...r }), { httpMetadata: { contentType: "application/json" } });
    }).catch((e) => console.log(`[media] backup failed: ${e?.stack || e}`)));
  },
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // POST /compress-stored?n=10 — the hourly job on demand (same GitHub-token check as uploads): what it did, so a
    // failing run can be seen, and the backlog of big pictures can be cleared faster (INCIDENTS #372)
    if (new URL(req.url).pathname === "/compress-stored" && req.method === "POST") {
      if (!(await canWriteRepo(req.headers.get("Authorization"), env))) return new Response("forbidden", { status: 403 });
      const n = Math.min(20, Math.max(1, parseInt(new URL(req.url).searchParams.get("n") || "5", 10) || 5));
      const report: string[] = [];
      try { const done = await compressStored(env, n, report, new URL(req.url).searchParams.get("again") === "1"); return new Response(JSON.stringify({ ok: true, done, report }), { headers: { "Content-Type": "application/json" } }); }
      catch (e: any) { return new Response(JSON.stringify({ ok: false, error: String(e?.stack || e), report }), { status: 500, headers: { "Content-Type": "application/json" } }); }
    }
    if (new URL(req.url).pathname.startsWith("/upload/")) {
      if (req.method !== "PUT" && req.method !== "DELETE") return new Response("Method not allowed", { status: 405 });
      return upload(req, env);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const url = new URL(req.url);
    // a picture at a size: «/content/images/a.jpg?w=480», or an old «/img/<name>» copy
    let sized: { key: string; width: number } | null = null;
    if (url.pathname.startsWith("/img/")) {
      let name = url.pathname.slice(5);
      try { name = decodeURIComponent(name); } catch {}
      const hit = LEGACY_IMG[name];
      const k = hit && repoPathOf(hit[0]);
      // a name this list doesn't know: whatever the site itself has at that address (Pages, behind this route)
      if (!k) return fetch(req);
      sized = { key: k, width: widthFor(String(hit[1]))! };
    } else {
      const w = widthFor(url.searchParams.get("w"));
      const k = repoPathOf(url.pathname);
      if (w && k && k.startsWith("content/images/") && /\.(jpe?g|png|webp)$/i.test(k)) sized = { key: k, width: w };
    }
    if (sized) return serveSized(req, env, ctx, sized.key, sized.width);
    const key = repoPathOf(url.pathname);
    if (!key) return new Response("Not found", { status: 404 });

    // 0. the edge cache: a file once served stays near the visitor for a day, so R2 is read rarely (its free tier
    // is 10 M reads a month)
    const range = req.headers.get("range");
    const cache = (globalThis as any).caches?.default as Cache | undefined;
    const cacheKey = new Request(new URL(req.url).origin + new URL(req.url).pathname, { method: "GET" });
    if (cache && req.method === "GET" && !range) {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    }
    const remember = (res: Response) => { if (cache && req.method === "GET" && !range && res.status === 200) ctx.waitUntil(cache.put(cacheKey, res.clone())); return res; };

    // 1. R2 (ranges for video seeking)
    if (env.MEDIA) {
      const obj = await readStored(env, key, range ? { range: req.headers } : {});
      if (obj) {
        const h = headersFor(key, { ETag: obj.httpEtag });
        if (obj.httpMetadata?.contentType) h.set("Content-Type", obj.httpMetadata.contentType);
        const r = (obj as R2ObjectBody).range as { offset?: number; length?: number } | undefined;
        if (range && r && typeof r.offset === "number") {
          const len = r.length ?? obj.size - r.offset;
          h.set("Content-Range", `bytes ${r.offset}-${r.offset + len - 1}/${obj.size}`);
          h.set("Content-Length", String(len));
          return new Response(req.method === "HEAD" ? null : (obj as R2ObjectBody).body, { status: 206, headers: h });
        }
        h.set("Content-Length", String(obj.size));
        return remember(new Response(req.method === "HEAD" ? null : (obj as R2ObjectBody).body, { status: 200, headers: h }));
      }
    }

    // 2. the repo, copied into R2 for next time
    const src = `${env.REPO_RAW.replace(/\/$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
    // never kept at the edge: the repo holds only what R2 refused (INCIDENTS #313), and a day-long copy of a reel the
    // repo no longer had put every deleted reel back into R2 the next time anyone opened it
    const res = await fetch(src, { cache: "no-store" });
    if (!res.ok) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
    const buf = await res.arrayBuffer();
    if (env.MEDIA) ctx.waitUntil(env.MEDIA.put(key, buf, { httpMetadata: { contentType: typeOf(key), cacheControl: CACHE } }));
    return remember(new Response(req.method === "HEAD" ? null : buf, { status: 200, headers: headersFor(key, { "Content-Length": String(buf.byteLength) }) }));
  },
};
