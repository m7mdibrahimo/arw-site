// «بث مباشر» (INCIDENTS #1535): wrestling shows streamed live, gathered from four sites that post each show's page with a
// countdown before it starts and its live stream links while it is on. Owner 2026-11-25: «أي عرض ينزل على أي موقع منهم
// يظهر عندنا فورًا بكل روابطه، ولو على أكتر من موقع تتجمع الروابط في عرض واحد» — live only, never the full show or
// clips they post afterwards (the shows' own publishing covers those).
//
// How it runs (the bot's every-minute cron, so it costs no extra Worker request):
//   1. each source's newest posts through WordPress's own API: ~1.5 KB of JSON, one request a minute a source
//   2. a post's page is read only when it changed, or every few minutes while its show is about to start or on
//   3. the posts of one show (same program, same date) from every source become ONE show with all their links
//   4. the merged list is kept in D1 (live_state), written only when it changed; /live/data serves it, edge-cached
//   5. a show seen for the first time gets its page on the site (content/live/<slug>.md, one commit, fast lane);
//      a show three days after its end has its page removed
// A source that moves to a new domain is followed: the redirect, the old domain's landing page, its known mirrors,
// and at last a sweep of the same name under other domain endings, checked against the site's own WordPress name.
// Cost (budget.ts): CPU ~0.3 ms per listing, ~2 ms per page read; no KV writes.

import { schemaOnce } from "./once";
import { readDb } from "./db";

export interface LiveEnv {
  ANALYTICS?: D1Database;
  MEDIA_SVC?: Fetcher;
  GITHUB_TOKEN?: string;
}

// ── Sources ────────────────────────────────────────────────────────────────
export interface SourceDef { id: string; host: string; base: string; mirrors: string[]; rank: number }
export const SOURCES: SourceDef[] = [
  { id: "1max", host: "1max.top", base: "1max", mirrors: ["watchwrestlingup.org", "watchwrestlingup.com", "watchwrestlingup.net"], rank: 1 },
  // only 1max (owner 2026-11-26: «خليك في الموقع ده وبس بلاش 4 مواقع») — its links are the sawlive channels themselves;
  // the other three gave the same channels behind ad pages or wrappers
];
/** Domain endings tried when a source vanished and nothing points to its new home */
export const SWEEP_TLDS = ["to", "ae", "re", "se", "ch", "sx", "bz", "io", "co", "cc", "tv", "top", "one", "is", "ws", "la", "li", "me", "nz", "uno", "lol", "pro", "net", "org", "xyz", "su", "lc", "vc", "ac", "sh", "st", "ms", "gg", "fm", "im", "cx", "mx", "eu", "live", "site", "online", "club", "info", "biz", "us", "in", "pk", "ru", "fun", "icu", "win", "lat", "tw", "ink", "ec", "nu", "tf", "pw", "cam", "zone"];

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// ── Programs ───────────────────────────────────────────────────────────────
export interface Program { key: string; fed: string; ar: string; dur: number; dow?: number; ple?: boolean }
// premium live events first: «NXT Deadline» is the event, not the weekly NXT
const PLE: [RegExp, string, string, string][] = [
  [/survivor series/i, "survivor-series", "WWE", "سيرفايفر سيريس"], [/royal rumble/i, "royal-rumble", "WWE", "رويال رامبل"],
  [/wrestle\s*mania/i, "wrestlemania", "WWE", "راسلمانيا"], [/summer\s*slam/i, "summerslam", "WWE", "سمرسلام"],
  [/crown jewel/i, "crown-jewel", "WWE", "كراون جول"], [/saturday night['’]?s main event/i, "snme", "WWE", "ساترداي نايتس مين إيفنت"],
  [/sunday night['’]?s main event/i, "sunday-nights-main-event", "WWE", "صنداي نايتس مين إيفنت"],
  [/elimination chamber/i, "elimination-chamber", "WWE", "إليمنيشن تشامبر"], [/money in the bank/i, "money-in-the-bank", "WWE", "موني إن ذا بانك"],
  [/night of champions/i, "night-of-champions", "WWE", "نايت أوف تشامبيونز"], [/backlash/i, "backlash", "WWE", "باكلاش"],
  [/bad blood/i, "bad-blood", "WWE", "باد بلود"], [/wrestlepalooza/i, "wrestlepalooza", "WWE", "راسلبالوزا"], [/clash in /i, "clash", "WWE", "كلاش"],
  [/evolution/i, "evolution", "WWE", "إيفولوشن"],
  // the joint WWE and AAA show: its post names NXT too, so it read as that week's NXT (INCIDENTS 2026-12-15)
  [/worlds?\s+collide/i, "worlds-collide", "WWE", "وورلدز كولايد"],
  [/deadline/i, "nxt-deadline", "NXT", "ان اكس تي ديدلاين"], [/stand (?:&|and|&amp;) deliver/i, "stand-deliver", "NXT", "ستاند آند ديليفر"],
  [/battleground/i, "nxt-battleground", "NXT", "باتلجراوند"], [/heat\s*wave/i, "nxt-heatwave", "NXT", "هيت ويف"], [/no mercy/i, "nxt-no-mercy", "NXT", "نو ميرسي"],
  [/halloween havoc/i, "halloween-havoc", "NXT", "هالوين هافوك"], [/vengeance day/i, "vengeance-day", "NXT", "فينجنس داي"], [/\btlc\b/i, "nxt-tlc", "NXT", "تي إل سي"],
  [/full gear/i, "full-gear", "AEW", "فول جير"], [/worlds? end/i, "worlds-end", "AEW", "ويرلدز إند"], [/revolution/i, "revolution", "AEW", "ريفوليوشن"],
  [/dynasty/i, "dynasty", "AEW", "ديناستي"], [/double or nothing/i, "double-or-nothing", "AEW", "دبل أور ناثينج"], [/all in\b/i, "all-in", "AEW", "أول إن"],
  [/all out\b/i, "all-out", "AEW", "أول أوت"], [/wrestle\s*dream/i, "wrestledream", "AEW", "راسل دريم"], [/forbidden door/i, "forbidden-door", "AEW", "فوربيدن دور"],
  [/grand slam/i, "grand-slam", "AEW", "جراند سلام"],
  [/bound for glory/i, "bound-for-glory", "TNA", "باوند فور جلوري"], [/destination x/i, "destination-x", "TNA", "ديستنيشن إكس"], [/final resolution/i, "final-resolution", "TNA", "فاينال ريزولوشن"],
  [/hard to kill/i, "hard-to-kill", "TNA", "هارد تو كيل"], [/slammiversary/i, "slammiversary", "TNA", "سلاميفرسري"], [/rebellion/i, "rebellion", "TNA", "ريبيليون"],
  // TNA's monthly shows, only under TNA's own name: read as the weekly show they had its name and its two hours (INCIDENTS #2005)
  [/\b(?:tna|impact)\b.*\bgenesis\b/i, "tna-genesis", "TNA", "جينيسيس"], [/\b(?:tna|impact)\b.*\bsacrifice\b/i, "tna-sacrifice", "TNA", "ساكريفايس"],
  [/\b(?:tna|impact)\b.*\bvictory road\b/i, "tna-victory-road", "TNA", "فيكتوري رود"], [/\b(?:tna|impact)\b.*\bturning point\b/i, "tna-turning-point", "TNA", "تيرننج بوينت"],
  [/final battle/i, "final-battle", "ROH", "فاينال باتل"], [/supercard of honor/i, "supercard-of-honor", "ROH", "سوبركارد أوف أونر"], [/death before dishonor/i, "death-before-dishonor", "ROH", "ديث بيفور ديشونر"],
];
const WEEKLY: [RegExp, Program][] = [
  // three hours again from 1 January 2027 (USA Network); at two and a half the section would close on its main event
  [/smack\s*down/i, { key: "smackdown", fed: "WWE", ar: "سماك داون", dur: 180, dow: 5 }],
  [/\braw\b/i, { key: "raw", fed: "WWE", ar: "الرو", dur: 180, dow: 1 }],
  [/\bnxt\b/i, { key: "nxt", fed: "NXT", ar: "ان اكس تي", dur: 120, dow: 2 }],
  [/dynamite/i, { key: "dynamite", fed: "AEW", ar: "داينامايت", dur: 120, dow: 3 }],
  [/collision/i, { key: "collision", fed: "AEW", ar: "كوليجن", dur: 120, dow: 6 }],
  [/rampage/i, { key: "rampage", fed: "AEW", ar: "رامبيج", dur: 60 }],
  [/\btna\b|\bimpact\b/i, { key: "tna", fed: "TNA", ar: "تي ان ايه", dur: 120, dow: 4 }],
  [/\broh\b|ring of honor/i, { key: "roh", fed: "ROH", ar: "ار او اتش", dur: 75 }],
];
/** A one-off show with a name of its own that is neither weekly nor a monthly premium show: named by it, no year added. «عرض إيه
 *  إي دبليو» alone told no visitor which show it was (owner 2026-12-31: «راجع البثوث في الموقع باسمائها», INCIDENTS #2005) */
const NAMED: [RegExp, Program][] = [
  [/halftime havoc/i, { key: "aew-halftime-havoc", fed: "AEW", ar: "هافتايم هافوك", dur: 180 }],
  [/best of dynamite/i, { key: "best-of-dynamite", fed: "AEW", ar: "أفضل ما في داينامايت", dur: 120 }],
  [/best of collision/i, { key: "best-of-collision", fed: "AEW", ar: "أفضل ما في كوليجن", dur: 120 }],
  [/\baew\b.*\bmaximum carnage\b(?!.*(?:dynamite|collision))/i, { key: "aew-maximum-carnage", fed: "AEW", ar: "ماكسيمم كارنج", dur: 180 }],
];
const NOT_WRESTLING = /\b(?:ufc|bellator|boxing|mma|pfl|one championship|one fight night|bkfc|ksi|misfits|nfl|nba)\b/i;
const NOT_LIVE_POST = /\b(?:highlights?|results?|press conference|recap|review|predictions?|post[- ]show|public\s*promo|kick[- ]?off only|main event)\b/i;
/** «Main Event» is WWE's small weekly show, never listed; «Saturday Night's Main Event» is a big one, and the word dropped it
 *  every time (INCIDENTS #2005) */
const BIG_MAIN_EVENT = /\b(?:saturday|sunday)\s+night['’]?s\s+main\s+event\b/gi;
const FED = /\b(wwe|aew|nxt|tna|impact|roh|njpw|stardom|mlw|nwa|gcw|aaa)\b/i;
/** A federation's name in Arabic letters, for an event that isn't one of the programs above */
const FED_AR: Record<string, string> = { WWE: "دبليو دبليو إي", AEW: "إيه إي دبليو", NXT: "إن إكس تي", TNA: "تي ان ايه", ROH: "ار او اتش", NJPW: "ان جيه بي دبليو", STARDOM: "ستاردم", MLW: "إم إل دبليو", NWA: "إن دبليو إيه", GCW: "جي سي دبليو", AAA: "ايه ايه ايه" };

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

export function decodeEntities(s: string): string {
  return String(s || "")
    .replace(/&#0*38;|&amp;/g, "&").replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, "–").replace(/&#8217;|&#039;|&#39;|&rsquo;/g, "'")
    .replace(/&quot;|&#8220;|&#8221;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}
const stripTags = (s: string) => decodeEntities(String(s || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/** The show's date (its US date, as the sources write it) from a post title: «11/25/26», «November 25th 2026», «25th November 2026» */
export function titleDate(title: string, now = Date.now()): string | null {
  const t = decodeEntities(title);
  // the date written out, with its whole year, before the short one: a post's short date can be mistyped (INCIDENTS
  // 2026-12-14: «WWE Raw John Cena Classic 2026 Live Adfree 12/14/16 December 14th 2026» read as 2016 and was dropped —
  // the owner: «وده لسه ما انعرض ومش منضاف»)
  const mon = MONTHS.join("|");
  let m = t.match(new RegExp(`\\b(${mon})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "i"));
  const written = m ? iso(Number(m[3]), MONTHS.indexOf(m[1].toLowerCase()) + 1, Number(m[2]))
    : (m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${mon}),?\\s+(\\d{4})`, "i"))) ? iso(Number(m[3]), MONTHS.indexOf(m[2].toLowerCase()) + 1, Number(m[1])) : null;
  if (written) return written;
  m = t.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (m) {
    let y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    // the year the title writes in full beats a mistyped short one: «WWE Raw John Cena Classic 2026 Live Adfree 12/14/16»
    const full = (t.match(/\b(20\d\d)\b/) || [])[1];
    if (full && Number(full) !== y) y = Number(full);
    // the day before the month: «WWE NxT Live 29/12/26» was month 29, so that night's NXT never came to the section (INCIDENTS #1948)
    return Number(m[1]) > 12 ? iso(y, Number(m[2]), Number(m[1])) : iso(y, Number(m[1]), Number(m[2]));
  }
  m = t.match(/\b(20\d\d)[ .-](\d{2})[ .-](\d{2})\b/);
  if (m) return iso(Number(m[1]), Number(m[2]), Number(m[3]));
  // the day and month with no year beside them («AEW Best of Dynamite 2026 Live December 30th», dropped: INCIDENTS #2005): the
  // year that puts it within ten days of now, or no date at all
  m = t.match(new RegExp(`\\b(${mon})\\s+(\\d{1,2})(?:st|nd|rd|th)\\b`, "i"));
  if (m) {
    const y = new Date(now).getUTCFullYear();
    for (const yy of [y, y + 1, y - 1]) { const d = iso(yy, MONTHS.indexOf(m[1].toLowerCase()) + 1, Number(m[2])); if (d && Math.abs(Date.parse(d) - now) < 10 * 86_400_000) return d; }
  }
  return null;
}
function iso(y: number, mo: number, d: number): string | null {
  if (!(y >= 2020 && y < 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** «WWE NxT Live 05/01/27» on 4 January is 5 January, not 1 May: a short date months away from today is read the other way
 *  round when that is a day within two weeks, and the program's own weekday (INCIDENTS #1948). Any other date stays as written */
function dayFirst(title: string, date: string, dow: number | undefined, now: number): string {
  const m = title.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  const [y, mo, d] = date.split("-").map(Number);
  if (!m || Number(m[1]) !== mo || Number(m[2]) !== d || Math.abs(Date.parse(date) - now) < 25 * 86_400_000) return date;
  const other = iso(y, d, mo);
  if (!other || Math.abs(Date.parse(other) - now) > 14 * 86_400_000) return date;
  return dow == null || new Date(Date.parse(other)).getUTCDay() === dow ? other : date;
}

export interface ShowId { key: string; date: string; program: Program; name: string; extra?: string[] }
/** Which show a post is about, or null when it isn't a wrestling show (UFC, highlights, a results story…) */
export function identify(title: string, now = Date.now()): ShowId | null {
  // the source's note about its own post, first of all: left in, «v2 December 6th 2026 – NJPW…» was named «v2» and «fix …» got a
  // second page of its own beside the show's (INCIDENTS #2005)
  const t = decodeEntities(title).replace(/^\s*(?:v\d\s+)?(?:(?:date|time|link)s?\s+)?(?:fix(?:ed)?|updated?|corrected|correction|v\d)\b\s*[–—:|-]*\s*/i, "");
  if (NOT_WRESTLING.test(t) || NOT_LIVE_POST.test(t.replace(BIG_MAIN_EVENT, " "))) return null;
  let date = titleDate(t, now);
  if (!date) return null;
  let program: Program | null = null, weekly: RegExp | null = null;
  for (const [re, key, fed, ar] of PLE) if (re.test(t)) { program = { key, fed, ar, dur: 240, ple: true }; break; }
  if (!program) for (const [re, p] of NAMED) if (re.test(t)) { program = p; break; }
  if (!program) for (const [re, p] of WEEKLY) if (re.test(t)) { program = p; weekly = re; break; }
  if (!program) {
    // another wrestling event: its own words make its key
    const fed = (t.match(FED) || [])[1];
    if (!fed) return null;
    const words = t.toLowerCase().replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, " ")
      .replace(new RegExp(`\\b(?:${MONTHS.join("|")})\\b`, "g"), " ").replace(/\b\d+(?:st|nd|rd|th)?\b/g, " ")
      .replace(/\b(?:watch|live|stream|online|full|show|free|ppv|pay per view|hd|fhd|replay|20\d\d|the|and|of|in|–)\b/g, " ")
      .replace(/[^a-z]+/g, " ").trim().split(/\s+/).filter((w) => w.length > 1).slice(0, 6);
    if (words.length < 2) return null;
    // its Arabic name is its federation's (owner 2026-11-27: «صلح الاسم العربي ل njpw خليه اسمه عرض ان جيه بي دبليو»);
    // not a monthly show of the list: no year added to it
    const f = fed.toUpperCase() === "IMPACT" ? "TNA" : fed.toUpperCase();
    program = { key: words.join("-"), fed: f, ar: FED_AR[f] || "", dur: 180 };
  }
  date = dayFirst(t, date, program.dow, now);
  // the show's own name: what comes before its date («AEW Dynamite Live 11/25/26 November 25th 2026» → «AEW Dynamite»);
  // a title that starts with its date («November 27th 2026 – NJPW World Tag League 2026») is named by what follows it
  // (owner 2026-11-27: «وشيل November 27th 2026 كمان»)
  const lead = new RegExp(`^\\s*(?:(?:${MONTHS.join("|")})\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+20\\d{2}|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS.join("|")}),?\\s+20\\d{2}|\\d{1,2}/\\d{1,2}/\\d{2,4})\\s*[–—:|-]?\\s*`, "i");
  // the source's own note about its post is no part of the name («Date Fix – WWE AAA NXT Worlds Collide Doomsday»)
  const body = t.replace(/^\s*(?:(?:date|time|link)s?\s+)?(?:fix(?:ed)?|updated?|corrected|correction)\s*[–—:|-]+\s*/i, "").replace(lead, "");
  const cut = body.search(new RegExp(`\\s[–-]\\s*\\d|\\b\\d{1,2}/\\d{1,2}/\\d{2,4}\\b|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b(?:${MONTHS.join("|")})\\b${lead.test(t) ? "" : "|\\b20\\d{2}\\b"}`, "i"));
  // the source's own words about its upload left out too (INCIDENTS 2026-12-11: «6AM EarlyAir WWE Smackdown Australia
  // Adfree» under SmackDown's title): the hour (it is the show's start, read by titleStart), «EarlyAir»/«EarlyStart»,
  // «Adfree», «Australia» (1max's early Australian airing of the same show)
  const name = (cut > 0 ? body.slice(0, cut) : body)
    .replace(/(?:^|\s)\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?(?:\s*(?:ET|EST|EDT|PT|PST|PDT|CT|GMT|UTC|UK|BST))?(?=\s|$)/gi, " ")
    .replace(/\b(?:watch|live|online|full show|free|stream(?:ing)?|early\s*air|early\s*start|ad[\s-]*free|australia)\b/gi, "")
    .replace(/^[\s–—|:-]+|[\s–—|:-]+$/g, "").replace(/\s+/g, " ").trim() || t;
  // a weekly program's name with more words than the program's own («WWE Raw John Cena Classic»): kept, so that a second
  // show of the same day can be told from the regular one (specialOf)
  const extra = weekly ? name.toLowerCase().replace(weekly, " ").replace(FED_ALL, " ").replace(/[^a-z]+/g, " ").trim().split(/\s+/)
    .filter((w) => w.length > 1 && !SHOW_NOISE.has(w)) : [];
  return { key: `${program.key}-${date}`, date, program, name, ...(extra.length ? { extra } : {}) };
}
const FED_ALL = /\b(?:wwe|aew|nxt|tna|impact|roh|njpw|wrestling)\b/gi;
const SHOW_NOISE = new Set(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "night", "nights", "live", "adfree", "ad", "free", "netflix", "australia", "early", "air", "earlyair", "start", "earlystart", "episode", "edition", "special", "show", "full", "online", "the", "on", "in", "from", "of", "and", "uk", "usa", "hd", "fhd"]);
/** A second show on a weekly program's day (INCIDENTS 2026-12-14: Raw came live from Perth at 6 AM ET, and the same day
 *  «WWE Raw John Cena Classic» from Orlando at Raw's 8 PM ET; both read as «raw-2026-12-14», so the Classic's time went
 *  on the Perth Raw — shown «soon at 3 AM» hours after it had aired — and the Classic had no page of its own; the owner:
 *  «المبارتين دول ليه مش معمولين»). Its own key and page, named by its own words; the regular show keeps the program's. */
export function specialOf(id: ShowId): ShowId {
  if (!id.extra?.length) return id;
  const key = `${id.program.key}-${id.extra.join("-")}`;
  return { ...id, key: `${key}-${id.date}`, program: { key, fed: id.program.fed, ar: "", dur: id.program.dur } };
}
/** The key of each post, a weekly program's second show of a day apart from the regular one: a post with words of its
 *  own is split off when the same day has a post of the program with none (or once split, it stays so) */
export function postKeys(items: { title: string; was?: string }[]): (string | null)[] {
  const ids = items.map((x) => identify(x.title));
  const plain = new Set(ids.filter((id) => id && !id.extra?.length).map((id) => id!.key));
  return ids.map((id, i) => {
    if (!id) return null;
    const sp = specialOf(id);
    return sp !== id && (plain.has(id.key) || items[i].was === sp.key) ? sp.key : id.key;
  });
}

// ── Time ───────────────────────────────────────────────────────────────────
const TZ: Record<string, string> = {
  et: "America/New_York", est: "America/New_York", edt: "America/New_York", eastern: "America/New_York",
  pt: "America/Los_Angeles", pst: "America/Los_Angeles", pdt: "America/Los_Angeles", pacific: "America/Los_Angeles",
  ct: "America/Chicago", cst: "America/Chicago", cdt: "America/Chicago", central: "America/Chicago",
  gmt: "UTC", utc: "UTC", uk: "Europe/London", bst: "Europe/London", jst: "Asia/Tokyo",
};
/** Milliseconds a zone is ahead of UTC at a moment */
export function tzOffset(ts: number, zone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ts));
  const g = (t: string) => Number((parts.find((p) => p.type === t) || { value: "0" }).value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second")) - Math.floor(ts / 1000) * 1000;
}
/** A wall-clock time in a zone → UTC milliseconds */
export function zoned(y: number, mo: number, d: number, h: number, mi: number, zone: string): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ts = guess - tzOffset(guess, zone);
  ts = guess - tzOffset(ts, zone);
  return ts;
}

export interface StartGuess { at: number; how: "countdown" | "text" | "usual" | "title" | "listed" | "fixed" }
/** When a show starts, from its page: the countdown the sources embed (habman / timeanddate), or «8PM ET» in its text */
/** The show itself, not the pre-show: «# KickOff Live @5AM ET. # Maincard Live @7AM ET.» — a page that gives both is the
 *  main card's (INCIDENTS 2026-12-12: Wrestlepalooza began at 7 AM ET and the page said it began at 5, the KickOff's
 *  countdown — the owner: «العرض لسه بادئ الساعة 2 بالظبط ليه باين انه شغال بقالوا ساعتين … متتكررش تاني») */
const PRE_SHOW = /kick\s*-?\s*off|pre\s*-?\s*show|early\s*prelims?|prelims?|countdown\s+to\s+kick/i;
const MAIN_SHOW = /main\s*-?\s*card|main\s*-?\s*show/i;
export function findStart(html: string, date: string | null): StartGuess | null {
  const h = decodeEntities(html).replace(/%20/g, " ");
  const plain = date ? stripTags(h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")) : "";
  // «Maincard Live @7AM ET», «Main Card: 8PM ET» — the main show's own time, before any countdown
  if (date) {
    const mm = plain.match(/main\s*-?\s*(?:card|show)[^.#\n]{0,24}?\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m\.?\s*(ET|EST|EDT|Eastern|PT|PST|PDT|Pacific|CT|CST|CDT|Central|GMT|UTC|UK|BST|JST)\b/i);
    if (mm) {
      let hh = Number(mm[1]) % 12; if (mm[3].toLowerCase() === "p") hh += 12;
      const [y, mo, d] = date.split("-").map(Number);
      return { at: zoned(y, mo, d, hh, Number(mm[2] || 0), TZ[mm[4].toLowerCase()]), how: "text" };
    }
  }
  // habman.com/mfl/countdown.php?m=11&d=25&y=2026&h=20&min=00&timezon e=eastern — a page may have two (KickOff, then
  // MainCard): the main card's, else the first that isn't a pre-show's, else the first
  const habs = [...h.matchAll(/habman\.com\/mfl\/countdown\.php\?([^'"]+)/gi)].map((x) => x[1]);
  const hab = habs.length ? [habs.find((q) => MAIN_SHOW.test(q)) || habs.find((q) => !PRE_SHOW.test(q)) || habs[0]] : null;
  if (hab) {
    const q = hab[0];
    const p = (k: string) => { const m = q.match(new RegExp(`(?:^|[?&;])${k}=([^&'"]*)`, "i")); return m ? m[1].trim() : ""; };
    const zone = TZ[(q.match(/timezon\s*e=([a-z]+)/i) || [])[1]?.toLowerCase() || "eastern"] || "America/New_York";
    const y = Number(p("y")), mo = Number(p("m")), d = Number(p("d")), hh = Number(p("h")), mi = Number(p("min") || 0);
    if (y > 2020 && mo && d && hh >= 0 && hh < 24) return { at: zoned(y, mo, d, hh, mi, zone), how: "countdown" };
  }
  // timeanddate.com/countdown/generic?iso=20261125T20&p0=263 (263 = New York)
  const tad = h.match(/timeanddate\.com\/countdown\/[a-z]+\?iso=(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})?[^'"]*?p0=(\d+)/i);
  if (tad && tad[6] === "263") return { at: zoned(Number(tad[1]), Number(tad[2]), Number(tad[3]), Number(tad[4]), Number(tad[5] || 0), "America/New_York"), how: "countdown" };
  if (!date) return null;
  const text = plain;
  const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m\.?\s*(ET|EST|EDT|Eastern|PT|PST|PDT|Pacific|CT|CST|CDT|Central|GMT|UTC|UK|BST|JST)\b/i);
  if (m) {
    let hh = Number(m[1]) % 12; if (m[3].toLowerCase() === "p") hh += 12;
    const [y, mo, d] = date.split("-").map(Number);
    return { at: zoned(y, mo, d, hh, Number(m[2] || 0), TZ[m[4].toLowerCase()]), how: "text" };
  }
  return null;
}
/** A start the source writes in the post's own title: «6AM EarlyAir WWE Smackdown Live Australia Adfree 12/11/26», «6PM ET
 *  EarlyStart – WWE Raw Live» — Eastern time unless it names another zone, on the show's date. It beats anything in the
 *  page (INCIDENTS 2026-12-11: SmackDown aired at 6 AM ET and the page counted down to 8 PM — the owner: «المفروض ان العرض
 *  ده كان شغال حاليا … مش عايز لاغبطة»). */
export function titleStart(title: string, date: string | null): StartGuess | null {
  if (!date) return null;
  const t = decodeEntities(title);
  const m = t.match(/(?:^|[\s(\[|–-])(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?(?=$|[\s)\]|–,-])(?:\s*(ET|EST|EDT|Eastern|PT|PST|PDT|Pacific|CT|CST|CDT|Central|GMT|UTC|UK|BST|JST)\b)?/i);
  if (!m) return null;
  const h12 = Number(m[1]), mi = Number(m[2] || 0);
  if (h12 < 1 || h12 > 12 || mi > 59) return null;
  const hh = (h12 % 12) + (m[3].toLowerCase() === "p" ? 12 : 0);
  const [y, mo, d] = date.split("-").map(Number);
  return { at: zoned(y, mo, d, hh, mi, TZ[(m[4] || "et").toLowerCase()] || "America/New_York"), how: "title" };
}

// ── The announced times ────────────────────────────────────────────────────
/** Fightful's «Preview, Start Time, How To Watch» post of each show day, its time read beside the source's (INCIDENTS #1936:
 *  Raw of 28 December began at 7 PM ET, 2 in Cairo; 1max's page kept its usual «8PM ET» and the section said 3 — the owner:
 *  «عرض الرو بادئ من الساعة 2 ليه لسه بادئ حالا في الايف 3»). */
const LISTED_URL = "https://www.fightful.com/wp-json/wp/v2/posts?search=start+time+how+to+watch&per_page=20&_fields=date_gmt,title,content";
/** t: Fightful's; wwe: the federation's own pages; site: AEW's and TNA's own, used where Fightful says nothing; seen: when each last answered */
export interface ListedTimes { at?: number; t?: Record<string, number>; wwe?: Record<string, number>; site?: Record<string, number>; seen?: Record<string, number> }
/** A post before the show itself, with its own hour: «AEW Full Gear Tailgate Brawl Preview, Start Time» */
const LISTED_PRE = /tailgate|buy[\s-]*in|kick\s*-?\s*off|pre\s*-?\s*show|zero hour|countdown to/i;
/** A start that the source and Fightful both have wrong or don't have, corrected here by the hourly round after two other sources
 *  agree: show key → UTC start, e.g. "raw-2026-12-28": "2026-12-29T00:00:00Z" (INCIDENTS #1938). Only the owner's panel wins over it. */
export const FIXED_TIMES: Record<string, string> = {
  // New Year's Smash, on a Friday afternoon: 3:45 PM ET (Fightful's card story and F4W's start times; AEW's own page has the arena at 3:30)
  "dynamite-2027-01-01": "2027-01-01T20:45:00Z",
};
/** Which shows such a post is about and when they begin, by show key; {} when it says neither clearly */
export function listedTimes(post: { date_gmt?: string; title?: string; content?: string }): Record<string, number> {
  const title = decodeEntities(String(post.title || ""));
  if (!/start time/i.test(title) || LISTED_PRE.test(title)) return {};
  const md = title.match(/\((\d{1,2})\/(\d{1,2})\)/);
  const posted = Date.parse(String(post.date_gmt || "") + "Z");
  if (!md || !Number.isFinite(posted)) return {};
  // the title has no year: the post's own, or the next one's for a January show posted in December
  let y = new Date(posted).getUTCFullYear();
  if (Date.UTC(y, Number(md[1]) - 1, Number(md[2])) < posted - 30 * 86_400_000) y++;
  const date = iso(y, Number(md[1]), Number(md[2]));
  if (!date || Math.abs(Date.parse(date) - posted) > 4 * 86_400_000) return {};
  // «Time: 7 pm ET», «Time: 8 pm ET, Buy In at 6:30 PM ET» (the show's first), «Time: 8 pm ET (US), 6 am ET (International)»
  // (the live broadcast, the one the streams carry)
  const line = (stripTags(String(post.content || "")).match(/\bTime:\s*(.{0,120})/i) || [])[1] || "";
  const T = "(\\d{1,2})(?::(\\d{2}))?\\s*([ap])\\.?m\\.?\\s*(?:ET|EST|EDT|Eastern)\\b";
  const m = line.match(new RegExp("^[^()]*(?:\\([^)]*\\)[^()]*)*?" + T + "\\s*\\(International\\)", "i")) || line.match(new RegExp("^" + T, "i"));
  if (!m) return {};
  const h12 = Number(m[1]), mi = Number(m[2] || 0);
  if (h12 < 1 || h12 > 12 || mi > 59) return {};
  const [yy, mo, d] = date.split("-").map(Number);
  const at = zoned(yy, mo, d, (h12 % 12) + (m[3].toLowerCase() === "p" ? 12 : 0), mi, "America/New_York");
  const name = title.split(/,?\s*(?:preview|start time)/i)[0];
  const id = identify(`${name} ${mo}/${d}/${yy}`);
  const out: Record<string, number> = {};
  if (id) out[id.key] = at;
  return out;
}
// The federations' own sites (owner 2026-12-29: «انت ممكن تعرف المواعيد من الموقع نفسه» — wwe.com, allelitewrestling.com,
// tnawrestling.com). myaew.com says no hour to a visitor who isn't signed in.
const WWE_PAGE: Record<string, string> = { raw: "raw", smackdown: "smackdown", nxt: "wwenxt" };
/** «<a href="/shows/raw/2026-12-28">Raw Preview for <time datetime="2026-12-29T00:00:00+00:00">» on wwe.com/shows/raw */
export function wweTimes(html: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of String(html).matchAll(/href="\/shows\/(raw|smackdown|wwenxt)\/(\d{4}-\d{2}-\d{2})"[^>]*>\s*[^<>]{0,60}\b(?:Preview|Results)\s+for\s*<time datetime="([^"]+)"/gi)) {
    const at = Date.parse(m[3]);
    if (Number.isFinite(at) && at >= Date.parse(m[2]) - 86_400_000 && at < Date.parse(m[2]) + 36 * 3_600_000) out[`${m[1] === "wwenxt" ? "nxt" : m[1].toLowerCase()}-${m[2]}`] = at;
  }
  return out;
}
const ARENA_ZONE: Record<string, string> = { et: "America/New_York", ct: "America/Chicago", mt: "America/Denver", mst: "America/Phoenix", pt: "America/Los_Angeles" };
/** «January 6, 2027 6:30pm CT AEW Dynamite: Cedar Park» on AEW's events page: the arena's hour, half an hour before the
 *  broadcast. Close, not exact (3:30 for a 3:45 broadcast on 1 January 2027), so only where nothing says the broadcast's own */
export function aewTimes(html: string): Record<string, number> {
  const text = stripTags(String(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " "));
  const out: Record<string, number> = {};
  for (const m of text.matchAll(new RegExp(`\\b(${MONTHS.join("|")}) (\\d{1,2}), (20\\d\\d) (\\d{1,2}):(\\d{2})\\s*([ap])m (ET|CT|MT|MST|PT) AEW (Dynamite|Collision)\\b`, "gi"))) {
    const y = Number(m[3]), mo = MONTHS.indexOf(m[1].toLowerCase()) + 1, d = Number(m[2]), date = iso(y, mo, d);
    if (!date) continue;
    const at = zoned(y, mo, d, (Number(m[4]) % 12) + (m[6].toLowerCase() === "p" ? 12 : 0), Number(m[5]), ARENA_ZONE[m[7].toLowerCase()]) + 30 * 60_000;
    out[`${m[8].toLowerCase()}-${date}`] = at;
  }
  return out;
}
/** «NEW EPISODES OF iMPACT! USA Thursdays 9pm ET» on TNA's home page, for the given show dates */
export function tnaTimes(html: string, dates: string[]): Record<string, number> {
  const m = stripTags(html).match(/new episodes of impact!?\s*USA\s+(\w+day)s\s+(\d{1,2})(?::(\d{2}))?\s*([ap])m\s*ET\b/i);
  const out: Record<string, number> = {};
  if (m) for (const date of dates) {
    const [y, mo, d] = date.split("-").map(Number);
    if (new Date(Date.UTC(y, mo - 1, d)).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }).toLowerCase() !== m[1].toLowerCase()) continue;
    out[`tna-${date}`] = zoned(y, mo, d, (Number(m[2]) % 12) + (m[4].toLowerCase() === "p" ? 12 : 0), Number(m[3] || 0), "America/New_York");
  }
  return out;
}
/** One announced time per show. Where Fightful and wwe.com differ the earlier one is the live broadcast: both times it happened
 *  the show came from Australia, and one of them gave the American evening replay (SmackDown 12-11, Raw 12-14) */
export function announced(l: ListedTimes | undefined): Record<string, number> {
  const out: Record<string, number> = { ...(l?.site || {}), ...(l?.t || {}) };
  for (const [k, v] of Object.entries(l?.wwe || {})) out[k] = l?.t?.[k] ? Math.min(l.t[k], v) : v;
  return out;
}
/** Fightful now and then takes 20 seconds to answer, and the next try a quarter of one (INCIDENTS #1939): ask a second time */
export const readTwice = async (read: () => Promise<string>): Promise<string> => (await read()) || (await read());
/** Read every half hour while a show is within a day; a site that doesn't answer keeps what it said before */
async function refreshListed(old: ListedTimes, shows: Record<string, Show>, now: number): Promise<ListedTimes> {
  if (old.at && old.seen && now - old.at < 30 * 60_000) return old;
  const near = Object.values(shows).filter((s) => s.srcs.length && now < s.end && s.start - now < 26 * 3_600_000);
  if (!near.length) return old;
  const seen = { ...(old.seen || {}) };
  const keep = (a: Record<string, number> | undefined, b: Record<string, number>) => Object.fromEntries(Object.entries({ ...(a || {}), ...b }).filter(([, v]) => v > now - ENDED_KEEP));
  const page = async (name: string, url: string) => {
    const text = await readTwice(async () => { const r = await get(url, 10000); return r && r.ok ? r.text().catch(() => "") : ""; });
    if (text) seen[name] = now;
    return text;
  };
  const progs = new Set(near.map((s) => s.prog));
  const [ff, aew, tna, ...wwe] = await Promise.all([
    page("fightful", LISTED_URL),
    progs.has("dynamite") || progs.has("collision") ? page("aew", "https://www.allelitewrestling.com/events") : "",
    progs.has("tna") ? page("tna", "https://tnawrestling.com/") : "",
    ...[...progs].filter((p) => WWE_PAGE[p]).map((p) => page("wwe", `https://www.wwe.com/shows/${WWE_PAGE[p]}`)),
  ]);
  let posts: any = null;
  try { posts = JSON.parse(ff); } catch {}
  const t: Record<string, number> = {};
  if (Array.isArray(posts)) for (const p of posts.reverse()) Object.assign(t, listedTimes({ date_gmt: p?.date_gmt, title: p?.title?.rendered, content: p?.content?.rendered }));
  return {
    at: now, t: keep(old.t, t), wwe: keep(old.wwe, Object.assign({}, ...wwe.map(wweTimes))),
    site: keep(old.site, { ...aewTimes(aew), ...tnaTimes(tna, near.filter((s) => s.prog === "tna").map((s) => s.date)) }), seen,
  };
}
/** The usual start of a weekly US show (8 PM Eastern on its date) when no page says it */
export function usualStart(p: Program, date: string): StartGuess | null {
  if (p.ple || p.dow == null) return null;
  const [y, mo, d] = date.split("-").map(Number);
  return { at: zoned(y, mo, d, 20, 0, "America/New_York"), how: "usual" };
}

// ── Links ──────────────────────────────────────────────────────────────────
export interface RawLink { url: string; label: string; group: string; q: string; embed: boolean }
const BAD_HOST = /(?:^|\.)(?:timeanddate\.com|habman\.com|google\.[a-z.]+|googlesyndication\.com|doubleclick\.net|facebook\.com|twitter\.com|x\.com|t\.me|telegram\.me|discord\.gg|discord\.com|instagram\.com|whatsapp\.com|reddit\.com|pinterest\.com|gmpg\.org|wordpress\.org|wp\.com|gravatar\.com|addtoany\.com|disqus\.com|youtube\.com|youtu\.be)$/i;
const LIVE_WORDS = /\blive\b|\bstream|catch\s*up|\bch(?:annel)?\s*\d|\bserver\b/i;
const NOT_LIVE_WORDS = /\bparts?\b|full\s*show|fullshow|replay|download|highlight|preview|countdown|match\s*card|matchcard|back to|request|telegram|discord|join|whatsapp|comment|login|register|\bv2\b|1hr/i;

export function quality(s: string): string {
  if (/\bFHD\b|1080/i.test(s)) return "FHD";
  if (/\bHD\b|720/i.test(s)) return "HD";
  if (/\bSD\b|480/i.test(s)) return "SD";
  if (/\bLQ\b|\bLD\b|360|240/i.test(s)) return "LQ";
  return "";
}
function absUrl(u: string): string | null {
  u = decodeEntities(u).trim();
  if (u.startsWith("//")) u = "https:" + u;
  if (!/^https?:\/\//i.test(u)) return null;
  try { return new URL(u).toString(); } catch { return null; }
}
/** A link hidden as base64 (twice, sometimes thrice) in data-src (watchwrestling.re) */
export function unhide(v: string): string | null {
  let x = v.trim();
  for (let i = 0; i < 4; i++) {
    if (/^(?:https?:)?\/\//i.test(x)) return absUrl(x);
    if (!/^[A-Za-z0-9+/=_-]{12,}$/.test(x)) return null;
    try { x = atob(x.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (x.length % 4)) % 4)); } catch { return null; }
  }
  return /^(?:https?:)?\/\//i.test(x) ? absUrl(x) : null;
}

/** The post's own body: its article, plus the box a script writes into it after load (watchwrestling.ae) */
export function postBody(html: string): string {
  const s = String(html || "");
  let i = s.search(/class=["'][^"']*\bentry-content\b/);
  if (i < 0) i = s.search(/<article\b/);
  let body = i < 0 ? s : s.slice(i);
  const end = body.search(/end \.entry-content|id=["'](?:extras|post-extra-info|respond|comments)["']|<footer\b|class=["'][^"']*\brelated-posts\b/);
  if (end > 0) body = body.slice(0, end);
  const boxes = [...s.matchAll(/append\(\s*"(<textarea[\s\S]*?<\/textarea>)"\s*\)/g)].map((m) => m[1].replace(/\\"/g, '"').replace(/\\\//g, "/"));
  return body + boxes.join("\n");
}

/** Every live stream link of a post, in page order, with the heading it sits under */
export function extractLinks(html: string, sourceHost: string): RawLink[] {
  const body = postBody(html);
  const out: RawLink[] = [];
  const seen = new Set<string>();
  let group = "";
  const re = /<(h[1-6]|span|strong|b)\b[^>]*>([\s\S]{1,300}?)<\/\1>|<a\b([^>]*)>([\s\S]*?)<\/a>|<iframe\b([^>]*)>/gi;
  for (const m of body.matchAll(re)) {
    if (m[1]) {
      const t = stripTags(m[2]);
      if (t && t.length <= 90 && /[a-z]/i.test(t) && !/<a\b/i.test(m[2])) group = t;
      continue;
    }
    const attrs = m[3] ?? m[5] ?? "";
    const attr = (k: string) => (attrs.match(new RegExp(`\\b${k}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, "i")) || [])[2] || "";
    const isFrame = m[5] != null;
    const label = isFrame ? "" : stripTags(m[4] || "");
    const raw = isFrame ? (attr("data-litespeed-src") || attr("data-src") || attr("data-lazy-src") || attr("src")) : (attr("href") || "");
    let url = raw && !raw.startsWith("#") && !/^javascript:/i.test(raw) ? absUrl(raw) : null;
    if (!url && !isFrame) { const hidden = attr("data-src") || attr("data-href") || attr("data-url"); if (hidden) url = unhide(hidden); }
    if (!url) continue;
    let host = "";
    try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { continue; }
    if (BAD_HOST.test(host) || host === sourceHost || host.endsWith("." + sourceHost)) continue;
    if (/\.(?:jpe?g|png|gif|webp|svg|css|js)(?:\?|$)/i.test(url)) continue;
    const ctx = `${group} ${label}`;
    if (!LIVE_WORDS.test(ctx) || NOT_LIVE_WORDS.test(ctx)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    out.push({ url, label, group, q: quality(label) || quality(group), embed: isFrame });
  }
  return out;
}

export function ogImage(html: string): string | null {
  const m = String(html).match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || String(html).match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  return m ? absUrl(m[1]) : null;
}

// ── State ──────────────────────────────────────────────────────────────────
export interface SourceState { id: string; host: string; okAt?: number; fails?: number; err?: string; movedFrom?: string; movedAt?: number; fp?: { name: string; desc: string }; fpAt?: number; sweepAt?: number; sweepIdx?: number }
export interface PostState { src: string; id: number; url: string; title: string; mod: string; key: string; date: string; seenAt: number; readAt?: number; start?: StartGuess | null; links?: RawLink[]; img?: string | null; was?: string[] }
export interface PubLink { u: string; q: string; s: number; n: number; e?: 1; at: number }
export interface Show {
  key: string; slug: string; date: string; fed: string; prog: string; ar: string; name: string; ple?: boolean;
  start: number; how: string; end: number; img?: string | null; srcImg?: string | null; srcs: string[]; links: PubLink[];
  firstAt: number; page?: "pending" | "done" | "gone"; pageAt?: number; pageRev?: number; pageV?: number; pageStart?: number; pageT?: string; imgTry?: number;
  /** the source picture `img` was made from: another one now means the show's picture is to be made again */
  imgSrc?: string; moved?: 1;
}
export interface LiveState { sources: Record<string, SourceState>; posts: Record<string, PostState>; shows: Record<string, Show>; manual: Manual; health?: Health; fights?: FightState; listed?: ListedTimes }
/** Each server as the check found it (.github/workflows/live-check.yml opens it like a visitor, every ten minutes around
 *  a show): playing or not, how long until the picture came, and the picture's real height */
export type Health = Record<string, { ok: 0 | 1; ms: number; h?: number; at: number }>;
const HEALTH_FRESH = 40 * 60_000;

const ENDED_KEEP = 3 * 86_400_000;      // an ended show's page stays three days, then goes
const HORIZON = 8 * 86_400_000;         // shows further away than this are not listed yet
const GRACE = 30 * 60_000;              // a show stays «live» this long after its usual length

/** A post of a past day stays while its show's page is on the site: until three days after the show, and after that until
 *  the run that removes the page (INCIDENTS #1605: the posts went first, the show left the state with its page still
 *  «done», and the page stayed on the site and in the sitemap for weeks instead of turning into the program's page) */
export function keepPost(p: { date: string }, show: { end: number; page?: string } | undefined, minDate: string, now: number): boolean {
  if (p.date >= minDate) return true;
  return !!show && (now < show.end + ENDED_KEEP || show.page === "done");
}
/** The posts of each show merged into one show: the most trusted start, every link of every source, deduplicated */
export function mergeShows(posts: PostState[], prev: Record<string, Show>, now: number, listed: Record<string, number> = {}, fixed: Record<string, string> = FIXED_TIMES): Record<string, Show> {
  const by = new Map<string, PostState[]>();
  for (const p of posts) { if (!by.has(p.key)) by.set(p.key, []); by.get(p.key)!.push(p); }
  const out: Record<string, Show> = {};
  for (const [key, ps] of by) {
    let id = identify(ps[0].title);
    if (!id) continue;
    if (key !== id.key) { const sp = specialOf(id); if (sp.key === key) id = sp; }
    const old = prev[key];
    const rankOf = (src: string) => (SOURCES.find((s) => s.id === src) || { rank: 9 }).rank;
    ps.sort((a, b) => rankOf(a.src) - rankOf(b.src));
    // start: the hour in the source's own title, then the announced one, then its countdown, then a «8 PM ET» in its text
    // (written the same every week), then the usual time; among equals, what most sources say
    const weight = { fixed: 6, title: 5, listed: 4, countdown: 3, text: 2, usual: 1 } as const;
    const starts = ps.map((p) => titleStart(p.title, id.date) || p.start).filter(Boolean) as StartGuess[];
    if (listed[key]) starts.push({ at: listed[key], how: "listed" });
    if (Date.parse(fixed[key] || "")) starts.push({ at: Date.parse(fixed[key]), how: "fixed" });
    const fallback = usualStart(id.program, id.date);
    if (fallback) starts.push(fallback);
    if (!starts.length) continue;
    const best = Math.max(...starts.map((s) => weight[s.how]));
    const votes = new Map<number, number>();
    for (const s of starts) if (weight[s.how] === best) votes.set(s.at, (votes.get(s.at) || 0) + 1);
    const start = [...votes.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    const how = starts.find((s) => s.at === start && weight[s.how] === best)!.how;
    const end = start + id.program.dur * 60_000 + GRACE;
    // links: each source numbered by when it first had links, each link keeps when it first appeared
    const srcs = old ? [...old.srcs] : [];
    const links: PubLink[] = [];
    const known = new Map((old?.links || []).map((l) => [l.u, l] as const));
    const per = new Map<number, number>();
    for (const p of ps) {
      if (!p.links || !p.links.length) continue;
      if (!srcs.includes(p.src)) srcs.push(p.src);
    }
    const ordered = [...ps].sort((a, b) => srcs.indexOf(a.src) - srcs.indexOf(b.src));
    const seenUrl = new Set<string>();
    for (const p of ordered) {
      const s = srcs.indexOf(p.src) + 1;
      if (!s) continue;
      for (const l of p.links || []) {
        if (seenUrl.has(l.url)) continue;
        seenUrl.add(l.url);
        const n = (per.get(s) || 0) + 1; per.set(s, n);
        links.push({ u: l.url, q: l.q, s, n, ...(l.embed ? { e: 1 as const } : {}), at: known.get(l.url)?.at || now });
      }
    }
    // the picture: one made for this episode (an upload of this month) before a program's standing one
    const ym = id.date.slice(0, 7).replace("-", "/");
    const imgs = ps.map((p) => p.img).filter(Boolean) as string[];
    const srcImg = imgs.find((u) => u.includes(`/uploads/${ym}/`)) || imgs[0] || null;
    out[key] = {
      key, slug: slugOf(id), date: id.date, fed: id.program.fed, prog: id.program.key, ar: id.program.ar || "", name: id.name,
      ...(id.program.ple ? { ple: true } : {}),
      start, how, end, srcImg, img: old?.img || null, srcs,
      links, firstAt: old?.firstAt || now, ...(old?.page ? { page: old.page, pageAt: old.pageAt, ...(old.pageRev ? { pageRev: old.pageRev } : {}), ...(old.pageV ? { pageV: old.pageV } : {}), ...(old.pageStart ? { pageStart: old.pageStart } : {}) } : {}),
      ...(old?.imgTry ? { imgTry: old.imgTry } : {}), ...(old?.imgSrc ? { imgSrc: old.imgSrc } : {}),
    };
  }
  // a show no post is about any more, because its post was corrected to another date or show: off the section at once and
  // its page away (INCIDENTS 2026-12-15: Worlds Collide, first posted for the 15th then corrected to the 16th, stood
  // twice beside NXT; the owner: «وفي تكرار في البثوث»)
  const left = new Set(posts.flatMap((p) => p.was || []));
  for (const [key, s] of Object.entries(prev)) if (!out[key] && left.has(key) && now < s.end + ENDED_KEEP) out[key] = { ...s, moved: 1 };
  // a show whose posts left the sources' first page stays until its end (and its page's three days)
  for (const [key, s] of Object.entries(prev)) if (!out[key] && now < s.end + ENDED_KEEP) out[key] = s;
  return out;
}

/** The page address of a show: «dynamite-25-11-2026» like the shows' own pages */
export function slugOf(id: ShowId): string {
  const [y, m, d] = id.date.split("-");
  return `${id.program.key}-${d}-${m}-${y}`.replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-");
}

/** The Arabic name the site shows: «عرض داينامايت» (the owner, 2026-11-25: «عرض» before the name); a name the owner wrote
 *  that already starts with it is kept as he wrote it */
export function arabicTitle(s: Pick<Show, "ar" | "name" | "fed"> & { ownT?: 1; ple?: boolean | 1; date?: string }): string {
  if (!s.ar) return englishName(s);
  if (s.ownT) return s.ar;
  const t = /^عرض\s/.test(s.ar) ? s.ar : `عرض ${s.ar}`;
  return withYear(t, s);
}
/** A monthly show (a premium live event) carries its year in its name, Arabic and English: «عرض سيرفايفر سيريس 2026»,
 *  «WWE Survivor Series WarGames 2026» (owner 2026-11-26: «للبثوث ال زي دي الشهرية ينضاف فيها السنة») */
function withYear(t: string, s: { ple?: boolean | 1; date?: string }): string {
  const y = (s.date || "").slice(0, 4);
  return s.ple && /^\d{4}$/.test(y) && !/\b(?:19|20)\d{2}\b/.test(t) ? `${t} ${y}` : t;
}
export function englishName(s: { name: string; ple?: boolean | 1; date?: string }): string { return withYear(s.name, s); }
/** The show's date for the English line, day first: «28/11/2026» (owner 2026-11-26: «الاسم بالانجليزي يكون اسم العرض
 *  وتاريخه») — the show's own date, the one in its address */
export function enDate(date: string): string { const m = String(date || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ""; }

export type Status = "soon" | "live" | "ended";
export function statusOf(s: Pick<Show, "start" | "end">, now: number): Status {
  return now >= s.end ? "ended" : now >= s.start ? "live" : "soon";
}

// ── Playing on the site ─────────────────────────────────────────────────────
/** The address that plays a stream link inside our own page, or null when it plays only on its own site.
 *  Checked in a browser 2026-11-25: sawlivenow.com's embed plays framed on any site (the sources' own pages only frame
 *  it, with ads around); dailypudding's «alpha.php?live=chNN_Q» is that embed wrapped in ads; techfunlife's
 *  «line=1080NN_Q» is the same channel behind a human check and refuses framing; blog.djt2.com short links open an ad
 *  page and refuses framing (X-Frame-Options SAMEORIGIN, 2026-11-26) — its player sits behind the ad wall, which is
 *  never gone around; dramavideo.se allows framing. */
export function playable(u: string): string | null {
  let url: URL;
  try { url = new URL(u); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const ch = (v: string | null | undefined) => (v && /^ch\d{1,4}_[A-Z]{2,3}$/.test(v) ? `https://www.sawlivenow.com/embed/${v}/` : null);
  if (host === "sawlivenow.com") return ch((url.pathname.match(/^\/embed\/([^/]+)\/?$/) || [])[1]);
  const live = url.searchParams.get("live");
  if (live) return ch(live);
  // afiyukent.one's «watch.php?id=ch87_SD&host=sawlive» (watchwrestlingtv, 2026-11-26) names the same embed in its address
  if (/^sawlive/i.test(url.searchParams.get("host") || "")) return ch(url.searchParams.get("id"));
  if (host === "dramavideo.se" || host.endsWith(".dramavideo.se")) return "https://" + url.host + url.pathname + url.search;
  return null;
}

/** 1max's «CatchUp» buttons (techfunlife's player, «line=108087_HD» / «line=83_FHD»), kept as servers that open on their
 *  own site: behind a robot check that can't sit in a frame (owner 2026-11-26, «انا عايزك تضيف النسخ دي كلها ضيف ال تقدر
 *  عليه مباشر والباقي عادي خاريجي») */
export function outerLink(u: string): string | null {
  let url: URL;
  try { url = new URL(u); } catch { return null; }
  // realfight's «CatchUp» buttons (visualnewshub.com, «line=108089_SD»), the same kind (owner 2026-12-11: «حط كل السيرفرات
  // ال في ريل فايت منظمة زي ما هي معمولة في العروض المصارعة التانية»)
  if (url.protocol !== "https:" || !["techfunlife.com", "visualnewshub.com"].includes(url.hostname.replace(/^www\./, "").toLowerCase())) return null;
  return /^\d{1,8}_[A-Z]{2,3}$/.test(url.searchParams.get("line") || "") ? url.toString() : null;
}

// ── Fights: UFC and PFL (owner 2026-12-11: «ضيف كمان الموقع ده ولكن لبثوث المباشرة عروض ufc وغيرها … ضيف فيها برده نفس
//    عدد السيرفرات واعمل كل حاجة شبه الموقع ال 1max … الموقع ده تابع 1max»; «متنساش اهم حاجة الاحترافية والدقة») ──────────
// realfight.top is 1max's site for fights, and every page of it sits behind a Cloudflare robot check that the bot never
// goes around. So, for exact times and nothing guessed:
//   • the card and its times come from ESPN's public schedule: each bout carries its own start, so the show starts with
//     the first bout (the early prelims) and ends three hours after the last block's start (the main card)
//   • the servers are realfight's own live channels, SD·LQ·HD, as its pages name them (read 2026-12-31, INCIDENTS #2007):
//     every UFC card «#87 & 88 HD SD LQ Channels» (all eight on it, August to December), a boxing card «Stream 89/90» (its
//     link «meu=89-90», Fury vs Joshua) — from a day before the card, like the source posts them; plus whatever live link 1max's own fight page carries while a UFC card
//     is on (/busy/ufc.php, where realfight's «If links doesnt load, Go Here» points; after the card it holds the replay,
//     which extractLinks leaves out)
//   • realfight's «CatchUp» buttons (visualnewshub.com) are listed after them, opening on their own page like 1max's on
//     the wrestling shows (owner 2026-12-11, «حط كل السيرفرات»); they answer «404» before the card is under way
//   • boxing (owner 2026-12-31: «خلي دايما يكون في متابعة من موقع realfight»): the cards and hours come from Bad Left Hook's
//     weekly schedule, which has every boxing card realfight listed that summer and winter — boxingCards() below. A card the
//     owner adds in the panel still wins
//   • PFL: realfight has carried none since February 2024 (its own search, 2026-12-31), so a PFL card is listed only when a
//     post of 1max's for its day says it is on; the owner can always add one in the panel
export interface FightEvent { id: string; lg: string; name: string; date: string; start: number; last: number; links?: RawLink[]; readAt?: number; img?: string; imgAt?: number; ar?: string; gone?: 1 }
/** ar: the boxers' names in Arabic, from editorial/live-names.json (the news bot writes the missing ones: scripts/live-names.ts) */
export interface FightState { at?: number; ok?: number; err?: string; ev?: FightEvent[]; posts?: FightPost[]; boxAt?: number; boxOk?: number; boxErr?: string; ar?: Record<string, string>; arAt?: number }
/** A post of 1max that sends to realfight's page of a card («December 11th MMA Bxxing» → realfight.top/tyson-fury-vs-…):
 *  1max gives it the card's picture, the way it gives each wrestling show its own (owner 2026-12-11: «وليه مش واخد الصور
 *  بتاعتهم زي ما هي معمولة في عروض المصارعة في وان ماكس») */
export interface FightPost { id: number; title: string; link: string; date: string; media: number; img?: string; imgAt?: number }
export const FIGHT_LEAGUES: { lg: string; fed: string; ar: string }[] = [
  { lg: "ufc", fed: "UFC", ar: "يو إف سي" },
  { lg: "pfl", fed: "PFL", ar: "بي إف إل" },
];
/** realfight's live channels, in the site's usual order (HD, SD, LQ; 89 before 90 as realfight lists them) */
export const FIGHT_CHANNELS = ["ch89_HD", "ch89_SD", "ch89_LQ", "ch90_HD", "ch90_SD", "ch90_LQ"];
/** …and the ones it gives every UFC card: «#87 & 88 HD SD LQ Channels» */
export const UFC_CHANNELS = ["ch87_HD", "ch87_SD", "ch87_LQ", "ch88_HD", "ch88_SD", "ch88_LQ"];
/** Feds whose cards take realfight's channels: a card the owner adds by hand under one of them gets them too */
export const FIGHT_FEDS = new Set(["UFC", "PFL", "BOXING", "MMA"]);
/** realfight's channels as a show's links, numbered in order */
export function fightChannelLinks(at: number, fed = ""): PubLink[] {
  return fightRaw(fed).map((l, i) => ({ u: l.url, q: l.q, s: 1, n: i + 1, at }));
}
/** Every server of realfight's fight page: «Stream 89/90» (sawlive, plays here) and «CatchUp 89/90» (its own player at
 *  visualnewshub.com, opens on its own page — listed after, like 1max's CatchUp on the wrestling shows; realfight says
 *  of it «Replay HalfWay Into Live | After Live»: it opens once the card is under way) */
export function fightRaw(fed = ""): { url: string; q: string; embed: boolean }[] {
  const ufc = fed.toUpperCase() === "UFC", chans = ufc ? UFC_CHANNELS : FIGHT_CHANNELS, meu = ufc ? "87-88" : "89-90";
  const q = (c: string) => quality(c.replace(/^ch\d+_/, ""));
  return chans.map((c) => ({ url: `https://www.sawlivenow.com/embed/${c}/`, q: q(c), embed: false }))
    .concat(chans.map((c) => ({ url: `https://visualnewshub.com/realism.php?minify=gloria&line=1080${c.slice(2)}&meu=${meu}`, q: q(c), embed: false })));
}
const FIGHT_LINKS_BEFORE = 24 * 3_600_000;   // realfight posts a card's page, channels and all, about a day before it
const FIGHT_TAIL = 3 * 3_600_000;            // the main card: its block's start + three hours
const FIGHT_EVERY = 30 * 60_000;             // the schedule is read every half hour

/** The calendar day of a moment in New York, «2026-12-12» — the date the cards go by, like the wrestling shows */
export function etDate(ts: number): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ts));
  return p.slice(0, 10);
}
/** The cards of one league from ESPN's scoreboard: name, the first bout's start, the last block's start */
export function fightEvents(json: any, lg: string): FightEvent[] {
  const out: FightEvent[] = [];
  for (const e of (json && Array.isArray(json.events) ? json.events : [])) {
    const times = (Array.isArray(e?.competitions) ? e.competitions : []).map((c: any) => Date.parse(c?.date || "")).filter((t: number) => Number.isFinite(t));
    if (!times.length) { const t = Date.parse(e?.date || ""); if (Number.isFinite(t)) times.push(t); }
    const name = String(e?.name || "").replace(/\s+/g, " ").trim();
    if (!e?.id || !name || !times.length) continue;
    const start = Math.min(...times), last = Math.max(...times);
    out.push({ id: `${lg}-${e.id}`, lg, name, date: etDate(start), start, last });
  }
  return out;
}

// ── Boxing: Bad Left Hook's weekly schedule (its own feed, new every Sunday) ──
// Each day is a heading («Saturday, December 19th») and each show worth its own coverage another under it, with where it is
// shown and its hour: «Anthony Cacace vs Nick Ball (DAZN, 2:00 pm ET)». Compared on 2026-12-31 with realfight's own list:
// every show realfight carried is there, and what realfight left out were the small ones — a Friday or Sunday card that
// isn't a pay-per-view (Azim 4 Dec, Ruiz 4 Sep, Yoka–Miller 20 Dec) and those of a small service (ProBox, RedneckBrawl.TV).
export const BOX_FEED = "https://www.badlefthook.com/rss/boxing-schedule/index.xml";
const BOX_EVERY = 2 * 3_600_000;
const BOX_TV = /\b(?:dazn|espn|tnt|prime|netflix|paramount|peacock|hbo|showtime|fox|cbs|nbc)\b/i;
const BOX_BIG = /\bppv\b|pay.per.view|netflix/i;
/** The two boxers of «A vs B», without a rematch's number or a second fight of the same show; [] when it isn't a fight */
export function boxers(name: string): string[] {
  const one = name.replace(/^.*?:\s*/, "").split(/\s+and\s+(?=.*\bvs\b)/i)[0];
  const m = one.match(/^(.+?)\s+vs\.?\s+(.+?)(?:\s+(?:\d|I{2,3}|IV))?$/i);
  return m ? [m[1], m[2]].map((n) => n.replace(/["“”«»]/g, "").replace(/\s+/g, " ").trim()) : [];
}
/** A boxer's family name for an address: «Chris Eubank Jr» → «eubank», «Cédric Doumbé» → «doumbe» */
export function familyName(n: string): string {
  const w = n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase().replace(/['’.]/g, "").split(/[^a-z]+/).filter((x) => x && !/^(?:jr|sr|ii|iii|iv)$/.test(x));
  return w[w.length - 1] || "";
}
/** The boxing cards of the feed (or of one of its pages) that realfight would carry, one at a time on its two channels:
 *  of two at the same hour, the pay-per-view one, else the first listed */
export function boxingCards(xml: string, now = Date.now()): FightEvent[] {
  const out: (FightEvent & { big: boolean })[] = [];
  const entries = /<entry\b/.test(xml) ? [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/g)].map((m) => m[0]) : [xml];
  for (const e of entries) {
    const pub = Date.parse((e.match(/<published>([^<]+)/) || [])[1] || "") || now;
    const html = /<h[2-4]\b/.test(e) ? e : decodeEntities(e);
    let day = "", sat = false;
    for (const m of html.matchAll(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
      const t = decodeEntities(m[2].replace(/<[^>]+>/g, "")).replace(/[\s\u00a0]+/g, " ").trim();
      const d = t.match(new RegExp(`^(mon|tues|wednes|thurs|fri|satur|sun)day,? (${MONTHS.join("|")}) (\\d{1,2})(?:st|nd|rd|th)?\\b`, "i"));
      if (d) {
        // the year of the day nearest the post: a January week posted in December is next year's
        const y0 = Number(etDate(pub).slice(0, 4)), mo = MONTHS.indexOf(d[2].toLowerCase()) + 1;
        const c = [y0 - 1, y0, y0 + 1].map((y) => iso(y, mo, Number(d[3]))).filter((x): x is string => !!x)
          .sort((a, b) => Math.abs(Date.parse(a) - pub) - Math.abs(Date.parse(b) - pub))[0] || "";
        // its weekday must be that day's: a slip in the post is no day at all
        const wd = c ? ["sun", "mon", "tues", "wednes", "thurs", "fri", "satur"][new Date(c + "T12:00:00Z").getUTCDay()] : "";
        day = c && wd === d[1].toLowerCase() && Math.abs(Date.parse(c) - pub) < 21 * 86_400_000 ? c : ""; sat = /^satur/i.test(t);
        continue;
      }
      const h = t.match(/^(.+?)\s*\(([^()]+?),?\s+(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\s*E[SD]?T\s*\)$/i);
      if (!h || !day || !BOX_TV.test(h[2])) continue;
      const name = h[1].replace(/\s+/g, " ").trim(), two = boxers(name), zuffa = name.match(/^zuffa boxing (\d{1,3})\b/i);
      const big = BOX_BIG.test(h[2]);
      if (!(two.length === 2 && familyName(two[0]) && familyName(two[1])) && !zuffa) continue;
      if (/\bmisfits?\b/i.test(name) || !(sat || big || zuffa)) continue;
      const [y, mo, da] = day.split("-").map(Number), hh = Number(h[3]) % 12 + (h[5].toLowerCase() === "p" ? 12 : 0), mi = Number(h[4] || 0);
      if (Number(h[3]) < 1 || Number(h[3]) > 12 || mi > 59) continue;
      const start = zoned(y, mo, da, hh, mi, "America/New_York");
      const key = two.length === 2 ? two.map(familyName).join("-") : `zuffa-${zuffa![1]}`;
      const show = two.length === 2 ? `${two[0]} vs ${two[1]}` : name;
      if (!out.some((x) => x.id === `box-${day}-${key}`)) out.push({ id: `box-${day}-${key}`, lg: "boxing", name: show, date: day, start, last: start + 2 * 3_600_000, big });
    }
  }
  const kept: FightEvent[] = [];
  for (const { big, ...c } of [...out].sort((a, b) => Number(b.big) - Number(a.big))) {
    if (!kept.some((k) => c.start < k.last + FIGHT_TAIL && k.start < c.last + FIGHT_TAIL)) kept.push(c);
  }
  return kept.sort((a, b) => a.start - b.start);
}
/** The boxers whose Arabic name isn't known yet, for the news bot (/live/status → scripts/live-names.ts) */
export function namesWanted(fs: FightState | undefined, now: number): string[] {
  const out = new Set<string>();
  for (const e of fs?.ev || []) if (e.lg === "boxing" && !e.gone && now < e.last + FIGHT_TAIL) for (const n of boxers(e.name)) if (!fs?.ar?.[n]) out.add(n);
  return [...out].slice(0, 20);
}
/** A card's picture on TheSportsDB (its free public key): the event of that very day naming both boxers; else nothing */
export function boxingPicture(json: any, ev: Pick<FightEvent, "name" | "date">): string | null {
  const two = boxers(ev.name).map(familyName);
  if (two.length !== 2) return null;
  for (const e of [...(json?.event || []), ...(json?.events || [])]) {
    const w = String(e?.strEvent || "").split(/\s+/).map(familyName);
    if (String(e?.strLeague) !== "Boxing" || Math.abs(Date.parse(e?.dateEvent || "") - Date.parse(ev.date)) > 86_400_000 || !two.every((x) => w.includes(x))) continue;
    const u = [e.strThumb, e.strPoster].find((x) => /^https:\/\/(?:[a-z0-9-]+\.)*thesportsdb\.com\/images\//.test(String(x || "")));
    if (u) return String(u);
  }
  return null;
}
/** A card's program: «UFC 335» its number, «UFC Fight Night», PFL by its league; a boxing card its two boxers, in Arabic
 *  once both names are known («ديفين هاني ضد ليام بارو»), «ملاكمة» until then */
export function fightProgram(ev: Pick<FightEvent, "lg" | "name"> & { id?: string; ar?: string }): { key: string; fed: string; ar: string } {
  if (ev.lg === "boxing") {
    const z = ev.name.match(/^zuffa boxing (\d{1,3})\b/i);
    if (z) return { key: `boxing-zuffa-${z[1]}`, fed: "BOXING", ar: `زوفا بوكسينج ${Number(z[1])}` };
    return { key: `boxing-${boxers(ev.name).map(familyName).join("-")}`, fed: "BOXING", ar: ev.ar || "ملاكمة" };
  }
  const L = FIGHT_LEAGUES.find((l) => l.lg === ev.lg) || { lg: ev.lg, fed: ev.lg.toUpperCase(), ar: "" };
  if (ev.lg === "ufc") {
    const n = (ev.name.match(/^UFC\s+(\d{2,4})\b/i) || [])[1];
    if (n) return { key: `ufc-${n}`, fed: L.fed, ar: `${L.ar} ${n}` };
    if (/fight\s*night/i.test(ev.name)) return { key: "ufc-fight-night", fed: L.fed, ar: `${L.ar} فايت نايت` };
  }
  return { key: ev.lg, fed: L.fed, ar: L.ar };
}
/** The cards as shows, each with realfight's servers from a day before it; what the site keeps of a show (its page, its
 *  picture, when it was first seen, when each link first came) carried over */
export function fightShows(evs: FightEvent[], prev: Record<string, Show>, now: number, posts: FightPost[] = []): Record<string, Show> {
  const out: Record<string, Show> = {};
  for (const ev of evs) {
    if (ev.lg === "pfl" && !posts.some((x) => x.date === ev.date && /\bpfl\b/i.test(`${x.title} ${x.link.replace(/[^a-z0-9]+/gi, " ")}`))) continue;
    const p = fightProgram(ev);
    const key = `${p.key}-${ev.date}`;
    const [y, m, d] = ev.date.split("-");
    const old = prev[key];
    const known = new Map((old?.links || []).map((l) => [l.u, l] as const));
    const links: PubLink[] = [];
    if (now >= ev.start - FIGHT_LINKS_BEFORE) {
      const raw = fightRaw(p.fed)
        .concat((ev.links || []).map((l) => ({ url: l.url, q: l.q, embed: l.embed })));
      const seen = new Set<string>();
      for (const l of raw) {
        if (seen.has(l.url)) continue;
        seen.add(l.url);
        links.push({ u: l.url, q: l.q, s: 1, n: links.length + 1, ...(l.embed ? { e: 1 as const } : {}), at: known.get(l.url)?.at || now });
      }
    }
    out[key] = {
      key, slug: `${p.key}-${d}-${m}-${y}`, date: ev.date, fed: p.fed, prog: p.key, ar: p.ar, name: ev.name,
      // from the first prelim: the prelims are fights too (owner 2026-12-12, after an hour of main-card starts: «عادي خلاص لو
      // ده كان وقت العروض التمهيدية فا خلاص سيبه»). A wrestling PLE's KickOff is not a show and still never counts
      // (findStart).
      start: ev.start, how: "countdown", end: ev.last + FIGHT_TAIL, srcImg: ev.img || null, img: old?.img || null, srcs: links.length ? ["realfight"] : [],
      links, firstAt: old?.firstAt || now,
      ...(old?.page ? { page: old.page, pageAt: old.pageAt, ...(old.pageRev ? { pageRev: old.pageRev } : {}), ...(old.pageV ? { pageV: old.pageV } : {}), ...(old.pageStart ? { pageStart: old.pageStart } : {}), ...(old.pageT ? { pageT: old.pageT } : {}) } : {}),
      ...(old?.imgTry ? { imgTry: old.imgTry } : {}), ...(ev.gone ? { moved: 1 as const } : {}),
    };
  }
  return out;
}
/** ESPN's dates parameter: «20261210-20261219» */
export function espnRange(now: number): string {
  const f = (t: number) => new Date(t).toISOString().slice(0, 10).replace(/-/g, "");
  return `${f(now - 86_400_000)}-${f(now + HORIZON)}`;
}
/** The day a fight post is for: the month and day its title names («December 11th MMA Bxxing»), the year it was
 *  posted (a January card posted in December is next year's); a title with no date: the day it was posted, in New York */
export function fightPostDate(title: string, modified: string): string {
  const t = Date.parse(modified.endsWith("Z") ? modified : modified + "Z");
  const posted = Number.isFinite(t) ? etDate(t) : "";
  const m = decodeEntities(title).match(new RegExp(`\\b(${MONTHS.join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "i"));
  if (!m || !posted) return posted;
  const mo = MONTHS.indexOf(m[1].toLowerCase()) + 1;
  let y = Number(posted.slice(0, 4));
  const pm = Number(posted.slice(5, 7));
  if (mo === 1 && pm === 12) y++; else if (mo === 12 && pm === 1) y--;
  return iso(y, mo, Number(m[2])) || posted;
}
const FIGHT_STOP = new Set(["ufc", "pfl", "fight", "night", "boxing", "live", "card", "main", "event", "title", "world", "championship", "watch", "online", "full", "show", "free", "december", "november", "january", "february", "march", "april", "june", "july", "august", "september", "october"]);
/** A card's picture from 1max's posts: the post of its day whose realfight address names the card (its number, or a
 *  fighter of its headline: «tyson-fury-vs-anthony-joshua» for «Tyson Fury vs Anthony Joshua», «ufc-335»); a post that
 *  sends to realfight's front page counts only when the card is the one fight card of that day. Nothing guessed. */
export function fightImage(card: { name: string; date: string; prog: string }, posts: FightPost[], cardsThatDay: number): string | null {
  const day = posts.filter((p) => p.date === card.date && p.img);
  if (!day.length) return null;
  const path = (p: FightPost) => { try { return decodeURIComponent(new URL(p.link).pathname).toLowerCase(); } catch { return ""; } };
  const words = card.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4 && !FIGHT_STOP.has(w));
  const num = (card.prog.match(/^ufc-(\d{2,4})$/) || [])[1];
  const named = day.find((p) => { const s = path(p).split(/[^a-z0-9]+/); return (num && path(p).includes(`ufc-${num}`)) || words.some((w) => s.includes(w)); });
  if (named) return named.img!;
  // the front page: only the one card of the day, and only when the post's title is of its kind («MMA U@C» isn't a
  // boxing card's, «Bxxing» alone isn't a UFC card's)
  const t = (p: FightPost) => p.title.toLowerCase();
  const ufc = (p: FightPost) => /u@c|\bufc\b/.test(t(p)), box = (p: FightPost) => /b[o0x]?x+ing|boxing/.test(t(p)), pfl = (p: FightPost) => /\bpfl\b/.test(t(p));
  const kind = card.prog.startsWith("ufc") ? "ufc" : card.prog.startsWith("pfl") ? "pfl" : "box";
  const fits = (p: FightPost) => kind === "ufc" ? ufc(p) || (!box(p) && !pfl(p)) : kind === "pfl" ? pfl(p) || (!ufc(p) && !box(p)) : box(p) || (!ufc(p) && !pfl(p));
  const front = day.filter((p) => (path(p) === "/" || path(p) === "") && fits(p));
  return front.length === 1 && day.length === 1 && cardsThatDay === 1 ? front[0].img! : null;
}
/** The card's own poster on its organization's site, for a card 1max has no post for yet (owner 2026-12-11: «مش عايز
 *  حاجة من غير صورة … كله بصورة»): UFC's «EVENT-ART» on ufc.com/event/<card> (seen: UFC 335 →
 *  121226-ufc-335-oliveira-vs-lopes-EVENT-ART.jpg, 992×661), PFL's card picture beside its link on pflmma.com/events
 *  (PFL Lyon → events/thumbnails/…jpg, 415×266, the poster with both fighters). Only that card's own; else nothing. */
export function ufcEventPages(ev: Pick<FightEvent, "name" | "date">): string[] {
  const num = (ev.name.match(/^UFC\s+(\d{2,4})\b/i) || [])[1];
  if (num) return [`https://www.ufc.com/event/ufc-${num}`];
  const m = ev.date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return [];
  const mon = MONTHS[Number(m[2]) - 1];
  return [`https://www.ufc.com/event/ufc-fight-night-${mon}-${m[3]}-${m[1]}`, `https://www.ufc.com/event/ufc-fight-night-${mon}-${Number(m[3])}-${m[1]}`];
}
export function ufcPoster(html: string, ev: Pick<FightEvent, "name" | "date">): string | null {
  const [y, mo, d] = ev.date.split("-");
  const tag = `${mo}${d}${y.slice(2)}-`;   // ufc.com names the art by the card's date: «121226-ufc-335-…-EVENT-ART.jpg»
  const arts = [...html.replace(/&amp;/g, "&").matchAll(/https?:\/\/(?:www\.)?ufc\.com\/images\/styles\/background_image_md\/[^"'\s)]+EVENT-ART[^"'\s)]*/gi)].map((x) => x[0]);
  const own = arts.find((u) => u.includes(`/${tag}`)) || null;
  return own ? own.replace(/^https?:\/\/ufc\.com/, "https://www.ufc.com") : null;
}
export function pflPoster(html: string, ev: Pick<FightEvent, "name" | "date">): string | null {
  const city = (ev.name.match(/^PFL\s+([^:]+?)\s*(?::|$)/i) || [])[1];
  if (!city) return null;
  const slug = `pfl-${city.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${ev.date.slice(0, 4)}`;
  let i = -1;
  while ((i = html.indexOf(`/event/${slug}"`, i + 1)) >= 0) {
    const before = html.slice(Math.max(0, i - 2500), i);
    const pics = [...before.matchAll(/https?:\/\/pflmma-prod[^"'\s)]*\/events\/thumbnails\/[^"'\s)]+\.(?:jpe?g|png|webp)/gi)].map((x) => x[0]);
    if (pics.length) return pics[pics.length - 1];
  }
  return null;
}
async function officialPoster(ev: FightEvent): Promise<string | null> {
  if (ev.lg === "boxing") {
    const api = "https://www.thesportsdb.com/api/v1/json/123/";
    for (const q of [`searchevents.php?e=${encodeURIComponent(ev.name.replace(/\s+/g, "_"))}`, `eventsday.php?d=${ev.date}&l=4445`]) {
      const r = await get(api + q, 8000);
      const u = r && r.ok ? boxingPicture(await r.json().catch(() => null), ev) : null;
      if (u) return u;
    }
    return null;
  }
  if (ev.lg === "ufc") {
    for (const page of ufcEventPages(ev)) {
      const r = await get(page, 10000);
      if (r && r.ok) { const u = ufcPoster(await r.text(), ev); if (u) return u; }
    }
    return null;
  }
  if (ev.lg === "pfl") {
    const r = await get("https://pflmma.com/events", 10000);
    return r && r.ok ? pflPoster(await r.text(), ev) : null;
  }
  return null;
}
const NAMES_FILE = "https://raw.githubusercontent.com/m7mdibrahimo/arw-site/main/editorial/live-names.json";
const ARABIC_NAME = /^[\u0621-\u064a]+(?: [\u0621-\u064a]+){0,5}$/;
/** The boxing cards after a reading of the schedule: a card's hour may move; one that left the schedule before its start
 *  (postponed, another opponent) goes off the site with its page; one that began stays till it is over */
export function mergeBoxing(ev: FightEvent[], fresh: FightEvent[], now: number): FightEvent[] {
  const was = new Map(ev.map((e) => [e.id, e] as const)), ids = new Set(fresh.map((e) => e.id));
  const live = (e: FightEvent) => now < e.last + FIGHT_TAIL + ENDED_KEEP;
  return ev.filter((e) => e.lg !== "boxing")
    .concat(fresh.filter((e) => live(e) && (was.has(e.id) || now < e.last + FIGHT_TAIL)).map((e) => { const { gone, start, last, ...o } = was.get(e.id) || ({} as FightEvent); return { ...o, ...e }; }))
    .concat(ev.filter((e) => e.lg === "boxing" && !ids.has(e.id) && live(e)).map((e) => (now < e.start ? { ...e, gone: 1 as const } : e)))
    .sort((a, b) => a.start - b.start);
}
/** The cards the owner didn't already add himself: his own card of that day and hour is the one shown */
export function withoutOwners(evs: FightEvent[], m: Manual | null | undefined): FightEvent[] {
  const own = Object.values(m?.shows || {}).filter((o) => o.def && o.start && FIGHT_FEDS.has(String(o.def.fed || "").toUpperCase()) && !/^(?:UFC|PFL)$/i.test(o.def.fed));
  return evs.map((e) => (e.lg === "boxing" && own.some((o) => Math.abs(o.start! - e.start) < 5 * 3_600_000) ? { ...e, gone: 1 as const } : e));
}
/** The fight cards, read every half hour; a card that has started or is about to has 1max's fight page read every two
 *  minutes for the live links it carries */
async function refreshFights(fs: FightState, now: number, maxHost: string, maxPosts: WpPost[] = []): Promise<FightState> {
  const next: FightState = { ...fs, ev: [...(fs.ev || [])] };
  // 1max's posts that send to realfight, kept four days (its first page holds only its ten newest posts)
  const old = new Map((fs.posts || []).map((p) => [p.id, p] as const));
  const minDay = etDate(now - 4 * 86_400_000);
  const seen = maxPosts.filter((p) => /(?:^|\.)realfight\.[a-z]+$/i.test(hostOf(p.link))).map((p): FightPost => {
    const o = old.get(p.id);
    const fp: FightPost = { id: p.id, title: p.title, link: p.link, date: fightPostDate(p.title, p.modified), media: p.media || 0 };
    return o && o.media === fp.media ? { ...fp, ...(o.img ? { img: o.img } : {}), ...(o.imgAt ? { imgAt: o.imgAt } : {}) } : fp;
  });
  const ids = new Set(seen.map((p) => p.id));
  next.posts = seen.concat((fs.posts || []).filter((p) => !ids.has(p.id))).filter((p) => p.date >= minDay);
  // each card's own poster from its organization, for the coming ten days (two a run, again three hours after a miss)
  for (const e of (next.ev || []).filter((e) => !e.img && !e.gone && e.start - now < 10 * 86_400_000 && now < e.last + FIGHT_TAIL && (!e.imgAt || now - e.imgAt > 3 * 3_600_000)).slice(0, 2)) {
    const img = await officialPoster(e).catch(() => null);
    next.ev = next.ev!.map((x) => (x.id === e.id ? { ...x, imgAt: now, ...(img ? { img } : {}) } : x));
  }
  // each post's picture address, asked once (again an hour later if 1max didn't answer)
  for (const p of next.posts.filter((p) => p.media && !p.img && (!p.imgAt || now - p.imgAt > 3_600_000)).slice(0, 3)) {
    p.imgAt = now;
    const r = await get(`https://${maxHost}/wp-json/wp/v2/media/${p.media}?_fields=source_url`, 8000);
    const j: any = r && r.ok ? await r.json().catch(() => null) : null;
    const u = j && typeof j.source_url === "string" ? absUrl(j.source_url) : null;
    if (u) p.img = u;
  }
  if (!fs.at || now - fs.at >= FIGHT_EVERY) {
    next.at = now;
    const got = await Promise.all(FIGHT_LEAGUES.map(async (L) => {
      const r = await get(`https://site.api.espn.com/apis/site/v2/sports/mma/${L.lg}/scoreboard?dates=${espnRange(now)}`, 8000);
      if (!r || !r.ok) return null;
      const j: any = await r.json().catch(() => null);
      return j && Array.isArray(j.events) ? fightEvents(j, L.lg) : null;
    }));
    if (got.every(Boolean)) {
      const old = new Map((next.ev || []).map((e) => [e.id, e] as const));
      const fresh = (got as FightEvent[][]).flat().map((e) => { const o = old.get(e.id); return o ? { ...e, ...(o.links ? { links: o.links } : {}), ...(o.readAt ? { readAt: o.readAt } : {}), ...(o.img ? { img: o.img } : {}), ...(o.imgAt ? { imgAt: o.imgAt } : {}) } : e; });
      // a card ESPN no longer lists (over, or moved out of the window) stays while its page is on the site
      const ids = new Set(fresh.map((e) => e.id));
      for (const e of next.ev || []) if (!ids.has(e.id) && now < e.last + FIGHT_TAIL + ENDED_KEEP) fresh.push(e);
      next.ev = fresh.filter((e) => now < e.last + FIGHT_TAIL + ENDED_KEEP).sort((a, b) => a.start - b.start);
      next.ok = now; next.err = undefined;
    } else next.err = "no answer from the schedule (ESPN)";
  }
  if (!fs.boxAt || now - fs.boxAt >= (fs.boxErr ? FIGHT_EVERY : BOX_EVERY)) {
    next.boxAt = now;
    const r = await get(BOX_FEED, 10000);
    const xml = r && r.ok ? await r.text().catch(() => "") : "";
    if (/<entry\b/.test(xml)) { next.ev = mergeBoxing(next.ev || [], boxingCards(xml, now), now); next.boxOk = now; next.boxErr = undefined; }
    else next.boxErr = `no answer from the boxing schedule (${r ? r.status : "no connection"})`;
  }
  // the boxers' Arabic names, read again while one is missing
  if (namesWanted(next, now).length && (!fs.arAt || now - fs.arAt >= 10 * 60_000)) {
    next.arAt = now;
    const r = await get(NAMES_FILE, 8000);
    const j: any = r && r.ok ? await r.json().catch(() => null) : null;
    if (j?.names && typeof j.names === "object") next.ar = Object.fromEntries(Object.entries(j.names).filter(([, v]) => typeof v === "string" && ARABIC_NAME.test(v as string))) as Record<string, string>;
  }
  next.ev = (next.ev || []).map((e) => {
    if (e.lg !== "boxing") return e;
    const two = boxers(e.name).map((n) => next.ar?.[n]);
    const ar = two.length === 2 && two.every(Boolean) ? two.join(" ضد ") : e.ar;
    return ar === e.ar ? e : { ...e, ar };
  });
  const live = (next.ev || []).filter((e) => e.lg === "ufc" && now >= e.start - 45 * 60_000 && now < e.last + FIGHT_TAIL && (!e.readAt || now - e.readAt >= 2 * 60_000));
  if (live.length) {
    const r = await get(`https://${maxHost}/busy/ufc.php`, 10000);
    const html = r && r.ok ? await r.text().catch(() => "") : "";
    if (html) {
      const links = extractLinks(html, hostOf(r!.url) || maxHost);
      next.ev = next.ev!.map((e) => (live.includes(e) ? { ...e, links, readAt: now } : e));
    }
  }
  return next;
}

/** A server as /live/data gives it: «u» plays in our player, or (x) opens on its own site */
export interface PubServer { u: string; q: string; s: number; n: number; at: number; x?: 1; m?: 1; d?: 1; ms?: number }
/** The quality from the picture's real height (the check's measure beats a source's label: «83 FHD» played 960×540) */
export function qualityOf(h: number): string { return h >= 1000 ? "FHD" : h >= 700 ? "HD" : h >= 450 ? "SD" : h > 0 ? "LQ" : ""; }
// HD, SD, LQ, then FHD: 1max's own word on its channels («87 PipFree & Most Stable | 83 FHD but can buffer»), and the list
// reads in even steps — 87 and 86 in pairs, the heavy one last (owner 2026-11-26: «مرتبين ومنظمين»)
const QORDER: Record<string, number> = { HD: 0, SD: 1, LQ: 2, FHD: 3 };
/** A show's servers: the owner's own first, then every source's in the order they came, the best quality first;
 *  duplicates (the same channel under two pages) once. Only what plays inside our page (owner 2026-11-26: «مش رابط خارجي
 *  مش عايز الناس تطلع من الموقع»): a source link that opens only on its own site is never shown — the one exception is a
 *  link the owner himself adds in the panel marked «بيفتح في صفحة تانية». */
export function servers(s: Pick<EffShow, "links" | "add" | "block">, health: Health = {}, now = Date.now()): PubServer[] {
  const block = new Set(s.block || []);
  const play: PubServer[] = [], own: PubServer[] = [], seen = new Set<string>();
  for (const a of s.add || []) {
    if (block.has(a.u)) continue;
    const u = a.x ? a.u : playable(a.u) || a.u;
    if (seen.has(u)) continue;
    seen.add(u);
    (a.x ? own : play).push({ u, q: a.q || "", s: 0, n: 0, at: a.at, m: 1, ...(a.x ? { x: 1 as const } : {}) });
  }
  const auto: PubServer[] = [];
  const outer: PubServer[] = [];
  for (const l of s.links || []) {
    const u = l.e ? l.u : playable(l.u);
    // hidden by the owner under the source's address or the one that plays (the same channel from another source too)
    if (block.has(l.u) || (u && block.has(u))) continue;
    if (!u) {
      const o = outerLink(l.u);
      if (o && !seen.has(o)) { seen.add(o); outer.push({ u: o, q: l.q, s: l.s, n: 0, at: l.at, x: 1 }); }
      continue;
    }
    if (seen.has(u)) continue;
    seen.add(u);
    auto.push({ u, q: l.q, s: l.s, n: 0, at: l.at });
  }
  auto.sort((a, b) => a.s - b.s || (QORDER[a.q] ?? 4) - (QORDER[b.q] ?? 4));
  const base = play.concat(auto, own, outer);
  // the check (owner 2026-11-26: «خلي اول سيرفر دايما هو اسرع سيرفر… اتاكد منهم انهم شغاليين دايما»): the ones playing
  // first, fastest first; then the rest in the usual order. One that answered «not found» is not moved down: the check runs
  // in the US (a stream «not found» there played from Egypt the same night), and moving it scrambled the list («عشوائي»)
  const fresh = (u: string) => { const h = health[u]; return h && now - h.at < HEALTH_FRESH ? h : null; };
  for (const v of base) { const h = fresh(v.u); if (h?.ok && h.h) v.q = qualityOf(h.h); if (h?.ok) v.ms = h.ms; }
  const alive = base.filter((v) => !v.x && fresh(v.u)?.ok).sort((a, b) => (a.ms || 0) - (b.ms || 0));
  const late: PubServer[] = [];
  // what opens on another site always last, after every server that plays here — in the same order as their channels
  // play here («الاسرع ثم الاسرع»): «CatchUp 87 HD» where «ch87_HD» stands, «83 FHD» where «ch83_*» stands
  const inPage = alive.concat(base.filter((v) => !v.x && !alive.includes(v) && !late.includes(v)), late);
  const chOf = (u: string) => (u.match(/\/embed\/ch(\d{1,4})_([A-Z]{2,3})\//) || []).slice(1);
  const rank = (v: PubServer) => {
    if (v.m) return -1;                  // the owner's own outside links first of these, in his order
    const m = (() => { try { return (new URL(v.u).searchParams.get("line") || "").match(/^(?:1080)?(\d{1,4})_([A-Z]{2,3})$/); } catch { return null; } })();
    if (!m) return 1e6;
    const same = inPage.findIndex((p) => { const [c, q] = chOf(p.u); return c === m[1] && q === m[2]; });
    if (same >= 0) return same;
    const chan = inPage.findIndex((p) => chOf(p.u)[0] === m[1]);
    return chan >= 0 ? chan + 0.5 : 1e5;
  };
  const ext = base.filter((v) => v.x);
  const order = new Map(ext.map((v, i) => [v, rank(v) * 100 + i]));
  ext.sort((a, b) => order.get(a)! - order.get(b)!);
  const out = inPage.concat(ext);
  out.forEach((v, i) => { v.n = i + 1; });
  return out;
}

// ── The owner's hand (panel «البث المباشر») ────────────────────────────────
/** A link the owner added: plays here unless marked as opening on its own site */
export interface ManualLink { u: string; q?: string; x?: 1; at: number }
/** What the owner changed on a show, or a show he added himself (def) */
export interface ManualShow {
  hide?: 1; t?: string; start?: number; end?: number; img?: string; imgTry?: number; note?: string; vod?: string;
  add?: ManualLink[]; block?: string[];
  def?: { name: string; fed: string; prog: string; date: string; ar: string; ple?: 1 };
  rev?: number; page?: Show["page"]; pageAt?: number; pageRev?: number; pageV?: number; pageStart?: number;
}
/** order: the owner's own order of the section's shows, by key (panel «ترتيب البثوث», like «المثبت في الرئيسية»): those
 *  first, in his order, on /live/ and on the home strip; every other show after them in the usual order */
export interface Manual { shows: Record<string, ManualShow>; off?: 1; order?: string[] }
/** A show's place in the owner's order, 1 first; 0 when he didn't place it */
export function orderOf(m: Pick<Manual, "order"> | null | undefined, key: string): number { const i = (m?.order || []).indexOf(key); return i + 1; }
export type EffShow = Show & { ownT?: 1; hide?: 1; note?: string; vod?: string; add?: ManualLink[]; block?: string[]; manual?: 1; rev?: number };

/** The shows as the site shows them: the sources' merge with the owner's changes on top */
export function applyManual(auto: Record<string, Show>, m: Manual | null | undefined): Record<string, EffShow> {
  const out: Record<string, EffShow> = {};
  for (const [k, s] of Object.entries(auto)) out[k] = { ...s, ...(s.moved ? { hide: 1 as const } : {}) };
  for (const [k, o] of Object.entries(m?.shows || {})) {
    let s = out[k];
    if (!s && o.def && o.start) {
      const d = o.def;
      const [y, mo, da] = d.date.split("-");
      s = out[k] = {
        key: k, slug: `${d.prog}-${da}-${mo}-${y}`.replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-"), date: d.date, fed: d.fed, prog: d.prog, ar: d.ar, name: d.name,
        ...(d.ple ? { ple: true } : {}), start: o.start, how: "manual", end: o.end || o.start + 3 * 3_600_000, img: o.img || null,
        // a fight card the owner adds by hand: realfight's channels, like its own page
        ...(FIGHT_FEDS.has(String(d.fed || "").toUpperCase()) ? { srcs: ["realfight"], links: fightChannelLinks(o.start - FIGHT_LINKS_BEFORE, d.fed) } : { srcs: [], links: [] }),
        firstAt: 0, manual: 1, ...(o.page ? { page: o.page, pageAt: o.pageAt, pageRev: o.pageRev, pageV: o.pageV, ...(o.pageStart ? { pageStart: o.pageStart } : {}) } : {}),
      } as EffShow;
    }
    if (!s) continue;
    if (o.t) { s.ar = o.t; s.ownT = 1; }   // the owner's name, word for word
    if (o.start && o.start !== s.start) { s.end = o.end || s.end - s.start + o.start; s.start = o.start; s.how = "manual"; }
    else if (o.end) s.end = o.end;
    if (o.img) { s.img = o.img; delete s.imgSrc; }   // the owner's picture stays whatever the source does
    if (o.imgTry) s.imgTry = o.imgTry;
    if (o.hide) s.hide = 1;
    if (o.note) s.note = o.note;
    if (o.vod) s.vod = o.vod;
    if (o.add?.length) s.add = o.add;
    if (o.block?.length) s.block = o.block;
    if (o.rev) s.rev = o.rev;
  }
  return dropShared(out);
}
/** The number of the channel a source's link plays: 83 for «…/embed/ch83_HD/» and for «line=83_FHD» */
function channelOf(u: string): string {
  const p = playable(u);
  if (p) return (p.match(/\/embed\/ch(\d{1,4})_/) || [])[1] || "";
  const o = outerLink(u);
  try { return o ? (new URL(o).searchParams.get("line") || "").match(/^(?:1080)?(\d{1,4})_/)?.[1] || "" : ""; } catch { return ""; }
}
/** One channel can't carry two shows at once: 1max put its «83 FHD» on both TNA and AEW Halftime Havoc of 31 December, 4 AM
 *  each, so on one of the two it would play the other show (INCIDENTS #2005). Taken off both, as long as each keeps servers of
 *  its own that play here; the owner's own links are never touched. */
export function dropShared(shows: Record<string, EffShow>): Record<string, EffShow> {
  const list = Object.values(shows).filter((s) => !s.hide && s.links?.length);
  const chans = new Map(list.map((s) => [s, new Set(s.links.map((l) => channelOf(l.u)).filter(Boolean))] as const));
  const drop = new Map<EffShow, Set<string>>();
  for (const a of list) for (const b of list) {
    if (a === b || a.start >= b.end || b.start >= a.end) continue;
    for (const c of chans.get(a)!) if (chans.get(b)!.has(c)) drop.set(a, (drop.get(a) || new Set()).add(c));
  }
  for (const [s, cs] of drop) {
    const left = s.links.filter((l) => !cs.has(channelOf(l.u)));
    if (left.some((l) => l.e || playable(l.u))) s.links = left;
  }
  return shows;
}

/** A show with no picture waits off the site (owner 2026-12-11: «مش عايز حاجة من غير صورة»), until this close to its start;
 *  a show the owner added himself is out as he made it */
export const NO_PIC_GRACE = 2 * 3_600_000;
/** What /live/data says: the shows of the section with their servers, shown from the moment a source has them
 *  (owner 2026-11-25: «خلي الروابط تظهر عادي مش مخفية لحد ما يشتغل العرض») until the show ends */
export function publicData(shows: Record<string, EffShow>, now: number, off = false, health: Health = {}, order: string[] = []) {
  const list = off ? [] : Object.values(shows)
    .filter((s) => !s.hide && now < s.end + 6 * 3_600_000 && s.start - now < HORIZON && (!!s.img || !!s.manual || s.start - now < NO_PIC_GRACE))
    .sort((a, b) => (orderOf({ order }, a.key) || 1e9) - (orderOf({ order }, b.key) || 1e9) || a.start - b.start)
    .map((s) => {
      const st = statusOf(s, now);
      const o = orderOf({ order }, s.key);
      const sv = st === "ended" ? [] : servers(s, health, now);
      const shown = sv.filter((v) => !v.d);
      return {
        k: s.slug, t: arabicTitle(s), en: englishName(s), ed: enDate(s.date), fed: s.fed, ple: s.ple ? 1 : 0, d: s.date, p: s.prog, start: s.start, end: s.end, how: s.how, st,
        img: s.img || null, srcs: new Set(shown.filter((v) => v.s).map((v) => v.s)).size + (shown.some((v) => v.m) ? 1 : 0), n: shown.length,
        ...(s.note ? { note: s.note } : {}), ...(s.vod ? { vod: s.vod } : {}), ...(o ? { o } : {}),
        sv,
      };
    });
  return { now, shows: list };
}

// ── Fetching, and following a source to its new domain ──────────────────────
async function get(url: string, ms = 8000): Promise<Response | null> {
  try {
    return await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,application/json;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" }, redirect: "follow", signal: AbortSignal.timeout(ms), cf: { cacheTtl: 0 } } as any);
  } catch { return null; }
}
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };

export interface WpPost { id: number; link: string; title: string; modified: string; media?: number }
async function wpList(host: string, now: number): Promise<{ posts: WpPost[]; host: string } | null> {
  const r = await get(`https://${host}/wp-json/wp/v2/posts?per_page=10&_fields=id,link,title,modified_gmt,featured_media&_=${Math.floor(now / 60_000)}`);
  if (!r || !r.ok) return null;
  const finalHost = hostOf(r.url) || host;
  const data: any = await r.json().catch(() => null);
  if (!Array.isArray(data)) return null;
  return { host: finalHost, posts: data.filter((p) => p && p.id && p.link).map((p) => ({ id: Number(p.id), link: String(p.link), title: decodeEntities(p.title?.rendered || ""), modified: String(p.modified_gmt || ""), media: Number(p.featured_media) || 0 })) };
}
async function wpName(host: string): Promise<{ name: string; desc: string } | null> {
  const r = await get(`https://${host}/wp-json/?_fields=name,description`, 6000);
  if (!r || !r.ok) return null;
  const d: any = await r.json().catch(() => null);
  return d && typeof d.name === "string" ? { name: d.name.trim(), desc: String(d.description || "").trim() } : null;
}
/** Whether a candidate domain is this source: the same WordPress site name (and tagline, when it has one) */
export function sameSite(fp: SourceState["fp"], cand: { name: string; desc: string } | null): boolean {
  if (!fp || !cand) return false;
  const n = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  if (n(fp.name) !== n(cand.name)) return false;
  return !fp.desc || !cand.desc || n(fp.desc) === n(cand.desc);
}
/** Domains the old one's landing page points to: a meta refresh, a script redirect, a «we moved» link */
export function movedHints(html: string, base: string): string[] {
  const s = String(html || "");
  const out = new Set<string>();
  const add = (u: string) => { const h = hostOf(absUrl(u) || ""); if (h && h.includes(base)) out.add(h); };
  for (const m of s.matchAll(/http-equiv=["']?refresh["']?[^>]*content=["'][^"']*url=([^"'>\s]+)/gi)) add(m[1]);
  for (const m of s.matchAll(/(?:location(?:\.href)?\s*=|location\.replace\()\s*["']([^"']+)["']/gi)) add(m[1]);
  for (const m of s.matchAll(/href=["']((?:https?:)?\/\/[^"']+)["']/gi)) add(m[1]);
  return [...out];
}

interface Fetched { src: SourceDef; st: SourceState; posts: WpPost[] }
/** A source's newest posts, following it to its new domain when the old one stops answering */
export async function listSource(src: SourceDef, st: SourceState, now: number, taken: Set<string>): Promise<Fetched> {
  const adopt = (host: string) => { if (host !== st.host) { st.movedFrom = st.host; st.movedAt = now; st.host = host; st.fp = undefined; } };
  let got = await wpList(st.host, now);
  if (got && got.host !== st.host && !taken.has(got.host)) adopt(got.host);
  if (!got) {
    st.fails = (st.fails || 0) + 1;
    // the old domain's landing page: a redirect the API didn't follow, or a link to the new home
    const home = await get(`https://${st.host}/`, 8000);
    const cands: string[] = [];
    if (home) {
      const h = hostOf(home.url);
      if (h && h !== st.host) cands.push(h);
      if (home.ok) cands.push(...movedHints(await home.text().catch(() => ""), src.base));
    }
    cands.push(...src.mirrors);
    for (const c of [...new Set(cands)].filter((c) => c !== st.host && !taken.has(c)).slice(0, 4)) {
      const t = await wpList(c, now);
      if (t && !taken.has(t.host) && (!st.fp || sameSite(st.fp, await wpName(t.host)))) { adopt(t.host); got = t; break; }
    }
    // nothing points anywhere: the same name under other domain endings, a few a minute, at most every 6 hours a round
    if (!got && (st.fails || 0) >= 5 && st.fp && (!st.sweepAt || now - st.sweepAt > 6 * 3_600_000 || (st.sweepIdx || 0) > 0)) {
      const i = st.sweepIdx || 0;
      const batch = SWEEP_TLDS.slice(i, i + 6).map((t) => `${src.base}.${t}`).filter((c) => c !== st.host && !taken.has(c));
      const found = await Promise.all(batch.map(async (c) => (sameSite(st.fp, await wpName(c)) ? c : null)));
      const hit = found.find(Boolean);
      st.sweepIdx = i + 6 >= SWEEP_TLDS.length ? 0 : i + 6;
      if (!st.sweepIdx) st.sweepAt = now;
      if (hit) { const t = await wpList(hit, now); if (t) { adopt(t.host); got = t; st.sweepIdx = 0; st.sweepAt = now; } }
    }
  }
  if (got) {
    st.okAt = now; st.fails = 0; st.err = undefined;
    if (!st.fp || !st.fpAt || now - st.fpAt > 86_400_000) { const fp = await wpName(st.host); if (fp) { st.fp = fp; st.fpAt = now; } }
    return { src, st, posts: got.posts };
  }
  st.err = `no answer from ${st.host}`;
  return { src, st, posts: [] };
}

// ── The minute ─────────────────────────────────────────────────────────────
function ensureTable(db: D1Database): Promise<void> {
  return schemaOnce(db, "live", () => db.prepare("CREATE TABLE IF NOT EXISTS live_state (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)").run());
}
export async function loadState(db: D1Database): Promise<LiveState> {
  await ensureTable(db);
  const rows = (await db.prepare("SELECT k, v FROM live_state").all<{ k: string; v: string }>()).results || [];
  const get = (k: string) => { const r = rows.find((x) => x.k === k); try { return r ? JSON.parse(r.v) : {}; } catch { return {}; } };
  const manual = get("manual");
  return { sources: get("sources"), posts: get("posts"), shows: get("shows"), manual: { shows: manual.shows || {}, ...(manual.off ? { off: 1 as const } : {}), ...(Array.isArray(manual.order) && manual.order.length ? { order: manual.order.map(String) } : {}) }, health: get("health"), fights: get("fights"), listed: get("listed") };
}
async function saveParts(db: D1Database, parts: [string, unknown][], now: number) {
  if (!parts.length) return;
  await db.batch(parts.map(([k, v]) => db.prepare("INSERT INTO live_state (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, at = ?3").bind(k, JSON.stringify(v), now)));
}

/** Whether a post's page should be read this minute */
export function wantsRead(p: PostState, show: Show | undefined, now: number, changed: boolean): boolean {
  if (changed) return true;
  if (show && now >= show.end) return false;
  if (!p.readAt) return true;
  const age = now - p.readAt;
  if (!show) return age > 20 * 60_000;
  if (now >= show.start - 45 * 60_000) return age >= 2 * 60_000;   // about to start or on: every two minutes
  if (show.start - now < 6 * 3_600_000) return age >= 10 * 60_000;   // today: every ten
  return age >= 30 * 60_000;
}

export interface LiveDeps { commit?: (changes: { path: string; text?: string; remove?: boolean }[], message: string) => Promise<string>; uploadImage?: (path: string, bytes: ArrayBuffer, type: string) => Promise<boolean>; announce?: (a: Announce) => Promise<string> }

/** A show whose live just started, for the post on social (owner 2026-11-26: «لما يبدا البث لاي عرض تنزل اعلان بوست ان
 *  نزل دلوقتي البث المباشر للعرض علي الموقع») */
export interface Announce { slug: string; url: string; title: string; text: string; img?: string | null }
const ANNOUNCE_WINDOW = 60 * 60_000;   // a show found live later than this after its start is not announced
export function toAnnounce(shows: Record<string, EffShow>, now: number, off = false, health: Health = {}): Announce[] {
  if (off) return [];
  return Object.values(shows)
    .filter((s) => !s.hide && s.page === "done" && statusOf(s, now) === "live" && now - s.start < ANNOUNCE_WINDOW)
    .filter((s) => servers(s, health, now).some((v) => !v.d && !v.x))
    .map(announceOf);
}
export function announceOf(s: EffShow): Announce {
  const t = arabicTitle(s);
  return { slug: s.slug, url: `/live/${s.slug}/`, img: s.img || null, title: `بدأ الآن البث المباشر ل${t}`,
    text: `شاهدوا ${t} مباشرةً الآن على موقع عرب راسلنج، بأكثر من سيرفر وبجودات مختلفة، من داخل الموقع.` };
}

export async function runLive(env: LiveEnv, now: number, deps: LiveDeps = {}): Promise<{ changed: boolean; shows: number }> {
  const db = env.ANALYTICS;
  if (!db) return { changed: false, shows: 0 };
  const state = await loadState(db);
  const before = { sources: JSON.stringify(state.sources), posts: JSON.stringify(state.posts), shows: JSON.stringify(state.shows), fights: JSON.stringify(state.fights || {}), listed: JSON.stringify(state.listed || {}) };
  for (const s of SOURCES) if (!state.sources[s.id]) state.sources[s.id] = { id: s.id, host: s.host };
  for (const id of Object.keys(state.sources)) if (!SOURCES.some((d) => d.id === id)) delete state.sources[id];
  const taken = new Set(Object.values(state.sources).map((s) => s.host));
  const lists = await Promise.all(SOURCES.map((s) => { const own = new Set(taken); own.delete(state.sources[s.id].host); return listSource(s, state.sources[s.id], now, own); }));

  // which posts are shows, and which of them to read now
  const toRead: { p: PostState; host: string }[] = [];
  const minDate = new Date(now - 2 * 86_400_000).toISOString().slice(0, 10), maxDate = new Date(now + HORIZON).toISOString().slice(0, 10);
  for (const { src, st, posts } of lists) {
    // the day's posts of a source together, so that a second show of a program's day gets its own key (postKeys)
    const listed = new Set(posts.map((wp) => `${src.id}:${wp.id}`));
    const keys = postKeys([...posts.map((wp) => ({ title: wp.title, was: state.posts[`${src.id}:${wp.id}`]?.key })),
      ...Object.entries(state.posts).filter(([k, p]) => p.src === src.id && !listed.has(k)).map(([, p]) => ({ title: p.title, was: p.key }))]);
    for (const [i, wp] of posts.entries()) {
      const id0 = identify(wp.title);
      if (!id0 || id0.date < minDate || id0.date > maxDate) continue;
      const id = keys[i] && keys[i] !== id0.key ? specialOf(id0) : id0;
      const k = `${src.id}:${wp.id}`;
      const old = state.posts[k];
      const changed = !old || old.mod !== wp.modified || old.url !== wp.link;
      const p: PostState = old ? { ...old, url: wp.link, title: wp.title, mod: wp.modified, key: id.key, date: id.date } : { src: src.id, id: wp.id, url: wp.link, title: wp.title, mod: wp.modified, key: id.key, date: id.date, seenAt: now };
      // corrected by the source to another date or show: what it was is remembered (mergeShows takes that show away), and
      // the old date's time is not carried over
      if (old && old.key !== id.key) {
        p.was = [...(old.was || []), old.key].filter((x, n, a) => x !== id.key && a.indexOf(x) === n);
        if (old.date !== id.date) p.start = null;
      }
      const ts = titleStart(wp.title, id.date);
      if (ts) p.start = ts;
      state.posts[k] = p;
      if (wantsRead(p, state.shows[id.key], now, changed)) toRead.push({ p, host: st.host });
    }
  }
  // the most urgent first, a dozen a minute at most
  toRead.sort((a, b) => (state.shows[a.p.key]?.start || Infinity) - (state.shows[b.p.key]?.start || Infinity));
  await Promise.all(toRead.slice(0, 12).map(async ({ p, host }) => {
    const r = await get(p.url, 10000);
    if (!r || !r.ok) return;
    const html = await r.text().catch(() => "");
    if (!html) return;
    const pageHost = hostOf(r.url) || host;
    p.readAt = now;
    p.start = titleStart(p.title, p.date) || findStart(postBody(html), p.date) || p.start || null;
    p.links = extractLinks(html, pageHost);
    // 1max keeps the stream buttons on its own links page («If links doesnt load, Go Here» → /busy/aew.php), not in the
    // post (2026-11-26): read from there when the post has none
    if (!p.links.length) {
      const esc = pageHost.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const busy = (html.match(new RegExp(`(?:https?:)?//(?:www\\.)?${esc}/busy/[a-z0-9_-]{1,40}\\.php`, "i")) || [])[0];
      if (busy) {
        const b = await get(busy.startsWith("//") ? "https:" + busy : busy, 10000);
        const bh = b && b.ok ? await b.text().catch(() => "") : "";
        if (bh) p.links = extractLinks(bh, pageHost);
      }
    }
    p.img = ogImage(html) || p.img || null;
  }));
  // posts of shows long gone are forgotten, and those of a source no longer followed (owner 2026-11-26: 1max only)
  for (const [k, p] of Object.entries(state.posts)) if (!SOURCES.some((d) => d.id === p.src)) delete state.posts[k];
  for (const [k, p] of Object.entries(state.posts)) if (!keepPost(p, state.shows[p.key], minDate, now)) delete state.posts[k];

  // the fight cards (UFC, PFL): ESPN's times, realfight's channels — beside the wrestling shows, never in place of one
  state.fights = await refreshFights(state.fights || {}, now, state.sources["1max"]?.host || "1max.top", lists.find((l) => l.src.id === "1max")?.posts || []).catch((e) => { console.log("[live] fights:", e?.message || e); return state.fights || {}; });
  state.listed = await refreshListed(state.listed || {}, state.shows, now).catch(() => state.listed || {});
  state.shows = { ...mergeShows(Object.values(state.posts), state.shows, now, announced(state.listed)), ...fightShows(withoutOwners(state.fights.ev || [], state.manual), state.shows, now, state.fights.posts || []) };
  const marks = await pages(withFightImages(applyManual(state.shows, state.manual), state.fights), now, deps).catch((e) => { console.log("[live] pages:", e?.message || e); return [] as PageMark[]; });
  for (const mk of marks) if (state.shows[mk.key]) Object.assign(state.shows[mk.key], mk.set);
  const manualMarks = marks.filter((mk) => !state.shows[mk.key]);
  if (manualMarks.length) await markManualPages(db, manualMarks, now);
  // the post «the live started» on social, once per show (the deps keep which went)
  if (deps.announce) {
    for (const a of toAnnounce(applyManual(state.shows, state.manual), now, !!state.manual.off, state.health)) {
      await deps.announce(a).catch((e) => console.log("[live] announce:", e?.message || e));
    }
  }

  const parts: [string, unknown][] = [];
  if (JSON.stringify(state.sources) !== before.sources) parts.push(["sources", state.sources]);
  if (JSON.stringify(state.posts) !== before.posts) parts.push(["posts", state.posts]);
  if (JSON.stringify(state.fights || {}) !== before.fights) parts.push(["fights", state.fights]);
  if (JSON.stringify(state.listed || {}) !== before.listed) parts.push(["listed", state.listed]);
  const showsChanged = JSON.stringify(state.shows) !== before.shows;
  if (showsChanged) parts.push(["shows", state.shows]);
  await saveParts(db, parts, now);
  if (showsChanged || manualMarks.length) await purgeData().catch(() => {});
  return { changed: showsChanged, shows: Object.keys(state.shows).length };
}

// ── The shows' pages on the site ───────────────────────────────────────────
/** The page file of a show: front matter only; the page fills itself from /live/data */
export function pageFile(s: Show): string {
  const q = (v: string) => JSON.stringify(v);
  const title = `بث مباشر ${arabicTitle(s)}`;
  return [
    "---",
    `title: ${q(title)}`,
    `live_key: ${q(s.slug)}`,
    `program_en: ${q(englishName(s))}`,
    `en_date: ${q(enDate(s.date))}`,
    `federation: ${q(s.fed)}`,
    `event_date: ${s.date}`,
    `start: ${q(new Date(s.start).toISOString())}`,
    `end: ${q(new Date(s.end).toISOString())}`,
    ...(s.img ? [`image: ${q(s.img)}`] : []),
    "---",
    "",
  ].join("\n");
}
/** The page file's format: a page written by an older one is written again (INCIDENTS #1537: the program's name without
 *  its date, for the page's title in the search results) */
export const PAGE_V = 8;   // 8: a one-off show named by its own name (#2005)
// was 7:   // 7: the English line without the source's upload words («6AM EarlyAir … Adfree», 2026-12-11)
// was 6:   // 6: every page written once more with the start it shows, kept as pageStart (2026-12-11)
// was 5:   // 5: an event outside the programs named in Arabic by its federation (owner 2026-11-27)
// was 4:   // 4: the year in a monthly show's name, the date beside the English name (owner 2026-11-26)
/** A short tag of a picture's address, for its file name */
export function picTag(u: string): string { let h = 5381; for (let i = 0; i < u.length; i++) h = ((h * 33) ^ u.charCodeAt(i)) >>> 0; return h.toString(36); }
interface PageMark { key: string; set: Partial<Pick<Show, "page" | "pageAt" | "pageRev" | "pageV" | "pageStart" | "pageT" | "img" | "imgTry" | "imgSrc">> }
/** Each fight card without a picture of its own gets 1max's for it, to be kept on the site's store with its page */
export function withFightImages(eff: Record<string, EffShow>, fights: FightState | undefined): Record<string, EffShow> {
  const cards = Object.values(eff).filter((s) => FIGHT_FEDS.has(String(s.fed || "").toUpperCase()) && !s.hide);
  for (const s of cards) {
    if (s.img) continue;
    const img = fightImage(s, fights?.posts || [], cards.filter((c) => c.date === s.date).length);
    if (img) s.srcImg = img;   // realfight's own (1max's post) before the organization's poster
  }
  return eff;
}
/** Pages to write: a new show's, an edited show's again (the owner's change of name, time or picture), and a hidden
 *  or old show's away. Returns what changed on each show, for the caller to keep. */
async function pages(shows0: Record<string, EffShow>, now: number, deps: LiveDeps): Promise<PageMark[]> {
  if (!deps.commit) return [];
  const shows = Object.values(shows0);
  const create = shows.filter((s) => !s.hide && (!s.page || s.page === "gone") && now < s.end && s.start - now < HORIZON && (!!s.img || !!s.srcImg || !!s.manual || s.start - now < NO_PIC_GRACE));
  const update = shows.filter((s) => !s.hide && s.page === "done" && ((s.rev || 0) !== (s.pageRev || 0) || (s.pageV || 1) !== PAGE_V || (s.pageStart != null && s.pageStart !== s.start) || (!!s.pageT && s.pageT !== arabicTitle(s))) && now < s.end + ENDED_KEEP);
  const remove = shows.filter((s) => s.page === "done" && (now > s.end + ENDED_KEEP || s.hide));
  // a page on the site whose show got its picture only later (a fight card's, from 1max's post): written again with it,
  // tried again three hours after a picture that wouldn't download
  const late = shows.filter((s) => !s.hide && s.page === "done" && !s.img && s.srcImg && now < s.end && !update.includes(s) && (!s.imgTry || now - s.imgTry > 3 * 3_600_000));
  // a picture made from a post that is no longer this show's, or that the source replaced: made again (INCIDENTS 2026-12-15:
  // Worlds Collide's post came first and was read as NXT; NXT's own came after, and the page kept Worlds Collide's picture —
  // the owner: «الصورة بتاعت العرضين نفس الصورة»)
  const repic = shows.filter((s) => !s.hide && s.page === "done" && !!s.img && !!s.srcImg && !!s.imgSrc && s.imgSrc !== s.srcImg && now < s.end && (!s.imgTry || now - s.imgTry > 3 * 3_600_000));
  if (!create.length && !update.length && !remove.length && !late.length && !repic.length) return [];
  // a show's picture: the source's, kept on the site's own picture store (sources change domains, hotlinks break)
  const uploaded = new Map<string, string>();
  const tried: EffShow[] = [];
  for (const s of create.concat(late, repic)) {
    const again = repic.includes(s);
    if (s.srcImg && (!s.img || again) && deps.uploadImage) {
      const r = await get(s.srcImg, 10000);
      const type = r?.headers.get("content-type") || "";
      if (r && r.ok && /^image\//.test(type)) {
        const ext = /png/.test(type) ? "png" : /webp/.test(type) ? "webp" : "jpg";
        // a new address for a new picture: the old one stays in the visitors' and Google's caches
        const path = `content/images/live-${s.slug}${again ? `-${picTag(s.srcImg)}` : ""}.${ext}`;
        if (await deps.uploadImage(path, await r.arrayBuffer(), type).catch(() => false)) { s.img = "/" + path; uploaded.set(s.key, s.img); }
      }
      if (!s.img) tried.push(s);
    }
  }
  for (const s of late) if (s.img) update.push(s);
  for (const s of repic) if (uploaded.has(s.key) && !update.includes(s)) update.push(s);
  const failed: PageMark[] = late.filter((s) => !s.img).concat(repic.filter((s) => !uploaded.has(s.key))).map((s) => ({ key: s.key, set: { imgTry: now } }));
  if (!create.length && !update.length && !remove.length) return failed;
  const changes = [
    ...create.concat(update).map((s) => ({ path: `content/live/${s.slug}.md`, text: pageFile(s) })),
    ...remove.map((s) => ({ path: `content/live/${s.slug}.md`, remove: true })),
  ];
  const names = create.concat(update).map((s) => s.slug).concat(remove.map((s) => `-${s.slug}`)).join("، ");
  const verb = create.length ? "Create" : update.length ? "Update" : "Delete";
  await deps.commit(changes, `${verb} بث مباشر “${names}” (لوحة التحكم — البث المباشر)`);
  const marks: PageMark[] = [];
  // the picture uploaded for a new show is the show's own from now on
  for (const s of create.concat(update)) marks.push({ key: s.key, set: { page: "done", pageAt: now, pageRev: s.rev || 0, pageV: PAGE_V, pageStart: s.start, ...(s.fed === "BOXING" && !s.manual ? { pageT: arabicTitle(s) } : {}), ...(uploaded.has(s.key) ? { img: uploaded.get(s.key), ...(s.srcImg ? { imgSrc: s.srcImg } : {}) } : {}) } });
  for (const s of remove) marks.push({ key: s.key, set: { page: "gone", pageAt: now } });
  return marks.concat(failed);
}
/** The page state of the owner's own shows, written onto the latest «manual» row (the panel may have saved meanwhile) */
async function markManualPages(db: D1Database, marks: PageMark[], now: number) {
  const row = await db.prepare("SELECT v FROM live_state WHERE k = 'manual'").first<{ v: string }>();
  let m: Manual = { shows: {} };
  try { m = row ? JSON.parse(row.v) : m; } catch {}
  m.shows = m.shows || {};
  for (const mk of marks) if (m.shows[mk.key]) Object.assign(m.shows[mk.key], mk.set);
  await saveParts(db, [["manual", m]], now);
}

// ── /live/data ─────────────────────────────────────────────────────────────
const DATA_URL = "https://arw-site-bot.m7mdibrahimpc.workers.dev/live/data";
async function purgeData() { await (caches as any).default.delete(new Request(DATA_URL)); }

/** /live/data: the section's shows (edge copy of 20 s), with the visitor's own country and time zone (from the request,
 *  never cached) and the exact time of this answer — a countdown right to the second in the visitor's own time
 *  (owner 2026-11-25: «أي حد بيدخل من بلد مختلفة يظهرله الوقت بتوقيت بلده علي حسب الـ IP ويتكتب اسم الدولة») */
export async function liveDataResponse(env: LiveEnv, cors: Record<string, string>, request?: Request, now = Date.now()): Promise<Response> {
  const cache = (caches as any).default as Cache;
  const key = new Request(DATA_URL);
  let body = "";
  const hit = await cache.match(key);
  if (hit) body = await hit.text();
  else {
    let shows: Record<string, Show> = {}, manual: Manual = { shows: {} }, health: Health = {};
    if (env.ANALYTICS) {
      await ensureTable(env.ANALYTICS);
      const rows = (await readDb(env.ANALYTICS).prepare("SELECT k, v FROM live_state WHERE k IN ('shows', 'manual', 'health')").all<{ k: string; v: string }>()).results || [];
      for (const r of rows) { try { if (r.k === "shows") shows = JSON.parse(r.v); else if (r.k === "health") health = JSON.parse(r.v); else manual = JSON.parse(r.v); } catch {} }
    }
    body = JSON.stringify(publicData(applyManual(shows, manual), now, !!manual.off, health, Array.isArray(manual.order) ? manual.order : []));
    // 20 s at the edge: a crowd at the start of a show costs one database read per 20 s, and a new link shows within it
    await cache.put(key, new Response(body, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20" } }));
  }
  const cf: any = (request as any)?.cf || {};
  const geo = { c: /^[A-Z]{2}$/.test(String(cf.country || "")) ? cf.country : "", tz: /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){0,2}$/.test(String(cf.timezone || "")) ? cf.timezone : "" };
  const out = `{"geo":${JSON.stringify(geo)},"t":${Date.now()},` + body.slice(1);
  return new Response(out, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store", ...cors } });
}

/** The check's answer (POST /api/live/health from .github/workflows/live-check.yml): kept for the servers it names, the
 *  old ones dropped after a day; /live/data shows it within its 20 s edge copy */
export async function saveHealth(env: LiveEnv, checks: any[], now = Date.now()): Promise<{ saved: number }> {
  const db = env.ANALYTICS; if (!db) return { saved: 0 };
  await ensureTable(db);
  const row = await db.prepare("SELECT v FROM live_state WHERE k = 'health'").first<{ v: string }>();
  let h: Health = {}; try { h = row ? JSON.parse(row.v) : {}; } catch { h = {}; }
  for (const k of Object.keys(h)) if (now - h[k].at > 86_400_000) delete h[k];
  let saved = 0;
  for (const c of (Array.isArray(checks) ? checks : []).slice(0, 60)) {
    const u = typeof c?.u === "string" && /^https:\/\/[^\s"'<>]{4,400}$/.test(c.u) ? c.u : ""; if (!u) continue;
    if (c.unknown) { delete h[u]; saved++; continue; }   // not known either way: neither first nor hidden
    h[u] = { ok: c.ok ? 1 : 0, ms: Math.max(0, Math.min(120_000, Math.round(+c.ms || 0))), ...(+c.h > 0 ? { h: Math.min(4320, Math.round(+c.h)) } : {}), at: now };
    saved++;
  }
  await saveParts(db, [["health", h]], now);
  await purgeData().catch(() => {});
  return { saved };
}

/** /live/status: each source's domain and health, for the panel and the watchdog (no links) */
export async function liveStatus(env: LiveEnv): Promise<unknown> {
  if (!env.ANALYTICS) return { sources: {} };
  const st = await loadState(env.ANALYTICS);
  return {
    sources: Object.fromEntries(Object.values(st.sources).map((s) => [s.id, { host: s.host, okAt: s.okAt, fails: s.fails || 0, err: s.err, movedFrom: s.movedFrom, movedAt: s.movedAt }])),
    times: { seen: st.listed?.seen || {}, fightful: st.listed?.t || {}, wwe: st.listed?.wwe || {}, site: st.listed?.site || {} },
    shows: Object.values(st.shows).map((s) => ({ key: s.key, slug: s.slug, start: s.start, end: s.end, how: s.how, srcs: s.srcs, links: s.links.length, page: s.page })),
    // the fight cards: when each schedule last answered, and the boxers whose Arabic name the news bot is to write
    fights: { ok: st.fights?.ok || 0, err: st.fights?.err || "", boxOk: st.fights?.boxOk || 0, boxErr: st.fights?.boxErr || "", names: namesWanted(st.fights, Date.now()), cards: (st.fights?.ev || []).map((e) => ({ id: e.id, start: e.start, ar: e.ar || "", img: !!e.img, ...(e.gone ? { gone: 1 } : {}) })) },
  };
}

// ── The panel: «الأدوات ← البث المباشر» (owner 2026-11-25: «تحكم كامل في القسم في اللوحة لو حبيت أضيف حاجة يدوي أو
//    أعدل حاجة … كل الصلاحيات معايا كاملة») ─────────────────────────────────────────────────────────────────
const PROGRAMS = (): { key: string; fed: string; ar: string; dur: number; ple?: 1 }[] => [
  ...WEEKLY.map(([, p]) => ({ key: p.key, fed: p.fed, ar: p.ar, dur: p.dur })),
  ...PLE.map(([, key, fed, ar]) => ({ key, fed, ar, dur: 240, ple: 1 as const })),
  // a boxing card the weekly schedule doesn't have: the owner adds it with its time, and it takes realfight's channels
  { key: "boxing", fed: "BOXING", ar: "ملاكمة", dur: 300 },
];
const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const httpsUrl = (v: unknown) => { const u = String(v ?? "").trim(); if (u.length > 1500) return null; try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : null; } catch { return null; } };
const QUAL = new Set(["FHD", "HD", "SD", "LQ", ""]);

/** Patch the sources' own shows row with page marks (the panel's write, the cron may have saved meanwhile) */
async function markAutoPages(db: D1Database, marks: PageMark[], now: number) {
  if (!marks.length) return;
  const row = await db.prepare("SELECT v FROM live_state WHERE k = 'shows'").first<{ v: string }>();
  let shows: Record<string, Show> = {};
  try { shows = row ? JSON.parse(row.v) : {}; } catch {}
  for (const mk of marks) if (shows[mk.key]) Object.assign(shows[mk.key], mk.set);
  await saveParts(db, [["shows", shows]], now);
}

/** After the owner's change: the site's pages follow at once (a new show's page, a hidden one's gone, an edit rewritten) */
async function syncPages(db: D1Database, now: number, deps: LiveDeps) {
  const st = await loadState(db);
  const marks = await pages(withFightImages(applyManual(st.shows, st.manual), st.fights), now, deps);
  await markAutoPages(db, marks.filter((m) => st.shows[m.key]), now);
  const own = marks.filter((m) => !st.shows[m.key]);
  if (own.length) await markManualPages(db, own, now);
}

/** The servers as the panel shows them (owner 2026-11-26: no duplicates, nothing that sends people away): «sv» exactly what
 *  visitors see, in order, each once; «hidden» what the owner hid, each once; «dup» / «out» how many source links were left
 *  out as copies of a server already shown / as pages that open only on their own site */
export function panelServers(s: EffShow, srcName: (i: number, s: EffShow) => string, health: Health = {}, now = Date.now()) {
  const block = new Set(s.block || []);
  // an owner's own server keeps the address he typed (raw), which the panel moves or removes it by
  const rawOf = (u: string) => (s.add || []).find((a) => (a.x ? a.u : playable(a.u) || a.u) === u)?.u || u;
  const chk = (u: string) => { const h = health[u]; return h && now - h.at < HEALTH_FRESH ? { ok: h.ok, ms: h.ms, at: h.at } : null; };
  const sv = servers(s, health, now).map((v) => ({ u: v.u, raw: v.m ? rawOf(v.u) : v.u, q: v.q, n: v.n, src: v.m ? "" : srcName(v.s, s), m: v.m ? 1 : 0, x: v.x ? 1 : 0, d: v.d ? 1 : 0, chk: chk(v.u) }));
  const shown = new Set(sv.map((v) => v.u)), hidden: { u: string; q: string; src: string }[] = [], hid = new Set<string>();
  let copies = 0, out = 0;
  for (const l of s.links || []) {
    const u = l.e ? l.u : playable(l.u) || outerLink(l.u);
    if (!u) { out++; continue; }
    if (block.has(l.u) || block.has(u)) { if (!hid.has(u) && !shown.has(u)) { hid.add(u); hidden.push({ u, q: l.q, src: srcName(l.s, s) }); } continue; }
    if (shown.has(u)) copies++;
  }
  // every link that plays a shown server, less the one it is shown as: a copy
  return { sv, hidden, dup: Math.max(0, copies - sv.filter((v) => !v.m).length), out };
}

function adminView(st: LiveState, now: number) {
  const eff = applyManual(st.shows, st.manual);
  const list = Object.values(eff).filter((s) => now < s.end + ENDED_KEEP || st.manual.shows[s.key]?.def && now < s.end + ENDED_KEEP);
  list.sort((a, b) => { const A = now >= a.end ? 1 : 0, B = now >= b.end ? 1 : 0; return A - B || (!A && ((orderOf(st.manual, a.key) || 1e9) - (orderOf(st.manual, b.key) || 1e9))) || (A ? b.start - a.start : a.start - b.start); });
  const srcName = (i: number, s: EffShow) => s.srcs[i - 1] || "";
  return {
    now, off: !!st.manual.off, order: st.manual.order || [],
    sources: SOURCES.map((d) => { const x = st.sources[d.id] || { id: d.id, host: d.host }; return { id: d.id, home: d.host, host: x.host, okAt: x.okAt || 0, fails: x.fails || 0, err: x.err || "", movedFrom: x.movedFrom || "", movedAt: x.movedAt || 0 }; })
      .concat([{ id: "realfight", home: "realfight.top", host: "realfight.top", okAt: st.fights?.ok || 0, fails: 0, err: st.fights?.err || "", movedFrom: "", movedAt: 0 }]),
    programs: PROGRAMS(),
    shows: list.map((s) => {
      const auto = st.shows[s.key];
      const o = st.manual.shows[s.key] || {};
      return {
        key: s.key, slug: s.slug, t: arabicTitle(s), name: s.name, fed: s.fed, prog: s.prog, date: s.date, start: s.start, end: s.end, how: s.how,
        st: statusOf(s, now), img: s.img || null, hide: !!s.hide, note: s.note || "", vod: s.vod || "", own: !auto, page: s.page || "", edited: !!st.manual.shows[s.key],
        auto: auto ? { t: arabicTitle(auto), start: auto.start, end: auto.end, img: auto.img || null, how: auto.how } : null,
        ...panelServers(s, srcName, st.health || {}, now),
        add: o.add || [],
        servers: servers(s, st.health || {}, now).filter((v) => !v.d).length,
      };
    }),
  };
}

export async function liveAdmin(env: LiveEnv, request: Request, deps: LiveDeps, now = Date.now()): Promise<{ status?: number; body: any }> {
  const db = env.ANALYTICS;
  if (!db) return { status: 500, body: { success: false, error: "قاعدة البيانات مش متوصلة" } };
  const st = await loadState(db);
  if (request.method === "GET") return { body: { success: true, ...adminView(st, now) } };
  const b: any = await request.json().catch(() => ({}));
  const fail = (error: string) => ({ status: 400, body: { success: false, error } });
  const eff = applyManual(st.shows, st.manual);
  const m = st.manual;
  const entry = (k: string) => (m.shows[k] = m.shows[k] || {});
  const bump = (k: string) => { const e = entry(k); e.rev = (e.rev || 0) + 1; };
  const parts: [string, unknown][] = [];
  let pagesToo = false;
  const key = String(b.key || "");
  const show = eff[key];
  const needShow = () => (show ? null : fail("العرض ده مش موجود (يمكن اتشال)."));
  const time = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > now - 30 * 86_400_000 && n < now + 90 * 86_400_000 ? Math.round(n) : null; };

  switch (b.action) {
    case "save": {                     // name, time, end, picture, a note on the page, the full show's page
      const bad = needShow(); if (bad) return bad;
      const e = entry(key);
      // the name as the sources give it («عرض داينامايت») is no change of the owner's
      if ("t" in b) { const t = clean(b.t, 80); const src = st.shows[key]; if (t && !(src && t === arabicTitle(src))) e.t = t; else delete e.t; }
      if ("start" in b) { if (b.start === null || b.start === "") delete e.start; else { const t = time(b.start); if (!t) return fail("وقت البداية مش صحيح"); e.start = t; } }
      if ("end" in b) { if (b.end === null || b.end === "") delete e.end; else { const t = time(b.end); if (!t) return fail("وقت النهاية مش صحيح"); e.end = t; } }
      const s0 = e.start || show!.start, e0 = e.end || (e.start ? show!.end - show!.start + e.start : show!.end);
      if (e0 <= s0 || e0 - s0 > 14 * 3_600_000) return fail("النهاية لازم تبقى بعد البداية وبحد أقصى 14 ساعة");
      if ("img" in b) { const v = String(b.img || "").trim(); if (!v) delete e.img; else if (/^\/content\/images\/[\w.-]+$/.test(v) || httpsUrl(v)) e.img = v; else return fail("رابط الصورة مش صحيح"); }
      if ("note" in b) { const n = clean(b.note, 300); if (n) e.note = n; else delete e.note; }
      if ("vod" in b) {
        const v = String(b.vod || "").trim().replace(/^https?:\/\/(?:www\.)?arab-wrestling\.com/i, "");
        if (!v) delete e.vod; else if (/^\/[^\s<>"']{2,300}$/.test(v)) e.vod = v; else return fail("رابط العرض الكامل لازم يكون صفحة من الموقع");
      }
      bump(key); pagesToo = true; break;
    }
    case "hide": case "unhide": {
      const bad = needShow(); if (bad) return bad;
      if (b.action === "hide") entry(key).hide = 1; else delete entry(key).hide;
      bump(key); pagesToo = true; break;
    }
    case "link-add": {
      const bad = needShow(); if (bad) return bad;
      const u = httpsUrl(b.u); if (!u) return fail("الرابط مش صحيح");
      const q = QUAL.has(String(b.q || "")) ? String(b.q || "") : "";
      const e = entry(key); e.add = e.add || [];
      if (e.add.length >= 40) return fail("وصلت لأقصى عدد روابط يدوية للعرض (40)");
      if (e.add.some((a) => a.u === u)) return fail("الرابط ده مضاف قبل كده");
      e.add.unshift({ u, q, ...(b.x ? { x: 1 as const } : {}), at: now });
      if (e.block) e.block = e.block.filter((x) => x !== u);
      break;
    }
    case "link-move": {                 // the owner's own servers: up or down
      const e = entry(key); const i = (e.add || []).findIndex((a) => a.u === b.u); const j = i + (b.dir === "up" ? -1 : 1);
      if (i < 0 || j < 0 || j >= e.add!.length) return fail("مينفعش");
      [e.add![i], e.add![j]] = [e.add![j], e.add![i]]; break;
    }
    case "link-del": {                  // the owner's link goes; a source's link is hidden (and comes back with «link-restore»)
      const bad = needShow(); if (bad) return bad;
      const u = String(b.u || ""); const e = entry(key);
      if (e.add?.some((a) => a.u === u)) e.add = e.add.filter((a) => a.u !== u);
      else { e.block = Array.from(new Set([...(e.block || []), u])).slice(-200); }
      break;
    }
    case "link-restore": {             // back under every address it was hidden by (the source's or the one that plays)
      const u = String(b.u || ""); const e = entry(key);
      e.block = (e.block || []).filter((x) => x !== u && playable(x) !== u); break;
    }
    case "add-show": {                  // a show the owner adds by hand: it merges with the sources' when they post it
      const prog = String(b.prog || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
      const date = String(b.date || "");
      if (prog.length < 2) return fail("اختار البرنامج أو اكتب اسمه بالإنجليزي");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("التاريخ مش صحيح");
      const start = time(b.start); if (!start) return fail("وقت البداية مش صحيح");
      const end = b.end ? time(b.end) : null;
      if (end && (end <= start || end - start > 14 * 3_600_000)) return fail("النهاية لازم تبقى بعد البداية وبحد أقصى 14 ساعة");
      const k = `${prog}-${date}`;
      if (eff[k] && !eff[k].hide) return fail("العرض ده موجود بالفعل في القسم — عدّله من القائمة");
      const known = PROGRAMS().find((p) => p.key === prog);
      const name = clean(b.name, 80) || (known ? `${known.fed} ${prog.replace(/-/g, " ")}` : prog.replace(/-/g, " "));
      const ar = clean(b.ar, 80) || known?.ar || "";
      const fed = clean(b.fed, 12).toUpperCase() || known?.fed || "WWE";
      const old = m.shows[k] || {};
      m.shows[k] = { ...old, def: { name, fed, prog, date, ar, ...(known?.ple ? { ple: 1 as const } : {}) }, start, ...(end ? { end } : old.end ? {} : { end: start + (known?.dur || 180) * 60_000 + GRACE }), rev: (old.rev || 0) + 1 };
      delete m.shows[k].hide;
      const img = String(b.img || "").trim();
      if (img && (/^\/content\/images\/[\w.-]+$/.test(img) || httpsUrl(img))) m.shows[k].img = img;
      pagesToo = true; break;
    }
    case "delete": {                    // the owner's own show goes for good; a sources' show is hidden
      const bad = needShow(); if (bad) return bad;
      if (st.shows[key]) { entry(key).hide = 1; bump(key); }
      else { m.shows[key] = { ...m.shows[key], hide: 1 }; bump(key); }
      pagesToo = true; break;
    }
    case "reset": {                     // back to what the sources say
      if (!m.shows[key]) return fail("مفيش تعديلات على العرض ده");
      if (!st.shows[key]) return fail("ده عرض مضاف يدوي — امسحه بدل ما ترجّعه");
      const keep = m.shows[key];
      m.shows[key] = { rev: (keep.rev || 0) + 1, ...(keep.pageRev ? { pageRev: keep.pageRev } : {}) };
      pagesToo = true; break;
    }
    case "image": {                     // a picture from the owner's device (the panel's own resize), or from a link
      const bad = needShow(); if (bad) return bad;
      if (!deps.uploadImage) return fail("رفع الصور مش متاح");
      let bytes: ArrayBuffer | null = null, type = "image/jpeg";
      if (b.base64) { try { const bin = atob(String(b.base64)); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); bytes = a.buffer; } catch { return fail("الصورة بايظة"); } }
      else if (b.url) {
        const u = httpsUrl(b.url); if (!u) return fail("رابط الصورة مش صحيح");
        const r = await get(u, 12000); type = r?.headers.get("content-type") || "";
        if (!r || !r.ok || !/^image\//.test(type)) return fail("مقدرتش أجيب الصورة من الرابط ده");
        bytes = await r.arrayBuffer();
      }
      if (!bytes || bytes.byteLength < 200 || bytes.byteLength > 8 * 1024 * 1024) return fail("الصورة فاضية أو أكبر من 8 ميجا");
      const ext = /png/.test(type) ? "png" : /webp/.test(type) ? "webp" : "jpg";
      const e = entry(key); const path = `content/images/live-${show!.slug}-${(e.rev || 0) + 1}.${ext}`;
      if (!(await deps.uploadImage(path, bytes, type).catch(() => false))) return fail("رفع الصورة فشل، جرّب تاني");
      e.img = "/" + path; bump(key); pagesToo = true; break;
    }
    case "refresh": {                   // read the sources' pages of this show again within the minute
      const bad = needShow(); if (bad) return bad;
      let n = 0;
      for (const p of Object.values(st.posts)) if (p.key === key) { delete p.readAt; n++; }
      if (!n) return fail("مفيش صفحات مصادر للعرض ده لسه");
      parts.push(["posts", st.posts]); break;
    }
    case "announce": {                  // the post «the live started» by hand (owner 2026-11-26: «انشر بقا عرض دايناميت انه لايف»)
      const bad = needShow(); if (bad) return bad;
      if (statusOf(show, now) !== "live" || show.page !== "done" || m.off || show.hide) return fail("العرض لازم يكون مباشر دلوقتي وصفحته على الموقع.");
      if (!deps.announce) return fail("النشر مش متوصل");
      const r = await deps.announce(announceOf(show));
      const msg: Record<string, string> = { sent: "اتنشر", already: "اتنشر قبل كده للعرض ده", paused: "النشر على السوشيال متوقف من اللوحة", page: "صفحة العرض لسه مش ظاهرة على الموقع، جرب كمان دقيقة", failed: "تليجرام مردش، جرب تاني" };
      return r === "sent" || r === "already" ? { body: { success: true, posted: r, msg: msg[r], ...adminView(st, now) } } : fail(msg[r] || r);
    }
    case "off": case "on": { if (b.action === "off") m.off = 1; else delete m.off; break; }
    case "order": {                     // the owner's order of the shows (panel «ترتيب البثوث»); an empty list: the usual order
      const keys = Array.isArray(b.keys) ? [...new Set(b.keys.map((k: unknown) => String(k)).filter((k: string) => eff[k]))].slice(0, 60) as string[] : [];
      if (keys.length) m.order = keys; else delete m.order;
      break;
    }
    case "host": {                      // a source moved and the bot didn't find it: its new domain by hand
      const src = SOURCES.find((s) => s.id === b.src); if (!src) return fail("المصدر مش معروف");
      const h = String(b.host || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) return fail("اكتب الدومين بس، زي watchwrestling.to");
      const x = st.sources[src.id] || { id: src.id, host: src.host };
      st.sources[src.id] = { ...x, movedFrom: x.host, movedAt: now, host: h, fails: 0, err: "" };
      parts.push(["sources", st.sources]); break;
    }
    default: return fail("طلب مش معروف");
  }
  parts.push(["manual", m]);
  await saveParts(db, parts, now);
  await purgeData().catch(() => {});
  let pageErr = "";
  if (pagesToo) await syncPages(db, now, deps).catch((e) => { pageErr = String(e?.message || e); });
  const fresh = await loadState(db);
  return { body: { success: true, ...(pageErr ? { pageErr } : {}), ...adminView(fresh, now) } };
}
