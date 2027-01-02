// ── A second look at every published story (INCIDENTS #1945) ──────────────────
// The owner (2026-12-29): «عايزه هو يفهم من نفسه». Until then a paid assistant read each new story against its source every
// hour, repaired it and wrote down what to avoid. This does that work inside the news bot itself, with the same free model:
//   1. two stories a run, newest first, each once, half an hour after it went up: the source page is read again and Gemini
//      looks only for real mistakes (meaning, names, numbers, spelling, sentences that say nothing);
//   2. a separate question judges each correction against the source; only the ones it agrees with are applied, through the
//      same guards as the copy editor, and never if a check likes the story less afterwards;
//   3. the English phrase that was misread goes to editorial/lessons.json (shown to the model whenever a new source has it),
//      and a plain misspelling becomes a permanent correction (learn-corrections.ts).
// Same address, same date, no second social post. Run by hand: npx tsx scripts/second-look.ts --files a.md [--dry-run]
import fs from "fs";
import path from "path";
import { parse, render, deterministic } from "./fix-articles";
import { applyProofEdits, editDeniesADeath, editRepeatsWords, parseProofEdits, logProofEdits, saveLessons, strangeWords, strangeWordsHint, missingPercentsHint, untoldRepliesHint, editorialGuideForPrompt, sourceForReader, wordingIsClean, type ProofEdit } from "./editorial";
import { checkArticle, halfArabicEnglishName, somewhatReluctant } from "./news-qa";
import { learnCorrections } from "./learn-corrections";

export interface Finding extends ProofEdit { kind?: string; en?: string; wrong?: string; right?: string }
export interface Tools {
  ask: (prompt: string) => Promise<string | null>;
  source: (url: string) => Promise<{ title: string; text: string } | null>;
  names?: (text: string) => string;
}
const NEWS = () => path.join(process.cwd(), "content", "news");
const DONE = () => path.join(process.cwd(), "editorial", "second-look.json");
const loadDone = (): Record<string, string> => { try { return JSON.parse(fs.readFileSync(DONE(), "utf-8")).seen || {}; } catch { return {}; } };
function saveDone(seen: Record<string, string>) {
  const kept = Object.entries(seen).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 800);
  fs.mkdirSync(path.dirname(DONE()), { recursive: true });
  fs.writeFileSync(DONE(), JSON.stringify({ _comment: "الأخبار اللي المراجع الآلي قراها تاني بعد النشر (scripts/second-look.ts)", seen: Object.fromEntries(kept) }, null, 1) + "\n", "utf-8");
}

/** Published 30 minutes to 36 hours ago and not read again yet, newest first. A results report is rewritten while its show is on
 *  (live-results-updater.ts, 8 hours), so it is read once that is over. */
export function waitingStories(now = Date.now()): string[] {
  const seen = loadDone();
  const out: { f: string; at: number }[] = [];
  for (const f of fs.existsSync(NEWS()) ? fs.readdirSync(NEWS()) : []) {
    if (!f.endsWith(".md") || seen[f]) continue;
    const head = fs.readFileSync(path.join(NEWS(), f), "utf-8").slice(0, 3000);
    const at = Date.parse((head.match(/^published_at:\s*"?([^"\n]+)/m) || [])[1] || "");
    if (Number.isFinite(at) && now - at >= (/^title:.*نتائج/m.test(head) ? 9 * 60 : 30) * 60_000 && now - at <= 36 * 3_600_000 && /^source_url:\s*"?https?:/m.test(head)) out.push({ f, at });
  }
  return out.sort((a, b) => b.at - a.at).map(x => x.f);
}

export function reviewPrompt(title: string, body: string, src: { title: string; text: string }, names: string): string {
  return `أنت مراجع مستقل في موقع مصارعة عربي. الخبر العربي ده منشور فعلا، ومطلوب منك تقارنه بالمصدر الإنجليزي جملة جملة وتطلع الأخطاء الحقيقية بس.

دور على:
1. meaning: جملة معناها مختلف عن المصدر (فعل أو صفة أو مدة أو تعبير إنجليزي اتترجم حرفي أو غلط، كلام منسوب لغير صاحبه («Taylor explained…, prompting Jericho to question» = جيريكو هو اللي تساءل، و«أوضح تايلور…، متسائلا» غلط؛ «angering the champion as he sat down for commentary» = الضيف هو اللي جلس للتعليق، مش البطل اللي بيلعب النزال)، اقتباس بين «» فيه جملة المتكلم ماقالهاش في المصدر («I just don't think he's a good person» = «لا أعتقد أنه شخص جيد» بس، و«لا أثق به» زيادة من عند الكاتب: لكل جملة جوه «» لاقي جملتها في المصدر)، كلام اتقال في برنامج أو مقابلة واتكتب إنه اتقال في فعالية أو عرض تاني، عرض لسه جاي اتكتب إنه «أقيم»، حاجة متوقعة اتكتبت كأنها حصلت، درجة اتغيرت: «somewhat reluctantly» = «بشيء من التردد» مش «بكثير من التردد»، ناس متسميين في المصدر اتكتبوا بوصف عام: «Kenny and the Bucks» = «أوميغا وفريق ذا يانغ باكس» مش «أوميغا وباقي النجوم»، افتراض اتكتب كأنه حقيقة: «If I was younger, I would…» = «لو كان أصغر سنا لـ…» مش «كما كان يفعل في بداية مسيرته»، فعل اتنقل من صاحبه لشخص تاني في نفس الخبر: المصدر بيقول إن المتكلم هو اللي كلّم المغني والمدير قال «it can't be done»، والخبر كتب إن المدير «وافق وتواصل مع المغني» (اسأل عند كل فعل: مين عمله في المصدر؟)، شخص أو جهة مش في المصدر عملت الفعل: «قيام الفريق الطبي بلفه» والمصدر فيه الحكم بس، ترتيب الأحداث غلط: حاجة حصلت قبلها بيومين واتكتبت «بالتزامن مع»، أو حصلت بعدها واتكتبت «وقبلها»، كمية معكوسة: «multiple appearances» = «عدة مناسبات» مش «مناسبات قليلة»، مفرد اتكتب جمع أو خطة لنزال واحد اتكتبت كأنها للعرض كله: «The original plan for the match was a screwjob finish» = «كانت الخطة أن ينتهي النزال بنهاية مثيرة للجدل» مش «خطط العرض تضمنت نهايات»، معلومة مش في المصدر: لو الجملة كلها مش في المصدر خلي "replace" فاضي عشان تتشال كلها، وماتسيبش نصها، ومعلومة مهمة اتشالت فبقى الكلام مبهم: «a long battle with cancer» = «صراع طويل مع مرض السرطان» مش «مع مرضه»).
2. name: اسم مصارع أو عرض أو بطولة غلط أو مكتوب بشكلين.
3. number: رقم أو تاريخ أو مدة مخالفة للمصدر.
4. spelling: كلمة فيها غلطة إملائية أو حرف ناقص أو زايد.
5. grammar: تذكير وتأنيث (كلام عن مصارعات بس بضمير مذكر: «شعورهم بأنهم» ← «شعورهن بأنهن»، والعكس غلط: «دافع الثنائي مايكا وهاناكو عن لقبهن» صحيحة لأنهن مصارعات)، أو ضمير ناس لشركات أو حاجات («حذاءه وكرسي تركهن» ← «تركها»)، أو جملة ناقصة، أو فعل من غير ما حد يعرف مين صاحبه («خلال ظهور في برنامج كذا، كشف عن…» ← اسم المتكلم من المصدر)، أو جملة مش مفهومة.
   اقرأ كل جملة عربي لوحدها كأنك زائر مش شايف المصدر: لو مش مفهوم مين عمل إيه («اقتربت الحلقة الأخيرة من العرض»، «توجه المشجع للتركيز على كيز»، «الحب هو القوة المستوحاة من عبارة فلان»، «قمنا بتنظيف هؤلاء الأشخاص»، «فالعن نفسك واخرج»، «وتوبعت البيانات لحساب النسب بدقة أكبر»، «ويمكن للمتابعة مشاهدته» والمقصود «للمتابعين»، «بدأ المصارعون مسيرتهم المشتركة» والمقصود غيبل وأوتيس بس: اكتب الاسمين) فهي غلطة، حتى لو كلماتها قريبة من المصدر.
6. headline: العنوان مبهم أو مخبي الخبر نفسه («تفاصيل عدم رغبة…» والسبب نفسه في المصدر، «انضمام مصارع جديد» والاسم معروف في المصدر) أو بيقول حاجة النص مابيقولهاش.

القواعد:
- لو الخبر سليم رجّع قايمة فاضية. ممنوع تعدل جملة صحيحة أو تستبدل كلمة صح بمرادف: التعديل اللي مش بيصلح غلطة حقيقية ضرر.
- المصدر أحدث من معلوماتك: النهارده ${new Date().toISOString().slice(0, 10)}. لو المصدر قال إن حد توفي أو اعتزل أو انتقل أو بقى بطل فده صح حتى لو انت مش عارفه. ممنوع تصحح أي معلومة من ذاكرتك، والدليل الوحيد هو كلام المصدر.
- "find" منسوخ حرفيا من الخبر، أقصر جزء فيه الغلطة (أقل من 300 حرف). "replace" نفس الجزء بعد الإصلاح، بفصحى بسيطة، من غير تشكيل، ومن غير صيغة المثنى نهائيا.
- «العرض» أو «النزال» من غير اسم بيرجع لآخر عرض أو نزال اتذكر قبله. لو المصدر يقصد غيره اكتب اسمه وتاريخه في "replace": «توقعوا عودته في أول عرض RAW لعام 2027، لكن العرض انتهى» معناها غلط لو المقصود عرض الأسبوع الماضي.
- اقرأ الجملة كلها بعد التعديل: ممنوع "replace" يكرر كلام موجود قبله أو بعده في نفس الجملة («عن غياب المساءلة، منتقدا غياب المساءلة»)، أو يضيف جملة الخبر قايلها في الجملة اللي قبلها أو بعدها («وبعد أيام قليلة أخبروه بأنه سيشارك. وبعد أيام قليلة وصله الخبر بأنه وافق»).
- "replace" لازم تبقى جملة عربي مفهومة لوحدها، مش ترجمة حرفية لتعبير: «while he was doing some of the company's biggest business» = «بينما كان يحقق للشركة أرباحا هائلة»، ممنوع «بينما كان يقود أحد أكبر أعمال الشركة».
- رأي كاتب المصدر مايتنسبش لشخص في الخبر: المصدر علّق إن الرواية سقطت، و«ليؤكد مايكل كول أن هذه الشائعات انتهت تماما» غلط لأن كول ماقالش ده. ولقب المتكلم قاله عن نفسه يفضل لقب: «QB1 is not a person. It's a mindset» = «QB1 ليس شخصا، بل أسلوب تفكير» مش «الهدف ليس مجرد شخص».
- اسم حركة مالوش معنى ولا بيشبه نطق المصدر غلطة: «Seven Star Frog Splash» = «سيفن ستار فروغ سبلاش» مش «سوبر سار فراغ سبلاش».
- «promotion» في كلام عن شركة مصارعة = الاتحاد نفسه مش الدعاية: «What a ridiculous promotion» = «يا له من اتحاد سخيف»، ممنوع «يا له من ترويج سخيف».
- لأخطاء meaning بس: "en" = الجملة أو التعبير الإنجليزي من المصدر بالحرف (من كلمتين لـ8 كلمات، من غير أسماء أشخاص)، و"wrong" = ترجمته الغلط في الخبر، و"right" = ترجمته الصح. لو الغلطة مالهاش تعبير إنجليزي محدد سيب التلاتة فاضيين.

${editorialGuideForPrompt(`${src.title}\n${src.text}`)}
${names}${missingPercentsHint(body, `${src.title}\n${src.text}`)}${untoldRepliesHint(body, src.text)}${strangeWordsHint(title, body)}${strangeWords(title, body).length ? `لازم ترد على كل كلمة في القايمة دي لوحدها في "words"، واحدة واحدة، حتى لو الخبر كله سليم: "ok" = "yes" لو الكلمة مكتوبة صح، أو "no" ومعاها "right" = الكلمة نفسها بعد تصليح حروفها («كنت أتناه» ← «أتمناه»، «بما يفعلوه» ← «يفعلونه»، «نزال إحسائي» ← «إقصائي»). أسماء الأشخاص "yes".\n` : ""}
=== المصدر الإنجليزي ===
${src.title}
${sourceForReader(src.text)}

=== الخبر المنشور ===
العنوان: ${title}
المتن:
${body}

أعد JSON فقط: {"edits":[{"field":"title|body","kind":"meaning|name|number|spelling|grammar|headline","find":"","replace":"","en":"","wrong":"","right":"","reason":"سبب مختصر"}],"words":[{"word":"","ok":"yes|no","right":""}]}`;
}

/** The unusual words were only listed for the reader, and «كنت أتناه» was on the list of a story it called clean (INCIDENTS #2033):
 *  now each word gets its own answer, and a «no» becomes a spelling correction that the judge and the guards still have to accept. */
export function wordFindings(raw: string | null, draft: { title: string; body: string }, asked: string[], already: Finding[] = []): Finding[] {
  let list: any[] = [];
  try { const j = JSON.parse(String(raw || "").trim().replace(/^```(?:json)?\s*|\s*```$/g, "")); list = Array.isArray(j?.words) ? j.words : []; } catch { return []; }
  const out: Finding[] = [];
  for (const w of list) {
    const word = String(w?.word || "").trim(), right = String(w?.right || "").trim();
    if (String(w?.ok).toLowerCase() !== "no" || !asked.includes(word) || !/^[ء-ي]{3,}$/.test(right) || right === word) continue;
    // letters put right, never another word in its place
    if (right[0] !== word[0] || Math.abs(right.length - word.length) > 2) continue;
    if (already.some(e => e.find.includes(word)) || out.some(e => e.find.includes(word))) continue;
    for (const field of ["title", "body"] as const) {
      // with the word before it, so the judge reads it in its place
      const m = draft[field].match(new RegExp(`(?<![ء-ي])(?:[ء-ي]+ )?${word}(?![ء-ي])`));
      if (m) out.push({ field, kind: "spelling", find: m[0], replace: m[0].slice(0, -word.length) + right, reason: "حروف الكلمة" });
    }
  }
  return out;
}

export function judgePrompt(edits: Finding[], src: { title: string; text: string }): string {
  return `أمامك مصدر إنجليزي وتعديلات مقترحة على ترجمته العربية المنشورة. احكم على كل تعديل لوحده بصرامة.
"yes" بس لو الشرطين موجودين: النص القديم فيه غلطة حقيقية (معنى مخالف للمصدر، أو إملاء، أو نحو، أو جملة مش مفهومة)، والنص الجديد صحيح ومطابق للمصدر في المعنى والدرجة («somewhat» مش «كثير») ومن غير أي معلومة زيادة. لو القديم صحيح أو التعديل مجرد مرادف أو انت مش متأكد: "no". ولو الجديد ترجمة حرفية لتعبير والقديم كان ناقل معناه: "no" («يحقق للشركة أرباحا هائلة» صحيحة لـ«doing some of the company's biggest business»، و«يقود أحد أكبر أعمال الشركة» غلط).
المصدر أحدث من معلوماتك: دور على الجملة نفسها في المصدر واحكم بيها هي بس. لو القديم مطابق لكلام المصدر (وفاة، اعتزال، انتقال، لقب) فالإجابة "no" حتى لو ذاكرتك بتقول غير كده.

=== المصدر ===
${src.title}
${sourceForReader(src.text)}

=== التعديلات ===
${edits.map((e, i) => `[${i}] القديم: ${e.find}\n    الجديد: ${e.replace.trim() || "(تتحذف الجملة كلها: yes بس لو مفيش أي جزء منها في المصدر)"}${e.en ? `\n    الجملة في المصدر: ${e.en}` : ""}`).join("\n")}

أعد JSON فقط: {"verdicts":[{"id":0,"ok":"yes|no"}]}`;
}
export function agreed(raw: string | null, edits: Finding[]): Finding[] {
  if (!raw) return [];
  try {
    const j = JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
    const list: any[] = Array.isArray(j) ? j : j?.verdicts || [];
    return edits.filter((_, i) => list.some(v => Number(v?.id) === i && String(v?.ok).toLowerCase() === "yes"));
  } catch { return []; }
}

/** The mistake is real but its correction says something the sentence already says: it is asked for once more, without the repetition
 *  (INCIDENTS #1958), and judged again against the source. */
export async function withoutRepetition(edits: Finding[], draft: { title: string; body: string }, src: { title: string; text: string }, ask: Tools["ask"]): Promise<Finding[]> {
  const textOf = (e: Finding) => (e.field === "title" ? draft.title : draft.body);
  const bad = edits.filter(e => editRepeatsWords(e.find.trim(), e.replace.trim(), textOf(e)));
  if (!bad.length) return edits;
  const answer = await ask(`أنت محرر لغوي في موقع مصارعة عربي. كل تعديل من دول صحيح في المعنى، لكن الجملة بعده (أو الجملتين ورا بعض) بقت بتقول نفس الكلام مرتين، أو ضاع منها الفعل (زي «الذي بفرصة على اللقب» بدل «الذي طالب بفرصة على اللقب»). اكتب "الجديد" تاني من غير الكلام المكرر وبالفعل كامل، بنفس المعنى، ومن غير أي معلومة جديدة، وبحيث يفضل راكب مكان "القديم" في الجملة. فصحى بسيطة، من غير تشكيل، ومن غير صيغة المثنى.

${bad.map((e, i) => `[${i}] القديم: ${e.find}\n    الجديد: ${e.replace}\n    الجملة بعد التعديل: ${textOf(e).split(/\n+/).map(p => p.trim()).find(p => p.includes(e.find.trim()))?.replace(e.find.trim(), () => e.replace.trim()) || e.replace}`).join("\n")}

أعد JSON فقط: {"fixed":[{"id":0,"text":"الجديد من غير تكرار"}]}`);
  let fixed: any[] = [];
  try { const j = JSON.parse(String(answer || "").trim().replace(/^```(?:json)?\s*|\s*```$/g, "")); fixed = Array.isArray(j) ? j : j?.fixed || []; } catch { /* unreadable: the edits stay as they are and the guard holds them */ }
  const again = bad.map((e, i) => ({ ...e, replace: String(fixed.find(f => Number(f?.id) === i)?.text || "").trim() }))
    .filter(e => e.replace && !editRepeatsWords(e.find.trim(), e.replace, textOf(e)));
  const good = again.length ? agreed(await ask(judgePrompt(again, src)), again) : [];
  return edits.map(e => good.find(g => g.field === e.field && g.find === e.find) || e);
}

/** One line per correction that was not made, so a wrong refusal can be seen in the run's log (INCIDENTS #1949). */
export const notMade = (list: Finding[], why: string): string => list.map(e => `\n    ${why}: «${e.find}» → «${e.replace}» (${e.reason || e.kind || ""})`).join("");

const enWords = (t: string) => t.trim().split(/\s+/).filter(Boolean);
/** What is worth remembering: a phrase that is really in the source, with everyday words in it (never just a name). */
export function lessonOf(e: Finding, sourceText: string): { en: string; wrong: string; right: string } | null {
  const en = String(e.en || "").trim().replace(/^["'“”]+|["'“”.,]+$/g, ""), wrong = String(e.wrong || "").trim();
  // «عرض غير متلفز (Live Event)»: the English in brackets is an explanation, not wording for a story (INCIDENTS #1951)
  const right = String(e.right || "").replace(/\s*\([^()ء-ي]*[A-Za-z][^()ء-ي]*\)/g, "").trim();
  const n = enWords(en).length;
  if (e.kind !== "meaning" || n < 2 || n > 8 || !wrong || !right || wrong === right || wrong.length > 90 || right.length > 90) return null;
  if (!/[ء-ي]/.test(right) || !/[ء-ي]/.test(wrong) || enWords(en).filter(w => /^[a-z]/.test(w)).length < 2) return null;
  // «WWE's lack of focus on Hendry»: a phrase with a person's name only fits the story it came from (INCIDENTS #1951)
  if (enWords(en).slice(1).some(w => /^[A-Z][a-z]/.test(w))) return null;
  const flat = (t: string) => t.toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/\s+/g, " ");
  if (!flat(sourceText).includes(flat(en))) return null;
  if (editDeniesADeath(wrong, right, sourceText, en)) return null;
  // the right wording may not say more than the phrase itself: it is shown to every later story that has the phrase (INCIDENTS #1950)
  if ((right.match(/[A-Za-z][A-Za-z0-9]+/g) || []).some(w => !flat(en).includes(w.toLowerCase()))) return null;
  if (/للسيدات|النسائي/.test(right) && !/wom[ae]n|female|ladies|girl/i.test(en)) return null;
  // a lesson that breaks the site's own rules would teach the mistake the checks refuse
  if (!wordingIsClean(right)) return null;
  return { en, wrong, right };
}

export async function secondLook(tools: Tools, opts: { files?: string[]; limit?: number; dryRun?: boolean; now?: number } = {}): Promise<{ read: number; fixed: number; lessons: number }> {
  const files = opts.files || waitingStories(opts.now).slice(0, opts.limit ?? 2);
  const seen = loadDone();
  const total = { read: 0, fixed: 0, lessons: 0 };
  for (const file of files) {
    const at = path.join(NEWS(), file);
    const raw = fs.existsSync(at) ? fs.readFileSync(at, "utf-8") : "";
    const p = raw ? parse(raw) : null;
    const url = (raw.match(/^source_url:\s*"?([^"\n]+)/m) || [])[1];
    const done = () => { if (!opts.dryRun) { seen[file] = new Date(opts.now ?? Date.now()).toISOString(); saveDone(seen); } };
    if (!p || !url) { done(); continue; }
    const src = await tools.source(url).catch(() => null);
    // no page, or a page that isn't the story: nothing to compare with — never judged from memory
    if (!src || src.text.length < 200) { console.log(`[SecondLook] ${file}: the source page didn't answer.`); if (Date.now() - p.date > 20 * 3_600_000) done(); continue; }
    const text = `${src.title}\n${src.text}`;
    // «King of الكيج»: put back from the source before the reading, whatever the reader says (INCIDENTS #2006)
    const whole = halfArabicEnglishName(p.body, text);
    if (whole !== p.body) {
      p.body = whole;
      if (!opts.dryRun) { fs.writeFileSync(at, render(p, p), "utf-8"); total.fixed++; }
      console.log(`[SecondLook] ${file}: an English name with an Arabic ending was written whole.`);
    }
    const answer = await tools.ask(reviewPrompt(p.title, p.body, src, tools.names?.(text) || ""));
    const found = (parseProofEdits(answer) as Finding[] | null)?.map(e => ({ ...e, replace: somewhatReluctant(e.replace, text) })) ?? null;
    if (!found) { console.log(`[SecondLook] ${file}: no readable answer — next run.`); break; }
    total.read++;
    found.push(...wordFindings(answer, p, strangeWords(p.title, p.body), found));
    const candidates = found.filter(e => e.field !== "tags" && e.find.trim() && e.find.trim() !== e.replace.trim() && !/^https?:\S+$/.test(e.find.trim()) && (e.field === "title" ? p.title : p.body).includes(e.find.trim())).slice(0, 10);
    const confirmed = candidates.length ? agreed(await tools.ask(judgePrompt(candidates, src)), candidates) : [];
    const sure = confirmed.length ? await withoutRepetition(confirmed, p, src, tools.ask) : [];
    if (!sure.length) { console.log(`[SecondLook] ${file}: ${candidates.length ? `${candidates.length} doubt(s), none confirmed` : "clean"}.${notMade(candidates, "not confirmed")}`); done(); continue; }
    const before = { title: p.title, body: p.body, tags: p.tags };
    const errors = (d: typeof before) => checkArticle(d.title, d.body, d.tags, { source: p.source }).filter(i => i.severity === "error").length;
    let draft = before; const applied: Finding[] = [], held: Finding[] = [];
    // one at a time: a correction the checks don't like is left out without losing the others
    for (const e of sure) {
      const next = applyProofEdits(draft, [e], text, e.kind !== "name" && e.kind !== "spelling");
      if (!next.applied.length || errors(deterministic(next.article)) > errors(deterministic(draft))) { held.push(e); continue; }
      draft = next.article; applied.push({ ...e, ...next.applied[0] });
    }
    // only from a correction that was really made: one the checks held back taught «tag team championships» = a women's title (INCIDENTS #1950)
    const lessons = applied.map(e => lessonOf(e, text)).filter((l): l is NonNullable<typeof l> => !!l);
    console.log(`[SecondLook] ${file}: ${applied.length}/${candidates.length} corrected, ${lessons.length} lesson(s)${applied.length ? `\n    ${applied.map(e => `«${e.find}» → «${e.replace}» (${e.reason || e.kind})`).join("\n    ")}` : ""}${notMade(held, "confirmed but held by the checks")}${notMade(candidates.filter(e => !confirmed.includes(e)), "not confirmed")}`);
    if (!opts.dryRun) {
      if (applied.length) {
        const next = render(p, deterministic(draft));
        const check = parse(next);
        if (check && check.title && check.body.length > p.body.length * 0.6) { fs.writeFileSync(at, next, "utf-8"); total.fixed++; }
        logProofEdits(file, applied.map(({ field, find, replace, reason, kind }) => ({ field, find, replace, reason, ...(kind === "spelling" ? { confirmed: "spelling" as const } : {}) })));
        for (const l of learnCorrections()) console.log(`[SecondLook] learned for good: ${l.wrong} → ${l.right}`);
      }
      if (lessons.length) { saveLessons(lessons); total.lessons += lessons.length; }
    }
    done();
  }
  return total;
}

if (require.main === module) {
  const args = process.argv.slice(2), at = args.indexOf("--files");
  import("./fightful-watcher").then(async (m) => {
    const r = await secondLook({ ask: (p) => m.queryGemini(p, true, 0.1, 4000), source: m.sourcePage, names: m.buildNamesGlossaryHint },
      { files: at === -1 ? undefined : args[at + 1].split(","), dryRun: args.includes("--dry-run") });
    console.log(r);
  }).catch(e => { console.error(e); process.exit(1); });
}
