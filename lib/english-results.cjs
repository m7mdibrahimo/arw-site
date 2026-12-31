// «نزالات العرض» for a show that has no Arabic results story: who faced whom, out of Fightful's English results post of
// the same evening (INCIDENTS #1853). Nothing here is guessed: the post must carry the show's own date, a line that does
// not read cleanly is left out, and under 70% of the lines there is no card. The winner is never kept: sides go in
// alphabetical order, titles and records and «to win the title» are cut.
const crypto = require("crypto");
const { plain, dayOf, programOf, noFinals, SPOILS } = require("./show-cards.cjs");

const TITLES = [
  [/mlw women/i,"بطولة MLW للسيدات"],
  [/southern crown/i,"بطولة MLW ساوثرن كراون"],
  [/mlw tag/i,"بطولة MLW للفرق"],
  [/mlw (world )?ch/i,"بطولة MLW للوزن الثقيل"],
  [/progress world tag/i,"بطولة PROGRESS للفرق"],
  [/progress men/i,"بطولة PROGRESS للرجال"],
  [/progress women/i,"بطولة PROGRESS للسيدات"],
  [/aew trios/i,"بطولة AEW العالمية للفرق الثلاثية"],
  [/cmll world heavy/i,"بطولة CMLL العالمية للوزن الثقيل"],
  [/undisputed wwe champ|^wwe champ/i,"بطولة WWE الموحدة"],
  [/wwe world heavyweight|world heavyweight championship(?!.*cmll)/i,"بطولة العالم للوزن الثقيل"],
  [/wwe women'?s world ch/i,"بطولة العالم للسيدات"],
  [/wwe women'?s intercontinental/i,"بطولة WWE للقارات للسيدات"],
  [/wwe women'?s tag/i,"بطولة WWE للفرق للسيدات"],
  [/wwe women'?s ch/i,"بطولة WWE للسيدات"],
  [/women'?s crown jewel/i,"بطولة كراون جول للسيدات"],
  [/^crown jewel/i,"بطولة كراون جول"],
  [/wwe world tag/i,"بطولة العالم للفرق"],
  [/wwe tag/i,"بطولة WWE للفرق"],
  [/wwe intercontinental|^intercontinental/i,"بطولة القارات"],
  [/wwe (united states|us) /i,"بطولة الولايات المتحدة"],
  [/nxt women'?s north american.*speed/i,"نزال توحيد بطولتي أمريكا الشمالية والسرعة للسيدات"],
  [/nxt women'?s north/i,"بطولة أمريكا الشمالية للسيدات"],
  [/nxt north/i,"بطولة أمريكا الشمالية"],
  [/nxt women/i,"بطولة NXT للسيدات"],
  [/nxt tag/i,"بطولة NXT للفرق"],
  [/^nxt ch/i,"بطولة NXT"],
  [/evolve women/i,"بطولة WWE EVOLVE للسيدات"],
  [/evolve ch/i,"بطولة WWE EVOLVE"],
  [/aew women'?s world tag/i,"بطولة AEW العالمية للفرق للسيدات"],
  [/aew women'?s world/i,"بطولة AEW العالمية للسيدات"],
  [/aew world trios/i,"بطولة AEW العالمية للفرق الثلاثية"],
  [/aew world tag/i,"بطولة AEW العالمية للفرق"],
  [/aew world ch/i,"بطولة AEW العالمية"],
  [/aew international/i,"بطولة AEW الدولية"],
  [/aew national/i,"بطولة AEW الوطنية"],
  [/aew continental ch/i,"بطولة AEW القارية"],
  [/tbs/i,"بطولة TBS"],
  [/tnt/i,"بطولة TNT"],
  [/continental classic blue/i,"نزال في المجموعة الزرقاء لبطولة Continental Classic"],
  [/continental classic gold/i,"نزال في المجموعة الذهبية لبطولة Continental Classic"],
  [/roh women'?s world tele/i,"بطولة ROH العالمية للتلفزيون للسيدات"],
  [/roh world tele/i,"بطولة ROH العالمية للتلفزيون"],
  [/roh women'?s pure/i,"بطولة ROH بيور للسيدات"],
  [/roh pure/i,"بطولة ROH بيور"],
  [/roh six/i,"بطولة ROH للفرق السداسية"],
  [/roh.*tag/i,"بطولة ROH العالمية للفرق"],
  [/roh women'?s world/i,"بطولة ROH العالمية للسيدات"],
  [/roh world/i,"بطولة ROH العالمية"],
  [/tna knockouts tv/i,"بطولة TNA للتلفزيون للسيدات"],
  [/tna knockouts tag/i,"بطولة TNA للفرق للسيدات"],
  [/tna knockouts/i,"بطولة TNA العالمية للسيدات"],
  [/tna x/i,"بطولة TNA X-Division"],
  [/tna international/i,"بطولة TNA الدولية"],
  [/tna world tag/i,"بطولة TNA العالمية للفرق"],
  [/tna world/i,"بطولة TNA العالمية"],
  [/iwgp women/i,"بطولة IWGP للسيدات"],
  [/iwgp junior heavyweight tag/i,"بطولة IWGP للفرق لوزن الناشئين"],
  [/iwgp junior/i,"بطولة IWGP لوزن الناشئين"],
  [/iwgp tag/i,"بطولة IWGP للفرق"],
  [/iwgp global/i,"بطولة IWGP Global للوزن الثقيل"],
  [/iwgp (world )?heavy/i,"بطولة IWGP للوزن الثقيل"],
  [/never.*6-man/i,"بطولة NEVER للفرق السداسية"],
  [/never/i,"بطولة NEVER للوزن المفتوح"],
  [/world tv/i,"بطولة NJPW العالمية للتلفزيون"],
  [/strong.*tag/i,"بطولة NJPW STRONG للفرق"],
  [/artist of stardom/i,"بطولة Artist of Stardom"],
  [/aaa.*reina/i,"بطولة AAA ملكة الملكات"],
  [/aaa latin/i,"بطولة AAA لأمريكا اللاتينية"],
  [/aaa.*trios/i,"بطولة AAA للفرق الثلاثية"],
  [/aaa.*cruiser/i,"بطولة AAA للكروزرويت"],
  [/aaa.*tag/i,"بطولة AAA للفرق"],
  [/aaa mega/i,"بطولة AAA ميغا"],
  [/cmll amazonas universal/i,"بطولة CMLL العالمية للأمازونات"],
  [/cmll arena puebla tag/i,"بطولة أرينا بويبلا للفرق"],
  [/cmll world tag/i,"بطولة CMLL العالمية للفرق"],
  [/cmll world heavy/i,"بطولة CMLL العالمية للوزن الثقيل"],
  [/mexican national heavy/i,"بطولة المكسيك الوطنية للوزن الثقيل"],
  [/hog.*crown jewel/i,"بطولة HOG كراون جول"],
  [/hog cruiser/i,"بطولة HOG للكروزرويت"],
  [/hog women/i,"بطولة HOG للسيدات"],
  [/hog tag/i,"بطولة HOG للفرق"],
  [/hog world/i,"بطولة HOG العالمية"],
  [/mlp.*tag/i,"بطولة MLP للفرق"],
  [/mlp women/i,"بطولة MLP الكندية للسيدات"],
  [/mlp canadian/i,"بطولة MLP الكندية"],
  [/progress atlas/i,"بطولة PROGRESS أطلس"],
  [/gcw.*tag/i,"بطولة GCW العالمية للفرق"],
];
const KINDS = [
  [/tag team lightning|lightning tag|tag team lighting/i,"نزال فرق خاطف"],
  [/light(n)?ing/i,"نزال خاطف"],
  [/2\/3 falls/i,"نزال بنظام 2 من 3 سقطات"],
  [/triple threat tlc/i,"نزال ثلاثي بالطاولات والسلالم والكراسي"],
  [/tlc/i,"نزال بالطاولات والسلالم والكراسي"],
  [/5-way tables/i,"نزال خماسي إقصائي بالطاولات"],
  [/tables/i,"نزال طاولات"],
  [/ladder/i,"نزال سلالم"],
  [/three-way tag|3-way tag/i,"نزال ثلاثي للفرق"],
  [/fatal (4|four)-way tag/i,"نزال رباعي للفرق"],
  [/three.?way|triple threat/i,"نزال ثلاثي"],
  [/four.?way|4.?way/i,"نزال رباعي"],
  [/six way/i,"نزال سداسي"],
  [/scramble/i,"نزال سكرامبل"],
  [/deathmatch/i,"ديث ماتش"],
  [/street fight/i,"قتال شوارع"],
  [/no holds barred|no dq|demon rules/i,"نزال بلا قوانين"],
  [/falls count/i,"التثبيت في أي مكان"],
  [/last man/i,"نزال آخر رجل يقف"],
  [/submission match/i,"نزال استسلام"],
  [/lumberjack/i,"نزال لامبرجاك"],
  [/women'?s money in the bank/i,"نزال سلالم حقيبة Money in the Bank للسيدات"],
  [/money in the bank/i,"نزال سلالم حقيبة Money in the Bank للرجال"],
  [/women'?s war ?games/i,"نزال WarGames للسيدات"],
  [/men'?s war ?games/i,"نزال WarGames للرجال"],
  [/war ?games advantage/i,"نزال لتحديد الأفضلية في WarGames"],
  [/open challenge/i,"تحد مفتوح"],
  [/survival of the fittest/i,"نزال Survival of the Fittest"],
  [/special attraction/i,"نزال استعراضي خاص"],
  [/retirement/i,"نزال اعتزال هيرويوشي تنزان"],
];
const STAGES = [
  [/opera cup quarter/i,"ربع نهائي كأس أوبرا"],
  [/opera cup semi/i,"نصف نهائي كأس أوبرا"],
  [/opera cup final/i,"نهائي كأس أوبرا"],
  [/opera cup opening/i,"الدور الأول من كأس أوبرا"],
  [/tag league.*a block/i,"نزال في المجموعة A لبطولة World Tag League"],
  [/tag league.*b block/i,"نزال في المجموعة B لبطولة World Tag League"],
  [/tag league.*final/i,"نهائي بطولة World Tag League"],
  [/world tag league/i,"نزال في بطولة World Tag League"],
  [/^a block/i,"نزال في المجموعة A"],
  [/^b block/i,"نزال في المجموعة B"],
  [/g1.*semi/i,"نصف نهائي بطولة G1 Climax"],
  [/g1.*final/i,"نهائي بطولة G1 Climax"],
  [/dusty rhodes.*first/i,"الدور الأول من بطولة Dusty Rhodes Tag Team Classic"],
  [/opera cup first/i,"الدور الأول من كأس أوبرا"],
  [/copa bardahl/i,"كأس بارداهل"],
  [/amazonas grand prix/i,"الجائزة الكبرى للأمازونات"],
  [/rey del inframundo final/i,"نهائي بطولة Rey del Inframundo"],
  [/rey del inframundo/i,"تصفيات بطولة Rey del Inframundo"],
  [/gran alternativa first/i,"الدور الأول من بطولة Gran Alternativa"],
];

/** The match's Arabic label out of the English one before the colon; "" when it is not known. */
function labelOf(en) {
  en = String(en || "").replace(/[’‘`]/g, "'");
  for (const [re, ar] of STAGES) if (re.test(en)) return ar;
  const title = (TITLES.find((x) => x[0].test(en)) || [])[1] || "", kind = (KINDS.find((x) => x[0].test(en)) || [])[1] || "";
  if (title && /contender|#1|no\. ?1/i.test(en)) return `نزال لتحديد ${/سيدات|ملكة|أمازون/.test(title) ? "المنافسة الأولى" : "المنافس الأول"} على ${title}`;
  if (title && /eliminator|qualif/i.test(en)) return `نزال تأهيلي على ${title}`;
  return title ? (kind ? `${title} (${kind})` : title) : kind;
}

const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’‘`]/g, "'").replace(/[.'"“”]/g, "").replace(/[-‐]/g, " ").replace(/\s+/g, " ").trim();
/** English → Arabic, the site's own spellings first. */
function namesFrom(...lists) {
  const map = new Map();
  for (const list of lists) for (const [en, ar] of Object.entries(list)) if (!map.has(norm(en))) map.set(norm(en), ar);
  return (en) => map.get(norm(en)) || map.get(norm(en.replace(/^the /i, ""))) || map.get(norm("the " + en)) || null;
}

const text = (html) => String(html || "").replace(/<\/(p|li|h\d|div)>|<br[^>]*>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/g, " ").replace(/&#8217;|&#8216;|&#0?39;|&rsquo;/g, "'")
  .replace(/&#822[01];|&quot;|&#8243;/g, '"').replace(/&#821[12];/g, "-").replace(/&#0?38;|&amp;/g, "&").replace(/[ \t]+/g, " ");
const RESULT = / (?:def\.?|defeats?|defeated) | (?:vs\.?|v\.) .*(?:no contest|draw|double)/i;
const linesOf = (html) => text(html).split("\n").map((s) => s.trim()).filter((s) => RESULT.test(s) && s.length < 420 && !/eating contest|appeared for|cut a promo|said (?:he|she|they|that)/i.test(s));

// «(c)», «(w/ …)», «(5-2, 10 points)»
const strip = (s) => s.replace(/\((?:w\/|with)[^)]*\)/gi, "").replace(/\((?:[^()]*\bc|c|champions?|[\d\s\-–]*(?:points?|pts)?[\s,\d\-–]*(?:points?|pts)?)\)/gi, "").replace(/\bw\/.*$/i, "").replace(/\s+/g, " ").trim();
const people = (s) => s.split(/\s*,\s*(?:and\s+|&\s*)?|\s+&\s+|\s+and\s+/i).map((x) => x.trim()).filter(Boolean);
const MARK = "\u0001";

/** One side in Arabic: {ar, n}; names that are not known go to `unknown` and there is no side. */
function sideOf(s, nameOf, unknown) {
  let rest = strip(s), m;
  const groups = [], out = [];
  let n = 0, bad = false;
  const all = (list) => list.map((en, i) => {
    const last = list[list.length - 1].split(" ");
    const ar = nameOf(en) || (!/ /.test(en) && i < list.length - 1 && last.length > 1 && nameOf(en + " " + last.slice(1).join(" "))); // «Matt & Jeff Hardy»
    if (!ar) { unknown.add(en); bad = true; }
    return ar;
  });
  while ((m = rest.match(/([^(),&]*?)\(([^()]*)\)/))) {
    groups.push([m[1].replace(/^\s*(?:and|&|,)\s*/i, "").trim(), people(m[2])]);
    rest = `${rest.slice(0, m.index)} ${MARK}${groups.length - 1}${MARK} ${rest.slice(m.index + m[0].length)}`;
  }
  const parts = people(rest), loose = parts.filter((p) => !p.includes(MARK)), looseAr = loose.length ? all(loose) : [];
  for (const p of parts) {
    if (!p.includes(MARK)) { out.push(looseAr[loose.indexOf(p)]); n++; continue; }
    const g = p.match(new RegExp(`^${MARK}(\\d+)${MARK}$`));
    if (!g) { bad = true; continue; }
    const [team, members] = groups[+g[1]];
    if (!members.length) { bad = true; continue; }
    const ar = all(members), name = (team && nameOf(team) || "").replace(/^فريق\s+/, "");
    n += members.length;
    out.push(name && members.length > 1 && !/[()]/.test(name) ? `فريق ${name} (${ar.join(" و")})` : ar.join(" و"));
  }
  return bad || !out.length ? null : { ar: out.join(" و").replace(/\s+/g, " ").trim(), n };
}

function splitTop(s, re) {
  const out = []; let depth = 0, cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++; else if (s[i] === ")") depth--;
    const m = depth === 0 && s.slice(i).match(re);
    if (m) { out.push(cur); cur = ""; i += m[0].length - 1; } else cur += s[i];
  }
  return [...out, cur].map((x) => x.trim()).filter(Boolean);
}
const LIST = /^(?:\s*,\s*(?:and |& ?)?| & | and )/i;
function count(s) {
  const t = strip(s), groups = [...t.matchAll(/\(([^()]*)\)/g)];
  return { n: groups.reduce((a, g) => a + people(g[1]).length, 0) + people(t.replace(/[^,&()]*\([^()]*\)/g, ` ${MARK} `)).filter((x) => !x.includes(MARK)).length, groups: groups.length };
}

// team names with «&» or a comma inside, which would read as two people
const GLUED = [[/Cage & Cope/g, "CageCope"], [/Boom (?:&|and) Doom/g, "BoomDoom"], [/Hank (?:&|and) Tank/g, "HankTank"], [/The Good, The Bad,? and The Ugly/g, "GoodBadUgly"], [/Love, Doug/g, "LoveDoug"]];

/** {label, sides, counts} for one line; {label} alone when it cannot be read for certain; null when it is no match. */
function parseLine(line, nameOf, unknown = new Set()) {
  let l = line.replace(/^[\d.)\-•*\s]+(?=[A-Z])/, (m) => (/^1 Called/.test(line) ? m : "")).replace(/\s+/g, " ").trim();
  for (const [re, to] of GLUED) l = l.replace(re, to);
  l = l.replace(/\. Ended in a No Contest\.?$/i, "").replace(/ - No Contest\.?$/i, "").replace(/\s*(?:\(\d+:\d+\)|\[\d+\])/g, "")
    .replace(/^(.*? (?:def\.|defeats?|defeated) .*?[^\s.]{3,})\. (?=[A-Z]).*$/, (m, a) => (/(?:Jr|Sr|Mr|Dr|vs|def)$/.test(a) ? m : a)); // a sentence about the finish
  if (l.split(")").length > l.split("(").length) l = l.replace(/\)[.\s]*$/, ""); // one bracket too many at the end
  const at = l.search(/ (?:def\.?|defeats?|defeated|vs\.?|v\.) /i);
  if (at < 0) return null;
  let label = "";
  const colon = l.lastIndexOf(": ", at);
  if (colon > 0) { label = l.slice(0, colon).trim(); l = l.slice(colon + 2); }
  const decided = / (?:def\.?|defeats?|defeated) /i.test(l);
  l = l.replace(/\s*[.,]?\s*\b(?:to (?:win|retain|become|advance|earn|unify|qualify|capture|remain)|via|by(?! Elegance)|in \d|after|when|who|with|at \d|\d+:\d+|on (?:a|the))\b.*$/i, (m) => (/^\s*[.,]?\s*with /i.test(m) ? m : "")).replace(/[.\s]+$/, "");
  let sides;
  if (!decided) {
    l = l.replace(/\s*[-–,]?\s*(?:ends?|ended|goes|went|results?|fought|was|is)\b.*$/i, "").replace(/\s*\(?(?:no contest|draw|double).*$/i, "").trim();
    sides = splitTop(l, /^ (?:vs\.?|v\.) /i);
  } else {
    const two = l.split(/ (?:def\.?|defeats?|defeated) /i);
    if (two.length !== 2) return { label };
    const [win, lose] = two, w = count(win), o = count(lose);
    let rest = [lose];
    if (w.n === 1 && o.n > 1 && o.groups === 0) rest = splitTop(lose, LIST);
    else if (w.n > 1) {
      const teams = splitTop(lose, LIST), pairs = splitTop(lose, /^,? and /i);
      if (teams.length > 1 && teams.every((x) => /\(.*\)$/.test(x) && count(x).n === w.n)) rest = teams;
      else if (pairs.length > 1 && pairs.every((x) => count(x).n === w.n) && /&/.test(lose)) rest = pairs;
      else if (o.n > w.n + 1) return { label };
    } else if (o.groups > 0 && o.n > 2) return { label };
    sides = [win, ...rest];
  }
  if (sides.length < 2) return { label };
  const read = sides.map((s) => sideOf(s, nameOf, unknown));
  if (read.includes(null) || (read.length === 2 && Math.abs(read[0].n - read[1].n) > 1)) return { label };
  return { label, sides: read.map((s) => s.ar), counts: read.map((s) => s.n) };
}

const PAIRS = { 1: "نزال فردي", 2: "نزال فرق", 3: "نزال فرق سداسي", 4: "نزال فرق ثماني" }, WAYS = { 3: "ثلاثي", 4: "رباعي", 5: "خماسي", 6: "سداسي" };
const kindOf = (c) => (c.length === 2 ? (c[0] === c[1] && PAIRS[c[0]]) || "نزال فرق" : `نزال ${WAYS[c.length] || "متعدد الأطراف"}${c[0] > 1 ? " للفرق" : ""}`);

/** The card out of a results post {link, html}, or why there is none; `unknown` holds the names nobody has written in Arabic yet. */
function cardFromPost(post, nameOf) {
  const lines = linesOf(post.html), unknown = new Set(), matches = [], skipped = [];
  const lead = (text(post.html).match(/([^\n,.:]*?) vs\.? ([^\n,&]*?) headlined/i) || []).slice(1, 3).map((s) => (norm(s).match(/[a-z']{4,}/g) || []).pop());
  let total = 0;
  for (const line of lines) {
    const m = parseLine(line, nameOf, unknown);
    if (!m) continue;
    total++;
    if (!m.sides || new Set(m.sides.map(plain)).size !== m.sides.length || m.sides.some((s) => s.length > 160 || SPOILS.test(plain(s)))) { skipped.push(line); continue; }
    const sides = [...m.sides].sort((a, b) => a.localeCompare(b, "ar"));
    if (matches.some((x) => x.sides.join("|") === sides.join("|"))) continue; // a rematch the same evening tells how the first one went
    matches.push({ label: labelOf(m.label) || kindOf(m.counts), main: lead.length === 2 && lead.every((w) => w && norm(line).includes(w)), sides });
  }
  if (noFinals(matches).length < 2 || matches.length < Math.ceil(total * 0.7)) return { error: `${matches.length} of ${total} lines`, unknown: [...unknown], skipped };
  if (matches.filter((m) => m.main).length > 1) for (const m of matches) m.main = false;
  return { card: { hash: "src-" + crypto.createHash("sha1").update(lines.join("\n")).digest("hex").slice(0, 12), place: "", source: post.link, matches }, unknown: [...unknown], skipped };
}

// Which results posts belong to which program. A program that is not here gets no card this way: «Martes de Glamour» is
// the Guadalajara show and not Fightful's «Martes de Arena México», and TNA Xplosion has no post of its own.
const PROGRAMS = [[/^wwe raw$/, /\braw\b/i], [/^wwe smackdown$/, /smackdown/i], [/^wwe nxt$/, /\bnxt\b/i], [/^wwe evolve$/, /\bevolve\b/i], [/^wwe main event$/, /main event results/i], [/^aew dynamite$/, /dynamite/i], [/^aew collision$/, /collision/i],
  [/^tna impact$/, /impact/i], [/^roh on honorclub$/, /\broh\b/i], [/^cmll lunes/, /lunes/i], [/^cmll martes populares$/, /martes de arena m/i], [/^cmll viernes/, /viernes/i], [/^cmll sabados/, /s[aá]bado/i], [/^cmll domingo/, /domingo/i], [/^cmll/, /cmll/i],
  [/^(?:lucha libre )?aaa/, /\baaa\b/i], [/^mlw/, /\bmlw\b/i], [/^mlp (?!special)/, /\bmlp\b|maple leaf/i], [/^njpw/, /njpw/i], [/^gcw/, /\bgcw\b/i], [/^progress/, /progress/i], [/^hog$/, /\bhog\b|house of glory/i], [/^nwa/, /\bnwa\b/i],
  [/^noah/, /noah/i], [/^stardom/, /stardom/i], [/^ajpw/, /ajpw|all japan/i], [/^marigold/, /marigold/i], [/^revpro/, /revpro/i]];
// One post tells the whole evening while the page is only a part of it (or no matches at all)
const PART = /tailgate|buy.?in|pre.?show|kick.?off|zero hour|countdown|prelim|main.card|glamour|guadalajara|hall of fame|special|mr.and.miss|best of|dark match|موسم|حلقه/i;
const DAY = 864e5;

const programFor = (show) => { const name = plain(programOf(show.program_name)); return PART.test(`${show.program_name} ${show.title} ${show.file || ""}`) ? null : PROGRAMS.find((p) => p[0].test(name)) || null; };

/** The one results post of this show's own evening among {date, link, title, html}; null when there is none or two. */
function reportFor(show, posts, shows = [], now = Date.now()) {
  const program = programFor(show);
  if (!program) return null;
  const [y, mo, d] = new Date(show.event_date).toISOString().slice(0, 10).split("-").map(Number), day = Date.UTC(y, mo - 1, d);
  // Dynamite and Collision back to back: Fightful writes one post for both
  const twin = { "aew dynamite": "aew collision", "aew collision": "aew dynamite" }[plain(programOf(show.program_name))];
  if (twin && shows.some((s) => plain(programOf(s.program_name)) === twin && dayOf(s.event_date) === dayOf(show.event_date))) return null;
  const back = /^mlw fusion$/.test(plain(programOf(show.program_name))) ? [0, 2] : [0]; // our Saturday episode is Fightful's of Thursday
  const fit = posts.filter((p) => {
    const title = text(p.title);
    if (!program[1].test(title) || !/result/i.test(title) || /spoiler|preview|viewership|ratings?\b/i.test(title)) return false;
    if (now - Date.parse(p.date + "Z") < DAY / 2 || Math.abs(Date.parse(p.date + "Z") - day) > 8 * DAY) return false;
    return [...title.matchAll(/(\d{1,2})\/(\d{1,2})/g)].some((m) => back.some((b) => new Date(day - b * DAY).toISOString().slice(5, 10) === `${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`));
  });
  return fit.length === 1 ? fit[0] : null;
}

/** The Arabic spellings an AI answered, kept only when they are plain Arabic names of about the same length. */
function goodNames(asked, answer, ...lists) {
  const out = {}, spelled = wordsOf(lists);
  for (const en of asked) {
    const ar = String((answer || {})[en] || "").replace(/\s+/g, " ").trim();
    const a = ar.split(" ").length, e = norm(en).split(" ").length;
    if (/^[\u0621-\u064A ]{2,40}$/.test(ar) && Math.abs(a - e) <= 1 && !SPOILS.test(plain(ar)) && !/(?:^| )(?:ضد|(?:ال)?بطله?|(?:ال)?بطلة|فريق)(?: |$)/.test(ar)) out[en] = asSpelled(en, ar, spelled);
  }
  return out;
}
/** Each English word → its Arabic one, for words that three known names or more all write the same way. */
function wordsOf(lists) {
  const seen = new Map();
  for (const list of lists) for (const [en, ar] of Object.entries(list)) {
    const e = norm(en).split(" "), a = String(ar).split(" ");
    if (e.length > 1 && e.length === a.length) e.forEach((w, i) => { if (!seen.has(w)) seen.set(w, new Map()); seen.get(w).set(norm(en), a[i]); });
  }
  return new Map([...seen].filter(([, by]) => by.size >= 3 && new Set(by.values()).size === 1).map(([w, by]) => [w, [...by.values()][0]]));
}
const lettersApart = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce((next, _, j) => (next.push(j ? Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i), next), []);
  return row[b.length];
};
/** «بيكيفيو أوليمبيكو» for Pequeño Olímpico → «بيكينيو أوليمبيكو», as every other Pequeño on the site (INCIDENTS #2004) */
function asSpelled(en, ar, spelled) {
  const e = norm(en).split(" "), a = ar.split(" ");
  if (e.length !== a.length) return ar;
  return a.map((w, i) => { const known = spelled.get(e[i]); return known && known !== w && lettersApart(known, w) <= 2 ? known : w; }).join(" ");
}
/** A person's name as a result line writes it, and not a piece of a sentence. */
const looksLikeName = (en) => /^[\p{Lu}\d'"“‘][\p{L}\d .'’‘"“”&-]{1,38}$/u.test(en) && en.split(" ").length <= 5 && !/\b(?:the match|title|during|hit|was|were|team of|a \d)\b/i.test(en);

// Fightful stopped writing up WWE Main Event in the autumn of 2026 (INCIDENTS #1856): Smark Out Moment keeps one page a month,
// a heading with each episode's date over its list. An episode not filled in yet says only «TBD».
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
function monthlyPage(show) {
  if (!programFor(show) || plain(programOf(show.program_name)) !== "wwe main event") return null;
  const [y, m] = new Date(show.event_date).toISOString().split("-"), month = MONTHS[m - 1];
  return `https://www.smarkoutmoment.com/${y}/${m}/wwe-main-event-results-${month}-${y}.html`;
}
/** That episode's own list out of the month's page; null when the page has no such date, or no result under it. */
function episodeOf(show, html) {
  const [y, m, d] = new Date(show.event_date).toISOString().slice(0, 10).split("-"), date = new RegExp(`results:\\s*${MONTHS[m - 1]} ${+d}, ${y}\\b`, "i");
  const own = String(html || "").split(/(?=<h3\b)/i).filter((part) => date.test(text((part.match(/^<h3\b[\s\S]*?<\/h3>/i) || [""])[0])));
  return own.length === 1 && linesOf(own[0]).length ? own[0] : null;
}

module.exports = { monthlyPage, episodeOf, labelOf, namesFrom, linesOf, parseLine, cardFromPost, reportFor, programFor, goodNames, looksLikeName };
