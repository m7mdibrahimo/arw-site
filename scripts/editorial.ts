// ── Editorial memory + AI copy-editing for the news pipeline ─────────────────
// One place the whole pipeline learns from:
//   editorial/style-guide.md   — rules sent verbatim to Gemini with every article
//   editorial/corrections.json — wrong→right spellings, auto-applied AND shown to Gemini
// Adding a rule/correction there changes every future article, with no code change.
//
// On top of that, every generated article gets a second Gemini pass acting as a
// copy editor (proofreadPrompt/applyProofEdits) and, when a similar recent story
// exists, a Gemini same-story check (duplicatePrompt) before it may be published.
import fs from "fs";
import path from "path";
import { loadCorrections, applyCorrections, nounAfterPreposition, checkArticle, tokens, jaccard, initialsInTeams, type NewsFile, type QaIssue } from "./news-qa";

const EDITORIAL_DIR = path.join(process.cwd(), "editorial");

// ── Lessons the bots teach themselves (INCIDENTS #1945) ──────────────────────
// The owner (2026-12-29): «مش عايزه يفضل معتمد عليك عايزه هو يفهم من نفسه». scripts/second-look.ts reads every published
// story against its source again; what an English phrase was wrongly turned into is kept here with the right wording, and
// shown to Gemini only when a new source has that same phrase — so one mistake is enough to learn from.
export interface Lesson { en: string; wrong: string; right: string; times: number; at: string }
const lessonsFile = () => path.join(process.cwd(), "editorial", "lessons.json");
export const MAX_LESSONS = 1500;
export function loadLessons(): Lesson[] {
  try { return JSON.parse(fs.readFileSync(lessonsFile(), "utf-8")).lessons || []; } catch { return []; }
}
const enKey = (t: string) => t.toLowerCase().replace(/[\u2018\u2019\u02BC]/g, "'").replace(/\s+/g, " ").trim();
const enIn = (phrase: string, source: string) => new RegExp(`(?<![a-z0-9])${enKey(phrase).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(source);
export function saveLessons(found: { en: string; wrong: string; right: string }[], now = new Date()): number {
  const all = loadLessons();
  let added = 0;
  for (const f of found) {
    const old = all.find(l => enKey(l.en) === enKey(f.en));
    if (old) { old.times++; old.at = now.toISOString(); if (old.wrong !== f.wrong) { old.wrong = f.wrong; old.right = f.right; } }
    else { all.push({ en: f.en.trim(), wrong: f.wrong, right: f.right, times: 1, at: now.toISOString() }); added++; }
  }
  // the most repeated and the newest stay
  all.sort((a, b) => b.times - a.times || b.at.localeCompare(a.at));
  fs.mkdirSync(path.dirname(lessonsFile()), { recursive: true });
  fs.writeFileSync(lessonsFile(), JSON.stringify({ _comment: "ترجمات غلط لقاها المراجع الآلي بعد النشر، وبتتعرض على الموديل لما نفس الجملة الإنجليزية تيجي تاني (scripts/second-look.ts)", lessons: all.slice(0, MAX_LESSONS) }, null, 1) + "\n", "utf-8");
  return added;
}
export function lessonsForSource(sourceText: string, max = 25): string {
  if (!sourceText) return "";
  // a "live event" lesson (an untelevised show) is not about a "premium live event" (INCIDENTS #1951)
  const src = enKey(sourceText).replace(/premium live event/g, "premium-live-show");
  const hits = loadLessons().filter(l => enIn(l.en, src)).slice(0, max);
  return hits.length ? `\n## جمل في المصدر ده اتترجمت غلط قبل كده (لا تكرر الغلط)\n${hits.map(l => `- "${l.en}" ← ✅ ${l.right} (❌ ${l.wrong})`).join("\n")}\n` : "";
}

/** «Instead of giving the usual PSA to stop listening to scammers, I'm asking…» was told as if he had asked for exactly that
 *  (INCIDENTS #2040): what the source says was NOT done is put before the writer and every reader of the story. */
export function notDoneInSource(sourceText: string, max = 5): string[] {
  const text = sourceText.replace(/[‘’ʼ]/g, "'").replace(/\s+/g, " ");
  return [...new Set((text.match(/\b(?:instead of|rather than) [a-z]+ing\b[^.,;!?"“”]{3,140}/gi) || []).map(m => m.trim()))].slice(0, max);
}
/** Percentages of the source a story about figures leaves out: «the review found flaws» without the review's own numbers (INCIDENTS #2040). */
export function missingPercents(body: string, sourceText: string): string[] {
  const of = (t: string) => [...new Set([...t.matchAll(/(?<![\d.])(\d+(?:\.\d+)?) ?(?:%|percent\b|per cent\b|بالمئة|بالمائة|في المئة|في المائة)/g)].map(m => m[1]))];
  const told = of(body);
  return told.length < 2 ? [] : of(sourceText).filter(n => !told.includes(n)).slice(0, 8);
}
export const missingPercentsHint = (body: string, sourceText: string): string => {
  const list = missingPercents(body, sourceText);
  return list.length ? `\nنسب في المصدر مش موجودة في الخبر: ${list.map(n => `${n}%`).join("، ")}. لو الخبر بيقول إن مراجعة أو رد وصل لأرقام تانية من غير ما يقولها، الجملة مبهمة: حط فيها أهم رقمين من المصدر. لو مش مهمة للخبر سيبها.\n` : "";
};
/** «لترد بكلمات حاسمة أكدت عدم وجود نية للعودة» while the source gives the four words she wrote (Mercedes Moné, INCIDENTS #2046):
 *  a reply that is described and never told. */
export function untoldReplies(body: string): string[] {
  return (body.match(/[^.\n]*(?<![ء-ي])(?:بكلمات|بكلمة|بعبارة|بجملة|برد|ردا) (?:حاسمة?|قوية?|ساخرة?|قاسية?|مقتضبة?|نارية?|لاذعة?)(?![ء-ي])[^.\n]*/g) || [])
    .filter(s => !/["«“:]/.test(s)).map(s => s.trim()).slice(0, 3);
}
export const untoldRepliesHint = (body: string, sourceText: string): string => {
  const list = /["“]/.test(sourceText) ? untoldReplies(body) : [];
  return list.length ? `\nجمل بتوصف الرد من غير ما تقوله: ${list.map(s => `«${s}»`).join("، ")}. لو المصدر ناقل الرد نفسه، الجملة مبهمة: اكتب الرد بمعناه («My least favorite match» = «ردت بأنه أقل نزال تفضله») بدل وصفه.\n` : "";
};

export function editorialGuideForPrompt(sourceText = ""): string {
  let guide = "";
  try {
    guide = fs.readFileSync(path.join(EDITORIAL_DIR, "style-guide.md"), "utf-8");
  } catch {}
  const notDone = notDoneInSource(sourceText);
  const corrections = loadCorrections();
  const never = corrections.filter(c => !c.regex).map(c => `- ❌ ${c.wrong} ← ✅ ${c.right}`);
  // Pattern rules (mostly show/federation names) are applied automatically after
  // writing, but Gemini should also learn the approved form itself.
  const approved = [...new Set(corrections.filter(c => c.regex && c.right && (/[A-Za-z]/.test(c.right) || c.right.includes(" "))).map(c => c.right))];
  return `${guide}\n\n## صيغ ممنوعة وتصحيحها (أخطاء وصلت للموقع من قبل — لا تكررها أبداً)\n${never.join("\n")}\n\n## أسماء تُكتب دائماً بهذه الصيغة بالضبط (لا تعرّبها ولا تغيّرها)\n${approved.join("، ")}\n${lessonsForSource(sourceText)}${notDone.length ? `\n## حاجات المصدر بيقول إنها ماحصلتش (ممنوع تتكتب كأنها حصلت؛ اكتبها «بدلا من…» أو سيبها)\n${notDone.map(x => `- "${x}"`).join("\n")}\n` : ""}`;
}

export interface ArticleDraft { title: string; body: string; tags: string[] }
export interface ProofEdit { field: "title" | "body" | "tags"; find: string; replace: string; reason?: string; confirmed?: "spelling"; en?: string }

// ── Words no other story ever used (INCIDENTS #1963) ──
// «تمكن من الإهاز على سموكس» (for «الإجهاز») went live: not a word, and no list of known mistakes had it. A word that is in none of
// the site's other stories is rare (a handful per story) and is where such slips are, so the readers are told to look at each one.
// Never a block and never an automatic change: most of them are sound words used for the first time.
let wordsOnSite: { count: Map<string, number>; bodies: Set<string>; glossary: Set<string> } | null = null;
const arabicWords = (t: string) => [...new Set(t.replace(/[\u064B-\u0652\u0670]/g, "").match(/[\u0621-\u064A]{4,}/g) || [])];
const wordStem = (w: string) => w.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة$/, "ه").replace(/^[وف](?=.{4})/, "").replace(/^(?:بال|كال|لل|ال)(?=.{3})/, "");
const stemsOf = (t: string) => new Set(arabicWords(t).map(wordStem));
export function strangeWords(title: string, body: string, max = 25): string[] {
  if (!wordsOnSite) {
    const dir = path.join(process.cwd(), "content", "news"), count = new Map<string, number>(), bodies = new Set<string>();
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      if (!f.endsWith(".md")) continue;
      const m = fs.readFileSync(path.join(dir, f), "utf-8").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      if (!m) continue;
      const t = (m[1].match(/^title:.*$/m) || [""])[0];
      bodies.add(m[2].trim());
      for (const s of stemsOf(`${t}\n${m[2]}`)) count.set(s, (count.get(s) || 0) + 1);
    }
    let names: string[] = [];
    try { names = Object.values(JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8"))) as string[]; } catch {}
    wordsOnSite = { count, bodies, glossary: stemsOf(names.join(" ")) };
  }
  const { count, bodies, glossary } = wordsOnSite;
  if (count.size < 5000) return []; // too few stories to say a word is unusual
  const own = bodies.has(body.trim()) ? 1 : 0; // a published story read again counts itself
  return arabicWords(`${title}\n${body}`).filter(w => { const s = wordStem(w); return !glossary.has(s) && (count.get(s) || 0) <= own; }).slice(0, max);
}
export function strangeWordsHint(title: string, body: string): string {
  const list = strangeWords(title, body);
  return list.length ? `\nكلمات في الخبر لم تظهر في أي خبر آخر على الموقع. اقرأ كل واحدة وحدها في جملتها: لو ناقصها حرف أو فيها حرف زائد أو ليست كلمة عربية فصحّحها («الإهاز على خصمه» ← «الإجهاز على خصمه»)، ولو سليمة اتركها كما هي:\n${list.join("، ")}\n` : "";
}

/** What the proofreader, the second look and its judge read of the source: never less than the writer was given. They had 7,000 and
 *  9,000 letters of a 17,000-letter column, so an invented reason in its second half passed them both (INCIDENTS #2045). */
export const SOURCE_LETTERS = 24_000;
export const sourceForReader = (text: string): string => text.slice(0, SOURCE_LETTERS);

export function proofreadPrompt(article: ArticleDraft, sourceTitle: string, sourceText: string, namesHint: string, issues: QaIssue[]): string {
  const issueLines = issues.map(i => `- [${i.field}] ${i.message}: «${i.excerpt}»`).join("\n");
  return `أنت المدقق اللغوي ورئيس التحرير النهائي لموقع "عرب راسلنج". أمامك خبر مكتوب بالعربية مأخوذ عن مصدر إنجليزي. مهمتك إيجاد كل خطأ فيه وإصلاحه بأقل تعديل ممكن قبل النشر.

راجع كل جملة في العنوان والمتن والوسوم بحثاً عن:
1. أخطاء إملائية ونحوية (التذكير والتأنيث، الهمزات، حروف الجر المنفصلة، كلمات مكررة، جمل مبتورة أو غير مفهومة).
2. أسماء مصارعين أو فرق مكتوبة بصيغة مختلفة عن الصيغة المعتمدة، أو بشكلين مختلفين داخل نفس الخبر.
3. أي معلومة تخالف المصدر الإنجليزي: تاريخ، رقم، اسم، نتيجة، أو معنى جملة تُرجم خطأ.
4. أسماء عروض أو اتحادات مكتوبة بالعربي بدل الإنجليزي، أو مصطلحات ممنوعة حسب الدليل.
5. ترجمة حرفية ركيكة تجعل الجملة غير مفهومة للقارئ العربي.
6. كلمة ثقيلة أو قديمة أو أدبية لها بديل يومي أسهل («في خضم» ← «وسط»، «إثر» ← «بعد»، «يعتزم» ← «ينوي»)، أو كلمة عامية («مش»، «اللي»، «عايز»): الخبر والعنوان يجب أن يكونا بفصحى بيضاء مبسطة جدا (القسم 0 في الدليل).
7. سنة بداية المسيرة: «بدأ مسيرته/مشواره عام YYYY» لازم يكون المصدر قال إن المسيرة بدأت في السنة دي (began/started his career أو debuted). لو المصدر قال «started working for the WWF in 1987» أو «joined WWE in 2019» فمعناها «التحق بـ… عام …» مش «بدأ مسيرته» — صحّحها واحذف السنة لو المصدر مش بيدعمها.
8. فاعل الاستحواذ ومفعوله: «acquisition of X by Y» لازم تتكتب «استحواذ Y على X» بنفس ترتيب المصدر — ممنوع تبديل الشركتين (حصل: «استحواذ سكاي دانس على وارنر براذرز» والمصدر قال باراماونت).
9. ترجمة حرفية غير مفهومة لتعبير إداري: «considered for a visit» ← «كانت زيارته قيد الدراسة» مش «كان تحت الدراسة».
10. تعبير إنجليزي تُرجم حرفيًا لدرجة أنه بقى بلا معنى: «returned to in-ring action» ← «عاد إلى الحلبة» مش «عاد إلى الأحداث» ولا «إلى الأحداث من جديد».
11. نوع نزال خاص مكتوب بصيغة مش مفهومة: Weapons Wild Match ← «نزال أسلحة مفتوحة» (مش «نزال سلح بسلاح»)، وFalls Count Anywhere ← «نزال التثبيت في أي مكان» (مش «أسلحة مفتوحة»)، وأي اسم نزال جديد يُشرح بكلمات بسيطة يفهمها القارئ.
12. التذكير والتأنيث في الخبر كله: لو صاحب الجملة مصارعة، كل ضمير وفعل يتبعها مؤنثًا («لكنها تعرضت … انتباهها … قبل أن تتعرض»)، ولو مصارع فمذكر («لكنه تعرض … انتباهه»). راجع جنس صاحب الاسم قبل الضمير وكل ضمير متصل (-ه/-ها) في المتن — زيلا فاتو رجل وأريانا جريس امرأة.
13. اسم مصارع مختلط عربي وإنجليزي («شيلوه Hill»، «سيث Rollins»): الاسم كله بالعربي زي المسرد («شايلو هيل»، «سيث رولينز»)، وممنوع نص الاسم عربي ونصه إنجليزي.
14. «illness-related» / «out due to illness» ← «أسباب مرضية» (أو «مرض»)، مش «أسباب صحية ومرضية» (تكرار لنفس المعنى ومش دقيق).
15. العنوان لازم جملة كاملة بحروف الجر: «حضور X عرض Y» ناقصة — الصح «حضور X في عرض Y». راجع أي عنوان فيه حضور/ظهور/مشاركة قبل اسم عرض.
16. أسماء العروض إنجليزي زي المصدر حتى لو جديدة أو مش في أمثلة الدليل (NJPW Power Struggle، NJPW Wrestle Kingdom): ممنوع تعريبها صوتيًا («باور ستراجل» ← «Power Struggle»).
17. الاتحاد مش بطولة: ممنوع «NJPW بطولة سهلة» أو «AEW بطولة» — الاتحاد شركة، والبطولة حاجة تانية («الوصول إلى NJPW سهل»).
18. لقب أو بطولة أو صفة ينسبها الخبر لمصارع («بطلة WWE NXT»، «تحقيق لقب WWE») لازم يكون المصدر قالها صراحة. جملة افتراضية في المصدر («Maybe I'd be WWE Champion») ولقب حمله غيره («Roman's run as WWE Champion») مش معناها إنه بطل: احذف أي لقب مش في المصدر.
19. النفي المزدوج بيقلب المعنى: «لا تمنع تجنب المساءلة» معناها عكس المقصود (الصح «لا تعفيه من المساءلة»)، و«لا يعفيه من قبول احتكاك» معناها إنه لازم يقبله (الصح «لا يعني أن عليه قبول احتكاك»). اقرأ كل جملة فيها «لا» مع «يمنع/يعفي/تجنب» وتأكد إن معناها هو معنى المصدر.
20. حرف الجر قبل اسم المصارع مايتحذفش: «لم يتفق مسبقا مع ذا أندرتيكر»، «نصيحة تلقاها من أندرتيكر» — راجع أي فعل (اتفق، تلقى، اتحد، تعاون) جنبه اسم «ذا …» مباشرة. والفعل مايبقاش فيه ضمير زيادة: «آخر من أنفذ عليه الحركة» مش «أنفذها عليه حركة» (INCIDENTS #1400).
21. صاحب السؤال بعد «prompting»: «Taylor explained that…, prompting Jericho to question whether…» = تايلور أوضح، وجيريكو هو اللي تساءل («ليتساءل جيريكو عما إذا»). ممنوع «أوضح تايلور…، متسائلا» لأنها بتنسب السؤال لتايلور (INCIDENTS #2038).
22. أي جملة تضيفها أو تصلحها لازم تقول معلومة من المصدر: ممنوع جملة حشو زي «وتوبعت البيانات لحساب النسب بدقة أكبر»؛ اكتب الأرقام نفسها (INCIDENTS #2040).
23. طرف النزال مابيقعدش على طاولة التعليق: «Williams came down before the match, angering the champion as he sat down for commentary» = ويليامز هو اللي جلس للتعليق، مش البطل اللي بيلعب النزال. أي «he» بعد اسمين راجع مين يقدر يعمل الفعل ده (INCIDENTS #2041).
24. رأي كاتب المصدر مايتنسبش لشخص في الخبر: المصدر علّق إن الرواية سقطت، و«ليؤكد مايكل كول أن هذه الشائعات انتهت تماما» غلط لأن كول ماقالش ده. ولقب المتكلم قاله عن نفسه يفضل لقب: «QB1 is not a person. It's a mindset» = «QB1 ليس شخصا، بل أسلوب تفكير» (INCIDENTS #2042).
25. «promotion» في كلام عن شركة مصارعة = الاتحاد نفسه مش الدعاية: «What a ridiculous promotion» = «يا له من اتحاد سخيف»، ممنوع «يا له من ترويج سخيف» (INCIDENTS #2043).

قواعد التعديل:
- لا تعيد كتابة الخبر؛ أصلح الخطأ فقط، واستبدل الكلمة الثقيلة أو الجملة غير الواضحة بأبسط صياغة لنفس المعنى.
- لا تضف معلومات غير موجودة في المصدر.
- المصدر أحدث من معلوماتك: لو قال إن شخصا توفي أو اعتزل أو انتقل أو فاز بلقب فهو صحيح حتى لو لم تعرف به؛ ممنوع تعديل معلومة اعتمادا على ذاكرتك.
- "find" يجب أن يكون نصاً منسوخاً حرفياً من الخبر كما هو (يكفي جزء الجملة الذي فيه الخطأ)، و"replace" هو نفس الجزء بعد التصحيح. "replace" نص الخبر فقط كما سيقرؤه القارئ — ممنوع تكتب فيه سبب التعديل أو اسم القاعدة (مثل «تكرار الاسم» أو «حسب قواعد جمع المؤنث والمثنى»)؛ السبب مكانه "reason" بس.
- للوسوم: "find" هو الوسم كاملاً كما هو، و"replace" هو الوسم المصحح.
- إذا كان الخبر سليماً تماماً أعد قائمة فارغة.

${editorialGuideForPrompt(`${sourceTitle}\n${sourceText}`)}
${namesHint ? `\n${namesHint}\n` : ""}
${issueLines ? `\nمشاكل رصدها الفحص الآلي ويجب إصلاحها:\n${issueLines}\n` : ""}${strangeWordsHint(article.title, article.body)}${missingPercentsHint(article.body, sourceText)}${untoldRepliesHint(article.body, sourceText)}
=== المصدر الإنجليزي ===
${sourceTitle}
${sourceForReader(sourceText)}

=== الخبر العربي المطلوب مراجعته ===
العنوان: ${article.title}
الوسوم: ${article.tags.join(" | ")}
المتن:
${article.body}

أعد JSON فقط بهذا الشكل:
{"edits":[{"field":"title|body|tags","find":"النص الخطأ كما هو","replace":"النص الصحيح","reason":"سبب مختصر"}]}`;
}

export function parseProofEdits(raw: string | null): ProofEdit[] | null {
  if (!raw) return null;
  const valid = (list: any[]): ProofEdit[] => list.filter((e: any) => e && ["title", "body", "tags"].includes(e.field)
    && typeof e.find === "string" && typeof e.replace === "string");
  const text = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  try {
    const json = JSON.parse(text);
    const list = Array.isArray(json) ? json : json?.edits; // the backup models answer with the bare list at times
    return Array.isArray(list) ? valid(list) : null;
  } catch { /* cut short or with words around it: below */ }
  // An answer cut in the middle still holds whole corrections: throwing it away threw the whole written story with it,
  // and the next run paid for all of it again (INCIDENTS #1663). At least one whole correction, or it isn't a review.
  const whole: any[] = [];
  for (const m of text.match(/\{[^{}]*"field"(?:[^"{}]|"(?:[^"\\]|\\.)*")*\}/g) || []) {
    try { whole.push(JSON.parse(m)); } catch { /* not whole */ }
  }
  const edits = valid(whole);
  return edits.length ? edits : null;
}

const latinWords = (t: string) => (t.match(/[A-Za-z][A-Za-z'’.-]*/g) || []).map(w => w.toLowerCase());
const numbers = (t: string) => t.match(/\d+/g) || [];

/**
 * An edit may introduce an English word or a number only if the English source
 * contains it — the copy editor fixes language, it never gets to invent a date,
 * score or name spelling (seen in testing: "Reid" → "Reed", a title date changed
 * with no source to back it). With no source text, such edits are always refused.
 */
export function editIsGrounded(find: string, replace: string, sourceText: string): boolean {
  const src = sourceText.toLowerCase();
  const had = new Set([...latinWords(find), ...numbers(find)]);
  // «#TNAiMPACT» in a tweet is «TNA iMPACT»: the glued hashtag made a right translation of the quote look invented, so the
  // English quote stayed and the story was refused again and again (INCIDENTS #1769).
  const hashtags = [...src.matchAll(/#([a-z][a-z0-9]+)/g)].map(m => m[1]);
  const inHashtag = (tok: string) => /^[a-z]{3,}$/.test(tok) && hashtags.some(h => h.startsWith(tok) || h.endsWith(tok));
  return [...latinWords(replace), ...numbers(replace)].every(tok => had.has(tok) || inHashtag(tok) || new RegExp(`(^|[^a-z0-9])${tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(src));
}

const DIACRITICS = /[\u064B-\u0652\u0670]/g;
const QA_PROBE_PAD = " ".repeat(260) + "نص عربي للفحص فقط";
/**
 * The copy editor must never make an article worse by the site's own rules
 * (seen: "عرض MLW Fusion" → "إم إل دبليو فيوجن", an Arabic title name replaced by
 * "AEW World Trios Championships", "حلقة العرض" → "عرض العرض"), and must not churn
 * text with diacritic-only edits ("رسميا" → "رسمياً") that aren't the site's style.
 */
let glossarySpellings: string[] | null = null;
function glossaryNames(): string[] {
  if (!glossarySpellings) {
    let all: string[] = [];
    try { all = Object.values(JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8"))) as string[]; } catch {}
    glossarySpellings = [...new Set(all)].filter(n => /[\u0621-\u064A]/.test(n) && n.includes(" ") && n.length >= 6);
  }
  return glossarySpellings;
}
let approvedSpellings: string[] | null = null;
function approvedNames(): string[] {
  if (!approvedSpellings) {
    const rights = loadCorrections().filter(c => !c.regex).map(c => c.right);
    let glossary: string[] = [];
    try { glossary = Object.values(JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8"))) as string[]; } catch {}
    approvedSpellings = [...new Set([...rights, ...glossary])].filter(n => /[\u0621-\u064A]/.test(n) && n.includes(" ") && n.length >= 6);
  }
  return approvedSpellings;
}

function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

const normAr = (w: string) => w.replace(/[أإآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[ؤئ]/g, "ء").replace(/[^\p{L}\p{N}]/gu, "");
/**
 * Without the English source (fixing an already-published article) the copy editor
 * may only correct, never rewrite. On 2026-09-27 it invented «ضد بانديدو» and
 * «ستيف دي لاندر», deleted a whole sentence, turned «بطل (الاتحاد)» into «بطولة العالم
 * للوزن الثقيل» (CM Punk holds the WWE Undisputed title), «ليزي راين» into «لايني ريد»,
 * «بايج» into «سارايا» and «Tokyo Princess Cup» into «كأس أميرة طوكيو» (INCIDENTS #70).
 * Allowed: spelling/hamza fixes, removing a duplicate or a short cliché, up to one new word.
 */
export function editStaysClose(find: string, replace: string): boolean {
  if ((replace.match(/\*/g) || []).length > (find.match(/\*/g) || []).length) return false;
  if (/اا/.test(replace) && !/اا/.test(find)) return false;
  // Deleting a pending-winner line is always right; any other deletion must be short.
  if (!replace) return find.length <= 30 || /قيد\s+الانتظار|بانتظار|لم\s+يحسم/.test(find);
  // Spacing only («قبولاعند» → «قبولا عند», «لـكيفن» → «لـ كيفن»).
  if (normAr(find) === normAr(replace)) return true;
  // «حلقة» → «عرض» is the site's own term, not new content.
  const SITE_TERM = /^(?:و|ف|ب|ل|ال|بال|لل|وال)?(?:عرض|عرضا|عروض|عروضه|عروضها)$/;
  const fw = find.split(/\s+/).map(normAr).filter(Boolean);
  const rw = replace.split(/\s+/).map(normAr).filter(w => w && !SITE_TERM.test(w));
  // Pure removal (a duplicate «(Alexa Bliss)», a «صدمة مدوية..» prefix): every kept word was there.
  const near = (w: string) => fw.some(f => f === w || (w.length >= 3 && levenshtein(f, w) <= Math.max(1, Math.floor(Math.min(f.length, w.length) / 3))));
  const added = rw.filter(w => !near(w));
  if (added.length > 1) return false;
  if (rw.length < fw.length) return find.length - replace.length <= 30;
  // A same-length rewrite must still read as the same text (a name is not another name).
  const a = normAr(find), b = normAr(replace);
  return levenshtein(a, b) <= Math.max(2, Math.ceil(Math.max(a.length, b.length) * 0.34));
}

/**
 * The maintenance run has no source, and it «corrected» a fact from the model's memory: «أسس فريق ذا كولينغ» → «انضم إلى فريق ذا كولينغ»
 * (the source: "He notably started The Culling"), and added «(الأربعاء)» after a date (INCIDENTS #1990). Without the source no edit may
 * change a fact: not one that says so in its reason, not founding ↔ joining, not a weekday the text didn't have.
 */
export function editFromMemory(find: string, replace: string, reason = ""): boolean {
  if (/معلومة|معلومات|حقيقة|حقائق|تاريخيا|في الواقع|الأسبوعي|لم يؤسس|ليس مؤسس/.test(reason)) return true;
  const has = (re: RegExp, t: string) => re.test(t);
  const founded = /(?<![ء-ي])[وف]?(?:أسست?|يؤسس|تؤسس|تأسيس|مؤسسة?)(?![ء-ي])/, joined = /(?<![ء-ي])[وف]?(?:انضمت?|ينضم|تنضم|انضمام)(?:ه|ها|هم)?(?![ء-ي])/;
  if ((has(founded, find) && !has(founded, replace) && has(joined, replace)) || (has(joined, find) && !has(joined, replace) && has(founded, replace))) return true;
  return (replace.match(/(?<![ء-ي])(?:الأحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)(?![ء-ي])/g) || []).some(d => !find.replace(/إ/g, "ا").includes(d.replace(/إ/g, "ا")));
}

/** A one/two-word edit must be a spelling fix, not a different word. Seen live:
 *  «مسترجعا» → «متذمرا» (recalling → complaining), «كودي رودز» → «بينتا»,
 *  «إجماع الحكام» → «الإجماع». Expanding a name («كوفي» → «كوفي كينغستون») and
 *  replacing a known-wrong form stay allowed. */
function isMinimalFix(find: string, replace: string): boolean {
  // Up to 2 Arabic words, or up to 3 words of a Latin name/show (seen: «WWE SmackDown» → «رومان رينز»).
  const words = find.split(/\s+/).length;
  // Up to 4 Arabic words (seen: «ورسائل المجتمع الرياضي» → «ورشات المجتمع الرياضي أو الأوساط الرياضية»).
  if (/^[\u0600-\u06FF\s]+$/.test(find) ? words > 4 : words > 3) return true;
  if (replace.includes(find)) return true;
  if (applyCorrections(find) !== find) return true;
  const similarity = 1 - levenshtein(find, replace) / Math.max(find.length, replace.length);
  return similarity >= 0.5;
}

// English the site keeps as-is: show/federation/championship names from the
// glossary (values without Arabic) and the approved forms of pattern rules.
let latinApproved: Set<string> | null = null;
function isApprovedLatin(text: string): boolean {
  if (!latinApproved) {
    latinApproved = new Set<string>();
    try {
      const glossary = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8"));
      for (const v of Object.values(glossary) as string[]) if (!/[\u0600-\u06FF]/.test(v)) latinApproved.add(v.toLowerCase());
    } catch {}
    for (const c of loadCorrections()) if (c.right && !/[\u0600-\u06FF]/.test(c.right)) latinApproved.add(c.right.toLowerCase());
  }
  return latinApproved.has(text.trim().toLowerCase());
}

/**
 * Without the source, one name's word must not become another known name's word: the copy editor turned «وايدن أغرو»
 * (و + Aiden Aggro) into «وايلد أغرو», borrowing «وايلد» from «لايلا وايلد» in the same report (INCIDENTS #1664).
 * Refused: a new word taken from a known name that is elsewhere in the article, unless the edit spells that name in full.
 */
export function editBorrowsAName(find: string, replace: string, text: string): boolean {
  const split = (t: string) => t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const had = new Set(split(find).map(normAr));
  const names = approvedNames().filter(n => text.includes(n) && /^[\u0621-\u064A\s]+$/.test(n) && n.split(/\s+/).length <= 3 && !/بطول|لقب|نزال|فريق|عرض|اتحاد/.test(n));
  return split(replace).some(w => {
    if (w.length < 4 || had.has(normAr(w))) return false;
    const owners = names.filter(n => n.split(/\s+/).includes(w));
    return owners.length > 0 && !owners.some(n => replace.includes(n));
  });
}

/**
 * «أوزاوا» → «إيزووا» and «تشين» → «أوساوا» on a live results story: the maintenance run, which has no source, «corrected» two right names
 * «as the source says» (INCIDENTS #2018). Only full names were protected, and these wrestlers go by one word. Without the source a one-word
 * name of the glossary stays in the text.
 */
let oneWordNames: Set<string> | null = null;
export function editDropsOneWordName(find: string, replace: string): boolean {
  if (!oneWordNames) {
    oneWordNames = new Set();
    try {
      for (const v of Object.values(JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8"))) as string[]) if (/^[ء-ي]{4,}$/.test(v)) oneWordNames.add(v);
    } catch {}
  }
  const words = (t: string) => t.match(/[ء-ي]+/g) || [];
  const bare = (w: string) => [w, w.replace(/^[وفبلك]/, "")];
  const kept = new Set(words(replace).flatMap(bare));
  return words(find).some(w => bare(w).some(b => oneWordNames!.has(b)) && !bare(w).some(b => kept.has(b)));
}

export function editIsAnImprovement(find: string, replace: string, judged = false): boolean {
  if (find.replace(DIACRITICS, "") === replace.replace(DIACRITICS, "")) return false;
  // «الراحل» before a known deceased legend is correct — never remove it (seen:
  // «الأسطورة الراحل إيدي غيريرو» → «الأسطورة إيدي غيريرو»).
  if (/الراحل/.test(find) && !/الراحل/.test(replace)) {
    let deceased: string[] = [];
    try { deceased = JSON.parse(fs.readFileSync(path.join(process.cwd(), "editorial", "deceased.json"), "utf-8")).names || []; } catch {}
    if (deceased.some(n => find.includes(n))) return false;
  }
  // Arabic → English is only allowed for an approved show/federation name (seen:
  // «مواجهة بلا قوانين» → «Unsanctioned Match»; match types stay Arabic).
  if (!/[A-Za-z]/.test(find) && /^[A-Za-z0-9\s.'&:-]+$/.test(replace) && !isApprovedLatin(replace)) return false;
  if (applyCorrections(replace) !== replace) return false; // introduces a known-wrong form
  // A transliterated name → its approved English form («كراون جويل» → «Crown Jewel») is a real fix.
  const toApprovedLatin = !/[A-Za-z]/.test(find) && isApprovedLatin(replace);
  if (!toApprovedLatin && !judged && !isMinimalFix(find, replace)) return false;
  // Never undo an approved spelling (seen: "ذا يانغ باكس" → "يانغ باكس").
  // Everyday phrases of corrections.json («تقارير صحفية») are not names: they held back a correction confirmed against the source,
  // «كشفت تقارير صحفية» → «كشف موقع Fightful Select» (INCIDENTS #1989). A judged edit is held to the names glossary only.
  // …and a whole sentence the source never says goes out with the names in it: only half of «ويبدو أوكادا مستقرا تماما…» could be
  // removed, and the invented half stayed on the site (INCIDENTS #2006).
  if (judged && !replace.trim()) return /^[ء-ي][^\n]{20,}[.!؟]$/.test(find.trim());
  if ((judged ? glossaryNames() : approvedNames()).some(n => find.includes(n) && !replace.includes(n))) return false;
  const codes = (t: string) => new Set(checkArticle("عنوان عربي للفحص فقط", t + QA_PROBE_PAD, []).filter(i => i.severity === "error").map(i => i.code));
  const before = codes(find);
  return [...codes(replace)].every(c => before.has(c));
}

/**
 * «حلقة» (feminine) → «عرض» (masculine) is right only when nothing later in the sentence still speaks of the feminine word, and
 * the new wording must not put two dates side by side: «وهذا آخر عرض في عام 2026، وشهدت التمهيد», «عرض WWE NXT ليوم 29 ديسمبر
 * يوم 16 ديسمبر» went live from two edits that each looked right on their own (INCIDENTS #1763).
 */
export function editBreaksShowSentence(find: string, replace: string, text: string): boolean {
  const episode = /(?<![ء-ي])[وفبلك]?(?:ال|لل)?حلقة(?![ء-ي])/;
  if (!episode.test(find) || episode.test(replace)) return false;
  const day = `يوم\\s+\\d{1,2}\\s+(?:${TITLE_MONTHS})`;
  const twoDates = new RegExp(`(?<![ء-ي])[لب]?${day}\\s+(?:في\\s+)?${day}`);
  for (let at = text.indexOf(find); at !== -1; at = text.indexOf(find, at + find.length)) {
    const rest = text.slice(at + find.length).split(/[.\n]/)[0];
    if (/(?<![ء-ي])(?:[وف]?(?:شهدت|كانت|ستكون|تضمنت|ضمت|انتهت|بدأت|أقيمت|تشهد|ستشهد)|[وف]?التي)(?![ء-ي])/.test(rest)) return true;
    if (twoDates.test(replace + rest)) return true;
  }
  return false;
}

/**
 * «كما أنه فاز لأن الحكم لم ينتبه» → «كما أنه لأن الحكم…»: the copy editor dropped the verb of a live story as a «repeat», and
 * the sentence lost its meaning (INCIDENTS #1797). Refused: an edit that leaves «أنه / لكنه» with no verb before «لأن / وليس / حيث…».
 */
export function editDropsTheVerb(find: string, replace: string, text: string): boolean {
  const noVerb = /(?<![ء-ي])[وفبل]?(?:[أإ]ن|لكن)(?:ه|ها|هم|هن|هما|ني|نا)\s+(?:لأن[ء-ي]*|لكي|حيث|وليس|وليست|بسبب|الذي|التي)(?![ء-ي])/g;
  const count = (t: string) => (t.match(noVerb) || []).length;
  return count(text.split(find).join(replace)) > count(text);
}

/** Applies only safe, verifiable edits: the text to replace must exist verbatim, and an edit may not balloon into a rewrite. */
const TITLE_MONTHS = "يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر";
/** The dates a title carries («12 نوفمبر», «2026», «12.11.2026»), for the rule that a title edit never drops one. */
export function titleDates(t: string): string[] {
  return [...String(t || "").matchAll(new RegExp(`\\d{1,2}\\s+(?:${TITLE_MONTHS})|\\b(?:19|20)\\d{2}\\b|\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}`, "g"))].map((m) => m[0].replace(/\s+/g, " "));
}

/**
 * The copy editor added «وصولا إلى نزاله الأخير ضد ريكي سينتس في 21 ديسمبر» to a right sentence about the 25 December match: «21» was
 * somewhere on the source page (another story's headline), so the edit looked grounded (INCIDENTS #1896). A body edit may correct a
 * date, never add one the story doesn't already carry.
 */
export function editAddsADate(find: string, replace: string, story: string): boolean {
  const days = (t: string) => titleDates(t).filter((d) => !/^\d{4}$/.test(d));
  const known = new Set(days(story));
  return days(replace).length > days(find).length && days(replace).some((d) => !known.has(d));
}

const MEDICS_AR = /(?<![ء-ي])[وفبلك]{0,2}(?:ال|لل)?(?:(?:فريق|طاقم|جهاز)\s+(?:ال)?طبي|طبيب|أطباء|مسعف(?:ين|ون)?)(?![ء-ي])/;
const MEDICS_EN = /\b(?:medic(?:s|al(?:ly)?)?|doctors?|dr|physicians?|trainers?|emts?|paramedics?|surgeons?|surger(?:y|ies)|hospitals?|ambulances?|clinics?)\b/i;
/** «Duct tape me up», said to the referee, was "corrected" to «وقيام الفريق الطبي بلفه بالأشرطة»: the source has no medic at all
 *  (Darby Allin on Sting's last match, INCIDENTS #1976). An edit never brings doctors into a story whose source has none. */
export function editInventsMedics(find: string, replace: string, sourceText: string): boolean {
  return !!sourceText && MEDICS_AR.test(replace) && !MEDICS_AR.test(find) && !MEDICS_EN.test(sourceText);
}

const DEATH_AR = /(?<![ء-ي])[وفبلك]?(?:ال|لل)?(?:وفاة|وفاته|وفاتها|وفاتهم|توفي|توفيت|متوفى|متوف|متوفي|متوفاة|راحل|راحلة|راحلين|رحيل|رحيله|رحيلها|مات|ماتت|موت|موته|موتها|مصرع|مصرعه|مصرعها|مقتل|مقتله|مقتلها|فقدان|جثمان|جنازة)(?![ء-ي])/;
const DEATH_EN = /\b(?:deaths?|died|dies|dead|dying|passed away|passing|deceased|killed|funeral|the late|untimely loss)\b(?!\s+match)/i;
/**
 * «عقب وفاة برونسون ريد» → «عقب غياب برونسون ريد»: the source said «following the death of Bronson Reed», but the model's own memory
 * is older than the news, and both the review and the judge took him for alive (INCIDENTS #1947). An edit never takes a death out of
 * a story whose source tells of one, unless it quotes the source's own words for that spot and they say something else.
 */
export function editDeniesADeath(find: string, replace: string, sourceText: string, en = ""): boolean {
  if (!DEATH_AR.test(find) || DEATH_AR.test(replace)) return false;
  if (en.trim() && enKey(sourceText).includes(enKey(en))) return DEATH_EN.test(en);
  return DEATH_EN.test(sourceText);
}

/** «وRJW» → «وراجيو»: the copy editor made up a name for a wrestler the source names by initials alone (INCIDENTS #1957). Such initials
 *  stay as they are or take the glossary's spelling, nothing else. */
export function editRenamesInitials(find: string, replace: string, sourceText: string): boolean {
  return initialsInTeams(sourceText).some(name => {
    const whole = new RegExp(`(?<![A-Za-z0-9])${name}(?![A-Za-z0-9])`);
    if (!whole.test(find) || whole.test(replace)) return false;
    const ar = glossarySpelling(name);
    return !ar || !replace.includes(ar);
  });
}
function glossarySpelling(name: string): string {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8"))[name] || ""; } catch { return ""; }
}

/** The Arabic letters a surname may end with, by the last letter of its English spelling; other endings are silent or too varied to judge. */
const LAST_SOUND: Record<string, string> = { k: "كق", m: "م", n: "ن", l: "ل", b: "ب", f: "ف" };
/**
 * «ستيف استياك» → «ستيف ستاسياد», "the approved form" of Steve Stasiak: no such form was in the glossary, the new spelling ends with a
 * letter the name does not have, and the bare surname further down kept the old one (Ric Flair's story, INCIDENTS #2001). For an edit that
 * respells a surname whose English its reason gives and the source has: the glossary's spelling if there is one, else the edit's own with
 * its last letter put right. `was`/`now` are the surnames, for the rest of the story. null: not such an edit.
 */
export function surnameRespelled(find: string, replace: string, reason: string, sourceText: string): { replace: string; was: string; now: string } | null {
  const a = find.split(/\s+/), b = replace.split(/\s+/);
  if (a.length !== 2 || b.length !== 2 || a[0] !== b[0] || a[1] === b[1] || ![...a, ...b].every(w => /^[ء-ي]{3,}$/.test(w))) return null;
  const en = (reason.match(/[A-Z][a-z]+ [A-Z][A-Za-z'’-]+/g) || []).find(n => sourceText.includes(n));
  if (!en) return null;
  const known = glossarySpelling(en);
  if (known) return known.split(/\s+/).length === 2 ? { replace: known, was: a[1], now: known.split(/\s+/)[1] } : null;
  const sounds = LAST_SOUND[en.slice(-1)];
  const now = sounds && !sounds.includes(b[1].slice(-1)) && a[1].length > 3 && sounds.includes(a[1].slice(-1)) ? b[1].slice(0, -1) + a[1].slice(-1) : b[1];
  return { replace: `${b[0]} ${now}`, was: a[1], now };
}

/** The English name an edit writes in Arabic: «فريق بوبي أورلاندو وRyan O'Neill على …» → «… ورايان أونيل على …» gives [Ryan O'Neill, رايان أونيل]. */
export function nameMadeArabic(find: string, replace: string): [string, string] | null {
  const latin = find.match(/[A-Z][A-Za-z.'’-]*(?: [A-Z][A-Za-z.'’-]*)+/g) || [];
  for (const en of latin) {
    const at = find.indexOf(en);
    const before = find.slice(0, at), after = find.slice(at + en.length);
    if (!replace.startsWith(before) || !replace.endsWith(after) || replace.length <= before.length + after.length) continue;
    const ar = replace.slice(before.length, replace.length - after.length);
    if (/^[ء-ي]+(?: [ء-ي]+){0,3}$/.test(ar)) return [en, ar];
  }
  return null;
}

/** «وبعد أيام قليلة، اتصلوا به وأخبروه بأنه سيشارك.» was added right before the story's own «وبعد أيام قليلة وصله الخبر بأن أوستن وافق»
 *  (Kevin Owens on Steve Austin, INCIDENTS #1988). True when an edit adds a sentence that opens with the same three words as the one next to it. */
export function editTellsNeighbourTwice(find: string, replace: string, text: string): boolean {
  const at = text.indexOf(find);
  if (at === -1) return false;
  const split = (t: string) => t.split(/[.!؟]/).map(s => s.trim()).filter(s => /[ء-ي]/.test(s));
  const opening = (s: string) => { const w = s.match(/[ء-ي\d]+/g) || []; return w.length < 3 ? "" : w.slice(0, 3).join(" ").replace(/^[وف](?=[ء-ي]{3})/, ""); };
  const now = split(replace), had = split(find);
  if (now.length <= had.length) return false;
  const before = split(text.slice(0, at).split("\n").pop() || "").pop() || "", after = split(text.slice(at + find.length).split("\n")[0])[0] || "";
  const old = new Set(had.map(opening));
  const row = [before, ...now, after].map(opening);
  return row.some((o, i) => i > 0 && !!o && o === row[i - 1] && !old.has(o));
}

/** «موريس الذي [طالب بحسابه على اللقب]» → «موريس الذي [بفرصة المنافسة على اللقب]»: the second look mended the meaning and lost the verb
 *  (INCIDENTS #1997). True when, right after «الذي/التي/الذين/قد/لم/لن/سوف», an edit puts «بفرصة/للفوز/على/في…» where another word stood. */
export function editLeavesRelativeBare(find: string, replace: string, text: string): boolean {
  const at = text.indexOf(find);
  if (at === -1 || !replace) return false;
  if (!/(?<![ء-ي])[وف]?(?:الذي|التي|الذين|قد|لم|لن|سوف) $/.test(text.slice(0, at))) return false;
  const noVerb = /^(?:ب(?:ال)?[ء-ي]{2,}ة|بال[ء-ي]{3,}|لل[ء-ي]{3,}|على|في|من|إلى|عن)(?![ء-ي])/;
  return noVerb.test(replace) && !noVerb.test(find);
}

/**
 * «عن غياب المساءلة الإدارية، منتقدا غياب المساءلة ومشيرا إلى…»: the second look mended a meaning and said the same thing twice in one
 * sentence (INCIDENTS #1958). True when an edit makes a sentence repeat two words it had once. Names and title words may come twice.
 */
const MAY_REPEAT = /^(?:بطول|لقب|العالم|الوزن|الثقيل|المتوسط|الخفيف|عرض|عروض|اتحاد|فريق|نزال|المصارع|للفرق|الزوجي|للسيدات|الولايات|المتحدة|مليون|بتوقيت)/;
export function editRepeatsWords(find: string, replace: string, text: string): boolean {
  const at = text.indexOf(find);
  if (at === -1 || !replace) return false;
  if (editTellsNeighbourTwice(find, replace, text) || editLeavesRelativeBare(find, replace, text)) return true;
  const from = Math.max(...[".", "!", "؟", "\n"].map(c => text.lastIndexOf(c, at - 1))) + 1;
  const end = text.slice(at + find.length).search(/[.!؟\n]/);
  const head = text.slice(from, at), tail = end === -1 ? text.slice(at + find.length) : text.slice(at + find.length, at + find.length + end);
  const pairs = (whole: string) => {
    const n = new Map<string, number>();
    for (const sentence of whole.split(/[.!؟\n]/)) {
      const here = new Map<string, number>();
      // pairs never cross a comma or a quotation mark
      for (const part of sentence.split(/[،؛:,«»"()]/)) {
        const w = part.trim().split(/\s+/).map(x => x.replace(/^[وف](?=[ء-ي]{4})/, ""));
        for (let i = 0; i + 1 < w.length; i++) {
          if (![w[i], w[i + 1]].every(x => /^[ء-ي]{4,}$/.test(x) && !MAY_REPEAT.test(x))) continue;
          const k = `${w[i]} ${w[i + 1]}`;
          here.set(k, (here.get(k) || 0) + 1);
        }
      }
      for (const [k, c] of here) n.set(k, Math.max(n.get(k) || 0, c));
    }
    return n;
  };
  const before = pairs(head + find + tail);
  const fresh = [...pairs(head + replace + tail)].filter(([k, c]) => c > 1 && (before.get(k) || 0) < c).map(([k]) => k);
  // only words the edit brought itself: mending «ببيكنكي وردي» next to another «ببيكيني وردي» repeats nothing new
  const words = (t: string) => t.split(/[^ء-ي]+/).map(x => x.replace(/^[وف](?=[ء-ي]{4})/, ""));
  const had = new Set(words(find)), brought = new Set(words(replace)), names = new Set(approvedNames().flatMap(n => n.split(/\s+/)));
  return fresh.some(k => k.split(" ").every(w => brought.has(w) && !had.has(w)) && !k.split(" ").every(w => names.has(w)));
}

/**
 * «دافع الثنائي مايكا وهاناكو عن لقبهن» → «عن لقبهم»: the second look turned a right feminine plural masculine in a live Stardom report
 * (INCIDENTS #1962). True when an edit does that in a story that speaks of women; «الأطفال هن» → «الأطفال هم» stays allowed.
 */
export function editMakesWomenMasculine(find: string, replace: string, text: string): boolean {
  const words = (t: string): string[] => t.match(/[ء-ي]+/g) || [];
  const now = words(replace);
  const turned = words(find).some(w => /^[ء-ي]{2,}هن$/.test(w) && !now.includes(w) && now.includes(w.replace(/هن$/, "هم")));
  if (!turned) return false;
  return /(?<![ء-ي])[وفبلك]?(?:ال|لل)?(?:فائزات|مصارعات|بطلات|نجمات|سيدات|نسائي|نسائية)(?![ء-ي])/.test(text)
    || womenOnFile().some(n => new RegExp(`(?<![ء-ي])[وفبل]?${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![ء-ي])`).test(text));
}

/**
 * «كان يعلم بما أمره، وكنت أسافر بين الولايات» → «كان يعلم بما أتم السفر بسببه»: a "spelling fix" of one word in Lio Rush's quotation
 * rewrote the sentence and lost his travels between states (INCIDENTS #1998). True when an edit inside a quotation calls itself a
 * spelling fix but drops two or more other words that its reason never mentions.
 */
export function spellingFixCutsQuote(find: string, replace: string, reason: string, text: string): boolean {
  if (!/إملائي|مطبعي/.test(reason) || /المصدر|مكرر|تكرار/.test(reason)) return false;
  const at = text.indexOf(find);
  if (at === -1) return false;
  const before = text.slice(text.lastIndexOf("\n", at - 1) + 1, at) + find.slice(0, 1);
  const quoted = /^>/.test(before) || before.lastIndexOf("«") > before.lastIndexOf("»") || (before.match(/["“”]/g) || []).length % 2 === 1;
  if (!quoted) return false;
  const words = (t: string) => (t.match(/[ء-ي]{3,}/g) || []).map(w => normAr(w).replace(/^[وف]?(?:بال|لل|ال|[بلك])?(?=[ء-ي]{3})/, ""));
  const kept = words(replace), named = words(reason);
  const near = (w: string, list: string[]) => list.some(k => levenshtein(k, w) <= Math.max(1, Math.floor(Math.max(k.length, w.length) * 0.4)));
  return words(find).filter(w => !near(w, kept) && !named.includes(w)).length >= 2;
}

/** `judged`: a second question compared this very edit with the source and agreed, so «ليعنا الله» may become «كان الله في عوننا». */
export function applyProofEdits(article: ArticleDraft, edits: ProofEdit[], sourceText = "", judged = false): { article: ArticleDraft; applied: ProofEdit[] } {
  const out = { title: article.title, body: article.body, tags: [...article.tags] };
  const applied: ProofEdit[] = [];
  // The same text proposed with two different replacements is ambiguous (seen
  // live: «جيه بي إل» → «جي بي إل» and also → «AAA Worlds Collide»); a replace-all
  // of either could swap a name for a show everywhere, so neither is applied.
  const targets = new Map<string, Set<string>>();
  for (const e of edits) {
    const k = `${e.field}\u0000${e.find.trim()}`;
    targets.set(k, (targets.get(k) || new Set()).add(e.replace.trim()));
  }
  for (const e of edits) {
    const find = e.find.trim();
    if ((targets.get(`${e.field}\u0000${find}`)?.size || 0) > 1) continue;
    // The site writes without tashkeel/tanween; never let an edit add it ("يوما" → "يوماً", seen live).
    const clean = DIACRITICS.test(find) ? e.replace.trim() : e.replace.trim().replace(DIACRITICS, "");
    const surname = e.field === "body" && sourceText ? surnameRespelled(find, clean, e.reason || "", sourceText) : null;
    const replace = surname ? surname.replace : e.field === "body" ? keepListMark(find, clean) : clean;
    DIACRITICS.lastIndex = 0;
    // a removal takes a whole sentence out of the body, never the end of one or the opening
    if (!replace && judged && (e.field !== "body" || !/(?:\n\s*|[.!؟»"]\s+)$/.test(out.body.slice(0, out.body.indexOf(find))))) continue;
    if (!find || find === replace || find.length > 400 || replace.length > find.length * 2 + 40) continue;
    if (!editIsGrounded(find, replace, sourceText)) continue;
    if (editDeniesADeath(find, replace, sourceText, e.en)) continue;
    if (editRenamesInitials(find, replace, sourceText)) continue;
    if (editInventsMedics(find, replace, sourceText)) continue;
    if (!sourceText && !editStaysClose(find, replace)) continue;
    if (!sourceText && editFromMemory(find, replace, e.reason)) continue;
    if (!sourceText && replace && editDropsOneWordName(find, replace)) continue;
    if (!sourceText && editBorrowsAName(find, replace, `${article.title}\n${article.body}`)) continue;
    // The owner's rule: Paige is «بايج» and Saraya is «سارايا», each exactly as the source says.
    if ((/بايج/.test(find) && !/بايج/.test(replace) && /سارايا/.test(replace)) || (/سارايا/.test(find) && !/سارايا/.test(replace) && /بايج/.test(replace))) continue;
    if (!editIsAnImprovement(find, replace, judged)) continue;
    // «آخر حلقة من العرض في عام 2026» → «آخر حلقة من عرض في عام 2026», «حلقة 29 ديسمبر من عرض WWE NXT» → «عرض 29 ديسمبر من
    // عرض WWE NXT»: the word rule broke two right sentences of a live story (INCIDENTS #1753).
    const brokenShow = /(?<![ء-ي])عرض\s+(?:\d{1,2}\s+)?[ء-ي]+\s+من\s+(?:ال)?عرض(?![ء-ي])|(?<![ء-ي])من\s+عرض\s+(?:في|خلال|يوم|عام)(?![ء-ي])/;
    if ((brokenShow.test(replace) && !brokenShow.test(find)) || (/من العرض$/.test(find) && /من عرض$/.test(replace))) continue;
    if (e.field !== "tags" && editBreaksShowSentence(find, replace, out[e.field])) continue;
    if (e.field !== "tags" && editRepeatsWords(find, replace, out[e.field])) continue;
    if (editMakesWomenMasculine(find, replace, `${article.title}\n${article.body}`)) continue;
    if (e.field === "body" && !judged && spellingFixCutsQuote(find, replace, e.reason || "", out.body)) continue;
    if (e.field === "body" && editAddsADate(find, replace, `${article.title}\n${article.body}`)) continue;
    if (e.field !== "tags" && editDropsTheVerb(find, replace, out[e.field])) continue;
    // "يُذكر أن" (it is worth noting) is not "يتذكر" (remembers) — seen in testing.
    if (/(^|[^\u0621-\u064A])[وف]?يذكر/.test(find) && /يتذكر/.test(replace)) continue;
    if (e.field === "tags") {
      const i = out.tags.indexOf(find);
      if (i === -1 || !replace) continue;
      out.tags[i] = replace;
    } else {
      if (e.field === "title" && !replace) continue;
      // A date is what tells a weekly piece from last week's: the copy editor dropped «(12 نوفمبر)» from «عرض TNA iMPACT:
      // ثلاثة أمور كرهناها وثلاثة أحببناها» and the story got the same title as the 6 November one (INCIDENTS #1278).
      // A title edit never removes a day-and-month or a year (correcting one to another date is still allowed).
      if (e.field === "title" && titleDates(replace).length < titleDates(find).length) continue;
      // Whole words only: a find that ends mid-word ("فايولنت جا" inside
      // "فايولنت جاي") used to produce "فايولنت جايي".
      const whole = new RegExp(`(?<![\\p{L}\\p{N}])${find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "gu");
      if (!whole.test(out[e.field])) continue;
      whole.lastIndex = 0;
      // «إلى جانب نشر اتحاد WWE» → «إلى جانب نشرت WWE»: right alone, broken after its preposition (INCIDENTS #1989)
      out[e.field] = nounAfterPreposition(out[e.field].replace(whole, () => replace));
      if (!replace && e.field === "body") out.body = out.body.replace(/\n{3,}/g, "\n\n");
      // A name fixed in the title/body is fixed in the tags too (seen: body
      // «جايدن كول» after the fix, tag still «ايدن كول»).
      if (replace) out.tags = out.tags.map(t => t.replace(new RegExp(whole.source, "gu"), () => replace));
      // … and in the rest of the story: the match's sentence got «رايان أونيل», its winner line kept «وRyan O'Neill» (INCIDENTS #1956).
      if (surname && surname.was !== surname.now) {
        const old = new RegExp(`(?<![ء-ي])([وفبلك]?)${surname.was}(?![ء-ي])`, "g");
        out.body = out.body.replace(old, (_m, joined) => joined + surname.now);
        out.title = out.title.replace(old, (_m, joined) => joined + surname.now);
      }
      const name = e.field === "body" ? nameMadeArabic(find, replace) : null;
      if (name) {
        const en = new RegExp(`(?<![A-Za-z0-9])${name[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`, "g");
        out.body = out.body.replace(en, () => name[1]);
        out.tags = out.tags.map(t => (t === name[0] ? name[1] : t));
      }
    }
    applied.push({ ...e, find, replace });
  }
  out.tags = [...new Set(out.tags.filter(Boolean))];
  return { article: out, applied };
}

// ── Cross-source duplicate confirmation ──────────────────────────────────────
// A signing or a departure is told again by another source days later: «AEW تضم مانس وارنر وزوجته» went up on 12 December and
// Wrestling Inc's story about it came 55 hours later, past the two-day window, so it was never compared (INCIDENTS #1675).
const CONTRACT_NEWS = /(?:^|\s)[وفل]?(?:[يت]تعاقد|تعاقد|توقيع|[يت]?وقع|عقد[هاهم]*|[يت]?ضم|[يت]نضم|انضمام|رحيل|[يت]غادر|مغادرة|تجديد|[يت]جدد)(?=\s|$)/;
export function olderContractStories(draft: ArticleDraft, news: NewsFile[], now = Date.now(), days = 7): NewsFile[] {
  if (!CONTRACT_NEWS.test(draft.title)) return [];
  const names = new Set(draft.tags.filter(tag => /[\u0600-\u06FF]/.test(tag) && !/مصارعة|عروض|أخبار|توني خان|تريبل إتش/.test(tag)));
  return news.filter(n => now - n.date > 48 * 3600_000 && now - n.date <= days * 86400_000 && CONTRACT_NEWS.test(n.title)
    && n.tags.some(tag => names.has(tag) && n.title.includes(tag))).slice(0, 2);
}

// «توني خان يكشف ما يمنع ميك فولي من خوض نزال أخير» (15 December) came back from Wrestling Inc 68 hours later with the same
// quotes of the same interview (INCIDENTS #1778): past the two-day window nothing compared them. An older statement story is
// compared when both headlines report someone's words and share two of the people; Gemini still decides.
// Two people take a plural or dual verb («ينفين», «تنفيان», «يكشفون»): without those endings the TVInsider interview of Statlander
// and Cameron went out a second time 53 hours later (INCIDENTS #1791).
const STATEMENT_NEWS = /(?:^|\s)و?[يت](?:(?:تحدث|كشف|ؤكد|وضح|علق|رد|قول|صف|شرح|عترف|نفي|تمنى|جيب|ستبعد)(?:ان|ون|ن)?|نفون|تمنون|تمنين|قلن|جبن|رددن)(?=\s|$)|^[^:"«]{3,40}:/;
export function olderStatementStories(draft: ArticleDraft, news: NewsFile[], now = Date.now(), days = 7): NewsFile[] {
  if (!STATEMENT_NEWS.test(draft.title)) return [];
  const names = [...new Set(draft.tags)].filter(tag => /[\u0600-\u06FF]/.test(tag) && tag.trim().includes(" ")
    && !/مصارعة|عروض|أخبار|بطولة|كلاسيك/.test(tag) && draft.title.includes(tag));
  if (names.length < 2) return [];
  return news.filter(n => now - n.date > 48 * 3600_000 && now - n.date <= days * 86400_000 && STATEMENT_NEWS.test(n.title)
    && names.filter(name => n.title.includes(name)).length >= 2).sort((a, b) => b.date - a.date).slice(0, 2);
}

// Tony Khan's pick of Mercedes Moné as the MVP of 2026 (15 December) came back from Wrestling Inc 12 days later, from the same
// interview (INCIDENTS #1903). A pick of the year is made once: both headlines name the same two people and a «الأفضل».
const PICK_NEWS = /(?:^|\s)و?[يت](?:ختار|سمي|علن|حدد|رشح|صف)(?=\s)[^.]*(?<![ء-ي])[كب]?(?:ال)?أفضل(?![ء-ي])/;
export function olderPickStories(draft: ArticleDraft, news: NewsFile[], now = Date.now(), days = 30): NewsFile[] {
  if (!PICK_NEWS.test(draft.title)) return [];
  const names = [...new Set(draft.tags)].filter(tag => /[\u0600-\u06FF]/.test(tag) && tag.trim().includes(" ")
    && !/مصارعة|عروض|أخبار|بطولة|كلاسيك/.test(tag) && draft.title.includes(tag));
  if (names.length < 2) return [];
  return news.filter(n => now - n.date > 48 * 3600_000 && now - n.date <= days * 86400_000 && PICK_NEWS.test(n.title)
    && names.filter(name => n.title.includes(name)).length >= 2).sort((a, b) => b.date - a.date).slice(0, 2);
}

// MJF's «never say never» to WWE from HOT 97 (18 December) came back from Wrestling Inc 9 days later with the same video under it
// (INCIDENTS #1909). An older story with the same YouTube video and a person of this headline in its own is compared; Gemini still decides.
const videoIds = (t: string) => [...String(t || "").matchAll(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/g)].map(m => m[1]);
export function olderSameVideoStories(draft: ArticleDraft, news: NewsFile[], now = Date.now(), days = 30): NewsFile[] {
  const ids = new Set(videoIds(draft.body));
  const names = [...new Set(draft.tags)].filter(tag => /[\u0600-\u06FF]/.test(tag) && tag.trim().includes(" ")
    && !/مصارعة|عروض|أخبار|بطولة|كلاسيك/.test(tag) && draft.title.includes(tag));
  if (!ids.size || !names.length) return [];
  return news.filter(n => now - n.date > 48 * 3600_000 && now - n.date <= days * 86400_000 && names.some(name => n.title.includes(name))
    && videoIds(n.body).some(id => ids.has(id))).sort((a, b) => b.date - a.date).slice(0, 3);
}

export function findDuplicateCandidates(draft: ArticleDraft, news: NewsFile[], now = Date.now(), hours = 48): NewsFile[] {
  const t = tokens(draft.title);
  const b = tokens(draft.body.slice(0, 1500));
  const recent = news.filter(n => now - n.date <= hours * 3600_000 && n.date <= now + 3600_000);
  // Two sources rarely word one story alike: WWE's tribute to PAC from Ringside News and
  // from Wrestling Inc scored 0.146 and never reached the same-story check (INCIDENTS #112).
  // Sharing a specific name tag (Arabic, not on most recent articles — so not a promotion,
  // show or catch-all tag) lifts a story into the candidates; Gemini still decides.
  const freq = new Map<string, number>();
  for (const n of recent) for (const tag of new Set(n.tags)) freq.set(tag, (freq.get(tag) || 0) + 1);
  const specific = (tag: string) => /[\u0600-\u06FF]/.test(tag) && (freq.get(tag) || 0) <= Math.max(3, recent.length * 0.15);
  const draftTags = new Set(draft.tags.filter(specific));
  return recent
    .map(n => {
      const shared = n.tags.filter(tag => draftTags.has(tag)).length;
      const lexical = Math.max(jaccard(t, tokens(n.title)), jaccard(b, tokens(n.body.slice(0, 1500))));
      return { n, score: lexical + Math.min(shared, 2) * 0.05 };
    })
    .filter(x => x.score >= 0.15)
    .sort((x, y) => y.score - x.score)
    .slice(0, 5)
    .map(x => x.n)
    .concat([...new Set([...olderContractStories(draft, news, now), ...olderStatementStories(draft, news, now), ...olderPickStories(draft, news, now), ...olderSameVideoStories(draft, news, now)])]);
}

export function duplicatePrompt(draft: ArticleDraft, candidates: NewsFile[]): string {
  const list = candidates.map((c, i) => `[${i}] العنوان: ${c.title}\nبداية المتن: ${c.body.replace(/\s+/g, " ").slice(0, 700)}`).join("\n\n");
  return `أنت محرر في موقع أخبار مصارعة ينشر من أكثر من مصدر إنجليزي، ومهمتك منع نشر نفس الخبر مرتين.

الخبر الجديد:
العنوان: ${draft.title}
بداية المتن: ${draft.body.replace(/\s+/g, " ").slice(0, 900)}

أخبار منشورة بالفعل خلال الأيام الأخيرة:
${list}

هل الخبر الجديد يغطي **نفس الخبر/الحدث** لأحد الأخبار المنشورة (حتى لو بصياغة أو عنوان مختلف أو من مصدر آخر)؟
- نتائج عروض في أيام مختلفة، أو عروض مختلفة، ليست تكراراً.
- خبر متابعة يضيف تطوراً جديداً حقيقياً (قرار جديد، نتيجة جديدة، تصريح جديد) ليس تكراراً.
- «نفس الحدث» يعني نفس الواقعة المحددة، مش نفس الموضوع العام. الأمثلة دي كلها **ليست تكراراً**:
  - تأبين أو تصريح من شخص مش مذكور في الخبر المنشور (باتيستا أو كيماليتو يرثي، والمنشور هو خبر الوفاة أو رثاء ذا روك).
  - كواليس أو سبب أو خطة وراء مشهد (ليه اتعمل مشهد الدهس، والمنشور هو المشهد نفسه).
  - معلومة جديدة عن شخص (WWE كانت عايزاه مدير عام، والمنشور هو خبر وفاته).
  - تحديث طبي أو قضائي جديد (نتيجة فحص، جلسة، حذف حساب)، والمنشور هو الإصابة أو القضية نفسها. مثال: «جيم روس يتعافى بعد نجاح جراحته الثانية» والمنشور «جيم روس يخضع لجراحة ثانية» = ليس تكراراً.
  - رد صاحب الشأن نفسه على الخبر (المتهم يرد على القضية، المصارع ينفي الشائعة)، والمنشور هو القضية أو الشائعة من غير رده. لكن لو الخبر المنشور نفسه فيه نفس الرد أو نفس النفي = تكرار (ريك فلير يؤكد لموقع TMZ أنه على قيد الحياة من مصدرين).
  - صاحب الواقعة نفسه يحكي في مقابلة أو بودكاست إزاي أو ليه عملها، حتى لو الخبر بيعيد سرد الواقعة في أوله (رين سنكلير تحكي في بودكاست إزاي خططت للتسلل للباتل رويال متنكرة، والمنشور هو النزال نفسه).
- نفس الإعلان أو نفس التصريح أو نفس الواقعة من مصدر آخر = تكرار.
- نتيجة نزال أو تأهل في بطولة من عرض منشور له تقرير نتائج كامل فيه نفس النزال = تكرار، وكذلك نفس النتائج من مصدرين. مثال: «ميني فيكينغو وتشاز هول وفراكسيوم يتأهلون في دستي كلاسيك» والمنشور «نتائج عرض WWE NXT» اللي فيه النزالين = تكرار.
- تفصيلة صغيرة زيادة على نفس الإعلان (لقب على المحك، مكان العرض، اسم القاعة، ترتيب النزالات) مش تطور جديد = تكرار.
- جدول أو بطاقة نزالات نفس العرض الجاي من مصدرين = تكرار، إلا لو الجديد فيه نزال أو فقرة اتعلنت بعد الخبر القديم ومش موجودة فيه. مثال: «بطولة AAA الكروزرويت وبيكي لينش ضد ليف مورغان في رو 5 أكتوبر» و«عودة رومان رينز ونزالات عدة في رو 5 أكتوبر» (فيه بيكي وليف وري فينيكس وإيثان بايج) = تكرار.

إذا انتهيت إلى أن الخبر ليس تكراراً (مثلاً رد أو نفي أو تطور جديد) فاجعل duplicate_of قيمته null.
أعد JSON فقط: {"duplicate_of": رقم الخبر المكرر أو null, "reason": "سبب مختصر"}`;
}

/** Consonants a name is heard by, the same from Arabic and Latin letters: «سينتيلا» and "Centella" are both "sntl". */
export function soundKey(word: string): string {
  const AR: Record<string, string> = { ب: "b", پ: "b", ت: "t", ط: "t", ة: "", ث: "t", ج: "j", ح: "h", خ: "k", د: "d", ض: "d", ذ: "d", ر: "r", ز: "s", ظ: "s", س: "s", ص: "s", ش: "x", غ: "g", ف: "f", ڤ: "f", ق: "k", ك: "k", ل: "l", م: "m", ن: "n", ه: "h" };
  const key = /[A-Za-z]/.test(word)
    ? word.normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase().replace(/ph/g, "f").replace(/sh|ch/g, "x").replace(/th/g, "t").replace(/ck/g, "k")
      .replace(/c(?=[eiy])/g, "s").replace(/[cq]/g, "k").replace(/z/g, "s").replace(/v/g, "f").replace(/p/g, "b").replace(/[aeiouyw]/g, "")
    : [...word].map(c => AR[c] ?? "").join("");
  return key.replace(/(.)\1+/g, "$1");
}

/**
 * One death told by two sources that embed the same announcement: the same story, whatever the names' spelling. «وفاة مصارعة
 * اتحاد AAA Centella…» (Ringside News) and «وفاة المصارعة سينتيلا» (Fightful) went out three minutes apart (INCIDENTS #1823).
 * Tributes and «the show becomes a tribute» do not open with the death, so they stay stories of their own.
 */
export function sameDeathStory(a: { title: string; body: string }, b: { title: string; body: string }): boolean {
  const death = /^(?:(?:عاجل|رسميا)\s*:\s*)?(?:وفاة|رحيل|توفي|توفيت)(?![ء-ي])/;
  if (!death.test(a.title.trim()) || !death.test(b.title.trim())) return false;
  const posts = (t: string) => new Set([...t.matchAll(/\/status\/(\d+)/g)].map(m => m[1]));
  const other = posts(b.body);
  return [...posts(a.body)].some(id => other.has(id));
}

/**
 * The person the new story is about, when the story it was matched with never mentions them:
 * «كيماليتو يرثي باك» is not «ذا روك يشيد بـ باك», whatever the same-story check says —
 * it kept calling every PAC tribute and every follow-up «the same event» (INCIDENTS #150).
 * A name tag that is in the new title and nowhere in the published story overrules a «duplicate».
 */
export function newSubject(draft: ArticleDraft, matched: { title: string; body: string; tags: string[] }): string | null {
  const generic = /أخبار|عروض|عرض|اتحاد|بطولة|نتائج|المصارعة|تأبين|وفاة/;
  const seen = `${matched.title}\n${matched.body}\n${matched.tags.join("\n")}`;
  // «سكيدانس» is the «سكاي دانس» the other story names: compare without spaces and long vowels too,
  // or a second spelling of one company reads as someone new (INCIDENTS #303).
  const skel = (s: string) => s.replace(/[\sاويىأإآ]/g, "");
  const seenSkel = skel(seen);
  // The other story may have left the name in English: «سينتيلا» is its "Centella" (INCIDENTS #1823).
  const latin = new Set((seen.replace(/https?:\/\/\S+/g, " ").match(/[A-Za-zÀ-ÿ]{4,}/g) || []).map(soundKey).filter(k => k.length >= 4));
  const missing = (w: string) => !seen.includes(w) && (skel(w).length < 4 || !seenSkel.includes(skel(w))) && !latin.has(soundKey(w));
  for (const tag of draft.tags) {
    const t = tag.trim();
    if (t.length < 3 || !/[؀-ۿ]/.test(t) || generic.test(t)) continue;
    // Every word of the name must be missing: «ساين غاي ريك» is the «ريك أتشبيرغر» the other
    // story is about, and «باتيستا» is «ديف باتيستا» — a nickname or a longer form is not someone new.
    const words = t.split(/\s+/).filter(w => w.length >= 3 && !/^(ال|إل|ذا|دي|فان)$/.test(w));
    if (draft.title.includes(t) && words.length && words.every(missing)) return t;
  }
  return null;
}

/**
 * A medical outcome after a story about the surgery or injury itself: «جيم روس يتعافى بعد نجاح
 * جراحته الثانية» is not «جيم روس يخضع لجراحة ثانية», yet the same-story check called it «an update
 * on the same surgery» (INCIDENTS #371). The outcome word in the new title, absent from the published
 * title, overrules a «duplicate».
 */
export function newMedicalOutcome(draft: { title: string }, matched: { title: string; body: string }): string | null {
  const outcome = /يتعافى|يتعافي|تتعافى|تعافي|التعافي|نجاح\s+(?:ال)?(?:عملية|جراحة)|نجحت|ناجحة|يغادر\s+المستشفى|تغادر\s+المستشفى|خروج\S*\s+من\s+المستشفى|يعود\s+(?:إلى|الى)\s+(?:المنزل|منزله)|وفاة|توفي/;
  const medical = /جراحة|عملية|المستشفى|إصابة|أزمة\s+صحية|الدماغ|العلاج/;
  const hit = draft.title.match(outcome);
  if (!hit || outcome.test(matched.title)) return null;
  // «قاده إلى مصحة التعافي» is rehab for addiction, not the outcome of a surgery: Big Cass's one interview went out twice (INCIDENTS #1893)
  if (/تعاف/.test(hit[0]) && /إدمان|مصحة|تعاطي/.test(`${draft.title}\n${matched.title}\n${matched.body}`)) return null;
  return medical.test(`${matched.title}\n${matched.body}`) ? hit[0] : null;
}

/** A duplicate-check reason that concludes the story is new news, not a copy. */
export const NOT_DUPLICATE_REASON = /(?:لا\s+(?:يُ?عتبر|يُ?عد|تُ?عتبر|تُ?عد|يمثل|يشكل)|ليس(?:ت)?|غير)\s+(?:(?!إلا)\S+\s+)?(?:تكرار|مكرر)|\bnot\s+(?:a\s+)?duplicate\b/i;

/** A reason describing the new story as a reply to / denial of the published claim. */
export const DENIAL_REASON = /(?<![ء-ي])(?:رد(?:اً|ا)?\s+و\s*(?:نفي|تفنيد|تكذيب)|(?:لل|ل)?رد\s+على\s+و\s*نفي|رد\s+صاحب\s+الشأن|(?:و|ل|ب)?(?:نفي|تفنيد|تكذيب)(?:اً|ا|ه|ها)?(?![ء-ي])|(?:ي|ت)(?:نفي|كذب|فند)(?![ء-ي]))/;
/** …unless it says that denial is itself a repeat of what is already on the site. */
export const REPEATED_REASON = /(?<![ء-ي])(?:يكرر|يعيد|مطابق|تغطيته\s+بالكامل|نفس\s+(?:المحتوى|محتوى|المعلومة|التصريح|التصريحات|النفي)|ولا\s+يقدم|دون\s+(?:أي\s+)?(?:تطور|جديد)|لا\s+يضيف)/;

export function parseDuplicateAnswer(raw: string | null, candidates: NewsFile[]): { file: string; reason: string } | null {
  if (!raw) return null;
  try {
    const json = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    const i = json?.duplicate_of;
    if (typeof i !== "number" || !candidates[i]) return null;
    const reason = String(json.reason || "");
    // The model sometimes names a story yet explains it is NOT the same news: «…رد صاحب الشأن أو نفي
    // الشائعة الذي لا يعتبر تكراراً» (Road Dogg's denial was dropped as a copy of the rumour —
    // INCIDENTS #1206). The reason is the verdict: a reason that rules out a duplicate wins.
    if (NOT_DUPLICATE_REASON.test(reason)) return null;
    // …or calls the new story a reply/denial of what the published one claimed — the prompt's own
    // «not a duplicate» case — unless it says the denial itself was already published (INCIDENTS #1207:
    // «يعتبر رداً ونفياً مباشراً للشائعات المذكورة في الخبر السابق» dropped Road Dogg's denial again).
    if (DENIAL_REASON.test(reason) && !REPEATED_REASON.test(reason)) return null;
    return { file: candidates[i].file, reason };
  } catch {
    return null;
  }
}

// ── Persistent records (committed by the watcher workflows' `git add -A`) ────
const SKIPS_FILE = path.join(process.cwd(), "_data", "duplicate-skips.json");
/** Source URLs already judged duplicates — so a skipped post isn't re-sent to Gemini on every run. */
export function isKnownDuplicate(sourceUrl: string): boolean {
  try {
    return Boolean(sourceUrl && JSON.parse(fs.readFileSync(SKIPS_FILE, "utf-8"))[sourceUrl]);
  } catch {
    return false;
  }
}
export function recordDuplicate(sourceUrl: string, matchedFile: string, reason: string) {
  if (!sourceUrl) return;
  let skips: Record<string, any> = {};
  try { skips = JSON.parse(fs.readFileSync(SKIPS_FILE, "utf-8")); } catch {}
  skips[sourceUrl] = { matchedFile, reason, at: new Date().toISOString() };
  const entries = Object.entries(skips).slice(-500);
  fs.writeFileSync(SKIPS_FILE, JSON.stringify(Object.fromEntries(entries), null, 2) + "\n", "utf-8");
}

const LOG_FILE = path.join(EDITORIAL_DIR, "proofread-log.jsonl");
/** Every correction the AI copy editor made — recurring ones belong in corrections.json. */
// ── Repairing one sentence instead of losing the story (INCIDENTS #1945) ─────
const PROBE_TITLE = "عنوان عربي للفحص فقط";
/** Checks about the whole text («too short») say nothing about one sentence: whatever a clean sentence also gets is left out. */
let wholeText: Set<string> | null = null;
const wordingErrors = (t: string, codes?: string[]) => {
  const errors = (x: string) => checkArticle(PROBE_TITLE, x + QA_PROBE_PAD, []).filter(i => i.severity === "error" && i.field === "body");
  wholeText ||= new Set(errors("تحدث كودي رودز عن العرض الأخير.").map(i => i.code));
  return errors(t).filter(i => (!codes || codes.includes(i.code)) && !wholeText!.has(i.code));
};
/** No dual, no broken word…: a phrase the site itself would accept. */
export const wordingIsClean = (t: string): boolean => !wordingErrors(t).length;
export interface BrokenPiece { field: "title" | "body"; text: string; problems: string[] }
/** Every «, » and " of the text has its pair. */
export const quotesBalanced = (t: string): boolean => {
  let depth = 0;
  for (const ch of t) { if (ch === "«") depth++; else if (ch === "»" && --depth < 0) return false; }
  return depth === 0 && (t.match(/"/g) || []).length % 2 === 0;
};
/** Clean as the site asks; a sentence cut out of a longer quote is not blamed for its half of the marks. */
const cleanBeside = (before: string, after: string): boolean =>
  !wordingErrors(after).some(i => i.code !== "unbalanced_quotes" || quotesBalanced(before));
/** The very sentences a blocking check refuses, each with what is wrong with it. */
export function brokenPieces(article: ArticleDraft, codes: string[]): BrokenPiece[] {
  const out: BrokenPiece[] = [];
  const title = checkArticle(article.title, article.body, article.tags).filter(i => i.severity === "error" && i.field === "title" && codes.includes(i.code));
  if (title.length) out.push({ field: "title", text: article.title, problems: title.map(i => `${i.message} «${i.excerpt}»`) });
  const seen = new Set<string>();
  for (const line of article.body.split("\n")) {
    if (!line.trim() || /^(https?:|<|!\[|#)/.test(line.trim()) || !wordingErrors(line, codes).length) continue;
    // a quote of several sentences is open in its first and closed in its last: the marks are judged on the whole paragraph only (INCIDENTS #1973)
    const inSentence = codes.filter(c => c !== "unbalanced_quotes");
    // a quote left in English is translated whole, not by its first sentence (INCIDENTS #2036)
    const parts = quotesBalanced(line) && !englishQuote(line) ? line.split(/(?<=[.؟!])\s+/).filter(p => wordingErrors(p, inSentence).length) : [];
    for (const text of parts.length ? parts : [line]) {
      if (seen.has(text)) continue;
      seen.add(text);
      out.push({ field: "body", text, problems: wordingErrors(text, codes).map(i => `${i.message} «${i.excerpt}»`) });
    }
  }
  return out.slice(0, 12);
}
/**
 * «شيلي وسابين … لم يفقدا أي جزء من مستواهما، بل أصبحا أكثر ذكاء» stayed refused after both rounds and the Matt Jackson story
 * did not go out (INCIDENTS #1952). The last resort needs no model: a refused dual verb of named men becomes the plural.
 * Taken only when the sentence then passes every check; women, weak verbs («بقيا») and nouns («عرضا») are left alone.
 */
export function dualVerbsToPlural(text: string, women: string[] = womenOnFile()): string {
  const count = (t: string) => wordingErrors(t, ["dual_form"]).length;
  if (!count(text) || !approvedNames().some(n => text.includes(n)) || women.some(n => text.includes(n)) || /(?<![ء-ي])[وفبل]*(?:ال)?(?:نجمات|مصارعات|بطلات|سيدات|لاعبات)(?![ء-ي])/.test(text)) return text;
  let out = text;
  for (const w of new Set(text.match(/(?<![ء-ي])[ء-ي]{4,}(?:ا|ان)(?![ء-ي])/g) || [])) {
    if (/(?:[تيوهن]ا|[يو]ان)$/.test(w) && !/^[وف]?(?:أعلنا|تعاونا)$/.test(w) || /^[وفل]*عرضا$/.test(w) || (/ان$/.test(w) && !/^[وفلس]*ي/.test(w))) continue;
    const plural = w.replace(/ان$/, "ون").replace(/ا$/, "وا");
    const next = out.replace(new RegExp(`(?<![ء-ي])${w}(?![ء-ي])`, "g"), plural);
    // one check reports one word at a time, so the word itself is what is asked about
    if (count(`تحدث النجوم ${w} في العرض.`) || count(next) < count(out)) out = next;
  }
  if (out === text) return text;
  out = out.replace(/(?<![ء-ي])([وف]?(?:لم|لن|أن)\s+ي[ء-ي]{2,}[^اويى\s])ا(?![ء-ي])/g, "$1وا")
    .replace(/(?<![ء-ي])([وف]?(?:أن|إن|لأن|لكن)?|[وف]?(?:مستوا|بين|من|ل|ب|مع|عن))هما(?![ء-ي])/g, "$1هم");
  return cleanBeside(text, out) ? out : text;
}
/**
 * Four stories of 30 December stayed refused after both rounds, for a wording that needs no model (INCIDENTS #1973): a quote that runs to
 * the end of its paragraph and was never closed, «الشقيقين» rewritten as «الأخوين», «نحن شخصان قدما», a headline ending on «في عرض GCW».
 * Each is taken only when the text then passes the checks.
 */
export function closeOpenQuote(paragraph: string): string {
  const m = /^([^"«»]*[:：]\s*)(["«])([^"«»]{15,}?)([.؟!]?)(\s*)$/.exec(paragraph);
  // the reporter speaking again after the quote: where it ends is not known
  if (!m || /(?<![ء-ي])[وف]?(?:أضافت?|أوضحت?|قالت?|أكدت?|تابعت?|أشارت?|ذكرت?|اختتمت?|يذكر أن|يستعد|تستعد)(?![ء-ي])/.test(m[3])) return paragraph;
  const [mark, end] = m[4] === "." ? ["", "."] : [m[4], "."];
  return `${m[1]}${m[2]}${m[3]}${mark}${m[2] === "«" ? "»" : '"'}${end}${m[5]}`;
}
export function dualPeopleToPlural(text: string): string {
  const out = text
    .replace(/(?<![ء-ي])([وف]?(?:ال|لل|بال|كال))(?:أخو|شقيق)(?:ين|ان)(?![ء-ي])(\s+)(?:اللذين|اللذان)(?![ء-ي])/g, "$1إخوة$2الذين")
    .replace(/(?<![ء-ي])([وف]?(?:ال|لل|بال|كال))(?:أخو|شقيق)(?:ين|ان)(?![ء-ي])/g, "$1إخوة")
    .replace(/(?<![ء-ي])نحن\s+(?:شخصان|مصارعان|نجمان|رجلان)\s+([ء-ي]{2,}[^اويىءئؤ\s])ا(?=\s)/g, "كل منا $1");
  return out !== text && cleanBeside(text, out) ? out : text;
}
const DUAL_THINGS: Record<string, string> = { "فريق": "الفرق", "لقب": "الألقاب", "حزام": "الأحزمة", "حدث": "الأحداث", "عرض": "العروض", "نزاع": "النزاعات" };
/**
 * «مشاركة فريقين مألوفين» → «مشاركة اثنين من الفرق المألوفة»: the model's repair was not taken and the Dudley Boyz story was
 * refused in every try (INCIDENTS #2015). Only things, never people: their plural adjective takes one form in every case.
 */
export function dualThingsToPlural(text: string): string {
  return text.replace(/(?<![ء-ي])(?<!(?:هذين|أي|كلا|كلي)\s)([وفبلك]?)(فريق|لقب|حزام|حدث|عرض|نزاع)ين(?![ء-ي])(?!\s+اثنين)((?:\s+(?!ال)[ء-ي]{3,}ين(?![ء-ي])){0,2})/g,
    (_m, pre: string, noun: string, adjs: string) => `${pre}اثنين من ${DUAL_THINGS[noun]}${adjs.replace(/(\s+)([ء-ي]+)ين(?![ء-ي])/g, (_a, gap: string, stem: string) => `${gap}${stem === "آخر" ? "الأخرى" : `ال${stem}ة`}`)}`);
}
export function promotionEventInTitle(title: string): string {
  return title.trim().replace(/(?<![ء-ي])(في|خلال|ضمن)\s+(?:عرض|عروض)\s+(WWE|AEW|TNA|ROH|NJPW|AAA|CMLL|GCW|MLW)$/, "$1 أحد عروض $2");
}
const withoutModel = (p: BrokenPiece): string => p.field === "title" ? promotionEventInTitle(p.text)
  : dualVerbsToPlural(dualThingsToPlural(dualPeopleToPlural(quotesBalanced(p.text) ? p.text : closeOpenQuote(p.text))));
const womenOnFile = (): string[] => { try { return JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "women-wrestlers.json"), "utf-8")).names || []; } catch { return []; } };
const englishQuote = (t: string): boolean => wordingErrors(t, ["english_quote"]).length > 0;
/** A rewritten sentence is taken only when it says the same: every number, English word and known name still there, nothing new. */
export function repairIsSafe(before: string, after: string, codes: string[], sourceText: string): boolean {
  const text = after.trim();
  if (!text || text === before.trim() || text.includes("\n") || text.length < before.trim().length * 0.5 || text.length > before.trim().length * 1.7 + 20) return false;
  if (DIACRITICS.test(text)) { DIACRITICS.lastIndex = 0; return false; }
  // «> Ohhhh to feel alive!!! This old bull…»: its translation can't keep the English words, so no repair of a quote left in English was
  // ever taken and the story stayed refused (Strowman, INCIDENTS #2036). Arabic now, still a quote, nothing the source doesn't have.
  if (englishQuote(before)) {
    const arabic = (text.match(/[ء-ي]/g) || []).length, latin = (text.match(/[A-Za-z]/g) || []).length;
    return text.startsWith(">") && arabic > latin * 3 && !englishQuote(text) && quotesBalanced(text) && editIsGrounded("", text, sourceText);
  }
  const has = new Set([...latinWords(text), ...numbers(text)]);
  if (![...latinWords(before), ...numbers(before)].every(t => has.has(t))) return false;
  if (!editIsGrounded(`${before} 2`, text, sourceText)) return false; // «نزالين» → «نزالات (2)»
  if (approvedNames().some(n => before.includes(n) && !text.includes(n))) return false;
  if (quotesBalanced(before) ? (before.match(/[«»]/g) || []).length !== (text.match(/[«»]/g) || []).length : !quotesBalanced(text)) return false;
  return true;
}
/** A rewritten list line keeps its «- »: the model sent the sentence back without it and the line fell out of its list (INCIDENTS #1968). */
export function keepListMark(before: string, after: string): string {
  const mark = /^\s*(?:[-*•]|\d+[.)])\s+/;
  return after && !mark.test(after) ? (before.match(mark)?.[0] || "") + after : after;
}
/**
 * About 70 stories in eight days were refused by a wording check (a dual verb in one sentence, mostly) and many never went out:
 * asking for the whole text again brought new duals in other places. Only the refused sentences are sent, with the reason.
 */
export async function repairWording(article: ArticleDraft, codes: string[], sourceText: string, ask: (prompt: string) => Promise<string | null>, rounds = 2): Promise<{ article: ArticleDraft; repaired: ProofEdit[] }> {
  const out = { ...article, tags: [...article.tags] };
  const repaired: ProofEdit[] = [];
  for (let round = 0; round < rounds; round++) {
    const pieces = brokenPieces(out, codes);
    if (!pieces.length) break;
    const answer = await ask(`أنت محرر لغوي في موقع مصارعة عربي. الجمل دي اترفضت من الفحص الآلي، وكل جملة مكتوب معاها السبب. أعد كتابة كل جملة بفصحى بسيطة بحيث يختفي السبب ويفضل المعنى نفسه بالظبط.

القواعد:
- نفس المعلومات: كل اسم ورقم وتاريخ وكلمة إنجليزية في الجملة يفضلوا زي ما هم، ومن غير أي معلومة جديدة.
- ممنوع صيغة المثنى نهائيا (اسم أو فعل أو ضمير). شخصان = جمع («أعلن فلان وفلان أنهم سيشاركون») أو كرر الاسم. «نزالين» = «نزالات» أو اذكر النزالات بأسمائها. «فريقين مألوفين» = «اثنين من الفرق المألوفة» أو اكتب اسم كل فريق. «عامين» = «سنتي» ممنوعة، اكتب «24 شهرا» أو اذكر السنين.
- ممنوع الرقم «2» مكان المثنى: «مواجهتين جديدتين» = «مواجهات جديدة» مش «2 من المواجهات الجديدة».
- لو السبب إن الاقتباس مكتوب بالإنجليزي: ترجمه كله للعربي بنفس المعنى ومن غير حذف، وسيب علامة «>» في أوله. ده الاستثناء الوحيد من إبقاء الكلمات الإنجليزية.
- لو الكلام عن مصارعات بس، الجمع بالمؤنث: «شعورهن بأنهن» مش «شعورهم بأنهم».
- من غير تشكيل، ومن غير شرح، ونفس علامات «» لو موجودة. لو السبب علامة اقتباس ما اتقفلتش: اقفلها في آخر كلام المتكلم.
- «الشقيقين» و«الأخوين» الاتنين مثنى: اكتب «هو وشقيقه» أو «الإخوة». و«نحن شخصان قدما» = «كل منا قدم».

${pieces.map((p, i) => `[${i}] ${p.field === "title" ? "(عنوان الخبر) " : ""}${p.text}\n    سبب الرفض: ${p.problems.join(" / ")}`).join("\n")}

المصدر الإنجليزي للرجوع إليه:
${sourceText.slice(0, 4000)}

أعد JSON فقط: {"fixed":[{"id":0,"text":"الجملة بعد الإصلاح"}]}`);
    let fixed: any[] = [];
    try { const j = JSON.parse(String(answer || "").trim().replace(/^```(?:json)?\s*|\s*```$/g, "")); fixed = Array.isArray(j) ? j : j?.fixed || []; } catch { /* unreadable: nothing changes */ }
    if (!answer) break;
    for (const f of fixed) {
      const p = pieces[Number(f?.id)];
      const text = p ? keepListMark(p.text, applyCorrections(String(f?.text || "").trim())) : "";
      if (!p || !repairIsSafe(p.text, text, codes, sourceText)) continue;
      const next = p.field === "title" ? { ...out, title: text } : { ...out, body: out.body.split(p.text).join(text) };
      if (brokenPieces(next, codes).length >= brokenPieces(out, codes).length && round === rounds - 1) continue;
      out.title = next.title; out.body = next.body;
      repaired.push({ field: p.field, find: p.text, replace: text, reason: "جملة اترفضت من الفحص واتصلحت لوحدها" });
    }
  }
  for (const p of brokenPieces(out, codes)) {
    const text = withoutModel(p);
    if (text === p.text) continue;
    if (p.field === "title") out.title = text; else out.body = out.body.split(p.text).join(text);
    repaired.push({ field: p.field, find: p.text, replace: text, reason: "صياغة فضلت مرفوضة فاتصلحت من غير الموديل" });
  }
  return { article: out, repaired };
}

export function logProofEdits(file: string, applied: ProofEdit[]) {
  if (!applied.length) return;
  fs.mkdirSync(EDITORIAL_DIR, { recursive: true });
  const lines = fs.existsSync(LOG_FILE) ? fs.readFileSync(LOG_FILE, "utf-8").split("\n").filter(Boolean) : [];
  lines.push(...applied.map(e => JSON.stringify({ at: new Date().toISOString(), file, ...e })));
  fs.writeFileSync(LOG_FILE, lines.slice(-3000).join("\n") + "\n", "utf-8");
}
