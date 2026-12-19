// Search title and description for a show page, worded the way people search. Only the <head> changes:
// nothing here is shown on the page itself (the owner's call, INCIDENTS #296).
// «عرض الرو 05.10.2026 مترجم» is how the show is named and searched, so the dotted date leads the
// title next to «الأخير» and the written date (INCIDENTS #275, #296). The description adds the English
// name and date for searches like «WWE Raw October 5 2026».
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function partsOf(eventDate, base) {
  const fromName = String(base || "").match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
  if (fromName) return { d: Number(fromName[1]), m: Number(fromName[2]), y: Number(fromName[3]) };
  if (eventDate instanceof Date && !isNaN(eventDate.getTime())) return { d: eventDate.getUTCDate(), m: eventDate.getUTCMonth() + 1, y: eventDate.getUTCFullYear() };
  const ymd = String(eventDate || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return ymd ? { d: Number(ymd[3]), m: Number(ymd[2]), y: Number(ymd[1]) } : null;
}

/** The show's Arabic name without date or «مترجم» («عرض سماك داون») and its dotted date («09.10.2026»). */
function showNameParts(headline, title, eventDate) {
  const base = String(headline || title || "");
  const arName = base.replace(/\(.*?\)/g, " ").replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s*مترجم[ةه]?\s*$/, "").replace(/\s+/g, " ").trim();
  const p = partsOf(eventDate, base);
  const dot = p ? `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}` : "";
  return { arName: /[؀-ۿ]/.test(arName) ? arName : "", dot };
}

// The English name of this very show: the front-matter title when it is the program's name made longer
// («GCW Fight Club The Art Of War Games Night One» for «GCW», INCIDENTS #461) or a special of the same promotion filed
// under another program («CMLL Dia De Muertos Puebla» under «CMLL Lunes Clasico», «PROGRESS Chapter 199 Bonestorm»
// under «PROGRESS Wrestling», INCIDENTS #899); otherwise the program.
// The studio keeps what the owner types, and a phone types the curly apostrophe: «AEW Collision Chris Jericho’s Rock N’
// Wrestling Rager» failed the plain-letters test below, so the episode's English name was dropped from the whole head —
// description, alternateName — and the page read as a plain «AEW Collision» (INCIDENTS #1175). Straight quotes first.
const straightQuotes = (x) => String(x || "").replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'").replace(/[\u201C\u201D]/g, '"');

// A nickname in double quotes («NJPW El Desperado "Gas" PE Invitational») failed the plain-letters test the same way: the
// English event name was dropped and the head said only «— NJPW Special Events» (INCIDENTS #1189). The quotes go, the words stay.
const noDoubleQuotes = (x) => straightQuotes(x).replace(/"/g, " ");

function englishEventName(title, programName) {
  const prog = String(programName || "").trim().replace(/^(\S+)\s+\1(?=\s)/i, "$1");
  const enTitle = noDoubleQuotes(title).replace(/\(.*?\)|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s+/g, " ").trim();
  if (!prog || !/^[A-Za-z0-9'&:.!/ -]+$/.test(enTitle)) return prog;
  const t = enTitle.toLowerCase(), pr = prog.toLowerCase();
  if (enTitle.length > prog.length && t.startsWith(pr)) return enTitle;
  const first = (x) => x.split(" ")[0];
  // «WWE Worlds Collide Doomsday» under «AAA Worlds Collide»: the same event run by another promotion, so the first word
  // differs and the title ended «— AAA Worlds Collide»; a search for «Worlds Collide Doomsday» found only the rival (INCIDENTS #1786)
  const event = pr.split(" ").slice(1).join(" ");
  if (event.includes(" ") && new RegExp(`^\\S+(?: \\S+){0,2} ${event.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\S`).test(t)) return enTitle;
  if (pr.startsWith(t) || first(t) !== first(pr) || !enTitle.includes(" ")) return prog;
  return enTitle;
}

// The episode's own English name when the program it is filed under does not start with it: «AAA Héroes Inmortales Week 3»
// under «Lucha Libre AAA», «Dynamite Grand Slam Mexico» under «AEW Dynamite». englishEventName gives such a title up (an
// accented letter, or a first word that is not the program's first word), so the Héroes Inmortales pages were titled
// «عرض ايه ايه ايه الأخير 07.11.2026 — Lucha Libre AAA» with the event's name nowhere in the head (INCIDENTS #1139).
// Only for the title tail, the description's English line and extra alternateNames: the page stays the program's episode.
function ownEpisodeName(title, programName) {
  const prog = String(programName || "").trim().replace(/^(\S+)\s+\1(?=\s)/i, "$1");
  const enTitle = noDoubleQuotes(title).replace(/\(.*?\)|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s+/g, " ").trim();
  if (!prog || !/^[A-Za-z\u00C0-\u024F0-9'&:.!/ -]+$/.test(enTitle)) return "";
  const t = enTitle.toLowerCase(), pr = prog.toLowerCase();
  if (t === pr || t.startsWith(pr + " ") || pr.startsWith(t)) return "";
  // A fight card filed under the sport itself («Tyson Fury vs. Anthony Joshua (2026)» under «Boxing»): the fighters ARE the
  // event's English name, but the title's first word is not the program's, so the head said only «Boxing December 11, 2026»
  // and «Fury vs Joshua» was nowhere in it (INCIDENTS #1645). Head only.
  if ((BOXING_PROGRAM.test(prog) || MMA_PROGRAM.test(prog)) && /\bvs\.?\s/i.test(enTitle)) return enTitle;
  const pw = pr.split(/\s+/), tw = t.split(/\s+/);
  if (tw[0] === pw[0] || !pw.includes(tw[0]) || tw.every((w) => pw.includes(w))) return "";
  return enTitle;
}
const unaccent = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// The Spanish name of a Mexican program as the promotion writes it: accents back on the common words and the small words
// lowercase (\u00abCMLL Sabados De Coliseo\u00bb \u2192 \u00abCMLL S\u00e1bados de Coliseo\u00bb). Only CMLL/AAA programs; anything else comes back as it is.
const ES_ACCENTS = { sabados: "S\u00e1bados", sabado: "S\u00e1bado", clasico: "Cl\u00e1sico", dia: "D\u00eda", heroes: "H\u00e9roes", mexico: "M\u00e9xico",
  tradicion: "Tradici\u00f3n", aniversario: "Aniversario", miercoles: "Mi\u00e9rcoles", reyes: "Reyes", triplemania: "Tripleman\u00eda" };
const ES_SMALL = new Set(["de", "del", "la", "las", "los", "el", "y", "en"]);
function spanishProgramName(prog) {
  const s = String(prog || "").trim();
  if (!/^(?:CMLL|AAA|Lucha Libre AAA)\s+\S/.test(s)) return s;
  return s.split(/\s+/).map((w, i) => {
    const k = w.toLowerCase();
    if (i > 1 && ES_SMALL.has(k)) return k;
    return ES_ACCENTS[k] && w === w[0].toUpperCase() + w.slice(1).toLowerCase() ? ES_ACCENTS[k] : w;
  }).join(" ");
}

// «Tailgate Brawl», «Kickoff», «Zero Hour», «Countdown», «Buy In», «Pre-Show» after the program's name: the free pre-show
// of a big event, on the same day as the main show (INCIDENTS #964)
const PRE_SHOW = /^(?:tailgate brawl|kick-?off|pre-?show|zero hour|countdown(?: to)?|buy[- ]in|pre-?game)\b/i;
function isPreShow(evName, filed) {
  const ev = String(evName || "").trim(), f = String(filed || "").trim();
  if (!f || ev.length <= f.length || !ev.toLowerCase().startsWith(f.toLowerCase() + " ")) return false;
  return PRE_SHOW.test(ev.slice(f.length).trim());
}

// boxing is a fight too, not MMA and not wrestling (Fury vs Joshua, 2026-12-13: «من عروض المصارعة الحرة المترجمة»)
const BOXING_PROGRAM = /^(?:Boxing|BKFC)\b/i;
const MMA_PROGRAM = /^(?:UFC|RIZIN|PFL|ONE (?:Championship|Fight Night|Friday Fights)|Bellator|Cage Warriors|MMA)\b/i;

// The spelling people search, when the studio's headline uses a rare one: «سرفايفر سيريس» had 8 impressions in all the
// Search Console history and «سيرفايفر سيريس» 5,128, yet the Survivor Series 2026 page's <title> and description said
// «سرفايفر» and sat at 6–13 for «عرض سيرفايفر سيريس 2026 …» (seo/new-shows.md 2026-12-12, INCIDENTS #1633). Head only.
const SEARCH_SPELLING = [[/(^|\s)سرفايفر(?=\s|$)/g, "$1سيرفايفر"]];
function searchSpelling(x) {
  let s = String(x == null ? "" : x);
  for (const [re, to] of SEARCH_SPELLING) s = s.replace(re, to);
  return s;
}

// The program's own names for the show's isPartOf TVSeries: it carried one Arabic name («عرض الرو») while Raw 07.12 sat at
// 7–9 for «عرض الرو …» and «راو/رو» forms, and SmackDown 04.12 at 5–6 for «سماك داون/سماكداون» ones (seo/new-shows.md
// 2026-12-12, INCIDENTS #1633). The series' names only — no «مترجم/الأخير/تحميل» intents, no dates, at most 10. Structured data only.
function seriesAltNames(arName, aliases = []) {
  const out = [];
  for (const a of [searchSpelling(arName), ...(aliases || []).map(searchSpelling)]) {
    const n = String(a || "").trim();
    if (!n || /\d|مترجم|ال[اأ]خير|تحميل|مشاهد|نتفلكس|Netflix|كامل|عروض/i.test(n) || n.split(/\s+/).length > 5) continue;
    if (!out.some((o) => o.toLowerCase() === n.toLowerCase())) out.push(n);
  }
  return out.slice(0, 10);
}

function showSeoText({ headline, title, programName, eventDate, day, isLatest, description, aliases, commentary, noAewName }) {
  // a show with Arabic commentary (lib/arabic-commentary.cjs, INCIDENTS #1390/#1393): its program's English name without
  // «(تعليق للعربي)», «بالتعليق العربي» where the others say «مترجم», and «بالصوت العربي» — the two ways it is searched
  if (commentary) {
    const ac = require("./arabic-commentary.cjs");
    programName = ac.englishProgram(programName) || programName;
    // «WWE RAW John Cena Classic (2026) تعليق عربي»: the Arabic words hid the event's English name from the title's tail (INCIDENTS #1697)
    title = String(title || "").replace(/\(?\s*(?:بال)?تعليق\s+(?:لل)?عربي\s*\)?/g, " ").replace(/\s+/g, " ").trim();
    const out = showSeoText({ headline, title, programName, eventDate, day, isLatest, description, aliases, noAewName });
    const t = out.title.replace(/ كامل مترجم(?= |$)/, " كامل بالتعليق العربي");
    if (!noAewName && t.length > 72 && /^عرض AEW /.test(t)) return showSeoText({ headline, title, programName, eventDate, day, isLatest, description, aliases, commentary, noAewName: true });
    const d = String(out.description || "").replace(/ مترجم بالعربي كامل أونلاين/, " كامل بالتعليق العربي أونلاين").replace(/(\d{4})\)، من عروض المصارعة الحرة المترجمة/, "$1 Arabic commentary)، من عروض المصارعة الحرة بالصوت العربي")
      .replace(/من عروض المصارعة الحرة المترجمة/, "من عروض المصارعة الحرة بالصوت العربي");
    return { ...out, title: ac.noSubtitleClaim(t), description: ac.noSubtitleClaim(d) };
  }
  const base = String(headline || title || "");
  // «باور ستراجيل ~ سوبر جونيور تاج ليج»: a tilde is no one's search and reads as noise in the Google title; the head
  // says «-» there (the visible headline is untouched)
  // «ال ديسبيرادو "جاس" بي اي انفيتيشنال»: quotes in the Google title are no one's search and show as noise — the head drops them (INCIDENTS #1189)
  let arName = searchSpelling(base).replace(/\s*~\s*/g, " - ").replace(/["«»\u201C\u201D]/g, " ").replace(/\(.*?\)/g, " ").replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s*مترجم[ةه]?\s*$/, "").replace(/\s+/g, " ").trim();
  // «عرض الرو بطولة جون سينا كلاسيك»: an event is searched by its own name («عرض جون سينا كلاسيك»), and the site on top of
  // Google for it is titled exactly that; ours opened with the weekly program's name, so the searched name was nowhere in
  // the head (INCIDENTS #1695). The program stays in the title's English tail. Head only.
  arName = arName.replace(/^عرض (?:ال)?(?:رو|راو|سماك ?داون|ان اكس تي|داينامايت|كوليجن|امباكت) بطولة (?=\S+ \S)/, "عرض ");
  const prog = String(programName || "").trim().replace(/^(\S+)\s+\1(?=\s)/i, "$1");
  // Two weekly shows whose older headlines have the federation only («عرض تي ان ايه 13.08.2026», «عرض ام ال دبليو 22.08.2026»):
  // the head says the program too, as their newer pages do (INCIDENTS #1697). Head only.
  if (/^TNA iMPACT$/i.test(prog) && arName === "عرض تي ان ايه") arName += " امباكت";
  if (/^MLW Fusion$/i.test(prog) && arName === "عرض ام ال دبليو") arName += " فيوجن";
  // An episode saved without its air date («… - الحلقة 4 (السينما) مترجمة») kept the raw headline as its Google title, without the
  // program's English name its sisters carry. Head only (INCIDENTS #1794)
  if (!day && /الحلقة \d+$/.test(arName)) return {
    title: `${arName} مترجمة كاملة${prog && !arName.includes(prog) ? ` — ${prog}` : ""}`,
    description: !description || /بالكامل مع جميع /.test(String(description)) ? `${arName} مترجمة كاملة بالعربي على عرب راسلنج.` : description,
    isLatest,
  };
  if (!/[؀-ۿ]/.test(arName) || !day) return { title: base, description: description || "", isLatest };
  const p = partsOf(eventDate, base);
  const dot = p ? `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}` : "";
  // The English name people type for a special event is the front-matter title («GCW Fight Club The Art Of War Games Night One»),
  // not just the program («GCW») — it goes in the description's English date line (INCIDENTS #461).
  const enTitle = String(title || "").replace(/\(.*?\)|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s+/g, " ").trim();
  const enName = englishEventName(title, prog) === prog && ownEpisodeName(title, prog) || englishEventName(title, prog);
  const en = p && enName ? `${enName} ${EN_MONTHS[p.m - 1]} ${p.d}, ${p.y}` : "";
  // A joined episode («AEW Dynamite and Collision 11.11.2026», headline «عرض داينامايت»): the Google title and description
  // named only Dynamite in Arabic, so «عرض كوليجن 11.11.2026» had nothing to match but the English tail and alternateName
  // (INCIDENTS #1273). The second program's Arabic name joins the first, head only («عرض داينامايت وكوليجن الأخير …»).
  const joinedSecond = enName && enName.toLowerCase().startsWith(prog.toLowerCase() + " ") ? (enName.slice(prog.length).trim().match(/^(?:and|&|\+)\s+([A-Za-z][A-Za-z' ]+)$/i) || [])[1] : "";
  const joinedAr = joinedSecond ? JOINED_PROGRAM_AR[joinedSecond.trim().toLowerCase()] : "";
  if (joinedAr && !arName.includes(joinedAr)) arName = `${arName} و${joinedAr}`;
  // «عرض aew مترجم» 8.0 on Dynamite 18.11 and «تحميل عرض aew» 7.9–8.0 on Full Gear Tailgate Brawl and Dynamite & Collision
  // 11.11: the federation is how people search an AEW show, and the Arabic part of the head never said «عرض AEW» — «AEW»
  // stood only in the English tail. The head's Arabic name says it («عرض AEW داينامايت الأخير 18.11.2026 كامل مترجم»,
  // «مشاهدة وتحميل عرض AEW داينامايت…»), unless the federation is already in it (INCIDENTS #1459). Head only.
  // A title that would pass ~72 letters with it (a joined episode, a long pre-show name) keeps the old name: short titles first (#428).
  const aewName = !noAewName && /^AEW\b/i.test(prog) && /^عرض\s/.test(arName) && !/AEW|اي[هة]?\s*اي\s*دبليو|إيه\s*إي\s*دبليو|اي\s*ايه\s*دبليو/i.test(arName);
  if (aewName) arName = arName.replace(/^عرض\s+/, "عرض AEW ");
  // A special filed under another program («CMLL Dia De Muertos Puebla» under «CMLL Lunes Clasico») is named by its own
  // English name after the dash, not the weekly program's — the title had no English name of the event at all (INCIDENTS #899)
  let tailName = enName && !enName.toLowerCase().startsWith(prog.toLowerCase()) ? enName : prog;
  // A card named by its main event («MLP Special: Josh Alexander vs Stu Grayson», «UFC 332: Silva vs Wang») is searched by the
  // fighters' names («grayson مترجم» 11.8): the tail said only the program («— MLP Special»), so no name was in the title.
  // The first matchup goes in the tail when the title stays short (INCIDENTS #1142). Head only.
  if (tailName === prog && enName && enName.toLowerCase().startsWith(prog.toLowerCase()) && /\bvs\.?\s/i.test(enName.slice(prog.length))) {
    const card = enName.split(/\s+\/\s+/)[0].trim();
    if (card.length <= 45) tailName = card;
  }
  // A program that is only the federation («GCW») with a named event in the title («GCW Dead On Arrival (2026)»): the tail said
  // «— GCW» and the English event name was nowhere in the title (INCIDENTS #1155). Head only.
  if (tailName === prog && enName && !/\s/.test(prog) && enName.length > prog.length + 2 && enName.length <= 40 && enName.toLowerCase().startsWith(prog.toLowerCase() + " ")) tailName = enName;
  // A themed weekly episode («AEW Dynamite Blood & Guts» under «AEW Dynamite»): the tail said only «— AEW Dynamite», so the
  // episode's own name was nowhere in the title while «AEW Fright Night Dynamite» (theme in the middle) had it (INCIDENTS #1191).
  // The whole name goes in the tail when it stays short; head only.
  if (tailName === prog && enName && enName.length <= 40 && enName.toLowerCase().startsWith(prog.toLowerCase() + " ") && !/\bvs\.?\s/i.test(enName)
    && !isPreShow(enName, prog)) {
    const theme = enName.slice(prog.length).trim();
    if (theme.replace(/[^A-Za-z]/g, "").length >= 6 && !/^(?:(?:19|20)\d\d|highlights|results|recap|week|night|day|part)\b/i.test(theme)) tailName = enName;
  }
  // A pre-show («AEW Full Gear Tailgate Brawl», filed under «AEW Full Gear») ended its Google title with «— AEW Full Gear»:
  // the main event's own name, the one the main show's page claims, while «Tailgate Brawl» — what people type («aew tailgate
  // brawl 2026», «aew wrestledream 2026 tailgate brawl») — was nowhere in the title. The pre-show keeps its own names (#964),
  // so the tail is the federation and the pre-show's own words («— AEW Tailgate Brawl»): the Arabic part already names the
  // event, and the whole English name made a title of 80+ letters (INCIDENTS #1324). Head only.
  if (tailName === prog && enName && isPreShow(enName, prog)) {
    const fed = prog.split(/\s+/)[0], pre = enName.slice(prog.length).trim();
    if (/\s/.test(prog) && pre.length <= 20) tailName = `${fed} ${pre}`;
  }
  // …and in the Google title the card's surnames («— Fury vs Joshua»), the way it is searched, keep the title short (#1645)
  if (tailName === enName && !tailName.toLowerCase().startsWith(prog.toLowerCase()) && (BOXING_PROGRAM.test(prog) || MMA_PROGRAM.test(prog)) && tailName.length > 20) {
    const sides = tailName.split(/\s+vs\.?\s+/i).map((x) => x.trim().split(/\s+/).pop());
    if (sides.length === 2 && sides.every((x) => /^[A-Za-z][A-Za-z.'-]{2,}$/.test(x))) tailName = `${sides[0]} vs ${sides[1]}`;
  }
  const tail = tailName && !arName.includes(tailName) ? ` — ${tailName}` : "";
  // A yearly event is searched with its year («عرض موني ان ذا بانك 2026», «موعد … 2026»): when the front-matter title
  // carries it («WWE Money in the Bank (2026)») and the Arabic name doesn't, the name does, once, before the dotted date.
  const yr = /\d{1,2}[.\/-]\d{1,2}[.\/-]\d{4}/.test(String(title || "")) ? "" : (String(title || "").match(/\b((?:19|20)\d\d)\b/) || [])[1];
  const yearName = yr && p && String(p.y) === yr && !arName.includes(yr) ? `${arName} ${yr}` : arName;
  // «… لوك داون 2026» with the year in the headline already is the same yearly event (INCIDENTS #1697)
  const ownYear = !!(yr && p && String(p.y) === yr && arName.endsWith(` ${yr}`));
  // «الأخير» belongs to a weekly show's name only: «الحلقة 24 الأخير», «يو اف سي 335 الأخير», «شابتر 200 فينديتا 4 الأخير» and
  // «مباراة … الأخير» are no one's words (INCIDENTS #1697)
  const ownNumber = /\d$|(?:الحلقة|شابتر)\s+\d|^مباراة\s/.test(arName);
  // Two parts of one event on the same day («(العرض الاول)» / «(العرض الثاني)») would otherwise get the same title and
  // description, and Google folds such twins into one canonical (INCIDENTS #690): the part's own mark stays in the head
  // «(اليوم الثاني)/(اليوم الثالث)» of a multi-day tournament belongs there too (INCIDENTS #883): the day-one, day-two
  // and day-three pages of NJPW Super Junior Tag League were titled identically but for the date, and people search
  // them by their day.
  const partMark = (base.match(/\(\s*((?:العرض|الجزء|الليلة|الحلقة|الجولة|اليوم)\s+[^)\d]{2,20}?)\s*\)/) || [])[1] || "";
  // A yearly event is searched by its year («عرض موني ان ذا بانك 2026» 8.4, 1,321 impressions): «الأخير» between the year
  // and the date («… 2026 الأخير 10.10.2026») is no one's search and pushed «كامل مترجم» away from the name, so a yearly
  // event's head reads «عرض موني ان ذا بانك 2026 كامل مترجم 10.10.2026» — the same rule its recap follows (INCIDENTS #872, #993)
  // A night/day/part of an event never gets «الأخير»: «وورلد تاج ليج (الليلة الثانية) الأخير» reads as «the final one»
  // and no one searches it that way (owner 2026-11-25, INCIDENTS #1528)
  const name = `${yearName}${partMark ? ` (${partMark})` : ""}${isLatest && yearName === arName && !partMark && !ownNumber ? " الأخير" : ""}`;
  // Short and clean, the way Google shows it (owner 2026-10-11, INCIDENTS #428): one date in the title, under ~60
  // letters before « | عرب راسلنج». The ~100-letter title with the date twice and the description ending in a list of
  // spellings («ويعرف أيضا: …») read as stuffing — Google cut them and wrote its own. Other spellings of the program
  // stay in the structured data (alternateName in the layout), not in the text people read.
  // «كامل» too: «عرض سماك داون الأخير 9/10/2026 كامل مترجم» is how the site at the top of Google names it (INCIDENTS #434)
  const yearly = yearName !== arName || ownYear;
  // «الموسم 1 الحلقة 1 21.06.2001 كامل مترجم — WWF Tough Enough S01E01»: two numbers ran together and «الحلقة» is feminine. The
  // words come between the number and the date, and an old episode whose English name has its own number (S01E01) leaves the
  // date to the description (INCIDENTS #1712). Head only.
  const episodeName = !yearly && /الحلقة \d+$/.test(name);
  const numberedTail = /\bS\d{1,2}E\d{1,3}\b/i.test(tail);
  const t = episodeName ? `${name} مترجمة كاملة${dot && !numberedTail ? ` ${dot}` : ""}${tail}`
    : yearly ? `${name} كامل مترجم${dot ? ` ${dot}` : ""}${tail}` : `${name}${dot ? ` ${dot}` : ""} كامل مترجم${tail}`;
  // «دبليو دبليو إي راو 2 نوفمبر 2026» (position 4.1, 100 impressions for the 02.11 RAW): a WWE show is searched with the
  // federation spelled in Arabic letters, which only the structured data carried — the description's English line now has
  // it too (INCIDENTS #1079). Head only.
  // «دبليو دبليو إي الرو» is no one's spelling: the query is «دبليو دبليو إي راو 2 نوفمبر 2026» (4.4, 109 impressions on the
  // 02.11 RAW) — after the federation the program is written without «ال», the way the alternate names already had it (INCIDENTS #1187)
  const wweArabic = /^WWE\b/i.test(prog) && !/دبليو/.test(arName) ? `دبليو دبليو إي ${arName.replace(/^عرض\s+/, "").replace(/\s+الأخير$/, "").replace(/^الرو$/, "راو")}` : "";
  // The studio writes «عرض … بالكامل مع جميع النزالات والأحداث.» without «مترجم» when the headline has none (GCW Dead On
  // Arrival 06.11.2026): that line too is the generic one — it named neither the English event nor the date (INCIDENTS #1151)
  // «اخر عرض الرو» (6.3), «اخر عرض سماك داون» (8.7) on the newest RAW/SmackDown: the description said «آخر عرض 16 نوفمبر
  // 2026» — the program's name was not next to «آخر عرض», so the phrase people type was nowhere in the head's text. The
  // newest episode's line now reads «آخر عرض الرو 16 نوفمبر 2026» (INCIDENTS #1432). Head only.
  const latestOf = /^عرض\s/.test(arName) && arName.length <= 24 ? arName : "عرض";
  const generic = !description || /^عرض .*?(?:مترجم[ةه]?\s+)?بالكامل مع جميع النزالات والأحداث\.?$/.test(String(description).trim());
  // «برنامج … الموسم الثالث مترجم بالكامل مع جميع الأحداث والمواقف» on six episodes: the studio's line for a program names no
  // episode, so Google had one description on several pages. An episode says its own number and day (INCIDENTS #1715). Head only.
  const d = episodeName && day && (generic || /بالكامل مع جميع /.test(String(description)))
    ? `${name} مترجمة كاملة بالعربي على عرب راسلنج، عُرضت يوم ${day}.`
    : generic
    ? yearly
      // A yearly event / special (Crown Jewel, GCW The Crossroads, NJPW El Desperado Invitational) still ended with «مع كل
      // النزالات» — no one's search — while the weekly pages name the category there since #1139: «عروض المصارعة الحرة»
      // (9.1–20.7 on the new pages in Search Console) now closes every special's description too, same length (INCIDENTS #1193). Head only.
      // «كراون جول 2026» 11.0 and «عرض كراون جول 2026» 8.5 on the Crown Jewel 2026 page: a WWE yearly event had the
      // federation's Arabic spelling («دبليو دبليو إي كراون جول 2026») nowhere in its description, while the weekly pages
      // have carried it since #1079. It takes the place of «مع روابط المشاهدة والتحميل» (no one's search) — same length (INCIDENTS #1279). Head only.
      // «عروض aew» 8 and «مشاهدة عرض aew» 11.5 on the AEW weekly pages (#1343): an AEW yearly event (Full Gear, All In, Revolution…)
      // still closed with «مع روابط المشاهدة والتحميل» (no one's search) while the weekly line names «عروض AEW» since #1230 —
      // same words, same place, same length (INCIDENTS #1346). Head only.
      ? wweArabic
        ? `مشاهدة وتحميل ${name} مترجم بالعربي كامل أونلاين وبجودة عالية، موعد العرض ${day} (${[`دبليو دبليو إي ${yearName.replace(/^عرض\s+/, "")}`, dot, en].filter(Boolean).join("، ")})، من عروض المصارعة الحرة المترجمة.`
        : `مشاهدة وتحميل ${name} مترجم بالعربي كامل أونلاين وبجودة عالية، موعد العرض ${day}${dot || en ? ` (${[dot, en].filter(Boolean).join("، ")})` : ""}، ${BOXING_PROGRAM.test(prog) ? "من نزالات الملاكمة المترجمة مع روابط المشاهدة والتحميل" : MMA_PROGRAM.test(prog) ? "من نزالات الفنون القتالية المختلطة MMA المترجمة مع روابط المشاهدة والتحميل" : /^AEW\b/i.test(prog) ? "من عروض المصارعة الحرة المترجمة وعروض AEW" : "من عروض المصارعة الحرة المترجمة مع روابط المشاهدة والتحميل"}.`
      : wweArabic && en
        // the Arabic federation spelling adds ~30 letters: shorter wording elsewhere keeps the line near what Google shows (INCIDENTS #1080)
        // «wwe مترجم» (4.7–6.8), «مصارعة حرة مترجم» (7.3–7.6), «عروض المصارعة الحرة مترجمة» (7.0–8.7) on every RAW and
        // SmackDown page: those words lived only in alternateName — the description names the category once, in place of
        // «مع كل النزالات» (no one's search), so the line stays as short as before (INCIDENTS #1137).
        // «عروض المصارعة الحرة» (9.1 on NXT 04.11) and NXT 27.10 at 30.1: the NXT description names the category the way the
        // AEW/TNA/yearly pages do since #1139/#1193 — «من عروض المصارعة الحرة المترجمة» (INCIDENTS #1198). Head only.
        // WWE Evolve / Main Event / Speed too: «عروض المصارعة الحرة مترجمة» at 8 on Evolve 04.11 (INCIDENTS #1199).
        // RAW and SmackDown too: «عروض المصارعة الحرة» 16.8 and «عروض المصارعة الحرة مترجمة» 7.2–7.4 (INCIDENTS #1221).
        // «اخر عرض الرو» 5.2 and «اخر عرض سماك داون» 9.4: «آخر عرض» was only in alternateName — the newest episode's
        // description says «آخر عرض <date>» in place of «موعد العرض», same length (INCIDENTS #1279). Head only.
        ? `مشاهدة وتحميل ${name}${dot ? ` ${dot}` : ""} مترجم بالعربي كامل أونلاين، ${isLatest ? `آخر ${latestOf}` : "موعد العرض"} ${day} (${wweArabic} ${day}، ${en})، من عروض المصارعة الحرة المترجمة وعروض WWE.`
        // «عروض المصارعة» (41.7 on Collision 31.10), «عروض المصارعة الحرة» — the category every weekly page is searched by
        // was nowhere in the head of AEW, TNA, AAA, CMLL… pages; it takes the place of «مع كل النزالات», same length (INCIDENTS #1139)
        // A UFC / RIZIN / PFL card is not wrestling: «UFC Fight Night 293» was described as «من عروض المصارعة الحرة المترجمة»
        // (INCIDENTS #1178) — MMA programs name their own category. Head only.
        // «عرض aew مترجم» 7.0 and «مشاهدة عروض aew» 9.3 on Dynamite Blood & Guts: the federation's own category was only in
        // alternateName. AEW weekly pages name it in the description, in place of «مع روابط المشاهدة والتحميل» (no one's search),
        // so the line stays as short as before (INCIDENTS #1230). Head only.
        // «آخر عرض <date>» for the newest episode reached only the WWE line (#1279); TNA iMPACT, ROH, AEW, CMLL… newest pages
        // still said «موعد العرض», though «اخر عرض …» is how the newest episode is searched — same rule, same length (INCIDENTS #1290). Head only.
        : `مشاهدة وتحميل ${name}${dot ? ` ${dot}` : ""} مترجم بالعربي كامل أونلاين وبجودة عالية، ${isLatest ? `آخر ${latestOf}` : "موعد العرض"} ${day}${en ? ` (${en})` : ""}، ${BOXING_PROGRAM.test(prog) ? "من نزالات الملاكمة المترجمة مع روابط المشاهدة والتحميل" : MMA_PROGRAM.test(prog) ? "من نزالات الفنون القتالية المختلطة MMA المترجمة مع روابط المشاهدة والتحميل" : /^AEW\b/i.test(prog) ? "من عروض المصارعة الحرة المترجمة وعروض AEW" : "من عروض المصارعة الحرة المترجمة مع روابط المشاهدة والتحميل"}.`
    : description;
  if (aewName && t.length > 72) return showSeoText({ headline, title, programName, eventDate, day, isLatest, description, aliases, noAewName: true });
  return { title: t, description: d, isLatest };
}

// A recap page gets the same treatment (INCIDENTS #432): its front matter says «ملخص عرض موني ان ذا بانك 10.10.2026» and
// «… بالكامل مع جميع النزالات والأحداث», which names neither the English program nor the date people search with
// («WWE Raw highlights October 5 2026», «ملخص الرو 05.10.2026 مترجم»). Head only, nothing visible on the page.
function recapSeoText({ headline, title, programName, eventDate, day, description, isLatest }) {
  const base = String(headline || title || "");
  const arName = base.replace(/\(.*?\)/g, " ").replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s*مترجم[ةه]?\s*$/, "").replace(/\s+/g, " ").trim();
  const prog = String(programName || "").replace(/\s*highlights?\s*$/i, "").trim() || String(title || "").replace(/\(.*?\)|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}|highlights?/gi, " ").replace(/\s+/g, " ").trim();
  if (!/[؀-ۿ]/.test(arName) || !day) return { title: base, description: description || "" };
  const p = partsOf(eventDate, base);
  const dot = p ? `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}` : "";
  const en = p && prog ? `${prog} Highlights ${EN_MONTHS[p.m - 1]} ${p.d}, ${p.y}` : "";
  const tail = prog && !arName.includes(prog) ? ` — ${prog}` : "";
  // The yearly show's recap is searched with the year too («ملخص موني ان ذا بانك 2026»): same rule as the show (INCIDENTS #463)
  const yr = /\d{1,2}[.\/-]\d{1,2}[.\/-]\d{4}/.test(String(title || "")) ? "" : (String(title || "").match(/\b(20\d\d)\b/) || [])[1];
  const yearName = yr && p && String(p.y) === yr && !arName.includes(yr) ? `${arName} ${yr}` : arName;
  // People look for a weekly program's recap as «ملخص عرض سماك داون الاخير مترجم» (Search Console: 8.6): only the
  // recap of the program's newest show carries «الأخير», never an archive one and never a yearly event (INCIDENTS #872)
  const name = `${yearName}${isLatest && !yr ? " الأخير" : ""}`;
  const t = `${name}${dot ? ` ${dot}` : ""} مترجم${tail}`;
  const generic = !description || /^ملخص عرض .*بالكامل مع جميع النزالات والأحداث\.?$/.test(String(description).trim());
  const d = generic
    ? `شاهد ${name}${dot ? ` ${dot}` : ""} مترجم بالعربي أونلاين: أبرز لحظات ونتائج العرض كاملة، بتاريخ ${day}${en ? ` (${en})` : ""}.`
    : description;
  return { title: t, description: d };
}

const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

/**
 * The other ways a visitor writes THIS episode («عرض الرو 5/10/2026», «عرض الرو 5 أكتوبر 2026»,
 * «WWE RAW October 5 2026», «WWE RAW 10/5/2026»), for the VideoObject's alternateName only: structured data in the
 * head, nothing visible (INCIDENTS #466). The dotted date and the written Arabic date are already in the title and
 * description; these are the spellings they don't carry.
 */
// «الاخير/الأخير/الأخيرة» or «اخر/آخر …» in front: a name that says the page is the program's latest episode
// (plain alef too: «[آأ]» alone missed «الاخير»/«اخر», how most visitors type it, so older episodes kept claiming them)
const LATEST_CLAIM = /(?:^|\s)(?:ال)?[اآأإ]خير[ةه]?(?:\s|$)|^[اآأإ]خر\s/;

// A themed episode of the program it is filed under («AEW Fright Night Dynamite» under «AEW Dynamite», «CMLL 93 Aniversario»
// under «CMLL Aniversario»): its name ends with the program's own name, so it is that program's episode, not a special. It
// was read as a special and lost every Dynamite name — «AEW October 28 2026» instead of «AEW Dynamite October 28 2026», no
// «AEW Dynamite», no «ديناميت 28.10.2026» (INCIDENTS #976). A pre-show («MLP Countdown Northern Rising») and a qualifier
// whose name goes on after the program's («CMLL Selectivo Rumbo a MR and MISS CMLL») stay what they are.
// the second program of a joined episode («AEW Dynamite and Collision»), the way its own pages write it (INCIDENTS #1256)
const JOINED_PROGRAM_AR = { collision: "كوليجن", rampage: "رامبيج", dynamite: "داينامايت", smackdown: "سماك داون", raw: "الرو", nxt: "ان اكس تي" };
// A themed weekly episode is also searched by its theme in Arabic letters («بلود اند جتس 2026», «فرايت نايت»): the page had the
// theme only in English (INCIDENTS #1291). Key = the theme with «and» for «&», no apostrophes, lower case. Structured data only.
const THEME_AR = {
  "blood and guts": "بلود اند جتس", "fright night": "فرايت نايت", "grand slam": "جراند سلام", "holiday bash": "هوليداي باش",
  "winter is coming": "وينتر از كامينج", "new years smash": "نيو ييرز سماش", "spring breakthru": "سبرينج بريك ثرو",
  "beach break": "بيتش بريك", "battle of the belts": "باتل اوف ذا بيلتس", "fyter fest": "فايتر فيست",
  "fight for the fallen": "فايت فور ذا فولن", "homecoming": "هوم كامينج", "halloween havoc": "هالوين هافوك",
  "deadline": "ديدلاين", "great american bash": "جريت امريكان باش", "gold rush": "جولد راش",
};

function isThemedEpisode(evName, filed) {
  const words = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
  const f = words(filed), e = words(evName);
  if (f.length < 2 || e.length <= f.length || f[0] !== e[0]) return false;
  if (/\b(?:tailgate|kick-?off|pre-?show|zero hour|countdown|buy[- ]in|pre-?game)\b/i.test(String(evName))) return false;
  const core = f.slice(1);
  return e.slice(-core.length).join(" ") === core.join(" ");
}

let GLOSSARY = null;
function glossary() {
  if (GLOSSARY) return GLOSSARY;
  let all = {};
  try { all = require("../scripts/wrestler-names.json"); } catch {}
  // a copy: the required JSON is shared with every other module
  GLOSSARY = Object.fromEntries(Object.entries(all).filter(([, v]) => /^[\u0621-\u064A ]+$/.test(String(v))));
  return GLOSSARY;
}

function showNameForms({ headline, title, programName, eventDate, aliases = [], isShow = false, archive = false, isLatest = true }) {
  const base = String(headline || title || "");
  // The Arabic name keeps the nickname's double quotes from the headline («ال ديسبيرادو "جاس" بي اي انفيتيشنال»): ~20
  // alternateNames of the NJPW El Desperado page carried «"جاس"», a mark nobody types in a search, while the <title> had
  // already dropped it (INCIDENTS #1194). Structured data only — showNameParts itself also feeds «عن العرض» and stays as is.
  const arName = showNameParts(headline, title, eventDate).arName.replace(/["«»“”]/g, " ").replace(/\s+/g, " ").trim();
  const p = partsOf(eventDate, base);
  if (!p) return [];
  const filed = String(programName || "").trim().replace(/^(\S+)\s+\1(?=\s)/i, "$1");
  // A special filed under a weekly program («CMLL Dia De Muertos Puebla» under «CMLL Lunes Clasico») must not claim the
  // weekly program's own names and dates: the page carried 185 alternateNames — «عرض سي ام ال ال لونيس كلاسيكو 26.10.2026»,
  // «CMLL Lunes Clasico October 26 2026» — so it competed with the real Lunes Clasico pages for their queries and told
  // Google it is «الاخير» of a program it is not. A special keeps only the federation's brand from that program plus its
  // own name (INCIDENTS #934). Head/structured data only.
  const evName = englishEventName(title, filed);
  // A year, a dotted date or «highlights/results» after the program's own name is not another event («WWE Money in the
  // Bank 2026» stays the program's own latest show), only a different name is («CMLL Dia De Muertos Puebla»).
  const norm = (x) => String(x || "").toLowerCase().replace(/\b(?:19|20)\d\d\b/g, " ").replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ")
    .replace(/\b(?:highlights|results|recap)\b/g, " ").replace(/[^a-z0-9\u0600-\u06FF ]+/g, " ").replace(/\s+/g, " ").trim();
  const nEv = norm(evName), nFiled = norm(filed);
  const special = !!nEv && !!nFiled && nEv !== nFiled && !nEv.startsWith(nFiled + " ") && !isThemedEpisode(evName, filed);
  // The pre-show of a yearly event on the same day («AEW WrestleDream Tailgate Brawl» under «AEW WrestleDream») must not
  // claim the main show's own dated names either: it carried «عرض ريسل دريم 17.10.2026», «AEW WrestleDream October 17 2026»
  // and «ريسل دريم 2026 كامل مترجم» word for word like the main show's page, so the two pages competed for every query
  // (INCIDENTS #964). It keeps its own name with the date and the words people add.
  const preShow = isPreShow(evName, filed);
  const prog = special ? (filed.split(/\s+/)[0] || filed) : filed;
  const ownAliases = special || preShow ? [] : (aliases || []);
  const out = [];
  if (arName) {
    out.push(`${arName} ${p.d}/${p.m}/${p.y}`, `${arName} ${p.d} ${AR_MONTHS[p.m - 1]} ${p.y}`);
    // The event's own name without the federation spelled in Arabic letters («سوبر جونيور تاج ليج» for «عرض ان جيه بي دبليو
    // سوبر جونيور تاج ليج», «دومينغو فاميليار» for «عرض سي ام ال ال دومينغو فاميليار»): how most visitors type it, and the
    // 245 names of the NJPW SJTL Day 4 page had none without «ان جيه بي دبليو» (INCIDENTS #939). Structured data only.
    const rest = arName.replace(/^عرض\s+/, "").replace(/^(?:(?:ان|إن|جيه|جي|بي|دبليو|اي|إي|ايه|إيه|تي|اتش|إتش|ار|آر|او|أو|ام|إم|ال|إل|سي|اس|إس|اكس|إكس)\s+){2,}/, "");
    if (rest !== arName.replace(/^عرض\s+/, "") && rest.split(/\s+/).length >= 2 && rest.replace(/\s/g, "").length >= 6) {
      const day = (base.match(/\(\s*((?:العرض|الجزء|الليلة|الحلقة|الجولة|اليوم)\s+[^)\d]{2,20}?)\s*\)/) || [])[1] || "";
      const dot = `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}`;
      out.push(rest, `عرض ${rest}`, `${rest} مترجم`, `عرض ${rest} مترجم`, `${rest} ${dot}`, `${rest} ${p.d} ${AR_MONTHS[p.m - 1]} ${p.y}`);
      if (day) out.push(`${rest} ${day}`, `عرض ${rest} ${day} مترجم`);
      // A one-off event with its year in the name («عرض جي سي دبليو ديد اون ارايفال 2026») is searched as «عرض ديد اون ارايفال
      // 2026»: the English «Dead On Arrival 2026» was there, the Arabic name with the year was not, and the page sat at 9.3
      // (INCIDENTS #1293). Only for a name that carries a year apart from a date, so weekly episodes don't all claim it.
      const yr = (`${title || ""} ${base}`.replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").match(/(?:^|[\s(])((?:19|20)\d\d)(?=[\s)]|$)/) || [])[1];
      if (yr && !rest.includes(yr)) out.push(`${rest} ${yr}`, `عرض ${rest} ${yr}`, `عرض ${rest} ${yr} مترجم`, `مشاهدة عرض ${rest} ${yr}`, `تحميل عرض ${rest} ${yr}`);
      // a special filed under a weekly program must not claim that program's names (INCIDENTS #934)
      const enShort = special ? filed : filed.replace(/^[A-Z]{2,5}\s+(?=\S+\s+\S)/, "");
      if (enShort !== filed && /^[A-Za-z][A-Za-z0-9'&:.! -]+$/.test(enShort)) out.push(enShort, `${enShort} مترجم`);
    }
  }
  if (prog && /^[A-Za-z0-9'&:.! -]+$/.test(prog) && !preShow) {
    out.push(`${prog} ${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}`, `${prog} ${p.m}/${p.d}/${p.y}`);
    // …and the day-first way the rest of the world writes it («wwe raw 2 november 2026»), structured data only (INCIDENTS #1062)
    out.push(`${prog} ${p.d} ${EN_MONTHS[p.m - 1]} ${p.y}`, `${prog} ${p.d}/${p.m}/${p.y}`);
  }
  // A CMLL/AAA program is filed title-cased and without accents («CMLL Sabados De Coliseo»), but it is searched the way
  // the promotion writes it («CMLL Sábados de Coliseo», «Sábados de Coliseo 07.11.2026»): the page had no correctly written
  // Spanish name at all (INCIDENTS #1180). Structured data only, a handful of names.
  if (prog && !preShow) {
    const es = spanishProgramName(prog);
    if (es && es !== prog) {
      const dot = `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}`;
      const bare = es.replace(/^(?:CMLL|AAA|Lucha Libre AAA)\s+/, "");
      const forms = [es, `${es} ${dot}`, `${es} ${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}`, `${es} مترجم`];
      if (bare !== es && bare.split(/\s+/).length >= 2) forms.push(bare, `${bare} ${dot}`, `${bare} مترجم`);
      const plain = unaccent(es);
      if (plain !== es && plain !== prog) forms.push(plain, `${plain} ${dot}`);
      for (const f of forms) if (!out.includes(f)) out.push(f);
    }
  }
  // …and the special's own English name with the date («CMLL Dia De Muertos Puebla October 26 2026», INCIDENTS #899)
  const ev = englishEventName(title, prog);
  if (ev && ev !== prog) out.push(ev, `${ev} ${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}`, `${ev} ${p.d}.${p.m}.${p.y}`);
  // A themed weekly episode («AEW Dynamite Blood & Guts», «AEW Collision Chris Jericho's Rock N' Wrestling Rager») is searched
  // by the theme with the federation or the year («aew blood and guts 2026», «rock n wrestling rager»), never with the weekly
  // program's name: the theme alone, with «and» for «&» and without apostrophes, the way people type it (INCIDENTS #1175).
  // Structured data only, a handful of names.
  // «AEW Fright Night Dynamite» puts the theme between the federation and the program word: it had none of these names
  // («AEW Fright Night», «Fright Night 2026») — the theme is what is left between them (INCIDENTS #1191).
  const progWords = prog.split(/\s+/);
  const midTheme = ev && progWords.length === 2 && ev.toLowerCase().startsWith(progWords[0].toLowerCase() + " ") && ev.toLowerCase().endsWith(" " + progWords[1].toLowerCase())
    ? ev.slice(progWords[0].length, ev.length - progWords[1].length).trim() : "";
  if (ev && ev !== prog && !special && !preShow && (ev.toLowerCase().startsWith(prog.toLowerCase() + " ") || midTheme) && !/\bvs\.?\s/i.test(ev)) {
    const theme = midTheme || ev.slice(prog.length).trim();
    const fed = prog.split(/\s+/)[0];
    // «AEW Dynamite and Collision» is two weekly programs in one episode, not a theme: the page carried «and Collision»,
    // «AEW and Collision 2026» and «and Collision مترجم» as alternate names and no Collision name anyone searches
    // (INCIDENTS #1256). The second program's own names with the date, in English and Arabic. Structured data only.
    const joined = theme.match(/^(?:and|&|\+)\s+([A-Za-z][A-Za-z' ]+)$/i);
    if (joined) {
      const second = `${fed} ${joined[1].trim()}`;
      const dot = `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}`;
      // dated only: the bare «AEW Collision» belongs to that program's own latest page
      out.push(`${second} ${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}`, `${second} ${p.d}/${p.m}/${p.y}`, `${second} ${dot}`);
      const ar = JOINED_PROGRAM_AR[joined[1].trim().toLowerCase()];
      if (ar) {
        out.push(`عرض ${ar} ${dot}`, `عرض ${ar} ${p.d} ${AR_MONTHS[p.m - 1]} ${p.y}`, `عرض ${ar} ${dot} مترجم`);
        const first = arName.replace(/^عرض\s+/, "").replace(/\s+الأخير$/, "");
        if (first && first !== ar) out.push(`عرض ${first} و${ar} ${dot}`, `${first} و${ar} مترجم`);
      }
    } else if (theme.replace(/[^A-Za-z]/g, "").length >= 6 && !/^(?:(?:19|20)\d\d|highlights|results|recap|kick-?off|pre-?show)\b/i.test(theme)) {
      const plainTheme = theme.replace(/\s*&\s*/g, " and ").replace(/'/g, "").replace(/\s+/g, " ").trim();
      const forms = [theme, `${fed} ${theme}`, `${fed} ${theme} ${p.y}`, `${theme} ${p.y}`, `${theme} مترجم`];
      if (plainTheme !== theme) forms.push(plainTheme, `${fed} ${plainTheme} ${p.y}`);
      if (midTheme) forms.push(`${theme} ${progWords[1]}`, `${theme} ${progWords[1]} مترجم`);
      const themeAr = THEME_AR[plainTheme.toLowerCase()];
      if (themeAr) forms.push(themeAr, `عرض ${themeAr}`, `${themeAr} ${p.y}`, `عرض ${themeAr} ${p.y}`, `${themeAr} مترجم`);
      for (const f of forms) if (!out.includes(f)) out.push(f);
    }
  }
  // «AAA Héroes Inmortales Week 3» under «Lucha Libre AAA»: the episode's own name, with and without the accents, and the
  // series name without the week (INCIDENTS #1139)
  const ownEp = ownEpisodeName(title, filed);
  if (ownEp && (!ev || ev === prog)) {
    const plain = unaccent(ownEp);
    const series = plain.replace(/\s+(?:week|night|day|part|chapter|episode)\s+\w+$/i, "");
    out.push(ownEp, `${ownEp} ${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}`, `${ownEp} مترجم`);
    if (plain !== ownEp) out.push(plain, `${plain} مترجم`);
    if (series !== plain) out.push(series, `${series} مترجم`, `${series} ${p.y}`);
  }
  // «grayson مترجم» (position 10.3 for the MLP Special «Josh Alexander vs Stu Grayson»): a card named after its fighters is searched by
  // a fighter's name with «مترجم». Each side's name (up to two words, stopping at a number or a card word) and the pairing, head
  // structured data only. Same code for every such event (UFC cards included).
  const vsName = ev && ev !== prog ? ev : /\bvs\.?\s/i.test(ownEp || "") ? ownEp : "";
  if (vsName) {
    const sides = vsName.split(/\s+vs\.?\s+/i);
    if (sides.length === 2) {
      const stop = /^(?:early|prelims?|main|card|night|part|day|show)$/i;
      const left = sides[0].split(/[:\s]+/).filter(Boolean).reverse();
      const right = sides[1].split(/\s+/).filter(Boolean);
      const take = (words) => { const o = []; for (const w of words) { if (/\d/.test(w) || stop.test(w) || !/^[A-Za-z][A-Za-z.'-]*$/.test(w) || o.length >= 2) break; o.push(w); } return o; };
      const a = take(left).reverse().join(" "), b = take(right).join(" ");
      if (a.length >= 4 && b.length >= 4) out.push(`${a} vs ${b} مترجم`, `${a} مترجم`, `${b} مترجم`);
      // surnames alone («Fury vs Joshua») — how a big fight is typed (INCIDENTS #1645)
      const sa = a.split(" ").pop(), sb = b.split(" ").pop();
      if (vsName === ownEp && sa.length >= 3 && sb.length >= 3 && (sa !== a || sb !== b)) out.push(`${sa} vs ${sb}`, `${sa} vs ${sb} ${p.y}`, `${sa} vs ${sb} مترجم`);
      else for (const n of [a, b]) if (n.length >= 4) out.push(`${n} مترجم`);
      // …and in Arabic letters from the names glossary («جوش ألكسندر ضد ستو غرايسون»): the Arabic search for the card had
      // no name of either fighter anywhere in the head (INCIDENTS #1191). Structured data only.
      const g = glossary(), arA = g[a], arB = g[b];
      // both sides or none: one surname alone may be someone else in the glossary («Hernandez»)
      if (arA && arB) out.push(`${arA} ضد ${arB}`, `${arA} ضد ${arB} مترجم`, `${arA} مترجم`, `${arB} مترجم`);
    }
  }
  // A numbered card («UFC Fight Night 293: Cortes Acosta vs Walker») is searched by its number without the fighters
  // («UFC Fight Night 293», «يو اف سي فايت نايت 293»): the 202 names had the full card and the dates but never the
  // program with its number (INCIDENTS #1178). Structured data only.
  if (ev && ev !== prog) {
    const numbered = ev.match(/^(.+?)\s+(\d{1,4})\s*:/);
    if (numbered && numbered[1].toLowerCase() === prog.toLowerCase()) {
      const n = numbered[2];
      const arBare = String(arName || "").replace(/^عرض\s+/, "").replace(/\s+(?:ال)?[اأ]خير$/, "").trim();
      const forms = [`${prog} ${n}`, `${prog} ${n} مترجم`];
      if (/[؀-ۿ]/.test(arBare) && !/\d/.test(arBare)) forms.push(`${arBare} ${n}`, `${arBare} ${n} مترجم`, `عرض ${arBare} ${n} مترجم`);
      for (const f of forms) if (!out.includes(f)) out.push(f);
    }
  }
  // …and a pre-show's own Arabic name after the main show's («تيلغيت برول»), the part that tells it from the main show (INCIDENTS #964)
  if (preShow && arName) {
    const mainAr = (aliases || []).map((a) => String(a || "").trim()).filter((a) => /^عرض\s/.test(a) && arName.startsWith(a + " ")).sort((a, b) => b.length - a.length)[0];
    const tailAr = mainAr ? arName.slice(mainAr.length).trim() : "";
    if (tailAr && /[؀-ۿ]/.test(tailAr)) out.push(tailAr, `${tailAr} مترجم`, `${tailAr} ${p.y}`, `عرض ${tailAr}`);
  }
  // The program's shorter English names (alias «ROH Wrestling» for «ROH Specials») carry the date too: «ROH Wrestling October 5 2026»
  // is how an English visitor looks for it — structured data only (INCIDENTS #512)
  const enAliases = ownAliases.map((a) => String(a || "").trim()).filter((a) => /^[A-Za-z][A-Za-z0-9'&:.! -]*$/.test(a) && !/\btv\b/i.test(a) && a.toLowerCase() !== prog.toLowerCase());
  for (const a of enAliases.slice(0, 2)) out.push(`${a} ${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}`);
  // The program's other Arabic spellings with the date («دبليو دبليو إي راو 5 أكتوبر 2026»), and the words visitors add to the
  // name of a show («تحميل عرض الرو»، «عرض الرو الاخير مترجم», «مشاهدة عرض الرو») — structured data only (INCIDENTS #472)
  const ar = ownAliases.map((a) => String(a || "").trim()).filter((a) => /[؀-ۿ]/.test(a) && !/\d|مترجم|الاخير|الأخير/.test(a));
  for (const a of ar.slice(0, 4)) out.push(`${a} ${p.d} ${AR_MONTHS[p.m - 1]} ${p.y}`);
  // …the month as most visitors type it, without the hamza («30 اكتوبر 2026», not «30 أكتوبر 2026»), and with «مترجم» after the
  // written date («دبليو دبليو إي راو 2 نوفمبر 2026 مترجم») — Search Console, positions 3-4 for the 02.11 RAW and 30.10 SmackDown
  // (INCIDENTS #1053). Structured data only.
  const monthPlain = AR_MONTHS[p.m - 1].replace(/[أإآ]/g, "ا");
  for (const a of ar.slice(0, 4)) {
    if (monthPlain !== AR_MONTHS[p.m - 1]) out.push(`${a} ${p.d} ${monthPlain} ${p.y}`);
    out.push(`${a} ${p.d} ${monthPlain} ${p.y} مترجم`);
  }
  // …and with the dotted / slashed date («دبليو دبليو إي راو 19.10.2026», «الرو 19/10/2026»), how a visitor copies the date from the schedule (rank 9.5 in Search Console for «دبليو دبليو إي راو 19 أكتوبر 2026»). Structured data only.
  for (const a of ar.slice(0, 4)) out.push(`${a} ${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}`, `${a} ${p.d}/${p.m}/${p.y}`);
  if (isShow) {
    // a program without a «عرض …» alias (a nostalgia special) leads with its own Arabic name
    const lead = ar.find((a) => /^عرض\s/.test(a)) || (/^عرض\s/.test(arName) ? arName : "");
    if (lead) {
      out.push(`${lead} مترجم`, `تحميل ${lead}`, `مشاهدة ${lead}`, `مشاهده ${lead}`);
      // an archive episode (nostalgia) is never «the latest»
      if (!archive) out.push(`${lead} الاخير مترجم`, `${lead} الأخير مترجم كامل`, `${lead} الاخير مترجم كامل`, `${lead} مترجم كامل`, `${lead} الاخير كامل`, `مشاهدة ${lead} الاخير مترجم`, `مشاهدة ${lead} الاخير مترجم كامل`, `اخر ${lead}`, `${lead} الاخير`, `${lead} الأخير`, `${lead} كامل`, `تحميل ${lead} الاخير مترجم`, `اخر ${lead} مترجم`, `${lead} الأخير ${p.y}`);
      // A yearly show (Money in the Bank 2026) is searched with its year after every one of those words, and with the
      // program's English name too («تحميل عرض money in the bank 2026») — structured data only (INCIDENTS #503)
      // The year may be only in the title's brackets («WWE Money in the Bank (2026)») while the headline carries the date (INCIDENTS #517)
      const yr = (`${base} ${archive ? title || "" : ""}`.replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").match(/\b((?:19|20)\d\d)\b/) || String(title || "").match(/\(((?:19|20)\d\d)\)/) || [])[1];
      if (yr) {
        const names = [lead.replace(new RegExp(`\\s*${yr}$`), "")];
        const en = (preShow ? evName : prog).replace(/^WWE\s+/i, "");
        if (/^[A-Za-z]/.test(en)) names.push(`عرض ${en}`);
        for (const n of names) {
          out.push(`${n} ${yr}`, `${n} ${yr} مترجم`, `${n} ${yr} كامل`, `تحميل ${n} ${yr}`, `مشاهدة ${n} ${yr}`, `مشاهده ${n} ${yr}`);
          // «موعد عرض موني ان ذا بانك 2026» — the date people ask for a yearly show (rank 8.7 in Search Console, INCIDENTS #715); structured data only
          out.push(`موعد ${n} ${yr}`, `موعد ${n} ${yr} مترجم`);
          // …and «مباشر» («عرض موني ان ذا بانك 2026 مباشر»), still outside the first 3 in Search Console (INCIDENTS #785); structured data only
          out.push(`${n} ${yr} مباشر`, `مشاهدة ${n} ${yr} مباشر`);
        }
        // …and the Arabic name without «عرض» («موني ان ذا بانك 2026», «موني ان ذا بانك 2026 مترجم») and with WWE in front (INCIDENTS #626)
        const bareName = lead.replace(/^عرض\s+/, "").replace(new RegExp(`\\s*${yr}$`), "");
        out.push(`${bareName} ${yr}`, `${bareName} ${yr} مترجم`, `${bareName} ${yr} كامل`, `مشاهدة ${bareName} ${yr}`, `تحميل ${bareName} ${yr}`, `عرض ${bareName} ${yr} كامل مترجم`);
        // «موعد موني ان ذا بانك 2026» (without «عرض») — still outside the first 3 in Search Console (INCIDENTS #871); structured data only
        out.push(`موعد ${bareName} ${yr}`, `موعد ${bareName} ${yr} مترجم`);
        // «wwe …» only for a WWE program: «wwe AEW WrestleDream 2026 مترجم» named an AEW show as WWE (INCIDENTS #690)
        if (/^[A-Za-z]/.test(en)) out.push(...(/^WWE\s/i.test(prog) ? [`wwe ${en} ${yr} مترجم`] : []), `${en} ${yr}`);
        // …and without the year, which many visitors leave out («تحميل عرض money in the bank»)
        if (/^[A-Za-z]/.test(en)) out.push(`${en} ${yr} مترجم`, `${en} ${yr} تحميل`, `تحميل عرض ${en}`, `مشاهدة عرض ${en}`, `عرض ${en} مترجم`);
        // English searches with the English intent words land on the Arabic page since the English edition left (2026-11-22):
        // «aew full gear 2026 watch online» (11.6), «wwe crown jewel 2026 full show download» (19.5) in Search Console carried
        // only the bare name (INCIDENTS #1542). Structured data only.
        const enFull = preShow ? evName : prog;
        if (!archive && /^[A-Za-z]/.test(enFull)) out.push(`${enFull} ${yr} watch online`, `${enFull} ${yr} full show`, `${enFull} ${yr} full show download`, `${enFull} ${yr} download`);
        // «aew مترجم» — a yearly show is also searched by its federation alone (7.5 in Search Console for AEW WrestleDream, INCIDENTS #776). Structured data only.
        // …never on a pre-show: «aew مترجم» is the main show's query (INCIDENTS #964)
        if (!archive && !preShow) out.push(...federationForms(prog));
        // …and the category people type with no show in mind («تحميل عروض مصارعة», «عروض المصارعة الحرة مترجم»), and the part of a
        // sub-event's name after the show («tailgate مترجم» for «AEW WrestleDream Tailgate Brawl») — Search Console (INCIDENTS #800).
        // Structured data only.
        if (!archive) {
          out.push("تحميل عروض مصارعة", "تحميل عروض المصارعة", "عروض المصارعة الحرة مترجم", "عروض مصارعة مترجمة", "عروض المصارعة مترجم");
          // «عروض المصارعة الحرة مترجمة» (10.0) and «مشاهدة عروض المصارعة مترجمة» (68.0) for NXT Halloween Havoc in Search Console: the feminine
          // and «مشاهدة» spellings of the category were only on weekly episodes, not on yearly shows/specials (INCIDENTS #1117). Structured data only.
          out.push("عروض المصارعة الحرة مترجمة", "مشاهدة عروض المصارعة مترجمة", "مشاهدة عروض المصارعة الحرة", "مصارعة حرة مترجم");
          // «wwe مترجم» (4.1 in Search Console for the 02.11 RAW): the federation + «مترجم» with no program named — WWE shows only
          if (/^WWE\b/i.test(prog)) out.push("wwe مترجم", "wwe مترجم عربي", "عروض wwe مترجمة", "مشاهدة wwe مترجم");
          const full = String(title || "").replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
          const tail = (full.toLowerCase().startsWith(prog.toLowerCase()) ? full.slice(prog.length) : prog.split(/\s+/).slice(2).join(" ")).trim().split(/\s+/).filter(Boolean);
          // the first word alone only when it names something by itself («tailgate» of «Tailgate Brawl»), never a cut phrase:
          // «Dead مترجم» / «مشاهدة Dead» for «GCW Dead On Arrival» (INCIDENTS #1155)
          const cutPhrase = tail.length > 1 && /^(?:on|of|the|in|at|to|for|and|or|a|an|by|from|with|vs\.?|is|are|no|not|&)$/i.test(tail[1]);
          if (tail.length) for (const t of new Set([...(cutPhrase ? [] : [tail[0]]), tail.join(" ")])) if (/^[A-Za-z]{4,}/.test(t)) out.push(`${t} مترجم`, `${t} ${yr}`, `مشاهدة ${t}`);
        }
      } else if (!archive) {
        // A weekly episode (RAW, SmackDown…) is also searched without «عرض» or without «ال» («الرو الاخير», «رو مترجم»,
        // «عرض رو الاخير», «اخر عرض الرو») and by the English program name («wwe raw مترجم») — structured data only (INCIDENTS #508)
        const core = lead.replace(/^عرض\s+/, "");
        const bare = core.replace(/^ال(?=\S{2})/, "");
        const forms = [core, bare, `عرض ${bare}`];
        for (const f of new Set(forms)) out.push(`${f} الاخير`, `${f} مترجم`, `${f} الاخير مترجم`, `${f} الأخير مترجم كامل`);
        out.push(`${lead} الاخير`, `${lead} الأخير`, `${lead} مترجم عربي`, `${lead} الاخير كامل ومترجم`, `مشاهدة ${lead} الاخير مترجم`, `تحميل ${lead} الاخير`, `اخر ${bare}`,
          // «تحميل عرض الرو الاخير مترجم», «مشاهدة عرض الرو مترجم» — still in Search Console's problem list after the forms above
          `تحميل ${lead} الاخير مترجم`, `تحميل ${lead} مترجم`, `مشاهدة ${lead} مترجم`, `مشاهدة ${lead} الاخير`,
          // …with the hamza and «شاهد» («عرض سماك داون الأخير مترجم», «شاهد عرض الرو») — Search Console, INCIDENTS #759
          `${lead} الأخير مترجم`, `مشاهدة ${lead} الأخير مترجم`, `شاهد ${lead}`, `شاهد ${lead} مترجم`);
        // …with the year («عرض سماك داون الأخير 2026»), «الجديد» and «اون لاين» — still in Search Console's problem list (INCIDENTS #625)
        for (const f of new Set([core, bare, `عرض ${bare}`])) out.push(`${f} الاخير ${p.y}`, `${f} ${p.y} مترجم`, `${f} الجديد مترجم`, `${f} اون لاين`);
        out.push(`${lead} الاخير ${p.y}`, `${lead} ${p.y} مترجم`, `${lead} الجديد`, `${lead} اون لاين`, `${lead} الاخير اون لاين`, `${lead} الاخير مترجم ${p.y}`);
        // «عرض سماك داون الاخير اليوم» — 433 impressions at 4.7 in Search Console, answered by the home page only; the day word
        // belongs with the episode's own names too. Structured data only (INCIDENTS #870)
        out.push(`${lead} الاخير اليوم`, `${core} الاخير اليوم`, `عرض ${bare} الاخير اليوم`, `${lead} اليوم`);
        // Visitors spell NXT in many ways («ان اكس تي», «اكس ان تي», «ان اكس اكس», «nxt»): each one with «عرض … مترجم» (INCIDENTS #514).
        // Never the adult-site forms («اكس ان اكس», «اكس اكس ان»): those searches are not for NXT (INCIDENTS #923)
        if (/\bNXT\b/i.test(prog)) for (const v of ["ان اكس تي", "اكس ان تي", "ان اكس اكس", "ان ان اكس", "إن إكس تي", "NXT"]) out.push(`عرض ${v} مترجم`, `${v} مترجم`, `${v} الاخير مترجم`, `${v} ${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y} مترجم`);
        // …and NXT with the written/slashed date and «الاخير»/«مشاهدة» («ان اكس تي 4 نوفمبر 2026», «عرض ان اكس تي الاخير»): the NXT episodes sat at 30+ for
        // «عروض المصارعة الحرة» and generic queries because only the dotted date was carried (INCIDENTS #1115). Structured data only.
        if (/\bNXT\b/i.test(prog)) for (const v of ["ان اكس تي", "اكس ان تي", "NXT"]) out.push(`${v} ${p.d} ${AR_MONTHS[p.m - 1]} ${p.y}`, `${v} ${p.d}/${p.m}/${p.y}`, `عرض ${v} الاخير`, `مشاهدة عرض ${v} مترجم`, `تحميل عرض ${v}`);
        // …and the category people type when they have no program in mind («عروض المصارعة الحرة مترجم», INCIDENTS #550)
        out.push("عروض المصارعة الحرة مترجم", "عروض مصارعة حرة مترجمة");
        // …and its shorter spellings («عروض مصارعة مترجم», «عروض المصارعة مترجم»), still at 6–9 in Search Console (INCIDENTS #733)
        out.push("عروض مصارعة مترجم", "عروض المصارعة مترجم", "عروض المصارعة الاخيرة مترجم", "اخر عروض المصارعة مترجم");
        // …and without «مترجم» or with the ه spelling («عروض المصارعة» 7.3, «مصارعه مترجم» 10.7 in Search Console, INCIDENTS #769). Structured data only.
        // «الرو», «رو» and «عرض الرو» alone (positions 9.0–9.4 in Search Console for the 19.10 episode, INCIDENTS #778), and the name with the
        // dotted date. Structured data only.
        out.push(core, bare, lead, `${core} ${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}`, `${core} ${p.d}/${p.m}/${p.y}`, `${core} ${p.y}`);
        // «عروض المصارعة الحرة» (8.9) and «اخر عرض الرو» (7.1) in Search Console for the 19.10 episode — structured data only.
        out.push("عروض المصارعة الحرة", "عروض المصارعة الحرة الاخيرة", `اخر ${lead}`, `آخر ${lead}`, `اخر ${lead} مترجم`);
        // «عرض الرو كامل» (5.0), «عرض الرو الاخير مترجم نتفلكس» (10.1) in Search Console for the 12.10 episode: «كامل» without «مترجم»
        // and the Netflix spelling people add to WWE's weekly shows (INCIDENTS #801). Structured data only.
        for (const f of new Set([core, bare, lead])) out.push(`${f} كامل`, `${f} كامل مترجم`, `مشاهدة ${f} كامل`, `تحميل ${f} كامل`);
        if (/^WWE\b/i.test(prog)) out.push(`${lead} نتفلكس`, `${lead} مترجم نتفلكس`, `${lead} الاخير مترجم نتفلكس`, `${lead} الاخير نتفلكس`, `${lead} على نتفلكس`);
        out.push("عروض المصارعة", "عروض المصارعه مترجم", "مصارعه مترجم", "مصارعة مترجمة", "مصارعة مترجم");
        // «مصارعة حرة مترجم» (7.5–7.9 in Search Console for the 30.10 SmackDown and the 02.11 RAW) the category with
        // «حرة» and no «عروض» (INCIDENTS #1107). Structured data only.
        out.push("مصارعة حرة مترجم", "مصارعة حرة مترجمة", "مصارعة حرة", "مشاهدة مصارعة حرة مترجم");
        // «عروض المصارعة الحرة مترجمة» (6.4, 10 impressions for the 19.10 episode in Search Console) — the feminine spelling of the category, INCIDENTS #828.
        out.push("عروض المصارعة الحرة مترجمة", "مشاهدة عروض المصارعة الحرة", "تحميل عروض المصارعة الحرة");
        // «تحميل عروض المصارعة» without «الحرة» (51 on Evolve 04.11, 20.7 on NXT 04.11, 23.2 on SmackDown 30.10 in Search Console):
        // only the «الحرة» form was carried (INCIDENTS #1199, RAW and SmackDown #1221, NXT #1228). Structured data only.
        out.push("تحميل عروض المصارعة", "تحميل عروض المصارعة مترجم");
        // «تحميل المصارعة» (3 clicks, 54.7 for the 30.10 SmackDown in Search Console, INCIDENTS #999): the category with «تحميل/مشاهدة» and no «عروض». Structured data only.
        out.push("تحميل المصارعة", "تحميل مصارعة", "تحميل المصارعة مترجم", "مشاهدة المصارعة", "مشاهدة المصارعة مترجم");
        if (/^[A-Za-z]/.test(prog)) out.push(`${prog} مترجم`, `${prog} الاخير`, `${prog} الاخير مترجم`, `${prog} كامل مترجم`);
        // «عرض aew dynamite الأخير» — «عرض» in front of the English program name, still in Search Console's problem list (INCIDENTS #710)
        if (/^[A-Za-z]/.test(prog)) out.push(`عرض ${prog}`, `عرض ${prog} الاخير`, `عرض ${prog} مترجم`, `عرض ${prog} الاخير مترجم`);
        out.push(...federationForms(prog));
        // «مشاهدة عرض aew» (7.0), «عرض aew مترجم» (6.0) and «colision مترجم» (9.0) for the 31.10 Collision (Search Console, INCIDENTS #1090):
        // the federation with «عرض» + the words people add, and the program's name with the doubled letter people drop («Colision»).
        // Non-WWE weekly pages only (the WWE pages' head was changed in the last 24h, INCIDENTS #1079). Structured data only.
        if (!/^WWE\b/i.test(prog)) {
          const fedWord = (prog.match(/^([A-Z]{2,5})\s+\S/) || [])[1];
          for (const n of fedWord ? [fedWord, ...(FEDERATION_AR[fedWord] || [])] : []) out.push(`مشاهدة عرض ${n}`, `تحميل عرض ${n}`, `عرض ${n} كامل`, `عرض ${n} اون لاين`, `عرض ${n} الجديد`);
          const shortName = prog.replace(/^[A-Z]{2,5}\s+(?=[A-Za-z])/, "");
          const oneL = shortName.replace(/([a-z])\1/gi, "$1");
          if (oneL !== shortName && shortName.split(/\s+/).length <= 2 && /^[A-Za-z ]+$/.test(shortName)) out.push(oneL, `${oneL} مترجم`, `عرض ${oneL} مترجم`, `${oneL} الاخير مترجم`);
        }
        // «aew dynamite مشاهدة», «تحميل aew dynamite», «عرض aew dynamite 2026 مترجم» — the full English name with the words people add (INCIDENTS #754). Structured data only.
        if (/^[A-Za-z]/.test(prog)) out.push(`مشاهدة ${prog}`, `تحميل ${prog}`, `مشاهدة ${prog} مترجم`, `مشاهدة عرض ${prog}`, `تحميل عرض ${prog}`, `${prog} ${p.y} مترجم`, `عرض ${prog} ${p.y} مترجم`, `عرض ${prog} كامل مترجم`, `${prog} اون لاين`);
        // «smackdown مترجم», «raw مترجم» — the program's English name without the federation in front, still in Search Console's problem list (INCIDENTS #728)
        const shortProg = prog.replace(/^[A-Z]{2,5}\s+(?=[A-Za-z])/, "");
        // «Special» / «Special Events» alone («Special مترجم», «تحميل Special» on MLP Special pages) is no show's name: nobody
        // searches it, and it only dilutes the list (INCIDENTS #972)
        const genericShort = /^(?:specials?(?: events?)?|events?|shows?|live|tv|ppv|premium live events?)$/i.test(shortProg);
        if (shortProg !== prog && !genericShort && /^[A-Za-z]/.test(shortProg)) out.push(`${shortProg} مترجم`, `${shortProg} الاخير`, `${shortProg} الاخير مترجم`, `${shortProg} كامل مترجم`, `مشاهدة ${shortProg}`, `تحميل ${shortProg}`, `مشاهدة ${shortProg} مترجم`, `${shortProg} ${p.y} مترجم`);
        // «مشاهده عرض سماك داون الاخير كامل» and «عرض السماك داون الاخير» — still in Search Console's problem list for the 09.10 and 16.10 episodes (INCIDENTS #713)
        // «ملخص عرض سماك داون الاخير مترجم», «نتائج عرض سماك داون الاخير مترجم» — a weekly episode's page is also searched as its recap/results; still at 5–8 in Search Console (INCIDENTS #748). Structured data only.
        out.push(`ملخص ${lead} الاخير مترجم`, `نتائج ${lead} الاخير مترجم`, `ملخص ${lead} الاخير`, `نتائج ${lead} الاخير`, `نتائج ${lead} ${p.d} ${AR_MONTHS[p.m - 1]} ${p.y}`);
        out.push(`مشاهده ${lead} الاخير كامل`, `مشاهدة ${lead} الاخير كامل`, `${lead} الاخير كامل مترجم`, `عرض ال${bare} الاخير`, `عرض ال${bare} الاخير مترجم`);
        // «عرض ماين ايفنت 2026 مترجم», «عرض الرو الاخير 2026 مترجم» — the Arabic name with the year, the way people search a weekly program; Main Event/Dynamite/NXT were at 9–12 in Search Console (INCIDENTS #810). Structured data only.
        out.push(`${lead} ${p.y} مترجم`, `${lead} الاخير ${p.y}`, `${lead} الاخير ${p.y} مترجم`, `اخر ${lead} ${p.y}`);
      }
    }
    // The program's name in Arabic letters with the federation's («دبليو دبليو إي موني إن ذا بانك»)
    const plain = ar.find((a) => !/^عرض\s/.test(a) && !/دبليو/.test(a));
    if (plain && /^WWE\b/i.test(prog)) out.push(`دبليو دبليو إي ${plain}`);  }
  // Visitors write «ان» as «إن» and «الاخير» as «الأخير» («دبليو دبليو إي موني إن ذا بانك», «عرض سماك داون الأخير مترجم»): the
  // same names with the hamza, structured data only (INCIDENTS #535)
  for (const f of [...out]) {
    if (!/[؀-ۿ]/.test(f)) continue;
    const h = f.replace(/(^|\s)ان(?=\s)/g, "$1إن").replace(/(^|\s)الاخير(?=\s|$)/g, "$1الأخير").replace(/(^|\s)اخر(?=\s)/g, "$1آخر");
    if (h !== f) out.push(h);
  }
  if (!isShow) {
    // A recap is searched as «ملخص …», «نتائج …» and «<English name> highlights/results», with the year for a yearly show
    // («ملخص موني ان ذا بانك 2026», «money in the bank 2026 highlights») — structured data only (INCIDENTS #515)
    const core = arName.replace(/^ملخص\s+/, "").replace(/^عرض\s+/, "");
    const yrRaw = (`${String(title || "").replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ")}`.match(/\b((?:19|20)\d\d)\b/) || [])[1];
    const names = [core, core.replace(/^ال(?=\S{2})/, "")].map((n) => (yrRaw ? n.replace(new RegExp(`\\s*${yrRaw}$`), "") : n)).filter(Boolean);
    for (const n of new Set(names)) {
      out.push(`ملخص ${n}`, `ملخص ${n} مترجم`, `نتائج ${n}`, `ملخص ${n} ${p.d} ${AR_MONTHS[p.m - 1]} ${p.y}`);
      if (yrRaw) out.push(`ملخص ${n} ${yrRaw}`, `ملخص ${n} ${yrRaw} مترجم`, `ملخص عرض ${n} ${yrRaw}`, `نتائج ${n} ${yrRaw}`);
      // …and the words that go with it («مشاهدة ملخص عرض موني ان ذا بانك 2026», «ملخص عرض … 2026 مترجم كامل»), structured data only (INCIDENTS #621)
      out.push(`مشاهدة ملخص ${n}`, `تحميل ملخص ${n}`, `ملخص ${n} كامل مترجم`, `ملخص عرض ${n} مترجم`);
      // A weekly program's recap is searched as «the latest»: «ملخص الرو الاخير», «اخر ملخص عرض الرو» (INCIDENTS #719)
      if (!yrRaw) out.push(`ملخص ${n} الاخير`, `ملخص ${n} الاخير مترجم`, `اخر ملخص ${n}`, `ملخص عرض ${n} الاخير`);
      if (yrRaw) out.push(`ملخص عرض ${n} ${yrRaw} مترجم`, `مشاهدة ملخص ${n} ${yrRaw}`, `تحميل ملخص ${n} ${yrRaw}`, `ملخص ${n} ${yrRaw} كامل مترجم`);
    }
    const en = prog.replace(/\s*highlights?\s*$/i, "").trim();
    if (/^[A-Za-z]/.test(en)) {
      const y = yrRaw || p.y;
      out.push(`${en} ${y} highlights`, `${en} ${y} results`, `${en} ${y} مترجم`, `${en} highlights ${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}`);
      if (/^WWE\s/i.test(en)) out.push(`${en.replace(/^WWE\s+/i, "")} ${y} highlights`);
      // A yearly show's recap is also found by the show's own words («عرض موني ان ذا بانك 2026 مترجم», «money in the bank 2026 مترجم»,
      // «تحميل عرض money in the bank 2026») — it sat at 6–14 for them in Search Console (INCIDENTS #641). Structured data only.
      if (yrRaw) {
        const enBare = en.replace(/^WWE\s+/i, "");
        for (const n of new Set(names)) out.push(`عرض ${n} ${yrRaw}`, `عرض ${n} ${yrRaw} مترجم`);
        out.push(`${enBare} ${yrRaw} مترجم`, `عرض ${enBare} ${yrRaw}`, `تحميل عرض ${enBare} ${yrRaw}`);
        // …and with «مشاهدة / تحميل» in front of the Arabic name («مشاهدة عرض موني ان ذا بانك 2026», rank 4–9 for the library and recap pages in Search Console, INCIDENTS #796). Structured data only.
        for (const n of new Set(names)) out.push(`مشاهدة عرض ${n} ${yrRaw}`, `تحميل عرض ${n} ${yrRaw}`, `مشاهدة عرض ${n} ${yrRaw} مترجم`, `${n} ${yrRaw} مترجم`);
        out.push(`مشاهدة عرض ${enBare}`, `${enBare} ${yrRaw} تحميل`, `${enBare} ${yrRaw} كامل مترجم`);
      }
      out.push(`${en} ${y} full show highlights`, `${en} ${y} highlights مترجم`);
    }
  }
  // The page's names (the program's aliases) are already in the structured data: a form that repeats one is dropped, so the list has no duplicates (INCIDENTS #704)
  const have = new Set(ownAliases.map((a) => String(a || "").trim()));
  // Only the program's newest episode is «the latest»: every older episode's alternateName also claimed «الرو الاخير» and
  // «اخر عرض الرو», so a dozen pages competed for the same query and the newest one sat at 8.3 for «عرض الرو الاخير» while
  // the 19.10 page answered it (Search Console, 2026-10-28). Head only: the claim stays on the page that really is the latest.
  let forms = isShow && !archive && !isLatest ? out.filter((f) => !LATEST_CLAIM.test(f)) : out;
  // An MMA card is not wrestling: the UFC Fight Night 293 page carried «مصارعة حرة», «مصارعه مترجم» and «عروض المصارعة الحرة»
  // from the weekly-episode forms while its description already says «نزالات الفنون القتالية المختلطة MMA» (INCIDENTS #1205).
  // MMA programs drop every wrestling category form and name their own category instead. Structured data only.
  if (MMA_PROGRAM.test(filed)) forms = [...forms.filter((f) => !/مصارع/.test(f)), "نزالات الفنون القتالية المختلطة مترجمة", "نزالات MMA مترجمة"];
  return withSpellingVariants([...new Set(forms)]).filter((f) => !have.has(f));
}

/**
 * Visitors also write the program names joined or with the other vowel spelling: «عرض سماكداون الاخير مترجم» (the library page
 * was at 8.6 for it), «عرض الراو مترجم». Every Arabic form that carries the usual spelling gets the other one too — structured
 * data only, nothing visible (INCIDENTS #628).
 */
function withSpellingVariants(forms) {
  const out = [...forms];
  for (const f of forms) {
    if (!/[؀-ۿ]/.test(f)) continue;
    const j = f.replace(/سماك داون/g, "سماكداون");
    if (j !== f) out.push(j);
    const r = f.replace(/(^|\s)(ال)?رو(?=\s|$)/g, "$1$2راو");
    if (r !== f) out.push(r);
    // «عرض مونى ان ذا بانك … كامل مترجم» — Money in the Bank written with a final alef maqsura, a query Search Console showed at rank 3.5 (INCIDENTS #734)
    const mo = f.replace(/(^|\s)موني(?=\s)/g, "$1مونى");
    if (mo !== f) out.push(mo);
    // «عرض ماين ايفنت الاخير» / «مين ايفنت» and «ايفلوف» — the other common ways to write Main Event and Evolve (INCIDENTS #735)
    const me = f.replace(/ما?ين ايفنت/g, (m) => (m.startsWith("ما") ? "مين ايفنت" : "ماين ايفنت"));
    if (me !== f) out.push(me);
    const ev = f.replace(/ايفولف/g, "ايفلوف");
    if (ev !== f) out.push(ev);
  }
  return [...new Set(out)];
}

// Visitors name a weekly program by its federation alone («عرض aew الاخير», «تي إن إيه»): the federation in Latin letters and
// in the Arabic letters people type it with, plus the words that go with a show — structured data only (INCIDENTS #642).
const FEDERATION_AR = {
  WWE: ["دبليو دبليو اي", "دبليو دبليو إي"],
  AEW: ["ايه اي دبليو", "إيه إي دبليو"],
  TNA: ["تي ان ايه", "تي إن إيه"],
  ROH: ["ار او اتش", "آر أو إتش"],
  NJPW: ["نيو جابان", "نيو جاپان"],
  NWA: ["ان دبليو ايه", "إن دبليو إيه"],
  MLW: ["ام ال دبليو", "إم إل دبليو"],
};
function federationForms(programName) {
  const parts = String(programName || "").trim().split(/\s+/);
  const fed = parts.length >= 2 && /^[A-Z]{2,5}$/.test(parts[0]) ? parts[0] : "";
  if (!fed) return [];
  const names = [fed, ...(FEDERATION_AR[fed] || [])];
  const out = [];
  for (const n of names) out.push(`عرض ${n} الاخير`, `عرض ${n} الأخير مترجم`, `عرض ${n} مترجم`, `${n} مترجم`, `عروض ${n} مترجم`, `${n} مترجم كامل`,
    // «wwe مشاهدة», «تحميل wwe» — the federation with the words people add (4.9–8.3 in Search Console, INCIDENTS #818). Structured data only.
    `${n} مشاهدة`, `مشاهدة ${n}`, `${n} تحميل`, `تحميل ${n}`, `${n} مشاهدة مترجم`);
  for (const n of names.slice(1)) out.push(n, `عرض ${n}`);
  // «مشاهدة عروض aew» 9.3 and «عرض aew مترجم» 7.0 for AEW Dynamite Blood & Guts 04-11 in Search Console: the plural «watch
  // <federation> shows» form was missing for every federation (the singular «مشاهدة عرض AEW» was there). The acronym only,
  // no Arabic spellings, to keep the list short. Structured data only (INCIDENTS #1202)
  out.push(`مشاهدة عروض ${fed}`, `عروض ${fed} مترجمة`, `تحميل عروض ${fed}`);
  return out;
}

/**
 * How visitors write a program's library page («مشاهدة عرض موني ان ذا بانك 2026», «تحميل عرض money in the bank»,
 * «wwe money in the bank 2026 مترجم», «دبليو دبليو إي موني إن ذا بانك»): the VideoObject-style extra names of the
 * TVSeries in the CollectionPage's structured data, nothing visible (INCIDENTS #503).
 */
function libraryNameForms({ arName, name, aliases = [], year, count = 0, latest = null }) {
  const ar = String(arName || "").trim();
  const en = String(name || "").trim();
  const yr = /^20\d\d$/.test(String(year || "")) ? String(year) : "";
  const out = [];
  const enShort = en.replace(/^WWE\s+/i, "");
  const arPlain = (aliases || []).map((a) => String(a || "").trim()).find((a) => /[؀-ۿ]/.test(a) && !/^عرض\s/.test(a) && !/دبليو|\d|مترجم/.test(a));
  for (const n of [ar, /^[A-Za-z]/.test(enShort) ? `عرض ${enShort}` : ""].filter(Boolean)) {
    out.push(`مشاهدة ${n}`, `مشاهده ${n}`, `تحميل ${n}`, `${n} كامل`);
    // a weekly program (RAW, SmackDown, Dynamite…) is searched as «عرض الرو الاخير مترجم», «اخر عرض الرو», «تحميل عرض الرو الاخير» (INCIDENTS #505)
    if (count >= 4) out.push(`${n} مترجم`, `${n} الاخير`, `${n} الأخير`, `${n} الاخير مترجم`, `${n} الأخير مترجم`, `${n} الاخير مترجم عربي`, `${n} الاخير كامل ومترجم`, `${n} الأخير مترجم كامل`, `${n} الاخير مترجم كامل`, `${n} مترجم كامل`, `${n} الاخير كامل`, `مشاهدة ${n} الاخير مترجم كامل`, `اخر ${n}`, `تحميل ${n} الاخير`, `مشاهدة ${n} الاخير مترجم`);
    if (yr) out.push(`${n} ${yr}`, `${n} ${yr} مترجم`, `${n} ${yr} كامل`, `مشاهدة ${n} ${yr}`, `مشاهده ${n} ${yr}`, `تحميل ${n} ${yr}`, `مشاهدة ${n} ${yr} مترجم`, `تحميل ${n} ${yr} مترجم`, `${n} ${yr} كامل مترجم`);
  }
  // A yearly program's library page is also searched with the year first and the verb last («money in the bank 2026 تحميل», «عرض موني ان ذا بانك 2026 اون لاين»)
  // — still at 4–14 in Search Console (INCIDENTS #753). Structured data only.
  if (yr) for (const n of [ar, /^[A-Za-z]/.test(enShort) ? `عرض ${enShort}` : "", /^[A-Za-z]/.test(enShort) ? enShort : ""].filter(Boolean)) out.push(`${n} ${yr} تحميل`, `${n} ${yr} مشاهدة`, `${n} ${yr} اون لاين`, `${n} ${yr} مترجم اون لاين`);
  // …and the Arabic name without «عرض» («موني ان ذا بانك 2026», «موني ان ذا بانك 2026 مترجم») (INCIDENTS #626)
  const arBare = ar.replace(/^عرض\s+/, "");
  if (yr && arBare && arBare !== ar) out.push(`${arBare} ${yr}`, `${arBare} ${yr} مترجم`, `${arBare} ${yr} كامل`, `مشاهدة ${arBare} ${yr}`, `تحميل ${arBare} ${yr}`);
  if (en && /^[A-Za-z]/.test(en)) {
    out.push(`${en} مترجم`, `مشاهدة عرض ${en}`, `تحميل عرض ${en}`, ...(yr ? [`${en} ${yr} مترجم`, `${en} ${yr} تحميل`, `تحميل عرض ${en} ${yr}`, `مشاهدة عرض ${en} ${yr}`, `${en} ${yr} full show`] : []));
  }
  // A weekly program's page answers «عرض دايناميت 7/10/2026» and «AEW Dynamite October 7 2026» for its newest episode (INCIDENTS #515)
  const lp = count >= 4 ? partsOf(latest, "") : null;
  if (lp) {
    for (const n of [ar, /^[A-Za-z]/.test(enShort) ? `عرض ${enShort}` : ""].filter(Boolean)) out.push(`${n} ${lp.d}/${lp.m}/${lp.y}`, `${n} ${lp.d} ${AR_MONTHS[lp.m - 1]} ${lp.y}`, `${n} ${String(lp.d).padStart(2, "0")}.${String(lp.m).padStart(2, "0")}.${lp.y} مترجم`);
    if (/^[A-Za-z]/.test(en)) out.push(`${en} ${EN_MONTHS[lp.m - 1]} ${lp.d} ${lp.y}`, `${en} ${lp.m}/${lp.d}/${lp.y}`, `${en} ${EN_MONTHS[lp.m - 1]} ${lp.d} ${lp.y} مترجم`);
  }
  if (count >= 4) out.push(...federationForms(en));
  if (arPlain && /^WWE\b/i.test(en)) out.push(`دبليو دبليو إي ${arPlain}`, ...(yr ? [`دبليو دبليو إي ${arPlain} ${yr}`] : []));
  // a name that already ends with the year («NJPW King Of Pro Wrestling 2026») must not get it twice
  return withSpellingVariants([...new Set(out.map((f) => f.replace(/\b(20\d\d) \1\b/g, "$1")))]);
}

/**
 * A yearly program's library section (fewer than 4 shows) whose newest show has its own page keeps the program's names
 * («عرض كراون جول», «كراون جويل», «WWE Crown Jewel مترجم») and leaves the watch/download/«latest» forms («مشاهدة عرض كراون
 * جول», «تحميل عرض كراون جول», «اخر عرض كراون جول», «عرض كراون جول الاخير») to that show page — both pages claimed them
 * and Google split the searches between them (INCIDENTS #1332). Structured data only.
 */
const INTENT_FORM = /^(?:مشاهدة|مشاهده|تحميل|اخر|آخر)\s|\s(?:الاخير|الأخير)(?:\s|$)|\s(?:full show|اون لاين|أونلاين)$/i;
function leaveIntentToShow(list, active) {
  const arr = Array.isArray(list) ? list : [];
  return active ? arr.filter((n) => !INTENT_FORM.test(String(n || "").trim())) : arr;
}

/**
 * The program's names a page may claim in its structured data. A special filed under a weekly program («CMLL Dia De
 * Muertos Puebla» under «CMLL Lunes Clasico») keeps only the names its own headline already carries (the federation's
 * brand), never the weekly program's own names — otherwise the page tells Google it is that program (INCIDENTS #934).
 */
/**
 * An older episode's page keeps the program's names without the ones that claim «the latest» («الرو الاخير»، «عرض الرو
 * الاخير مترجم نتفلكس»، «اخر عرض الرو»). showNameForms already dropped its own such forms (2026-10-28), but the program's
 * aliases went in as they are, so the 19.10 RAW page still claimed them and sat at 4.5 for «عرض الرو الاخير مترجم» while the
 * 26.10 page sat at 5.9 for «عرض الرو الاخير» (Search Console, INCIDENTS #968). Structured data only.
 */
function dropLatestClaims(names, isLatest = true) {
  return isLatest === false ? (names || []).filter((n) => !LATEST_CLAIM.test(String(n || "").trim())) : names || [];
}

function showAliasesFor({ headline, title, programName, aliases = [] }) {
  const filed = String(programName || "").trim().replace(/^(\S+)\s+\1(?=\s)/i, "$1");
  const evName = englishEventName(title, filed);
  const norm = (x) => String(x || "").toLowerCase().replace(/\b(?:19|20)\d\d\b/g, " ").replace(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ")
    .replace(/\b(?:highlights|results|recap)\b/g, " ").replace(/[^a-z0-9\u0600-\u06FF ]+/g, " ").replace(/\s+/g, " ").trim();
  const nEv = norm(evName), nFiled = norm(filed);
  // a pre-show keeps only the main show's names its own name carries («عرض ريسل دريم», «AEW WrestleDream»), INCIDENTS #964
  if (!nEv || !nFiled || nEv === nFiled || (nEv.startsWith(nFiled + " ") && !isPreShow(evName, filed))) return aliases;
  if (isThemedEpisode(evName, filed)) return aliases;
  const own = String(headline || "") + " " + String(title || "");
  return (aliases || []).filter((a) => {
    const name = String(a || "").trim();
    if (!name) return false;
    // the page's own name already says it (the federation's brand: «CMLL», «سي ام ال ال»), never another program's name
    return own.includes(name);
  });
}

/** Each name once (case and spacing ignored): the tags first, then at most `max` names not already among them.
 *  `datedFirst`: an episode's names carrying its date go before the program's generic ones — they are what tells one
 *  episode from the next, and the 14 slots were all taken by the program's spellings. */
/** The tags the head shows search engines (keywords meta, article:tag, structured-data keywords): never the site's own
 *  federation code «INDIE» (INCIDENTS #1168). A single tag written as a string is a list of one. */
function headTags(tags) {
  const list = Array.isArray(tags) ? tags : (tags ? [tags] : []);
  return list.filter((t) => String(t || "").trim().toUpperCase() !== "INDIE").map((t) => (typeof t === "string" ? officialCase(t) : t));
}

function keywordList(tags, names, max = 14, datedFirst = false) {
  const seen = new Set();
  const once = (list) => (list || []).map((n) => String(n || "").replace(/\s+/g, " ").trim()).filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));
  const tagList = once(tags);
  let rest = once(names);
  if (datedFirst) {
    // about half the slots for the dated names, the rest still for the program's own names («AEW WrestleDream مترجم»)
    // A yearly event is searched by its year: «عرض كراون جول 2026» (8.6, 216 impressions) and «كراون جول 2026» (11.8) were
    // not among the Crown Jewel page's keywords, whose dated half held only day-and-month forms (INCIDENTS #1226). Up to four
    // names that end on the year come first. Only yearly events carry «عرض X 2026 كامل»; a weekly episode's list does not change.
    const isYearly = rest.some((n) => /^عرض .+ 20\d\d كامل$/.test(n));
    const isDated = (n) => /(?<!\d)\d{1,2}[ ./-]/.test(n);
    const bareYear = !isYearly ? [] : rest.filter((n) => !isDated(n) && /(?<!\d)20\d\d$/.test(n) && !/الأخير|الاخير|^(?:مشاهد|تحميل|موعد|اخر|آخر)/.test(n)).slice(0, 4);
    const dated = rest.filter((n) => !bareYear.includes(n) && /\d{1,2}[ ./-]/.test(n)), half = Math.ceil(max / 2);
    let plain = rest.filter((n) => !bareYear.includes(n) && !/\d{1,2}[ ./-]/.test(n)), plainBare = [];
    // A weekly episode's few plain slots went to bare spellings («دبليو دبليو اي رو», «راو»), while the forms people search
    // in Search Console — «عرض الرو مترجم» (5.0), «عرض الرو الاخير» (5.4), «تحميل عرض الرو» (3.8), «عرض الرو كامل» (4.5) —
    // never reached the article's keywords (RAW 09.11.2026, INCIDENTS #1246). After the program's own name, the forms that
    // carry a search word come first; the rest keep their order. Yearly events keep their list (#1226). Head only.
    if (!isYearly && plain.length > 1) {
      const intent = (n) => /(?:^|\s)(?:مترجم|كامل|تحميل|مشاهدة|الاخير|الأخير|اخر|آخر)(?=\s|$)/.test(n);
      // the full query shape («عرض الرو مترجم», «تحميل عرض الرو»), shortest first, before the short ones («الرو مترجم», «raw مترجم»)
      const full = (n) => intent(n) && /(?:^|\s)عرض\s/.test(n);
      // Among the full forms, the program's own name first («عرض الرو الاخير», «تحميل عرض الرو» before «عرض WWE الاخير»), then by
      // search word — «الاخير» before «مترجم», «تحميل», «كامل», «اخر» — then shortest: shortest alone filled the slots with «اخر/آخر عرض
      // الرو» and «عرض WWE مترجم» and left out «عرض الرو الاخير» (5.5) and «تحميل عرض الرو» (4.5) of RAW 16.11 (INCIDENTS #1395). Head only.
      // «عرض الرو الاخير 2026» (4.0–4.7, 27 impressions on RAW 16.11) and «عرض سماك داون الأخير 2026» (3.2–8.6) are their own
      // search, never in the 14 keywords: the year was stripped and the form counted as «الاخير» (INCIDENTS #1529). Head only.
      // «عرض الرو الاخير مترجم» — the search with the most clicks after the site's name (219 clicks, 557 impressions in 28 days)
      // and 4.7 on RAW 23.11, «عرض سماك داون الاخير مترجم» 3.9 on SmackDown 20.11 — counted as one more «الاخير» form and never
      // reached the 14 keywords. «الاخير مترجم» is its own search word (INCIDENTS #1562). Head only.
      const lead = plain[0], word = (n) => { if (/(?:^|\s)ال[اأ]خير\s+20\d\d$/.test(n)) return 0.5; if (/(?:^|\s)ال[اأ]خير\s+مترجم$/.test(n)) return 0.7; const i = [/(?:^|\s)ال[اأ]خير(?=\s|$)/, /مترجم/, /^تحميل\s/, /كامل/, /^(?:اخر|آخر)\s/, /^مشاهدة\s/].findIndex((r) => r.test(n)); return i < 0 ? 9 : i; };
      // a recap's words («ملخص عرض الرو الاخير») belong to the recap, never ahead on the show (#981)
      const rank = (n) => [/ملخص|نتائج|highlights|results/i.test(n) ? 2 : n.includes(lead) ? 0 : 1, word(n), n.length];
      const byRank = (x, y) => { const a = rank(x), b = rank(y); return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; };
      const sorted = plain.slice(1).filter(full).sort(byRank);
      // one form per search word first, and the hamza spellings count as one («عرض الرو الأخير» = «عرض الرو الاخير»), so the
      // slots hold «الاخير», «مترجم», «تحميل», «كامل», «اخر» rather than six spellings of «الاخير»
      const flat = (n) => n.replace(/[أإآ]/g, "ا").replace(/\s+20\d\d$/, ""), seenW = new Set(), seenF = new Set(), first = [];
      for (const n of sorted) { const w = rank(n)[0] * 10 + word(n); if (rank(n)[0] < 2 && !seenW.has(w) && (word(n) === 0.5 || !seenF.has(flat(n)))) { seenW.add(w); seenF.add(flat(n)); first.push(n); } }
      const late = (n) => (rank(n)[0] === 2 ? 2 : seenF.has(flat(n)) ? 1 : 0);
      const second = sorted.filter((n) => !first.includes(n)).sort((x, y) => late(x) - late(y));
      // the bare spellings («راو», «رو») go after the remaining day forms, never ahead of them (INCIDENTS #1529)
      plainBare = plain.slice(1).filter((n) => !intent(n));
      plain = [plain[0], ...first, ...second, ...plain.slice(1).filter((n) => intent(n) && !full(n))];
    }
    // A weekly episode is searched by its search words, not its day: in Search Console the day forms («عرض الرو 19 أكتوبر 2026
    // مترجم») got a few impressions while «مشاهدة عرض الرو» (3.2) and «عرض الرو الاخير 2026» never fit. Four day forms for a
    // weekly episode (the date stays in its title and description); yearly events keep half (#1226). INCIDENTS #1529. Head only.
    const dayForms = isYearly ? Math.max(half - bareYear.length, 2) : Math.min(Math.max(half - bareYear.length, 2), 4);
    rest = [...bareYear, ...dated.slice(0, dayForms), ...plain, ...dated.slice(dayForms), ...plainBare];
    // «wwe مترجم» (6.7 on SmackDown 20.11, 6.9 on RAW 16.11) and «عرض aew مترجم» (8.0 on Dynamite 18.11) were in the
    // pages' alternateName but never among the 14 keywords: the program's own forms filled every slot. The promotion's
    // «مترجم» form keeps the last slot (INCIDENTS #1498). Head only.
    const promo = rest.findIndex((n) => /^(?:عرض\s+)?(?:WWE|AEW|TNA|NJPW|ROH)\s+مترجم$/i.test(n));
    if (max >= 12 && promo >= max) rest.splice(max - 1, 0, rest.splice(promo, 1)[0]);
  }
  return [...tagList, ...rest.slice(0, max)];
}

/**
 * A recap's video is the recap, not the full show: its VideoObject carried the program's names word for word like the
 * show page — «عرض سماك داون الاخير مترجم كامل», «عرض سماك داون مترجم», «WWE Smackdown October 23 2026» — so the
 * recap (/recaps/wwe-smackdown-highlights-23-10-2026/, 255 impressions) competed with the show page that those queries
 * belong to (still at 4–7 in Search Console). The recap keeps only names that say recap (ملخص/نتائج/highlights/results);
 * the program's own names stay on its `about` TVSeries. Structured data only (INCIDENTS #981).
 */
function recapOnlyNames(names) {
  return (names || []).filter((n) => /(?:^|[\s(])(?:ملخص|نتائج|اخر ملخص)(?=\s|$)|\b(?:highlights|results|recap)\b/i.test(String(n)));
}

/**
 * «باور ستراجيل ~ سوبر جونيور تاج ليج»: a «~» from the show's title is no one's search, yet ~60 structured-data names and
 * keywords of the NJPW Power Struggle pages carried it. Every name list this file hands the head is cleaned: the tilde
 * becomes a space and the names are kept once. Head/structured data only — the visible headline keeps its «~» (INCIDENTS #1163).
 */
/**
 * The studio files SmackDown as «WWE Smackdown» (14 shows): the head title, description and structured data of every
 * SmackDown page wrote the program in a casing WWE never uses («— WWE Smackdown»). Head only — the visible page keeps
 * the front matter as it is (INCIDENTS #1187).
 */
const officialCase = (x) => String(x).replace(/\bSmackdown\b/g, "SmackDown");
const officialCaseText = (fn) => (...args) => {
  const out = fn(...args);
  if (!out || typeof out !== "object") return out;
  return { ...out, title: out.title && officialCase(out.title), description: out.description && officialCase(out.description) };
};

const noTilde = (fn) => (...args) => {
  const out = fn(...args);
  if (!Array.isArray(out)) return out;
  const seen = new Set();
  return out.map((n) => (typeof n === "string" && n.includes("~") ? n.replace(/\s*~\s*/g, " ").replace(/\s+/g, " ").trim() : n))
    .map((n) => (typeof n === "string" ? officialCase(n) : n))
    .filter((n) => typeof n !== "string" || (!seen.has(n) && seen.add(n)));
};

// plain `name: identifier` exports, so ESM tests can import them by name (cjs-module-lexer does not see call expressions)
const showNameFormsOut = noTilde(showNameForms), showAliasesForOut = noTilde(showAliasesFor), dropLatestClaimsOut = noTilde(dropLatestClaims),
  libraryNameFormsOut = noTilde(libraryNameForms), keywordListOut = noTilde(keywordList), recapOnlyNamesOut = noTilde(recapOnlyNames);
const showSeoTextOut = officialCaseText(showSeoText), recapSeoTextOut = officialCaseText(recapSeoText);
// A live page's English name comes from the stream source as it lists it: «WWE Raw Adfree», «WWE Smackdown Adfree»,
// «WWE NxT» — so its head read «… | WWE Raw Adfree Live» (INCIDENTS #1593). The head says the program's own name only:
// the source's feed words (ad-free, HD, 1080p, stream…) go, and the programs keep their official spelling.
// A dated «بث مباشر» page's SportsEvent alternateName: the ways people search a show's live stream — «بث مباشر سماك داون»،
// «سماك داون مباشر»، «مشاهدة عرض سماك داون مباشر», the dotted/slashed/written date and the English «WWE SmackDown Live» with its
// date. The live SmackDown 04.12.2026 page sat at 8.2 over 140 impressions with only two names in its structured data
// (seo/new-shows.md 2026-12-11, INCIDENTS #1618). Structured data only — nothing a visitor reads.
// how a fight is searched besides its card name (owner 2026-12-12: «عندي ماتشات mma والبوكس … عايز امسك جوجل»): the
// sport and the league, with «اف» as most people type it; a boxing card by its fighters as «نزال …» and «مباراة …»
const FIGHT_FORMS = {
  UFC: ["بث مباشر UFC", "بث مباشر يو اف سي", "UFC مباشر", "مشاهدة UFC مباشر"],
  PFL: ["بث مباشر PFL", "PFL مباشر", "بث مباشر بي اف ال"],
  BOXING: ["بث مباشر ملاكمة", "ملاكمة مباشر", "مشاهدة الملاكمة مباشر"],
};
function liveNameForms({ name, en, eventDate, arDay, federation } = {}) {
  const ar = String(name || "").trim();
  const short = ar.replace(/^عرض\s+/, "");
  const e = String(en || "").trim();
  const p = partsOf(eventDate, "");
  const dot = p ? `${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}.${p.y}` : "";
  const slash = p ? `${p.d}/${p.m}/${p.y}` : "";
  const enDate = p ? `${EN_MONTHS[p.m - 1]} ${p.d} ${p.y}` : "";
  const forms = [ar, e,
    short && `بث مباشر ${short}`, short && `${short} مباشر`, ar && `مشاهدة ${ar} مباشر`,
    ar && dot && `${ar} ${dot}`, short && slash && `بث مباشر ${short} ${slash}`, ar && arDay && `${ar} ${arDay}`,
    e && `${e} Live`, e && enDate && `${e} ${enDate} Live`].filter(Boolean);
  const fed = String(federation || "").toUpperCase();
  if (FIGHT_FORMS[fed]) {
    const extra = [];
    // «عرض يو إف سي 335» is also typed «يو اف سي 335»
    if (/إف/.test(short)) extra.push(`بث مباشر ${short.replace(/إف/g, "اف")}`);
    if (fed === "BOXING" && / ضد /.test(short)) extra.push(`بث مباشر نزال ${short}`, `مباراة ${short.replace(/ ضد /, " و")}`);
    const head = withSpellingVariants(forms).slice(0, 10);
    return [...new Set([...head, ...extra, ...FIGHT_FORMS[fed]])].slice(0, 16);
  }
  return withSpellingVariants(forms).slice(0, 14);
}

const liveHeadName = (x) => officialCase(String(x == null ? "" : x)
  .replace(/\b(?:ad[\s-]?free|no[\s-]?ads|hd|fhd|uhd|4k|1080p?|720p?|live|stream(?:ing)?|feed|backup|server\s*\d*)\b/gi, " ")
  .replace(/\s+/g, " ").trim())
  .replace(/\bNxT\b|\bNxt\b/g, "NXT")
  .replace(/\b(WWE\s+)Raw\b/g, "$1RAW")
  .replace(/\bWargames\b/g, "WarGames");
// The live page's Arabic name in the head, as the site names the same show on its own page (INCIDENTS #1699): the event's
// own name first («عرض الرو: جون سينا كلاسيك 2026» → «عرض جون سينا كلاسيك 2026», as #1695), and the words the sources' short
// names leave out («عرض ان جيه بي دبليو» for World Tag League, «عرض تي إل سي» for NXT TLC, «عرض تي ان ايه» for iMPACT).
function liveHeadAr(name, en) {
  let ar = String(name || "").replace(/^(عرض )?(?:الرو|سماك داون|ان اكس تي|داينامايت|كوليجن)\s*:\s*(?=\S)/, "$1").trim();
  if (/World Tag League/i.test(en) && /ان جيه بي دبليو$/.test(ar)) ar += " وورلد تاج ليج";
  if (/^WWE NXT\b/i.test(en) && /^(عرض )?تي [إا]ل سي/.test(ar)) ar = ar.replace(/^(عرض )?/, "$1ان اكس تي ");
  if (/^TNA (?:iMPACT|Wrestling)$/i.test(String(en || "").trim()) && /تي ان ايه$/.test(ar)) ar += " امباكت";
  return ar;
}
// «TNA Wrestling» is the sources' name for the weekly iMPACT; a year the title has already said is not said again
const liveHeadEn = (en) => String(en || "").replace(/^TNA Wrestling$/i, "TNA iMPACT").replace(/\s+20\d\d$/, "");
// The year a yearly event is searched with («عرض سيرفايفر سيريس 2026 بث مباشر» 4.6, 77 clicks): this year's until a month
// after it, then the next one's
function liveEventYear(month, now = new Date()) {
  if (!month) return "";
  return String(now.getUTCFullYear() + (now.getUTCMonth() + 1 > month + 1 ? 1 : 0));
}
module.exports = { liveHeadName, liveHeadAr, liveHeadEn, liveEventYear, liveNameForms, showSeoText: showSeoTextOut, recapSeoText: recapSeoTextOut, showNameParts, showNameForms: showNameFormsOut, showAliasesFor: showAliasesForOut,
  dropLatestClaims: dropLatestClaimsOut, libraryNameForms: libraryNameFormsOut, leaveIntentToShow, keywordList: keywordListOut, recapOnlyNames: recapOnlyNamesOut, headTags, officialCase, searchSpelling, seriesAltNames };
