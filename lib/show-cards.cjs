// «نزالات العرض» in «عن العرض» (owner 2026-12-18, the second of two pictures; INCIDENTS #1784): who faced whom and for
// which title, never who won. Two pages of one programme differed in five lines only, so Google had nothing of the
// show's own to read. scripts/show-cards.ts reads each show's results story and writes editorial/show-cards/<show>.json
// (editorial/ never starts a build of its own); nothing is kept that isn't word for word in the story.
const fs = require("fs");
const path = require("path");

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f\u064B-\u0652\u0640]/g, "").normalize("NFC")
  .toLowerCase().replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^a-z0-9\u0621-\u063a\u0641-\u064a\u0660-\u0669\u0671-\u06d3]+/g, " ").trim(); // «،» is no part of a name

/** «WWE RAW (تعليق للعربي)» is the same evening as «WWE RAW». */
const programOf = (name) => plain(String(name || "").replace(/\([^)]*[\u0600-\u06ff][^)]*\)/g, ""));
const dayOf = (eventDate) => { const d = eventDate instanceof Date ? eventDate : new Date(String(eventDate || "")); return isNaN(d.getTime()) ? "" : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

// One 🏆 (or 🤝 for a draw) line closes every match in a results story
const marksIn = (body) => (String(body || "").match(/(?:🏆|🤝|⚖️)[^\n]*/gu) || []);

/** The results story of this evening: the programme's full name and the written day in its title, the most complete one.
 *  Leaks and tapings are not the show; «WWE NXT Live» and «WWE Live Event» are other evenings. */
function storyFor(show, stories) {
  const prog = programOf(show.program_name), day = plain(dayOf(show.event_date));
  if (!prog || !day) return null;
  const fit = (stories || []).filter((s) => {
    const t = ` ${plain(s.title)} `;
    return /^ نتائج (عرض|نهائي) /.test(t) && t.includes(` ${prog} `) && t.includes(` ${day} `) && !/ (live event|nxt live) /.test(t) && marksIn(s.body).length > 0;
  });
  return fit.sort((a, b) => marksIn(b.body).length - marksIn(a.body).length || b.body.length - a.body.length)[0] || null;
}

// Any of these on the page would give a result away
const SPOILS = /(^|\s)(و?ال)?(فوز|فاز\S*|فائز\S*|هزم\S*|خسر\S*|خساره|احتفظ\S*|يحتفظ|محتفظ\S*|احتفاظ|تتويج\S*|توج(?:ت|وا|ا)?|انتزع\S*|بطل جديد|بطله جديده|ابطال جدد|استبعاد|بالاستبعاد|تعادل|نتيجه|بلا نتيجه|اقصاء|تغلب\S*|تاهل\S*)(?=\s|$)/;
const JOIN = new Set(["و", "فريق", "ضد", "مع"]);

// «فريق أ المكون من ب وج» → «فريق أ (ب وج)», and nobody who only stood at ringside
const side = (s) => clean(s).replace(/^(?:كلا?ا?|كل) من\s+/, "").replace(/\((?:المكون|المكونة) من\s+/, "(").replace(/\s*[،,]?\s*(?:بمرافقة|برفقة|برافقة)\s[^()]*/g, "")
  .replace(/^([^()]+?)\s+(?:المكون|المكونة|المؤلف|المؤلفة)\s+من\s+([^()]+)$/, "$1 ($2)").replace(/\(\s*\)/g, "").trim();

// «أ وب وج ود وهـ» against two names: a qualifier or a battle royal, and the few on one side are the ones who went through
const people = (s) => ((s.match(/\(([^)]*)\)/) || [])[1] || s).split(/\s*،\s*و?|\s+و(?=\S)/).filter(Boolean).length;
const lopsided = (sides) => { const n = sides.map(people); return Math.max(...n) - Math.min(...n) > 2; };

// How a result line says it ended, after the winner's name («أوتيس بعدم الأهلية»); and a 🏆 line that names nobody
const DECIDED = /\s(?:بعدم|بالاستبعاد|بالاحتفاظ|بالعد|بقرار|بالضربه|بالاخضاع|وتاهل\S*|و?احتفظ\S*|و?يحتفظ|لا يزال|نتيجه تدخل)(?=\s|$).*$/;
const NOBODY = /^(?:انتهي|انتهت|انهاء|بلا نتيجه|بدون فائز|بدون نتيجه|قيد التحديث|no contest)(?=\s|$)/;

/** Whether this result line is the end of the match between `said` (the words of its sides). */
function endsMatch(mark, said) {
  if (mark.startsWith("🤝") || mark.startsWith("⚖️")) return true;
  const who = plain(mark.replace(/\([^)]*\)/g, " ").replace(/^.*?:/, "").replace(/^🏆/u, "")).replace(DECIDED, "").trim();
  if (NOBODY.test(who)) return true;
  const all = who.split(" ").filter((w) => w && !JOIN.has(w)), long = all.filter((w) => w.length > 2), names = long.length ? long : all; // «إف تي آر», «T.M.D.K.»
  if (!names.length) return false;
  // a team whose name stands in Latin letters on this line only («فريق Unbound Co.»)
  if (names.every((w) => /^[a-z0-9]+$/.test(w)) && !names.some((w) => said.has(w))) return true;
  const known = (w) => said.has(w) || said.has(w.replace(/^و/, "")) || (w.length > 3 && [...said].some((x) => x.length > 3 && Math.abs(x.length - w.length) === 1 && (x.startsWith(w) || w.startsWith(x)))); // «بينا» for «بيناس»
  return names.filter(known).length >= Math.min(2, names.length);
}

/** Every word of `text` stands in the story (an «و» glued to a name is the only freedom). */
function wordsIn(text, words) {
  return plain(text).split(" ").filter(Boolean).every((w) => JOIN.has(w) || words.has(w) || words.has("و" + w) || (w[0] === "و" && w.length > 2 && words.has(w.slice(1))));
}

const clean = (s) => String(s || "").replace(/[*_#<>{}\[\]]/g, "").replace(/\s+/g, " ").trim();

/**
 * The card as it may be shown, or a reason it may not. `raw` is what Gemini read out of the story: {place, matches:
 * [{label, main, sides: [..]}]} in the story's order. Each match is tied to one 🏆 line whose winner is in it, so a
 * match announced for another evening cannot slip in; the sides are then put in alphabetical order: the story names
 * the winner first. A match that fails a check is left out; under 70% of the results there is no card (INCIDENTS #1851).
 */
function checkCard(raw, body) {
  const marks = marksIn(body), words = new Set(plain(body).split(" "));
  const list = Array.isArray(raw && raw.matches) ? raw.matches : [];
  if (!list.length) return { error: "no matches" };
  const out = []; let at = 0, hidden = 0, why = "";
  for (const m of list) {
    const sides = (Array.isArray(m.sides) ? m.sides : []).map(side).filter(Boolean);
    const bad = sides.length < 2 ? "a match with one side"
      : new Set(sides.map(plain)).size !== sides.length ? "a side twice"
      : (sides.filter((s) => s.length > 160 || SPOILS.test(plain(s))).map((s) => `side: ${s}`)[0] || sides.filter((s) => !wordsIn(s, words)).map((s) => `not in the story: ${s}`)[0]);
    if (bad) { why ||= bad; continue; }
    const said = new Set(plain(sides.join(" ")).split(" ").flatMap((w) => [w, w.replace(/^و/, "")]));
    let hit = -1;
    for (let i = at; i < marks.length; i++) if (endsMatch(marks[i], said)) { hit = i; break; }
    if (hit < 0) { why ||= `no result line for: ${sides.join(" / ")}`; continue; }
    at = hit + 1;
    if (lopsided(sides) || sides.some((s) => /(?:^|\s)و?(?:خصوم|خصم|منافس)(?:ه|ها|هم|يه)(?:\s|$)|آخرين|آخرون/.test(s))) { hidden++; continue; }
    let label = clean(m.label).replace(/^(المواجهة|النزال) [^:]{2,20}:\s*/, "").replace(/^الحدث الرئيسي[^:]*:\s*/, "");
    if (label.length > 90 || SPOILS.test(plain(label)) || !wordsIn(label, words)) label = "";
    out.push({ label, main: m.main === true, sides: sides.sort((a, b) => a.localeCompare(b, "ar")) });
  }
  if (out.length < 2 || out.length < Math.ceil(marks.length * 0.7) - hidden) return { error: `${why || "few matches"} (${out.length} of ${marks.length})` };
  const mains = out.filter((m) => m.main);
  if (mains.length > 1) for (const m of mains) m.main = false;
  let place = clean(raw.place).replace(/^في\s+/, "").replace(/[.،]+$/, "");
  if (place.length < 4 || place.length > 140 || SPOILS.test(plain(place)) || !plain(body).includes(plain(place))) place = "";
  return { card: { place, matches: out } };
}

// A match between two who both stood in earlier matches of the same evening is a final: it tells who won those (INCIDENTS #1851)
const who = (s) => plain((String(s).match(/^فريق [^()]*\(([^)]*)\)$/) || [])[1] || s);
function noFinals(matches) {
  const seen = new Set(), out = [];
  for (const m of matches) { const w = m.sides.map(who); if (w.every((x) => seen.has(x))) continue; w.forEach((x) => seen.add(x)); out.push(m); }
  return out;
}

let cards = null;
/** The card of a show's file («wwe-raw-14-12-2026» or with the panel's number before it), the main event first. */
function cardFor(slug, dir = path.join(process.cwd(), "editorial", "show-cards")) {
  if (!cards) {
    cards = new Map();
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      if (!f.endsWith(".json")) continue;
      try { const c = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); if (c.matches && c.matches.length > 1) cards.set(f.slice(0, -5), c); } catch { /* a broken file is no card */ }
    }
  }
  const c = cards.get(String(slug || ""));
  if (!c) return null;
  const matches = noFinals(c.matches);
  return matches.length > 1 ? { place: c.place || "", matches: [...matches.filter((m) => m.main), ...matches.filter((m) => !m.main)] } : null;
}
const forget = () => { cards = null; };

module.exports = { storyFor, checkCard, cardFor, forget, marksIn, plain, programOf, dayOf, noFinals, SPOILS };
