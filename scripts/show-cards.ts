// Fills «نزالات العرض» for every show that has a results story: editorial/show-cards/<show file>.json (rules and checks
// in lib/show-cards.cjs, INCIDENTS #1784). Runs after the live-results pass. A story is read once it has been still for
// SETTLE_HOURS, and again only if its text changed. Stories already gone from the site are listed with their address in
// the repository's history in editorial/show-cards-backlog.json. A show with no story at all (Mexico, Japan, the small
// promotions) gets its list out of Fightful's English results post of the same evening (lib/english-results.cjs, #1853).
//   npx tsx scripts/show-cards.ts
import fs from "fs";
import path from "path";
import crypto from "crypto";
import matter from "gray-matter";
import { queryGemini, geminiQuotaExhausted } from "./fightful-watcher";
const { storyFor, checkCard, programOf, dayOf } = require("../lib/show-cards.cjs");
const { cardFromPost, monthlyPage, episodeOf, reportFor, programFor, namesFrom, goodNames, looksLikeName } = require("../lib/english-results.cjs");

const ROOT = process.cwd();
const OUT = path.join(ROOT, "editorial", "show-cards");
const BACKLOG = path.join(ROOT, "editorial", "show-cards-backlog.json");
const OUTSIDE = path.join(ROOT, "editorial", "show-cards-outside.json"); // shows still looked for: {tries, at}
const NAMES = path.join(ROOT, "editorial", "show-card-names.json"); // English ring name → Arabic, beside scripts/wrestler-names.json
const SETTLE_HOURS = 2;
const OUTSIDE_PER_RUN = 4;
const OUTSIDE_DAYS = 30;
const OUTSIDE_TRIES = 8; // 6 hours apart, then 12, 18…: about nine days
const MAX_TRIES = 3;
const PER_RUN = 20;
const CALLS_FOR_NEWS = 1100; // the day's Gemini requests the backlog leaves to the news

export const promptFor = (title: string, body: string) => `أنت محرر في موقع مصارعة عربي. أمامك تقرير نتائج عرض. استخرج منه قائمة النزالات التي أقيمت فعلًا في هذا العرض، بترتيبها في التقرير، دون أي إشارة إلى الفائز أو النتيجة.

أعد JSON فقط بهذا الشكل:
{"place": "", "matches": [{"label": "", "main": false, "sides": ["", ""]}]}

القواعد:
- place: مكان إقامة العرض كما ورد في التقرير حرفيًا وبنفس ترتيب الكلمات (مثل «صالة كذا في مدينة كذا»)، دون التاريخ ودون القناة أو المنصة. إن لم يرد فاتركه فارغًا.
- matches: كل نزال انتهى بسطر «🏆» أو «🤝» أو «⚖️» في التقرير، ولا شيء غيره: لا مقابلات، ولا اشتباكات، ولا نزالات أُعلن عنها لعرض قادم أو ذُكرت من عرض سابق.
- sides: طرف واحد لكل عنصر، وبأسماء منقولة حرفيًا من التقرير دون تغيير أي حرف. الفريق الواحد عنصر واحد، مثل «فريق ذا 946 (كارميلو هايز وكروز مونتانا)» أو «ذا بيست وستيلا» . النزال الثلاثي ثلاثة عناصر. لا تكتب «البطل» أو «البطلة» أو أسماء المرافقين.
- label: اللقب المتنافَس عليه أو نوع النزال كما في عنوان المواجهة في التقرير، دون «المواجهة الأولى:» ودون «الحدث الرئيسي:».
- main: true للنزال الذي يصفه التقرير بالحدث الرئيسي فقط.
- إذا لم يذكر التقرير أسماء طرفين على الأقل لنزال ما فاحذف ذلك النزال.

عنوان التقرير: ${title}

التقرير:
${body}`;

const hashOf = (s: string) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);
const readDir = (dir: string) => fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
  try { const g = matter(fs.readFileSync(path.join(dir, f), "utf8")); return { ...g.data, file: f, body: g.content } as any; } catch { return null; }
}).filter(Boolean) as any[];

async function gone(url: string): Promise<{ title: string; body: string } | null> {
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (!r || !r.ok) return null;
  const g = matter(await r.text());
  return { title: String(g.data.title || ""), body: g.content };
}

export async function runShowCards(ask: typeof queryGemini = queryGemini, now = Date.now()): Promise<number> {
  fs.mkdirSync(OUT, { recursive: true });
  const shows = readDir(path.join(ROOT, "content", "shows")).sort((a, b) => +new Date(b.event_date) - +new Date(a.event_date));
  const news = readDir(path.join(ROOT, "content", "news")).filter((n) => /نتائج/.test(String(n.title || "")));
  const backlog: Record<string, string> = fs.existsSync(BACKLOG) ? JSON.parse(fs.readFileSync(BACKLOG, "utf8")) : {};
  // Two different shows of one programme on one day («RAW» and «John Cena Classic»): the story is the plain one's
  const first = new Map<string, string>();
  const key = (s: any) => `${programOf(s.program_name)}|${dayOf(s.event_date)}|${/تعليق/.test(`${s.title} ${s.program_name}`)}`;
  for (const s of shows) { const k = key(s), had = first.get(k); if (!had || s.file.replace(/^\d+-/, "").length < had.replace(/^\d+-/, "").length) first.set(k, s.file); }

  // The Arabic-commentary copy of an evening has the same story: one reading serves both
  const read = new Map<string, any>();
  for (const f of fs.readdirSync(OUT)) { try { const c = JSON.parse(fs.readFileSync(path.join(OUT, f), "utf8")); if (c.matches && !c.error) read.set(c.hash, c); } catch { /* rewritten below */ } }

  let made = 0, asked = 0;
  for (const show of shows) {
    if (asked >= PER_RUN || geminiQuotaExhausted()) break;
    if (first.get(key(show)) !== show.file) continue;
    const slug = show.file.slice(0, -3), file = path.join(OUT, `${slug}.json`);
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
    if (old?.source && old.matches) continue; // read out of the English report and checked there
    let story = storyFor(show, news);
    if (story) {
      if (now - +new Date(story.date) < SETTLE_HOURS * 3600_000) continue;
    } else {
      if (old?.matches || !backlog[slug] || (old?.tries || 0) >= MAX_TRIES) continue;
      const calls = Number(JSON.parse(fs.readFileSync(path.join(ROOT, "watcher-state.json"), "utf8")).apiCallsToday) || 0;
      if (calls > CALLS_FOR_NEWS) continue;
      story = await gone(backlog[slug]);
      if (!story) { console.warn(`[Show Cards] ${slug}: the old story did not open`); continue; }
    }
    const hash = hashOf(story.body);
    if (old?.hash === hash && (old.matches || old.tries >= MAX_TRIES)) continue;
    if (read.has(hash)) { fs.writeFileSync(file, JSON.stringify(read.get(hash), null, 1) + "\n"); made++; continue; }
    asked++;
    const answer = await ask(promptFor(story.title, story.body), true, 0.1, 4000);
    if (!answer) continue;
    let raw: any = null;
    try { raw = JSON.parse(answer.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch { /* counted as a failed try */ }
    const { card, error } = checkCard(raw, story.body);
    if (card) { read.set(hash, { hash, ...card }); fs.writeFileSync(file, JSON.stringify({ hash, ...card }, null, 1) + "\n"); made++; console.log(`[Show Cards] ✅ ${slug}: ${card.matches.length} matches`); continue; }
    console.warn(`[Show Cards] ⚠️ ${slug}: ${error}`);
    // A card from the story's earlier text stays until the new one passes
    fs.writeFileSync(file, JSON.stringify({ ...(old?.matches ? old : {}), hash, tries: (old?.hash === hash ? old.tries || 0 : 0) + 1, error }, null, 1) + "\n");
  }
  return made;
}

const HEADERS = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36", Accept: "application/json" };
const askNames = (names: string[], known: Record<string, string>) => `اكتب أسماء المصارعين التالية بحروف عربية كما تُنطق، دون ترجمة المعنى ودون أي كلمة زائدة أو أرقام أو علامات. «Jr.» تكتب «جونيور».
أمثلة من الموقع: ${Object.entries(known).slice(0, 25).map(([en, ar]) => `${en} = ${ar}`).join("، ")}
أجب بكائن JSON فقط، مفتاحه الاسم الإنجليزي كما هو وقيمته الاسم العربي:
${JSON.stringify(names)}`;

/** The lists no Arabic story can give: from Fightful's results post of the same evening. Returns how many were written. */
export async function runOutsideCards(ask: typeof queryGemini = queryGemini, get: typeof fetch = fetch, now = Date.now()): Promise<number> {
  const shows = readDir(path.join(ROOT, "content", "shows")).sort((a, b) => +new Date(b.event_date) - +new Date(a.event_date));
  const news = readDir(path.join(ROOT, "content", "news")).filter((n) => /نتائج/.test(String(n.title || "")));
  const backlog: Record<string, string> = fs.existsSync(BACKLOG) ? JSON.parse(fs.readFileSync(BACKLOG, "utf8")) : {};
  const wait: Record<string, { tries: number; at: number }> = fs.existsSync(OUTSIDE) ? JSON.parse(fs.readFileSync(OUTSIDE, "utf8")) : {};
  const mine: Record<string, string> = JSON.parse(fs.readFileSync(NAMES, "utf8")), site = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "wrestler-names.json"), "utf8"));
  const before = JSON.stringify(wait), lists = new Map<string, any[]>(), next: typeof wait = {};
  const read = async (query: string) => {
    const r = await get(`https://www.fightful.com/wp-json/wp/v2/posts${query}`, { headers: HEADERS, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    return r && r.ok ? await r.json().catch(() => null) : null;
  };
  let made = 0, looked = 0, down = false;
  for (const show of shows) {
    const slug = show.file.slice(0, -3), file = path.join(OUT, `${slug}.json`), age = now - +new Date(show.event_date);
    if (!(age > 0 && age < OUTSIDE_DAYS * 864e5) || !programFor(show)) continue;
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null, had = wait[slug];
    if (old?.matches || ((storyFor(show, news) || backlog[slug]) && (old?.tries || 0) < MAX_TRIES)) continue; // our own story comes first
    if (had) next[slug] = had;
    if (down || looked >= OUTSIDE_PER_RUN || (had && (had.tries >= OUTSIDE_TRIES || now - had.at < had.tries * 6 * 3600_000))) continue;
    looked++;
    const day = new Date(show.event_date).toISOString().slice(0, 10), at = (n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 19);
    const brand = (String(show.program_name).match(/AAA/) || String(show.program_name).match(/[A-Za-z]+/) || [""])[0], key = `${brand}|${day}`;
    if (!lists.has(key)) {
      const list: any[] = [];
      for (let page = 1; page <= 3 && list.length === (page - 1) * 100; page++) { // a brand's posts of eleven days
        const part = await read(`?search=${brand}%20results&per_page=100&page=${page}&after=${at(-3)}&before=${at(8)}&_fields=id,date,link,title`);
        if (Array.isArray(part)) list.push(...part); else if (page === 1) down = true; // a page past the last one is an error too
      }
      if (down) { console.warn("[Show Cards] Fightful did not answer; the shows without a story wait"); continue; }
      lists.set(key, list.map((p: any) => ({ id: p.id, date: p.date, link: p.link, title: p.title?.rendered || "" })));
    }
    next[slug] = { tries: (had?.tries || 0) + 1, at: now };
    const found = reportFor(show, lists.get(key), shows, now), full = found && await read(`/${found.id}?_fields=link,content`);
    let post = full?.content?.rendered ? { link: found.link, html: full.content.rendered } : null;
    const monthly = !post && monthlyPage(show);
    if (monthly) {
      const r = await get(monthly, { headers: { ...HEADERS, Accept: "text/html" }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
      const own = r && r.ok ? episodeOf(show, await r.text().catch(() => "")) : null;
      if (own) post = { link: monthly, html: own };
    }
    if (!post) { console.log(`[Show Cards] ${slug}: no English report of that evening yet`); continue; }
    let out = cardFromPost(post, namesFrom(mine, site));
    const unknown = out.unknown.filter(looksLikeName).slice(0, 25);
    const calls = Number(JSON.parse(fs.readFileSync(path.join(ROOT, "watcher-state.json"), "utf8")).apiCallsToday) || 0;
    if (unknown.length && calls <= CALLS_FOR_NEWS && !geminiQuotaExhausted()) {
      let answer: any = null;
      try { answer = JSON.parse(String(await ask(askNames(unknown, mine), true, 0.1, 2000)).replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch { /* the names stay unknown */ }
      const good = goodNames(unknown, answer, site, mine);
      if (Object.keys(good).length) {
        const again = cardFromPost(post, namesFrom(mine, good, site));
        if (again.card) { out = again; Object.assign(mine, good); fs.writeFileSync(NAMES, JSON.stringify(Object.fromEntries(Object.entries(mine).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + "\n"); }
      }
    }
    if (!out.card) { console.warn(`[Show Cards] ⚠️ ${slug}: ${out.error} of ${post.link}`); continue; }
    fs.writeFileSync(file, JSON.stringify(out.card, null, 1) + "\n");
    delete next[slug]; made++;
    console.log(`[Show Cards] ✅ ${slug}: ${out.card.matches.length} matches from ${post.link}`);
  }
  if (JSON.stringify(next) !== before) fs.writeFileSync(OUTSIDE, JSON.stringify(next, null, 1) + "\n");
  return made;
}

if (require.main === module) {
  runShowCards().then(async (n) => console.log(`[Show Cards] Done: ${n} card(s), ${await runOutsideCards()} from English reports.`)).catch((e) => { console.error("[Show Cards] Fatal:", e); process.exit(0); });
}
