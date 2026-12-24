// What the head tells Google about a page is what the page is called, not every way it may be searched (2026-12-16).
// From 9 December — the day Google finished its «December 2026 spam update» (8–9 December) — the show pages went from
// ~847 views a day in Google to ~141 while the home page held its place. Their structured data carried 60–200
// alternateNames each («عرض الرو الاخير», «تحميل عرض الرو مترجم», misspellings, every date format…) that no visitor
// sees: what Google's rules call keyword stuffing, and markup of content that isn't on the page. The lists grew by one
// search form per daily round, in a dozen templates and helpers, so they are cut here, on the finished page, whatever a
// template writes: at most three real names, at most six keywords, one plain sentence in the description. The titles
// stay. The home page was left out while it kept its rank; it fell from 19 December, so it is cut too (INCIDENTS #1849).
// Only the site's own name keeps its spellings (isBrand).
const BLOCK = /(<script\s+type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/gi;
const MAX_NAMES = 3, MAX_KEYWORDS = 6;
// a search phrase, not a name: watching, downloading, «latest», «translated», quality, a date
const SEARCH = /مشاهد|تحميل|ال[اأ]خير|[اآأ]خر |مترجم|كامل|[اأ]ون ?لاين|بجودة|اليوم|مباشر|يكتبه|نتفلكس|\b(?:download|watch|full show|online|latest|free|stream|subbed|netflix)\b|\d{1,2}\s*[./-]\s*\d{1,2}|\d{1,2} \S+ 20\d\d|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d/i;
// one spelling of each name: «سماك داون/سماكداون», «راو/الراو», «إن/ان» are the same name
const key = (s) => String(s).toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
  .replace(/(^|\s)(?:عرض|عروض|ال)(?=\s|\S)/g, "$1").replace(/[^\p{L}\p{N}]/gu, "");
const isBrand = (o) => /^(?:WebSite|Organization|Person|SportsOrganization|NewsMediaOrganization)$/.test([].concat(o["@type"] || "")[0] || "");

function plainNames(list, own = "", max = MAX_NAMES) {
  const seen = new Set([key(own)]), out = [];
  const arabic = (s) => /[؀-ۿ]/.test(s);
  let ar = 0;
  for (const n of list) {
    const s = String(n == null ? "" : n).trim(), k = key(s);
    if (!s || !k || SEARCH.test(s) || seen.has(k)) continue;
    // a second Arabic spelling of the program is a misspelling list starting; one Arabic name, the rest English
    if (arabic(s) && ar) continue;
    seen.add(k); out.push(s); if (arabic(s)) ar++;
    if (out.length >= max) break;
  }
  return out;
}

function plainKeywords(value) {
  const list = Array.isArray(value) ? value : String(value).split(/\s*[,،]\s*/);
  const seen = new Set(), out = [];
  for (const n of list) {
    const s = String(n).trim(), k = key(s);
    if (!k || SEARCH.test(s) || seen.has(k)) continue;
    seen.add(k); out.push(s);
    if (out.length >= MAX_KEYWORDS) break;
  }
  return out.join(", ");
}

/** A show's and a program's description say the thing once: the second and third names and dates go, the first stays. */
function plainDescription(text) {
  let s = String(text || "");
  s = s.replace(/\s*يكتبه البعض:.*$/, "");
  const m = s.match(/^((?:مشاهدة وتحميل|مشاهدة|تحميل) .+? أونلاين(?: وبجودة عالية)?)، (?:[اآأ]خر|موعد) .*$/);
  if (m) {
    const tail = s.slice(m[1].length);
    const en = (tail.match(/[A-Z][A-Za-z0-9&:.,'’\- ]*(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, 20\d\d/) || [])[0];
    s = `${m[1]} على عرب راسلنج${en ? ` (${en.trim()})` : ""}.`;
  }
  return s;
}

function cleanLd(o) {
  if (Array.isArray(o)) return o.forEach(cleanLd);
  if (!o || typeof o !== "object") return;
  if (o.alternateName != null && !isBrand(o)) {
    const names = plainNames([].concat(o.alternateName), o.name);
    if (names.length) o.alternateName = names; else delete o.alternateName;
  }
  // the video's own keywords were the same search forms again: Google doesn't read them, so they go
  if (o["@type"] === "VideoObject") delete o.keywords;
  if (o.keywords != null) { const k = plainKeywords(o.keywords); if (k) o.keywords = k; else delete o.keywords; }
  if (typeof o.description === "string") o.description = plainDescription(o.description);
  for (const k of Object.keys(o)) if (o[k] && typeof o[k] === "object") cleanLd(o[k]);
}

function plainHead(html) {
  if (typeof html !== "string") return html;
  const cut = html.indexOf("</head>");
  if (cut > 0) {
    const head = html.slice(0, cut).replace(/(<meta\s+(?:name|property)="(?:description|og:description|twitter:description)"\s+content=")([^"]*)(")/g,
      (all, a, d, z) => a + plainDescription(d) + z);
    html = head + html.slice(cut);
  }
  return html.replace(BLOCK, (all, open, body, close) => {
    if (!/"(?:alternateName|keywords|description)"/.test(body)) return all;
    let d; try { d = JSON.parse(body); } catch { return all; }
    const before = JSON.stringify(d);
    cleanLd(d);
    const after = JSON.stringify(d);
    return after === before ? all : open + after.replace(/</g, "\\u003c") + close;
  });
}
module.exports = { plainHead, plainNames, plainKeywords, plainDescription, MAX_NAMES, MAX_KEYWORDS };
