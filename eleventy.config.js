const Image = require("@11ty/eleventy-img").default;
const fs = require("fs");
const path = require("path");

// خريطة أسماء بعض مواقع التحميل الشائعة عشان تظهر بشكل احترافي بدل اسم الدومين الخام
const KNOWN_HOST_NAMES = {
  "drive.google.com": "Google Drive",
  "docs.google.com": "Google Drive",
  "multiup.io": "MultiUp",
  "playmogo.com": "PlayMogo",
  "streamtape.com": "StreamTape",
  "mediafire.com": "MediaFire",
  "mega.nz": "MEGA",
  "gofile.io": "GoFile",
  "1fichier.com": "1Fichier",
  "pixeldrain.com": "PixelDrain",
  "dood.re": "DoodStream",
  "dood.to": "DoodStream",
  "dropgalaxy.in": "DropGalaxy",
  "krakenfiles.com": "KrakenFiles",
  "send.cm": "Send.cm",
  "uptobox.com": "UptoBox",
  "uqload.vc": "Uqload",
  "uqload.to": "Uqload",
  "uqload.com": "Uqload",
  "uqload.co": "Uqload",
  "uqload.io": "Uqload",
  "uqload.net": "Uqload",
  "vidtube.one": "VidTube",
  "vidtube.me": "VidTube",
  "vidtube.io": "VidTube",
  "vidtube.to": "VidTube",
  "vidtube.com": "VidTube",
  "vidtube.net": "VidTube",
  "vidtube.site": "VidTube",
  "streamhg.com": "StreamHG",
  "streamhg.to": "StreamHG",
  "hgcloud.to": "StreamHG",
  "hgcloud.io": "StreamHG",
  "hgcloud.com": "StreamHG",
  "hanerix.com": "StreamHG",
};

// لوجوهات مخصصة عالية الدقة لمواقع التحميل
const KNOWN_HOST_LOGOS = {
  "drive.google.com": "/assets/hosts/google-drive.svg",
  "docs.google.com": "/assets/hosts/google-drive.svg",
  "uqload.vc": "/assets/hosts/uqload.png",
  "uqload.to": "/assets/hosts/uqload.png",
  "uqload.com": "/assets/hosts/uqload.png",
  "uqload.co": "/assets/hosts/uqload.png",
  "uqload.io": "/assets/hosts/uqload.png",
  "uqload.net": "/assets/hosts/uqload.png",
  "vidtube.one": "/assets/hosts/vidtube.png",
  "vidtube.me": "/assets/hosts/vidtube.png",
  "vidtube.io": "/assets/hosts/vidtube.png",
  "vidtube.to": "/assets/hosts/vidtube.png",
  "vidtube.com": "/assets/hosts/vidtube.png",
  "vidtube.net": "/assets/hosts/vidtube.png",
  "vidtube.site": "/assets/hosts/vidtube.png",
  "streamhg.com": "/assets/hosts/streamhg.png",
  "streamhg.to": "/assets/hosts/streamhg.png",
  "hgcloud.to": "/assets/hosts/streamhg.png",
  "hgcloud.io": "/assets/hosts/streamhg.png",
  "hgcloud.com": "/assets/hosts/streamhg.png",
  "hanerix.com": "/assets/hosts/streamhg.png",
};

function hostFromUrl(url) {
  try {
    const raw = String(url || "").trim();
    const withProto = raw.startsWith("http://") || raw.startsWith("https://") ? raw : `https://${raw}`;
    return new URL(withProto).hostname.replace(/^www\./, "").toLowerCase();
  } catch (e) {
    return "";
  }
}

function siteNameFromHost(host) {
  if (!host) return "رابط تحميل";
  if (KNOWN_HOST_NAMES[host]) return KNOWN_HOST_NAMES[host];
  if (host.includes("streamhg") || host.includes("hgcloud") || host.includes("shgcloud") || host.includes("hgplayer") || host.includes("hgstream")) {
    return "StreamHG";
  }
  // لو فيه سب دومين زي e24.uqload.vc أو dl.vidtube.one
  const parts = host.split(".");
  if (parts.length > 2) {
    const root = parts.slice(-2).join(".");
    if (KNOWN_HOST_NAMES[root]) return KNOWN_HOST_NAMES[root];
    if (root.includes("streamhg") || root.includes("hgcloud") || root.includes("shgcloud") || root.includes("hgplayer") || root.includes("hgstream")) {
      return "StreamHG";
    }
  }
  const base = host.split(".")[0];
  return base.charAt(0).toUpperCase() + base.slice(1);
}

// بيحدد الجودة (خفيفة/منخفضة/متوسطة/عالية) بناءً على نص الـ label أو رقم الجودة الموجود جوه الرابط نفسه
// «خفيفة» = 360p، أصغر ملف وأقل استهلاك للباقة (owner 2026-10-09)
function detectQuality(text) {
  const t = (text || "").toLowerCase();
  if (t.includes("خفيفة") || /(?:^|[^0-9])360p?(?:[^0-9]|$)/.test(t)) return "light";
  if (t.includes("منخفضة") || t.includes("480")) return "low";
  if (t.includes("متوسطة") || t.includes("720")) return "medium";
  if (t.includes("عالية") || t.includes("1080") || t.includes("4k") || t.includes("2160")) return "high";
  return null;
}

// بياخد نص (ممكن يكون فيه أكتر من رابط، كل رابط في سطر) ويرجع مصفوفة روابط نضيفة (بيلقط أي رابط حتى لو مكتوب مع نص أو بدون https://)
function extractUrls(text) {
  if (!text) return [];
  const lines = String(text).split(/[\r\n]+/);
  const result = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const httpMatches = line.match(/https?:\/\/[^\s"'<>\)]+/g);
    if (httpMatches) {
      httpMatches.forEach(function (u) {
        const cleaned = u.replace(/[\.,;:!]+$/, "");
        if (cleaned) result.push(cleaned);
      });
    } else {
      const cleaned = line.replace(/^[-\*\d\.\s]+/, "").replace(/[\.,;:!]+$/, "").trim();
      if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(\/[^\s"'<>\)]*)?$/.test(cleaned)) {
        result.push("https://" + cleaned);
      }
    }
  }
  return result;
}

// بياخد مصفوفة downloads (بأي صيغة من الصيغ القديمة) + نصوص الصناديق الجديدة الصريحة من اللوحة
// (downloadsLow/downloadsMedium/downloadsHigh - كل واحد نص فيه رابط أو أكتر، كل رابط في سطر)
// ويرجعهم مقسمين لـ 3 مجموعات جاهزة للعرض، مع تعرف تلقائي على اسم ولوجو كل موقع
function groupDownloadsByQuality(downloads, downloadsLow, downloadsMedium, downloadsHigh, downloadsLight, downloadsMulti) {
  const groups = { light: [], low: [], medium: [], high: [] };

  function itemFor(url) {
    const host = hostFromUrl(url);
    const parts = host.split(".");
    const rootHost = parts.length > 2 ? parts.slice(-2).join(".") : host;
    const site = siteNameFromHost(host);
    let logo = KNOWN_HOST_LOGOS[host] || KNOWN_HOST_LOGOS[rootHost];
    if (!logo && (host.includes("streamhg") || host.includes("hgcloud") || host.includes("shgcloud") || host.includes("hgplayer") || host.includes("hgstream"))) {
      logo = "/assets/hosts/streamhg.png";
    }
    if (!logo) {
      logo = `https://www.google.com/s2/favicons?domain=${host}&sz=64`;
    }
    return { url: url, site: site, host: host, logo: logo };
  }

  function pushItem(quality, url, hintText) {
    if (!url) return;
    const item = itemFor(url);
    const detected = quality || detectQuality(hintText) || detectQuality(url);

    if (detected === "light") {
      groups.light.push(item);
    } else if (detected === "low") {
      groups.low.push(item);
    } else if (detected === "medium") {
      groups.medium.push(item);
    } else if (detected === "high") {
      groups.high.push(item);
    } else {
      // لو الرابط مش محدد له جودة (زي روابط "تحميل متعدد" اللي فيها كل الجودات)
      // نعرضه في الثلاث خانات لأنه صالح لأي جودة يختارها الزائر (مش في «خفيفة»: بتظهر بس لما تتضاف روابطها صراحة)
      groups.low.push(item);
      groups.medium.push(item);
      groups.high.push(item);
    }
  }

  // الصناديق الجديدة الصريحة من اللوحة (نص فيه رابط أو أكتر، الموقع هيتعرف على كل رابط لوحده تلقائيًا)
  extractUrls(downloadsLight).slice(0, 15).forEach(function (u) { pushItem("light", u); });
  extractUrls(downloadsLow).slice(0, 15).forEach(function (u) { pushItem("low", u); });
  extractUrls(downloadsMedium).slice(0, 15).forEach(function (u) { pushItem("medium", u); });
  extractUrls(downloadsHigh).slice(0, 15).forEach(function (u) { pushItem("high", u); });

  // الصيغ القديمة الموجودة في المقالات السابقة (عشان مقالاتك القديمة تفضل شغالة زي ما هي)
  (downloads || []).forEach(function (d) {
    if (!d) return;
    if (d.url_low || d.url_medium || d.url_high) {
      pushItem("low", d.url_low, d.label);
      pushItem("medium", d.url_medium, d.label);
      pushItem("high", d.url_high, d.label);
    } else if (d.url) {
      pushItem(null, d.url, d.label);
    }
  });

  // «متعدد الجودات» (owner 2026-10-09): links that hold every quality, added once in the panel and shown first, on
  // their own, at the top of every quality's list — instead of being pasted under each quality. «خفيفة» gets them only
  // when it has links of its own, like the links without a quality above.
  // StreamHG links pasted there hold one quality now (owner 2026-10-16): an ordinary card, «any quality» kept for its words
  const multi = extractUrls(downloadsMulti).slice(0, 15).map(function (u) { const it = itemFor(u); return Object.assign(it, it.site === "StreamHG" ? { anyQuality: true } : { multi: true }); });
  if (multi.length) {
    ["light", "low", "medium", "high"].forEach(function (k) {
      if (k === "light" && !groups.light.length) return;
      groups[k] = multi.concat(groups[k].filter(function (i) { return !multi.some(function (m) { return m.url === i.url; }); }));
    });
  }
  return groups;
}

const { arabicSlug } = require("./lib/slug.cjs");
const { toEmbedUrl } = require("./lib/embed.cjs");
const { obfuscateUrl } = require("./lib/obfuscate.cjs");

// بيوحّد أشكال الألف المختلفة (أ إ آ) لألف عادية (ا) عشان "اخبار المصارعة" و"أخبار المصارعة"
// يتحسبوا نفس الوسم بدل ما يتقسموا لصفحتين منفصلتين. بيتستخدم بس لحساب الـ slug (تجميع/تصنيف)،
// مش للعنوان أو الرابط الأصلي بتاع المقالات، عشان مايغيرش أي رابط مقال موجود بالفعل.
// Tag pages with fewer items are noindex (pages/tag.njk) and are not linked (tagHref).
const MIN_INDEXED_TAG_ITEMS = 3;
let tagCountBySlug = new Map();

function normalizeArabicHamza(str) {
  if (!str) return "";
  return str.toString().replace(/[أإآ]/g, 'ا');
}

function ytFacade(ytId) {
  return `<div class="social-embed-box embed-yt-wrap yt-facade" data-yt="${ytId}" dir="ltr" lang="en"><button type="button" class="yt-facade-btn" aria-label="تشغيل فيديو يوتيوب"><img src="https://i.ytimg.com/vi/${ytId}/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="yt-play" aria-hidden="true"></span></button><a class="yt-facade-link" href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener">فتح على YouTube</a></div>`;
}

module.exports = function(eleventyConfig) {
  console.log("=== ELEVENTY CONFIG EXECUTING ===");
  // A Cloudflare build of «site» skips itself only when that can't leave the site behind: never mid-build just because
  // «site» moved (lib/superseded-build.cjs, INCIDENTS #1183, #1285)
  require("./lib/superseded-build.cjs").watch();
  // «النشر السريع» (lib/fast-lane-render.cjs, INCIDENTS #1296): ARW_FAST_LANE renders only the saved pages and the listings,
  // with only the after-steps marked «fastLane» (the scripts' and styles' names). A normal build never sets it.
  const FAST = require("./lib/fast-lane-render.cjs");
  const FAST_ON = FAST.enabled();
  // Which post-build step eats the build time (INCIDENTS #638): every «eleventy.after» step slower than 3 s says so in the log.
  {
    const on = eleventyConfig.on.bind(eleventyConfig);
    eleventyConfig.on = (event, fn) => {
      if (event !== "eleventy.after") return on(event, fn);
      if (FAST_ON && !fn.fastLane) return;
      const name = String(fn).replace(/\s+/g, " ").slice(0, 90);
      return on(event, (...args) => {
        const t = Date.now();
        const done = () => { const sec = (Date.now() - t) / 1000; if (process.env.ARW_MEM_LOG) console.log(`[mem] after step: heap ${Math.round(process.memoryUsage().heapUsed / 1048576)} MB rss ${Math.round(process.memoryUsage().rss / 1048576)} MB: ${name.slice(0, 50)}`); if (sec >= 3) console.log(`[timing] after-build step took ${sec.toFixed(1)}s: ${name}`); };
        const r = fn(...args);
        if (r && typeof r.then === "function") return r.then((v) => { done(); return v; });
        done();
        return r;
      });
    };
  }
  // The bots' bookkeeping (_data/deliveries/ = ~6,800 files, publish-state, show-reel-state, duplicate-skips) is never read by a
  // template, but Eleventy loaded it as global data and deep-copied it into the data of every one of the 9,000+ pages:
  // 4.5 GB of the build's 6 GB heap, until the build died out of memory and the live site stayed on an old version
  // (INCIDENTS #698). It is left out of the data cascade; the scripts read these files straight from disk.
  eleventyConfig.on("eleventy.globalDataFiles", (files) => {
    for (let i = files.length - 1; i >= 0; i--) {
      if (/(^|\/)_data\/(deliveries\/|publish-state\.json$|duplicate-skips\.json$|show-reel-state\.json$|videoLinks\.json$)/.test(String(files[i]).replace(/\\/g, "/"))) files.splice(i, 1);
    }
  });
  // _data/videoLinks.json (the playback check's record of every link, ~1,400 objects) IS read by the show pages, but
  // as a global data file it was deep-copied into each page's data the same way: ~2 GB, and the build was dying out
  // of memory again (#1296 round). Eleventy shares a frozen object instead of copying it, so it comes in once, frozen.
  const deepFreeze = (v) => { if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); } return v; };
  eleventyConfig.addGlobalData("videoLinks", () => {
    try { return deepFreeze(JSON.parse(fs.readFileSync(path.join(__dirname, "_data/videoLinks.json"), "utf8"))); } catch { return deepFreeze({ links: {}, broken: [] }); }
  });
  // One line per written file (5000+) only slows the host's build log down.
  eleventyConfig.setQuietMode(true);

  // Resized article images (optImg → _site/img) are reused between builds, so a build only
  // resizes new images instead of all ~2000 (about a minute on the host). Locally they stay in
  // ".cache/optimg". Cloudflare's build cache doesn't carry any folder of ours between builds
  // (".cache" is kept only for projects it detects as Eleventy; checked in the build logs), so
  // there each build takes the already-resized files from the live site, listed in
  // /img-cache.json. A file's name is a hash of its source and settings, so the same name is
  // always the same picture; eleventy-img skips any output that already exists.
  const IMG_CACHE = ".cache/optimg";
  const IMG_RE = /^[A-Za-z0-9_-]+-\d+\.(jpeg|jpg|png|webp|avif)$/;
  const LIVE = process.env.ARW_LIVE_ORIGIN || "https://arab-wrestling.com";
  const syncDir = (from, to) => {
    if (!fs.existsSync(from)) return 0;
    fs.mkdirSync(to, { recursive: true });
    const have = new Set(fs.readdirSync(to));
    let n = 0;
    for (const f of fs.readdirSync(from)) {
      if (have.has(f)) continue;
      fs.copyFileSync(path.join(from, f), path.join(to, f));
      n++;
    }
    return n;
  };
  // Mirrors a folder into _site with hard links (copies only across disks). Returns files placed.
  const linkTree = (from, to) => {
    if (!fs.existsSync(from)) return 0;
    fs.mkdirSync(to, { recursive: true });
    let n = 0;
    for (const e of fs.readdirSync(from, { withFileTypes: true })) {
      const src = path.join(from, e.name), dest = path.join(to, e.name);
      if (e.isDirectory()) { n += linkTree(src, dest); continue; }
      if (!e.isFile()) continue;
      const s = fs.statSync(src);
      const d = fs.existsSync(dest) ? fs.statSync(dest) : null;
      if (d && ((d.ino === s.ino && d.dev === s.dev) || (d.size === s.size && d.mtimeMs >= s.mtimeMs))) continue;
      if (d) fs.unlinkSync(dest);
      try { fs.linkSync(src, dest); } catch { fs.copyFileSync(src, dest); }
      n++;
    }
    return n;
  };
  // The live site's two lists (which resized pictures exist, and for which original): fetched with 30 s and three
  // tries. One slow answer within 10 s used to start a build with an empty map — every picture resized again from its
  // original in R2 (the build went from ~40 s to ~300 s) and the map it saved lost every panel thumbnail (INCIDENTS #367).
  const fetchLiveJson = async (name) => {
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(`${LIVE}/${name}?_=${Date.now()}`, { signal: AbortSignal.timeout(30000) });
        if (r.ok) return await r.json();
        last = new Error(`HTTP ${r.status}`);
      } catch (e) { last = e; }
      await new Promise(res => setTimeout(res, 2000 * (i + 1)));
    }
    throw last;
  };
  // `skip`: names not to bring back — the resized copies of /content/images pictures, made on request by arw-media now
  // (INCIDENTS #369); restoring them kept ~7,500 files in the deployment for nothing.
  const fetchLiveImages = async (skip = new Set()) => {
    const started = Date.now();
    const list = await fetchLiveJson("img-cache.json");
    fs.mkdirSync("_site/img", { recursive: true });
    const have = new Set(fs.readdirSync("_site/img"));
    // (not the panel's retired 160px copies — 3,000 files the deployment can't hold, INCIDENTS #368)
    const todo = (Array.isArray(list) ? list : []).filter(f => typeof f === "string" && IMG_RE.test(f) && !/-160\.webp$/.test(f) && !skip.has(f) && !have.has(f));
    let ok = 0, next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const f = todo[next++];
        try {
          const r = await fetch(`${LIVE}/img/${f}`, { signal: AbortSignal.timeout(20000) });
          if (!r.ok || !String(r.headers.get("content-type") || "").startsWith("image/")) continue;
          const buf = Buffer.from(await r.arrayBuffer());
          const len = Number(r.headers.get("content-length") || 0);
          if (!buf.length || (len && len !== buf.length)) continue;
          const tmp = path.join("_site/img", `.${f}.part`);
          fs.writeFileSync(tmp, buf);
          fs.renameSync(tmp, path.join("_site/img", f));
          ok++;
        } catch {}
      }
    };
    await Promise.all(Array.from({ length: 32 }, worker));
    return `${ok}/${todo.length} from the live site in ${((Date.now() - started) / 1000).toFixed(1)}s`;
  };
  // The site builds without the original pictures in its checkout (INCIDENTS #312: they're served from R2 by the
  // arw-media worker). /img-map.json on the live site says which resized file each original already has, so a build
  // reuses it without the original; an original no build has resized yet is fetched once, to the same path, so its
  // resized file gets the same name it always had.
  const IMG_MAP = {};
  const MEDIA_ORIGIN = process.env.ARW_MEDIA_ORIGIN || LIVE;
  const mapKey = (rel, kind) => `${String(rel).normalize("NFC")}|${kind}`;
  const mapped = (rel, kind) => { const u = IMG_MAP[mapKey(rel, kind)]; return u && fs.existsSync("_site" + u) ? u : ""; };
  const fetchOriginal = async (rel) => {
    const file = "." + rel;
    if (fs.existsSync(file)) return file;
    try {
      const r = await fetch(MEDIA_ORIGIN + rel.split("/").map(encodeURIComponent).join("/"), { signal: AbortSignal.timeout(30000) });
      if (!r.ok || !String(r.headers.get("content-type") || "").startsWith("image/")) return null;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      return file;
    } catch (e) { return null; }
  };
  // how long each part of a build takes, in /build.json: the panel's «ظهر على الموقع» clock (INCIDENTS #315)
  const BUILD_T = {};
  eleventyConfig.on("eleventy.before", async () => {
    BUILD_T.before = Date.now();
    // the map first: its /content/images entries are the copies arw-media makes on request now, never restored or kept
    const skip = new Set();
    try {
      const live = await fetchLiveJson("img-map.json");
      for (const [k, v] of Object.entries(live || {})) {
        if (/\|160webp$/.test(k) || k.startsWith("/content/images/")) { skip.add(String(v).split("/img/").pop()); delete live[k]; } // INCIDENTS #368, #369
      }
      if (live && typeof live === "object") Object.assign(IMG_MAP, live);
      console.log(`[img-map] ${Object.keys(IMG_MAP).length} resized pictures known (${skip.size} made on request now)`);
    } catch (e) { console.log(`[img-map] skipped: ${e.message}`); }
    try { console.log(`[img-cache] restored ${process.env.CF_PAGES ? await fetchLiveImages(skip) : syncDir(IMG_CACHE, "_site/img")} resized images`); }
    catch (e) { console.log(`[img-cache] restore skipped: ${e.message}`); }
    BUILD_T.restored = Date.now();
  });
  // /assets/server-en.js: the worker's messages in English, for the English edition (lib/i18n/server-en.cjs)
  eleventyConfig.on("eleventy.after", () => {
    try {
      const map = require("./lib/i18n/server-en.cjs");
      fs.mkdirSync("_site/assets", { recursive: true });
      fs.writeFileSync("_site/assets/server-en.js", "window.ARW_EN_MSG=" + JSON.stringify(map) + ";");
    } catch (e) { console.log(`[server-en.js] skipped: ${e.message}`); }
  });
  // /build.json: which commits this deployment contains, so the panel can say «ظهر على الموقع ✓»
  // the moment a save is really live instead of guessing a delay.
  eleventyConfig.on("eleventy.after", () => {
    try {
      const { execSync } = require("child_process");
      const git = (cmd) => { try { return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
      // a build of the «site» branch (INCIDENTS #312) reports the main commit it was made from
      const siteOf = git("git log -1 --format=%B").match(/^site-of: ([0-9a-f]{40}) (\d+)$/m);
      const commit = siteOf ? siteOf[1] : process.env.CF_PAGES_COMMIT_SHA || git("git rev-parse HEAD");
      const commitTime = siteOf ? Number(siteOf[2]) : Number(git("git log -1 --format=%ct")) || 0;
      const recent = [...new Set([commit, ...git("git log -60 --format=%H").split("\n").filter(Boolean)])];
      fs.mkdirSync("_site", { recursive: true });
      // seconds: «site» commit → node started (Cloudflare's queue, clone, npm install), picture restore, the build itself
      const now = Date.now(), nodeStart = now - process.uptime() * 1000, siteTime = Number(git("git log -1 --format=%ct")) * 1000;
      const sec = (a, b) => (a && b ? Math.round((b - a) / 1000) : null);
      const timing = { queueAndInstall: sec(siteTime, nodeStart), restore: sec(BUILD_T.before, BUILD_T.restored), eleventy: sec(BUILD_T.restored, now), node: sec(nodeStart, now) };
      fs.writeFileSync("_site/build.json", JSON.stringify({ commit, commitTime, recent, builtAt: new Date().toISOString(), timing }));
    } catch (e) { console.log(`[build.json] skipped: ${e.message}`); }
  });
  eleventyConfig.on("eleventy.after", async () => {
    try {
      const files = fs.existsSync("_site/img") ? fs.readdirSync("_site/img").filter(f => IMG_RE.test(f)) : [];
      fs.writeFileSync("_site/img-cache.json", JSON.stringify(files));
      const keep = {};
      for (const k of Object.keys(IMG_MAP)) if (fs.existsSync("_site" + IMG_MAP[k])) keep[k] = IMG_MAP[k];
      fs.writeFileSync("_site/img-map.json", JSON.stringify(keep));
      if (!process.env.CF_PAGES) console.log(`[img-cache] saved ${syncDir("_site/img", IMG_CACHE)} new resized images`);
    } catch (e) { console.log(`[img-cache] save skipped: ${e.message}`); }
  });
  // Bookkeeping the pages never read — the delivery log (~3,900 files), the publish state, the duplicate
  // skips, the reel state — was merged into the data of every one of the 6,500 pages: a quarter of the build
  // (INCIDENTS #315). They stay in _data for the bots and the Worker; the site sees them empty.
  const BOOKKEEPING = /(^|\/)_data\/(deliveries\/|publish-state\.json$|duplicate-skips\.json$|show-reel-state\.json$)/;
  eleventyConfig.addDataExtension("json", { parser: (text, file) => (BOOKKEEPING.test(String(file).replace(/\\/g, "/")) ? {} : JSON.parse(text)) });
  // Eleventy 3.1 hands Nunjucks a new Template for every page of a paginated template, so tag.njk was parsed
  // and compiled again for each of its 3,000+ pages (6 of the build's 26 seconds). Same file, same source,
  // same environment: compiled once (INCIDENTS #315).
  eleventyConfig.on("eleventy.engine.njk", ({ nunjucks, environment }) => {
    const T = nunjucks.Template.prototype;
    if (T.__arwCompileCache) return;
    const compiled = new WeakMap();
    const original = T._compile;
    T._compile = function () {
      if (!this.tmplProps && typeof this.tmplStr === "string") {
        let byEnv = compiled.get(this.env);
        if (!byEnv) compiled.set(this.env, (byEnv = new Map()));
        const key = `${this.path || ""}\0${this.tmplStr}`;
        let props = byEnv.get(key);
        if (!props) {
          props = new Function(nunjucks.compiler.compile(this.tmplStr, this.env.asyncFilters, this.env.extensionsList, this.path, this.env.opts))(); // eslint-disable-line no-new-func
          byEnv.set(key, props);
        }
        this.tmplProps = props;
      }
      return original.call(this);
    };
    T.__arwCompileCache = true;
  });
  eleventyConfig.addGlobalData("buildTime", () => new Date().toISOString());

  // The home slider shows each pinned item as it is NOW. _data/pinned.json keeps a copy
  // taken when the item was pinned, so an edited headline/description/image never reached
  // the slider (AEW All Out Tailgate Brawl kept the All Out headline and an "All In London"
  // description after being fixed — 2026-09-27). The copy is only a fallback now.
  eleventyConfig.addFilter("freshPinned", (pinned, all) => {
    if (!Array.isArray(pinned)) return pinned;
    const norm = (u) => { let x = String(u || ""); try { x = decodeURIComponent(x); } catch (e) {} return x.replace(/index\.html$/, "").replace(/\/?$/, "/"); };
    const byUrl = new Map((all || []).map((p) => [norm(p.url), p]));
    // A renamed show/story moves to a new address (its URL comes from the title) and the pinned copy keeps the
    // old one, which is now only a redirect page — so the slider kept the old English name (AEW Dynamite renamed
    // «AEW Dynamite Grand Slam France», owner 2026-10-08). The old address is the file name's slug: match that too.
    const fileKey = (p) => {
      const m = String(p.inputPath || "").match(/content\/(shows|recaps|news|nostalgia)\/(?:[^/]+\/)*([^/]+)\.md$/);
      return m ? norm(`/${m[1]}/${m[2].replace(/^\d{14}-/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "")}/`) : "";
    };
    const byFile = new Map((all || []).filter((p) => p.url && fileKey(p)).map((p) => [fileKey(p), p]));
    return pinned.map((item) => {
      const page = byUrl.get(norm(item.url)) || byFile.get(norm(item.url));
      if (!page) return item;
      const d = page.data || {};
      const isShow = item.kind === "show" || item.kind === "recap" || /\/(shows|recaps|nostalgia)\//.test(page.url);
      return {
        ...item,
        url: page.url,
        title: (isShow ? d.headline || d.title : d.title) || item.title,
        subtitle: isShow ? d.title || item.subtitle : item.subtitle,
        image: d.image || item.image,
        description: d.description || item.description,
        federation: d.federation || item.federation,
      };
    });
  });
  eleventyConfig.addFilter("arabicSlug", arabicSlug);
  eleventyConfig.addNunjucksFilter("arabicSlug", arabicSlug);
  eleventyConfig.addFilter("slug", arabicSlug);
  eleventyConfig.addNunjucksFilter("slug", arabicSlug);
  eleventyConfig.addFilter("toEmbedUrl", toEmbedUrl);
  eleventyConfig.addFilter("playableServers", require("./lib/embed.cjs").playableServers);
  // Servers that play the same video in several qualities (the viewer picks 1080/720/480 inside the player): OK.ru.
  // StreamHG was one (INCIDENTS #288) until it stopped offering qualities (owner 2026-10-16: «مبقاش متعدد الجودات
  // خلاص بقا عادي»); the premium server (Google Drive, assets/post-player.js) is the site's multi-quality server now.
  const MULTI_QUALITY_RE = /(^|\.)ok\.ru$/i;
  // A count with its noun the way the owner writes it (2026-10-06): 1 «عرض واحد مترجم», 2 «عرضان مترجمان»,
  // 3–10 the plural «10 عروض مترجمة», 11 and up the singular «11 عرض مترجم» (by the last two digits: 103 «عروض»)
  eleventyConfig.addFilter("arCount", function(n, one, two, few, many) {
    n = Number(n) || 0;
    const r = n % 100;
    if (n === 1) return one;
    if (n === 2) return two;
    if (r >= 3 && r <= 10) return n + " " + few;
    return n + " " + many;
  });
  // «/assets/x.css» → «/assets/x.css?v=<content hash>»: /assets/* is cached for a year, so a changed file gets a new URL
  const assetHashes = {};
  eleventyConfig.addNunjucksGlobal("asset", function(url) {
    if (!(url in assetHashes)) {
      try { assetHashes[url] = require("crypto").createHash("md5").update(fs.readFileSync(path.join(__dirname, url.replace(/^\//, "")))).digest("hex").slice(0, 10); }
      catch (e) { assetHashes[url] = String(Date.now()); }
    }
    return url + "?v=" + assetHashes[url];
  });
  eleventyConfig.addFilter("isMultiQuality", function(u) {
    try { return MULTI_QUALITY_RE.test(new URL(String(u || "").trim()).hostname.replace(/^www\./, "")); } catch (e) { return false; }
  });
  eleventyConfig.addNunjucksFilter("toEmbedUrl", toEmbedUrl);
  eleventyConfig.addFilter("obfuscateUrl", obfuscateUrl);
  // «العرض قبل الجميع» (premium, owner 2026-10-14): a show dated later is built without its links; premium members get
  // them from the worker now, everyone else when its time comes (worker/src/premium.ts, assets/post-player.js)
  eleventyConfig.addFilter("isFuture", function(d) { const t = d instanceof Date ? d.getTime() : Date.parse(d); return !!t && t > Date.now() + 120000; });
  // a date (front matter or Date) as ms since 1970, 0 when it is none («العرض قبل الجميع»: early_until)
  eleventyConfig.addFilter("msOf", function(d) { const t = d instanceof Date ? d.getTime() : Date.parse(d); return t || 0; });
  eleventyConfig.addFilter("contentKey", function(p) { const m = String(p || "").match(/content\/((?:shows|recaps|nostalgia)\/[^/]+)\.md$/); return m ? m[1] : ""; });
  eleventyConfig.addNunjucksFilter("obfuscateUrl", obfuscateUrl);

  const cleanUrl = function(url) {
    if (!url) return "";
    return url.toString().replace(/\.html$/, '');
  };
  eleventyConfig.addFilter("cleanUrl", cleanUrl);
  eleventyConfig.addNunjucksFilter("cleanUrl", cleanUrl);

  // بيحول مدة زي "02:15:05" أو "45:12" أو "00:19::15" لصيغة ISO 8601 (PT2H15M5S) المطلوبة في Schema.org VideoObject
  const parseCleanDuration = function(str) {
    if (!str) return null;
    const cleanStr = str.toString().trim().replace(/^['"\s]+|['"\s]+$/g, "");
    if (!cleanStr) return null;
    const nums = (cleanStr.match(/\d+/g) || []).map(function(n){ return parseInt(n, 10); });
    if (!nums.length) return null;
    let h = 0, m = 0, s = 0;
    if (nums.length >= 3) {
      h = nums[0];
      m = nums[1];
      s = nums[2];
    } else if (nums.length === 2) {
      if (cleanStr.endsWith(":")) {
        h = nums[0];
        m = nums[1];
        s = 0;
      } else {
        m = nums[0];
        s = nums[1];
      }
    } else if (nums.length === 1) {
      s = nums[0];
    }
    const totalSec = h * 3600 + m * 60 + s;
    if (totalSec <= 0) return null;
    return { h: h, m: m, s: s, totalSec: totalSec };
  };

  const isoDuration = function(str) {
    const parsed = parseCleanDuration(str);
    if (!parsed) return "";
    let out = "PT";
    if (parsed.h) out += parsed.h + "H";
    if (parsed.m) out += parsed.m + "M";
    if (parsed.s) out += parsed.s + "S";
    return out;
  };
  eleventyConfig.addFilter("isoDuration", isoDuration);
  eleventyConfig.addNunjucksFilter("isoDuration", isoDuration);

  // بيحول مدة الفيديو إلى ثوانٍ رقمية (مثل 7200) المطلوبة في خريطة فيديوهات جوجل
  const durationSeconds = function(str) {
    const parsed = parseCleanDuration(str);
    return parsed ? parsed.totalSec : null;
  };
  eleventyConfig.addFilter("durationSeconds", durationSeconds);
  eleventyConfig.addNunjucksFilter("durationSeconds", durationSeconds);

  // يضمن أن رابط مشغل الفيديو يبدأ بـ https:// دائماً ومطابق لاشتراطات خرائط جوجل
  const safePlayerUrl = function(url) {
    if (!url) return "";
    const u = url.toString().trim();
    if (u.startsWith("http://") || u.startsWith("https://")) return u;
    if (u.startsWith("//")) return "https:" + u;
    return "https://" + u;
  };
  eleventyConfig.addFilter("safePlayerUrl", safePlayerUrl);
  eleventyConfig.addNunjucksFilter("safePlayerUrl", safePlayerUrl);

  // بيحول أي رابط صورة/ملف لرابط مطلق كامل (لو كان نسبي زي /content/images/x.jpg)
  const absUrl = function(url) {
    if (!url) return "";
    const u = url.toString();
    if (u.startsWith("http://") || u.startsWith("https://")) return u;
    return "https://arab-wrestling.com" + (u.startsWith("/") ? u : "/" + u);
  };
  eleventyConfig.addFilter("absUrl", absUrl);
  eleventyConfig.addNunjucksFilter("absUrl", absUrl);

  // اسم عرض نظيف لمصدر الخبر انطلاقا من source_url (fightful.com -> Fightful.com)
  const KNOWN_SOURCE_NAMES = { "fightful.com": "Fightful.com", "wrestlinginc.com": "Wrestling Inc", "ringsidenews.com": "Ringside News" };
  const sourceName = function(url) {
    if (!url) return "";
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      return KNOWN_SOURCE_NAMES[host] || host;
    } catch (e) {
      return "";
    }
  };
  eleventyConfig.addFilter("sourceName", sourceName);
  eleventyConfig.addNunjucksFilter("sourceName", sourceName);

  const dateObj = function(str) {
    return new Date(str);
  };
  eleventyConfig.addFilter("dateObj", dateObj);
  eleventyConfig.addNunjucksFilter("dateObj", dateObj);

  const arabicShowName = function(str) {
    if (!str) return "";
    return str
      .replace(/\bRAW\b/gi, 'الرو')
      .replace(/\bNXT\b/gi, 'ان اكس تي')
      .replace(/\b(Smackdown|SmackDown)\b/gi, 'سماكداون')
      .replace(/\bDynamite\b/gi, 'داينامايت')
      .replace(/\bCollision\b/gi, 'كوليجن')
      .replace(/\bRampage\b/gi, 'رامبيج')
      .replace(/\bRoyal Rumble\b/gi, 'رويال رامبل')
      .replace(/\bWrestleMania\b/gi, 'ريسلمانيا')
      .replace(/\bSummerSlam\b/gi, 'سمرسلام');
  };
  eleventyConfig.addFilter("arabicShowName", arabicShowName);
  eleventyConfig.addNunjucksFilter("arabicShowName", arabicShowName);

  const stripDate = function(str) {
    if (!str) return "";
    return str
      .toString()
      .replace(/\b\d{1,2}[\.\/\-]\d{1,2}[\.\/\-]\d{2,4}\b/gi, '')
      .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{2,4}\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  };
  eleventyConfig.addFilter("stripDate", stripDate);
  eleventyConfig.addFilter("datedTonightTitle", (title, date) => require("./lib/news-head-title.cjs").datedTonightTitle(title, date));
  eleventyConfig.addNunjucksFilter("stripDate", stripDate);
  // A meta description cut at a fixed length ended mid-word/mid-sentence («…بدلا من...»): this one ends
  // where a sentence or clause ends. Head only, nothing visible (INCIDENTS #862).
  const metaDescription = require("./lib/meta-description.cjs").metaDescription;
  eleventyConfig.addFilter("metaDescription", metaDescription);
  eleventyConfig.addNunjucksFilter("metaDescription", metaDescription);

  const formatDate = function(dateObj, format) {
    if (!dateObj) return "";
    let day, month, year;
    const months = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

    if (dateObj instanceof Date) {
      if (isNaN(dateObj.getTime())) return "";
      day = dateObj.getUTCDate();
      month = dateObj.getUTCMonth();
      year = dateObj.getUTCFullYear();
    } else if (typeof dateObj === "string") {
      const str = dateObj.trim();
      const ymdMatch = str.match(/^(\d{4})[\.\/\-](\d{1,2})[\.\/\-](\d{1,2})/);
      if (ymdMatch) {
        year = parseInt(ymdMatch[1], 10);
        month = parseInt(ymdMatch[2], 10) - 1;
        day = parseInt(ymdMatch[3], 10);
      } else {
        const dmyMatch = str.match(/^(\d{1,2})[\.\/\-](\d{1,2})[\.\/\-](\d{4})/);
        if (dmyMatch) {
          day = parseInt(dmyMatch[1], 10);
          month = parseInt(dmyMatch[2], 10) - 1;
          year = parseInt(dmyMatch[3], 10);
        }
      }
    }

    if (day === undefined || isNaN(day) || month === undefined || isNaN(month) || year === undefined || isNaN(year)) {
      const d = new Date(dateObj);
      if (isNaN(d.getTime())) return String(dateObj);
      day = d.getUTCDate();
      month = d.getUTCMonth();
      year = d.getUTCFullYear();
    }

    if (month >= 0 && month < 12 && day > 0 && year > 0) {
      return day + " " + months[month] + " " + year;
    }
    return String(dateObj);
  };
  eleventyConfig.addFilter("date", formatDate);
  // «بتوقيت بلدك» (owner 2026-10-15): a guide's weekly time («8:00 مساء الاثنين بتوقيت شرق أمريكا») as data the page turns
  // into the visitor's own time (assets/localtime.js): «America/New_York|1|20:00»; empty when it has no clock time
  const GUIDE_ZONES = [[/شرق أمريكا/, "America/New_York"], [/المكسيك/, "America/Mexico_City"], [/اليابان/, "Asia/Tokyo"]];
  const GUIDE_DAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  eleventyConfig.addFilter("guideAt", function(w) {
    if (!w || !w.time || !(w.day in GUIDE_DAYS)) return "";
    const z = GUIDE_ZONES.find(([re]) => re.test(w.time));
    const m = String(w.time).match(/(\d{1,2}):(\d{2})\s*(فجر|صباح|ظهر|عصر|مساء)/);
    if (!z || !m) return "";
    let h = Number(m[1]) % 12;
    if (/عصر|مساء/.test(m[3]) || (m[3] === "ظهر" && h < 6)) h += 12;
    return `${z[1]}|${GUIDE_DAYS[w.day]}|${String(h).padStart(2, "0")}:${m[2]}`;
  });
  eleventyConfig.addFilter("yearOf", function(d) { const t = new Date(d); return isNaN(t) ? "" : String(t.getUTCFullYear()); });
  // A page's last change for the sitemap <lastmod> and dateModified: its date, or `url_changed` (stamped by the panel when a
  // title edit moves the page to a new address) when that is later. GCW Rock Bottom / The Score were renamed to «(2026)» on
  // 2026-11-09 and their new address kept «lastmod 2026-09-27», so Google had no reason to re-crawl the page it last saw
  // as a noindex redirect and kept the old dated URL as canonical (INCIDENTS #1173). Head and sitemap only.
  eleventyConfig.addFilter("lastChange", function(date, changed) {
    const a = new Date(date), b = new Date(changed || "");
    if (isNaN(a)) return isNaN(b) ? new Date() : b;
    return !isNaN(b) && b > a ? b : a;
  });
  // The real publication time and last change of a page, with the Cairo offset, for its head and the sitemap — never
  // the show's air date, which only the BroadcastEvent carries (lib/page-dates.cjs, INCIDENTS #1257).
  eleventyConfig.addFilter("pageDates", function(inputPath, date, data) { return require("./lib/page-dates.cjs").pageDates(inputPath, date, data); });
  eleventyConfig.addFilter("isoDay", function(v) { const d = new Date(v); return isNaN(d) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10); });
  // The end of the show for the BroadcastEvent structured data: start + the page's own duration
  // («02:25:26»). A show with no duration keeps only its startDate. Head only (INCIDENTS #915).
  // A bare event_date becomes the program's local air time with its offset, never midnight UTC (lib/air-start.cjs, INCIDENTS #1375).
  eleventyConfig.addFilter("airStart", function(date, url) { return require("./lib/air-start.cjs").airStart(date, url); });
  eleventyConfig.addFilter("eventEnd", function(start, duration) {
    const d = new Date(start);
    const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(duration || "").trim());
    if (isNaN(d) || !m) return "";
    const ms = ((+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0))) * 1000;
    if (!ms) return "";
    return new Date(d.getTime() + ms).toISOString();
  });
  eleventyConfig.addNunjucksFilter("date", formatDate);

  const jsonify = function(obj){
    return JSON.stringify(obj);
  };
  eleventyConfig.addFilter("jsonify", jsonify);
  eleventyConfig.addNunjucksFilter("jsonify", jsonify);

  // Pagination Helper: Smart Compact Range with Ellipses
  const smartPagination = function(pagination) {
    if (!pagination || !pagination.hrefs || pagination.hrefs.length <= 1) return [];

    const total = pagination.hrefs.length;
    const current = (pagination.pageNumber !== undefined ? pagination.pageNumber : 0) + 1;
    const delta = 2;

    const range = [];
    const rangeWithDots = [];
    let l;

    for (let i = 1; i <= total; i++) {
      if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
        range.push(i);
      }
    }

    for (let i of range) {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push({
            pageNum: l + 1,
            url: pagination.hrefs[l],
            isCurrent: (l + 1) === current,
            isEllipsis: false
          });
        } else if (i - l !== 1) {
          rangeWithDots.push({
            isEllipsis: true
          });
        }
      }
      rangeWithDots.push({
        pageNum: i,
        url: pagination.hrefs[i - 1],
        isCurrent: i === current,
        isEllipsis: false
      });
      l = i;
    }

    return rangeWithDots;
  };
  eleventyConfig.addFilter("smartPagination", smartPagination);
  eleventyConfig.addNunjucksFilter("smartPagination", smartPagination);

  // تحويل روابط منصات التواصل إلى Embeds حية تلقائيًا وسريعًا
  const autoEmbedSocials = function(contentHtml) {
    if (!contentHtml || typeof contentHtml !== "string") return contentHtml;
    
    // Pattern to match paragraphs that contain standalone social URLs
    return contentHtml.replace(/<p>(?:<a\s+[^>]*href=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>|([^<]+))<\/p>/gi, (match, hrefUrl, textUrl) => {
      let rawUrl = (hrefUrl || textUrl || "").trim();
      if (!rawUrl || !rawUrl.startsWith("http")) return match;

      // 1. Twitter / X (Supports any handle or status link)
      const twMatch = rawUrl.match(/^https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/([^\/\r\n]+)\/status\/([0-9]+)/i);
      if (twMatch) {
        let user = twMatch[1].trim();
        const tweetId = twMatch[2];
        if (!/^[a-zA-Z0-9_]+$/.test(user)) {
          user = "i";
        }
        return `<div class="social-embed-box embed-twitter" dir="ltr" lang="en" style="min-height:280px;"><blockquote class="twitter-tweet" data-lang="en" lang="en" data-dnt="true" dir="ltr"><div class="embed-skeleton-card"><div class="embed-platform-badge"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg><span>X (Twitter)</span></div><div class="embed-skeleton-shimmer"></div><span class="embed-skeleton-title">جاري تحميل منشور X...</span><span class="embed-skeleton-link"><a href="https://twitter.com/${user}/status/${tweetId}" target="_blank" rel="noopener">فتح المنشور على X &rarr;</a></span></div></blockquote></div>`;
      }

      // 2. Instagram
      const igMatch = rawUrl.match(/^https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel|reels|tv)\/([a-zA-Z0-9_-]+)/i);
      if (igMatch) {
        const igId = igMatch[1];
        const igUrl = `https://www.instagram.com/p/${igId}/?hl=en_US`;
        return `<div class="social-embed-box embed-instagram" dir="ltr" lang="en-US" style="min-height:560px;"><blockquote class="instagram-media instagram-embed" lang="en-US" dir="ltr" data-instgrm-locale="en_US" data-instgrm-captioned data-instgrm-permalink="${igUrl}" data-instgrm-version="14"><div class="embed-skeleton-card instagram-skeleton"><div class="embed-platform-badge"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg><span>Instagram</span></div><div class="embed-skeleton-shimmer"></div><span class="embed-skeleton-title">جاري تحميل منشور إنستجرام...</span><span class="embed-skeleton-link"><a href="${igUrl}" target="_blank" rel="noopener">فتح المنشور على Instagram &rarr;</a></span></div></blockquote></div>`;
      }

      // 3. YouTube (Videos, Live Streams, Shorts, Embeds, youtu.be)
      const ytMatch = rawUrl.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^&\s"']*(?:&|&amp;))*v=|shorts\/|live\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
      if (ytMatch) {
        const ytId = ytMatch[1];
        // A thumbnail that becomes the player on click: an iframe in the HTML made Google list every
        // story with a YouTube clip under «video isn't on a watch page» (INCIDENTS #142), and it loads faster.
        return ytFacade(ytId);
      }

      // 4. TikTok
      const ttMatch = rawUrl.match(/^https?:\/\/(?:www\.)?tiktok\.com\/@([a-zA-Z0-9_.-]+)\/video\/([0-9]+)/i);
      if (ttMatch) {
        const ttUser = ttMatch[1];
        const ttId = ttMatch[2];
        const ttUrl = `https://www.tiktok.com/@${ttUser}/video/${ttId}?lang=en`;
        return `<div class="social-embed-box embed-tiktok" dir="ltr" lang="en" style="min-height:480px;"><blockquote class="tiktok-embed" lang="en" dir="ltr" cite="${ttUrl}" data-video-id="${ttId}"><section><div class="embed-skeleton-card"><div class="embed-platform-badge"><span>TikTok</span></div><div class="embed-skeleton-shimmer"></div><span class="embed-skeleton-title">جاري تحميل فيديو TikTok...</span><span class="embed-skeleton-link"><a target="_blank" href="${ttUrl}">فتح الفيديو على TikTok &rarr;</a></span></div></section></blockquote></div>`;
      }

      // 5. Reddit
      const rdMatch = rawUrl.match(/^https?:\/\/(?:www\.)?(?:reddit\.com\/r\/[^\s\"\'<>]+|redd\.it\/[a-zA-Z0-9]+)/i);
      if (rdMatch) {
        return `<div class="social-embed-box embed-reddit" dir="ltr" lang="en" style="min-height:260px;"><blockquote class="reddit-embed-bq" lang="en" dir="ltr" data-embed-height="500"><div class="embed-skeleton-card"><div class="embed-platform-badge"><span>Reddit</span></div><div class="embed-skeleton-shimmer"></div><span class="embed-skeleton-title">جاري تحميل منشور Reddit...</span><span class="embed-skeleton-link"><a href="${rawUrl}" target="_blank" rel="noopener">فتح المنشور على Reddit &rarr;</a></span></div></blockquote></div>`;
      }

      // 6. Facebook (Posts, Shares, Videos, Reels, fb.watch, Permalinks)
      const fbMatch = rawUrl.match(/^https?:\/\/(?:www\.|m\.)?(?:facebook\.com\/(?:share\/(?:p|v|r)?\/[a-zA-Z0-9_-]+|[^\/\s"']+\/(?:posts|videos|photos)\/[0-9]+|permalink\.php\?[^\s"']+|photo(?:\.php|\/)\?[^\s"']+|watch\/?\?[^\s"']+|reel\/[0-9]+|story\.php\?[^\s"']+|[^\s"'<>]+)|fb\.watch\/[a-zA-Z0-9_-]+)/i);
      if (fbMatch) {
        return `<div class="social-embed-box embed-facebook" dir="ltr" lang="ar" style="min-height:420px; max-width:580px; margin:36px auto; display:flex; justify-content:center; text-align:center;"><div class="fb-post" data-href="${rawUrl}" data-width="auto" data-show-text="true" style="margin:0 auto; width:100%; display:flex; justify-content:center;"><blockquote cite="${rawUrl}" class="fb-xfbml-parse-ignore"><div class="embed-skeleton-card facebook-skeleton"><div class="embed-platform-badge"><svg width="20" height="20" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg><span>Facebook</span></div><div class="embed-skeleton-shimmer"></div><span class="embed-skeleton-title">جاري تحميل منشور فيسبوك...</span><span class="embed-skeleton-link"><a href="${rawUrl}" target="_blank" rel="noopener">فتح المنشور على Facebook &rarr;</a></span></div></blockquote></div></div>`;
      }

      return match;
    });
  };
  eleventyConfig.addFilter("autoEmbedSocials", autoEmbedSocials);
  eleventyConfig.addFilter("groupDownloadsByQuality", groupDownloadsByQuality);
  eleventyConfig.addNunjucksFilter("autoEmbedSocials", autoEmbedSocials);

  // --------------------------------------------------------------------------
  // 1. ربط أسماء المصارعين بالوسوم تلقائياً (Auto-Tag Linking for Superstars)
  // --------------------------------------------------------------------------
  const WRESTLING_SUPERSTARS = [
    { names: ["رومان رينز", "Roman Reigns"], slug: "رومان-رينز" },
    { names: ["كودي رودز", "Cody Rhodes"], slug: "كودي-رودز" },
    { names: ["سي إم بانك", "سي ام بانك", "CM Punk"], slug: "سي-ام-بانك" },
    { names: ["جون سينا", "John Cena"], slug: "جون-سينا" },
    { names: ["راندي أورتن", "راندي اورتن", "Randy Orton"], slug: "راندي-اورتن" },
    { names: ["ذا روك", "The Rock"], slug: "ذا-روك" },
    { names: ["بروك ليسنر", "Brock Lesnar"], slug: "بروك-ليسنر" },
    { names: ["أندرتيكر", "اندرتيكر", "The Undertaker"], slug: "اندرتيكر" },
    { names: ["سيث رولينز", "Seth Rollins"], slug: "سيث-رولينز" },
    { names: ["سامي زين", "Sami Zayn"], slug: "سامي-زين" },
    { names: ["كيفين أوينز", "كيفن اوينز", "Kevin Owens"], slug: "كيفين-اوينز" },
    { names: ["غونتر", "Gunther"], slug: "غونتر" },
    { names: ["درو ماكنتاير", "Drew McIntyre"], slug: "درو-ماكنتاير" },
    { names: ["إل إيه نايت", "ال ايه نايت", "LA Knight"], slug: "ال-ايه-نايت" },
    { names: ["ري ميستيريو", "ري ميستريو", "Rey Mysterio"], slug: "ري-ميستيريو" },
    { names: ["دومينيك ميستيريو", "دومينيك ميستريو", "Dominik Mysterio"], slug: "دومينيك-ميستيريو" },
    { names: ["سولو سيكوا", "Solo Sikoa"], slug: "سولو-سيكوا" },
    { names: ["جاكوب فاتو", "Jacob Fatu"], slug: "جاكوب-فاتو" },
    { names: ["جون موكسلي", "Jon Moxley"], slug: "جون-موكسلي" },
    { names: ["ويل أوسبري", "ويل اوسبري", "Will Ospreay"], slug: "ويل-اوسبري" },
    { names: ["ريا ريبلي", "Rhea Ripley"], slug: "ريا-ريبلي" },
    { names: ["بيكي لينش", "Becky Lynch"], slug: "بيكي-لينش" },
    { names: ["شارلوت فلير", "Charlotte Flair"], slug: "شارلوت-فلير" },
    { names: ["بايلي", "Bayley"], slug: "بايلي" },
    { names: ["ليف مورغان", "ليف مورجان", "Liv Morgan"], slug: "ليف-مورغان" },
    { names: ["تيفاني ستراتون", "Tiffany Stratton"], slug: "تيفاني-ستراتون" },
    { names: ["إيو سكاي", "ايو سكاي", "IYO SKY"], slug: "ايو-سكاي" },
    { names: ["بيانكا بيلير", "Bianca Belair"], slug: "بيانكا-بيلير" },
    { names: ["جايد كارجيل", "Jade Cargill"], slug: "جايد-كارجيل" },
    { names: ["توني خان", "Tony Khan"], slug: "توني-خان" },
    { names: ["تريبل إتش", "تربل اتش", "Triple H"], slug: "تريبل-اتش" },
    { names: ["فين بالور", "Finn Balor"], slug: "فين-بالور" },
    { names: ["ديميان بريست", "Damian Priest"], slug: "ديميان-بريست" },
    { names: ["داربي ألين", "داربي الين", "Darby Allin"], slug: "داربي-الين" },
    { names: ["سويرف ستريكلاند", "Swerve Strickland"], slug: "سويرف-ستريكلاند" },
    { names: ["كيني أوميغا", "كيني اوميغا", "Kenny Omega"], slug: "كيني-اوميغا" },
    { names: ["كازوتشيكا أوكادا", "Kazuchika Okada"], slug: "كازوتشيكا-اوكادا" },
    { names: ["آدم كول", "ادم كول", "Adam Cole"], slug: "ادم-كول" },
    { names: ["إم جيه إف", "ام جيه اف", "MJF"], slug: "ام-جيه-اف" }
  ];

  // Auto-linking of superstar names disabled as requested (keeps articles pure text)
  const autoLinkWrestlingStars = function(html) {
    return html;
  };
  eleventyConfig.addFilter("autoLinkWrestlingStars", autoLinkWrestlingStars);
  eleventyConfig.addNunjucksFilter("autoLinkWrestlingStars", autoLinkWrestlingStars);

  // --------------------------------------------------------------------------
  // --------------------------------------------------------------------------
  // 2. حماية الحرق ملغية تماماً بناءً على طلب المستخدم
  // --------------------------------------------------------------------------
  const wrapSpoilers = function(contentHtml) {
    return contentHtml;
  };
  eleventyConfig.addFilter("wrapSpoilers", wrapSpoilers);
  eleventyConfig.addNunjucksFilter("wrapSpoilers", wrapSpoilers);

  // ضغط الصور تلقائيًا ومنع حدوث أخطاء أو اختفاء للصور
  // The site's own pictures at the size a page needs, made on request by the arw-media worker from the one original in
  // R2 (owner's idea, INCIDENTS #369): «/content/images/a.jpg?w=800». No resized file in the deployment any more — the
  // ~7,500 of them took it past Cloudflare Pages' 20,000-file limit (INCIDENTS #368) — and no second copy in storage.
  const SIZED_RE = /^\/content\/images\/[^?#]+\.(?:jpe?g|png|webp)$/i;
  const sizedUrl = (rel, w) => `${encodeURI(String(rel).normalize("NFC"))}?w=${w}`;
  const optImgShortcode = async function(src, fallback) {
    const defaultFallback = "https://i.ibb.co/1fd4qVfY/9ovb3phc5b2u3q4d.jpg";
    let input = (src && typeof src === "string" && src.trim()) ? src.trim() : (fallback || defaultFallback);
    if (!input) return defaultFallback;

    let cleanInput = input;
    if (!cleanInput.startsWith("http://") && !cleanInput.startsWith("https://")) {
      if (!cleanInput.startsWith("/")) {
        cleanInput = "/" + cleanInput;
      }
    }

    const isLocal = cleanInput.startsWith("/content/") || cleanInput.startsWith("/images/");
    
    if (isLocal) {
      let decoded = cleanInput;
      try {
        decoded = decodeURIComponent(cleanInput);
      } catch (e) {}

      if (SIZED_RE.test(decoded)) return sizedUrl(decoded, 800);
      // already resized by an earlier build: no original needed
      const known = mapped(decoded, "800jpeg");
      if (known && !fs.existsSync("." + decoded)) return known;

      let resolvedSource = null;
      const candidates = [
        "." + cleanInput,
        "." + decoded,
        "." + decoded.normalize("NFD"),
        "." + decoded.normalize("NFC")
      ];

      for (const cand of candidates) {
        if (fs.existsSync(cand)) {
          resolvedSource = cand;
          break;
        }
      }

      if (!resolvedSource) {
        try {
          const filename = path.basename(decoded);
          const imagesDir = "./content/images";
          if (fs.existsSync(imagesDir)) {
            const files = fs.readdirSync(imagesDir);
            const targetNFC = filename.normalize("NFC");
            const targetNFD = filename.normalize("NFD");
            for (const f of files) {
              if (f === filename || f.normalize("NFC") === targetNFC || f.normalize("NFD") === targetNFD) {
                resolvedSource = path.join(imagesDir, f);
                break;
              }
            }
          }
        } catch (err) {}
      }

      if (!resolvedSource && /^\/content\/images\//.test(decoded)) resolvedSource = await fetchOriginal(decoded);

      if (resolvedSource) {
        try {
          const metadata = await Image(resolvedSource, {
            widths: [800],
            formats: ["jpeg"],
            outputDir: "_site/img/",
            urlPath: "/img/",
            sharpJpegOptions: { quality: 80, progressive: true }
          });
          const jpeg = metadata && metadata.jpeg && metadata.jpeg.length ? metadata.jpeg[metadata.jpeg.length - 1] : null;
          if (jpeg && jpeg.url) {
            IMG_MAP[mapKey(decoded, "800jpeg")] = jpeg.url;
            return jpeg.url;
          }
        } catch (e) {
          console.error("optImg local processing error:", resolvedSource, e);
        }
      }

      try {
        return encodeURI(decodeURIComponent(cleanInput));
      } catch (e) {
        return cleanInput;
      }
    }

    try {
      const metadata = await Image(cleanInput, {
        widths: [800],
        formats: ["jpeg"],
        outputDir: "_site/img/",
        urlPath: "/img/",
        sharpJpegOptions: { quality: 80, progressive: true }
      });
      const jpeg = metadata && metadata.jpeg && metadata.jpeg.length ? metadata.jpeg[metadata.jpeg.length - 1] : null;
      if (jpeg && jpeg.url) {
        return jpeg.url;
      }
    } catch (e) {
      try {
        return encodeURI(decodeURIComponent(cleanInput));
      } catch (err) {
        return cleanInput;
      }
    }

    return cleanInput;
  };

  eleventyConfig.addNunjucksAsyncShortcode("optImg", optImgShortcode);
  // The home slider shows each picture exactly as it was uploaded: the stored original, no «?w=» size (owner 2026-10-11,
  // INCIDENTS #419). Originals are already kept within 1280×720 and about 150 KB by arw-media (INCIDENTS #372).
  eleventyConfig.addFilter("fullImg", (src, fallback) => {
    const input = (typeof src === "string" && src.trim()) || fallback || "";
    if (!input || /^https?:\/\//.test(input)) return input;
    let rel = input.startsWith("/") ? input : "/" + input;
    try { rel = decodeURIComponent(rel); } catch {}
    return encodeURI(rel.replace(/\?w=\d+$/, "").normalize("NFC"));
  });
  // A small card picture (480px WebP, ~30 KB) for lists built in the browser. «الأكثر مشاهدة» showed
  // each page's og:image — the original upload, 350 KB and more — so its ten cards loaded long after
  // everything else (INCIDENTS #285). Pages carry it as <meta name="arw-thumb"> (a name with «:» never matched in the worker's HTMLRewriter).
  const optThumb = async function(src) {
    const input = (src && typeof src === "string") ? src.trim() : "";
    if (!input || /^https?:\/\//i.test(input)) return "";
    let rel = input.startsWith("/") ? input : "/" + input;
    try { rel = decodeURIComponent(rel); } catch (e) {}
    let file = "." + rel;
    if (!/^\.\/(content|images)\//.test(file)) return "";
    if (SIZED_RE.test(rel)) return sizedUrl(rel, 480); // made on request (INCIDENTS #369)
    // a picture already made by an earlier build is used as it is, original or not (INCIDENTS #330)
    const ready = mapped(rel, "480webp");
    if (ready) return ready;
    if (!fs.existsSync(file)) {
      file = /^\/content\/images\//.test(rel) ? await fetchOriginal(rel) : null;
      if (!file) return "";
    }
    try {
      const meta = await Image(file, { widths: [480], formats: ["webp"], outputDir: "_site/img/", urlPath: "/img/", sharpWebpOptions: { quality: 72 } });
      const w = meta && meta.webp && meta.webp[0];
      if (w && w.url) IMG_MAP[mapKey(rel, "480webp")] = w.url;
      return w && w.url ? w.url : "";
    } catch (e) { return ""; }
  };
  eleventyConfig.addNunjucksAsyncShortcode("optThumb", optThumb);
  // The panel's lists show each picture in a 50–58px square, and loaded the original or the 800px copy for it (70–400 KB
  // each, 15+ a page — INCIDENTS #362). Their thumbnail is the card's 480px WebP the site already has (~16 KB), taken from
  // the map without waiting (one awaited shortcode per row made search-index.json take 13 s). No picture of its own:
  // a 160px copy of every picture added ~3,000 files and took the deployment past Cloudflare Pages' 20,000-file limit,
  // so builds failed (INCIDENTS #368). "" when there is none yet: the panel shows the picture it has.
  eleventyConfig.addFilter("miniOf", function(src) {
    const input = (src && typeof src === "string") ? src.trim().replace(/^https?:\/\/(?:www\.)?arab-wrestling\.com(?=\/)/i, "") : "";
    if (!input || /^https?:\/\//i.test(input)) return "";
    let rel = input.startsWith("/") ? input : "/" + input;
    try { rel = decodeURIComponent(rel); } catch (e) {}
    return SIZED_RE.test(rel) ? sizedUrl(rel, 160) : mapped(rel, "480webp"); // 160px, made on request (INCIDENTS #369)
  });
  // a card's picture: the 480px WebP (~20–40 KB) — sharp on a phone's card too, which is about 255 points wide —
  // or the original when there is none (INCIDENTS #330)
  eleventyConfig.addNunjucksAsyncShortcode("optCard", async function(src) { return (await optThumb(src)) || String(src || ""); });
  // The whole tag, or nothing (an async shortcode can't be captured with {% set %} in Nunjucks)
  eleventyConfig.addNunjucksAsyncShortcode("optThumbMeta", async function(src) {
    const url = await optThumb(src);
    return url ? `<meta name="arw-thumb" content="https://arab-wrestling.com${url}">` : "";
  });

  const getItemTimestamp = function(item) {
    if (!item) return 0;
    if (item.date instanceof Date && !isNaN(item.date.getTime())) {
      return item.date.getTime();
    }
    if (item.data && item.data.date) {
      const d = new Date(item.data.date);
      if (!isNaN(d.getTime())) return d.getTime();
    }
    return 0;
  };

  const isNotFuture = function(item) {
    const ts = getItemTimestamp(item);
    // If the post has a date more than 2 minutes in the future, it is scheduled and hidden until that time
    if (ts && ts > (Date.now() + 120000)) {
      return false;
    }
    return true;
  };

  function deduplicateItems(items) {
    const seenIds = new Set();
    const seenUrls = new Set();
    const seenTitles = new Set();
    return items.filter(function(item) {
      const d = item.data || {};
      const sId = d.source_id ? String(d.source_id) : null;
      const sUrl = d.source_url ? String(d.source_url).replace(/\/+$/, "") : null;
      const title = (d.title || "").trim();

      if (sId) {
        if (seenIds.has(sId)) return false;
        seenIds.add(sId);
      }
      if (sUrl) {
        if (seenUrls.has(sUrl)) return false;
        seenUrls.add(sUrl);
      }
      if (title) {
        if (seenTitles.has(title)) return false;
        seenTitles.add(title);
      }
      return true;
    });
  }

  // Called once per article (2000+ times per build), each time over every item:
  // the per-item parts (url, federation, tags, date) are worked out once and kept.
  const relatedInfo = new WeakMap();
  const infoOf = function(item) {
    let info = relatedInfo.get(item);
    if (!info) {
      info = {
        url: (item.url || "").replace(/\/+$/, ""),
        fed: (item.data && item.data.federation || "").toString().trim().toUpperCase(),
        tags: item.data && Array.isArray(item.data.tags) ? item.data.tags.map(t => String(t || "").trim().toLowerCase()) : null,
        time: getItemTimestamp(item)
      };
      info.tagSet = info.tags ? new Set(info.tags) : null; // a Set lookup, not Array.includes, in the 7,800-pages x 5,000-stories loop (INCIDENTS #1094)
      relatedInfo.set(item, info);
    }
    return info;
  };
  // «ذات صلة» (owner, 2026-10-07): news only, on every page. Ranked by what really ties a story to this page — the
  // names it shares (a rare tag like a wrestler's name counts more than «WWE»), the same federation — and by time:
  // news from the days around this show or story first, so each page gets its own list instead of the same newest four.
  let tagCounts = null;
  const tagWeight = function(allContent, t) {
    if (!tagCounts) {
      tagCounts = new Map();
      for (const item of allContent) for (const x of (infoOf(item).tags || [])) tagCounts.set(x, (tagCounts.get(x) || 0) + 1);
    }
    const n = tagCounts.get(t) || 0;
    return n > 300 ? 2 : n > 60 ? 4 : 6;
  };
  // the news items of a collection, found once: every page scans only them, not every show, recap and page (build time, INCIDENTS #589)
  const newsOnly = new WeakMap();
  const newsOf = (allContent) => {
    let list = newsOnly.get(allContent);
    if (!list) { list = allContent.filter((it) => it && it.url && /^\/news\//.test(it.url)); newsOnly.set(allContent, list); }
    return list;
  };
  const getRelatedPosts = function(currentUrl, tags, federation, allContent, limit, excludeProgram, refDate) {
    if (!allContent || !Array.isArray(allContent)) return [];
    const pool = newsOf(allContent);
    const maxItems = (typeof limit === "number" && limit > 0) ? limit : 4;
    const normUrl = (currentUrl || "").replace(/\/+$/, "");
    const currentTags = Array.isArray(tags)
      ? [...new Set(tags.map(t => String(t || "").trim().toLowerCase()).filter(Boolean))]
      : [];
    const targetFed = (federation || "").toString().trim().toUpperCase();
    const ref = refDate ? new Date(refDate).getTime() : NaN;
    const DAY = 86400000;

    const best = [];
    const better = (a, b) => a.score !== b.score ? a.score > b.score : a.gap !== b.gap ? a.gap < b.gap : a.time !== b.time ? a.time > b.time : a.idx < b.idx;
    for (let idx = 0; idx < pool.length; idx++) {
      const item = pool[idx];
      const info = infoOf(item);
      if (info.url === normUrl) continue;

      let score = 0;
      if (targetFed && info.fed && targetFed === info.fed) score += 3;
      if (currentTags.length && info.tagSet) for (const t of currentTags) if (info.tagSet.has(t)) score += tagWeight(allContent, t);
      if (!score) continue;
      const gap = isNaN(ref) ? 0 : Math.abs(info.time - ref);
      if (!isNaN(ref)) score += gap <= 2 * DAY ? 6 : gap <= 7 * DAY ? 4 : gap <= 30 * DAY ? 2 : 0;

      const cand = { item, score, gap, time: info.time, idx };
      if (best.length === maxItems && !better(cand, best[best.length - 1])) continue;
      let at = best.length;
      while (at > 0 && better(cand, best[at - 1])) at--;
      best.splice(at, 0, cand);
      if (best.length > maxItems) best.pop();
    }

    return best.map(s => s.item);
  };
  eleventyConfig.addFilter("getRelatedPosts", getRelatedPosts);
  eleventyConfig.addNunjucksFilter("getRelatedPosts", getRelatedPosts);


  eleventyConfig.addCollection("shows", function(collectionApi) {
    return collectionApi.getFilteredByGlob("content/shows/*.md")
      .filter(item => isNotFuture(item) && !(item.data && item.data.nostalgia_series) && !(item.data && item.data.tags && (Array.isArray(item.data.tags) ? (item.data.tags.includes("nostalgia") || item.data.tags.includes("نوستالجيا")) : (item.data.tags === "nostalgia" || item.data.tags === "نوستالجيا"))))
      .sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a));
  });
  eleventyConfig.addCollection("recaps", function(collectionApi) {
    return collectionApi.getFilteredByGlob("content/recaps/*.md").filter(isNotFuture).sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a));
  });
  eleventyConfig.addCollection("news", function(collectionApi) {
    const raw = collectionApi.getFilteredByGlob("content/news/*.md").filter(isNotFuture).sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a));
    return deduplicateItems(raw);
  });
  eleventyConfig.addCollection("nostalgiaShows", function(collectionApi) {
    return collectionApi.getFilteredByGlob(["content/nostalgia/*.md", "content/nostalgia-series/*.md"]).filter(isNotFuture).sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a));
  });
  // «المتابعة» (owner 2026-10-15): the newest full translated shows (content/shows only: no recaps, no news, no
  // nostalgia), for the worker that tells each show's followers (pages/follow-feed.njk → /follow-feed.json)
  eleventyConfig.addCollection("followFeed", function(collectionApi) {
    return collectionApi.getFilteredByGlob("content/shows/*.md").filter(isNotFuture).sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a)).slice(0, 40);
  });
  eleventyConfig.addCollection("allContent", function(collectionApi) {
    const shows = collectionApi.getFilteredByGlob(["content/shows/*.md", "content/nostalgia/*.md"]).filter(isNotFuture);
    shows.forEach(function(i){ i.kind = "show"; });
    const recaps = collectionApi.getFilteredByGlob("content/recaps/*.md").filter(isNotFuture);
    recaps.forEach(function(i){ i.kind = "recap"; });
    const news = deduplicateItems(collectionApi.getFilteredByGlob("content/news/*.md").filter(isNotFuture));
    news.forEach(function(i){ i.kind = "news"; });
    return shows.concat(recaps, news).sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a));
  });

  const getDateValue = function(item) {
    const raw = (item.data && (item.data.event_date || item.data.date)) || null;
    if (raw instanceof Date && !isNaN(raw.getTime())) return raw;
    if (raw) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  // بيجمع كل عروض "البرامج" اللي ليها حلقات أو نسخ متكررة (لما تتحط خانة "اسم البرنامج" في اللوحة).
  // - لو البرنامج له رقم موسم/حلقة صريح (زي برنامج بحلقات مرقّمة): بيتجمع ويترقّم عادي.
  // - لو مفيش رقم موسم/حلقة (زي عروض أسبوعية متكررة زي الرو/سماكداون/ديناميت): الموقع بيستنتج تلقائيًا
  //   السنة من "تاريخ العرض" بدل الموسم، وتاريخ العرض المختصر (يوم/شهر) بدل رقم الحلقة، فتحصل على نفس شكل
  //   الترقيم الاحترافي من غير ما تكتب أي أرقام يدوي - بس اسم البرنامج واحد موحّد في كل نسخة (مثلاً "WWE Raw").
  // الدالة دي عامة وبتتنادى مرتين: مرة على مجلد "shows" ومرة على مجلد "recaps"، عشان نفس الميزة تشتغل في الاتنين.
  const buildProgramsGrouped = function(collectionApi, glob) {
    const items = collectionApi.getFilteredByGlob(glob);
    const map = new Map();

    const seriesDefs = collectionApi.getFilteredByGlob("content/nostalgia-series/*.md");
    const nostalgiaSeriesMap = new Map();
    seriesDefs.forEach(function(sItem) {
      const sSlug = String(sItem.fileSlug || "").trim();
      if (sSlug) {
        const isProg = (sItem.data.series_type === "program") || /برنامج/i.test(sItem.data.title || "");
        nostalgiaSeriesMap.set(sSlug, {
          title: sItem.data.title || sSlug,
          series_type: sItem.data.series_type || (isProg ? "program" : "shows"),
          isProgram: isProg
        });
      }
    });

    items.forEach(function(item) {
      const inputPath = String(item.inputPath || "");
      const isNostalgia = !!(item.data && (item.data.nostalgia_series || inputPath.includes("content/nostalgia")));
      let rawName = item.data && item.data.program_name;
      let isProgram = false;

      if (isNostalgia) {
        const ref = String(item.data.nostalgia_series || "").trim();
        const sInfo = nostalgiaSeriesMap.get(ref);
        let sTitle = (sInfo && sInfo.title) || item.data.nostalgia_series_title || ref;
        if (!sTitle) {
          sTitle = (item.data.title || "").replace(/\s*\(نوستالجيا\)\s*/g, "");
        }
        isProgram = (item.data.series_type === "program") ||
                    (sInfo && sInfo.series_type === "program") ||
                    /برنامج/i.test(sTitle) ||
                    /برنامج/i.test(item.data.title || "");

        const cleanEventName = String(sTitle).replace(/^عرض\s+/g, "").trim();
        if (isProgram) {
          if (/^برنامج\s+/i.test(cleanEventName)) {
            rawName = "حلقات " + cleanEventName;
          } else {
            rawName = "حلقات برنامج " + cleanEventName;
          }
        } else {
          rawName = "رحلة الوصول إلى عرض " + cleanEventName;
        }
        item.data.program_name = rawName;
      }

      if (!rawName || !String(rawName).trim()) return;
      const name = String(rawName).trim();
      const slug = isNostalgia ? arabicSlug("nostalgia-" + (item.data.nostalgia_series || name)) : arabicSlug(name);
      if (!slug) return;

      if (!map.has(slug)) {
        map.set(slug, { 
          slug: slug, 
          name: name, 
          isNostalgia: isNostalgia,
          isProgram: isProgram,
          seriesType: isProgram ? "program" : "shows",
          episodes: [] 
        });
      }

      const seasonRaw = parseInt(item.data.season_number, 10);
      const dateVal = getDateValue(item);
      const season = isNaN(seasonRaw) ? null : seasonRaw;
      const year = dateVal ? dateVal.getUTCFullYear() : null;
      const monthNum = dateVal ? (dateVal.getUTCMonth() + 1) : null;
      const dayNum = dateVal ? dateVal.getUTCDate() : null;
      const shortDate = dateVal ? ("يوم " + dayNum + " شهر " + monthNum) : null;
      // «فعالية سنوية» is gone from the panel: every show is listed the same way — by its date, newest first —
      // whatever an older file still says (owner, 2026-10-07; INCIDENTS #332)
      const isAnnual = isNostalgia;

      const episodeRaw = isNostalgia ? (item.data.nostalgia_order || item.data.episode_number) : item.data.episode_number;
      const episodeLabel = (episodeRaw !== undefined && episodeRaw !== null && String(episodeRaw).trim() !== "")
        ? String(episodeRaw).trim()
        : null;
      const episodeSortNum = (episodeLabel !== null && /^\d+$/.test(episodeLabel)) ? parseInt(episodeLabel, 10) : null;

      const groupKey = isAnnual ? -1 : (season !== null ? season : (year !== null ? year : 0));
      const groupType = isNostalgia ? "nostalgia" : (isAnnual ? "annual" : (season !== null ? "season" : (year !== null ? "year" : "misc")));

      let pillLabel = isAnnual
        ? (item.data.title || item.data.headline || "").trim()
        : (episodeLabel !== null ? episodeLabel : (shortDate || null));

      if (isNostalgia) {
        const isMain = item.data.nostalgia_main === true || item.data.nostalgia_main === "true";
        if (isProgram) {
          pillLabel = isMain ? "الحلقة الختامية" : ("الحلقة " + (item.data.nostalgia_order || 1));
        } else {
          pillLabel = isMain ? "العرض الختامي" : ("عرض " + (item.data.nostalgia_order || 1));
        }
      }

      map.get(slug).episodes.push({
        url: item.url,
        title: item.data.title || "",
        headline: item.data.headline || "",
        image: item.data.image || "",
        season: season,
        episodeLabel: episodeLabel,
        episodeSortNum: episodeSortNum,
        shortDate: shortDate,
        year: year,
        month: monthNum,
        day: dayNum,
        groupKey: groupKey,
        groupType: groupType,
        pillLabel: pillLabel,
        isNostalgia: isNostalgia,
        isProgram: isProgram,
        seriesType: isProgram ? "program" : "shows",
        timestamp: getItemTimestamp(item),
        federation: (item.data && item.data.federation) || "",
        // «طريقة ظهوره في قائمة العروض» in the panel: "name" = by its English title, otherwise by its date
        cardTitle: (item.data && item.data.card_title) || "",
        // the federation the panel files the section under in «مكتبة العروض» (empty = by the section's name)
        libraryFederation: String((item.data && item.data.library_federation) || "").trim(),
        eventDate: (item.data && (item.data.event_date || item.data.date)) || null,
        // the card shows when the show was added to the site, not when it aired (owner 2026-10-11, INCIDENTS #420)
        addedDate: item.date || (item.data && item.data.date) || null,
        duration: (item.data && item.data.duration) || "",
        showType: (item.data && item.data.show_type) || ""
      });
    });

    const programs = Array.from(map.values());

    programs.forEach(function(prog) {
      const aired = require("./lib/newest-show.cjs").byAired(prog.name);
      prog.episodes.sort(function(a, b) {
        if (a.groupKey !== b.groupKey) return a.groupKey - b.groupKey;
        const ea = a.episodeSortNum === null ? Infinity : a.episodeSortNum;
        const eb = b.episodeSortNum === null ? Infinity : b.episodeSortNum;
        if (ea !== eb) return ea - eb;
        return prog.isNostalgia ? a.timestamp - b.timestamp : aired(b, a); // by air date, like its library section
      });

      const seasonsMap = new Map();
      prog.episodes.forEach(function(ep) {
        if (!seasonsMap.has(ep.groupKey)) seasonsMap.set(ep.groupKey, { type: ep.groupType, episodes: [] });
        seasonsMap.get(ep.groupKey).episodes.push(ep);
      });

      prog.seasons = Array.from(seasonsMap.entries())
        .map(function(entry) {
          return { number: entry[0], type: entry[1].type, episodes: entry[1].episodes };
        })
        .sort(function(a, b) { return a.number - b.number; });

      // "series" = برنامج/مسلسل ليه رقم موسم أو رقم/عنوان حلقة مكتوب صريح (زي WWE LFG) → يستخدم كلمة "حلقة/حلقات".
      // "recurring" = عرض متكرر مفيهوش أي ترقيم صريح وبيعتمد على تاريخ العرض بس (زي WWE Raw) → يستخدم كلمة "عرض/عروض".
      prog.mode = (prog.isProgram || prog.seriesType === "program")
        ? "series"
        : (prog.isNostalgia
            ? "recurring"
            : (prog.episodes.some(function(ep) { return ep.season !== null || ep.episodeLabel !== null; }) ? "series" : "recurring"));
    });

    return programs;
  };

  eleventyConfig.addCollection("programsGrouped", function(collectionApi) {
    return buildProgramsGrouped(collectionApi, ["content/shows/*.md", "content/nostalgia/*.md"]);
  });
  // «مكتبة العروض»: every section the shows are linked to (the dashboard's «اسم البرنامج»),
  // the most recently created section first, each with its shows newest first. Nostalgia series have their
  // own section and are left out; scheduled (future) shows are not listed yet.
  // «مكتبة العروض» by federation (owner's request 2026-10-07): the library page lists the federations, and each
  // federation has its own page (/library/federation/<key>/) with its sections. A section joins a federation by
  // the federation picked for it in the panel (library_federation on its latest show), else by its name
  // («CMLL Lunes Clasico» → CMLL), else by the federation set on its shows; listed in this order.
  const LIBRARY_PROMOTIONS = [
    { key: "wwe", mark: "WWE", name: "World Wrestling Entertainment", h: 6, s: 64, fed: "WWE" },
    { key: "aew", mark: "AEW", name: "All Elite Wrestling", h: 42, s: 80, fed: "AEW" },
    { key: "njpw", mark: "NJPW", name: "New Japan Pro-Wrestling", h: 215, s: 16, fed: "NJPW" },
    { key: "tna", mark: "TNA", name: "Total Nonstop Action Wrestling", h: 262, s: 56, fed: "TNA" },
    { key: "roh", mark: "ROH", name: "Ring of Honor", h: 218, s: 56, fed: "ROH" },
    { key: "cmll", mark: "CMLL", name: "Consejo Mundial de Lucha Libre", h: 205, s: 78, re: /^CMLL\b/i },
    { key: "aaa", mark: "AAA", name: "Lucha Libre AAA Worldwide", h: 350, s: 68, re: /^(AAA\b|Lucha Libre AAA)/i },
    // one fights federation, «MMA», with the UFC's two programs and boxing in it (owner 2026-12-13: «اعمل اسم الاتحاد في
    // المكتبة يكون MMA وحط فيه برنامج Boxing والبرنامجين بتوع ufc»). The key stays «ufc»: its page, its guide and its
    // followers (worker/src/follows.ts «libfed») keep their address
    { key: "ufc", mark: "MMA", name: "رياضات القتال المختلطة", h: 24, s: 70, re: /^(UFC|Boxing|PFL|ONE (?:Championship|Fight Night|Friday Fights)|BKFC|RIZIN|Bellator)\b/i, fed: "MMA" },
    { key: "mlw", mark: "MLW", name: "Major League Wrestling", h: 190, s: 62, re: /^MLW\b/i },
    { key: "nwa", mark: "NWA", name: "National Wrestling Alliance", h: 30, s: 22, re: /^NWA\b/i },
    { key: "gcw", mark: "GCW", name: "Game Changer Wrestling", h: 330, s: 58, re: /^GCW\b/i },
    { key: "mlp", mark: "MLP", name: "Maple Leaf Pro Wrestling", h: 0, s: 66, re: /^MLP\b/i },
    { key: "ajpw", mark: "AJPW", name: "All Japan Pro Wrestling", h: 228, s: 50, re: /^AJPW\b/i },
    { key: "noah", mark: "NOAH", name: "Pro Wrestling NOAH", h: 150, s: 55, re: /^(Pro Wrestling )?NOAH\b/i },
    { key: "stardom", mark: "STARDOM", name: "World Wonder Ring Stardom", h: 300, s: 50, re: /^Stardom\b/i },
    { key: "marigold", mark: "Marigold", name: "Dream Star Fighting Marigold", h: 38, s: 85, re: /^Marigold\b/i },
    { key: "tjpw", mark: "TJPW", name: "Tokyo Joshi Pro-Wrestling", h: 320, s: 65, re: /^TJPW\b/i },
    { key: "revpro", mark: "RevPro", name: "Revolution Pro Wrestling", h: 355, s: 45, re: /^(RevPro|Rev Pro)\b/i },
    { key: "progress", mark: "PROGRESS", name: "PROGRESS Wrestling", h: 170, s: 45, re: /^PROGRESS\b/i },
    { key: "hog", mark: "HOG", name: "House of Glory", h: 275, s: 40, re: /^HOG\b/i },
    { key: "wow", mark: "WOW", name: "Women of Wrestling", h: 285, s: 60, re: /^WOW\b/i },
    { key: "row", mark: "ROW", name: "Reality of Wrestling", h: 120, s: 35, re: /^Reality of Wrestling\b/i },
    { key: "documentaries", mark: "وثائقيات", name: "أفلام وسلاسل وثائقية عن المصارعة والقتال", h: 200, s: 18, re: /^Dark Side\b/i },
    { key: "indie", mark: "INDIE", name: "الاتحادات المستقلة", h: 166, s: 56, fed: "INDIE" },
  ];
  const libraryPromotionOf = function(prog) {
    const chosen = String(prog.chosen || "").trim();
    if (chosen) {
      const c = chosen.toLowerCase();
      const known = LIBRARY_PROMOTIONS.find(function(x) { return x.key === c || x.mark.toLowerCase() === c; });
      if (known) return known;
      // A federation typed in the panel that isn't in the list above: its own page, a colour from its name
      const key = arabicSlug(chosen) || c.replace(/[^a-z0-9]+/g, "-");
      let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 360;
      return { key: key, mark: chosen, name: chosen, h: h, s: 55, custom: true };
    }
    const name = String(prog.name || "");
    return LIBRARY_PROMOTIONS.find(function(x) { return x.re && x.re.test(name); })
      || LIBRARY_PROMOTIONS.find(function(x) { return x.fed && x.fed === prog.federation; })
      || LIBRARY_PROMOTIONS.find(function(x) { return x.key === "indie"; });
  };
  const buildLibrary = function(collectionApi) {
    const now = Date.now();
    return buildProgramsGrouped(collectionApi, ["content/shows/*.md"])
      .filter(function(p) { return !p.isNostalgia; })
      .map(function(p) {
        const shows = p.episodes.filter(function(e) { return !e.isNostalgia && e.timestamp <= now; })
          .sort(function(a, b) { return b.timestamp - a.timestamp; });
        const fedCount = {};
        shows.forEach(function(e) { if (e.federation) fedCount[e.federation] = (fedCount[e.federation] || 0) + 1; });
        const federation = Object.keys(fedCount).sort(function(a, b) { return fedCount[b] - fedCount[a]; })[0] || "";
        // When the section first appeared on the site = its oldest show.
        const firstAdded = shows.length ? shows[shows.length - 1].timestamp : 0;
        // The Arabic name people search with: «عرض الرو 28.09.2026 مترجم» → «عرض الرو». Search Console:
        // «عرض الرو الاخير» (2.3k impressions, position 4) landed on the home page, not on this
        // program's page, whose title only said «WWE RAW مترجم» (INCIDENTS #274).
        const latestHeadline = shows[0] ? String(shows[0].headline || "") : "";
        // A series' headline carries its episode («… الموسم 2 الحلقة 5 مترجم»): the program's name is without it
        const cleanHead = function(h) { return String(h || "").replace(/(^|\s)(?:دابيلو|دابليو|دبيلو|ديبليو)(?=\s|$)/g, "$1دبليو").replace(/\(.*?\)/g, " ").replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s*مترجم[ةه]?\s*$/, "").replace(/\s*(?:الموسم|موسم)\s*\d+/g, " ").replace(/\s*(?:الحلقة|حلقة)\s*\d+/g, " ").replace(/\s+/g, " ").replace(/\s*[-–—:]+\s*$/, "").trim(); };
        // The program's own name, not one show's («عرض بروجريس شابتر 198 وين سبتمبر اندز»): a fixed name where the
        // headlines don't agree, else the latest show's name when it repeats, else the most common one, else the words
        // every headline starts with (minus a trailing number word), else the latest show's
        const AR_NAMES = {
          "progress-wrestling": "عرض بروجرس ريسلينج",
          "mlp-northern-rising": "عرض ام ال بي نورثرن رايزنج",
          "hog": "عرض اتش او جي",
          "wwe-live": "عرض دبليو دبليو اي لايف",
          "marigold": "عرض ماريجولد",
          "stardom": "عرض ستار دوم",
          "reality-of-wrestling": "عرض رياليتي اوف ريسلينج",
          "revpro-anniversary-shows": "عرض ريف برو انفيرسري شو",
          // sections that took one show's own name: «عروض تايسون فيوري ضد أنتوني جوشوا» for Boxing, «عروض سماك داون» for the
          // members' requests, «اول ان لندن», «انيفيرساريو 93», «تاناهاشي جام 2» (INCIDENTS #1702)
          "boxing": "عرض الملاكمة",
          "revpro": "عرض ريف برو",
          "aew-all-in": "عرض اول ان",
          "cmll-aniversario": "عرض سي ام ال ال انيفيرساريو",
          "njpw-tanahashi-jam": "عرض ان جيه بي دبليو تاناهاشي جام",
          "طلبات-الاعضاء-المميزين": "طلبات الأعضاء المميزين",
          // its two shows wrote «دبليو» and «دابيلو», so the words they share were only «عرض ايه اي» (INCIDENTS #2032)
          "aew-special-events": "عرض ايه اي دبليو",
        };
        const names = shows.map(function(x) { return cleanHead(x.headline); }).filter(function(n) { return /[\u0600-\u06FF]/.test(n); });
        const freq = {}; names.forEach(function(n) { freq[n] = (freq[n] || 0) + 1; });
        const top = Object.keys(freq).sort(function(a, b) { return freq[b] - freq[a]; })[0];
        let arName = cleanHead(latestHeadline);
        if (AR_NAMES[p.slug]) arName = AR_NAMES[p.slug];
        else if (freq[arName] >= 2) {}
        else if (top && freq[top] >= 2) arName = top;
        else if (names.length > 1) {
          let common = names[0].split(" ");
          names.forEach(function(n) { const w = n.split(" "); let k = 0; while (k < common.length && k < w.length && common[k] === w[k]) k++; common = common.slice(0, k); });
          while (common.length && /\d|^(شابتر|الليلة|ليلة|اليوم|الجزء|الحدث)$/.test(common[common.length - 1])) common.pop();
          if (common.length >= 2) arName = common.join(" ");
        }
        // A yearly event's name without the year of its latest edition («… ديث بيفور ديشونر 2026» → «… ديث بيفور ديشونر»)
        arName = arName.replace(/\s+(19|20)\d{2}$/, "");
        // The library page is a collection, so its title is always plural (owner, 2026-10-06):
        // «عرض الرو» → «عروض الرو مترجمة», «برنامج …» → «حلقات برنامج … مترجمة»
        // …and a program with Arabic commentary («WWE RAW (تعليق للعربي)») is never «مترجمة»: «عروض الرو بتعليق عربي» (INCIDENTS #1390)
        const arabicCommentary = require("./lib/arabic-commentary.cjs").isArabicCommentary(p.name, p.slug);
        const libWord = arabicCommentary ? " بتعليق عربي" : " مترجمة";
        // A catch-all section («AEW Special Events») holds one-off shows, so it is never named after the federation alone
        // («عروض ايه اي دبليو مترجمة» reads as all of AEW) nor after its only show (INCIDENTS #2032)
        const sectionTitle = require("./lib/section-titles.cjs").sectionTitle(p.slug, p.name);
        const arLibTitle = sectionTitle ? sectionTitle + libWord
          : !/[\u0600-\u06FF]/.test(arName) ? ""
          : /^عرض\s/.test(arName) ? arName.replace(/^عرض\s/, "عروض ") + libWord
          : /^(برنامج|مسلسل)\s/.test(arName) ? "حلقات " + arName + libWord
          : "عروض " + arName + libWord;
        // A catch-all section for one-off events is not named after its only show in the head: the title of
        // /library/njpw-special-events/ read «عروض ان جيه بي دبليو تايتشي سكول برو ريسلنج 2 2026» and Google left it
        // «discovered, not indexed» for 157 hours (INCIDENTS #883). The names are in lib/section-titles.cjs, for the H1 too (INCIDENTS #2032).
        // …and a section named with a «~» subtitle («عروض ان جيه بي دبليو باور ستراجيل ~ سوبر جونيور تاج ليج مترجمة») is named
        // in the head by its program alone, without the tilde (INCIDENTS #1163)
        // a program with Arabic commentary is searched «… بالتعليق العربي»: its head title says that (the H1 keeps «بتعليق عربي», INCIDENTS #1393)
        const arHeadTitle = (sectionTitle ? arLibTitle : "") || (/~/.test(arLibTitle) ? arLibTitle.replace(/\s*~[^]*?(?=\s+مترجمة$)/, "") : "") || (arabicCommentary && arLibTitle ? arLibTitle.replace(/ بتعليق عربي$/, " بالتعليق العربي") : "")
          // …and in the spelling people search («عروض سيرفايفر سيريس», not the headline's «سرفايفر», INCIDENTS #1633)
          || (require("./lib/show-seo.cjs").searchSpelling(arLibTitle) !== arLibTitle ? require("./lib/show-seo.cjs").searchSpelling(arLibTitle) : "");
        // Other spellings people search with (INCIDENTS #275)
        const ALIASES = {
          "wwe-raw": ["دبليو دبليو إي راو", "دبليو دبليو اي رو", "رو", "الرو", "راو", "عرض رو", "الرو الاخير", "الرو مترجم", "WWE Raw", "WWE RAW مترجم", "Monday Night Raw", "raw مترجم", "wwe مترجم", "مصارعة حرة مترجم", "عرض الرو الاخير مترجم نتفلكس", "WWE RAW Netflix", "الرو نتفلكس", "عرض الرو الاخير مترجم عربي", "عرض الرو الاخير كامل ومترجم", "عرض الرو الأخير مترجم كامل", "عرض رو الاخير مترجم", "عرض رو مترجم", "عرض الرو مترجم",
            // «عرض راو مترجم» 8.3 (RAW 30.11), «اخر عرض الرو» 9.4 and «عرض الرو الاخير» 5.7 (RAW 07.12), «عرض الرو الأخير 2026» 9.0:
            // the «راو» form with «عرض» and the «اخر …» order were missing; the «الأخير/اخر» ones stay on the newest episode only
            // (latest filter in lib/show-seo.cjs). Structured data only (INCIDENTS #1656)
            "عرض راو", "عرض راو مترجم", "عرض الراو مترجم", "اخر عرض الرو", "آخر عرض الرو", "عرض الرو الاخير", "عرض الرو الأخير 2026", "مشاهدة عرض الرو الاخير"],
          "wwe-smackdown": ["دبليو دبليو إي سماك داون", "سماك داون", "سماكداون", "سماك دون", "سمك داون", "سماك دوان", "سماك داون الأخير", "عرض سماك داون", "عرض سماك داون مترجم", "WWE SmackDown", "Friday Night SmackDown", "WWE SmackDown مترجم", "wwe مترجم", "مصارعة حرة مترجم", "عرض سماك داون الأخير 2026", "عرض سماك داون الاخير مترجم", "عرض سماك داون الاخير مترجم كامل", "عرض سماكداون مترجم", "عرض سماك داون الاخير", "wwe smackdown مترجم",
            // «عرض سماك داون الأخير» 6.7 and «عرض سماك داون مترجم» 7.5 (SmackDown 04.12), «عرض سماك داون الاخير اليوم» 3.7 on the home page (INCIDENTS #1656)
            "اخر عرض سماك داون", "آخر عرض سماك داون", "عرض سماك داون الأخير مترجم", "عرض سماك داون الاخير اليوم", "مشاهدة عرض سماك داون الاخير"],
          "aew-wrestledream": ["ريسلدريم", "ريستل دريم", "ويستل دريم", "ريسل دريم", "WrestleDream", "AEW WrestleDream", "AEW WrestleDream مترجم", "ريسل دريم مترجم", "ايه اي دبليو ريسل دريم مترجم"],
          "wwe-nxt": ["إن إكس تي", "ان اكس تي", "ان إكس تي", "إن اكس تي", "اكس تي", "ان اكس", "ان اكس تي مترجم", "ان اكس تي الاخير", "NXT مترجم", "NXT", "WWE NXT", "عرض NXT الأخير", "عرض NXT مترجم", "عرض ان اكس تي الأخير مترجم"],
          // «عرض nxt الأخير» 10 on NXT 10.11 and 6.7 on NXT 04.11: the program was written in Latin letters with «عرض … الأخير», a form no name
          // had; «عروض aew» 8, «مشاهدة عرض aew» 11.5, «مشاهدة عروض aew» 19 on the AEW weekly pages the same way. Structured data only (INCIDENTS #1343)
          "aew-dynamite": ["داينامايت", "عرض داينامايت", "ديناميت", "دايناميت", "داينمايت", "عرض ديناميت", "AEW Dynamite", "AEW مترجم", "ايه اي دبليو", "ايه اي دبليو ديناميت", "عرض AEW Dynamite الأخير", "عرض AEW الأخير", "عرض AEW مترجم", "AEW Dynamite مترجم", "ايه اي دبليو مترجم", "عرض ايه اي دبليو ديناميت الاخير", "عروض AEW", "مشاهدة عرض AEW", "مشاهدة عروض AEW مترجمة"],
          "aew-collision": ["كوليجن", "كوليجين", "كولجن", "كوليشن", "AEW Collision", "AEW Collision مترجم", "عرض كوليجن مترجم", "عرض AEW Collision الأخير", "AEW مترجم", "عروض AEW", "مشاهدة عرض AEW"],
          "tna-impact": ["إمباكت", "امباكت", "TNA iMPACT", "تي إن إيه", "تي ان ايه", "تي ان ايه امباكت", "عرض امباكت مترجم", "عرض امباكت الاخير", "عرض تي ان ايه الاخير", "TNA Impact مترجم", "TNA Wrestling مترجم"],
          "wwe-main-event": ["مين إيفنت", "مين ايفنت", "ماين ايفنت", "ماين إيفنت", "عرض ماين ايفنت مترجم", "عرض ماين ايفنت الاخير", "WWE Main Event", "عرض مين ايفنت مترجم", "عرض مين ايفنت الاخير", "WWE Main Event مترجم"],
          "roh-on-honorclub": ["رينغ أوف أونر", "رينج اوف اونر", "ار او اتش", "روه", "ROH TV", "ROH مترجم", "ROH Wrestling", "ROH on HonorClub", "Ring of Honor مترجم", "عرض ار او اتش مترجم", "عرض ار او اتش الاخير", "عرض ROH الاخير مترجم", "عرض رينغ اوف اونر مترجم"],
          "roh-specials": ["رينغ أوف أونر", "رينج اوف اونر", "ار او اتش", "روه", "ROH TV", "ROH مترجم", "ROH Wrestling", "ROH Specials", "ROH Special", "Ring of Honor مترجم", "عرض ار او اتش مترجم", "عرض ار او اتش الاخير", "عرض ROH الاخير مترجم", "عرض رينغ اوف اونر مترجم"],
          "wwe-evolve": ["إيفولف", "ايفولف", "WWE Evolve", "عرض ايفولف مترجم", "عرض ايفولف الاخير", "WWE Evolve مترجم", "دبليو دبليو اي ايفولف"],
          "nwa-powerrr": ["ان دبليو ايه باور", "ان دبليو ايه", "باور", "ان دبليو ايه باورر", "NWA Powerrr", "NWA Power", "NWA Powerrr مترجم", "NWA مترجم"],
          "lucha-libre-aaa": ["لوتشا ليبري ايه ايه ايه", "لوتشا ليبري AAA", "لوتشا ليبري", "لوشا ليبري", "ايه ايه ايه", "AAA", "Lucha Libre AAA", "Lucha Libre AAA مترجم", "AAA مترجم"],
          "mlw-fusion": ["ام ال دبليو فيوجن", "ام ال دبليو", "فيوجن", "فيوزن", "MLW Fusion", "MLW Fusion مترجم", "MLW مترجم"],
          "cmll-lunes-clasico": ["سي ام ال ال", "سي إم إل إل", "لونيس كلاسيكو", "لونس كلاسيكو", "لوتشا ليبري", "CMLL", "CMLL Lunes Clasico", "CMLL Lunes Clasico مترجم", "CMLL مترجم"],
          // «كراون جول 2026» (8.2) and «عرض كراون جول 2026» (9.5–12.1) in Search Console for the 2026 show and its library page:
          // the bare name and the ways it is misspelled were missing (the year forms come from show-seo). Head/structured data only (INCIDENTS #1133)
          "wwe-crown-jewel": ["كراون جول", "كراون جويل", "كراون جيول", "كراون جوول", "WWE Crown Jewel", "Crown Jewel", "Crown Jewel مترجم", "عرض كراون جول مترجم", "كراون جول مترجم"],
          // The next yearly shows get their names before they air, so their first day in Google is not lost (INCIDENTS #1133)
          "wwe-survivor-series": ["سيرفايفر سيريس", "سرفايفر سيريس", "سيرفايفر سيريز", "سيرفايفر", "Survivor Series", "WWE Survivor Series", "Survivor Series مترجم", "عرض سيرفايفر سيريس مترجم", "سيرفايفر سيريس مترجم"],
          "aew-full-gear": ["فول جير", "فل جير", "فول قير", "فول غير", "AEW Full Gear", "Full Gear", "Full Gear مترجم", "عرض فول جير مترجم", "فول جير مترجم"],
          // NXT Halloween Havoc 2026 (show page 33.6, library 29.3 in Search Console, «عروض مصارعة مترجم», «wwe مترجم», «اكس ان مترجم»
          // for «ان اكس») had no other names at all, unlike the weekly NXT shows; the next NXT and AEW yearly shows get theirs
          // before they air. Head/structured data only (INCIDENTS #1149)
          "wwe-nxt-halloween-havoc": ["هالوين هافوك", "هالووين هافوك", "هالوين هافك", "ان اكس تي هالوين هافوك", "إن إكس تي هالوين هافوك", "NXT Halloween Havoc", "WWE NXT Halloween Havoc", "Halloween Havoc", "Halloween Havoc مترجم", "NXT Halloween Havoc مترجم", "عرض هالوين هافوك مترجم", "ان اكس تي مترجم", "NXT مترجم", "wwe مترجم", "عروض مصارعة مترجم"],
          "wwe-nxt-deadline": ["ديدلاين", "ديد لاين", "ان اكس تي ديدلاين", "إن إكس تي ديدلاين", "NXT Deadline", "WWE NXT Deadline", "NXT Deadline مترجم", "عرض ديدلاين مترجم", "ان اكس تي مترجم", "NXT مترجم"],
          "aew-worlds-end": ["وورلدز إند", "وورلدز اند", "ورلدز اند", "ورلدز إند", "AEW Worlds End", "Worlds End", "Worlds End مترجم", "AEW Worlds End مترجم", "عرض وورلدز اند مترجم", "ايه اي دبليو مترجم"],
          // «عرض موني ان ذا بانك 2026» 8.4 (1258 impressions) and «موني ان ذا بانك 2026» 9.2 in seo/search-console.md: the bare
          // name «موني ان ذا بانك», «ماني ان ذا بانك» and the «مترجم»/English forms were missing. Head/structured data only (INCIDENTS #1161)
          "wwe-money-in-the-bank": ["موني ان ذا بانك", "موني إن ذا بانك", "موني ان ذا بانك 2026", "مني ان ذا بانك", "ماني ان ذا بانك", "موني ان ذا بنك", "ام اي تي بي", "MITB", "WWE Money in the Bank", "Money in the Bank", "Money in the Bank 2026", "Money in the Bank مترجم", "موني ان ذا بانك مترجم", "عرض موني ان ذا بانك مترجم"],
        };
        // Every program also answers to «<the federation said in Arabic> <the program>» («دبليو دبليو إي موني إن ذا بانك»,
        // 111 impressions at 10.4 on a show that had no such name), with «إن» and «ان» both (INCIDENTS #564)
        const FED_SAID = { WWE: "دبليو دبليو إي", AEW: "ايه اي دبليو", TNA: "تي ان ايه", NJPW: "نيو جابان", ROH: "ار او اتش", MLW: "ام ال دبليو", NWA: "ان دبليو ايه", CMLL: "سي ام ال ال", AAA: "لوتشا ليبري اي اي اي" };
        const baseAliases = ALIASES[p.slug] || (/^cmll-/.test(p.slug) ? ["سي ام ال ال", "سي إم إل إل", "CMLL", "CMLL مترجم"] : /^mlp-/.test(p.slug) ? ["ام ال بي", "إم إل بي", "ميبل ليف برو", "ميبل ليف", "MLP", "Maple Leaf Pro", "Maple Leaf Pro Wrestling", "MLP Wrestling", "MLP مترجم", "عرض ام ال بي مترجم"] // MLP shows had one Arabic name only (INCIDENTS #963)
          : p.slug === "tna-xplosion" ? ["اكسبلوجن", "إكسبلوجن", "اكسبلوشن", "TNA Xplosion", "TNA Xplosion مترجم", "عرض اكسبلوجن مترجم", "تي ان ايه", "TNA مترجم"] // (INCIDENTS #963)
          : /^revpro/.test(p.slug) ? ["ريف برو", "ريفبرو", "ريفولوشن برو", "ريفولوشن برو ريسلنج", "RevPro", "Rev Pro", "Revolution Pro Wrestling", "RevPro مترجم", "شاهد برو"] : []);
        const fedSaid = FED_SAID[String(federation || "").toUpperCase()] || "";
        // «عرض ان جيه بي دبليو باور ستراجيل ~ سوبر جونيور تاج ليج»: the part after a tilde is that edition's subtitle, and
        // a «~» is no one's search — 33 alternateNames of the Power Struggle page carried it and none was «باور ستراجيل»
        // alone. The searched names are built from the program's own name; the full one goes in once without the tilde.
        // Head/structured data only — the library page's visible heading keeps arName (INCIDENTS #1163).
        const tildeFree = /~/.test(arName) ? [String(arName).replace(/\s*~\s*/g, " ").replace(/\s+/g, " ").trim()] : [];
        const searchArName = String(arName || "").replace(/\s*~.*$/, "").trim();
        if (searchArName !== arName && /[\u0600-\u06FF]/.test(searchArName)) {
          tildeFree.push(searchArName, searchArName.replace(/^عرض\s+/, ""), searchArName.replace(/^عرض\s+(?:(?:ان|إن|جيه|جي|بي|دبليو|اي|إي|ايه|إيه|تي|اتش|إتش|ار|آر|او|أو|ام|إم|ال|إل|سي|اس|إس|اكس|إكس)\s+){2,}/, ""));
        }
        const programSaid = searchArName.replace(/^(عرض|برنامج)\s+/, "").replace(/\s+(19|20)\d{2}$/, "").trim();
        const generated = fedSaid && /[\u0600-\u06FF]/.test(programSaid) && !programSaid.startsWith(fedSaid)
          ? [fedSaid + " " + programSaid].concat(/(^|\s)ان\s/.test(programSaid) ? [fedSaid + " " + programSaid.replace(/(^|\s)ان\s/g, "$1إن ")] : [],
            // «دبليو دبليو إي إن إكس تي» (NXT 04-11 at 7.0) — the all-hamza spelling, «إن» AND «إكس» (INCIDENTS #1244)
            /(^|\s)اكس(?=\s|$)/.test(programSaid) ? [fedSaid + " " + programSaid.replace(/(^|\s)ان(?=\s)/g, "$1إن").replace(/(^|\s)اكس(?=\s|$)/g, "$1إكس")] : []) : [];
        // How visitors really ask for a show: «تحميل/مشاهدة/اخر عرض <البرنامج>» — Google showed these for SmackDown at 3.4-6.7
        // while the aliases only had «مترجم»/«الاخير» forms. Added for every program (head/structured data only).
        const askName = /[\u0600-\u06FF]/.test(searchArName) && !require("./lib/newest-show.cjs").isRequestsSection(p.name) ? (/^عرض\s/.test(searchArName) ? searchArName : "عرض " + searchArName) : "";
        const asked = askName ? ["تحميل " + askName, "مشاهدة " + askName, "اخر " + askName, "تحميل " + askName + " مترجم", askName + " مترجم", askName + " الاخير", askName + " الاخير مترجم", "مشاهدة " + askName + " مترجم"] : [];
        // «G» written «غ» in the program's Arabic name is searched with «ج» too, the Egyptian way: «مارتيس دي جلامور»,
        // «بلود آند جتس» (CMLL Martes De Glamour 10.11, round 2026-11-14, INCIDENTS #1303). Two names, structured data only.
        const jimSaid = /غ/.test(programSaid) && /[\u0600-\u06FF]/.test(programSaid) ? programSaid.replace(/غ/g, "ج") : "";
        const jimBare = jimSaid.replace(/^(?:(?:ان|إن|جيه|جي|بي|دبليو|اي|إي|ايه|إيه|تي|اتش|إتش|ار|آر|او|أو|ام|إم|ال|إل|سي|اس|إس|اكس|إكس)\s+){2,}/, "");
        const jim = jimSaid ? [jimSaid, "عرض " + jimSaid].concat(jimBare !== jimSaid && /[\u0600-\u06FF]{3}/.test(jimBare) ? [jimBare] : []) : [];
        const withGenerated = baseAliases.concat(tildeFree.concat(generated, asked, jim).filter(function(g, i, a) { return baseAliases.indexOf(g) === -1 && a.indexOf(g) === i; }));
        return { slug: p.slug, name: p.name, aliases: withGenerated, arName: /[\u0600-\u06FF]/.test(arName) ? arName : "", arSearchName: /[\u0600-\u06FF]/.test(searchArName) ? searchArName : "", arLibTitle: arLibTitle, sectionTitle: sectionTitle, arHeadTitle: arHeadTitle, arabicCommentary: arabicCommentary, federation: federation, shows: shows.slice().sort(require("./lib/newest-show.cjs").byAired(p.name)), count: shows.length, latest: shows[0] || null, newest: require("./lib/newest-show.cjs").newestShow(shows), firstAdded: firstAdded,
          promo: (function(x) { return { key: x.key, mark: x.mark, name: x.name, h: x.h, s: x.s, custom: !!x.custom }; })(libraryPromotionOf({
            name: p.name, federation: federation,
            chosen: (shows.find(function(e) { return e.libraryFederation; }) || {}).libraryFederation })) };
      })
      .filter(function(p) { return p.count > 0; })
      // Newest section first: a section created today tops the library.
      .sort(function(a, b) { return (b.firstAdded - a.firstAdded) || (b.latest.timestamp - a.latest.timestamp); });
  };
  eleventyConfig.addCollection("library", buildLibrary);
  // The English site (lib/i18n/mirror.cjs, owner 2026-10-07): the content's own English words, kept for eleventy.after
  let I18N_CONTENT = {}, I18N_PAGES = {}, I18N_NEWS = [];
  // No program links (or any other list) in the footer of the pages: the owner removed them (2026-10-15: «ياريت
  // متتكررش تاني»); the footer is the site's own menu only, guarded by tests/publishing.test.mts (INCIDENTS #601)
  eleventyConfig.addCollection("i18nContent", function(collectionApi) {
    const lib = buildLibrary(collectionApi);
    const c = require("./lib/i18n/content.cjs");
    I18N_CONTENT = c.buildContentMap({ library: lib });
    // each page's own English <title> and description (a show's Arabic ones are cut at 160 letters, so no lookup finds them)
    I18N_PAGES = c.buildPageMap({ items: collectionApi.getAll().filter(function(i) { return /content\/(shows|recaps|nostalgia)\//.test(i.inputPath || ""); }), library: lib });
    // English news (content/news-en, INCIDENTS #354): each with its Arabic story, found by the source's id. One whose
    // Arabic story is gone (a duplicate removed, a story taken down) is left out with it.
    const arBySource = {};
    collectionApi.getFilteredByGlob("content/news/*.md").forEach(function(i) { if (i.data.source_id != null) arBySource[String(i.data.source_id)] = i.url; });
    I18N_NEWS = collectionApi.getFilteredByGlob("content/news-en/*.md").filter(isNotFuture).map(function(i) {
      const d = i.data;
      return { src: i.url, en: i.url.replace(/^\/en-src\//, "/en/"), ar: arBySource[String(d.source_id)] || "", title: d.title, date: new Date(d.date || i.date).toISOString(),
        image: d.image || "", federation: d.federation || "", description: d.description || "" };
    }).filter(function(x) { return x.ar && x.title; }).sort(function(a, b) { return b.date.localeCompare(a.date) || a.src.localeCompare(b.src); })
      // one English story per Arabic story: two bots once wrote the same one at the same moment (INCIDENTS #355)
      .filter(function(x, n, all) { return all.findIndex(function(y) { return y.ar === x.ar; }) === n; });
    return [];
  });
  // One entry per page of a program's shows: /library/<slug>/, /library/<slug>/2/, …
  // 60 per page, over a year of a weekly show: page 2 is out of Google (sitelinks), so at 20 the 21st RAW (03.08.2026) had no
  // link left on any page Google reads, and every weekly program would have followed it (INCIDENTS #1718)
  const LIBRARY_PAGE_SIZE = 60;
  eleventyConfig.addCollection("libraryPages", function(collectionApi) {
    const pages = [];
    const allProgs = buildLibrary(collectionApi);
    // other sections of the same federation: a plain link row on every library page, so single-event sections (CMLL special nights...)
    // get a link from their siblings and not only from the federation page (INCIDENTS #600)
    const siblingsOf = function(prog) {
      return allProgs.filter(function(p) { return p !== prog && p.promo.key === prog.promo.key; })
        .sort(function(a, b) { return b.latest.timestamp - a.latest.timestamp; }).slice(0, 14)
        .map(function(p) { return { name: p.name, arName: p.sectionTitle || p.arName, href: "/library/" + p.slug + "/" }; });
    };
    allProgs.forEach(function(prog) {
      const siblings = siblingsOf(prog);
      const total = Math.max(1, Math.ceil(prog.shows.length / LIBRARY_PAGE_SIZE));
      const href = function(n) { return "/library/" + prog.slug + "/" + (n > 1 ? n + "/" : ""); };
      for (let i = 0; i < total; i++) {
        pages.push({
          // the page's head says «الأخير» of the newest show by air date; its picture stays the last added one's (INCIDENTS #1680)
          prog: { ...prog, latest: prog.newest, lastAdded: prog.latest, stopped: require("./lib/newest-show.cjs").isStopped(allProgs, prog) },
          siblings: siblings,
          pageNumber: i + 1,
          totalPages: total,
          items: prog.shows.slice(i * LIBRARY_PAGE_SIZE, (i + 1) * LIBRARY_PAGE_SIZE),
          href: href(i + 1),
          prev: i > 0 ? href(i) : null,
          next: i + 1 < total ? href(i + 2) : null,
          pageLinks: Array.from({ length: total }, function(_, k) { return { n: k + 1, href: href(k + 1), current: k === i }; })
        });
      }
    });
    return pages;
  });
  // «دليل الاتحاد»: the library page of a weekly show named in a guide («WWE RAW» → /library/wwe-raw/), else ""
  eleventyConfig.addFilter("libraryProgramHref", function(promo, name) {
    const n = String(name || "").trim().toLowerCase();
    const p = n && promo && (promo.programs || []).find(function(x) { return String(x.name).trim().toLowerCase() === n; });
    return p ? "/library/" + p.slug + "/" : "";
  });
  // For the panel's «مكانه في مكتبة العروض» picker: every federation and the one each section is filed under
  eleventyConfig.addCollection("libraryFederationsForStudio", function(collectionApi) {
    const lib = buildLibrary(collectionApi);
    const list = LIBRARY_PROMOTIONS.filter(function(x) { return x.key !== "mma"; }).map(function(x) { return { key: x.key, mark: x.mark, name: x.name }; });
    lib.forEach(function(p) {
      if (p.promo.custom && !list.some(function(x) { return x.key === p.promo.key; })) list.push({ key: p.promo.key, mark: p.promo.mark, name: p.promo.name });
    });
    list.forEach(function(x) { x.sections = lib.filter(function(p) { return p.promo.key === x.key; }).length; });
    const programs = {};
    lib.forEach(function(p) { programs[p.name] = p.promo.key; });
    return [{ federations: list, programs: programs }];
  });
  // The library's pages: /library/ (the federations) and /library/federation/<key>/ (one federation's sections)
  eleventyConfig.addCollection("libraryViews", function(collectionApi) {
    const lib = buildLibrary(collectionApi);
    // federations typed in the panel join the list before the documentaries
    const list = LIBRARY_PROMOTIONS.slice();
    lib.forEach(function(p) {
      if (p.promo.custom && !list.some(function(x) { return x.key === p.promo.key; })) {
        list.splice(list.findIndex(function(x) { return x.key === "documentaries"; }), 0, p.promo);
      }
    });
    const promos = list.map(function(x) {
      const programs = lib.filter(function(p) { return p.promo.key === x.key; });
      if (!programs.length) return null;
      const byLatest = programs.slice().sort(function(a, b) { return b.latest.timestamp - a.latest.timestamp; });
      return {
        key: x.key, mark: x.mark, name: x.name, h: x.h, s: x.s,
        href: "/library/federation/" + x.key + "/",
        programs: programs,
        count: programs.length,
        showCount: programs.reduce(function(n, p) { return n + p.count; }, 0),
        latest: byLatest[0].latest,
        // the latest poster of its three most recently updated sections, for the card's mosaic
        images: byLatest.slice(0, 3).map(function(p) { return p.latest.image; }).filter(Boolean),
        search: [x.mark, x.name].concat(programs.map(function(p) { return p.name + " " + (p.arName || ""); })).join(" ").toLowerCase()
      };
    }).filter(Boolean);
    // «دليل الاتحاد»: a guide page for every federation with an entry in _data/federationGuides.js
    const guides = require("./_data/federationGuides.js");
    promos.forEach(function(x) { x.hasGuide = !!guides[x.key]; x.guideHref = x.href + "guide/"; });
    return [{ href: "/library/", promo: null, promos: promos, lib: lib }]
      .concat(promos.map(function(x) { return { href: x.href, promo: x, promos: promos, lib: lib }; }))
      .concat(promos.filter(function(x) { return x.hasGuide; }).map(function(x) { return { href: x.guideHref, promo: x, guide: guides[x.key], promos: promos, lib: lib }; }));
  });
  eleventyConfig.addCollection("recapsProgramsGrouped", function(collectionApi) {
    return buildProgramsGrouped(collectionApi, "content/recaps/*.md");
  });

  // بيرجع كل بيانات التنقل بين الحلقات (البرنامج + الموسم الحالي + الحلقة السابقة/التالية) لصفحة عرض معينة.
  // بيتنادى من جوه القالب زي: {% set nav = getEpisodeNav(program_name, page.url, collections.programsGrouped) %}
  const episodeShortLabel = function(ep, mode) {
    if (!ep) return "";
    if (ep.isNostalgia || ep.groupType === "nostalgia") {
      return (ep.headline || ep.title || "").replace(/\s*\(نوستالجيا\)\s*/g, "");
    }
    if (ep.groupType === "annual") return ep.pillLabel || ep.headline || ep.title || "";
    const noun = mode === "series" ? "الحلقة " : "العرض ";
    if (ep.episodeLabel !== null && ep.episodeLabel !== undefined) return noun + ep.episodeLabel;
    if (ep.shortDate) return ep.shortDate;
    return ep.headline || ep.title || "";
  };

  const seasonBadgeLabel = function(seasonObj) {
    if (!seasonObj) return "";
    if (seasonObj.type === "season") return "الموسم " + seasonObj.number;
    if (seasonObj.type === "year") return "سنة " + seasonObj.number;
    return "";
  };

  const getEpisodeNav = function(programName, currentUrl, programs) {
    if (!programName || !String(programName).trim()) return null;
    const slug = arabicSlug(programName);
    if (!slug) return null;
    let prog = (programs || []).find(function(p) { return p.slug === slug; });
    if (!prog) {
      prog = (programs || []).find(function(p) {
        return p.slug === ("nostalgia-" + slug) || p.name === programName;
      });
    }
    if (!prog) return null;
    // القسم بيظهر من أول عرض واحد يتضاف (مش لازم يستنى عرضين)، عشان يبان ومتجهز يكبر أول ما تضيف نسخ تانية.

    const clean = function(u) { return (u || "").toString().replace(/\.html$/, ""); };
    const cleanCurrent = clean(currentUrl);

    let idx = -1;
    prog.episodes.forEach(function(ep, i) {
      if (clean(ep.url) === cleanCurrent) idx = i;
    });

    const activeSeason = idx >= 0
      ? prog.episodes[idx].groupKey
      : prog.seasons[0].number;

    const activeSeasonObj = prog.seasons.find(function(s) { return s.number === activeSeason; }) || null;
    const prevEp = idx > 0 ? prog.episodes[idx - 1] : null;
    const nextEp = (idx >= 0 && idx < prog.episodes.length - 1) ? prog.episodes[idx + 1] : null;

    const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    // «الحلقة الأولى»… «الحلقة الحادية والعشرون»: a programme's episodes by their number, in words (owner, 2026-10-07)
    const ORD = ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة"];
    const ORD_UNIT = ["", "الحادية", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة"];
    const ORD_TENS = ["", "", "العشرون", "الثلاثون", "الأربعون", "الخمسون", "الستون", "السبعون", "الثمانون", "التسعون"];
    const ordinal = function(n) {
      if (n >= 1 && n <= 10) return ORD[n];
      if (n > 10 && n < 20) return ORD_UNIT[n - 10] + " عشرة";
      if (n >= 20 && n < 100) return n % 10 ? ORD_UNIT[n % 10] + " و" + ORD_TENS[Math.floor(n / 10)] : ORD_TENS[n / 10];
      return String(n);
    };
    // «عرض الرو 21.09.2026 مترجم» → «عرض الرو»: what a show is called once its date is taken out
    const kindOf = function(ep) {
      return String(ep.headline || "").replace(/\s*\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}\s*/g, " ").replace(/\s*مترجم[ةه]?\s*$/, "").replace(/\s+/g, " ").trim();
    };
    const kindCount = new Map();
    prog.episodes.forEach(function(ep) { const k = kindOf(ep); kindCount.set(k, (kindCount.get(k) || 0) + 1); });
    const card = function(ep) {
      const kind = kindOf(ep);
      return Object.assign({}, ep, {
        dayLabel: ep.day && ep.month ? ep.day + " " + MONTHS[ep.month - 1] : "",
        // the card's second line: the weekday and the year — the program's name is already the heading, and a long
        // one («عرض ان جيه بي دبليو رود تو ديستركشن») only got cut off there
        weekday: ep.day && ep.month && ep.year ? WEEKDAYS[new Date(Date.UTC(ep.year, ep.month - 1, ep.day)).getUTCDay()] : "",
        // its number from the panel, or its place in its season
        episodeWords: "الحلقة " + ordinal(/^\d+$/.test(String(ep.episodeLabel || "")) ? parseInt(ep.episodeLabel, 10)
          : prog.episodes.filter(function(x) { return x.groupKey === ep.groupKey; }).indexOf(ep) + 1),
        kindLabel: kind,
        // the owner picks it per show in the panel (INCIDENTS #332): by its English title, or by its date
        named: ep.cardTitle === "name" || !!ep.isNostalgia,
        // its English title, in full, as it was added («NJPW Destruction in Kobe (2026)») — owner, 2026-10-07
        fullName: String(ep.title || ep.headline || "").trim(),
        hasDateInName: /\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/.test(String(ep.title || ep.headline || ""))
      });
    };
    // The program's latest eight, newest first — the same eight on every one of its pages; the show being
    // watched is marked when it is one of them (owner, 2026-10-07)
    const recent = prog.episodes.slice(-8).reverse().map(card);

    // the name the program's shows share («عرض الرو»), for the heading and the «كل عروض…» button — never a
    // single show's own name (the Kobe card named the whole program for a moment, INCIDENTS #332)
    let programKind = "";
    kindCount.forEach(function(n, k) { if (k && n >= 2 && n > (kindCount.get(programKind) || 0)) programKind = k; });

    return {
      program: prog,
      programKind: programKind,
      recent: recent,
      libraryHref: "/library/" + prog.slug + "/",
      currentIndex: idx,
      activeSeason: activeSeason,
      activeSeasonLabel: seasonBadgeLabel(activeSeasonObj),
      prevEp: prevEp,
      nextEp: nextEp,
      prevEpLabel: episodeShortLabel(prevEp, prog.mode),
      nextEpLabel: episodeShortLabel(nextEp, prog.mode)
    };
  };
  eleventyConfig.addNunjucksGlobal("getEpisodeNav", getEpisodeNav);
  // The show's own program page for the navigation path: الرئيسية › عروض المصارعة › WWE › WWE RAW (INCIDENTS #286)
  // A federation of the library is followed as the site's own federation when it is one (WWE, AEW, NJPW, TNA, ROH: the
  // same list as their /federation/<key>/ pages), otherwise as a library federation (CMLL, AAA, UFC…, worker/src/follows.ts)
  eleventyConfig.addNunjucksGlobal("libFollowKind", function(key) { return ["wwe", "aew", "njpw", "tna", "roh"].includes(String(key || "")) ? "fed" : "libfed"; });
  eleventyConfig.addNunjucksGlobal("libraryProgramOf", function(url, library, programName) {
    let prog = (library || []).find(p => (p.shows || []).some(s => s.url === url));
    // A recap belongs to the program of the same name: it carries the same spellings in its structured data (INCIDENTS #578)
    if (!prog && programName && String(url || "").startsWith("/recaps/")) {
      const want = String(programName).trim().toLowerCase();
      prog = (library || []).find(p => String(p.name || "").trim().toLowerCase() === want);
    }
    return prog ? { slug: prog.slug, name: prog.name, arName: prog.arSearchName || prog.arName || "", aliases: prog.aliases || [], promoKey: (prog.promo && prog.promo.key) || "" } : null;
  });
  // Other Arabic spellings of a program for its library page description (سماكداون / سماك داون / الرو / راو):
  // people type them without spaces or with a different transliteration. Head only — nothing visible (INCIDENTS #477)
  eleventyConfig.addNunjucksGlobal("libAltNames", function(prog) {
    const own = String((prog && prog.arName) || "").trim();
    const seen = new Set([own]);
    const out = [];
    for (const a of (prog && prog.aliases) || []) {
      const n = String(a || "").trim();
      if (!n || seen.has(n) || !/[\u0600-\u06FF]/.test(n) || /[A-Za-z0-9]|مترجم|الاخير|الأخير/.test(n)) continue;
      seen.add(n);
      out.push(n);
      if (out.length >= 4) break;
    }
    return out.join("، ");
  });
  // Search titles for a show page, worded the way people search. «عرض الرو 28.09.2026 مترجم» became
  // «عرض الرو الأخير مترجم (28 سبتمبر 2026) — WWE RAW» on the program's newest show, and every show
  // got its own description instead of one sentence shared by all of them (INCIDENTS #275).
  // The newest episode of a weekly program is searched as «عرض الرو الأخير مترجم»: its cards (image alt, link label) on the home
  // page and the program's library page say «الأخير» next to the name, like its title does — attributes only, nothing visible.
  // The home page's news loop walked all ~5,300 stories to show 12. A loop with an async shortcode ({% optImg %}) in
  // it is run by Nunjucks as asyncEach, which recurses once per item: past ~5,250 stories the build died with
  // «Maximum call stack size exceeded» (INCIDENTS #1169). The loop gets the first `n` items it would show — the same
  // non-nostalgia test the template makes — so its depth no longer grows with the archive.
  eleventyConfig.addNunjucksFilter("firstN", (items, n) => (Array.isArray(items) ? items.slice(0, n) : []));
  // «بث مباشر» (pages/live-recent.njk): a show's US date as «2026-11-25», whether YAML read it as a date or a string
  eleventyConfig.addFilter("arDay", (v) => { const m = String(v instanceof Date ? v.toISOString() : v || "").match(/^(\d{4})-(\d{2})-(\d{2})/); const M = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]; return m ? `${+m[3]} ${M[+m[2] - 1]} ${m[1]}` : ""; });
  // «بث مباشر»: the standing program page a show's live page belongs to («dynamite-25-11-2026» → /live/dynamite/)
  eleventyConfig.addFilter("liveProgOf", (key, programs) => (programs || []).find((p) => new RegExp(`^${p.key}-\\d{2}-\\d{2}-\\d{4}$`).test(String(key || ""))) || null);
  eleventyConfig.addFilter("ymd", (v) => (v instanceof Date && !isNaN(v) ? v.toISOString().slice(0, 10) : String(v || "").slice(0, 10)));
  eleventyConfig.addNunjucksFilter("homeFirst", function(items, n) {
    const out = [];
    for (const item of items || []) {
      const d = (item && item.data) || {};
      const tags = d.tags || []; // an array or a string: «in» in the template is includes() on either
      if (d.nostalgia_series || tags.includes("nostalgia") || tags.includes("نوستالجيا") || String(item.inputPath || "").includes("content/nostalgia")) continue;
      out.push(item);
      if (out.length >= n) break;
    }
    return out;
  });
  // a night/day/part of an event («(الليلة الثانية)») never gets «الأخير»: it reads as «the final night» (INCIDENTS #1528)
  const PART_MARK = /\(\s*(?:العرض|الجزء|الليلة|الحلقة|الجولة|اليوم)\s/;
  eleventyConfig.addNunjucksFilter("latestCardName", function(name, url, library) {
    const n = String(name || "");
    if (!n || /الأخير|الاخير/.test(n) || PART_MARK.test(n)) return n;
    if (!require("./lib/newest-show.cjs").isNewestUrl(library, url)) return n;
    const prog = (library || []).find(p => p.newest && p.newest.url === url);
    if (!prog || (prog.count || 0) < 4) return n;
    // a named event of the year («GCW Deck The Halls … (2026)»), as in its own page's title (INCIDENTS #1698)
    if (/\(\s*20\d\d\s*\)/.test(String(prog.newest.title || ""))) return n;
    const m = n.match(/^(.*?)\s+(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}.*)$/);
    // nor a numbered name («… فينديتا 4 الأخير», #1697)
    return m && /[\u0600-\u06FF]/.test(m[1]) && !/\d$|(?:الحلقة|شابتر)\s+\d/.test(m[1]) ? `${m[1]} الأخير ${m[2]}` : n;
  });
  // The newest episode is searched as «عرض الرو الأخير مترجم»: its visible H1 says «الأخير» too, like its title (INCIDENTS #565)
  eleventyConfig.addNunjucksFilter("latestH1", function(text, isLatest) {
    const t = String(text || "").trim();
    if (!isLatest || !t || /الأخير|الاخير/.test(t) || PART_MARK.test(t)) return t;
    // a fight named by its two sides is one of a kind: «عرض تايسون فيوري ضد أنتوني جوشوا الأخير مترجم» reads wrong (2026-12-13)
    if (/\sضد\s/.test(t)) return t;
    return /\sمترجم$/.test(t) ? t.replace(/\s(مترجم)$/, " الأخير $1") : t;
  });
  eleventyConfig.addNunjucksGlobal("showSeo", function(headline, title, programName, eventDate, url, library, description, commentary) {
    const day = eventDate ? formatDate(eventDate) : "";
    const isLatest = require("./lib/newest-show.cjs").isNewestUrl(library, url);
    programName = require("./lib/newest-show.cjs").headProgramName(programName, title);
    const owner = (library || []).find(p => (p.shows || []).some(s => s.url === url));
    const aliases = owner && owner.aliases ? owner.aliases : [];
    // Nostalgia episodes carry an Arabic series name as program_name: the English name is the front-matter title without its year («WWE Money in the Bank (2010)»), INCIDENTS #495.
    if (String(url || "").startsWith("/nostalgia/") && /^[A-Za-z]/.test(String(title || ""))) programName = String(title).replace(/\s*\(\s*\d{4}\s*\)\s*$/, "").replace(/\s*\d{1,2}[.\/-]\d{1,2}[.\/-]\d{4}\s*$/, "").trim();
    // The dotted date people search with («عرض الرو 05.10.2026 مترجم») joins the title (INCIDENTS #296).
    const seo = require("./lib/show-seo.cjs").showSeoText({ headline, title, programName, eventDate, day, isLatest, description, aliases, commentary: !!commentary });
    // the visible H1 says «الأخير» exactly where the head's title does: it followed the last file added, and SmackDown of
    // 16 July 2021 read «عرض سماك داون الأخير» to visitors (owner 2026-12-16: «أيوه شيلها», INCIDENTS #1698)
    return { ...seo, h1Latest: /الأخير/.test(seo.title) };
  });
  // An Arabic-commentary show's / program's search forms («عرض الرو بالتعليق العربي», «رو بالصوت العربي»…) before its own names (INCIDENTS #1393)
  eleventyConfig.addNunjucksGlobal("withCommentaryForms", (names, eventDate, programName, isLatest) =>
    require("./lib/arabic-commentary.cjs").withCommentaryForms(Array.isArray(names) ? names : [], { eventDate: eventDate ? new Date(eventDate).toISOString().slice(0, 10) : "", programName, isLatest: !!isLatest }));
  eleventyConfig.addFilter("englishProgram", (name) => require("./lib/arabic-commentary.cjs").englishProgram(name) || String(name || ""));
  // the programs with Arabic commentary (of one federation): the home and federation pages name them in their structured data
  eleventyConfig.addFilter("commentaryPrograms", (library, fed) => (library || []).filter((p) => p.arabicCommentary && (!fed || String(p.federation || "").toUpperCase() === String(fed).toUpperCase())));

  // A show's structured-data keywords: its tags, then up to `max` of its search names, each once. The tags and the
  // program's names overlap («داينامايت», «AEW Dynamite» twice) and the repeats used the slots of the episode's own
  // dated names (INCIDENTS #940)
  // «WWE Smackdown» (the studio's casing) → «WWE SmackDown» in the head's structured data (INCIDENTS #1187). Head only.
  eleventyConfig.addFilter("liveHeadAr", (name, en) => require("./lib/show-seo.cjs").liveHeadAr(name, en));
  eleventyConfig.addFilter("liveHeadEn", (en) => require("./lib/show-seo.cjs").liveHeadEn(en));
  eleventyConfig.addFilter("liveEventYear", (month) => require("./lib/show-seo.cjs").liveEventYear(month));
  eleventyConfig.addFilter("liveFullShow", (shows, programEn, eventDate) => require("./lib/live-full.cjs").liveFullShow(shows, programEn, eventDate));
  eleventyConfig.addFilter("liveHeadName", (x) => require("./lib/show-seo.cjs").liveHeadName(x));
  eleventyConfig.addNunjucksGlobal("liveNameForms", (name, en, eventDate, arDay, federation) => require("./lib/show-seo.cjs").liveNameForms({ name, en, eventDate, arDay, federation }));
  eleventyConfig.addFilter("seriesAltNames", (about) => require("./lib/show-seo.cjs").seriesAltNames(about && about.arName, about && about.aliases));
  eleventyConfig.addFilter("officialCase", (x) => require("./lib/show-seo.cjs").officialCase(x == null ? "" : x));
  eleventyConfig.addNunjucksGlobal("headTags", function(tags) {
    return require("./lib/show-seo.cjs").headTags(tags);
  });
  eleventyConfig.addNunjucksGlobal("keywordList", function(tags, names, max, datedFirst) {
    return require("./lib/show-seo.cjs").keywordList(tags, names, max, datedFirst);
  });

  // The program names a page may claim: a special filed under a weekly program keeps only its own brand, never the
  // weekly program's names (INCIDENTS #934)
  eleventyConfig.addNunjucksGlobal("showAliasesFor", function(headline, title, programName, aliases) {
    return require("./lib/show-seo.cjs").showAliasesFor({ headline, title, programName, aliases: aliases || [] });
  });

  // An older episode drops the program names that claim «the latest» (INCIDENTS #968). Each name once: the program's
  // Arabic name and its alias list both carried «عرض داينامايت», so the Fright Night Dynamite video named it twice
  // (round 2026-10-30).
  eleventyConfig.addNunjucksFilter("dropLatestClaims", function(names, isLatest) {
    return [...new Set(require("./lib/show-seo.cjs").dropLatestClaims(names, isLatest))];
  });

  // The episode's own date spellings for the VideoObject alternateName (INCIDENTS #466)
  eleventyConfig.addNunjucksFilter("recapOnlyNames", (names) => [...new Set(require("./lib/show-seo.cjs").recapOnlyNames(names))]);
  eleventyConfig.addNunjucksGlobal("showNameForms", function(headline, title, programName, eventDate, aliases, isShow, archive, isLatest) {
    // each spelling once: the spelling variants repeated «عرض سماك داون» and the «2026» forms in a show's alternateName/keywords
    const seen = new Set(aliases || []);
    programName = require("./lib/newest-show.cjs").headProgramName(programName, title);
    return require("./lib/show-seo.cjs").showNameForms({ headline, title, programName, eventDate, aliases, isShow, archive, isLatest }).filter((n) => !seen.has(n) && seen.add(n));
  });

  // The people a news headline names, for the story's structured data only (mentions — nothing on the page)
  eleventyConfig.addNunjucksGlobal("resultsAltHeadline", function(title) {
    return require("./lib/results-headline.cjs").resultsAltHeadline(title);
  });
  // A tag that is a person's whole name → { name, en } for the tag page's structured data (INCIDENTS #1355)
  eleventyConfig.addNunjucksGlobal("tagPerson", function(name) {
    return require("./lib/wrestler-mentions.cjs").tagPerson(name);
  });
  eleventyConfig.addNunjucksGlobal("personMentions", function(headline, tags) {
    return require("./lib/wrestler-mentions.cjs").personMentions(headline, 4, tags);
  });

  // The people an English story names, in English, for the English page's structured data only (mentions)
  eleventyConfig.addNunjucksGlobal("englishPersonMentions", function(text) {
    return require("./lib/wrestler-mentions.cjs").englishPersonMentions(text);
  });

  // The things an English headline names besides its people («Boy Meets World»), for the page's structured data only
  eleventyConfig.addNunjucksGlobal("leadPerson", function(headline, mentions) {
    return require("./lib/wrestler-mentions.cjs").leadPerson(headline, mentions);
  });
  eleventyConfig.addNunjucksGlobal("headlinePeople", function(headline, mentions) {
    return require("./lib/wrestler-mentions.cjs").headlinePeople(headline, mentions);
  });
  eleventyConfig.addNunjucksGlobal("englishTopics", function(headline, tags) {
    return require("./lib/wrestler-mentions.cjs").englishTopics(headline, tags);
  });

  // A name list said once each: the Crown Jewel library page's TVSeries alternateName carried «مشاهدة عرض كراون جول» and
  // «تحميل عرض كراون جول» twice (the program's asked forms and libraryNameForms both add them). Head only (INCIDENTS #1270)
  eleventyConfig.addFilter("uniqueNames", function(list) {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).filter(function(n) {
      const k = String(n || "").replace(/\s+/g, " ").trim();
      if (!k || seen.has(k)) return false;
      seen.add(k); return true;
    });
  });
  // A yearly program's section whose newest show has its own page keeps only the program's names: the watch/download/
  // «latest» forms belong to that show page, both pages claimed them and split the query (INCIDENTS #1332). Head only.
  eleventyConfig.addFilter("leaveIntentToShow", function(list, active) {
    return require("./lib/show-seo.cjs").leaveIntentToShow(list, !!active);
  });
  // The ways visitors write a program's library page, for its structured data only (INCIDENTS #503)
  eleventyConfig.addNunjucksGlobal("libraryNameForms", function(prog, year) {
    const forms = require("./lib/show-seo.cjs").libraryNameForms({ arName: prog && prog.arName, name: prog && prog.name, aliases: (prog && prog.aliases) || [], year, count: (prog && prog.count) || 0, latest: prog && prog.latest && prog.latest.eventDate });
    // a program with Arabic commentary: «الرو بالتعليق العربي», «رو بالصوت العربي», «WWE RAW Arabic commentary» first (INCIDENTS #1393)
    return prog && prog.arabicCommentary ? require("./lib/arabic-commentary.cjs").withCommentaryForms([prog.arSearchName, prog.arName].concat(prog.aliases || [], forms).filter(Boolean), { programName: prog.name }).filter((n) => n !== prog.arSearchName && n !== prog.arName) : forms;
  });

  eleventyConfig.addNunjucksGlobal("recapSeo", function(headline, title, programName, eventDate, description, library) {
    const day = eventDate ? formatDate(eventDate) : "";
    // The recap of a program's newest show is searched as «ملخص عرض … الاخير» (Search Console: «ملخص عرض سماك داون
    // الاخير مترجم» at 8.6 without the word in any recap's title): the recap knows it is the latest only when its
    // event date is the newest show of the same program in the library (INCIDENTS #872). Head only.
    const dayKey = function(v) {
      if (!v) return "";
      const d = v instanceof Date ? v : new Date(v);
      return isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
    };
    const norm = function(s) { return String(s || "").replace(/\s+/g, " ").trim().toLowerCase(); };
    const key = dayKey(eventDate);
    const isLatest = !!key && (library || []).some(function(p) {
      return p && p.latest && norm(p.name) === norm(programName) && dayKey(p.latest.eventDate) === key;
    });
    return require("./lib/show-seo.cjs").recapSeoText({ headline, title, programName, eventDate, day, description, isLatest });
  });

  // «عن العرض» on every show page (owner 2026-10-11, INCIDENTS #435): true sentences and facts from the show's own
  // fields, and its results story when the bots wrote one. Results stories are found once per build by their date.
  eleventyConfig.addFilter("videoEmbedUrl", (servers) => require("./lib/show-about.cjs").videoEmbedUrl(servers));
  let resultsIndex = null, resultsFor = null;
  // A show with Arabic commentary («تعليق عربي») is never «مترجم» (owner 2026-11-18, lib/arabic-commentary.cjs, INCIDENTS #1390)
  // a slider badge («حصري ومترجم») on a pinned Arabic-commentary show says «حصري بتعليق عربي»
  eleventyConfig.addFilter("commentaryWords", (text, ...about) => { const c = require("./lib/arabic-commentary.cjs"); return c.isArabicCommentary(...about) ? (String(text || "").trim() === "حصري ومترجم" ? "حصري بتعليق عربي" : c.noSubtitleClaim(text)) : text; });
  eleventyConfig.addNunjucksGlobal("isArabicCommentaryShow", (data) => require("./lib/arabic-commentary.cjs").isArabicCommentaryShow(data || {}));
  eleventyConfig.addNunjucksGlobal("showAboutFor", function(headline, title, programName, eventDate, duration, servers, dlGroups, federation, description, news, commentary, inputPath) {
    const { showNameParts } = require("./lib/show-seo.cjs");
    const { showAbout, findResults } = require("./lib/show-about.cjs");
    const { arName, dot } = showNameParts(headline, title, eventDate);
    const day = eventDate ? formatDate(eventDate) : "";
    if (resultsFor !== news) {
      resultsFor = news; resultsIndex = new Map();
      for (const item of news || []) {
        const t = String((item.data && item.data.title) || "");
        if (!t.includes("نتائج")) continue;
        const m = t.match(/\d{1,2} [\u0600-\u06FF]+ \d{4}/);
        if (m) { if (!resultsIndex.has(m[0])) resultsIndex.set(m[0], []); resultsIndex.get(m[0]).push(item); }
      }
    }
    const results = findResults(resultsIndex.get(day) || [], programName, day);
    const g = dlGroups || {};
    const qualities = [["light", "360p"], ["low", "480p"], ["medium", "720p"], ["high", "1080p"]].filter(([k]) => g[k] && g[k].length).map(([, v]) => v);
    return showAbout({ name: arName, dot, programName, federation, eventDate, day, duration, servers: Array.isArray(servers) ? servers.length : 0, qualities, description, results, commentary: !!commentary, card: require("./lib/show-cards.cjs").cardFor(String(inputPath || "").split("/").pop().replace(/\.md$/, "")) });
  });

  // ===== نوستالجيا: بيجمع أي عرض/ملخص مكتوب فيه "nostalgia_series" في مجموعة (سلسلة) واحدة =====
  // مفيش محتاج مجلد جديد أو Content type جديد: أي عرض عادي في content/shows أو content/recaps
  // ضيف عليه الحقول التالية في الـ frontmatter بيتحول تلقائيًا لجزء من مسلسل نوستالجيا:
  //   nostalgia_series: "extreme-rules-2012"   -> السلاج بتاع السلسلة (نفس السلاج لكل حلقات نفس السلسلة)
  //   nostalgia_order: 1                       -> ترتيب الحلقة جوه السلسلة (العرض الشهري بياخد آخر رقم)
  //   nostalgia_main: true                     -> بس على العرض الشهري (العرض الرئيسي/نهاية المسلسل)
  //   nostalgia_era: "2012"                    -> اختياري، تسمية العصر لو عايز تجمع أكتر من سنة سوا
  // Year filter for the nostalgia page: every year (newest first) with its series
  // count, and the year whose shows are being added right now (latest-added series).
  // Reading time in minutes (Nunjucks' own wordcount only counts Latin words).
  eleventyConfig.addFilter("readingMinutes", function(html) {
    const text = String(html || "").replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, " ");
    const words = text.split(/\s+/).filter(function(w) { return /[\u0621-\u064AA-Za-z0-9]/.test(w); }).length;
    return Math.max(1, Math.round(words / 180));
  });

  eleventyConfig.addFilter("nostalgiaYears", function(series) {
    const counts = new Map();
    let current = null, latest = -1;
    (series || []).forEach(function(s) {
      if (!s.year) return;
      const y = String(s.year);
      counts.set(y, (counts.get(y) || 0) + 1);
      if ((s.addedAt || 0) > latest) { latest = s.addedAt || 0; current = y; }
    });
    const years = Array.from(counts.entries())
      .map(function([year, count]) { return { year: year, count: count, isCurrent: year === current }; })
      .sort(function(a, b) { return Number(b.year) - Number(a.year); });
    // Grouped by decade (newest first) so the panel stays short however many years are added.
    const decades = [];
    years.forEach(function(y) {
      const start = Math.floor(Number(y.year) / 10) * 10;
      let d = decades.find(function(x) { return x.start === start; });
      if (!d) { d = { start: start, end: start + 9, years: [] }; decades.push(d); }
      d.years.push(y);
    });
    return { years: years, decades: decades, current: current };
  });

  eleventyConfig.addCollection("nostalgiaSeries", function(collectionApi) {
    const map = new Map();

    // 1. قراءة السلاسل الرئيسية المعرفة من content/nostalgia-series/*.md
    const seriesDefs = collectionApi.getFilteredByGlob("content/nostalgia-series/*.md");
    seriesDefs.forEach(function(item) {
      const slug = String(item.fileSlug || "").trim();
      if (!slug) return;
      const isProg = (item.data.series_type === "program") || /برنامج/i.test(item.data.title || "");
      map.set(slug, {
        slug: slug,
        title: item.data.title || slug,
        series_type: item.data.series_type || (isProg ? "program" : "shows"),
        isProgram: isProg,
        era: item.data.year || null,
        year: item.data.year || null,
        federation: item.data.federation || "WWE",
        fromFile: !!item.data.federation,
        poster: item.data.image || null,
        description: item.data.description || null,
        createdAt: item.data.added_at ? (new Date(item.data.added_at).getTime() || 0) : 0,
        episodes: []
      });
    });

    // 2. قراءة حلقات وعروض النوستالجيا وربطها بالسلسلة
    const items = collectionApi.getFilteredByGlob(["content/shows/*.md", "content/nostalgia/*.md", "content/recaps/*.md"])
      .filter(item => item.data && item.data.nostalgia_series);

    items.forEach(function(item) {
      const rawRef = String(item.data.nostalgia_series).trim();
      if (!rawRef) return;

      // البحث عن السلسلة بالسلاج أو بالاسم
      let s = map.get(rawRef);
      if (!s) {
        s = Array.from(map.values()).find(x => x.title === rawRef || x.slug === rawRef);
      }
      if (!s) {
        // إنشاء السلسلة تلقائياً إذا أضاف المستخدم عرضاً ببيانات قديمة دون ملف سلسلة منفصل
        const isProg = (item.data.series_type === "program") || /برنامج/i.test(item.data.title || "") || /برنامج/i.test(rawRef);
        const fallbackSlug = arabicSlug(rawRef) || rawRef;
        s = {
          slug: fallbackSlug,
          title: item.data.nostalgia_title || item.data.program_name || rawRef,
          series_type: item.data.series_type || (isProg ? "program" : "shows"),
          isProgram: isProg,
          era: item.data.nostalgia_era || null,
          year: item.data.nostalgia_era || null,
          federation: item.data.federation || "WWE",
          poster: item.data.image || null,
          description: null,
          episodes: []
        };
        map.set(fallbackSlug, s);
      }

      // تعيين الاتحاد تلقائياً على العرض إذا لم يكن محدداً. A series that has its own file decides its episodes'
      // federation whatever the episode says (owner 2026-10-17: an AEW series' episodes showed «WWE», copied from
      // another series' episode in the panel)
      if (s.federation && (!item.data.federation || (s.fromFile && item.data.federation !== s.federation))) {
        item.data.federation = s.federation;
      }
      // تعيين اسم البرنامج تلقائياً ليعمل شريط ترقيم الحلقات في صفحة العرض
      if (!item.data.program_name) {
        if (s.isProgram) {
          item.data.program_name = /^برنامج\s+/i.test(s.title) ? ("حلقات " + s.title) : ("حلقات برنامج " + s.title);
        } else {
          item.data.program_name = "سلسلة " + s.title;
        }
      }

      const dateVal = getDateValue(item);
      // When the episode was added to the site: files are named «YYYYMMDDHHMMSS-…».
      const addedStamp = (String(item.inputPath || "").split("/").pop() || "").match(/^(\d{14})/);
      const addedAt = addedStamp ? Number(addedStamp[1]) : 0;
      if (addedAt > (s.addedAt || 0)) s.addedAt = addedAt;
      s.episodes.push({
        url: item.url,
        title: item.data.title || "",
        headline: item.data.headline || "",
        federation: item.data.federation || s.federation || "WWE",
        image: item.data.image || "",
        event_date: item.data.event_date || item.data.date || null,
        year: dateVal ? dateVal.getUTCFullYear() : (s.year || null),
        order: (item.data.nostalgia_order !== undefined && item.data.nostalgia_order !== null)
          ? parseInt(item.data.nostalgia_order, 10) : 999,
        isMain: item.data.nostalgia_main === true || item.data.nostalgia_main === "true",
        isProgram: s.isProgram,
        seriesType: s.series_type
      });
    });

    const series = Array.from(map.values());
    series.forEach(function(s) {
      s.episodes.sort((a, b) => a.order - b.order);
      s.count = s.episodes.length;
      s.mainEpisode = s.episodes.find(e => e.isMain) || (s.episodes.length ? s.episodes[s.episodes.length - 1] : null);
      if (!s.poster) {
        s.poster = s.mainEpisode ? s.mainEpisode.image : (s.episodes[0] && s.episodes[0].image);
      }
      if (!s.year) {
        const years = s.episodes.map(e => e.year).filter(Boolean);
        s.year = s.era || (years.length ? Math.min(...years) : null);
      }
    });

    // ترتيب السلاسل بالأحدث إضافة للموقع (طلب صاحب الموقع): آخر سلسلة اتضافت أولًا، وبعدها اللي قبلها
    series.sort(function(a, b) {
      if ((b.createdAt || 0) !== (a.createdAt || 0)) return (b.createdAt || 0) - (a.createdAt || 0);
      const da = a.mainEpisode && a.mainEpisode.event_date ? new Date(a.mainEpisode.event_date).getTime() : 0;
      const db = b.mainEpisode && b.mainEpisode.event_date ? new Date(b.mainEpisode.event_date).getTime() : 0;
      return db - da;
    });

    return series;
  });

  // «جديد» on the home page cards (owner's request 2026-10-07): a show, recap or nostalgia series published in
  // the last 12 hours, never news. Returns the publish time while inside the window, else 0; the site is static,
  // so the script at the bottom of index.njk removes the badge in the browser once its 12 hours are up.
  const FRESH_WINDOW_MS = 12 * 60 * 60 * 1000;
  eleventyConfig.addFilter("freshTs", function(item) {
    let ts = 0;
    if (item && item.episodes) {
      // a nostalgia series: its newest episode (addedAt is the «YYYYMMDDHHMMSS» UTC stamp of its file name) or its own added_at
      const m = String(item.addedAt || "").match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
      ts = Math.max(m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : 0, item.createdAt || 0);
    } else {
      ts = getItemTimestamp(item);
    }
    return ts && ts >= Date.now() - FRESH_WINDOW_MS && ts <= Date.now() + 120000 ? ts : 0;
  });

  eleventyConfig.addCollection("tagList", function(collectionApi) {
    const tagMap = new Map();
    const items = collectionApi.getFilteredByGlob(["content/shows/*.md", "content/nostalgia/*.md", "content/recaps/*.md", "content/news/*.md"]);
    items.forEach(item => {
      let tags = item.data.tags;
      if (typeof tags === "string") {
        tags = [tags];
      }
      if (Array.isArray(tags)) {
        tags.forEach(tag => {
          if (!tag) return;
          const cleanTag = tag.trim();
          const slug = arabicSlug(normalizeArabicHamza(cleanTag));
          if (!slug) return;
          if (!tagMap.has(slug)) {
            tagMap.set(slug, { name: cleanTag, slug: slug, count: 0 });
          }
          tagMap.get(slug).count += 1;
        });
      }
    });
    tagCountBySlug = new Map(Array.from(tagMap.values()).map(t => [t.slug, t.count]));
    return Array.from(tagMap.values()).sort((a,b) => b.count - a.count);
  });

  // Link a tag only when its page is indexable (3+ items — pages/tag.njk puts noindex on
  // smaller ones) and link the canonical hamza-normalized slug directly. Every article used
  // to link 1,700+ noindex tag pages plus ~440 redirecting spellings, which Search Console
  // reported as "Excluded by noindex" / "Page with redirect" and which ate the crawl budget
  // Google should spend on articles ("Discovered – currently not indexed").
  eleventyConfig.addFilter("tagHref", (tag) => {
    const slug = arabicSlug(normalizeArabicHamza(String(tag || "").trim()));
    if (!slug || (tagCountBySlug.get(slug) || 0) < MIN_INDEXED_TAG_ITEMS) return "";
    return `/tag/${slug}/`;
  });

  eleventyConfig.addCollection("federationPaginated", function(collectionApi) {
    const feds = [
      { slug: "wwe", code: "WWE", name: "World Wrestling Entertainment", colorClass: "fed-wwe" },
      { slug: "aew", code: "AEW", name: "All Elite Wrestling", colorClass: "fed-aew" },
      { slug: "njpw", code: "NJPW", name: "New Japan Pro-Wrestling", colorClass: "fed-njpw" },
      { slug: "tna", code: "TNA", name: "Total Nonstop Action Wrestling", colorClass: "fed-tna" },
      { slug: "roh", code: "ROH", name: "Ring of Honor", colorClass: "fed-roh" },
      { slug: "mma", code: "MMA", name: "رياضات القتال المختلطة", colorClass: "fed-mma" },
      { slug: "indie", code: "INDIE", name: "الاتحادات المستقلة", colorClass: "fed-indie" }
    ];
    const shows = collectionApi.getFilteredByGlob(["content/shows/*.md", "content/nostalgia/*.md"]);
    shows.forEach(function(i){ i.kind = "show"; });
    const recaps = collectionApi.getFilteredByGlob("content/recaps/*.md");
    recaps.forEach(function(i){ i.kind = "recap"; });
    const news = collectionApi.getFilteredByGlob("content/news/*.md");
    news.forEach(function(i){ i.kind = "news"; });
    const allContent = shows.concat(recaps, news).sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a));

    const pageSize = 20;
    const pages = [];

    feds.forEach(fed => {
      const fedItems = allContent.filter(item => {
        if (!item.data || !item.data.federation) return false;
        const f = String(item.data.federation).trim().toUpperCase();
        return f === fed.code.toUpperCase() || f === fed.slug.toUpperCase();
      });
      const totalPages = Math.max(1, Math.ceil(fedItems.length / pageSize));
      // The federation's newest show by event date (current shows only, not nostalgia) — named in page 1's head title for a fresh-looking Google result (pages/federation.njk).
      let latestShow = null;
      fedItems.forEach(function (item) {
        if (item.kind !== "show" || !/content\/shows\//.test(item.inputPath || "") || !item.data.event_date || !item.data.headline) return;
        const t = new Date(item.data.event_date).getTime();
        if (!isNaN(t) && (!latestShow || t > new Date(latestShow.data.event_date).getTime())) latestShow = item;
      });

      const hrefs = [];
      for (let p = 1; p <= totalPages; p++) {
        hrefs.push(p === 1 ? `/federation/${fed.slug}/` : `/federation/${fed.slug}/${p}/`);
      }

      for (let p = 1; p <= totalPages; p++) {
        const start = (p - 1) * pageSize;
        const pageItems = fedItems.slice(start, start + pageSize);
        const prevUrl = p > 1 ? hrefs[p - 2] : null;
        const nextUrl = p < totalPages ? hrefs[p] : null;

        const delta = 2;
        const range = [];
        const rangeWithDots = [];
        let l;
        for (let i = 1; i <= totalPages; i++) {
          if (i === 1 || i === totalPages || (i >= p - delta && i <= p + delta)) {
            range.push(i);
          }
        }
        for (let i of range) {
          if (l) {
            if (i - l === 2) {
              rangeWithDots.push({
                pageNum: l + 1,
                url: hrefs[l],
                isCurrent: (l + 1) === p,
                isEllipsis: false
              });
            } else if (i - l !== 1) {
              rangeWithDots.push({ isEllipsis: true });
            }
          }
          rangeWithDots.push({
            pageNum: i,
            url: hrefs[i - 1],
            isCurrent: i === p,
            isEllipsis: false
          });
          l = i;
        }

        pages.push({
          fed: fed,
          pageNumber: p,
          totalPages: totalPages,
          items: pageItems,
          totalItems: fedItems.length,
          latestShow: p === 1 ? latestShow : null,
          permalink: hrefs[p - 1] + "index.html",
          url: hrefs[p - 1],
          previousHref: prevUrl,
          nextHref: nextUrl,
          paginationItems: rangeWithDots
        });
      }
    });

    return pages;
  });

  eleventyConfig.addCollection("tagPaginated", function(collectionApi) {
    const shows = collectionApi.getFilteredByGlob(["content/shows/*.md", "content/nostalgia/*.md"]);
    shows.forEach(function(i){ i.kind = "show"; });
    const recaps = collectionApi.getFilteredByGlob("content/recaps/*.md");
    recaps.forEach(function(i){ i.kind = "recap"; });
    const news = collectionApi.getFilteredByGlob("content/news/*.md");
    news.forEach(function(i){ i.kind = "news"; });
    const allContent = shows.concat(recaps, news).sort((a,b) => getItemTimestamp(b) - getItemTimestamp(a));

    const tagMap = new Map();
    allContent.forEach(item => {
      let tags = item.data.tags;
      if (typeof tags === "string") tags = [tags];
      if (Array.isArray(tags)) {
        tags.forEach(tag => {
          if (!tag) return;
          const cleanTag = tag.trim();
          const slug = arabicSlug(normalizeArabicHamza(cleanTag));
          if (!slug) return;
          if (!tagMap.has(slug)) {
            tagMap.set(slug, { name: cleanTag, slug: slug, items: [] });
          }
          tagMap.get(slug).items.push(item);
        });
      }
    });

    const pageSize = 20;
    const pages = [];

    tagMap.forEach((tagObj) => {
      const tagItems = tagObj.items;
      const totalPages = Math.max(1, Math.ceil(tagItems.length / pageSize));

      const hrefs = [];
      for (let p = 1; p <= totalPages; p++) {
        hrefs.push(p === 1 ? `/tag/${tagObj.slug}/` : `/tag/${tagObj.slug}/${p}/`);
      }

      for (let p = 1; p <= totalPages; p++) {
        const start = (p - 1) * pageSize;
        const pageItems = tagItems.slice(start, start + pageSize);
        const prevUrl = p > 1 ? hrefs[p - 2] : null;
        const nextUrl = p < totalPages ? hrefs[p] : null;

        const delta = 2;
        const range = [];
        const rangeWithDots = [];
        let l;
        for (let i = 1; i <= totalPages; i++) {
          if (i === 1 || i === totalPages || (i >= p - delta && i <= p + delta)) {
            range.push(i);
          }
        }
        for (let i of range) {
          if (l) {
            if (i - l === 2) {
              rangeWithDots.push({
                pageNum: l + 1,
                url: hrefs[l],
                isCurrent: (l + 1) === p,
                isEllipsis: false
              });
            } else if (i - l !== 1) {
              rangeWithDots.push({ isEllipsis: true });
            }
          }
          rangeWithDots.push({
            pageNum: i,
            url: hrefs[i - 1],
            isCurrent: i === p,
            isEllipsis: false
          });
          l = i;
        }

        pages.push({
          tagObj: { name: tagObj.name, slug: tagObj.slug, count: tagItems.length, newsOnly: tagItems.every((i) => String(i.url || "").startsWith("/news/")),
            // no story in it: the head and the heading promise shows only, never «آخر الأخبار» (INCIDENTS #1712)
            showsOnly: !tagItems.some((i) => i.kind === "news"), oldOnly: tagItems.every((i) => /content\/nostalgia\//.test(String(i.inputPath || ""))) },
          pageNumber: p,
          totalPages: totalPages,
          items: pageItems,
          totalItems: tagItems.length,
          permalink: hrefs[p - 1] + "index.html",
          url: hrefs[p - 1],
          previousHref: prevUrl,
          nextHref: nextUrl,
          paginationItems: rangeWithDots
        });
      }
    });

    return pages;
  });

  // «<meta charset>» first in every page's <head> (lib/charset-first.cjs)
  eleventyConfig.addTransform("charsetFirst", function(content, outputPath) {
    return outputPath && outputPath.endsWith(".html") ? require("./lib/charset-first.cjs").charsetFirst(content) : content;
  });

  // HTML entities inside the JSON-LD («Blood &amp; Guts») become the real characters (lib/jsonld-entities.cjs, INCIDENTS #1135)
  eleventyConfig.addTransform("jsonLdEntities", function(content, outputPath) {
    return outputPath && outputPath.endsWith(".html") ? require("./lib/jsonld-entities.cjs").fixJsonLdEntities(content) : content;
  });

  // A page marked <meta name="arw-commentary" content="ar"> (a show with Arabic commentary): the head's title, description,
  // keywords, og/twitter and JSON-LD say «تعليق عربي», never «مترجم», and claim no subtitles (lib/arabic-commentary.cjs, INCIDENTS #1390)
  eleventyConfig.addTransform("arabicCommentary", function(content, outputPath) {
    return outputPath && outputPath.endsWith(".html") && content.includes('name="arw-commentary"') ? require("./lib/arabic-commentary.cjs").commentaryHead(content) : content;
  });

  // The head's names, keywords and description say what the page is, not every way it may be searched (lib/plain-head.cjs,
  // INCIDENTS #1686). After arabicCommentary. The home page too: left out, it fell ten days after the show pages (#1849).
  eleventyConfig.addTransform("plainHead", function(content, outputPath) {
    if (!outputPath || !outputPath.endsWith(".html")) return content;
    return require("./lib/plain-head.cjs").plainHead(content);
  });

  // Transform to strip all internal developer HTML comments from published pages for privacy & cleaner code
  eleventyConfig.addTransform("stripComments", function(content, outputPath) {
    if (outputPath && outputPath.endsWith(".html") && !outputPath.includes("/admin/")) {
      return content.replace(/<!--(?!\[if)[\s\S]*?-->/g, "");
    }
    return content;
  });

  // The owner's panel, at /admin/ (the old Decap panel there was retired on 2026-09-28; the
  // new one was at /studio/ for its first days — that address redirects here). Static files, no build step. Its code goes to a folder named
  // after the build — Cloudflare keeps .js for 4 hours in browsers, so a fixed path would keep
  // serving yesterday's panel after an update. The page itself (pages/studio.njk) is never cached.
  const STUDIO_VERSION = String(process.env.CF_PAGES_COMMIT_SHA || Date.now().toString(36)).slice(0, 10);
  eleventyConfig.addGlobalData("studioVersion", STUDIO_VERSION);
  // The panel's ~90 modules (its own files + the yaml and marked libraries) loaded one import after another, each a
  // round trip: they go out as one minified file instead (owner 2026-10-08: «the panel must be very light too»).
  eleventyConfig.on("eleventy.after", async () => {
    await require("esbuild").build({
      entryPoints: ["studio/js/app.js"],
      outfile: `_site/admin/${STUDIO_VERSION}/js/app.js`,
      bundle: true, format: "esm", minify: true, target: "es2020", legalComments: "none", logLevel: "warning",
    });
  });
  eleventyConfig.addPassthroughCopy({ "studio/studio.css": `admin/${STUDIO_VERSION}/studio.css` });
  eleventyConfig.addPassthroughCopy({ "studio/manifest.webmanifest": "admin/manifest.webmanifest" });
  eleventyConfig.addPassthroughCopy({"_data/pinned.json": "data/pinned.json"});
  eleventyConfig.addPassthroughCopy("watcher-state.json");
  eleventyConfig.addPassthroughCopy("watcher-feed.json");
  eleventyConfig.addPassthroughCopy("watcher-feed-wrestlinginc.json");
  eleventyConfig.addPassthroughCopy("watcher-feed-ringsidenews.json");
  // content/images (4400+ originals, ~470 MB): hard links instead of Eleventy's byte-for-byte copy.
  // The copy was half of every build (~40 s of ~80 s) and every save from the panel waited for it.
  // A link is the same file on the same disk, made in a fraction of a second; a copy only when
  // linking is impossible (another disk).
  eleventyConfig.on("eleventy.before", () => {
    const started = Date.now();
    const n = linkTree("content/images", "_site/content/images");
    console.log(`[images] ${n} originals linked in ${((Date.now() - started) / 1000).toFixed(1)}s`);
    // the show reels (dist/videos, ~340 MB) the same way: their byte-for-byte copy was 42% of a build (~27 s)
    // and every save from the panel waited for it (INCIDENTS #310)
    if (fs.existsSync("dist/videos")) {
      const t = Date.now(), v = linkTree("dist/videos", "_site/videos");
      console.log(`[videos] ${v} reels linked in ${((Date.now() - t) / 1000).toFixed(1)}s`);
    }
  });
  eleventyConfig.addPassthroughCopy("assets");
  // the wrestlers' pictures for comments (scripts/avatars/) at /avatars/: their own cache rule in _headers, a day
  eleventyConfig.addPassthroughCopy({ "assets/avatars": "avatars" });
  eleventyConfig.addPassthroughCopy("sw.js");
  eleventyConfig.addPassthroughCopy("manifest.json");
  eleventyConfig.addPassthroughCopy("googlee6fae402f63eee54.html");
  eleventyConfig.addPassthroughCopy("nxuwkfsaraeq723u4jfsdf3yivfgmn.html");
  eleventyConfig.addPassthroughCopy("tiktokB09bhAwdbHqKJSxwpoKGsFAf46fRPa6c.txt");
  eleventyConfig.addPassthroughCopy("tiktokuOJmqoSFpXuJX6VMj9SICyoMTCTvK3H0.txt");
  eleventyConfig.addPassthroughCopy("tiktokB3tgkt0dNmlKDHhe0BRwvie3TesB9SZT.txt");
  eleventyConfig.addPassthroughCopy("ads.txt");
  // (Ezoic's sellers were added to ads.txt here on every build from 2026-12-09; out with Ezoic on 2026-12-12 — the
  // site was refused and its list answered 404. _data/ads.js says how to bring it back.)
  if (fs.existsSync("_headers")) {
    eleventyConfig.addPassthroughCopy("_headers");
  }

  eleventyConfig.on("eleventy.after", () => {
    if (!fs.existsSync("_site")) fs.mkdirSync("_site", { recursive: true });
    if (fs.existsSync("assets")) {
      if (!fs.existsSync("_site/assets")) fs.mkdirSync("_site/assets", { recursive: true });
      fs.cpSync("assets", "_site/assets", { recursive: true });
    }
    if (fs.existsSync("_redirects")) {
      const { toPagesRedirects, renamedArticleRedirects, vanishedLibraryRedirects, writeRedirectPages } = require("./lib/redirects.cjs");
      const tooLong = [], dropped = [];
      // A renamed show's old address as a real 301 too, not only a noindex refresh page: Google kept the old dated
      // GCW Rock Bottom address as the canonical of the new one for days (INCIDENTS #1218). Shows go first (fewer,
      // and each one is a page people search for); the stub page below stays as the fallback.
      const showMoves = require("./lib/redirects.cjs").vanishedShowRedirects();
      fs.writeFileSync("_site/_redirects", toPagesRedirects(fs.readFileSync("_redirects", "utf-8"), "_site", [...showMoves, ...renamedArticleRedirects()], tooLong, dropped));
      for (const [from, to] of dropped) console.warn(`[redirects] skipped ${from} → ${to}: it would send a live page to a missing one (INCIDENTS #455)`);
      writeRedirectPages(tooLong, "_site"); // over-long Arabic redirects (INCIDENTS #200)
      writeRedirectPages(vanishedLibraryRedirects(), "_site"); // library pages whose show moved to another program (INCIDENTS #951)
      writeRedirectPages(require("./lib/redirects.cjs").orphanEnglishRedirects(), "_site"); // English stories whose Arabic story was deleted (INCIDENTS #982)
      writeRedirectPages(showMoves, "_site"); // in-between show addresses after quick title edits (INCIDENTS #961)
      writeRedirectPages(require("./lib/redirects.cjs").legacyArticleAddresses(), "_site"); // old article addresses Google still holds (INCIDENTS #274)
      writeRedirectPages(require("./lib/redirects.cjs").contentFolderAddresses(), "_site"); // «/content/<section>/<file>/» addresses (INCIDENTS #284)
      writeRedirectPages(require("./lib/redirects.cjs").removedRecapRedirects().filter(([from]) => !from.startsWith("/en/")), "_site"); // the removed «ملخصات العروض» (owner 2026-11-03)
    }
    if (fs.existsSync("_headers")) {
      fs.copyFileSync("_headers", "_site/_headers");
    }
    if (fs.existsSync("manifest.json")) {
      fs.copyFileSync("manifest.json", "_site/manifest.json");
    }
    if (fs.existsSync("favicon.svg")) {
      fs.copyFileSync("favicon.svg", "_site/favicon.svg");
    } else if (fs.existsSync("assets/logo.svg")) {
      fs.copyFileSync("assets/logo.svg", "_site/favicon.svg");
    }

    if (fs.existsSync("favicon.ico")) {
      fs.copyFileSync("favicon.ico", "_site/favicon.ico");
    } else if (fs.existsSync("assets/logo.png")) {
      fs.copyFileSync("assets/logo.png", "_site/favicon.ico");
    }

    if (fs.existsSync("apple-touch-icon.png")) {
      fs.copyFileSync("apple-touch-icon.png", "_site/apple-touch-icon.png");
    } else if (fs.existsSync("favicon.png")) {
      fs.copyFileSync("favicon.png", "_site/apple-touch-icon.png");
    }

    if (fs.existsSync("favicon.png")) {
      fs.copyFileSync("favicon.png", "_site/favicon.png");
    } else if (fs.existsSync("assets/logo.png")) {
      fs.copyFileSync("assets/logo.png", "_site/favicon.png");
    }
    const files = fs.readdirSync(".");
    files.forEach(file => {
      if (file.startsWith("google") && file.endsWith(".html")) {
        fs.copyFileSync(file, `_site/${file}`);
      }
    });

  });

  // The English copy of the interface under /en/ (lib/i18n/mirror.cjs), from the finished Arabic pages. It runs last,
  // after the assets are copied. Every Arabic word left on an English page outside the news goes to the log.
  // (in the fast lane too: it puts the language button and hreflang links on the Arabic pages; its English copies of
  // the few fast pages are never sent, their links to other pages would be Arabic)
  const englishCopy = () => {
    if (process.env.ARW_NO_EN === "1") return;
    try {
      const { summary, leftovers } = require("./lib/i18n/mirror.cjs").buildEnglish("_site", { content: I18N_CONTENT, pages: I18N_PAGES, news: I18N_NEWS, allTwins: FAST_ON });
      console.log(`[en] ${JSON.stringify(summary)}`);
      // the English copies of renamed shows' old addresses, now that /en/ exists (INCIDENTS #961)
      const R = require("./lib/redirects.cjs");
      R.writeRedirectPages(R.contentFolderAddresses().concat(R.vanishedShowRedirects(), R.removedRecapRedirects()).filter(([from]) => from.startsWith("/en/")), "_site");
      leftovers.slice(0, 20).forEach(function(x) { console.log(`[en] still Arabic (${x[1]} pages): ${x[0].slice(0, 120)}`); });
      if (!FAST_ON) fs.writeFileSync("node_modules/.cache-arw-i18n-content.json", JSON.stringify({ content: I18N_CONTENT, pages: I18N_PAGES, news: I18N_NEWS }));
    } catch (e) { console.log(`[en] skipped: ${e.stack}`); }
  };
  englishCopy.fastLane = true;
  // The English edition is gone (owner 2026-11-22: «خليها عربي وبس»; INCIDENTS #1480): /en/ isn't built any more, so the
  // Arabic pages carry no language button and no hreflang links. arw-site-static sends every old /en/ address to its
  // Arabic page (site-worker/fast.js goneTarget).
  void englishCopy;

  // Cloudflare Pages refuses a deployment of more than 20,000 files — the build «succeeds» and the deploy fails, so the
  // site silently stays on its last version (INCIDENTS #368). Counted last, after every page, picture and redirect
  // page is written: in /build.json for the watchdog and the monitoring round, and loudly in the log near the limit.
  // The site is served by the «arw-site-static» Worker (static assets, 100,000 files on the paid plan, INCIDENTS #1005); the old Pages project stops at 20,000
  const PAGES_FILE_LIMIT = 100000;
  eleventyConfig.on("eleventy.after", () => {
    try {
      let files = 0;
      const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name)) : files++; };
      walk("_site");
      // Near the limit the oldest redirect stubs («/content/news/<file>/») go first, so the deploy never fails (INCIDENTS #1004)
      const BUDGET = PAGES_FILE_LIMIT - 800;
      if (files > BUDGET) {
        const removed = require("./lib/redirects.cjs").pruneRedirectStubs("_site", files, BUDGET);
        console.warn(`[files] ${files} files is over the budget of ${BUDGET}: removed ${removed} old redirect pages (INCIDENTS #1004)`);
        files = 0; walk("_site");
      }
      const b = JSON.parse(fs.readFileSync("_site/build.json", "utf8"));
      b.files = files; b.fileLimit = PAGES_FILE_LIMIT;
      fs.writeFileSync("_site/build.json", JSON.stringify(b));
      const msg = `[files] ${files} files in the deployment (Cloudflare Pages allows ${PAGES_FILE_LIMIT})`;
      console.log(files > PAGES_FILE_LIMIT * 0.9 ? `${msg} — ⚠️ NEAR THE LIMIT: cut files before the deploy fails` : msg);
    } catch (e) { console.log(`[files] count skipped: ${e.message}`); }
  });

  // «النشر السريع»: only the saved pages and the listings render, and they are listed in _site/fast-lane.json
  if (FAST_ON) {
    let written = [];
    eleventyConfig.on("eleventy.before", async () => { written = await FAST.install(FAST.parseInputs()); });
    const listWritten = () => { console.log(`[fast-lane] ${FAST.writeManifest(written).length} pages written`); };
    listWritten.fastLane = true;
    eleventyConfig.on("eleventy.after", listWritten);
  }

  // The site's own scripts and styles go out minified (owner 2026-10-15: «الموقع كله يكون سريع وخفيف»): about a quarter
  // less to download and read on every page, the sources stay as they are. Each file is written beside and renamed over
  // the copy (never changed in place, so a linked source can't be touched); one that fails to minify goes out as it was.
  // (in the fast lane too: its pages link to the same content-named files as the full build's)
  eleventyConfig.on("eleventy.after", Object.assign(async () => {
    const es = require("esbuild"), dir = "_site/assets";
    let saved = 0, n = 0;
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      const loader = f.endsWith(".css") ? "css" : f.endsWith(".js") ? "js" : "";
      if (!loader || f.endsWith(".min.js") || f.endsWith(".min.css")) continue;
      const file = path.join(dir, f), src = fs.readFileSync(file, "utf8");
      try {
        const out = (await es.transform(src, { loader, minify: true, charset: "utf8", legalComments: "none", target: loader === "js" ? "es2017" : ["chrome80", "safari13", "firefox78"] })).code;
        if (out.length >= src.length) continue;
        fs.writeFileSync(file + ".min-tmp", out); fs.renameSync(file + ".min-tmp", file);
        saved += src.length - out.length; n++;
      } catch (e) { console.log(`[minify] ${f} left as it is: ${String(e.message).split("\n")[0]}`); }
    }
    console.log(`[minify] ${n} scripts and styles, ${Math.round(saved / 1024)} KB lighter`);
    // then each page links to its scripts and styles by names of their final content (lib/asset-names.cjs, INCIDENTS
    // #617): here, after the minifying, so a name is always of the bytes that go out
    const named = require("./lib/asset-names.cjs").nameAssetsByContent("_site");
    console.log(`[assets] ${named.files} scripts and styles named by their content, on ${named.pages} pages`);
    // the last step of the build: an older version never goes out over a newer one (INCIDENTS #1183)
    if (!FAST_ON) require("./lib/superseded-build.cjs").finalCheck();
  }, { fastLane: true }));

  return {
    dir: {
      input: ".",
      includes: "_includes",
      output: "_site"
    },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
};
