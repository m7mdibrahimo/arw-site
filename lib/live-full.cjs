// The full show of a broadcast («بث مباشر»): the one aired the same day with the same English name, or else the same
// program's. The page linked to it only from its script, matched by the program's first word: /live/raw-14-12-2026/ sent its
// visitors to «جون سينا كلاسيك» with Arabic commentary, and Google saw no link at all (INCIDENTS #1695).
// assets/live.js vodOf() follows the same order.
const plain = (x) => String(x || "").toLowerCase().replace(/\(.*?\)|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}|\b20\d\d\b|\bnight \d+\b|\b(?:live|adfree|ad-free)\b/g, " ").replace(/[^a-z0-9]/g, "");
const dubbed = (d) => /تعليق/.test([d.title, d.headline, d.program_name].join(" "));
const ymd = (v) => (v instanceof Date ? v.toISOString() : String(v || "")).slice(0, 10);

/** `shows`: the site's shows, newest first. Returns { url, title } or null. */
function liveFullShow(shows, programEn, eventDate) {
  const name = plain(programEn).replace(/^tnawrestling$/, "tnaimpact"), day = ymd(eventDate);
  if (!name || !day) return null;
  let best = null, top = 0;
  for (const s of shows || []) {
    const d = s.data || {};
    if (ymd(d.event_date) !== day) continue;
    const fit = plain(d.title) === name ? 4 : plain(d.program_name) === name ? 2 : 0;
    const score = fit ? fit + (dubbed(d) ? 0 : 1) : 0;
    if (score > top) { top = score; best = s; }
  }
  return best ? { url: best.url, title: best.data.headline || best.data.title, image: best.data.image || "" } : null;
}
module.exports = { liveFullShow, plain };
