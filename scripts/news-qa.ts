// ── News quality gate ─────────────────────────────────────────────────────
// Deterministic checks for defects that have actually reached the live site
// (see INCIDENTS.md). Used two ways:
//   1. By the watcher (processPost) on every generated article BEFORE it is
//      written, so a defective article is fixed or held instead of published.
//   2. As a CLI audit over content/news:  npx tsx scripts/news-qa.ts [--days N] [--json]
// Correction rules live in editorial/corrections.json, the same file the
// watcher applies and feeds to Gemini, so one edit there fixes all three.
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { collapseRepeatedNames } from "../lib/names.cjs";
import { findTanweenFa } from "../lib/tanween-fa.cjs";

export type Severity = "error" | "warning";
export interface QaIssue { code: string; severity: Severity; field: "title" | "body" | "tags"; message: string; excerpt: string }

const EDITORIAL_DIR = path.join(process.cwd(), "editorial");
export interface Correction { wrong: string; right: string; note?: string; regex?: boolean }
export function loadCorrections(): Correction[] {
  try {
    return JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "corrections.json"), "utf-8")).corrections || [];
  } catch {
    return [];
  }
}

const AR = "\\u0621-\\u064A";
const arBoundL = `(?<![${AR}])`;
const arBoundR = `(?![${AR}])`;
// A one-letter Arabic prefix (و/ف/ب/ل/ك) is part of the written word ("وكيفين أوينز",
// "بسماكداون"), so every rule also matches behind one and keeps it.
const PREFIX = "(و|ف|ب|ل|ك|وب|ول|فب|فل)?";
function correctionRegex(c: Correction): RegExp {
  const body = c.regex ? c.wrong : c.wrong.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(arBoundL + PREFIX + "(?:" + body + ")" + arBoundR, "g");
}

/** The source's HTML entities («&#8220;», «&amp;», «&quot;») turned into the real characters (INCIDENTS #600).
 *  Only quotes, apostrophes, dashes, ellipsis, ampersand and non-breaking space: «&lt;»/«&gt;» stay (they may be real markup). */
export function decodeHtmlEntities(text: string): string {
  const named: Record<string, string> = { amp: "&", quot: '"', apos: "'", nbsp: " ", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ndash: "–", mdash: "—", hellip: "…" };
  return String(text)
    .replace(/&#(\d{2,5});/g, (m, n) => (+n === 60 || +n === 62 ? m : String.fromCodePoint(+n)))
    .replace(/&#x([0-9a-f]{2,5});/gi, (m, n) => (parseInt(n, 16) === 60 || parseInt(n, 16) === 62 ? m : String.fromCodePoint(parseInt(n, 16))))
    .replace(/&(amp|quot|apos|nbsp|ldquo|rdquo|lsquo|rsquo|ndash|mdash|hellip);/g, (_m, n) => named[n]);
}

/**
 * Written number words 3–10 take the OPPOSITE gender of the counted noun's singular. Gemini keeps
 * writing «ستة سنوات» / «أربعة مواجهات» (feminine nouns, masculine number) — INCIDENTS #1125.
 * Only nouns whose gender is certain are converted. Idempotent.
 */
const NUMBER_WORD_FORMS: Array<[string, string]> = [ // [before a masculine noun, before a feminine noun]
  ["ثلاثة", "ثلاث"], ["أربعة", "أربع"], ["خمسة", "خمس"], ["ستة", "ست"], ["سبعة", "سبع"], ["ثمانية", "ثماني"], ["تسعة", "تسع"], ["عشرة", "عشر"],
];
const FEM_COUNTED = "سنوات|مرات|مباريات|مواجهات|بطولات|حلقات|جولات|ساعات|دقائق|لحظات|فقرات|نقاط|ليال|حركات|صفقات|مفاجآت|محاولات|هزائم|إصابات|عمليات|نسخ|قصص";
const MASC_COUNTED = "أيام|أشهر|أسابيع|أعوام|نزالات|ألقاب|عروض|أجزاء|أبطال|مصارعين|أسباب|أحداث|أهداف|مواسم|أشخاص|لاعبين|موهوبين|متسابقين|مشاركين|منافسين|مشجعين|رجال";
export function fixNumberGender(text: string): string {
  let out = text;
  for (const [masc, fem] of NUMBER_WORD_FORMS) {
    const pre = `(?<![${AR}])(و|ب|ل|ك|ف|وب|ول)?`;
    out = out
      .replace(new RegExp(`${pre}${masc}(\\s+(?:${FEM_COUNTED})(?![${AR}]))`, "g"), (_m, p = "", rest) => `${p}${fem}${rest}`)
      .replace(new RegExp(`${pre}${fem}(\\s+(?:${MASC_COUNTED})(?![${AR}]))`, "g"), (_m, p = "", rest) => `${p}${masc}${rest}`);
  }
  return out;
}

/**
 * «الشهرين الماضيين» / «أسبوعين» are dual nouns the dual_noun check blocks, and Gemini wrote them for
 * every rewrite of one story: Alexa Bliss «ill for the past two months» was refused 13 times in a row,
 * one Gemini request each (INCIDENTS #1207). Two months/weeks have an exact non-dual form — eight weeks,
 * fourteen days — so they are rewritten before the check instead of refused. «شهرين ونصف» is left alone
 * (no exact form). Idempotent.
 */
const DUAL_SPANS: Record<string, { count: string; plural: string; defCount: string }> = {
  "شهر": { count: "ثمانية أسابيع", plural: "الأسابيع", defCount: "الثمانية" },
  "أسبوع": { count: "أربعة عشر يوما", plural: "الأيام", defCount: "الأربعة عشر" },
  // «two days» came out as «أربعة وعشرين ساعة» (DDP story) because «يومين» is blocked: convert it instead
  "يوم": { count: "ثماني وأربعين ساعة", plural: "الساعات", defCount: "الثماني والأربعين" },
  // «بعد عامين تقريبا» refused the Lince Dorado story ten times (INCIDENTS #1701)
  "عام": { count: "أربعة وعشرين شهرا", plural: "الأشهر", defCount: "الأربعة والعشرين" },
  // «بعد مرور سنتين تماما» refused the same story again (INCIDENTS #1705)
  "سنت": { count: "أربعة وعشرين شهرا", plural: "الأشهر", defCount: "الأربعة والعشرين" },
};
const DUAL_SPAN_ADJ: Record<string, string> = {
  "الماضيتين": "الماضية", "الأخيرتين": "الأخيرة", "القادمتين": "القادمة", "المقبلتين": "المقبلة", "كاملتين": "كاملة",
  "الماضيين": "الماضية", "الماضيان": "الماضية", "الأخيرين": "الأخيرة", "الأخيران": "الأخيرة",
  "القادمين": "القادمة", "القادمان": "القادمة", "المقبلين": "المقبلة", "المقبلان": "المقبلة",
  "الأولين": "الأولى", "الأولان": "الأولى", "السابقين": "السابقة", "السابقان": "السابقة",
  "قادمين": "قادمة", "مقبلين": "مقبلة", "متتاليين": "متواصلة", "متتاليان": "متواصلة", "كاملين": "كاملة",
  "كاملان": "كاملة", "إضافيين": "إضافية", "آخرين": "أخرى", "فقط": "فقط",
};
export function fixTimeDuals(text: string): string {
  if (!text) return text;
  // «two days a week» counts days, it is not a span of time: Rhea Ripley's rehab «cut from three days to two»
  // went live as «من ثلاثة أيام إلى ثماني وأربعين ساعة أسبوعيا» (INCIDENTS #1600). After «N أيام … إلى» the
  // two days become «اثنين»; before «أسبوعيا/في الأسبوع/كل أسبوع» they become «اثنين من أيام الأسبوع».
  text = text
    .replace(new RegExp(`(أيام(?:\\s+(?:أسبوعيا|في الأسبوع|كل أسبوع))?\\s+(?:إلى|الى))\\s+يوم(?:ين|ان)(?![${AR}])`, "g"), "$1 اثنين")
    .replace(new RegExp(`(?<![${AR}])(و|ف|ب|ل)?يوم(?:ين|ان)\\s+(?:أسبوعيا|في الأسبوع|كل أسبوع|من كل أسبوع)(?![${AR}])`, "g"), (_m, pre = "") => `${pre}اثنين من أيام الأسبوع`);
  // «had surgery a couple of days ago» became «قبل ثماني وأربعين ساعة», an exact hour count nobody gave (INCIDENTS #1684).
  // With «فقط» or «من كذا» after it the two days are the news, so the exact form stays.
  text = text.replace(new RegExp(`(?<![${AR}])قبل (?:(?:نحو|حوالي) )?يومين(?=\\s*(?:[.،؛!؟\\n]|$))`, "g"), "قبل أيام قليلة");
  // «ليومين أو ثلاثة» became «لثماني وأربعين ساعة أو ثلاثة» (Ricky Morton, INCIDENTS #1939): a rough count of days stays rough.
  const span = "(?:يوم(?:ين|ان)|ثماني(?:ة)?\\s+وأربعين\\s+ساعة)";
  text = text
    .replace(new RegExp(`(?<![${AR}])(و|ف)?(ل|ب)?(?:(?:نحو|حوالي)\\s+)?${span}\\s+أو\\s+ثلاثة(?:\\s+أيام)?(?![${AR}])`, "g"), (_m, w = "", p = "") => `${w}${p}أيام قليلة`)
    .replace(new RegExp(`(?<![${AR}])((?:و|ف)?(?:ل|ب)?)(يوم|ليلة)\\s+أو\\s+(?:يوم|ليلت)(?:ين|ان)(?![${AR}])`, "g"), "$1$2 أو أكثر");
  // «five years, two months, and 13 days» became «خمس سنوات وثمانية أسابيع و13 يوما», another span (Nick Wayne, INCIDENTS #2035).
  text = text.replace(new RegExp(`(?<![${AR}])(?<!أكثر من )((?:و|ف)?(?:ل|ب)?)((?:ثلاث|أربع|خمس|ست|سبع|ثماني|تسع|عشر|\\d+) سنوات) و(?:شهرين|ثمانية أسابيع)(?: و(?:\\d+|[${AR}]+) (?:يوما|أيام))?(?![${AR}])`, "g"), "$1أكثر من $2");
  const adj = Object.keys(DUAL_SPAN_ADJ).join("|");
  // group 1: «لل» / «وال» / «بال»… (definite) or a bare joined letter; group 2: the unit; group 3: an adjective
  const re = new RegExp(`(?<![${AR}])((?:و|ف)?لل|(?:و|ف|ب|ك|وب|فب)?ال|(?:و|ف|ب|ل|ك|وب|ول|فب|فل)?)(شهر|أسبوع|يوم|سنت|(?<!مدير(?:ين|ون)?\\s+(?:ال)?)عام)(?:ين|ان)(?![${AR}])(?!\\s+(?:ونصف|\\d))(?:\\s+(${adj})(?![${AR}]))?`, "g");
  return text.replace(re, (m, pre: string, unit: string, a?: string) => {
    const f = DUAL_SPANS[unit];
    const tail = a ? ` ${DUAL_SPAN_ADJ[a]}` : "";
    if (pre.endsWith("لل")) return `${pre}${f.plural.slice(2)} ${f.defCount}${tail}`; // «للشهرين» → «للأسابيع»
    if (pre.endsWith("ال")) return `${pre}${f.plural.slice(2)} ${f.defCount}${tail}`; // «بالشهرين» → «بالأسابيع»
    if (a && a.startsWith("ال")) return m; // «شهرين الماضيين» without «ال» on the noun: unusual, leave it
    return `${pre}${f.count}${tail}`;
  });
}

/**
 * «طفلين صغيرين» (two young children) is a dual noun the dual_noun check blocks, and Gemini wrote it
 * for every rewrite of one story: Mercedes Moné's sister «left behind two young children» was refused
 * again and again, one Gemini request each (INCIDENTS #1234). Two people of a masculine-plural noun have
 * a plain non-dual form the site already uses — «اثنين من الأطفال» / «اثنان من الأطفال» — so the
 * indefinite dual is rewritten before the check. A definite dual («الطفلين») is left to the check.
 * Idempotent.
 */
const DUAL_PEOPLE: Record<string, string> = {
  "طفل": "الأطفال", "ابن": "الأبناء", "شقيق": "الأشقاء", "صديق": "الأصدقاء", "نجم": "النجوم", "ولد": "الأولاد",
  // «تسريح عضوين على الأقل» (Russo on The 946, INCIDENTS #1244)
  "عضو": "الأعضاء",
};
const DUAL_PEOPLE_ADJ: Record<string, string> = {
  "صغيرين": "الصغار", "صغيران": "الصغار", "كبيرين": "الكبار", "كبيران": "الكبار", "آخرين": "الآخرين", "آخران": "الآخرين",
  "إضافيين": "الإضافيين", "إضافيان": "الإضافيين",
};
export function fixCountDuals(text: string): string {
  if (!text) return text;
  const units = Object.keys(DUAL_PEOPLE).join("|");
  const adj = Object.keys(DUAL_PEOPLE_ADJ).join("|");
  const re = new RegExp(`(?<![${AR}])(و|ف|ب|ل|ك|وب|ول|فب|فل)?(${units})(ين|ان)(?![${AR}])(?:\\s+(${adj})(?![${AR}]))?`, "g");
  return text.replace(re, (_m, pre = "", unit: string, end: string, a?: string) =>
    `${pre}${end === "ان" && !pre ? "اثنان" : "اثنين"} من ${DUAL_PEOPLE[unit]}${a ? ` ${DUAL_PEOPLE_ADJ[a]}` : ""}`);
}

/**
 * The dual subjunctive of a result verb — «ليحسما السلسلة» (MCMG, Dynamite/Collision results of 11 November),
 * «ليتوجا رسميا»، «أن يخوضا» — passed every dual check: the lists named the past and present forms
 * only (فازا، يفوزان) and the subjunctive drops the «ن». 40 published stories had one (INCIDENTS #1251). A
 * masculine one has one plain plural form — «ليحسموا»، «أن يخوضوا» — so it is rewritten before the check; a
 * feminine one («لتحصلا») has no single right form and is blocked by dual_form. «يضمنا» is left out: it is
 * also «يضم» + «نا» («آمن بنا بما يكفي ليضمنا إلى صفوفه»). Idempotent.
 */
const SUBJ_DUAL_VERBS = "تواجه|تواجد|حسم|حقق|فوز|توج|حافظ|حتفظ|صبح|تأهل|واجه|عود|نتزع|ستعيد|نال|كمل|خطف|ثبت|حصل|خوض|نجح|تغلب|هزم|دافع|نضم|ظهر|شارك|قتنص|نتصر|خرج|حجز|عزل|تمكن|ستطيع|نفصل|فترق|تحالف|تعاون|عتذر|تصالح|شتبك|تشاجر|ناقش|وضح";
// «قبل أن ينفصلا في WrestleMania 37» (Alexa Bliss/Bray Wyatt story) — «نفصل|فترق|تحالف|تعاون» added in INCIDENTS #1558.
// «دون أن يتواجها» (Mr. Kennedy story, Gemini wrote it broken as «يتواها») — «تواجه» added in INCIDENTS #1359.
// «لن يتمكنا من اللحاق» (Destination X travel story) — «تمكن|ستطيع» added in INCIDENTS #1335; the feminine «لن تتمكنا» is blocked by dual_form.
// «ليقتنصا التثبيت ويخرجا بانتصار» (ROH TV 27 Aug, SmackDown 4 Sep) — «قتنص|نتصر|خرج|حجز|عزل» added in INCIDENTS #1272.
// «يبقيا/ينتهيا» are left to the dual_form check: their subject is often a thing («الصداقة والاحترام يجب أن تبقى»), where «يبقوا» is wrong too.
const WEAK_SUBJ_DUAL_VERBS = "حظ|لتق|نه|مض|سع|رتق|كتف";
export function fixSubjunctiveDuals(text: string): string {
  if (!text) return text;
  return text
    .replace(new RegExp(`(?<![${AR}])(ل|ف|و|ول|ك|لكي|كي)?ي(${SUBJ_DUAL_VERBS})ا(?![${AR}])`, "g"), (_m, pre = "", stem: string) => `${pre}ي${stem}وا`)
    // Weak (defective) verbs end in «ي» before the dual alif: «أن يحظيا بمشهد ختامي» (Raquel Rodriguez/Carlito
    // story, INCIDENTS #1271) → «أن يحظوا»; «يلتقيا/ينهيا/يمضيا/يسعيا/يرتقيا» likewise.
    .replace(new RegExp(`(?<![${AR}])(ل|ف|و|ول|ك|لكي|كي)?ي(${WEAK_SUBJ_DUAL_VERBS})يا(?![${AR}])`, "g"), (_m, pre = "", stem: string) => `${pre}ي${stem}وا`);
}

/** «لا يرى أن اتحاد TNA قادرا على الفوز» → «قادر»: what is said about the noun after «أن/إن» has no «ا». Only right after a pronoun or a
 *  company name, so «أن يكون قادرا» and «أنه لم يكن مستعدا» stay (INCIDENTS #1982). Idempotent. */
export function predicateOfAnna(text: string): string {
  return String(text || "").replace(new RegExp(`(?<![${AR}])([وف]?[لبك]?[أإ]ن(?:(?:ه|ها|هم|ني|نا)|\\s+(?:(?:اتحاد|شركة|فريق|عرض)\\s+)?[A-Z][A-Za-z]+(?:\\s+[A-Z][A-Za-z]+)?)\\s+(?:غير\\s+)?)(قادر|مستعد|جاهز|واثق|سعيد|مهتم|متحمس|ملتزم)ا(?![${AR}])`, "g"), "$1$2");
}

/** «لم تكن WWE وWCW يتنافسن على جماهير المصارعة»: a women's (or men's) plural about two companies → «لم تكن WWE تتنافس مع WCW على…»
 *  (INCIDENTS #1990). Only when the companies themselves are the subject: «نجوم WWE وAEW يتنافسون» stays. Idempotent. */
export function rivalPromotionsVerb(text: string): string {
  const promo = "(?:WWE|WWF|WCW|ECW|AEW|TNA|ROH|NJPW|AAA|CMLL|NWA|GCW|MLW)";
  return String(text || "").replace(new RegExp(`(?<=(?:^|[.،؛:\\n]\\s*|(?<![${AR}])[وف]?(?:كانت|تكن|تعد|أن|لأن|حيث|بينما|عندما|حين) ))(${promo}) و(${promo}) ([وف]?)(س?)[يت](تنافس|تصارع|تعاون|تواجه)(?:ن|ون|ان)(?![${AR}])`, "g"), "$1 $3$4ت$5 مع $2");
}

/** «ظهر فيها حذاءه وكرسي تركهن داخل الحلبة» (Shawn Spears, INCIDENTS #1990): what appears is the subject («حذاؤه»), and two things
 *  left behind take «ها», never a people's pronoun. Idempotent. */
export function thingsLeftBehind(text: string): string {
  return String(text || "")
    .replace(new RegExp(`(?<![${AR}])([وف]?(?:ي|ت)?ظهرت?(?: (?:فيها|فيه))?) حذاءه(?![${AR}])`, "g"), "$1 حذاؤه")
    .replace(new RegExp(`(?<![${AR}])((?:حذا[ءؤئ]|كرسي|قفاز|قناع|قميص)[${AR}]* و(?:حذا[ءؤئ]|كرسي|قفاز|قناع|قميص)[${AR}]* )ترك(?:هن|هم|هما)(?![${AR}])`, "g"), "$1تركها");
}

/** «لم يظهر في أي نزال متلفز منذ يوليو 2027» on 30 December 2026: the source's own slip (INCIDENTS #1990). Nothing has lasted «since» a
 *  month that hasn't come: the impossible year is dropped. */
export function sinceIsNeverAhead(text: string, now: Date = new Date()): string {
  const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  return String(text || "").replace(new RegExp(`(?<![${AR}])(منذ (?:شهر )?(${months.join("|")}))(?: من)?(?: عام)? (20\\d\\d)(?!\\d)`, "g"), (m, kept: string, month: string, year: string) =>
    +year * 12 + months.indexOf(month) > now.getUTCFullYear() * 12 + now.getUTCMonth() ? kept : m);
}

/** «إلى جانب نشرت WWE قائمة» → «إلى جانب نشر WWE قائمة»: a preposition takes the noun, never the past verb. «فيما بعد نشرت» and
 *  «من قبل أعلنت» are adverbs and stay (INCIDENTS #1989). Idempotent. */
const VERB_NOUNS: Record<string, string> = { "نشرت": "نشر", "أعلنت": "إعلان", "كشفت": "كشف", "أكدت": "تأكيد", "قدمت": "تقديم" };
export function nounAfterPreposition(text: string): string {
  return String(text || "").replace(new RegExp(`(?<![${AR}])(?<!(?:فيما|من|ما)\\s)([وف]?(?:إلى\\s+جانب|بعد|عقب|قبل|رغم|بسبب)\\s+)(${Object.keys(VERB_NOUNS).join("|")})(?=\\s+(?:(?:اتحاد|شركة)\\s+)?[A-Z])`, "g"), (_m, pre: string, verb: string) => pre + VERB_NOUNS[verb]);
}

/** The repair of a dual verb wrote both names a second time: «وذهب أوينز وأوستن إلى دالاس قبل العرض واتفق أوينز وأوستن على…» →
 *  «واتفقوا على…» (INCIDENTS #1987). Only the same pair, in the same sentence, after a verb people do. Idempotent. */
export function repeatedPairToPlural(text: string): string {
  return String(text || "").replace(new RegExp(`((?<![${AR}])([${AR}]{3,}\\s+و[${AR}]{3,})(?![${AR}])[^.،؛\\n«»"]{0,120}?\\sو)(اتفق|ذهب|قرر|توجه|تحدث|ناقش|عمل|بدأ|عاد|خرج|دخل|وصل|شارك|تبادل|حقق|واصل)\\s+\\2(?![${AR}])`, "g"), "$1$3وا");
}

/** Any other verb after its particle: «لم ينسجما»، «ليهاجما زيلا فاتو»، «ليقدما أداء» — seven stories in a month had one the lists did
 *  not know (INCIDENTS #1980). Run after corrections.json, whose own rules go first. Names («أن يوشيدا»، «كي تاكيشيتا») start يو/يا or are
 *  in the glossary; «ليغريكا» ends in «ك». Women's sentences are womenSubjunctiveDuals' work, just before it. Idempotent. */
export function anySubjunctiveDual(text: string): string {
  return String(text || "")
    .replace(new RegExp(`(?<![${AR}])((?:[وف]?(?:لم|لن|أن|كي|لكي)\\s+|[وف]?ل))(ي(?:واصل|وافق|(?![وايء])[${AR}]{2,}[بثجحخدذرزسشصضطظعغفقلم]))ا(?![${AR}])`, "g"), (m, pre: string, verb: string) =>
      dualSkip().has(`${verb}ا`) || dualSkip().has(`ل${verb}ا`) ? m : `${pre}${verb}وا`);
}

/**
 * Duals about people with one plain plural: «زيلا فاتو وكيلاني جوردان يفوزان» → «يفوزون», «رفع سينا يديهما» → «أيديهم»,
 * «بطلا العالم للفرق» → «أبطال العالم للفرق». They refused the John Cena Classic results in every rewrite (INCIDENTS #1671).
 * Only verbs whose subject is a person; the rest is left to the dual_form check. Idempotent.
 */
const PEOPLE_DUAL_VERBS = "فوز|هزم|تغلب|حتفظ|تأهل|واجه|تواجه|خوض|شارك|دافع|حتفل|نتظر|ستعد|تعاون|تنافس|تحالف|تزوج|علن|دخل|خسر|نتصر|صارع|شاهد";
// «يذكر أن النجوم اعتزلا المصارعة» (Cena/Tanahashi, INCIDENTS #1704): the noun was made plural and its verb stayed dual.
const PEOPLE_PAST_DUALS = "اعتزل|اجتمع|التق|فاز|خسر|شارك|ظهر|واجه|تواجه|دخل|خرج|غادر|أعلن|أكد|حقق|قدم|وصل|حصل|انضم|تنافس|تصافح|تحدث|احتفل";
// Verbs only people do, «مات وجيف هاردي سيبقيان مع TNA» / «سيستمران»: refused one story again and again (INCIDENTS #1713).
const PEOPLE_DUAL_VERBS_MORE = "ستمر|واصل|نضم|غادر|رحل|تحدث|تصارع|تقاتل|تدرب|جتمع|نفصل|حضر|عتقد|عتبر|ستحق|متلك|حاول|ساعد|لعب|عمل|وافق|رفض|طالب|قرر|ظهر|عود|عرف|تصدر|ترأس|ختتم|تبادل|تمتع";
// «سيختتمان مسيرتهم»، «يتبادلان قبلة» — «ختتم|تبادل» refused the Hardys story six times and Rollins/Lynch six (INCIDENTS #1888).
// «يتعرضان/يتسببان» refused the D-Von Dudley story four times (INCIDENTS #1764).
const PEOPLE_DUAL_VERBS_STORY = "تعرض|تسبب";
// «النجوم يتمتعان بصلابة», «سينهيان مسيرتهم» refused the JBL stories 6 and 8 times (INCIDENTS #1889).
const PEOPLE_DUAL_VERBS_WEAK = "بق|سع|لتق|كتف|نه";
// Feminine duals of verbs only people do; «تكشفان/تؤكدان» can have things as their subject and stay with the check.
// «شارلوت فلير وتايتوم باكسلي ستدافعان عن اللقب» refused the SmackDown title-bout story in every try (INCIDENTS #1730).
const WOMEN_DUAL_VERBS = "تعامل|سافر|نسق|تحدث|تقاسم|تدرب|تصارع|تنافس|تعاون|ضحك|مزح|صارع|دافع|حتفظ|هزم|تأهل|حتفل|ستعد|تواجه";
// «الأسطورتين مات هاردي وجيف هاردي»: the two names say it already; with no name after it the noun takes its plural (INCIDENTS #1730).
const DUAL_PEOPLE_NOUNS: Record<string, string> = { "أسطورت": "أساطير", "بطلت": "بطلات", "بطل": "أبطال", "مصارعت": "مصارعات", "مصارع": "مصارعين" };
function fixDualPeopleNouns(text: string): string {
  if (!/(?:أسطورت|بطلت?|مصارعت?)(?:ين|ان)/.test(text)) return text;
  noWawRe();
  return text.replace(new RegExp(`(?<![${AR}])([وفبك]?ال|[وف]?لل)(أسطورت|بطلت|بطل|مصارعت|مصارع)(ين|ان)(?![${AR}])(?!\\s+[${AR}]+(?:ين|ان)(?![${AR}]))(\\s+(?=((?:[${AR}]+\\s+){0,2}[${AR}]+)\\s+و[${AR}]))?`, "g"),
    (_m, pre: string, noun: string, end: string, gap = "", name = "") =>
      name && ALL_AR_NAMES.includes(name) ? (pre.endsWith("لل") ? pre.slice(0, -1) : pre.slice(0, -2)) : `${pre}${noun === "مصارع" && end === "ان" ? "مصارعون" : DUAL_PEOPLE_NOUNS[noun]}${gap}`);
}
// «حيث تبادلتا السيطرة… قبل أن تتعرضا لهجوم» (Aminata/Thunder Rosa story) and «قد انتزعتا/استعادتا اللقب، ليضعتا حدا»:
// women's duals the dual_form check doesn't know went live (INCIDENTS #1743). Only verbs people do. Idempotent.
const WOMEN_PAST_DUALS = "تبادل|انتزع|احتفظ|دافع|تحدث|تنافس|هزم|تصافح|تواجه|واجه|شارك|غادر|ترك|تعرض|تجاوز|تغلب|حقق|خسر|دخل|وصل|حصل";
const WOMEN_SUBJ_DUALS = "تعرض|تجاوز|تمكن|تواجه|واجه|دافع|حتفظ|هزم|تأهل|تغلب|حقق|خسر|تنافس";
export function fixWomenDuals(text: string): string {
  if (!text) return text;
  return text
    .replace(new RegExp(`(?<![${AR}])([وف]?)(${WOMEN_PAST_DUALS})تا(?![${AR}])`, "g"), "$1$2ن")
    .replace(new RegExp(`(?<![${AR}])([وف]?)استعادتا(?![${AR}])`, "g"), "$1استعدن")
    .replace(new RegExp(`(?<![${AR}])([وف]?ل)(?:يضعتا|تضعا)(?![${AR}])`, "g"), "$1يضعن")
    .replace(new RegExp(`(?<=(?<![${AR}])(?:أن|لن|لم|كي|لكي|حتى)\\s)ت(${WOMEN_SUBJ_DUALS})ا(?![${AR}])`, "g"), "ي$1ن");
}

export function fixPeopleDuals(text: string): string {
  if (!text) return text;
  return fixDualPeopleNouns(fixWomenDuals(text))
    // «تحدثت بطلتا AEW العالمي للفرق للسيدات», «حاملتا لقب AEW»: the tag champions by their title, refused the Statlander/Cameron
    // story ten times (INCIDENTS #1764). «بطلات AEW العالمي» would not agree, so the world title keeps the glossary's «حاملات لقب».
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)بطلت[اي]\\s+(?=(?:WWE|AEW|TNA|ROH|NXT|NJPW|MLW|GCW|AAA|CMLL|STARDOM)\\s+العالمية?(?![${AR}]))`, "g"), "$1حاملات لقب ")
    .replace(/(?<=حاملات لقب [A-Z]+ )العالمية(?=\s+للفرق)/g, "العالمي")
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)بطلت[اي](?=\\s+(?:(?:WWE|AEW|TNA|ROH|NXT|NJPW|MLW|GCW|AAA|CMLL|STARDOM)(?![A-Za-z])|العالم(?![${AR}])|الفرق(?![${AR}])))`, "g"), "$1بطلات")
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)حاملت[اي](?=\\s+(?:ال)?(?:لقب|ألقاب|بطولة)(?![${AR}]))`, "g"), "$1حاملات")
    // «لما إذا كانتا ستدخلان ملعب…»
    .replace(new RegExp(`(?<![${AR}])([وف]?)كانتا\\s+(س?)ت([${AR}]{3,})ان(?![${AR}])`, "g"), "$1كن $2ي$3ن")
    // «حيث شاهدا إيه جيه ستايلز», «حيث أكدا أن»
    .replace(new RegExp(`(?<=(?<![${AR}])(?:حيث|عندما|بعدما)\\s+)(شاهد|${PEOPLE_PAST_DUALS.replace("دخل|", "")})ا(?=\\s)`, "g"), "$1وا")
    // «لكن كايل فليتشر وMJF فشلا في حساب المسافة», «في عرض AEW Worlds End: فشلا في…» (INCIDENTS #1973); «يعد فشلا في» is the noun and stays
    .replace(new RegExp(`(?<=:\\s+["«]?|(?<![${AR}])و(?:[A-Z][A-Za-z.]*|ام جيه اف)\\s+)فشلا(?=\\s+في(?![${AR}]))`, "g"), "فشلوا")
    // «رين يوشينوووتومي تشان»: two names glued over the «و» between them (INCIDENTS #1730)
    .replace(new RegExp(`(?<![${AR}])((?!و)[${AR}][${AR}]+و)وو(?=(?!و)[${AR}]{2})`, "g"), "$1 و")
    // «فريق ذا هارديز يتصدران عرض…»: one team, one verb (INCIDENTS #1730)
    .replace(new RegExp(`((?:^|\\n)(?:فريق|ثنائي)\\s+(?:[${AR}]+\\s+){1,3}?س?ي)(${PEOPLE_DUAL_VERBS}|${PEOPLE_DUAL_VERBS_MORE})ان(?![${AR}])`, "g"), "$1$2")
    // «وبينما غادر النجمان حاملين اللقب», «تحدثت النجمتان عن… حيث تسافران معا» (INCIDENTS #1724). A dual word right after it is left to the check.
    .replace(new RegExp(`(?<![${AR}])([وفبك]?ال)نجم(تان|ان)(?![${AR}])(?!\\s+[${AR}]+ان(?![${AR}]))`, "g"), (_m, pre: string, end: string) => `${pre}${end === "ان" ? "نجوم" : "نجمات"}`)
    .replace(new RegExp(`(?<![${AR}])([وف]?س?)ت(${WOMEN_DUAL_VERBS})[اآ]ن(?![${AR}])`, "g"), "$1ي$2ن")
    // «أضافت النجمات أنهما تتشاركان طريقة تفكير»، «يتعاملان»، «غادر النجوم بلقبهم الجديدين»، «أوضحت كاميرون…، معربتان عن»،
    // «أخذ أحدهم الحزام بينما أمسك الآخر بقميصه» (INCIDENTS #1725)
    .replace(new RegExp(`(?<=(?<![${AR}])النجمات\\s+)([أإ])نهما\\s+تتشاركان(?![${AR}])`, "g"), "$1نهن يتشاركن")
    .replace(new RegExp(`(?<![${AR}])([وف]?س?)يتعاملان(?![${AR}])`, "g"), "$1يتعاملون")
    .replace(new RegExp(`(?<![${AR}])([وفبل]?لقبهم)\\s+الجديد(?:ين|ان)(?![${AR}])`, "g"), "$1 الجديد")
    .replace(new RegExp(`(?<![${AR}])(و)?معرب(?:تان|تين|ان)\\s+عن(?![${AR}])`, "g"), "$1مع التعبير عن")
    .replace(new RegExp(`(?<![${AR}])أحدهم(\\s[^.،\\n]{1,30}\\sبينما\\s+[${AR}]+\\s+)الآخر(?=\\s+[بعفلإ])`, "g"), "واحد منهم$1واحد آخر")
    // «كلا الرجلين قدم أداء استثنائيا…، واتخذا القرارات الصحيحة» went live (D-Von Dudley on Copeland, INCIDENTS #1993)
    .replace(new RegExp(`(?<![${AR}])([وف]?)(اعتزل|اتخذ|اختار|اتفق|اجتمع|انضم|اشترك|انتقل|استمر|ابتعد|اعترف|انفصل|اتحد|استعد|اقترب|احتفل|اكتشف|استخدم|افترق)ا(?![${AR}])`, "g"), "$1$2وا")
    .replace(new RegExp(`(?<![${AR}])((?:[وف]?ال|[وف])?(?:نجوم|مصارعون|مصارعين|أبطال|أساطير)\\s+(?:قد\\s+)?)(${PEOPLE_PAST_DUALS})(?:ي)?ا(?![${AR}])`, "g"), "$1$2وا")
    // «وكان نايت وبيلي قد تواجها مؤخرا» refused the TNT title story (INCIDENTS #1742)
    .replace(new RegExp(`((?<![${AR}])[وف]?كان\\s+(?:[${AR}]+\\s+){1,3}و[${AR}]+\\s+(?:[${AR}]+\\s+){0,2}قد\\s+)(${PEOPLE_PAST_DUALS})(?:ي)?ا(?![${AR}])`, "g"), "$1$2وا")
    .replace(new RegExp(`(?<![${AR}])([وف]?س?)ي(${PEOPLE_DUAL_VERBS})ان(?![${AR}])`, "g"), "$1ي$2ون")
    .replace(new RegExp(`(?<![${AR}])([وف]?س?)ي(${PEOPLE_DUAL_VERBS_MORE}|${PEOPLE_DUAL_VERBS_STORY})ان(?![${AR}])`, "g"), "$1ي$2ون")
    .replace(new RegExp(`(?<![${AR}])([وف]?س?)ي(${PEOPLE_DUAL_VERBS_WEAK})يان(?![${AR}])`, "g"), "$1ي$2ون")
    .replace(new RegExp(`(?<![${AR}])([وفب]|وب)?يديهما(?![${AR}])`, "g"), (_m, pre = "") => `${pre}أيديهم`)
    .replace(new RegExp(`(?<![${AR}])([وفبل])?بطل[اي]\\s+(العالم\\s+للفرق|الفرق)(?![${AR}])`, "g"), (_m, pre = "", of: string) => `${pre}أبطال ${of}`);
}

/**
 * Duals with one plain rewording that refused the same stories again and again (INCIDENTS #1701): «نزال من جولتين من
 * أصل ثلاث» (2/3 falls), «عبر منصتي ESPN Unlimited وDisney+», «في ليلتين بمدينة…», «لم تطأ قدماها», «في عرضين بمدينة…».
 * A noun followed by a dual adjective is left to the dual_noun check. Idempotent.
 * «إضافة نزالين على بطولتي TNT وTBS» and Vaquer's one-word reply «"كلاهما"» refused three stories 7–8 times (INCIDENTS #1705).
 */
export function fixPlainDuals(text: string): string {
  if (!text) return text;
  const noDualAfter = `(?![${AR}])(?!\\s+[${AR}]+(?:ين|ان)(?![${AR}]))`;
  // «سوى ثلاث مواجهات فقط، انتهت اثنتان منها بتغيير»: the model's repair only swapped one dual for another («مواجهتان منها»)
  // and refused the NJPW STRONG title story in every try (INCIDENTS #1995). Two of three are most of them.
  text = text.replace(new RegExp(`((?<![${AR}])[وفبل]?ثلاث(?:ة)?\\s+(?:مواجهات|مباريات|نزالات)(?![${AR}])[^.\\n]{0,80}?[${AR}]\\S*\\s+)(?:اثنتان|اثنان|مواجهتان|مباراتان|نزالان)\\s+منها(?![${AR}])`, "g"), "$1معظمها");
  // «إقامة مواجهتين جديدتين» was refused, and its repair went live as «إقامة 2 من المواجهات الجديدة» (Collision card, INCIDENTS #2039)
  text = text
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)(مواجه|مبارا|نزال)ت?ين\\s+(جديد|قوي|مهم|كبير|مميز|فردي|حاسم|إضافي|مختلف|مرتقب|منفصل|رئيسي|ناري|مثير)ت?ين${noDualAfter}`, "g"),
      (_m, pre: string, n: string, adj: string) => `${pre}${n === "مواجه" ? "مواجهات" : n === "مبارا" ? "مباريات" : "نزالات"} ${adj}ة`)
    .replace(new RegExp(`(?<![\\d.,٫/:-]|[${AR}])2\\s+من\\s+ال(مواجهات|مباريات|نزالات|عروض|بطولات|ألقاب)\\s+ال([${AR}]+ة)(?![${AR}])`, "g"), "$1 $2")
    .replace(new RegExp(`(?<![\\d.,٫/:-]|[${AR}])2\\s+من\\s+(?=ال(?:مواجهات|مباريات|نزالات|عروض|بطولات|ألقاب)(?![${AR}]))`, "g"), "اثنين من ");
  return text
    // «عرض X وY التمهيديان لعرض Worlds End»، «أقيم العرضان متتاليين»، «حقق العرضان أعلى أرقام لهما»: refused the joint
    // Dynamite/Collision ratings report in every try for 16 hours (INCIDENTS #1848)
    .replace(new RegExp(`(?<=[A-Za-z]\\s)(?:(?:التمهيديان|التمهيديين)\\s+لعرض|(?:اللذان|اللذين)\\s+سبقا\\s+عرض)(?![${AR}])`, "g"), "قبل عرض")
    .replace(new RegExp(`(?<![${AR}])([وف]?)(أقيم|بث)\\s+العرضان\\s+(?:متتاليين|متتاليان)(?![${AR}])`, "g"), "$1$2ت العروض متتالية")
    .replace(new RegExp(`(?<![${AR}])([وف]?(?:حقق|سجل|شهد|ليحقق|ليسجل|يحقق|يسجل))\\s+العرضان((?:\\s+(?!لهما|لهم)[${AR}]+){0,3}?)\\s+(?:(?:لهما|لهم)|(مستويات|أرقام|نسب)(?:هما|هم))(?![${AR}])`, "g"),
      (_m, verb: string, mid: string, noun?: string) => `${verb} كل عرض${mid} ${noun ? `${noun}ه` : "له"}`)
    .replace(new RegExp(`(?<![${AR}])([وف]?(?:حقق|سجل|شهد|ليحقق|ليسجل|يحقق|يسجل))\\s+العرضان${noDualAfter}`, "g"), "$1 كل عرض")
    // «في آخر عرضين لعام 2026», «بتسجيل عرضين في ليلة واحدة» refused the Raw start-time story in every try (INCIDENTS #1748)
    .replace(new RegExp(`(?<![${AR}])([وفبل]?آخر)\\s+(?:(عرضين)|حلقتين)\\s+(?:(?:من|في|ل)\\s*)?(?=(?:عام|سنة)\\s)`, "g"), (_m, pre: string, show?: string) => `${pre} ${show ? "عروض" : "حلقات"} `)
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)(?:ال)(عرض|حلقت)ين\\s+(الأخير|القادم|المقبل)ت?ين(?![${AR}])`, "g"), (_m, pre: string, n: string, adj: string) => `${pre === "ل" ? "لل" : pre + "ال"}${n === "عرض" ? "عروض" : "حلقات"} ${adj}ة`)
    .replace(new RegExp(`(?<![${AR}])([وفبل]?آخر)\\s+(?:(عرضين)|حلقتين)${noDualAfter}`, "g"), (_m, pre: string, show?: string) => `${pre} ${show ? "عروض" : "حلقات"}`)
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)كلا\\s+العرضين${noDualAfter}`, "g"), "$1كل عرض")
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)كلتا\\s+(?:الليلتين|(الحلقتين))${noDualAfter}`, "g"), (_m, pre: string, ep?: string) => `${pre}كل ${ep ? "حلقة" : "ليلة"}`)
    .replace(new RegExp(`(?<![${AR}])(?<!(?<![${AR}])(?:في|خلال|على مدار|بعد|قبل|ضمن)\\s)([وفبل]?)(?:(عرضين)|حلقتين)${noDualAfter}`, "g"), (_m, pre: string, show?: string) => `${pre}أكثر من ${show ? "عرض" : "حلقة"}`)
    // «شهد عرضا AEW Dynamite وAEW Collision اللذان أقيما»، «بين الصديقين السابقين كيفن نايت و…»، «بين النجمتين، قدمت كل منهم»
    // refused the joint Dynamite/Collision results and the Aminata story in every try (INCIDENTS #1738)
    .replace(/(?<![\u0621-\u064A])([وفبل]?)عرض[اي]\s+(?=(?:WWE|AEW|TNA|ROH|NXT|NJPW|MLW|GCW)(?![A-Za-z])[^.،\n]{0,40}?\sو\s*[A-Z])/g, "$1عرض ")
    .replace(/(?<=[A-Za-z]\s)(?:اللذان|اللذين)\s+أقيما(?![\u0621-\u064A])/g, "الذي أقيم")
    .replace(new RegExp(`(?<![${AR}])([وف]?بين\\s+)(?:الصديقين|الصديقتين|الزميلين|الزميلتين|الغريمين|الخصمين|الشريكين)(?:\\s+(?:السابقين|السابقتين|القديمين|القديمتين|اللدودين))?\\s+(?=(?!ال)[${AR}]+(?:\\s+(?!و)[${AR}]+){0,2}\\s+و)`, "g"), "$1")
    .replace(new RegExp(`(?<![${AR}])(بين\\s+)(?:النجمتين|(المصارعتين))(?=[.،؛]|\\s+في\\s)`, "g"), (_m, pre: string, w?: string) => `${pre}${w ? "المصارعات" : "النجمات"}`)
    // «إبراز تاريخ الفريقين», «كلا الفريقين», «الخلاف بين الفريقين»: the Dynamite review's next refusal (INCIDENTS #1744)
    .replace(new RegExp(`(?<![${AR}])([وفبل]?(?:تاريخ|مسيرة|أداء|قدرات|مهارات|خبرة))\\s+الفريقين${noDualAfter}`, "g"), "$1 كل فريق")
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)كل(?:ا|ي)\\s+الفريقين${noDualAfter}`, "g"), "$1كل فريق")
    .replace(new RegExp(`(?<![${AR}])([وف]?بين\\s+)الفريقين${noDualAfter}`, "g"), "$1الفرق")
    // «فريق ديفاين دومينيون، اللتين تركتاهم ممددتين على الحلبة»: the Aminata story's next refusal (INCIDENTS #1742)
    .replace(new RegExp(`(?<![${AR}])اللت(?:ين|ان)\\s+تركتا(?:هما|هم|هن)\\s+ممددتين(?![${AR}])`, "g"), "اللواتي تركنهن ممددات")
    .replace(new RegExp(`(?<![${AR}])(بين\\s+)النجمين(?=[.،؛]|\\s+في\\s)`, "g"), "$1النجوم")
    .replace(new RegExp(`(النجمات،?\\s+(?:حيث\\s+)?[${AR}]+ت\\s+كل\\s+)منهم(?![${AR}])`, "g"), "$1منهن")
    .replace(/(?:(?<=(?:نزال|نزالا|نزالات|مواجهة|مباراة)\s)(?:من\s+|على\s+|بنظام\s+)?|بنظام\s+)(?:جولتين|سقطتين)\s+من\s+(?:أصل\s+)?(?:ثلاثة?|3)(?:\s+(?:جولات|سقطات))?(?![\u0621-\u064A])/g, "بنظام 2 من 3 سقطات")
    .replace(/(?<![\u0621-\u064A])([وفبل])?منصتي\s+([A-Z][A-Za-z0-9+.]*(?:\s+[A-Z][A-Za-z0-9+.]*){0,2})\s+و\s*([A-Z])/g, (_m, pre = "", a: string, b: string) => `${pre}منصة ${a} ومنصة ${b}`)
    .replace(new RegExp(`(?<![${AR}])(و)?(?:في|خلال|عبر|طوال|طيلة|لمدة|على مدار|على مدى|على امتداد)\\s+ليلتين${noDualAfter}`, "g"), (_m, pre = "") => `${pre}على مدار أكثر من ليلة`)
    // «تسجيل علامتين تجاريتين جديدتين», «إضافة مواجهتين على الألقاب» refused their stories in every try (INCIDENTS #1724)
    .replace(new RegExp(`(?<![${AR}])([وفبل])?علامتين\\s+تجاريتين(?:(\\s+(?!اثن)[${AR}]{3,})تين)?${noDualAfter}`, "g"), (_m, pre = "", kind = "") => `${pre}علامات تجارية${kind ? `${kind}ة` : ""}`)
    .replace(new RegExp(`(?<![${AR}])([وفبل])?مواجهتين${noDualAfter}`, "g"), (_m, pre = "") => `${pre}أكثر من مواجهة`)
    .replace(new RegExp(`(?<![${AR}])([وفبك]?ال|[وف]?لل)عرضين${noDualAfter}`, "g"), "$1عروض")
    .replace(new RegExp(`(?<=(?<![${AR}])تطأ\\s)قدما(ه|ها)(?![${AR}])`, "g"), "قدم$1")
    .replace(new RegExp(`(?<![${AR}])(في|خلال|على مدار|بعد|قبل|ضمن)\\s+عرضين${noDualAfter}`, "g"), "$1 اثنين من العروض")
    .replace(new RegExp(`(?<![${AR}])([وفبل])?نزالين${noDualAfter}`, "g"), (_m, pre = "") => `${pre}اثنين من النزالات`)
    // «ليصبح سجله في الملاكمة انتصارين دون أي هزيمة» refused the Jake Paul knockout story (INCIDENTS #1864)
    .replace(new RegExp(`(?<![${AR}])([وفبل])?(?:انتصارين|فوزين)${noDualAfter}`, "g"), (_m, pre = "") => `${pre}اثنين من الانتصارات`)
    // «ورغم تعرضه لهزيمتين في عروض المصارعة المستقلة» refused the Danhausen streak story five times (INCIDENTS #1894)
    .replace(new RegExp(`(?<![${AR}])([وفب]?)(ل)?هزيمتين${noDualAfter}`, "g"), (_m, pre: string, to?: string) => `${pre}${to ? "للخسارة" : "الخسارة"} مرتين`)
    // «تاركا خلفه زوجته وابنيهما» refused the Brodie Lee anniversary story in every try (INCIDENTS #1900). «أولاد/إخوة/بنات» keep one
    // spelling in every case, unlike «أبناؤه/أبناءه/أبنائه»; «ولديه» stays out, it is also «and he has»
    .replace(new RegExp(`(?<![${AR}])([وف]?[بلك]?)(ابني|طفلي|ابنتي|طفلتي|شقيقي|أخوي|شقيقتي)(هما|هم|ها|ه)${noDualAfter}`, "g"),
      (_m, pre: string, noun: string, of: string) => pre + (/^(?:ابني|طفلي)$/.test(noun) ? "أولاد" : /^(?:ابنتي|طفلتي)$/.test(noun) ? "بنات" : noun === "شقيقتي" ? "شقيقات" : "إخوت") + (of === "هما" ? "هم" : of))
    // «بين عامي 1995 و1998», «شهري أكتوبر ونوفمبر» refused the Bischoff story three times (INCIDENTS #1900)
    .replace(/(?<![\u0621-\u064A])([وفبل]?)عامي\s+(\d{4})\s+و\s*(?=\d{4}(?!\d))/g, "$1عام $2 وعام ")
    .replace(/(?<![\u0621-\u064A])([وفبل]?)شهري\s+(يناير|فبراير|مارس|أبريل|إبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)\s+و(?=(?:يناير|فبراير|مارس|أبريل|إبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)(?![\u0621-\u064A]))/g, "$1شهر $2 وشهر ")
    .replace(/(?<![\u0621-\u064A])([وفبل])?بطولتي\s+([A-Z][A-Za-z0-9+.]*(?:\s+[A-Z][A-Za-z0-9+.]*){0,2})\s+و\s*([A-Z])/g, (_m, pre = "", a: string, b: string) => `${pre}بطولة ${a} وبطولة ${b}`)
    // «إلى المصارعتين لاهيدرا وفلامر» → «إلى لاهيدرا وفلامر»، and things that «تعكسان» take the singular «تعكس» (INCIDENTS #1708)
    .replace(new RegExp(`(?<![${AR}])([وفبك]?ال|[وف]?لل)(?:مصارعتين|مصارعتان|نجمتين|نجمتان)\\s+(?=(?!ال)[${AR}]+(?:\\s+(?!و)[${AR}]+){0,2}\\s+و(?!ال)[${AR}]{2})`, "g"), (_m, pre: string) => pre.endsWith("لل") ? pre.slice(0, -1) : pre.slice(0, -2))
    .replace(new RegExp(`(?<![${AR}])([وف]?س?ت)(عكس|تضمن|شمل|مثل|تناول|منح|وفر|شكل|تيح)ان(?![${AR}])`, "g"), "$1$2")
    // «كان الطرفان دائما يتبادلان الاحترام», «بتسجيل حلقتين مزدوجتين في تلك الليلتين»: refused the Shelley and Raw stories (INCIDENTS #1753)
    .replace(new RegExp(`(?<![${AR}])([وف]?)كان\\s+(?:الطرفان|الفريقان)(\\s+دائما)?\\s+يتبادل(?:ان|ون)\\s+الاحترام(?![${AR}])`, "g"), (_m, pre: string, always = "") => `${pre}كان الاحترام متبادلا${always} بين الفرق`)
    .replace(new RegExp(`(?<![${AR}])([وفبل]?)تسجيل\\s+(?:حلقتين|عرضين)\\s+مزدوجتين(?![${AR}])|(?<![${AR}])([وفبل]?)تسجيل\\s+عرضين\\s+مزدوجين(?![${AR}])`, "g"), (_m, a = "", b = "") => `${a || b}تسجيل عروض مزدوجة`)
    .replace(new RegExp(`(?<![${AR}])([وف]?في)\\s+(?:تلك|هاتين)\\s+الليلتين${noDualAfter}`, "g"), "$1 كل ليلة")
    // The copy editor's own repairs of a dual: «اللذين قدما فرصا» → «حيث وفرا فرصا» (a dual again), and «سينافسان» → the two names
    // written a second time in one sentence (INCIDENTS #1755)
    .replace(new RegExp(`(?<![${AR}])حيث\\s+(?:وفرا|قدما)\\s+(?=فرص)`, "g"), "مما وفر ")
    .replace(new RegExp(`((?<![${AR}])[وف]?يستعد\\s+)([${AR}]+(?:\\s+[${AR}]+){0,2}\\s+و[${AR}]+(?:\\s+[${AR}]+){0,2})(\\s+ل[^.\\n]{3,120}?،\\s+حيث\\s+س?)ي(نافس|واجه)\\s+\\2(?![${AR}])`, "g"), "$1$2$3ي$4ون")
    // «"كلتاهما"»: the copy editor broke it into «كتاهما» and it went live as «"كتاهم"» (INCIDENTS #1710)
    .replace(new RegExp(`(?<![${AR}])([وف]?)(?:كتاهما?|كلتاهم)(?![${AR}])`, "g"), "$1كلتاهما")
    .replace(/(["«“])كلتاهما(?=[.!]?["»”])/g, "$1كل منهن")
    .replace(/(["«“])كلاهما(?=[.!]?["»”])/g, "$1كلهم")
    .replace(new RegExp(`((?:^|[.،؛\\n])\\s*(?:حيث\\s+)?[وف]?|(?<![${AR}])[وف])كلاهما(?![${AR}])`, "g"), "$1كل منهم")
    // «بانك ورولينز كانا يتشاجران … وتحولا فجأة إلى أصدقاء», «الثنائي أعلنا», «في مبنيين منفصلين», «كلا المكانين»: refused the
    // Evans, Blanchard and Raven stories, Raven's six times (INCIDENTS #1911)
    .replace(new RegExp(`(?<![${AR}])([وف]?)كانا(\\s+(?:دائما\\s+)?)(ي[${AR}]{2,}?)(?:[يو]?ان|ون)(?![${AR}])([^.\\n]{0,60}?\\sو)?(تحولا(?=\\s+(?:فجأة\\s+)?إلى\\s))?`, "g"),
      (_m, pre: string, gap: string, verb: string, mid = "", turned = "") => `${pre}كانوا${gap}${verb}ون${mid}${turned ? "تحولوا" : ""}`)
    .replace(new RegExp(`(?<![${AR}])([وف]?)تلقيا(?=\\s+(?:ال)?(?:هزيمة|خسارة|دعوة|عرضا|تهديد|ضرب|رد|دعم))`, "g"), "$1تلقوا")
    .replace(new RegExp(`(?<![${AR}])(الثنائي\\s+)(أعلن|قرر|احتفظ|غادر|أصبح|اختار|تحدث|شاهد|لاحظ|أضاف)ا(?![${AR}])`, "g"), "$1$2")
    .replace(new RegExp(`(?<![${AR}])([وف]?)تبلغا\\s+بالزواج(?![${AR}])`, "g"), "$1تزوجوا")
    .replace(new RegExp(`(?<![${AR}])(أن\\s+)يتقاطعا(?![${AR}])`, "g"), "$1يتقاطعوا")
    .replace(new RegExp(`(?<![${AR}])مبني(?:ين|ان)\\s+(?:منفصل|مختلف)(?:ين|ان)(?![${AR}])`, "g"), "أكثر من مبنى")
    // «الأستوديو والمكتب كانا أكثر من مبنى» (the repair above after «كانا») and «مبنى لWWE» (INCIDENTS #1914)
    .replace(new RegExp(`(?<![${AR}])(?:كانا|كانوا)\\s+(?=أكثر من مبنى(?![${AR}]))`, "g"), "في ")
    .replace(new RegExp(`(?<![${AR}])(و?)ل(?=(?:WWE|AEW|TNA|NXT|ROH|CMLL|AAA|NJPW|UFC|NWA|MLW)(?![A-Za-z]))`, "g"), "$1لـ ")
    .replace(new RegExp(`(?<![${AR}])([وفب]?أحد\\s+)المبنيين(?![${AR}])`, "g"), "$1المباني")
    .replace(new RegExp(`(?<![${AR}])كلا\\s+المكانين(?![${AR}])`, "g"), "المكان الأول والثاني")
    // «يبقى العائق عمل بايج ومرسيدس في اتحادين متنافسين»: refused the Paige/Moné story (INCIDENTS #1920)
    .replace(new RegExp(`(?<![${AR}])([وف]?(?:في|لدى|بين|مع))\\s+(?:اتحادين\\s+متنافسين|شركتين\\s+متنافستين)(?![${AR}])`, "g"), "$1 اتحادات متنافسة");
}

/**
 * A rule written with «ال» («المصارعة الحرة→المصارعة») never matched its «لل» form: «ل» + «المصارعة»
 * is written «للمصارعة», so «كل ما يمكن للمصارعة الحرة» was published (INCIDENTS #1213). Every plain
 * rule whose wrong AND right start with «ال» also gets its «لل» twin («للمصارعة الحرة→للمصارعة»).
 */
function withLamAlefForms(corrections: Correction[]): Correction[] {
  const out: Correction[] = [];
  for (const c of corrections) {
    out.push(c);
    if (!c.regex && c.wrong.startsWith("ال") && c.wrong.length > 3 && c.right.startsWith("ال")) {
      out.push({ ...c, wrong: "لل" + c.wrong.slice(2), right: "لل" + c.right.slice(2) });
    }
  }
  return out;
}

/**
 * «نزال فرق سداسي» over «فريق … (برايان كيج وإل كلون وجيك دويل ومارك ديفيس)»: a side of four is «ثماني». The winners were
 * written as a team name, so the winner-line count missed it (Dynamite/Collision 16 Dec, INCIDENTS #1740). Idempotent.
 */
export function fixTrioLabelOfFour(text: string): string {
  if (!text || !/فرق سداسي/.test(text)) return text;
  return text.split(/(?<=\n)(?=\*\*(?:المواجهة|الحدث|النزال))/).map(block => {
    const head = block.match(/^\*\*(?:المواجهة|الحدث|النزال)[^\n]*فرق سداسي[^\n]*\*\*/);
    if (!head) return block;
    const body = block.slice(head[0].length);
    const four = [...body.matchAll(/\(([^()\n]+)\)/g)].some(m => glossaryNamesIn(m[1]) === 4)
      // «فريق شين تايلور بروموشنز المكون من شين تايلور ولي موريارتي والكابتن شون دين وكارلي برافو كلا من …» — a side of
      // four written as a plain list, no brackets (ROH TV 17 Dec, INCIDENTS #1762).
      || [...body.matchAll(/(?:المكون|المكونة|المؤلف|المؤلفة|كلا|كلًا) من ([^.\n()،:]+?)(?= كلا من| كلًا من| (?:على|في|ضد|أمام|مع|بعد|بعدما|ليفوز|لينتزع|وفريق|وثنائي) |[.\n،]|$)/g)].some(m => sideOfFour(m[1]));
    return four ? block.replace(/فرق سداسي/g, "فرق ثماني") : block;
  }).join("");
}

/** A «و» list of exactly four names of two words or more («أ ب وج د وهـ و وز ح»), or four glossary names. */
function sideOfFour(list: string): boolean {
  if (glossaryNamesIn(list) === 4) return true;
  const items: string[] = [];
  for (const part of list.trim().split(/\s+و(?=[\u0621-\u064A])/)) {
    if (items.length && part.trim().split(/\s+/).length < 2) items[items.length - 1] += " و" + part; // «مانس وارنر»
    else items.push(part.trim());
  }
  return items.length === 4 && items.every(i => i.split(/\s+/).length >= 2);
}

/**
 * «Ringleader: فينس مكمان and the Dark World of Wrestling»: a name inside an English work's title came out in Arabic, and the
 * documentary's story was refused (INCIDENTS #1753). The source has the whole title, so the piece between its two halves comes back.
 */
export function restoreEnglishTitle(text: string, source: string): string {
  if (!text || !source) return text;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(/([A-Z][\w’']*(?: [\w’']+){0,4}: )([ء-ي]+(?: [ء-ي]+){0,3})( (?:and|of|in|the|to|vs)(?: [\w’']+){1,8})/g, (whole, left: string, _ar: string, right: string) => {
    const m = new RegExp(`${esc(left)}([A-Z][^.:\\n]{1,40}?)${esc(right)}`).exec(source);
    return m ? `${left}${m[1]}${right}` : whole;
  });
}
/** Vaquer's «ex» written «خصمها السابق», her opponent (INCIDENTS #1753): the source says ex/former boyfriend and never a rival. */
export function fixExAsOpponent(text: string, source: string): string {
  if (!text || !/\bher ex\b|\bex-?boyfriend\b|\bformer boyfriend\b/i.test(source || "") || /\b(?:opponents?|rivals?)\b/i.test(source)) return text;
  return text.replace(/(?<![ء-ي])([وفبل]?)خصمها السابق(?![ء-ي])/g, "$1صديقها السابق");
}
/**
 * The trainer offered to help The Rock stretch («Hey, can I help you stretch?»), and the story had her asking for his help:
 * «تطلب مساعدته» (INCIDENTS #1754). Only when the source offers help and nobody in it asks for any.
 */
export function fixOfferedHelp(text: string, source: string): string {
  if (!text || !/\boffer(?:ed|s|ing)? (?:to (?:help|lend)|(?:him|her|them) (?:help|a hand))|\bcan I help you\b/i.test(source || "")) return text;
  if (/\bask(?:ed|s|ing)? (?:(?:him|her|them) )?(?:for|to) (?:(?:his|her|their|some) )?help\b/i.test(source)) return text;
  return text.replace(/(?<![ء-ي])([وفل]?)(ت|ي)طلب (?:منه |منها )?(?:مساعدته|مساعدتها|المساعدة)(?![ء-ي])/g, (whole, pre: string, who: string) => `${pre}${who}عرض ${/ها|منها/.test(whole) ? "عليها" : "عليه"} المساعدة`);
}
/**
 * «both … Royal Rumble matches from 30 participants to 40» written «نزالي عرض Royal Rumble … ليصل عدد المشاركين إلى 40 مصارعا
 * ومصارعة»: 40 for the two matches together, when it is 40 in each (INCIDENTS #1753).
 */
export function fixCountInEachMatch(text: string, source: string): string {
  if (!text || !/\bboth\b[^.\n]{0,60}\bmatches\b/i.test(source || "")) return text;
  return text.replace(/(?<![\d.])(\d+) مصارعا ومصارعة(?![ء-ي])/g, (whole, n: string) => new RegExp(`\\bmatches\\b[^.\\n]{0,80}\\bto ${n}\\b`, "i").test(source) ? `${n} في كل نزال` : whole);
}

/** Applies every wrong→right rule from editorial/corrections.json. Idempotent. */
/**
 * «Hangman Page» written «هانغمان بيدج» and then «بايج» further down: the Swerve trios story said «استهدف بايج وبروديدو»
 * (INCIDENTS #1317). A story that names Hangman as «بيدج» writes him «بيدج» every time, unless a Paige (Saraya, Paige
 * VanZant) is in it too.
 */
export function fixHangmanPage(text: string): string {
  if (!text || !/بيدج/.test(text) || !/(?<![\u0621-\u064A])بايج(?![\u0621-\u064A])/.test(text) || /سارايا|بايج\s+فان|Saraya|VanZant/i.test(text)) return text;
  return text.replace(/(?<![\u0621-\u064A])(و|ل|ب)?بايج(?![\u0621-\u064A])/g, (_m, p = "") => `${p}بيدج`);
}

/** A draw is never under the winner's trophy: «🏆 **النتيجة:** تعادل…» → «🤝 **النتيجة:** تعادل…» (7 reports, INCIDENTS #1252). */
export function fixDrawTrophy(text: string): string {
  return text.replace(/🏆(\s*\*\*\s*النتيجة\s*:?\s*\*\*\s*(?:ب?ال)?تعادل)/g, "🤝$1");
}

/**
 * «**الحدث الرئيسي (Main Event): …**» with more match headings after it: the writer called a mid-card match the main
 * event. AEW Dynamite 11 Nov listed the mixed tag as «الحدث الرئيسي» and then «المواجهة السادسة» and «السابعة» under
 * it (and the title said «فوز … في الحدث الرئيسي»); Focus Pro 24/10 and CSW 9/10 did the same (INCIDENTS #1253).
 * Only the last match heading can be the main event: an earlier one takes its place number.
 */
const MATCH_ORDINALS = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة", "الثالثة عشرة", "الرابعة عشرة", "الخامسة عشرة", "السادسة عشرة", "السابعة عشرة", "الثامنة عشرة", "التاسعة عشرة", "العشرون"];
export function fixMidCardMainEvent(text: string): string {
  if (!text || !text.includes("الحدث الرئيسي")) return text;
  const heading = /^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*$/gm;
  const heads = [...text.matchAll(heading)];
  const mainAt = (h: RegExpMatchArray) => /^\*\*الحدث الرئيسي/.test(h[0]);
  if (heads.length < 2 || !heads.slice(0, -1).some(mainAt) || heads.length > MATCH_ORDINALS.length) return text;
  // longest ordinals first: «الحادية عشرة» before «الحادية»
  const ord = [...MATCH_ORDINALS].sort((a, b) => b.length - a.length).join("|");
  let out = text;
  for (let i = heads.length - 1; i >= 0; i--) {
    const h = heads[i];
    let fixed = h[0];
    if (mainAt(h) && i < heads.length - 1) {
      const rest = (h[0].match(/^\*\*الحدث الرئيسي(?:\s*\(Main Event\))?\s*(?::\s*(.*?))?\s*\*\*[ \t]*$/i)?.[1] || "").trim();
      fixed = `**المواجهة ${MATCH_ORDINALS[i]}${rest ? `: ${rest}` : ""}**`;
    } else {
      // the headings after it move up one place number: «المواجهة السادسة» after a 6th «الحدث الرئيسي» is the 7th
      fixed = h[0].replace(new RegExp(`^\\*\\*المواجهة (?:${ord})(?=[:*\\s])`), `**المواجهة ${MATCH_ORDINALS[i]}`);
    }
    out = out.slice(0, h.index!) + fixed + out.slice(h.index! + h[0].length);
  }
  return out;
}

/**
 * «7 PM ET» written «السابعة مساء بالتوقيت المحلي» (John Cena Classic countdown, 2026-12-14, and two AEW watch guides, INCIDENTS #1658):
 * the source gives US Eastern time and never the venue's local time. When the source says ET/EST/EDT/Eastern and not
 * «local time», «بالتوقيت المحلي» becomes «بتوقيت شرق أمريكا» (PT/Pacific → «بتوقيت غرب أمريكا»).
 * An hour given «بتوقيت أمريكا» / «بتوقيت الولايات المتحدة» names no zone («6:30 PM ET», INCIDENTS #1736): same zones.
 */
export function fixEasternTimeAsLocal(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  const isEast = /\b(?:ET|EST|EDT)\b|Eastern/.test(src), isWest = /\b(?:PT|PST|PDT)\b|Pacific\s+time/i.test(src);
  if (text && isEast !== isWest)
    text = text.replace(/(الساعة\s+[^\s.،]+(?:\s+والنصف)?\s+(?:مساء|صباحا|ظهرا|عصرا)\s+)بتوقيت\s+(?:أمريكا|الولايات\s+المتحدة)(?![ء-ي])/g,
      (_m, hour) => hour + (isEast ? "بتوقيت شرق أمريكا" : "بتوقيت غرب أمريكا"));
  if (!text || !/(?:ب|حسب\s+)?التوقيت\s+المحلي/.test(text) || /local\s+time/i.test(src)) return text;
  const east = /\b(?:ET|EST|EDT)\b|Eastern/.test(src), west = /\b(?:PT|PST|PDT)\b|Pacific\s+time/i.test(src);
  if (east === west) return text;
  const zone = east ? "بتوقيت شرق أمريكا" : "بتوقيت غرب أمريكا";
  return text.replace(/(?:حسب\s+|ب)التوقيت\s+المحلي/g, zone);
}
/**
 * The group stage ended, the tournament did not: «the conclusion to the Blue and Gold Leagues… now we have our final
 * four» was written «اختتمت منافسات بطولة Continental Classic» with the semi-finals still to come (INCIDENTS #1745).
 */
export function fixGroupStageAsTournamentEnd(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  const groupsOver = /\bconclu(?:sion|ded?|des|ding)\b[^.\n]{0,60}\b(?:leagues?|blocks?|group stage|round[- ]robin)\b/i.test(src);
  const stillOn = /\bfinal four\b|\bsemi-?finals?\b/i.test(src);
  if (!text || !groupsOver || !stillOn) return text;
  return text.replace(/(?<![ء-ي])(?:اختتمت|انتهت)\s+(?:منافسات\s+)?بطولة(?![ء-ي])/g, "انتهت مرحلة المجموعات في بطولة");
}
/**
 * «عرض Sábado De Coliseo … في صالة أرينا مكسيكو» while the source says Arena Coliseo: CMLL runs both halls in Mexico City
 * and the writer always picked the famous one, in four reports (INCIDENTS #1802). Only when the source never names Arena México.
 */
export function fixArenaColiseo(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  if (!text || !/\bArena\s+Coliseo\b/i.test(src) || /\bArena\s+M[eé]xico/i.test(src)) return text;
  return text.replace(/(?<![ء-ي])أرينا\s+(?:مكسيكو|ميكسيكو|المكسيك)(?![ء-ي])/g, "أرينا كوليسيو");
}
/**
 * «Whether Pearce announces a tournament, vacates the championship…» was written «إعلان بطولة جديدة», which reads as a
 * brand-new title (INCIDENTS #1801). Only when the source speaks of a tournament and of no new championship.
 */
export function fixTournamentAsNewTitle(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  if (!text || !/\btournament\b/i.test(src) || /\b(?:new|inaugural|first[- ]ever)\s+(?:[\w'’-]+\s+){0,4}(?:championships?|titles?|belts?)\b/i.test(src)) return text;
  return text.replace(/(?<![ء-ي])((?:ال)?(?:إعلان|إقامة|تنظيم|إطلاق)\s+(?:عن\s+)?)بطولة\s+جديدة(?![ء-ي])/g, "$1بطولة إقصائية على اللقب");
}
/**
 * «Fans can watch the show commercial-free on Netflix by using NordVPN.com/Fightful» is Fightful's own advert; it went
 * live as «فرصة متابعة العرض دون فواصل عبر Netflix باستخدام خدمة VPN» (INCIDENTS #1811). The advert's clause goes, or the
 * whole sentence when it says nothing else. Only for a source that carries the advert, never for news about a VPN company.
 */
export function dropVpnAdvert(body: string, sourceText: string): string {
  if (!body || !/\b(?:Nord|Express|Surfshark|Proton)\s?VPN\b[^.!?]{0,3}\.com\b|\b(?:by )?using (?:Nord|Express|Surfshark|Proton)\s?VPN\b/i.test(String(sourceText || ""))) return body;
  return body.split("\n").map((line) => {
    if (!/VPN/i.test(line) || /^\s*(?:https?:|>)/.test(line)) return line;
    return line.split(/(?<=[.!؟])\s+/).map((s) => {
      if (!/VPN/i.test(s)) return s;
      const cut = s.search(/،\s*(?:بينما|فيما|كما|مع\s|و)(?:(?!،\s*(?:بينما|فيما|كما|مع\s|و))[\s\S])*VPN/i);
      return cut > 0 ? `${s.slice(0, cut).trim()}.` : "";
    }).filter(Boolean).join(" ");
  }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
/**
 * «Isn't expected to wrestle for the majority of 2027» was written «تغيب طوال عام 2027» (INCIDENTS #1803). Only for a
 * year the source calls «most/the majority of» and never «all/the rest of».
 */
export function fixMostOfYearAsWhole(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  if (!text) return text;
  return text.replace(/(?<![ء-ي])(?:طوال|طيلة|كامل)\s+((?:عام\s+|سنة\s+)?)(20\d\d)(?!\d)/g, (whole, word, year) => {
    const most = new RegExp(`\\b(?:majority|most|bulk)\\s+of\\s+(?:the\\s+year\\s+)?${year}\\b`, "i").test(src);
    const all = new RegExp(`\\b(?:all|entire(?:ty)?|whole|rest|remainder|throughout)\\s+(?:of\\s+)?(?:the\\s+year\\s+)?${year}\\b`, "i").test(src);
    return most && !all ? `معظم ${word}${year}` : whole;
  });
}
/**
 * «According to PWInsider, …» written «وبحسب تقارير صحفية»: three stories in one hour hid who said it, although the style
 * guide asks for the name (INCIDENTS #1815). Only when PWInsider is the one outlet the source credits.
 */
export function namePWInsider(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  if (!text || !/\b(?:according\s+to|per)\s+(?:a\s+(?:new\s+)?report\s+(?:from|by)\s+)?PW\s?Insider\b/i.test(src)) return text;
  if (/Fightful\s+Select|WrestleVotes|Body\s?Slam|Self\s+Made\s+Pro|Wrestling\s+Observer|Meltzer|Sapp|\bother\s+(?:reports|outlets)\b/i.test(src)) return text;
  const verbs: Record<string, string> = { "كشفت": "كشف", "أفادت": "أفاد", "أكدت": "أكد", "ذكرت": "ذكر", "أوضحت": "أوضح" };
  return text
    .replace(/(?<![ء-ي])([وف]?)(?:بحسب|حسب|وفقا\s+ل)\s*تقارير\s+صحفية(?:\s+(?:مطلعة|حديثة))?(?![ء-ي])/g, "$1بحسب موقع PWInsider")
    .replace(/(?<![ء-ي])([وف]?)(كشفت|أفادت|أكدت|ذكرت|أوضحت)\s+تقارير\s+صحفية(?:\s+(?:مطلعة|حديثة))?\s+(ب?أن|عن)(?=[ء-ي\s])/g, (_m, w, v, next) => `${w}${verbs[v]} موقع PWInsider ${next}`);
}
/**
 * «According to WrestleVotes on Fightful Select, …» and «According to Super Luchas, …» written «تشير تقارير صحفية إلى»: three
 * stories in one round hid who said it, namePWInsider knew one outlet only (INCIDENTS #1824). Only when it is the one credited.
 */
export function nameCreditedOutlet(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  const outlets: [string, RegExp][] = [["WrestleVotes", /\bWrestleVotes\b/], ["Super Luchas", /\bS[uú]per ?Luchas\b/i]];
  // «According to Fightful Select's Sean Ross Sapp» (Sami Callihan, INCIDENTS #1913). WrestleVotes speaks on Fightful Select: it stays the one credited.
  if (!/\bWrestleVotes\b/.test(src)) outlets.push(["Fightful Select", /\bFightful\s+Select\b/]);
  // «WrestleVotes on Fightful Select reports, “…”» credits it just as well (INCIDENTS #1828).
  const credited = outlets.filter(([, re]) => new RegExp(`\\b(?:according\\s+to|per|courtesy\\s+of)\\s+(?:${re.source})|(?:${re.source})(?:\\s+(?:on|of|via)\\s+Fightful\\s+Select)?\\s+(?:reports|reported|is\\s+reporting|has\\s+reported)\\b`, "i").test(src));
  if (!text || credited.length !== 1 || credited[0][1].test(text)) return text;
  if (/PW\s?Insider|Body\s?Slam|Self\s+Made\s+Pro|Wrestling\s+Observer|Meltzer|Alvarez|\bother\s+(?:reports|outlets)\b/i.test(src)) return text;
  const site = `موقع ${credited[0][0]}`;
  const verbs: Record<string, string> = { "كشفت": "كشف", "أفادت": "أفاد", "أكدت": "أكد", "ذكرت": "ذكر", "أوضحت": "أوضح", "أشارت": "أشار", "تشير": "يشير" };
  return text
    .replace(/(?<![ء-ي])([وف]?)(?:بحسب|حسب|وفقا\s+ل)\s*تقارير\s+صحفية(?:\s+(?:مطلعة|حديثة))?(?![ء-ي])/, `$1بحسب ${site}`)
    .replace(/(?<![ء-ي])([وف]?)(كشفت|أفادت|أكدت|ذكرت|أوضحت|أشارت|تشير)\s+(?:تقارير\s+صحفية(?:\s+(?:مطلعة|حديثة))?|التقارير)\s+(ب?أن|عن|إلى)(?=[ء-ي\s])/, (_m, w, v, next) => `${w}${verbs[v]} ${site} ${next}`);
}
/**
 * «There is just one more edition of NXT until the new year» became «عرض NXT الأخير قبل نهاية عام 2026»: the show before
 * the last was called the last (INCIDENTS #1828). Only when the source says one more is still to come this year.
 */
export function fixNotLastShowOfYear(text: string, sourceText: string): string {
  if (!text || !/\bone\s+more\s+(?:edition|episode|show|installment)\b[^.!?]{0,60}\b(?:new\s+year|end\s+of\s+the\s+year|year\s+(?:ends|is\s+over)|20\d\d)\b/i.test(String(sourceText || ""))) return text;
  return text.replace(/(?<![ء-ي])(?<!قبل\s)الأخير((?:\s+له)?)\s+(?:قبل\s+نهاية|في|من)\s+((?:ال)?(?:عام|سنة)(?:\s+(?:20\d\d|الحالي|الجاري))?)(?![ء-ي])/g, "قبل الأخير$1 في $2");
}
/**
 * «Blake Monroe: I … Would Do Really Good …, Given My History» became «بليك مونرو: أعتقد أنني … نظرا لماضيها المتميز»: the
 * quote starts as «I» and ends as «her» (INCIDENTS #1815). When the source's quote gives «my …» as the reason, the reason
 * at the end of the Arabic quote is the speaker's own.
 */
export function fixMyReasonInQuote(title: string, rawTitle: string): string {
  if (!/:[^:]*\bI\b[^:]*\b(?:given|because\s+of|due\s+to|thanks\s+to|considering)\s+my\b/i.test(String(rawTitle || ""))) return title;
  return (title || "").replace(/^([^:]+:[^:]*(?<![ء-ي])(?:[وف]?[أإ]نني|سأ[ء-ي]+|أعتقد)(?![ء-ي])[^:]*(?:نظرا\s+ل|بفضل\s+|بسبب\s+)[ء-ي]{2,}?)(?:ها|ه)((?:\s+ال[ء-ي]+)?)\s*$/, "$1ي$2");
}
/**
 * A results report written while the show is still on: the source lists the finishes so far with no «Main Event»
 * label, and the writer called the last finish it had «الحدث الرئيسي». UFC 334: Gane vs. Hokit labelled McKinney vs.
 * Miller (a prelim) the main event an hour before Gane vs. Hokit happened (INCIDENTS #1317). When the source title
 * names the headliner («…: Gane vs. Hokit») and the source never says «main event», the heading stays a main event
 * only once the source has a result line naming both headliners; until then it takes its place number.
 */
export function demoteUnplayedMainEvent(body: string, sourceTitle: string, sourceText: string): string {
  if (!body || !body.includes("الحدث الرئيسي") || /main[\s-]*event/i.test(sourceText || "")) return body;
  const m = String(sourceTitle || "").replace(/\s*(?:\(|\b(?:Live\s+)?(?:Results?|Coverage|Recap|Preview)\b).*$/i, "").match(/:\s*([A-Z][\p{L}'.-]+(?:\s+[A-Z][\p{L}'.-]+)?)\s+vs\.?\s+([A-Z][\p{L}'.-]+(?:\s+[A-Z][\p{L}'.-]+)?)/u);
  if (!m) return body;
  const last = (s: string) => s.trim().split(/\s+/).pop()!.toLowerCase();
  const [a, b] = [last(m[1]), last(m[2])];
  const played = String(sourceText || "").split(/\n+/).some(l => {
    const low = l.toLowerCase();
    return low.includes(a) && low.includes(b) && /\b(?:def\.|defeats?\b|defeated\b|draw\b|no contest\b|beat\b)/.test(low);
  });
  if (played) return body;
  const heads = [...body.matchAll(/^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*$/gm)];
  let out = body;
  for (let i = heads.length - 1; i >= 0; i--) {
    const h = heads[i];
    if (!/^\*\*الحدث الرئيسي/.test(h[0]) || i >= MATCH_ORDINALS.length) continue;
    const rest = (h[0].match(/^\*\*الحدث الرئيسي(?:\s*\(Main Event\))?\s*(?::\s*(.*?))?\s*\*\*[ \t]*$/i)?.[1] || "").trim();
    out = out.slice(0, h.index!) + `**المواجهة ${MATCH_ORDINALS[i]}${rest ? `: ${rest}` : ""}**` + out.slice(h.index! + h[0].length);
  }
  return out;
}

/**
 * Is the show the live results page covers still on? The page gives its date (in the title) and its start («The show
 * kicks off at 7:00 PM ET»). Counted short of the usual length, so a real main event is not taken for a mid-card match.
 */
export function showStillOn(sourceTitle: string, sourceText: string, now: Date = new Date()): boolean {
  const day = String(sourceTitle || "").match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(20\d\d)\b/i);
  const start = String(sourceText || "").match(/\b(?:kicks?\s+off|starts?|begins?|airs?)\s+(?:live\s+)?at\s+(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\.?\s*(?:ET|EST|EDT|Eastern)\b/i);
  if (!day || !start) return false;
  const month = new Date(`${day[1]} 1, 2000 UTC`).getUTCMonth();
  const startsAt = Date.UTC(+day[3], month, +day[2], (+start[1] % 12) + (start[3].toLowerCase() === "p" ? 12 : 0), +(start[2] || 0));
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(now).map(x => [x.type, +x.value]));
  const minutes = (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - startsAt) / 60_000;
  return minutes < (/\b(?:RAW|SmackDown)\b/i.test(sourceTitle) ? 140 : 110);
}

/**
 * WWE Raw 21 December, an hour in: Becky Lynch vs. Roxanne Perez, the second match, was labelled and titled «الحدث
 * الرئيسي» with Keys vs. Sikoa still to come (INCIDENTS #1804). While the show is on and the source calls no match the
 * main event («Main Event» Jey Uso is a nickname), the last finish so far takes its place number and the title drops the claim.
 */
export function demoteMainEventWhileOn(title: string, body: string, sourceTitle: string, sourceText: string, now: Date = new Date()): { title: string; body: string } {
  const src = String(sourceText || "").replace(/["“”'‘’]?\bmain event\b["“”'‘’]?\s+(?:Jey|Uso)\b/gi, "");
  if (!`${title}${body}`.includes("الحدث الرئيسي") || /main[\s-]*event/i.test(src) || !showStillOn(sourceTitle, sourceText, now)) return { title, body };
  const heads = [...body.matchAll(/^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*$/gm)];
  let out = body;
  for (let i = heads.length - 1; i >= 0; i--) {
    const h = heads[i];
    if (!/^\*\*الحدث الرئيسي/.test(h[0]) || i >= MATCH_ORDINALS.length) continue;
    const rest = (h[0].match(/^\*\*الحدث الرئيسي(?:\s*\(Main Event\))?\s*(?::\s*(.*?))?\s*\*\*[ \t]*$/i)?.[1] || "").trim();
    out = out.slice(0, h.index!) + `**المواجهة ${MATCH_ORDINALS[i]}${rest ? `: ${rest}` : ""}**` + out.slice(h.index! + h[0].length);
  }
  out = out.replace(/(^|[.!؟\n]\s*)(و?)في\s+الحدث\s+الرئيسي(?:\s+(?:للعرض|من\s+العرض))?(?=[،\s])/g, "$1$2في هذه المواجهة");
  return { title: title.replace(/\s+(?:في|ب)\s*الحدث\s+الرئيسي(?:\s+للعرض)?\s*$/, ""), body: out };
}

/** «a multi-woman ladder match» written «نزال سداسي بالسلالم»: a number of entrants the source never gave (INCIDENTS #1804). */
export function fixInventedEntrantCount(text: string, sourceText: string): string {
  const src = String(sourceText || "");
  if (!text || !/\bmulti-?\s?(?:wom[ae]n|m[ae]n|person)\b/i.test(src)) return text;
  if (/\b(?:six|6)[-\s]?(?:way|pack|wom[ae]n|m[ae]n|person|team|competitors?|superstars?|wrestlers?|participants?)\b/i.test(src)) return text;
  return text.replace(/(?<![ء-ي])(و?(?:ال|لل|ل|ب)?نزال)\s+(?:ال)?سداسي(?![ء-ي])/g, "$1");
}

/**
 * «الحدث الرئيسي» given to a match that was not the show's last: WWE Raw 16 Nov put 946 vs. The Usos (the last
 * result on Fightful) first and called Iyo Sky's title win the main event, title «فوز آيو سكاي في الحدث الرئيسي»
 * (INCIDENTS #1376). The source's last result line (or the last one it calls «main event») names the headliner's
 * winner: when none of its glossary names is in the report's «الحدث الرئيسي» block but one is in another match
 * block, the report is out of order. Returns the English winner, or null.
 * The source must come in lines (htmlToResultLines): htmlToPlainText is ONE line, so the «last result» was the whole page
 * and its winner the OPENER's — correct GCW and CMLL reports were refused 20 times (INCIDENTS #1701). A line holding two
 * results proves nothing. A closing «A vs. B ends in a no contest» is the last match too, with both sides its names.
 */
export function mainEventNotLastResult(body: string, sourceText: string, glossary: Record<string, string>): string | null {
  if (!body || !body.includes("الحدث الرئيسي")) return null;
  const unfinished = (l: string) => /\bvs\b.*\b(?:no contest|draw)\b/i.test(l);
  const isResult = (l: string) => (/\bdef\.|\bdefeat(?:s|ed)\b/i.test(l) || unfinished(l)) && !/\b(?:dark match|pre-?show|post-?show|kickoff|after the show|before the show)\b/i.test(l);
  const lines = String(sourceText || "").split(/\n+/).filter(isResult);
  if (!lines.length) return null;
  const labelled = lines.filter(l => /main[\s-]*event/i.test(l));
  const line = (labelled.length ? labelled : lines).pop()!;
  if ((line.match(/\bdef\.|\bdefeat(?:s|ed)\b|\bno contest\b/gi) || []).length > 1) return null;
  const card = line.replace(/^.*?main[\s-]*event\s*[:\-–]?\s*/i, "").replace(/^[^:]*\b(?:Match|Championships?|Deathmatch|Brawl|Fight)\s*:\s*/i, "");
  const winnerSide = (unfinished(card) ? card.replace(/\s+(?:ends?|ended|goes|went)\b.*$/i, "").replace(/\s+vs\.?\s+/gi, " & ") : card.split(/\s+(?:def\.|defeat(?:s|ed)\b)/i)[0])
    .replace(/\((?:w\/|with)[^)]*\)/gi, " ").replace(/\((?:c|cc)\)/gi, " ");
  const byLower = new Map(Object.entries(glossary).map(([en, ar]) => [en.toLowerCase(), String(ar)]));
  const names = winnerSide.split(/[()&,]|\s+and\s+/i).map(x => x.trim()).filter(Boolean)
    .map(en => [en, byLower.get(en.toLowerCase())] as const).filter((x): x is readonly [string, string] => !!x[1] && x[1].length >= 4);
  if (!names.length) return null;
  const blocks = body.split(/\n(?=\s*\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*)/);
  const main = blocks.filter(b => /^\s*\*\*الحدث الرئيسي/.test(b));
  const others = blocks.filter(b => /^\s*\*\*(?:المواجهة|النزال|المباراة)/.test(b));
  if (main.length !== 1 || !others.length) return null;
  const has = (b: string) => names.some(([, ar]) => b.includes(ar));
  if (has(main[0]) || !others.some(has)) return null;
  return names[0][0];
}

/**
 * A champion who LOST by disqualification on purpose (slapped the referee to cause the DQ) and kept the title only
 * because a title does not change hands on a DQ, written as «دافعت بنجاح عن البطولة … واحتفظت بلقبها بالاستبعاد»
 * (WWE NXT 17 Nov 2026, Kelani Jordan vs Kendal Grey, INCIDENTS #1397). When the source says the DQ was caused on
 * purpose / kept via champion's advantage, a sentence with both «دافع… بنجاح» and «استبعاد» is wrong. Returns it, or null.
 */
export function champDqLossAsDefense(text: string, sourceText: string): string | null {
  const src = String(sourceText || "");
  if (!/\bto (?:cause|draw|force|get)\s+(?:the|a|herself|himself|themselves)?\s*(?:DQ|disqualif\w*)|champion'?s advantage|(?:retain|keep)\w*\s+(?:the|her|his|their)\s+(?:title|championship|belt)s?\s+via\s+(?:DQ|disqualification)/i.test(src)) return null;
  for (const sentence of String(text || "").split(/[.\n؛]+/)) {
    if (/دافع(?:ت|وا|ن)?\s+(?:[^\s]+\s+){0,4}بنجاح/.test(sentence) && /استبعاد/.test(sentence)) return sentence.trim();
  }
  return null;
}

/**
 * A challenger who beat the champion by disqualification or count-out does NOT win the title: «Alec Price def. Ikuro
 * Kwon (c) via disqualification» went live as «فاز أليك برايس … بالاستبعاد ليحقق اللقب» under a headline «وتتويج بطل
 * جديد» (ETU 6 Dec 2026, INCIDENTS #1619). When every «def. … (c) via DQ/count-out» line in the source has no «to win
 * the title», a sentence about a DQ/count-out win that crowns someone — or a headline promising a new champion when
 * the source has no title change at all — is wrong. Returns the sentence, or null.
 */
export function dqWinAsTitleChange(text: string, sourceText: string): string | null {
  const src = String(sourceText || "");
  if (!/\(c\)\s*(?:\([^)]*\)\s*)?via\s+(?:DQ|disqualification|count[- ]?out)/i.test(src)) return null;
  if (/\bto (?:win|capture|claim|become)\b|new champion/i.test(src)) return null;
  const crown = /(?:لي|و)?(?:يحقق|حقق|يحرز|أحرز|انتزع|ينتزع|يتوج|توج|تتويج|يفوز)\s+(?:ب)?(?:اللقب|البطولة|الحزام|باللقب|بالبطولة|بالحزام|بطلا|بطل)|بطل(?:ة)?\s+جديد(?:ة)?/;
  const lines = String(text || "").split(/\n/);
  for (const sentence of lines.join("\n").split(/[.\n؛]+/)) {
    if (/(?:استبعاد|العد\s+خارج)/.test(sentence) && crown.test(sentence)) return sentence.trim();
  }
  const title = lines[0] || "";
  if (/(?:تتويج|يتوج)\s+بطل|بطل(?:ة)?\s+جديد/.test(title) && !/\bnew\b|\bto win\b|\bcaptur/i.test(src)) return title.trim();
  return null;
}

/**
 * A two-sentence announcement can't give 250 letters without padding: «AAA's Aerostar & Dinamico Set For TNA Tapings» is one
 * announcement and its tweet, and its faithful story was refused as «نص الخبر قصير» (INCIDENTS #1767). True when the source itself
 * is that short (repeated tweet, links and the site's own promo not counted) and the story still has a real text.
 */
export function shortSourceAllowsShortBody(body: string, sourceText: string): boolean {
  const src = String(sourceText || "").replace(/https?:\/\/\S+/g, " ").replace(/To directly support us[\s\S]*$/i, " ");
  const words = new Set(src.toLowerCase().match(/[a-z][a-z'’-]+/g) || []);
  if (words.size < 12 || words.size > 70) return false;
  return stripNonProse(body || "").replace(/\s/g, "").length >= 130;
}

/**
 * The tweet a two-sentence announcement is made of, left in English under a story that already tells it in Arabic, only repeats
 * the story: the quote is dropped instead of refusing the story (Aerostar & Dinamico, INCIDENTS #1769). Only when the source is
 * that short, the rest is still a real text, and no line introduces the quote.
 */
export function dropRepeatedEnglishQuote(body: string, sourceText: string): string {
  const paragraphs = String(body || "").split(/\n{2,}/);
  const kept = paragraphs.filter((p, i) => {
    if (!/^\s*>/.test(p) || /[:：]\s*$/.test(paragraphs[i - 1] || "")) return true;
    const latin = (p.match(/[A-Za-z]{2,}/g) || []).length;
    const arabic = (p.match(/[\u0621-\u064A]{2,}/g) || []).length;
    return latin < 7 || latin < arabic * 3;
  });
  if (kept.length === paragraphs.length) return body;
  const rest = kept.join("\n\n");
  return shortSourceAllowsShortBody(rest.replace(/^\s*>.*$/gm, ""), sourceText) ? rest : body;
}

/**
 * «نزال أسلحة مفتوحة» is the Weapons Wild Match. A Falls Count Anywhere rematch went live as «نزال أسلحة مفتوحة»
 * (AEW Worlds End 2026 preview, WrathLander vs Brawling Birds, INCIDENTS #1761). When the source names no weapons /
 * hardcore / no-DQ stipulation (a Street Fight is «نزال شوارع», INCIDENTS #938), a sentence calling a match «أسلحة مفتوحة» is an invented match type. Returns it, or null.
 */
export function weaponsMatchNotInSource(text: string, sourceText: string): string | null {
  if (/weapons?|hardcore|no[- ]?holds|no[- ]?disqualification|no[- ]?DQ|extreme rules|tables?,? ladders|TLC|kendo/i.test(String(sourceText || ""))) return null;
  for (const sentence of String(text || "").split(/[.\n؛]+/)) {
    if (/أسلحة\s+مفتوحة/.test(sentence)) return sentence.trim();
  }
  return null;
}

/**
 * A results report whose tag and multi-person matches came out as a bare «🏆 الفائزون: X وY (بفوزهم على …)» line
 * with no match heading, hanging under the match before it: WWE NXT Live 20 Nov had headings 1, 2, 4, 6, 7 and four
 * winners (3, 5, 8 and the main event) inside other matches' blocks (INCIDENTS #1465). Each extra result line in one
 * block gets its own heading, and every «المواجهة <ترتيب>» heading is renumbered in order.
 */
export function fixHeadlessResults(text: string): string {
  if (!text || !text.includes("المواجهة")) return text;
  const lines = text.split("\n");
  // «**الحدث الرئيسي:** بطولة …», «****المواجهة …****» and a heading with text after it are headings too
  const isHead = (l: string) => /^\*{2,}(?:المواجهة|النزال|المباراة|الحدث الرئيسي)/.test(l.trim());
  const isResult = (l: string) => /^\s*(?:🏆|🤝)/.test(l);
  if (lines.filter(isHead).length < 2) return text;
  const out: string[] = [];
  let inBlock = false, results = 0, changed = false, seen: string[] = [];
  for (const l of lines) {
    if (isHead(l)) { inBlock = true; results = 0; seen = []; out.push(l); continue; }
    if (inBlock && isResult(l)) {
      // the same winner line twice in one block (PROGRESS 198) is a copy, not another match
      if (seen.includes(l.trim())) { while (out.length && !out[out.length - 1].trim()) out.pop(); changed = true; continue; }
      seen.push(l.trim());
      results++;
      if (results > 1) {
        const w = l.match(/الفائز(ة|ون|ات)?/)?.[1] || "";
        const kind = w === "ون" ? "نزال فرق" : w === "ات" ? "نزال فرق للسيدات" : "نزال فردي";
        while (out.length && !out[out.length - 1].trim()) out.pop();
        out.push("", `**المواجهة الأولى: ${kind}**`, "");
        results = 1;
        changed = true;
      }
    }
    out.push(l);
  }
  if (!changed) return text;
  let i = 0;
  // every heading takes a place, so «الحدث الرئيسي» in the middle keeps the numbers after it right
  return out.join("\n").replace(new RegExp(`^(\\*{2,})(?:المواجهة (?:${[...MATCH_ORDINALS].sort((a, b) => b.length - a.length).join("|")})(?=[:*\\s])|(?:النزال|المباراة|الحدث الرئيسي))`, "gm"),
    (m, stars) => { const n = i++; return /^\*+المواجهة/.test(m) && n < MATCH_ORDINALS.length ? `${stars}المواجهة ${MATCH_ORDINALS[n]}` : m; });
}

/**
 * A match's result sentence written above its own heading, right after the «---» (the copy editor then wrote it again
 * under the heading: F1RST 17 Dec, INCIDENTS #1785). A copy is dropped; with no sentence under the heading it moves there.
 * The report's opening (before the first match) is never touched.
 */
export function fixResultAboveHeading(text: string): string {
  if (!text || !text.includes("المواجهة")) return text;
  const first = text.search(/^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)/m);
  if (first < 0) return text;
  return text.slice(0, first) + text.slice(first).replace(
    /(^---[ \t]*\n)\s*((?:فاز|فازت|هزم|هزمت|تغلب|تغلبت|احتفظ|احتفظت)(?![\u0621-\u064A])[^\n]*)\n\s*(\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*)[ \t]*\n\s*([^\n]*)/gm,
    (_m, rule, sentence, head, next) => /^(?:🏆|🤝|---|\*\*|$)/.test(next) ? `${rule}${head}\n\n${sentence}\n\n${next}` : `${rule}${head}\n\n${next}`);
}

/** «نزال أفضل 7 من 13 تثبيت» (Best Seven Out Of Thirteen Falls) → «نزال بنظام الأفضل من 13 جولة» (INCIDENTS #1785). */
export function fixBestOfFalls(text: string): string {
  return String(text || "").replace(/(?<![\u0621-\u064A])(?:بنظام )?(?:ال)?أفضل \d+ من (?:أصل )?(\d+) تثبيت(?:ات|ة)?(?![\u0621-\u064A])/g,
    (_m, n) => `بنظام الأفضل من ${n} ${Number(n) <= 10 ? "جولات" : "جولة"}`);
}

/**
 * «Allie Katch» written «آلي» all through a results report (INCIDENTS #1785): the source only ever gives the full name, so
 * the lone first name takes the glossary's full one. Skipped when another name of the source starts the same way.
 */
export function fixDroppedSurnames(text: string, source: string, glossary: Record<string, string>): string {
  if (!text || !text.includes("🏆")) return text;
  const bare = (s: string) => s.replace(/[أإآ]/g, "ا");
  const inSource = Object.entries(glossary).filter(([en, ar]) => ar && en.includes(" ") && source.includes(en));
  let out = text;
  for (const [en, ar] of inSource) {
    const words = ar.split(" "), firstEn = en.split(" ")[0];
    if (words.length !== 2 || words[0].length < 3 || bare(out).includes(bare(ar))) continue;
    if (inSource.some(([e, a]) => e !== en && a !== ar && a.split(" ").some((w) => bare(w) === bare(words[0])))) continue;
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // the source uses the first name alone, or with another surname: it isn't ours to complete
    if (new RegExp(`\\b${esc(firstEn)}\\b(?!${esc(en.slice(firstEn.length))})`).test(source)) continue;
    const first = esc(words[0]).replace(/[اأإآ]/g, "[اأإآ]");
    // only as a whole name in a list or a result: followed by punctuation, «على», «و…» or the end of the line
    out = out.replace(new RegExp(`(?<![\\u0621-\\u064A])(و?)${first}(?=\\s*(?:[،.()]|$)| على | و[\\u0621-\\u064A])`, "gm"), (_m, w) => w + ar);
  }
  return out;
}

/** An Arabic nickname or phrase between straight/curly single quotes («تشانينج 'ستاكس' لورينزو»,
 *  «شعر ب 'غضب بسيط'») — the source's ‘Stacks’ copied as is. Arabic uses «»; a lone ب/ل/ك before it
 *  goes inside the marks («بغضب بسيط»). INCIDENTS #1584. Idempotent. */
export function fixArabicSingleQuotes(text: string): string {
  return String(text).replace(/(?<=[ء-ي]) (?:([بلك]) )?['‘]([ء-ي][ء-ي ]{0,40}[ء-ي]|[ء-ي])['’](?=[\s،.؛:!؟)]|$)/g,
    (_m, pre: string | undefined, inner: string) => ` «${pre || ""}${inner}»`);
}

/** «علاقته برونسون ريد» (Oba Femi story, INCIDENTS #1683): the name starts with «ب», so the preposition «ب» was
 *  swallowed. Only full glossary names, and never one that reads right without its «ب» («علاقته بريا ريبلي»). */
let B_NAMES_RE: RegExp | null = null;
export function fixDroppedBeforeB(text: string): string {
  if (!/علاقت(?:ه|ها|هم|ي) ب/.test(text)) return text;
  if (!B_NAMES_RE) {
    try {
      const names = new Set(Object.values(JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>).map(String));
      const list = [...names].filter((v) => /^ب[\u0621-\u064A]+(?: [\u0621-\u064A]+)+$/.test(v) && !names.has(v.slice(1))).sort((a, b) => b.length - a.length);
      B_NAMES_RE = list.length ? new RegExp(`(علاقت(?:ه|ها|هم|ي) )(${list.join("|")})(?![\\u0621-\\u064A])`, "g") : /(?!)/g;
    } catch { B_NAMES_RE = /(?!)/g; }
  }
  return text.replace(B_NAMES_RE, "$1ب$2");
}

/** «الحضور القوي في الصالة» for "incredible crowds at the Forum" (Tony Khan story, INCIDENTS #1683): the venue is
 *  called "the Forum", and it was translated as a plain «the arena». The name comes back when the story lost it. */
export function forumIsAVenue(text: string, source: string): string {
  if (!/\b(?:at|in|inside|from) the (?:Kia )?Forum\b/.test(source) || /Forum|فورم|فوروم/.test(text)) return text;
  return text.replace(/(?<![\u0621-\u064A])((?:في|داخل|من) )الصالة(?= و|[،.؛]|$)/m, "$1صالة The Forum");
}

/** «من صالة One Civic Center Plaza في مدينة هارتفورد»: the source's «Venue:» line held the street address, not the name
 *  of a building (SmackDown guide, INCIDENTS #1774). The address goes and the city stays. */
export function addressIsNotVenue(text: string): string {
  return text.replace(/(?<![\u0621-\u064A])(من|في|داخل)\s+(?:صالة|ساحة|قاعة|ملعب)\s+(?:One|\d+)\s+(?:[A-Z][\w.'’]*\s+){0,4}(?:Plaza|Street|St\.?|Avenue|Ave\.?|Boulevard|Blvd\.?|Road|Rd\.?|Drive|Way|Parkway|Pkwy\.?)(?![A-Za-z])\s*[،,]?\s*(?:في|ب)\s*(?=مدينة)/g, "$1 ");
}

/** «أوبا فيمي يحدد موعد عودة مرتقبة» for "Oba Femi's Current WWE Return Timeline" (INCIDENTS #1774): the date came from a
 *  report, he only said «soon». A source title about a return timeline/date with no announcing verb is an expected date. */
export function returnDateNotAnnounced(title: string, sourceTitle: string | undefined | null): string {
  if (!sourceTitle || !/\breturn\s+(?:timeline|date|timetable|window)\b|\bexpected\s+(?:to\s+)?return\b/i.test(sourceTitle)) return title;
  if (/\b(?:reveals?|announces?|confirms?|sets?|gives?|shares?|says?|teases?|provides?|discloses?|declares?|names?)\b/i.test(sourceTitle)) return title;
  return title.replace(/^([^:،"«]{3,40}?)\s+[يت](?:حدد|كشف|علن|ؤكد)\s+(?:عن\s+)?موعد\s+عودت?(?:ه|ها|ة)(?:\s+(?:ال)?(?:مرتقبة|منتظرة|متوقعة|قريبة))?(?![ء-ي])/, "الموعد المتوقع لعودة $1");
}

/** «في مقابلة صحفية» for "During an interview on The Ariel Helwani Show" (INCIDENTS #1778): the source names the programme, so the
 *  story does too («مقابلة إذاعية» for Busted Open Radio, INCIDENTS #1779). Only when the source names exactly one, the story names none, and it isn't another news site's show. */
export function nameTheProgramme(body: string, sourceText: string | undefined | null): string {
  const src = String(sourceText || "").replace(/\s+/g, " ");
  // «وفي مقابلة صحفية» for "Speaking to Inside the Ropes" (INCIDENTS #1783): an outlet whose name has no «Show/Podcast/Radio»
  if (/\b(?:[Ss]peaking|spoke|interview(?:ed)?)\s+(?:to|with|by)\s+Inside [Tt]he Ropes\b/.test(src) && !/Inside The Ropes/i.test(body)) {
    return body.replace(/(?<![ء-ي])(و?)في مقابلة (?:صحفية|إذاعية)(?= ?[،.]| عن(?![ء-ي])| أن(?![ء-ي]))/, "$1في مقابلة مع Inside the Ropes");
  }
  // «In an interview with TVInsider» (INCIDENTS #1791)
  if (/\b(?:[Ss]peaking|spoke|interview(?:ed)?)\s+(?:to|with|by)\s+TV ?Insider\b/.test(src) && !/TV ?Insider/i.test(body)) {
    return body.replace(/(?<![ء-ي])(و?)في مقابلة (?:صحفية|إذاعية)(?= ?[،.]| عن(?![ء-ي])| أن(?![ء-ي]))/, "$1في مقابلة مع موقع TVInsider");
  }
  // «While speaking to Good Karma Wrestling in a new interview» (INCIDENTS #1833), «to Fox 32 Chicago» with its number (#1835): whoever is named there, outlet or host,
  // did the interview. Only when the source names one, and never another news site.
  const hosts = new Set([...src.matchAll(/\b[Ss]peaking (?:to|with) ((?:[A-Z][\w'’&]*)(?: (?:(?:of|the|and) )?[A-Z\d][\w'’&]*){0,5}) (?:in|during|for) an? (?:(?:new|recent|exclusive) )?interview\b/g)].map((m) => m[1]));
  if (hosts.size === 1 && !/Fightful|Ringside|Wrestling Inc|WrestleTalk|Sapp/i.test([...hosts][0]) && !body.includes([...hosts][0])) {
    const named = body.replace(/(?<![ء-ي])(و?)(?:في|خلال) (?:مقابلة (?:صحفية|إذاعية)(?: (?:جديدة|حديثة|أخيرة))?|لقاء (?:صحفي|إذاعي)(?: (?:جديد|حديث|أخير))?)(?= ?[،.:]| عن(?![ء-ي])| أن(?:ه|ها|هم)?(?![ء-ي]))/, (_m, w) => `${w}في مقابلة مع ${[...hosts][0]}`);
    if (named !== body) return named;
    const opened = nameInOpening(body, `في مقابلة مع ${[...hosts][0]}`);
    if (opened !== body) return opened;
  }
  // «during an interview with "Notsam Wrestling," but…» and Wrestling Inc's closing «please credit "Notsam Wrestling"» (INCIDENTS #1837):
  // the name is in quotes. A nickname («"Stone Cold" Steve Austin») is followed by the rest of the name, so it is never taken.
  const quotedNames = new Map([...src.matchAll(/\binterview(?:ed)? (?:with|on|by|for) (?:the )?["“]([A-Z][^"“”]{2,50}?),?["”](?! [A-Z])/g), ...src.matchAll(/\bplease credit ["“]([A-Za-z\d][^"“”]{2,50}?),?["”](?! (?:and|or|&) ["“])/g)].map((m) => m[1].trim().replace(/[.]$/, "").replace(/^[a-z]/, (c) => c.toUpperCase())).map((n) => [n.toLowerCase().replace(/^the /, ""), n] as const));
  // «please credit "Sports Illustrated's The Takedown on SI"»: the owner before the programme's own name is dropped (INCIDENTS #1842)
  const outlet = ([...quotedNames.values()][0] || "").replace(/^[A-Z][\w ]*['’]s (?=The [A-Z])/, "");
  if (quotedNames.size === 1 && !/Fightful|Ringside|Wrestling Inc|WrestleTalk|Sapp|\b(?:WWE|AEW|TNA|NXT|ROH|Raw|Smack[Dd]own|Dynamite|Collision)\b/i.test(outlet) && !body.toLowerCase().includes(outlet.replace(/^The /, "").toLowerCase()) && !/(?<![ء-ي])(?:برنامج|بودكاست|إذاعة)(?![ء-ي])/.test(body)) {
    const named = body.replace(/(?<![ء-ي])(و?)(?:في|خلال) (?:مقابلة (?:صحفية|إذاعية)(?: (?:جديدة|حديثة|أخيرة))?|(?:لقاء|حوار) (?:صحفي|إذاعي)(?: (?:جديد|حديث|أخير))?|تصريحات (?:صحفية|إذاعية))(?= ?[،.:]| عن(?![ء-ي])| [أإ]ن(?:ه|ها|هم)?(?![ء-ي]))/, (_m, w) => `${w}في مقابلة مع ${outlet}`);
    return named !== body ? named : nameInOpening(body, `في مقابلة مع ${outlet}`);
  }
  // «في أحد برامج البودكاست» for "Speaking on the Two Man Power Trip of Wrestling podcast," (INCIDENTS #1821)
  const casts = new Set([...src.matchAll(/\b(?:[Ss]peaking|spoke|[Aa]ppear(?:ed|ance|ing)|guest|interview|talk(?:ed|ing)|episode)\b(?:(?![.!?]\s)[^"“”]){0,40}?\b(?:on|of|with)\s+(?:the |his |her |their )?["“]?((?:[A-Z][\w'’&]*)(?:\s+(?:(?:of|the|and|with|to|in)\s+)?[A-Z][\w'’&]*){0,7})["”]?,?\s+[Pp]odcast\b/g)].map((m) => m[1]));
  if (casts.size === 1 && !/Fightful|Ringside|Wrestling Inc|WrestleTalk|Sapp/i.test([...casts][0]) && !body.includes([...casts][0])) {
    const named = body.replace(/(?<![ء-ي])أحد (?:برامج البودكاست|البودكاستات)(?![ء-ي])/, () => `بودكاست ${[...casts][0]}`);
    if (named !== body) return named;
    // «وفي تصريحات صحفية» for "During his appearance on Rick Rubin's Tetragrammaton podcast, MJF…" (INCIDENTS #2046): only when the sentence opens
    // with where he spoke, and the host before the podcast's own name is dropped
    const cast = [...casts][0], opener = src.match(/(?:^|[.!?]["”]?\s)(?:Speaking|While speaking|Appearing|While appearing|(?:During|In) (?:an?|his|her|their) (?:(?:new|recent|latest) )?(?:appearance|interview|guest appearance)) (?:on|with) [^.!?,]{3,80}? [Pp]odcast\b/);
    const own = cast.replace(/^(?:[A-Z][\w.-]*\s+){1,3}?[A-Z]?[\w.-]*['’]s\s+(?=[A-Z])/, "");
    if (opener && opener[0].includes(cast) && !/\b(?:WWE|AEW|TNA|NXT|ROH)\b/.test(own) && !body.includes(own) && !/(?<![ء-ي])(?:برنامج|بودكاست|إذاعة)(?![ء-ي])/.test(body)) {
      const said = body.replace(/(?<![ء-ي])(و?)في تصريحات صحفية(?: (?:جديدة|حديثة|أخيرة))?(?= ?[،.]| عن(?![ء-ي])| [أإ]ن(?:ه|ها|هم)?(?![ء-ي]))/, (_m, w) => `${w}في بودكاست ${own}`);
      if (said !== body) return said;
    }
  }
  const found = new Set([...src.matchAll(/\b(?:interview|[Ss]peaking|spoke|appear(?:ed|ance|ing)|guest|talk(?:ed|ing))\b(?:(?![.!?]\s)[^"“”]){0,60}?\b(?:on|with)\s+((?:[Tt]he )?(?:[A-Z][\w'’&]* ){1,4}(?:Show|Podcast|Radio))\b/g)]
    .map((m) => m[1].replace(/^the /, "The ")));
  // «في تصريحات صحفية» for "Speaking on Developmentally Speaking, London was asked": a name with no «Show/Podcast/Radio»,
  // taken only when the sentence opens with it and a comma closes it (INCIDENTS #1820)
  // «Speaking with Muscle Memory at The Big Event, Enzo…» and later «Speaking on Allenownz Wrasslin,» about November (INCIDENTS #1842): the first is
  // where he said it, a programme named after it is an older appearance
  const firstTalk = src.search(/(?:^|[.!?]["”]?\s)Speaking (?:to|with) [A-Z]/);
  if (!found.size) for (const m of src.matchAll(/(?:^|[.!?]["”]?\s)Speaking (?:(?:to|with) (?:(?:and )?[A-Z][\w'’.-]*,? ){1,8})?on ((?:[A-Z][\w'’&]* (?:(?:and|of|the|to|with|in) )?){0,4}[A-Z][\w'’&]*),/g)) {
    if (firstTalk >= 0 && m.index! > firstTalk) continue;
    // «Speaking on Coach and Bro, Russo…» (INCIDENTS #1838). «Speaking on Punk and Rollins,» is what he spoke about: those names
    // come back elsewhere in the source, a programme's halves don't. A wrestling show is never the programme.
    if (/\b(?:Raw|RAW|Smack[Dd]own|Dynamite|Collision|Rampage|Impact|iMPACT|Nitro)\b/.test(m[1])) continue;
    const rest = src.split(m[1]).join(" ");
    if (/ and /.test(m[1]) && m[1].split(" and ").some((half) => half.split(" ").some((w) => /^[A-Z]/.test(w) && new RegExp(`\\b${w}\\b`).test(rest)))) continue;
    if (!/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|X|Twitter|Instagram|Facebook|TikTok|YouTube|Twitch)$/.test(m[1])) found.add(m[1]);
  }
  // «أوضح خلال حديثه أن» for "During an episode of Marking Out with MVP and Dwayne Swayze, MVP was asked" (INCIDENTS #1832):
  // an episode of a talk programme, never of a wrestling show; the hosts after «with» are not part of the name
  if (!found.size) for (const m of src.matchAll(/(?:^|[.!?]["”]?\s)(?:During|On|In) (?:an?|the)(?: (?:recent|latest|new|newest|most recent))? episode of (?:the |his |her |their )?["“]?((?:[A-Z][\w'’&]*)(?: (?:(?:of|the|and|to|in) )?[A-Z][\w'’&]*){0,5})["”]?(?: with (?:(?:and )?[A-Z][\w'’.-]*,? ?){1,8})?,? ?(?=[A-Z][\w'’.-]* |he |she |the )/g)) {
    if (!/\b(?:Raw|RAW|Smack[Dd]own|Dynamite|Collision|Rampage|Impact|iMPACT|Fusion|Main Event|Evolve|Unreal|Dark Side|Saturday Night|Monday Night|Friday Night|Nitro|Thunder|Netflix)\b/.test(m[1])) found.add(m[1]);
  }
  // «في تصريحات صحفية» for "She appeared on Amazing Arizonans and shared that…", with the closing "please credit Amazing Arizonans"
  // (Nikki Bella, INCIDENTS #1996): both lines must give the same name, so a wrestling show she appeared on is never taken
  if (!found.size) for (const m of src.matchAll(/\bappeared on ((?:[A-Z][\w'’&]*)(?: (?:(?:of|the|and|to|in|with) )?[A-Z][\w'’&]*){0,6})(?= (?:and|where|to)\b|[,.])/g)) {
    if (src.includes(`please credit ${m[1]} `)) found.add(m[1]);
  }
  // «في لقاء صحفي» for "Speaking with TribSport while promoting…" or "During an interview with OutKick, Austin…" (INCIDENTS #1842): only a story
  // that already says it was an interview takes the name, so an on-screen talk between two wrestlers is never touched
  if (!found.size) {
    const spokenTo = new Set([...src.matchAll(/(?:^|[.!?]["”]?\s)(?:Speaking (?:to|with)|(?:During|In) an? (?:(?:new|recent|exclusive) )?interview with) (?:the )?((?:[A-Z][\w'’&]*)(?: (?:(?:of|the|and) )?[A-Z\d][\w'’&]*){0,4}) ?(?:,|(?:ahead of|while promoting|at|on (?:January|February|March|April|May|June|July|August|September|October|November|December))\b)/g)].map((m) => m[1]));
    const who = [...spokenTo][0] || "";
    if (spokenTo.size === 1 && !/Fightful|Ringside|Wrestling Inc|WrestleTalk|Sapp|\b(?:WWE|AEW|TNA|NXT|ROH)\b/i.test(who) && !body.includes(who) && !/(?<![ء-ي])(?:برنامج|بودكاست|إذاعة)(?![ء-ي])/.test(body)) {
      return body.replace(/(?<![ء-ي])(و?)(?:في|خلال) (?:مقابلة (?:صحفية|إذاعية)(?: (?:جديدة|حديثة|أخيرة))?|(?:لقاء|حوار) (?:صحفي|إذاعي)(?: (?:جديد|حديث|أخير))?)(?= ?[،.:]| عن(?![ء-ي])| [أإ]ن(?:ه|ها|هم)?(?![ء-ي]))/, (_m, w) => `${w}في مقابلة مع ${who}`);
    }
  }
  if (found.size !== 1) return body;
  const name = [...found][0];
  if (/Fightful|Ringside|Wrestling Inc|WrestleTalk|WWE|AEW|TNA|NXT|ROH|Sapp/i.test(name) || /(?<![ء-ي])(?:برنامج|بودكاست|إذاعة)(?![ء-ي])/.test(body) || body.includes(name.replace(/^The /, ""))) return body;
  const named = body.replace(/(?<![ء-ي])(و?)في (?:(?:مقابلة|تصريحات) (?:صحفية|إذاعية)|(?:لقاء|حوار) (?:صحفي|إذاعي))(?= ?[،.]| عن(?![ء-ي])| أن(?:ه|ها|هم)?(?![ء-ي]))/, `$1في برنامج ${name}`);
  if (named !== body) return named;
  // «أوضح روسو في تصريحاته أن» (INCIDENTS #1838)
  const remarks = body.replace(/(?<![ء-ي])(و?)في تصريحات(?:ه|ها)(?= ?[،.]| أن(?:ه|ها|هم)?(?![ء-ي]))/, `$1في برنامج ${name}`);
  if (remarks !== body) return remarks;
  const talk = body.replace(/(?<![ء-ي])(و?خلال حديث(?:ه|ها))(?= ?[،.]| أن(?:ه|ها|هم)?(?![ء-ي]))/, `$1 في برنامج ${name}`);
  // «تحدث المصارع بول لندن عن مسيرته» opens the story and never says where he spoke (INCIDENTS #1833)
  if (talk !== body) return talk;
  const about = body.replace(/^(\s*تحدثت?(?: (?!عن |مع |في |إلى |خلال )[ء-ي]+){1,6}) (?=عن )/, `$1 في برنامج ${name} `);
  return about !== body ? about : nameInOpening(body, `في برنامج ${name}`);
}

/** «أكد دايموند دالاس بيج أن…» and «استرجع ذا روك ذكريات طفولته عندما…» with no word on where it was said (INCIDENTS #1834): the
 *  outlet the source names goes into the opening sentence. Never when the story already speaks of an interview or a programme. */
function nameInOpening(body: string, where: string): string {
  if (/(?<![ء-ي])[وفبل]?(?:ال)?(?:مقابلة|حوار|لقاء|حديثه|حديثها|بودكاست|برنامج|تصريحات)(?![ء-ي])/.test(body)) return body;
  const said = body.replace(/^(\s*(?:أكد|كشف|أوضح|صرح|اعترف|ذكر)ت?(?: (?!عن |مع |في |إلى |خلال |عبر |على |أن )[ء-ي]+){1,8}) (?=أن(?:ه|ها)? )/, `$1 ${where} `);
  return said !== body ? said : body.replace(/^(\s*(?:استرجع|استعاد)ت?(?: (?!عن |مع |في |خلال |عبر )[ء-ي]+){1,4} ذكريات(?:ه|ها| [ء-ي]+(?:ه|ها))) (?=عندما |حين |مع |عن )/, `$1 ${where} `);
}

/** «فعالية عرض AEW Revolution الذي أقيم يوم 21 ديسمبر» for "AEW's December 21 Revolution rally" (INCIDENTS #1838): the rally was held to
 *  promote a show that is still months away, so the show itself was never «held» that day. And words said later, on a programme, were not
 *  said at the rally: «وجاءت هذه التصريحات خلال فعالية…» (INCIDENTS #1972). */
export function rallyIsNotTheShow(text: string, source: string): string {
  if (!/\brally\b/i.test(source)) return text;
  const onProgramme = /\b(?:appearance|appearing|speaking|spoke|interview) (?:on|with)\b/i.test(source);
  const said = onProgramme ? text.replace(/(?<![ء-ي])(التصريحات|تصريحاته|تصريحاتها) (?:خلال|في|أثناء) (?=(?:ال)?فعالية (?:الترويج|ترويجية|الترويجية|الجماهيرية|(?:ل)?عرض)(?![ء-ي]))/g, "$1 بعد ") : text;
  return said.replace(/(?<![ء-ي])([وبل]?)(?:ال)?فعالية(?: الجماهيرية| الترويجية| ترويجية| الترويج)? (?:ل)?عرض ((?:[A-Z][\w'’]*)(?: [A-Z\d][\w'’]*){0,4}) (?:الذي أقيم|التي أقيمت)(?![ء-ي])/g, (_m, w, show) => `${w === "ل" ? "لل" : `${w}ال`}فعالية الترويجية لعرض ${show} التي أقيمت`);
}

/** «لو كان فينس جالسا في غرفة التحكم» for "if Vince was still sitting at Gorilla" (INCIDENTS #1839): Gorilla is the spot right behind
 *  the curtain. A source that also mentions a control room or production truck is left alone. */
export function gorillaNotControlRoom(text: string, source: string): string {
  if (!/\bgorilla\b(?! monsoon)/i.test(source || "") || /\bcontrol room\b|\bproduction truck\b/i.test(source || "")) return text;
  return (text || "").replace(/(?<![ء-ي])في غرفة التحكم(?![ء-ي])/g, "خلف الستار في منطقة Gorilla");
}

/** «كشف ديف ميلتزر في تقرير صحفي» for "the December 21 edition of Wrestling Observer Radio" (INCIDENTS #1840): he said it on his radio
 *  programme. Only when the source names the programme and never the written newsletter, and the story doesn't name it yet. */
export function observerRadioNotReport(text: string, source: string): string {
  if (!/\bWrestling Observer Radio\b/.test(source || "") || /\bnewsletter\b/i.test(source) || /Observer/i.test(text || "")) return text;
  return (text || "").replace(/((?:ميلتزر|ألفاريز) )(?:في|عبر|خلال) تقرير(?: صحفي)?(?: (?:له|جديد|حديث))?(?= ?[،.]| عن(?![ء-ي])| أن(?:ه|ها|هم)?(?![ء-ي]))/, "$1في برنامج Wrestling Observer Radio");
}

/** «خرج من العرض محتفظا ببطولة AEW العالمية» for "MJF walked out of Worlds End with the AEW World Championship" (INCIDENTS #1838): the title
 *  was vacant and he won it. When the source never says he kept or defended a title, the story says only that he left with it. */
export function leftWithNotRetained(text: string, source: string): string {
  if (!/\b(?:walk(?:s|ed|ing)?|le(?:ft|aves?|aving)|came|comes?)\b[^.!?]{0,60}\b(?:with|as)\b[^.!?]{0,40}\b(?:champion(?:ship)?|title|belt|gold)\b/i.test(source)) return text;
  if (/\b(?:retain\w*|defen[cds]\w*|kept|keeps?|keeping|still (?:the )?[\w ]{0,20}champion|reigning|successful\w*)\b/i.test(source)) return text;
  return text.replace(/(?<![ء-ي])((?:خرج|غادر)ت? (?:من )?(?:ال)?عرض(?: [A-Z][\w'’]*(?: [A-Z\d][\w'’]*){0,4})?) محتفظ(ا|ة) ب(?=(?:بطولة|لقب|حزام)(?![ء-ي]))/g, (_m, left, g) => `${left} ${g === "ة" ? "وهي تحمل" : "وهو يحمل"} `);
}

/** «في عرض WWE Main Event الذي أقيم يوم 25 ديسمبر» in a story of 24 December, for "Wednesday's episode of WWE Main Event" (INCIDENTS #1843):
 *  a show already held can't be dated after the story. The day comes from the one weekday the source gives an episode, else it is
 *  dropped. A day the source itself writes is left alone, and so is a day that has already begun in Japan. */
export function heldAfterPublish(text: string, source: string, postDate: string): string {
  const posted = Date.parse(postDate);
  const src = String(source || "");
  if (!posted) return text;
  return String(text || "").replace(new RegExp(`(?<![ء-ي])((?:الذي أقيم|التي أقيمت)(?: مساء| ليلة)?) يوم (?:(?:${AR_WEEKDAYS.join("|")})،? )?(\\d{1,2}) (${AR_MONTHS.join("|")})(?: (20\\d\\d))?(?![ء-ي\\d])`, "g"), (all, held, d, mo, y) => {
    const m = AR_MONTHS.indexOf(mo);
    const day = Date.UTC(y ? +y : nearestYear(m, +d, new Date(posted)), m, +d);
    const away = day - 9 * 3600_000 - posted;
    if (away <= 0 || away > 60 * 86400_000) return all;
    const en = new Date(day).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    if (new RegExp(`\\b${en.slice(0, 3)}[a-z]*\\.? ${+d}(?!\\d)|(?<!\\d)${m + 1}/${+d}(?!\\d)`, "i").test(src)) return all;
    const named = [...new Set([...src.matchAll(/(?<!\b(?:next|coming|upcoming) )\b(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day(?:['’]s|&#8217;s| night['’]s) (?:[\w-]+ )?(?:episode|edition|show|taping|broadcast)\b/g)].map((x) => `${x[1]}day`.toLowerCase()))];
    if (named.length !== 1) return held;
    // the source counts in American days
    const us = new Date(posted - 5 * 3600_000);
    const back = (us.getUTCDay() - EN_WEEKDAYS.findIndex((w) => named[0].startsWith(w.toLowerCase())) + 7) % 7;
    const aired = new Date(us.getTime() - back * 86400_000);
    return `${held} يوم ${aired.getUTCDate()} ${AR_MONTHS[aired.getUTCMonth()]}`;
  });
}

/** «شهد عرض WWE SmackDown الذي أقيم مساء الأول من يناير 2027» on 29 December, for a show taped after RAW (INCIDENTS #1942): a taped show
 *  whose day on air is still to come was recorded, and airs that day. */
export function tapedNotHeld(text: string, sourceTitle: string, postDate: string): string {
  const posted = Date.parse(postDate);
  if (!posted || !/\bspoilers?\b|\btap(?:ing|ings|ed)\b/i.test(sourceTitle || "")) return text;
  const re = new RegExp(`(?<![ء-ي])(الذي أقيم|التي أقيمت)(?: مساء| ليلة)?(?: يوم)?(?: (?:${AR_WEEKDAYS.join("|")})،?)? (?:(\\d{1,2})|(الأول) من) (${AR_MONTHS.join("|")})(?: (20\\d\\d))?(?![ء-ي\\d])`, "g");
  return String(text || "").replace(re, (all, held, d, _first, mo, y) => {
    const m = AR_MONTHS.indexOf(mo);
    const day = d ? +d : 1;
    if (Date.UTC(y ? +y : nearestYear(m, day, new Date(posted)), m, day) - 9 * 3600_000 <= posted) return all;
    return `${held === "الذي أقيم" ? "المسجل الذي يذاع" : "المسجلة التي تذاع"} يوم ${day} ${mo}${y ? ` ${y}` : ""}`;
  });
}

/** «ماكنزي مورغان وليفيا … بعد فوزهم» above «🏆 **الفائزات:**» (NWA Powerrr, INCIDENTS #1942): the winners are women, so are their pronouns. */
export function womenWinnersPronouns(body: string): string {
  return String(body || "").replace(/(^\*\*[^\n]*\*\*[ \t]*\n+)((?:(?!\*\*|🏆)[^\n]*\n+)+)(?=🏆 \*\*الفائزات:)/gm, (_m, head: string, prose: string) =>
    head + prose.replace(/(?<![ء-ي])([وفبل]?)(فوز|تغلب|تفوق|لقب|ألقاب)هم(?![ء-ي])/g, "$1$2هن"));
}

/** «وخلال ظهور في برنامج Self-Made Sessions، كشف عن تفاصيل…» (Giulia, INCIDENTS #1952): the text never says who spoke. */
export function speakerlessAppearance(body: string): string | null {
  const m = String(body || "").match(/(?<![ء-ي])[وف]?(?:خلال|في)\s+(?:ظهور|حديث|لقاء|مقابلة)\s+(?:في|على|عبر)\s+(?:برنامج|بودكاست|قناة)[^،.\n]{2,60}،\s+(?:كشف|أوضح|أكد|قال|ذكر)\s+(?:عن|أن|إن)(?![ء-ي])/);
  return m ? m[0] : null;
}

/** «بعد أسابيع قليلة من الجدل» for "less than two weeks later" (Kayla Braxton, INCIDENTS #1944): nine days are «أيام» (no dual «أسبوعين», the site never writes one).
 *  Only when the source speaks of no longer span in weeks. */
export function underTwoWeeksNotFewWeeks(text: string, source: string): string {
  const src = String(source || "");
  if (!/\b(?:less than|under|not even) two weeks\b/i.test(src) || /\b(?:few|several|couple of|many|three|four|five|six|[3-9]) weeks\b|\bweeks (?:ago|after|later|before)\b/i.test(src.replace(/\b(?:less than|under|not even) two weeks\b/gi, ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])(بعد|قبل) (?:أسابيع قليلة|بضعة أسابيع|عدة أسابيع)(?![ء-ي])/g, "$1 أيام");
}

/** «سعيد برؤية ابنتي شارلوت فلير» in a quote that says "The Queen" (INCIDENTS #1942): a quote carries his words, not our knowledge. */
export function queenNotDaughter(text: string, source: string): string {
  const src = String(source || "");
  if (!/\bThe Queen\b/.test(src) || /\bmy (?:\w+ )?daughter\b/i.test(src)) return text;
  return String(text || "").replace(/«[^»]*»/g, (q) => q.replace(/(?<![ء-ي])ابنتي (?=شارلوت)/g, "الملكة "));
}

/** «رأى فريق العمل أن التوقيت لم يكن مناسبا» in a hated/loved review that never says whose crew it is (INCIDENTS #1847): the first
 *  mention gets the outlet's name when the source speaks of "the Wrestling Inc. crew". */
export function reviewCrewNamed(body: string, source: string): string {
  const text = String(body || "");
  const src = String(source || "");
  // «إليكم أبرز ما تميز به العرض» with nothing about whose opinion it is, 11 reviews (INCIDENTS #1942): the opening says it
  if (/\bthings we (?:hated|loved)\b/i.test(src) && /\bWrestling Inc\b|\bWINC\b/.test(src) && !/Wrestling ?Inc|فريق العمل/i.test(text)) {
    const paras = text.split(/\n{2,}/);
    const first = paras.findIndex((x) => /^\s*(?:[-*#]|\d+[.)]|[^\n]{1,40}(?:\n|$))/.test(x));
    const at = (first < 0 ? paras.length : first) - 1;
    if (at < 0 || !/[.!؟]\s*$/.test(paras[at])) return text;
    paras[at] = `${paras[at].trimEnd()} وهذه الآراء لفريق عمل موقع Wrestling Inc.`;
    return paras.join("\n\n");
  }
  if (!/\bWrestling Inc\.? (?:crew|staff|team)\b/i.test(String(source || "")) || /Wrestling ?Inc/i.test(text)) return text;
  return text.replace(/(?<=(?<![ء-ي])(?:رأى|يرى|شعر|يشعر|اعتبر|يعتبر|وجد|أشاد|انتقد|قال|أكد|أوضح) )فريق العمل(?![ء-ي])/, "فريق عمل موقع Wrestling Inc.");
}

/** «لخوض نزال ثلاثي ضد ميستيكو وماسكارا دورادا ومايك بيلي» for a "trios match" (INCIDENTS #1852): three against three is
 *  «نزال فرق سداسي»; «نزال ثلاثي» is a Triple Threat. Only when the source names no three-way of any kind. */
export function triosNotTripleThreat(text: string, source: string): string {
  const src = String(source || "");
  if (!/\btrios (?:match|bout|action|tag)/i.test(src) || /\b(?:triple[-\s]threat|(?:three|3)[-\s](?:way|corners?))\b/i.test(src)) return text;
  return String(text || "")
    .replace(/(?<![ء-ي])([وفبلك]?)النزال الثلاثي(?![ء-ي])/g, "$1نزال الفرق السداسي")
    .replace(/(?<![ء-ي])للنزال الثلاثي(?![ء-ي])/g, "لنزال الفرق السداسي")
    .replace(/(?<![ء-ي])([وفبلك]?)نزال(ا?) ثلاثي(ا?)(?![ء-ي])/g, (_m, p, a, b) => `${p}نزال${a} فرق سداسي${b}`.replace("نزالا فرق سداسيا", "نزال فرق سداسيا"));
}

/** «تسعى بايلي لترسيخ لقب جديد لها» for "trying to establish a new nickname" (INCIDENTS #1859): on a wrestling site «لقب» reads as a
 *  championship. Only when the source speaks of a nickname and of no new title, belt or champion. */
export function nicknameNotTitle(text: string, source: string): string {
  const src = String(source || "");
  if (!/\bnew (?:nickname|moniker)\b/i.test(src) || /\bnew (?:[\w'’-]+ ){0,4}(?:titles?|championships?|belts?|champions?)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبلك]?)لقب(ا?) جديد(ا?)(?![ء-ي])/g, "$1اسم شهرة جديد$3");
}

/** «برودي كينج» and then «وسيطر كينغ» two lines later (Dragunov story, INCIDENTS #2038): a surname standing alone takes the letters its full name
 *  has in the same story. Only ج/غ differ, and never when the other spelling belongs to somebody else the story names («كايلون كينغ»). */
export function oneSurnameSpelling(body: string, names: string[], title = ""): string {
  let out = String(body || "");
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const has = (n: string) => new RegExp(`(?<![ء-ي])[وفبلك]?${esc(n)}(?![ء-ي])`).test(`${title}\n${out}`);
  const here = [...new Set(names)].filter((n) => / [ء-ي]*[جغ][ء-ي]*$/.test(n) && has(n));
  const firsts = new Set(names.filter((n) => n.includes(" ")).map((n) => n.split(" ")[0]));
  for (const name of here) {
    const last = name.split(" ").pop()!;
    if (last.length < 4) continue;
    const other = last.replace(/[جغ]/g, (c) => (c === "ج" ? "غ" : "ج"));
    if (here.some((n) => n.split(" ").includes(other)) || names.includes(other)) continue;
    // right after another first name («إيدي كينغ») it is another person, and then the lone surname may be that person's too
    const written = [...out.matchAll(new RegExp(`(?<![ء-ي])(?:([ء-ي]+) )?[وفبلك]?${esc(other)}(?![ء-ي])`, "g"))].map((m) => m[1] || "");
    if (written.some((w) => w !== name.split(" ").slice(-2)[0] && (firsts.has(w) || firsts.has(w.replace(/^[وفبلك]/, ""))))) continue;
    out = out.replace(new RegExp(`(?<![ء-ي])([وفبلك]?)${esc(other)}(?![ء-ي])`, "g"), (_m, pre: string) => pre + last);
  }
  return out;
}

/** «انتقد خسارتي جيريكو أمام نيك واين» and «بعد هزيمتي شافير أمام موني» for "two losses" (INCIDENTS #2038): the dual before a name is hard to
 *  read, and looks like «my loss». Outside quotes, and only when the source counts two. */
export function twoLossesPlain(text: string, source: string): string {
  if (!/\btwo (?:\w+ ){0,2}(?:losses|defeats)\b|\blost (?:\w+ ){0,4}twice\b/i.test(String(source || ""))) return String(text || "");
  return String(text || "").split(/(«[^»]*»)/).map((p, i) => i % 2 ? p
    : p.replace(/(?<![ء-ي])([وفبل]?)(?:خسارتي|هزيمتي) ([ء-ي]+(?: [ء-ي]+){0,2}?) (?=أمام )/g, "$1خسارة $2 مرتين ")).join("");
}

/** «مينا شيراكاوا ولي موريارتي يدافعون عن لقبهم» reads as one belt they share; each won her and his own match (ROH TV, INCIDENTS #2038). */
export function ownBeltsInTitle(title: string, body: string): string {
  const t = String(title || "");
  const m = t.match(/(?:^|[:،]\s*)([^:،]+?) و([ء-ي][^:،]*?) (?:يدافعون عن |يحتفظون ب)لقبهم(?![ء-ي])/);
  if (!m) return t;
  const winners = String(body || "").split("\n").filter((l) => /^🏆/.test(l.trim()));
  const a = winners.findIndex((l) => l.includes(m[1].trim())), b = winners.findIndex((l) => l.includes(m[2].trim()));
  return a < 0 || b < 0 || a === b ? t : t.replace("يدافعون عن لقبهم", "يدافعون عن ألقابهم").replace("يحتفظون بلقبهم", "يحتفظون بألقابهم");
}

/** «وأوضح لي أنه كان مترددا» for "Lee admitted that…" (Dragon Lee, INCIDENTS #1861): the surname alone reads as «to me». Outside quotes,
 *  after a speaking or acting verb, it becomes the full name — only when the story names exactly one person whose surname is «لي». */
export function fullNameForLee(body: string, names: Record<string, string>): string {
  const text = String(body || "");
  const people = [...new Set(Object.values(names))].filter((n) => / لي$/.test(n) && new RegExp(`(?<![ء-ي])[وفبلك]?${n}(?![ء-ي])`).test(text));
  if (people.length !== 1) return text;
  const verbs = "أوضح|أشار|قال|أكد|كشف|ذكر|أضاف|صرح|تحدث|اعترف|روى|شرح|تابع|اختتم|واصل|علق|رد|شدد|نفى|لفت|قارن|استعاد|تطرق|أعرب|عبر|استذكر|وصف|رأى|فاز|خسر|واجه|يوضح|يشير|يقول|يؤكد|يكشف|يذكر|يضيف|يصرح|يتحدث|يعترف|يروي|يشرح|يتابع|يختتم|يواصل|يعلق|يرد|يشدد|يرى|يتذكر|يواجه";
  const lone = new RegExp(`(?<![ء-ي])([وف]?(?:${verbs})) لي(?![ء-ي])`, "g");
  return text.split("\n").map((line) => /^\s*>/.test(line) ? line
    : line.split(/(«[^»]*(?:»|$)|"[^"]*(?:"|$)|“[^”]*(?:”|$))/).map((part, i) => i % 2 ? part : part.replace(lone, `$1 ${people[0]}`)).join("")).join("\n");
}

/** «كشف الاستراتيجية القاسية لفينس مكمان…» for "X's Strategy … Revealed" (INCIDENTS #1863): the title hides who revealed it while the story opens
 *  with «كشف ديفون دادلي…». The name goes first — only when the opening words are a glossary name and the title does not have it yet. */
export function revealerInTitle(title: string, body: string, names: Record<string, string>): string {
  const t = String(title || "");
  const m = t.match(/^(?:كشف|الكشف (?=عن ))\s*(.+)$/);
  const open = String(body || "").trim().match(/^كشف(ت?) (?:(?:المصارعة?|النجمة?|الأسطورة) )?(.{3,60})/);
  if (!m || !open) return t;
  const who = Object.values(names).filter((n) => n.includes(" ") && open[2].startsWith(`${n} `)).sort((a, b) => b.length - a.length)[0];
  return !who || t.includes(who) ? t : `${who} ${open[1] ? "تكشف" : "يكشف"} ${m[1]}`;
}

/** «تعليق سبيدبول مايك بيلي على انضمام مصارع جديد إلى اتحاد AEW» hides the news itself: who joined (Mustafa Ali, INCIDENTS #2012). The title
 *  takes the name — only when the story says exactly one glossary name joined, arrived or appeared. */
export function newcomerNamed(title: string, body: string, names: Record<string, string>): string {
  const t = String(title || "");
  const vague = /(?<![ء-ي])((?:انضمام|وصول|ظهور|التعاقد مع|تعاقد [A-Z]+ مع) )(?:مصارعة? جديدة?|نجمة? جديدة?)(?= (?:إلى|في|مع|ل)[ء-ي]*(?: |$))/;
  if (!vague.test(t)) return t;
  const known = [...new Set(Object.values(names))].filter((n) => /^[ء-ي]+(?: [ء-ي]+)+$/.test(n)).sort((a, b) => b.length - a.length);
  const who = new Set<string>();
  for (const m of String(body || "").matchAll(/(?<![ء-ي])[وفبل]?(?:انضمام|وصول|ظهور|انضم|انضمت) (?:(?:المصارعة?|النجمة?) )?(?=([^\n]{3,60}))/g)) {
    const n = known.find((k) => m[1].startsWith(k) && !/[ء-ي]/.test(m[1][k.length] || ""));
    if (n) who.add(n);
  }
  const [name] = [...who];
  return who.size !== 1 || t.includes(name) ? t : t.replace(vague, (_m, pre: string) => pre + name);
}

/** «الكشف عن المشاركة الأخيرة في نزال السلالم…» for "Final Entrant Revealed for …" (Kelani Jordan, INCIDENTS #1992): it reads as somebody's last match
 *  and hides the name. The title names the entrant — only when the opening paragraph says exactly one glossary name joined or was chosen. */
export function finalEntrantNamed(title: string, body: string, names: Record<string, string>): string {
  const t = String(title || "");
  const m = t.match(/^(?:كشف|الكشف عن|الإعلان عن|إعلان) (?:هوية |اسم )?(?:المشارك الأخير|المشارك(ة) الأخيرة) في (.+)$/);
  if (!m) return t;
  const open = String(body || "").trim().split("\n")[0];
  const known = Object.values(names).filter((n) => n.includes(" ")).sort((a, b) => b.length - a.length);
  const who = new Set<string>();
  for (const j of open.matchAll(/(?<![ء-ي])(?:انضمام|اختيار|إضافة|يختار|اختار) (?:(?:المصارعة?|النجمة?) )?/g)) {
    const rest = open.slice(j.index! + j[0].length);
    const n = known.find((k) => rest.startsWith(k) && !/^[ء-ي]/.test(rest.slice(k.length)));
    if (n) who.add(n);
  }
  if (who.size !== 1) return t;
  const [name] = who;
  return t.includes(name) ? t : m[1] ? `${name} تكمل قائمة المشاركات في ${m[2]}` : `${name} يكمل قائمة المشاركين في ${m[2]}`;
}

/** «سيعود إلى الحلبة قريبا» for "I'll be back when I'm back" (Logan Paul, INCIDENTS #1867): the word «قريبا» goes when the source gives no time at all. */
export function returnSoonNotInSource(text: string, source: string): string {
  if (/\b(?:soon|sooner|shortly|near(?:ly|ing)?|close|closer|imminent|before long|any (?:day|time|week)|(?:next|coming|few|couple(?: of)?) (?:days?|weeks?|months?)|around the corner|not (?:too )?far|very quickly|days|weeks)\b/i.test(source)) return text;
  return text.replace(/(?<![ء-ي])((?:و|ف)?(?:سيعود|ستعود|سأعود|سنعود)(?![ء-ي])[^.،؛:!؟\n]{0,45}?) قريبا(?: جدا)?(?![ء-ي])/g, "$1");
}

/** «رسالة صوتية» for a recording (Toni Storm's tape, INCIDENTS #1872): a voicemail only when the source has one. The plural keeps the feminine agreement of the words after it. */
export function voicemailNotInSource(text: string, source: string): string {
  const src = String(source || "");
  if (/\bvoice[- ]?(?:mails?|messages?|notes?|memos?)\b|\baudio messages?\b|\bleft (?:\w+ ){0,3}messages?\b/i.test(src) || !/\b(?:recordings?|tapes?)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبل]?)رسالة صوتية(?![ء-ي])/g, "$1تسجيلات صوتية");
}

/** «وفاة سينتيلا على الفور» when the source only says the crash killed her (INCIDENTS #1870): «على الفور» after a death goes unless the source says so. */
export function diedInstantlyNotInSource(text: string, source: string): string {
  if (/\b(?:instant(?:ly|aneously)?|immediate(?:ly)?|on the spot|at the scene|on impact|on site|outright)\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])((?:[وف]?(?:توفي|توفيت|لقي|لقيت|قتل|قتلت)|[وفبل]?(?:وفاة|مصرع|مقتل))(?![ء-ي])[^.؛:!؟\n]{0,80}?)،? (?:على الفور|في الحال)(?![ء-ي])/g, "$1");
}

/** «نزال الموت» for a "Texas Death Match" (INCIDENTS #1865): the match has a name, so it is written like every other story writes it — only when
 *  the source names that match and no other kind of deathmatch. */
export function texasDeathNamed(text: string, source: string): string {
  const src = String(source || "");
  if (!/\bTexas Death\s?match\b/i.test(src) || /\b(?:barbed[- ]wire|light[- ]tubes?|exploding|no[- ]ropes?|gladiator|glass|cage of death|roman)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وف]?[بلك]?)(نزال) (?:الموت|موت)(?: في تكساس)?(?![ء-ي])/g, "$1$2 Texas Death");
}

/** «في أحد عروض WWE Live» in the title of a story about Wrestlepalooza (INCIDENTS #1862): the source's headline said only "WWE Live Event" and its
 *  text names the big show. The title takes that name — only when the source names one big show as the place, the story names it too, and the
 *  source's text never speaks of a live event or a house show itself. */
export function bigShowNotLiveEvent(title: string, body: string, rawTitle: string, source: string): string {
  const text = String(source || "").split(String(rawTitle || "\0")).join(" ");
  if (!/\bWWE Live Event\b/i.test(String(rawTitle || "")) || /\b(?:live events?|house shows?)\b/i.test(text)) return title;
  const shows = "Wrestlepalooza|WrestleMania|SummerSlam|Survivor Series|Royal Rumble|Money in the Bank|Elimination Chamber|Clash in Paris|Crown Jewel|Night of Champions|Backlash|Bad Blood|Evolution|Saturday Night's Main Event";
  const at = new Set([...text.matchAll(new RegExp(`\\b(?:at|during|after) (?:WWE )?(${shows})\\b`, "gi"))].map((m) => m[1].toLowerCase()));
  if (at.size !== 1) return title;
  const name = shows.split("|").find((s) => at.has(s.toLowerCase()))!;
  if (!String(body || "").toLowerCase().includes(name.toLowerCase())) return title;
  return String(title || "").replace(/(?:أحد عروض|عرض) WWE Live(?: Event)?(?![A-Za-z])/g, `عرض ${name}`);
}

/** «غياب آيو سكاي عن الحلبات لأسباب مرضية» when the source only says she "is out for the foreseeable future" (INCIDENTS #1843): the
 *  reason is dropped unless the source speaks of health at all. */
export function healthReasonNotInSource(text: string, source: string): string {
  if (!source || /\b(?:health\w*|medical\w*|ill|illness\w*|sick\w*|injur\w*|hurt|flu|virus|infection|covid\S*|surger\w*|surgical\w*|hospital\w*|concuss\w*|cleared|clearance|disease|cancer|condition|doctors?|pregnan\w*|recover\w*|rehab\w*|torn|tore|broken?|fractur\w*)\b/i.test(source)) return text;
  return String(text || "").replace(/ (?:لأسباب|لظروف|بسبب ظروف) (?:مرضية|صحية|طبية)(?![ء-ي])/g, "");
}

/** «من بين هؤلاء المصارعين كريستيان كيج» for "One of them was not Christian Cage" (ladder matches report, INCIDENTS #1834): the
 *  source says he is NOT one of them. The denial comes back in every sentence that lists him among them. */
export function notOneOfThem(text: string, source: string, names: Record<string, string>): string {
  let out = String(text || "");
  for (const m of String(source || "").matchAll(/\b(?:one|any|none) of (?:them|those|the (?:\w+ )?wrestlers) (?:(?:was|is)(?: not|n['’]t)) ([A-Z][\w'’.-]*(?: [A-Z][\w'’.-]*){0,3})/gi)) {
    const words = m[1].split(" ");
    let ar = "";
    for (let n = words.length; n && !ar; n--) ar = names[words.slice(0, n).join(" ").replace(/[.]$/, "")] || "";
    if (!ar) continue;
    const group = "(?:بين )?(?:هؤلاء(?: (?:المصارعين|النجوم|الثلاثة))?|المصارعين الثلاثة)|بينهم";
    out = out.replace(new RegExp(`(?<![ء-ي])(أن )?(و?)(من (?:${group}) ${ar})(?![ء-ي])`, "g"), (_m, that, and, rest) => `${that ? "أنه " : ""}${and}ليس ${rest}`);
  }
  return out;
}

/** «جون سينا نجم WWE يؤكد أن…» for "WWE's John Cena Confirms…" (INCIDENTS #1776): the possessive is the site's way to open a
 *  headline; after a name everyone knows it only makes the Arabic title clumsy. */
export function dropPromotionAfterName(title: string, sourceTitle: string | undefined | null): string {
  const promo = /^\s*(WWE|AEW|TNA|ROH|NXT)['’]s\s/.exec(sourceTitle || "")?.[1];
  if (!promo) return title;
  return title.replace(new RegExp(`^((?:[ء-ي]+ ){1,4})نجمة? (?:اتحاد )?${promo} (?=[يت][ء-ي]+)`), "$1");
}

/** «ام جيه اف يتعاون مع معلم تمثيل أسبوعيا للتحول إلى التمثيل» for "MJF Is Working With An Acting Teacher Every Week"
 *  (INCIDENTS #1775): the title says he is leaving wrestling, the source says he does both. A career change the source
 *  never mentions goes from the title. */
export function careerChangeNotInSource(title: string, source: string): string {
  if (/\b(?:transition\w*|leav(?:e|es|ing)|left|quit\w*|retir\w*|switch\w*|full[- ]time (?:actor|acting|movie|film|hollywood)|mov(?:e|es|ing|ed) (?:in)?to|pivot\w*|career change|step(?:s|ping|ped)? away|walk(?:s|ing|ed)? away)\b/i.test(source)) return title;
  const out = title.replace(/\s+(?:تمهيدا\s+)?لل(?:تحول|انتقال)\s+(?:الكامل\s+)?(?:إلى|نحو)\s+(?:عالم\s+|مجال\s+)?(?:التمثيل|السينما|هوليوود|الغناء|الموسيقى|الملاكمة|السياسة)(?![ء-ي])/g, "").trim();
  return out.split(/\s+/).length >= 4 ? out : title;
}

/** «يختار مرسيدس موني كأفضل مصارعة في AEW» for "AEW's MVP of 2026" (INCIDENTS #1684): the MVP is picked from the whole
 *  roster (Jon Moxley was the runner-up), and «أفضل مصارعة» says best among the women only. Not the wrestler named MVP. */
export function mvpIsWholeRoster(text: string, source: string): string {
  if (!/\bmost valuable (?:wrestler|performer|player)\b|['’]s (?:\d{4} )?MVP\b|\bMVP (?:of|for) (?:the year|\d{4}|AEW|WWE|TNA)\b/i.test(source) || /\bwom[ae]n['’]s MVP\b/i.test(source)) return text;
  // «كأفضل مصارعة لعام 2026», with no promotion after it, went past this (INCIDENTS #1903): the only promotion in the source is the one meant.
  const promos = new Set(source.match(/\b(?:WWE|AEW|TNA|ROH|NJPW|AAA|CMLL|MLW|NXT)\b/g) || []);
  const roster = promos.size === 1 ? [...promos][0] : "الاتحاد";
  return text.replace(/(?<![\u0621-\u064A])ك?أفضل مصارعة في ((?:اتحاد )?[A-Z]{3,4})(?![A-Za-z])/g, "الأفضل بين نجوم $1")
    .replace(/(?<![\u0621-\u064A])ك?أفضل مصارعة (?:لعام|في عام|خلال عام|في) (?=20\d\d(?!\d))/g, `الأفضل بين نجوم ${roster} لعام `);
}

/** «أشاد بإيليا دراغونوف على أدائه الحالي في WWE» for "for his current work in AEW" (Tony Khan story, INCIDENTS #1685): the
 *  promotion was swapped. When the source ties every "current work/run in X" to one promotion, the Arabic says that one. */
export function currentWorkPromotion(text: string, source: string): string {
  const promos = new Set([...String(source || "").matchAll(/\b(?:current|recent) (?:\w+ )?(?:work|run|stint|performances?|form) (?:in|with|at|for) (?:the )?(WWE|AEW|TNA|ROH|NJPW|AAA|CMLL|MLW|NXT)\b/g)].map((m) => m[1]));
  if (promos.size !== 1) return text;
  const [right] = promos;
  return text.replace(/((?:أدائ|عمل|مستوا|مسيرت|فترت)(?:ه|ها|هم)\s+(?:الحالي|الحالية|الأخير|الأخيرة)\s+(?:في|مع|داخل)\s+(?:اتحاد\s+)?)(?:WWE|AEW|TNA|ROH|NJPW|AAA|CMLL|MLW|NXT)(?![A-Za-z ]*[A-Za-z])/g, `$1${right}`);
}

/** «بطولة WWE العالمية للسيدات» mixes the two women's titles (Bayley story and eleven others, INCIDENTS #1687): the Women's
 *  World Championship (RAW) is «بطولة العالم للسيدات», the WWE Women's Championship (SmackDown) is «بطولة WWE للسيدات». */
export function womensTitleFromSource(text: string, source: string): string {
  const world = /\bWomen['’]?s World (?:Champion|Title)/i.test(source);
  const wwe = /\bWWE Women['’]?s (?:Champion|Title)/i.test(source);
  if (!world && !wwe) return text;
  const out = text.replace(/(بطول[ةات]+|لقب) WWE العالمي(?:ة)? للسيدات/g, (_m, w) => world ? `${w} العالم للسيدات` : `${w} WWE للسيدات`);
  // «ليف مورغان تدافع عن بطولة WWE للسيدات» for "WWE Women's World Title" (INCIDENTS #1799): when the source names only the
  // world title (no other "Women's Championship" in it), «بطولة WWE للسيدات» is the SmackDown title it never mentions.
  if (!world || wwe || /\bWomen['’]?s (?:Champion|Title)/i.test(source)) return out;
  return out.replace(/(بطول[ةات]+|لقب|بطلة) WWE للسيدات(?![ء-ي])/g, "$1 العالم للسيدات");
}

/** The men's tag titles are two belts: the World Tag Team Championship (RAW) is «بطولة العالم للفرق», the WWE Tag Team
 *  Championship (SmackDown) is «بطولة WWE للفرق». The 28 December RAW card put the SmackDown belt on Evans and Penta
 *  (INCIDENTS #1806); «WWE World Tag Titles» without «Team» slipped past (INCIDENTS #1816). Only when the source names no tag title but WWE's world one; the women's belt is never touched. */
export function worldTagTitleFromSource(text: string, source: string): string {
  // «بطولة WWE للفرق» for "WWE Raw Tag Team Championships", a third belt (Gable and Otis in 2022, INCIDENTS #2012): only when it is the one tag title in the source
  const brands = new Set([...String(source || "").matchAll(/\b(Raw|SmackDown) Tag(?: Team)? (?:Champion|Title)/gi)].map(m => /raw/i.test(m[1]) ? "RAW" : "SmackDown"));
  if (brands.size === 1 && !/\bTag(?: Team)? (?:Champion|Title)/i.test(String(source).replace(/\b(?:Raw|SmackDown) Tag(?: Team)? (?:Champion|Title)/gi, "").replace(/(?:we're|they're|were|became|are|as) Tag Team Champions/gi, "")))
    return text.replace(/(بطول[ةات]+|لقب|ألقاب) WWE للفرق(?! (?:للسيدات|النسائية))(?![ء-ي])/g, `$1 ${[...brands][0]} للفرق`);
  const src = String(source || "").replace(/\bWWE World Tag/gi, "World Tag");
  if (!/\bWWE\b/.test(String(source || ""))) return text;
  const others = src.replace(/(?<!\b(?:AEW|TNA|ROH|MLW|AAA|GCW|NWA|CMLL|Knockouts|Women['’]?s) )\bWorld Tag (?:Team )?(?:Champion|Title)/gi, "");
  if (others === src || /\bTag(?: Team)? (?:Champion|Title)/i.test(others)) return text;
  return text.replace(/(بطول[ةات]+|لقب|ألقاب) WWE (?:العالمي(?:ة)? )?للفرق(?! (?:للسيدات|النسائية))(?![ء-ي])/g, "$1 العالم للفرق");
}

/** «نزالا يجمع بين كيني أوميغا والمنافس يوتا تسوجي»: Tsuji is the champion, Omega challenges him (INCIDENTS #1817). A man the
 *  source marks «(c)» and never as the challenger is «البطل», not «المنافس». `names` is the glossary (English → Arabic). */
export function championCalledRival(text: string, source: string, names: Record<string, string>): string {
  let out = String(text || "");
  if (!/(?<![ء-ي])و?المنافس\s/.test(out)) return out;
  for (const m of String(source || "").matchAll(/([A-Z][\p{L}'.-]*(?:[ \t]+[A-Z][\p{L}'.-]*){0,3})\s*\((?:c|C)\)/gu)) {
    const words = m[1].trim().split(/\s+/);
    for (let i = 0; i < words.length; i++) {
      const ar = names[words.slice(i).join(" ")];
      if (!ar) continue;
      const esc = ar.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out = out.replace(new RegExp(`(?<![ء-ي])(و?)المنافس(?=\\s+${esc}(?![ء-ي]))`, "g"), "$1البطل");
      break;
    }
  }
  return out;
}

/** «هزم كيفن أوينز غونتر.» above «🏆 **الفائز:** كيفن أوينز» (Nashville results, INCIDENTS #1993): two names with nothing between
 *  them had the whole report refused (glued_result_names). The winner's line says where the first name ends, so the line becomes
 *  «فاز كيفن أوينز على غونتر.». Any line whose first name is not exactly the winner stays as it is. */
export function splitGluedResult(body: string): string {
  const lines = String(body || "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(و?)هزم(ت?)\s+([ء-ي]+(?:\s+[ء-ي]+){1,5})(\.?)\s*$/.exec(lines[i]);
    if (!m) continue;
    const next = lines.slice(i + 1).find(l => l.trim()) || "";
    const winner = (/^\s*🏆[^:]*:\**\s*([ء-ي]+(?:\s+[ء-ي]+)*)\s*[.*]*\s*$/u.exec(next) || [])[1];
    if (!winner || !m[4].startsWith(winner + " ")) continue;
    const loser = m[4].slice(winner.length).trim();
    // «هزم X خصمه Y», «هزم X كلا من Y», «هزم X في …» are whole sentences already
    if (/^(?:(?:خصم|منافس|نظير)[ء-ي]*|المنافس|المنافسة|المصارع|المصارعة|النجم|النجمة|كلا|كل|فريق|على|في|بعد|مع|عن|من|و[ء-ي]+|بال[ء-ي]+)(?=\s|$)/.test(loser)) continue;
    lines[i] = `${m[1]}${m[2]}فاز${m[3]} ${winner} على ${loser}${m[5]}`;
  }
  return lines.join("\n");
}

/** «ري فيوركس» for Rey Horus in a GCW results report, although the glossary says «ري هوروس» (INCIDENTS #1818). In a «🏆 الفائز»
 *  line, a two-word name with the first name of a glossary wrestler the source names and the story never writes is that wrestler.
 *  Only when the source has that first name with one surname, and the written name is nobody else the source names. */
export function fixWinnerSurnameFromGlossary(body: string, source: string, names: Record<string, string>): string {
  let out = String(body || "");
  const src = String(source || "").replace(/[\u2018\u2019\u02BC]/g, "'");
  const winners = out.split("\n").filter(l => /^🏆/.test(l.trim())).flatMap(l => l.replace(/^[^:]*:\**/, "").split(/[()،,|]|\sو(?=[ء-ي])/)).map(n => n.trim().replace(/^و(?=[ء-ي]+\s[ء-ي]+$)/, "")).filter(n => /^[ء-ي]+\s[ء-ي]+$/.test(n));
  if (!winners.length) return out;
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const inSource = Object.entries(names).filter(([en]) => src.includes(en) && new RegExp(`(?<!\\p{L})${esc(en)}(?!\\p{L})`, "u").test(src));
  const known = new Set(inSource.map(([, ar]) => ar));
  for (const [en, ar] of inSource) {
    if (!/^\S+ \S+$/.test(en) || !/^[ء-ي]+ [ء-ي]+$/.test(ar) || out.includes(ar)) continue;
    const first = en.split(" ")[0];
    const surnames = new Set([...src.matchAll(new RegExp(`(?<!\\p{L})${esc(first)}\\s+(\\p{Lu}[\\p{L}'.-]*)`, "gu"))].map(m => m[1].replace(/(?:'s|[.'])$/, "")));
    if (surnames.size !== 1) continue;
    const wrong = [...new Set(winners.filter(n => n.split(/\s/)[0] === ar.split(" ")[0] && !known.has(n)))];
    if (wrong.length !== 1) continue;
    out = out.replace(new RegExp(`(?<![ء-ي])([وبلف]?)${esc(wrong[0])}(?![ء-ي])`, "g"), (_m, p) => p + ar);
  }
  return out;
}

/** «وكسيلافاني جوردان» for Kelani Jordan (Madison Square Garden story, INCIDENTS #1898): letters slipped into the first name, too
 *  many for fixNearGlossaryNames. Before the exact surname, a word that starts and ends like the first name and holds all its
 *  letters in order plus one to four more takes the glossary spelling. `names` are the Arabic names of the source's people;
 *  `known` every glossary name, so another person with the same surname is left alone. */
export function fixFirstNameWithExtraLetters(text: string, names: string[], known: string[]): string {
  let out = String(text || "");
  const all = new Set(known);
  for (const name of new Set(names)) {
    const [first, last, ...more] = String(name || "").split(" ");
    if (more.length || !/^[ء-ي]{5,}$/.test(first) || !/^[ء-ي]{3,}$/.test(last || "")) continue;
    out = out.replace(new RegExp(`(?<![ء-ي])([ء-ي]{6,}) (?=${last}(?![ء-ي]))`, "g"), (m, w: string) => {
      if (all.has(`${w} ${last}`)) return m;
      for (const pre of [...(/^[وفبلك]/.test(w) ? [w[0]] : []), ""]) {
        const bare = w.slice(pre.length);
        const extra = bare.length - first.length;
        if (bare === first || (pre && all.has(`${bare} ${last}`))) return m; // «ببطولة العالم»: only a joined letter
        if (extra < 1 || extra > 4 || bare[0] !== first[0] || bare.slice(-1) !== first.slice(-1)) continue;
        let k = 0;
        for (const c of bare) if (c === first[k]) k++;
        if (k === first.length) return `${pre}${first} `;
      }
      return m;
    });
  }
  return out;
}

/** «AAA Guerra de Titanes Week Two Results» headlined «(الليلة الثانية)» (INCIDENTS #1898): the parts of a weekly event are weeks.
 *  Only when the source headline numbers a week and never a night. */
export function weekNotNight(title: string, sourceTitle: string): string {
  const src = String(sourceTitle || "");
  const n = /\bWeek (One|Two|Three|Four|[1-4])\b/i.exec(src)?.[1].toLowerCase();
  if (!n || /\b(?:Night|Day)\b/i.test(src)) return title;
  const i = ["one", "two", "three", "four"].indexOf(n) >= 0 ? ["one", "two", "three", "four"].indexOf(n) : Number(n) - 1;
  const [night, week] = [["الأولى", "الأول"], ["الثانية", "الثاني"], ["الثالثة", "الثالث"], ["الرابعة", "الرابع"]][i];
  return String(title || "").replace(new RegExp(`(?<![ء-ي])الليلة ${night}(?![ء-ي])`, "g"), `الأسبوع ${week}`);
}

/** «نزال ثلاثي» for "Psycho Clown vs. El Carnicero & Pagano" (AAA results, INCIDENTS #1898): one against a team of two is a
 *  handicap match. Only in the section that names the one and a glossary partner, and never when the source speaks of a three-way. */
export function oneOnTwoNotTripleThreat(body: string, source: string, names: Record<string, string>): string {
  const src = String(source || "");
  if (/\b(?:triple[-\s]threat|(?:three|3)[-\s](?:way|corners?))\b/i.test(src)) return body;
  const word = "\\p{Lu}[\\p{L}'’.-]*";
  const people = Object.entries(names).filter(([en]) => src.includes(en));
  const bouts = people.flatMap(([en, ar]) => {
    const esc = en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = new RegExp(`(?<![&,]\\s|\\band\\s|\\p{L})${esc} vs\\.? (${word}(?: ${word}){0,2} & ${word}(?: ${word}){0,2})`, "u").exec(src);
    const rivals = m ? people.filter(([o]) => o !== en && m[1].includes(o)).map(([, o]) => o) : [];
    return rivals.length ? [{ one: ar, rivals }] : [];
  });
  if (!bouts.length) return body;
  return String(body || "").split(/(?=^\*\*)/m).map(sec =>
    bouts.some(b => sec.includes(b.one) && b.rivals.some(r => sec.includes(r)))
      ? sec.replace(/^(\*\*[^*\n]*?)نزال ثلاثي(?=[^*\n]*\*\*)/, "$1نزال غير متكافئ") : sec).join("");
}

/** «…، مما زاد من حماس الجماهير.» closing a sentence when the source says nothing of the kind (Britt Baker, INCIDENTS #2046): filler. */
export function dropFanExcitement(body: string, source: string): string {
  if (/\b(?:excit\w*|hyp(?:e|ed|ing)|buzz\w*|thrill\w*|pump(?:ed)?|fired up|eager\w*|enthusias\w*|anticipat\w*|frenzy|wild|popped|erupted|cheer\w*|electric)\b/i.test(String(source || ""))) return body;
  return String(body || "").replace(/\s*،\s*(?:مما|ما|وهو ما|الأمر الذي) (?:زاد|رفع|أشعل|أثار)(?: من)? (?:حماس|حماسة) (?:الجماهير|الجمهور|المشجعين|المتابعين|عشاق المصارعة)(?=\s*(?:\.|\n|$))/g, "");
}

/** «رفض ألديس وضعه في نزال فردي ضد ذا ميز وكيت ويلسون» for "refused to put him in a handicap situation" (SmackDown card, INCIDENTS #2042):
 *  one against two people is no singles match. Only when the source itself says handicap. */
export function handicapNotSingles(text: string, source: string): string {
  if (!/\bhandicap\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبل]?)نزال فردي(?= ضد (?:خصمين|اثنين|شخصين|مصارعين|ثنائي|فريق|[^.،؛\n]{2,25} و(?=[A-Zء-ي])))/g, "$1نزال غير متكافئ");
}

/** «شون دين وريتشان إكس أو» for Christyan XO (Collision spoilers, INCIDENTS #1860): inside a team's brackets, a name with a
 *  glossary wrestler's exact surname and a garbled first name (at most half its letters off) takes the glossary spelling.
 *  Only when the source names him, the story never writes him, and nobody else the source names has that surname. */
export function fixTeamListFirstName(body: string, source: string, names: Record<string, string>): string {
  let out = String(body || "");
  const src = String(source || "").replace(/[\u2018\u2019\u02BC]/g, "'");
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const inSource = Object.entries(names).filter(([en, ar]) => /^[ء-ي]+(?: [ء-ي]+)+$/.test(ar) && src.includes(en) && new RegExp(`(?<!\\p{L})${esc(en)}(?!\\p{L})`, "u").test(src));
  const arabic = [...new Set(inSource.map(([, ar]) => ar))];
  for (const ar of arabic) {
    if (out.includes(ar)) continue;
    const [first, ...rest] = ar.split(" ");
    const last = rest.join(" ");
    if (first.length < 5 || arabic.some(o => o !== ar && o.endsWith(` ${last}`))) continue;
    out = out.replace(/\([^()\n]+\)/g, list => list.replace(new RegExp(`(^\\(|[،,]\\s*|\\sو)([ء-ي]{4,}) ${esc(last)}(?=\\)|[،,]|\\sو)`, "g"),
      (all, pre: string, w: string) => arabic.includes(`${w} ${last}`) || editDistance(normalizeArabic(w), normalizeArabic(first)) > Math.floor(first.length / 2) ? all : `${pre}${first} ${last}`));
  }
  return out;
}

/** «إم إف تي (تاما تونغا وجاكوب فاتو)» for "The MFTs (Tama Tonga & Talla Tonga)" (Wilkes-Barre results, INCIDENTS #1904): Fatu won
 *  another match on the same card, so no check missed him. When the source's brackets and the story's share every member but
 *  one, and the odd one in the story is another glossary wrestler, the source's member takes his place. */
export function teamListMemberFromSource(body: string, source: string, names: Record<string, string>): string {
  const lists = [...String(source || "").replace(/&amp;/g, "&").matchAll(/\(([^()\n]{5,120})\)/g)]
    .map(m => m[1].split(/\s*(?:,|&|\band\b)\s*/).filter(Boolean))
    .filter(l => l.length >= 2 && l.every(en => /^[ء-ي]+(?: [ء-ي]+)+$/.test(names[en] || "")));
  if (!lists.length) return body;
  const spellings = new Map<string, string[]>();
  for (const [en, ar] of Object.entries(names)) spellings.set(ar, [...(spellings.get(ar) || []), en]);
  return String(body || "").replace(/\(([^()\n]+)\)/g, (all, inside: string) => {
    if (lists.some(l => l.every(en => inside.includes(names[en])))) return all;
    for (const list of lists) {
      const absent = list.filter(en => !inside.includes(names[en]));
      if (absent.length !== 1) continue;
      const rest = list.filter(en => en !== absent[0]).reduce((t, en) => t.replace(names[en], " "), inside).replace(/[،,]/g, " ").replace(/\s+/g, " ").trim()
        .replace(/ و$/, "").replace(/^و /, "");
      const odd = [rest, rest.replace(/^و/, "")].find(t => spellings.has(t));
      if (!odd) continue;
      // another spelling of the same wrestler shares a word of his English name
      const words = absent[0].toLowerCase().split(/\s+/);
      if (spellings.get(odd)!.some(en => en.toLowerCase().split(/\s+/).some(w => words.includes(w)))) continue;
      return all.replace(odd, names[absent[0]]);
    }
    return all;
  });
}

/** «CMLL FunciÃ³n Especial» for «Función»: the model wrote the accent's UTF-8 bytes as separate Latin letters (INCIDENTS #1905).
 *  Only a byte pair that decodes to a Latin letter or a typographic mark is touched. */
export function repairMojibake(text: string): string {
  return String(text || "")
    .replace(/â€(™|˜|œ|\u009d|“|”|¦)/g, (_m, c: string) => ({ "™": "’", "˜": "‘", "œ": "“", "\u009d": "”", "“": "–", "”": "—", "¦": "…" } as Record<string, string>)[c])
    .replace(/[ÃÄÅ][\u0080-\u00BF]/g, m => Buffer.from(m, "latin1").toString("utf-8"))
    .replace(/Ã([‘’“”•–—˜™š›œžŸŒŽŠ‰‹‚„…†‡ˆƒ€])/g, (m, c: string) => {
      const byte: Record<string, number> = { "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f };
      return byte[c] ? Buffer.from([0xc3, byte[c]]).toString("utf-8") : m;
    });
}

/** «باربارو كافيرناريو وتروغلوديتا في نهائي Gran Alternativa 2026» for a source headline that says they «Win Gran Alternativa 2026»
 *  (INCIDENTS #1905): the headline names the win, as every results headline does. */
export function tournamentWonNotFinal(title: string, sourceTitle: string): string {
  const m = /^(نتائج [^\n]*?: )((?!فوز|تتويج|مواجه|صدام|تفاصيل)[^:،,]+?) في نهائي (?:بطولة )?([A-Za-z][A-Za-z0-9 .'’&-]+)$/.exec(String(title || ""));
  if (!m) return title;
  const won = [...decodeHtmlEntities(sourceTitle || "").matchAll(/\bwins?\s+(?:the\s+)?([^,;:]+)/gi)].map(x => x[1].toLowerCase());
  return won.some(x => x.startsWith(m[3].trim().toLowerCase())) ? `${m[1]}فوز ${m[2]} ببطولة ${m[3]}` : title;
}

/** «نجوم كبار مثل رومان رينز وأندرتيكر وتريبل إتش» where MJF named Reigns, Undertaker and Shawn Michaels (INCIDENTS #1909): Triple H was
 *  elsewhere in the same interview, so no check missed him. When a «مثل» list of three or more shares all but one name with a stretch of
 *  the source, and exactly one glossary wrestler of that stretch is nowhere in the story, he takes the odd one's place. */
export function likeListFromSource(body: string, source: string, names: Record<string, string>): string {
  const src = decodeHtmlEntities(String(source || "")).replace(/\s+/g, " ");
  const plain = (ar: string) => ar.replace(/^ذا /, "");
  const spots: Array<{ ar: string; at: number; end: number }> = [];
  for (const [en, ar] of Object.entries(names)) {
    if (!/^[A-Z]/.test(en) || !/^[ء-ي]+(?: [ء-ي]+)*$/.test(ar)) continue;
    const bare = en.replace(/^The /, "");
    if (bare.length < 5 || !src.includes(bare)) continue;
    for (const m of src.matchAll(new RegExp(`(?<![A-Za-z])${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, "g"))) spots.push({ ar: plain(ar), at: m.index!, end: m.index! + bare.length });
  }
  const known = new Set(spots.map(s => s.ar));
  return String(body || "").replace(/(?<![ء-ي])مثل ([ء-ي]+(?: [ء-ي]+){2,14})/g, (all, run: string) => {
    // the names right after «مثل», joined by «و», each one the source mentions somewhere
    const list: string[] = [];
    let rest = run;
    for (;;) {
      const hit = [...known].filter(ar => [ar, `ذا ${ar}`].some(t => rest === t || rest.startsWith(`${t} `))).sort((a, b) => b.length - a.length)[0];
      if (!hit) break;
      list.push(hit);
      rest = rest.slice(rest.startsWith("ذا ") && !hit.startsWith("ذا ") ? hit.length + 3 : hit.length);
      if (!rest.startsWith(" و")) break;
      rest = rest.slice(2);
    }
    if (list.length < 3 || new Set(list).size !== list.length) return all;
    for (const odd of list) {
      const others = list.filter(n => n !== odd);
      for (const first of spots.filter(s => others.includes(s.ar))) {
        const near = spots.filter(s => s.at >= first.at && s.at - first.at <= 600);
        if (!others.every(n => near.some(s => s.ar === n))) continue;
        if (spots.some(s => s.ar === odd && Math.abs(s.at - first.at) <= 700)) continue;
        const from = first.at, to = Math.max(...near.filter(s => others.includes(s.ar)).map(s => s.at)) + 150;
        const missing = [...new Set(near.filter(s => s.at >= from && s.at <= to && s.ar.includes(" ") && !body.includes(s.ar)).map(s => s.ar))];
        if (missing.length === 1) return all.replace(odd, missing[0]);
      }
    }
    return all;
  });
}

/** Three quotes of 27 December written loosely (INCIDENTS #1909): "This is my company" as «بيته ومقره الدائم», "an explanation on everybody
 *  else" as «تفسيرات لكل شيء», "You never know" as «سترى ما سيحدث». Each only when the source has the English. */
export function looseQuotesToSource(text: string, source: string): string {
  const src = String(source || "").replace(/[‘’]/g, "'");
  let out = String(text || "");
  if (/\bis my company\b/i.test(src) && !/\bhome\b/i.test(src)) out = out.replace(/(?<![ء-ي])(يرى|يعتبر) (الاتحاد|اتحاد AEW|اتحاد WWE|AEW|WWE) بيته(?: (?:ومقره )?الدائم)?(?![ء-ي])/g, "$1 $2 شركته");
  if (/\bexplanations? (?:on|for|about|of) every(?:body|one) else\b/i.test(src)) out = out.replace(/(?<![ء-ي])(تفسيرات|تفسيرا|توضيحات|توضيحا|شرحا) لكل شيء (?:عدا|ما عدا|باستثناء|إلا)(?![ء-ي])/g, "$1 عن الجميع، لكن ليس عن");
  if (/\byou never know\b/i.test(src) && !/\b(?:you'll|we'll|you will|we will) see\b/i.test(src)) out = out.replace(/(?<![ء-ي])(?:سترى|سنرى|سترون) ما سيحدث(?![ء-ي])/g, "لا أحد يعرف ما سيحدث");
  return out;
}

/** «منافقا مثل فيل بروكس» (MJF, INCIDENTS #1909): the reader knows him as CM Punk. The ring name goes beside the first mention when the story never says it. */
export function philBrooksIsPunk(body: string): string {
  return /سي ام بانك/.test(body || "") ? body : String(body || "").replace(/(?<![ء-ي])(ل?فيل بروكس)(?![ء-ي])/, "$1 (سي ام بانك)");
}

/** The headline said «80 إلى 90 بالمئة من أفضل تعليقاتي» and the story only «أغلب تعليقاته» (Michael Cole, INCIDENTS #1910): the source's
 *  figure takes the place of the story's single «أغلب/معظم». */
export function headlinePercentInBody(title: string, body: string, source: string): string {
  const m = String(title || "").match(/(?<!\d)(\d{1,3})(?: إلى (\d{1,3}))? بالمئة/);
  if (!m || /بالمئة|%/.test(body || "")) return body;
  const said = m[2] ? `\\b${m[1]}\\s*%?\\s*(?:-|–|to|and)\\s*${m[2]}\\s*(?:%|per\\s?cent)` : `\\b${m[1]}\\s*(?:%|per\\s?cent)`;
  if (!new RegExp(said, "i").test(source || "")) return body;
  // only when it counts the headline's own noun: «تعليقاته» for «تعليقاتي», never «أغلب الجماهير» under a figure about wrestlers
  const most = [...String(body || "").matchAll(/(?<![ء-ي])(و?)(?:أغلب|معظم) ((?:ال)?([ء-ي]{5})[ء-ي]*)/g)];
  return most.length === 1 && title.includes(most[0][3]) ? body.replace(most[0][0], () => `${most[0][1]}${m[0]} من ${most[0][2]}`) : body;
}

/** «حيث أكد كول أن خبرته الطويلة تجعله لا يتردد في…» was the source writer's closing line, not Cole's (INCIDENTS #1910). The clause goes
 *  when the source never speaks of experience. */
export function experienceNotSaid(body: string, source: string): string {
  // the site's own author box («over 15 years of experience in media») is not the guest speaking
  if (/\bexperience(?!\s+in\s+(?:media|journalism|wrestling journalism))/i.test(source || "")) return body;
  return String(body || "").replace(/،? (?:حيث|كما|وقد) (?:أكد|أوضح|أضاف|قال)ت?(?: [ء-ي]+){0,3} (?:أن|إن) خبرت(?:ه|ها) الطويلة (?:ت|ج)[ء-ي]+[^.\n]*(?=\.)/g, "");
}

/** «"What Do You Wanna Talk About? with كودي رودز"» (Paul Heyman, INCIDENTS #1912): the host's name inside an English programme title stays
 *  English, as the source writes it («with Cody Rhodes»). */
export function hostInEnglishTitle(text: string, source: string, names: Record<string, string>): string {
  let out = String(text || "");
  if (!/[A-Za-z?!] with [ء-ي]/i.test(out)) return out;
  for (const [en, ar] of Object.entries(names || {})) {
    if (!en || !ar || !/[ء-ي]/.test(ar) || !out.includes(ar.trim())) continue;
    const esc = (t: string) => t.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`\\bwith ${esc(en)}(?![A-Za-z])`, "i").test(source || "")) continue;
    out = out.replace(new RegExp(`(?<=[A-Za-z?!] )(with) ${esc(ar)}(?![ء-ي])`, "gi"), (_m, w: string) => `${w} ${en.trim()}`);
  }
  return out;
}

/** «جي بي إل & Cole Show» for "The JBL & Cole Show" (INCIDENTS #1919): the glossary put the first name of an English programme title in
 *  Arabic. A title the source writes as «name & English words» stays whole in English. */
export function ampersandTitleInEnglish(text: string, source: string, names: Record<string, string>): string {
  let out = String(text || "");
  if (!/[ء-ي] &(?:amp;)? [A-Z]/.test(out)) return out;
  const src = String(source || "").replace(/&amp;/g, "&").replace(/&nbsp;|\s+/g, " ");
  const esc = (t: string) => t.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const [en, ar] of Object.entries(names || {})) {
    if (!en || !ar || !/[ء-ي]/.test(ar) || !out.includes(`${ar.trim()} &`)) continue;
    out = out.replace(new RegExp(`(?<![ء-ي])${esc(ar)} &(?:amp;)? ([A-Z][A-Za-z']*(?: [A-Z][A-Za-z']*)*)`, "g"), (m, rest: string) => {
      const said = src.match(new RegExp(`(?:\\bThe )?(?<![A-Za-z])${esc(en)} & ${esc(rest)}(?![A-Za-z])`));
      return said ? said[0] : m;
    });
  }
  return out;
}

const RECENT_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** «نفذها مؤخرا جيفون إيفانز» for "More recently, … during the November 6, 2024, episode" (RVD, INCIDENTS #1912): two years ago is not
 *  «مؤخرا». Only when that is the source's one "recently" and the story's one «مؤخرا». */
export function recentlyIsDated(body: string, source: string, now: Date = new Date()): string {
  const said = String(source || "").split(/(?<=[.!?])\s+(?=[A-Z“"])|\n+/).filter((x) => /\brecent(?:ly)?\b/i.test(x));
  if (said.length !== 1 || (String(body || "").match(/(?<![ء-ي])مؤخرا(?![ء-ي])/g) || []).length !== 1) return body;
  const dates = [...said[0].matchAll(new RegExp(`\\b(${RECENT_EN.join("|")})(?: \\d{1,2}(?:st|nd|rd|th)?)?,? (20\\d\\d)\\b`, "g"))];
  if (dates.length !== 1) return body;
  const m = RECENT_EN.indexOf(dates[0][1]), y = Number(dates[0][2]);
  if ((now.getUTCFullYear() - y) * 12 + now.getUTCMonth() - m < 6) return body;
  const sentence = String(body).match(/[^.\n]*(?<![ء-ي])مؤخرا(?![ء-ي])[^.\n]*/)![0];
  if (sentence.includes(String(y))) return body;
  return body.replace(/(?<![ء-ي])مؤخرا(?![ء-ي])/, `في ${AR_MONTHS[m]} ${y}`);
}

/** «مسيرة جده القتالية والمهنية» for "a U.S. Air Force veteran, electrician" (Jacob Kasper, INCIDENTS #1913): military service is not a fighting career. */
export function veteranNotFighter(body: string, source: string): string {
  const src = String(source || "");
  if (!/\b(?:Air Force|Army|Navy|Marines?|Marine Corps|military)\b[^.\n]{0,30}\bveteran\b/i.test(src) || /\b(?:MMA|mixed martial|UFC|boxer|boxing|combat)\b/i.test(src)) return body;
  return String(body || "")
    .replace(/(?<![ء-ي])(مسيرت(?:ه|ها)|مسيرة [ء-ي]+) القتالية والمهنية(?![ء-ي])/g, "$1 العسكرية والمهنية")
    .replace(/(?<![ء-ي])(مسيرت(?:ه|ها)|مسيرة [ء-ي]+) القتالية(?![ء-ي])/g, "$1 العسكرية");
}

/** «شكك في حكمة إقامة العروض … في ظل الأوضاع الراهنة» for "questioned the safety of airing shows … with the wars currently going on"
 *  (MJF, INCIDENTS #1913). */
export function safetyNotWisdom(body: string, source: string): string {
  const said = String(source || "").match(/\bquestion(?:ed|s|ing)?\s+the\s+safety\b[^.\n]*/i);
  if (!said) return body;
  return String(body || "").replace(/(?<![ء-ي])([وف]?(?:شكك|يشكك|مشككا)) في (?:حكمة|جدوى|صواب)(?![ء-ي])([^.\n]*)/g, (_m, v: string, rest: string) =>
    `${v} في سلامة${/\bwars?\b/i.test(said[0]) ? rest.replace(/(?:الأوضاع|الظروف) (?:الراهنة|الحالية)/, "الحروب الدائرة هناك") : rest}`);
}

/** «أبرز نزالات علق عليها» for a commentator's "greatest calls of his career" (Michael Cole, INCIDENTS #1918): a call is what he said, not the match. */
export function callsAreCommentary(text: string, source: string): string {
  if (!/\b(?:greatest|best|favou?rite|standout|top|biggest)\s+calls?\s+(?:of|in|from)\s+(?:his|her|my)\s+career\b/i.test(String(source || ""))) return text;
  return String(text || "")
    .replace(/(?<![ء-ي])(أبرز|أفضل|أعظم|أهم) (?:اثنين من )?(?:ال)?نزالات (?:التي )?علق عليها(?![ء-ي])/g, "$1 تعليقاته")
    .replace(/(?<![ء-ي])(أبرز|أفضل|أعظم|أهم) (?:اثنين من )?(?:ال)?نزالات (?=(?:في|خلال|طوال) مسيرت(?:ي|ه|ها)(?![ء-ي]))/g, "$1 التعليقات ")
    .replace(/(?<![ء-ي])(أبرز|أفضل|أعظم|أهم) (?:اثنين من )?النزالات (?=(?:التي )?عل?قت? في ذهن(?:ه|ها)(?![ء-ي]))/g, "$1 التعليقات ");
}

/** «لكان غيبل أول اسم يختاره» for "he'd be happy to have someone like Gable compete in his promotion" (INCIDENTS #1905). */
export function happyToHaveNotFirstPick(text: string, source: string): string {
  if (!/\bhappy to have\b/i.test(source || "") || /\bfirst (?:pick|name|choice|guy|person|one|call)\b|\bnumber one\b/i.test(source || "")) return text;
  return String(text || "").replace(/(?<![ء-ي])ل?كان ([ء-ي]+(?: [ء-ي]+)?) (?:هو )?أول (?:اسم|مصارع|نجم|شخص) (?:سيختاره|يختاره|يتعاقد معه|سيتعاقد معه)(?![ء-ي])/g, "لأسعده أن يكون $1 ضمن نجومه");
}

/** «بطل WWE كودي رودز» while Sami Zayn holds the title (Gable and Corbin stories, INCIDENTS #1907): the bot remembered an old
 *  champion. When the source never speaks of a WWE/Undisputed champion or championship, the title is dropped: «نجم WWE». */
export function championNotInSource(text: string, source: string): string {
  const src = String(source || "").replace(/&nbsp;|\s+/g, " ");
  if (/\b(?:WWE|Undisputed)(?:['’]s)? (?:(?:Undisputed|Universal|World|Heavyweight|WWE) )*(?:champ|title|gold|belt)|\bthe (?:(?:reigning|current|new|defending) )?champ(?:ion)?\b|\bchampion (?:Cody|Sami)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])(?<p>[ولبك]?)بطل (?:اتحاد )?WWE(?: بلا منازع)?(?! (?:ال|لل|ل[ء-ي]|في|سابق|السابق|بلا)|[A-Za-z]| [A-Z])/g, "$<p>نجم WWE");
}

/** «ليصطدم رودز بالأرض وجها لوجه» for "landing face first on the mat" (INCIDENTS #1904): «وجها لوجه» is face to face. */
export function faceFirstNotFaceToFace(text: string, source: string): string {
  const src = String(source || "");
  const at = /[^.\n]{0,160}\bface[- ]first\b[^.\n]{0,80}/i.exec(src);
  if (!at) return text;
  const face = /\b(?:her|she)\b/i.test(at[0]) && !/\b(?:his|he|him)\b/i.test(at[0]) ? "وجهها" : "وجهه";
  return String(text || "").replace(/((?<![ء-ي])[ولفي]*(?:صطدم|سقط|هبط|رتطم|وقع|اصطدم|ارتطم|يسقط|تصطدم|تسقط|ترتطم)ت?(?![ء-ي])[^.،\n]{0,60}?) وجها لوجه(?! (?:مع|أمام))/g, `$1 على ${face}`);
}

/** «He also posted a video of his badly swollen ankle» written «نشر بانديدو لاحقا صورة لكاحله» (INCIDENTS #1819). Only when
 *  the source posts a video and names no picture at all, and only before a word that needs no agreement («صورة جديدة» stays). */
export function videoNotPhoto(text: string, source: string): string {
  const src = String(source || "");
  if (!/\b(?:post|shar|upload|releas)(?:ed|es|ing|e)?\s+(?:a|the|another)\s+(?:[\w-]+\s+){0,2}(?:video|clip)\b/i.test(src)) return text;
  if (/\b(?:photo\w*|pictures?|pics?|images?|selfies?|snapshots?|screenshots?)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])(و?نشرت?(?:\s+[ء-ي]+){0,4}?\s+)صورة(?=\s+(?:ل[ء-ي]{3,}|من|عبر|على)(?![ء-ي]))/g, "$1مقطع فيديو");
}

/** «Lesnar wasn't just dropping the WWE Championship» written «تجريد بروك ليسنر من اللقب» (INCIDENTS #1820): a champion who
 *  loses his match is not stripped. Only when the source says he dropped/lost it and never speaks of stripping or vacating. */
export function lostNotStripped(text: string, source: string): string {
  const src = String(source || "");
  if (!/\b(?:drop(?:s|ped|ping)?|los(?:e|es|ing|t))\s+(?:the|his|her|their)\s+(?:[\w'’-]+\s+){0,5}?(?:title|championship|belt)s?\b/i.test(src)) return text;
  if (/\b(?:strip\w*|vacat\w*|relinquish\w*|forfeit\w*|surrender\w*)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وبل]?)تجريد((?:\s+[ء-ي]+){1,3}?)\s+من\s+(اللقب|لقب|بطولة)(?![ء-ي])/g, "$1خسارة$2 $3")
    // «وتنازله عن بطولة TNA العالمية لصالح جيف هاردي» for «dropped the TNA World Championship to Jeff Hardy» (INCIDENTS #1824)
    .replace(/(?<![ء-ي])([وبل]?)تنازل(ه|ها)\s+عن\s+((?:اللقب|لقب|بطولة)(?![ء-ي])[^.،؛\n]{0,50}?)\s+لصالح(?![ء-ي])/g, "$1خسارت$2 $3 أمام")
    .replace(/(?<![ء-ي])([وف]?)تنازل(ت?)((?:\s+[ء-ي]+){0,3}?)\s+عن\s+((?:اللقب|لقب|بطولة)(?![ء-ي])[^.،؛\n]{0,50}?)\s+لصالح(?![ء-ي])/g, "$1خسر$2$3 $4 أمام");
}

/** «in the acting/directing space for seven decades» written «لأكثر من سبعة عقود» (Clint Eastwood, INCIDENTS #1825): «more than» is
 *  kept only when the source says it. Only for a count of decades the source gives with a plain «for». */
export function fixInventedMoreThan(text: string, source: string): string {
  const src = String(source || "");
  const counts: Record<string, string> = { "ثلاثة": "three|3", "أربعة": "four|4", "خمسة": "five|5", "ستة": "six|6", "سبعة": "seven|7", "ثمانية": "eight|8", "تسعة": "nine|9" };
  return String(text || "").replace(/(?<![ء-ي])(?:لأكثر من|على مدار أكثر من|على مدى أكثر من) (ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة) عقود(?![ء-ي])/g, (m, n) => {
    const plain = new RegExp(`\\bfor (?:${counts[n]}) decades\\b`, "i").test(src);
    const more = /\b(?:more than|over|upwards of|in excess of|nearly|almost)\s+(?:\w+\s+)?decades\b|\bdecades?\s+(?:plus|and counting)\b|\bdecades-plus\b/i.test(src);
    return plain && !more ? `على مدار ${n} عقود` : m;
  });
}

const YEAR_COUNTS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, twenty: 20 };
/** «First match in nearly 13 years» written «منذ 13 عاما» (Cody Rhodes in NXT, INCIDENTS #1826): «nearly» is kept when every
 *  mention of that count of years in the source carries it. */
export function keepNearlyYears(text: string, source: string): string {
  const src = String(source || "");
  const near = new Set<number>(), plain = new Set<number>();
  for (const m of src.matchAll(/\b(?:(nearly|almost)\s+)?(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|twenty)[\s-]+years?\b/gi)) {
    (m[1] ? near : plain).add(YEAR_COUNTS[m[2].toLowerCase()] ?? Number(m[2]));
  }
  return String(text || "").replace(/(?<![ء-ي])منذ (\d{1,2}) (عاما|سنة|أعوام|سنوات)(?![ء-ي])/g, (m, n, unit) => (near.has(+n) && !plain.has(+n) ? `منذ قرابة ${n} ${unit}` : m));
}

/** «It seems like The Culling split up» written «شهدت الأحداث انفصال أعضاء فريق ذا كولينغ»: when every split in the source is a
 *  «seems», the story says «بدا أن» (NXT 22 Dec, INCIDENTS #1829). */
export function keepSeemsSplit(text: string, source: string): string {
  const src = String(source || "");
  const splits = src.match(/\b(?:split(?:s|ting)?(?: up)?|br(?:eak|oke)(?:s|ing)? up|disband(?:s|ed|ing)?)\b/gi) || [];
  const seems = src.match(/\b(?:seem(?:s|ed|ingly)|appear(?:s|ed)|apparently)\b[^.\n]{0,60}?\b(?:split(?:s|ting)?(?: up)?|br(?:eak|oke)(?:s|ing)? up|disband(?:s|ed|ing)?)\b/gi) || [];
  if (!seems.length || seems.length < splits.length) return text;
  return String(text || "").replace(/(?<![ء-ي])(و|كما )?شهدت? (?:الأحداث|العرض|الكواليس) انفصال (?:أعضاء )?(فريق [^.،\n]+?)(?= بعد |[.،\n]|$)/g, (_m, lead, team) => `${lead ? "و" : ""}بدا أن ${team} انفصل`);
}

/** «A chop kicked off the match» written «بضربة قاضية» (Waller vs. Rook, INCIDENTS #1826): a chop is a strike on the chest, a
 *  lariat keeps its name (Bayley vs. Vaquer), and
 *  no blow is a knockout when the source never speaks of one. */
export function chopIsNotKnockout(text: string, source: string): string {
  const src = String(source || "");
  const blow = /\bchop(?:s|ped)?\b/i.test(src) ? "على الصدر" : /\blariat\b/i.test(src) ? "لاريات" : "";
  if (!blow || /\bknock(?:s|ed|ing)?[\s-]?out\b|\bK\.?O\b|\bTKO\b|\bfinish(?:er|ing)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبل]{0,2})ضربة قاضية(?![ء-ي])/g, `$1ضربة ${blow}`);
}

/** «2/3 Falls Match» written «نزال من ثلاث جولات» in the CMLL results (INCIDENTS #1827): it ends at the second fall for one
 *  side, so it is «نزال بنظام 2 من 3 سقطات». Only when the source has such a match and no real three-round bout. */
export function twoOfThreeFalls(text: string, source: string): string {
  const src = String(source || "");
  if (!/(?<!\w)(?:2|two)\s*(?:\/|[-\s]out[-\s]of[-\s])\s*(?:3|three)[-\s]+falls?\b/i.test(src) || /\b(?:3|three)[-\s]+rounds?\b/i.test(src)) return text;
  return String(text || "")
    .replace(/(?<=(?<![ء-ي])نزال(?: فرق| سداسي| ثلاثي)? )(?:بنظام )?(?:(?:ال)?أفضل )?من (?:ثلاث|3) (?:جولات|سقطات)(?![ء-ي])/g, "بنظام 2 من 3 سقطات")
    .replace(/(?<!\d)2 من 3 جولات(?![ء-ي])/g, "2 من 3 سقطات")
    .replace(/(?<![ء-ي])من نوع 2 من 3 سقطات(?![ء-ي])/g, "بنظام 2 من 3 سقطات");
}

/** The CMLL report put «2 من 3 سقطات» on the main event too, because the four matches before it had it (INCIDENTS #1933). The n-th
 *  match heading is the n-th result line of the source, only when the counts agree; a heading whose line has no falls loses them. */
export function dropUnsourcedFalls(body: string, source: string): string {
  const lines = String(source || "").split(/\n+/).filter((l) => /\bdef(?:\.|eats?\b|eated\b)/i.test(l));
  const head = /^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*$/gm;
  if (!lines.length || (String(body || "").match(head) || []).length !== lines.length) return body;
  let i = 0;
  return body.replace(head, (h) => /falls?\b/i.test(lines[i++]) ? h : h.replace(/\s+(?:بنظام|من نوع)?\s*\(?2 من 3 سقطات\)?/g, ""));
}

/** «حافظت ماغي لي (البطل) على لقبها»: the "(c)" mark after a woman's name is «(البطلة)» — told by the feminine verb that opens the
 *  sentence or by the list of women (INCIDENTS #1933). A team's mark, after a bracket, stays. Idempotent. */
export function womanChampionMark(body: string, women: string[]): string {
  return String(body || "")
    .replace(/(?<![ء-ي])((?:دافعت|حافظت|احتفظت|نجحت|فازت|خسرت|هزمت|تغلبت) [ء-ي]+(?: [ء-ي]+){0,2}) \(البطل\)/g,
      (all, who: string) => /\s(?:على|ضد|أمام|في|عن|من|فريق|خصمها)(?:\s|$)/.test(who) ? all : `${who} (البطلة)`)
    .replace(/([ء-ي]+(?: [ء-ي]+){0,3}) \(البطل\)/g, (all, before: string) =>
      women.some((w) => before === w || before.endsWith(` ${w}`) || before.endsWith(` و${w}`)) ? `${before} (البطلة)` : all);
}

/** "a lot more intimidating" is awe, not horror: «كان سيكون مرعبا جدا» (Fallon Henley, INCIDENTS #1933). Only when the source says
 *  intimidating and nothing scary. Idempotent. */
export function intimidatingNotScary(text: string, source: string): string {
  const src = String(source || "");
  if (!/\bintimidating\b/i.test(src) || /\b(?:scar(?:y|ier|ed)|terrif\w+|horr\w+|frighten\w*)\b/i.test(src)) return text;
  const out = String(text || "").replace(/(?<![ء-ي])ورعبا(?![ء-ي])/g, "ورهبة").replace(/(?<![ء-ي])أكثر رعبا(?![ء-ي])/g, "أكثر رهبة");
  return /\bmore intimidating\b/i.test(src) ? out.replace(/(?<![ء-ي])(?:أكثر )?مرعبا(?: (?:جدا|للغاية|بكثير|حقا))?(?![ء-ي])/g, "أكثر رهبة بكثير") : out;
}

/** «attacking Rhodes using a 2x4» is a plank, «لوح خشبي», not a stick, «عصا خشبية», which reads as a kendo stick (INCIDENTS #1939). */
export function plankNotStick(text: string, source: string): string {
  const src = String(source || "");
  if (!/\b2\s?(?:x|×|&#215;|by)\s?4\b/i.test(src) || /\b(?:kendo|singapore cane|baton|nightstick)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبل]?)عصا خشبية(?![ء-ي])/g, "$1لوح خشبي").replace(/(?<![ء-ي])([وفب]?)العصا الخشبية(?![ء-ي])/g, "$1اللوح الخشبي");
}

/** «She became the longest-reigning Women's US Champion» is the record of the title, not «أطول فترة احتفاظ … خلال مسيرتها في العرض» (INCIDENTS #1941). */
export function longestReignIsRecord(text: string, source: string): string {
  if (!/\blongest[- ]reigning\b/i.test(String(source || "")) || /\blongest (?:title )?reign of (?:his|her|their) career\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/((?:ال)?أطول (?:فترة )?احتفاظا?(?: [^\s.،\n]+){1,8}?) (?:خلال|في) مسيرته(?:ا|م)?(?: (?:في|داخل) (?:هذا )?العرض)?(?![ء-ي])/g, "$1 في تاريخ اللقب");
}

/** «hundreds of times in the years to come» told as «في المستقبل القريب» (INCIDENTS #1941). Only when the source says nothing is near. */
export function yearsToComeNotSoon(text: string, source: string): string {
  const src = String(source || "");
  if (!/\b(?:in|for|over) (?:the )?(?:many )?years to come\b/i.test(src) || /\b(?:near future|soon|before long|coming (?:weeks|months))\b/i.test(src)) return text;
  return String(text || "").replace(/في المستقبل القريب(?![ء-ي])/g, "في السنوات المقبلة");
}

/** «WWE NXT Preview, Start Time, How To Watch, Location (12/29)» went live as «مواعيد وقنوات وكتيب العرض لتقديم عرض WWE NXT الليلة»
 *  (INCIDENTS #1950): the headline of a viewing guide is always the same sentence, so it is built here, never by the model. A guide
 *  whose date isn't today's (US) keeps the date. Anything that isn't exactly such a guide is left alone. */
export function viewingGuideTitle(title: string, sourceTitle: string, now = Date.now()): string {
  const src = String(sourceTitle || "").trim();
  const m = src.match(/^((?:WWE|AEW|TNA|ROH|NJPW|AAA|CMLL|MLW|GCW|NWA)\b[A-Za-z0-9 :'’&.!-]*?)\s+Preview\b.*\bStart Time\b.*\bHow To Watch\b/i);
  if (!m) return title;
  const show = m[1].replace(/\s+20\d{2}$/, "").trim();
  const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const en = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const num = src.match(/\((\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\)/);
  const word = src.match(new RegExp(`\\b(${en.join("|")})\\s+(\\d{1,2})\\b`, "i"));
  const month = num ? Number(num[1]) : word ? en.indexOf(word[1].toLowerCase()) + 1 : 0;
  const day = num ? Number(num[2]) : word ? Number(word[2]) : 0;
  if (month < 1 || month > 12 || day < 1 || day > 31) return title;
  const today = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "numeric", day: "numeric" }).format(new Date(now));
  return `دليل مشاهدة عرض ${show} ${today === `${month}/${day}` ? "الليلة" : `يوم ${day} ${months[month - 1]}`}: الموعد والقنوات الناقلة`;
}

/** The weekly WWE NXT written «WWE NXT Live», the name of its untelevised tour (INCIDENTS #1950). Only when the source has no live event. */
export function weeklyNxtNotTour(text: string, source: string): string {
  if (/\bNXT\s+Live\b|\blive\s+(?:event|tour)s?\b|\bhouse\s+shows?\b|\bLive\s+Tour\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/\bNXT Live\b/g, "NXT");
}

/** «Speaking on Fightful's post-RAW show, Sean Ross Sapp revealed» written «كشفت تقارير صحفية أن»: the one who said it is named
 *  (INCIDENTS #1950). Only when he is the source's one reporter and the story doesn't name him or Fightful. */
export function sappNamed(text: string, source: string): string {
  const src = String(source || "");
  // «Speaking with Sean Ross Sapp, Riddle admitted» written «أوضح ريدل في تصريحات صحفية» (INCIDENTS #2016)
  if (/\b(?:[Ss]peaking|[Tt]alking|[Ss]poke|[Ii]nterview)\s+(?:with|to)\s+(?:Fightful['’]s\s+)?Sean Ross Sapp\b/.test(src) && !/ساب(?![ء-ي])|Sapp|Fightful/.test(text)) {
    return String(text || "").replace(/(?<![ء-ي])([وف]?)(?:في|خلال)\s+(?:تصريحات\s+صحفية|مقابلة\s+صحفية)(?:\s+(?:حديثة|جديدة))?(?![ء-ي])/, "$1في حديث مع شون روس ساب من موقع Fightful");
  }
  if (!/\bSean Ross Sapp\s+(?:has\s+)?(?:revealed|reported|reports|noted|said|confirmed|stated)\b/i.test(src) || /ساب(?![ء-ي])|Sapp|Fightful/.test(text)) return text;
  if (/WrestleVotes|PW\s?Insider|Body\s?Slam|Self\s+Made\s+Pro|Wrestling\s+Observer|Meltzer|Alvarez|\bother\s+(?:reports|outlets)\b/i.test(src)) return text;
  const verbs: Record<string, string> = { "كشفت": "كشف", "أفادت": "أفاد", "أكدت": "أكد", "ذكرت": "ذكر", "أوضحت": "أوضح", "أشارت": "أشار" };
  return String(text || "").replace(/(?<![ء-ي])([وف]?)(كشفت|أفادت|أكدت|ذكرت|أوضحت|أشارت)\s+تقارير\s+صحفية(?:\s+(?:مطلعة|حديثة))?\s+(ب?أن|عن|إلى)(?=[ء-ي\s])/,
    (_m, w, v, next) => `${w}${verbs[v]} شون روس ساب من موقع Fightful ${next}`);
}

/** «Speaking on Wrestling Observer Live, Bryan Alvarez revealed» written «كشفت تقارير صحفية أن»: the one who said it is named
 *  (INCIDENTS #1960). Only when he is the source's one reporter and the story doesn't name him or his outlet. */
export function observerReporterNamed(text: string, source: string): string {
  const src = String(source || "");
  const said = (name: string) => new RegExp(`\\b${name}\\s+(?:has\\s+)?(?:revealed|reported|reports|noted|said|confirmed|stated|explained)\\b`, "i").test(src);
  const alvarez = said("Alvarez");
  const meltzer = said("Meltzer");
  if (alvarez === meltzer || /ألفاريز|ميلتزر|Alvarez|Meltzer|Observer/.test(text)) return text;
  if ((alvarez ? /Meltzer/i : /Alvarez/i).test(src)) return text;
  if (/WrestleVotes|PW\s?Insider|Body\s?Slam|Self\s+Made\s+Pro|Fightful|\bSapp\b|\bother\s+(?:reports|outlets)\b/i.test(src)) return text;
  const verbs: Record<string, string> = { "كشفت": "كشف", "أفادت": "أفاد", "أكدت": "أكد", "ذكرت": "ذكر", "أوضحت": "أوضح", "أشارت": "أشار" };
  return String(text || "").replace(/(?<![ء-ي])([وف]?)(كشفت|أفادت|أكدت|ذكرت|أوضحت|أشارت)\s+تقارير\s+صحفية(?:\s+(?:مطلعة|حديثة))?\s+(ب?أن|عن|إلى)(?=[ء-ي\s])/,
    (_m, w, v, next) => `${w}${verbs[v]} الصحفي ${alvarez ? "برايان ألفاريز" : "ديف ميلتزر"} ${next}`);
}

/** Two lines of a «Fight Size» digest given an owner they don't have (INCIDENTS #1961): «Top 10 Raw moments», a clip WWE posted, told as
 *  something that happened on the show, and Fightful's own «Happy birthday, X!» told as a celebration by the wrestling world. */
export function digestLinesOwner(text: string, source: string): string {
  const src = String(source || "");
  let out = String(text || "");
  if (/\btop\s+(?:10|ten)\b/i.test(src)) {
    out = out.replace(/(?<![ء-ي])شهد (?:العرض الأخير من|عرض) ((?:WWE|AEW|TNA) [A-Za-z]+)(?: الأخير)? (?:إطلاق|نشر|إصدار) قائمة (?:اتحاد )?(WWE|AEW|TNA) ل(أفضل|أبرز) 10 لحظات(?: (?:في|من) عرض (\d{1,2} [ء-ي]+(?: \d{4})?))?/g,
      (_m, show: string, fed: string, best: string, day?: string) => `نشر اتحاد ${fed} مقطعا ل${best} 10 لحظات من عرض ${show}${day ? ` الذي أقيم يوم ${day}` : ""}`);
  }
  if (/\bhappy\s+birthday\b/i.test(src) && /\bfight(?:ful|\s+size)\b/i.test(src) && !/\bcelebrat/i.test(src)) {
    out = out.replace(/(?<![ء-ي])([وف]?)(?:احتفل|يحتفل) (?:الوسط(?: (?:الرياضي|المصارع))?|(?:عالم|مجتمع|وسط|عشاق|جمهور) المصارعة) ب(?:ذكرى|عيد) ميلاد(?= )/g, "$1نشر موقع Fightful تهنئة بعيد ميلاد");
  }
  return out;
}

/** «Title Change On 1/1 WWE SmackDown» copied as the topic «تغيير في لقب بطولة …»: the headline says the title has a new champion,
 *  still without the name, which a taped show keeps for the text (INCIDENTS #1941). */
export function titleChangeSaid(title: string): string {
  return String(title || "").replace(/^(?:حدوث )?تغيير (?:في )?(?:لقب )?(بطولة [^:]+?) (في|خلال) ((?:تسجيلات )?(?:عرض|حلقة) )/, (_m, belt: string, prep: string, show: string) => {
    const women = /للسيدات/.test(belt);
    const teams = /للفرق|الزوجي/.test(belt);
    return `${belt} تنتقل إلى ${teams ? (women ? "بطلات جديدات" : "أبطال جدد") : women ? "بطلة جديدة" : "بطل جديد"} ${prep} ${show}`;
  });
}

/** «Swerve doesn't look likely for that show» is «غير مرجح», not «غير مؤكد», which turns a likely absence into a coin toss (INCIDENTS
 *  #1934). Only when the source never calls anything uncertain. Idempotent. */
export function unlikelyNotUnsure(text: string, source: string): string {
  const src = String(source || "").replace(/’/g, "'");
  if (!/\b(?:doesn't|does not|isn't|not) (?:look(?:ing)? )?likely\b|\bunlikely\b/i.test(src) || /\b(?:uncertain\w*|unsure|unconfirmed|not (?:been )?confirmed|not certain|unclear|up in the air|in doubt|questionable)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])غير مؤكد(ة)?(?![ء-ي])/g, "غير مرجح$1");
}

/** «كشفت تقارير صحفية عن …» when the source names the one who reported it — "According to Viper Reports" (INCIDENTS #1933). */
export function reportNamed(body: string, source: string): string {
  const src = String(source || "");
  // «WrestleVotes was asked about Orton's status …» told as «كشفت تقارير صحفية» (INCIDENTS #1934); only when no other reporter is in it.
  const votes = /\b[Aa]ccording to WrestleVotes\b|\bWrestleVotes(?: Radio)? (?:was asked|reported|reports|revealed|reveals|said|says|noted|claims|claimed)\b/.test(src)
    && !/\b(?:Meltzer|Fightful|PWInsider|Alvarez|BodySlam|Sapp)\b/.test(src) ? "WrestleVotes" : undefined;
  const named = src.match(/\b[Aa]ccording to ([A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)? Reports)\b/)?.[1] || votes;
  if (!named || String(body || "").includes(named)) return body;
  return String(body || "").replace(/(?<![ء-ي])([وف]?)كشفت تقارير صحفية(?![ء-ي])/, `$1كشف تقرير من ${named}`);
}

/** "According to the run sheet, … will be announced tonight" told as «تم الإعلان عن …» before the show was on the air, and
 *  "a match between the two" told with the women's plural «نزال بينهن» (INCIDENTS #1935). */
export function runSheetIsPlanned(body: string, source: string): string {
  const src = String(source || "");
  let out = String(body || "");
  if (/\brun ?sheet\b/i.test(src) && /\b(?:will be|set to be) (?:announced|added|revealed)\b/i.test(src)) {
    out = out.replace(/(?<![ء-ي])تم الإعلان عن(?= [^.\n]{0,80}خلال عرض)/g, "من المقرر الإعلان عن")
      .replace(/(?<![ء-ي])كشفت التطورات الأخيرة(?![ء-ي])/g, "كشف جدول فقرات العرض");
  }
  if (/\b(?:match|bout) between the two\b/i.test(src)) out = out.replace(/(?<![ء-ي])نزال بينهن(?![ء-ي])/g, "نزال بينهما");
  return out;
}

/** "AEW TV Schedule Announced For January" with eleven dated shows, and a story that gives one of them (INCIDENTS #1935):
 *  a schedule story lists its dates. Returns how many dates the source has and the story has, or null. */
export function scheduleListDropped(title: string, body: string, source: string): { source: number; body: number } | null {
  if (!/(?<![ء-ي])جدول(?![ء-ي])/.test(String(title || ""))) return null;
  const src = String(source || "");
  if (!/\b(?:schedule|line-?up)\b/i.test(src)) return null;
  const months: Record<string, string> = { january: "يناير", february: "فبراير", march: "مارس", april: "أبريل", may: "مايو", june: "يونيو", july: "يوليو", august: "أغسطس", september: "سبتمبر", october: "أكتوبر", november: "نوفمبر", december: "ديسمبر" };
  const days: Record<string, Set<string>> = {};
  for (const m of src.matchAll(/\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})(?!\d)/g)) (days[m[1].toLowerCase()] ??= new Set()).add(m[2]);
  for (const [month, set] of Object.entries(days)) {
    if (set.size < 5) continue;
    const told = (String(body || "").match(new RegExp(`(?<![ء-ي])${months[month]}(?![ء-ي])`, "g")) || []).length;
    if (told < set.size / 2) return { source: set.size, body: told };
  }
  return null;
}

/** «تقرير كواليس سحب نزال بايلي على اللقب من عرض…» for "Backstage Report On … Getting Pulled" (INCIDENTS #2003): four nouns in a row nobody reads at first
 *  sight. «كواليس إلغاء نزال…» says it; «تقرير كواليس حول …» and «تقرير من الكواليس: …» read well and stay. */
export function backstageReportTitle(title: string): string {
  return String(title || "").replace(/^تقرير كواليس (?=(?:سحب|إلغاء|ظهور|غياب|عودة|رحيل|تأجيل|تغيير|إصابة|خسارة|فوز) )/, "كواليس ").replace(/^كواليس سحب (نزال|مواجهة)(?= )/, "كواليس إلغاء $1");
}

/** «في بطولة King of الكيج» for "at King of the Cage" (Larry Landless, INCIDENTS #2006): an English name whose last word was written in
 *  Arabic. The source has the whole name; only a name with one word missing after «of the» is put back, anything else stays. */
export function halfArabicEnglishName(text: string, source: string): string {
  const src = String(source || "").replace(/\s+/g, " ");
  return String(text || "").replace(/(?<![A-Za-z])((?:[A-Z][A-Za-z0-9'’-]*[ \t]+)+(?:of|for|in|on|at)(?:[ \t]+the)?|(?:[A-Z][A-Za-z0-9'’-]*[ \t]+)+the)[ \t]+[ء-ي]+(?![ء-ي])/g, (whole, start: string) => {
    const head = start.replace(/\s+/g, " ").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const names = new Set([...src.matchAll(new RegExp(`(?<![A-Za-z])${head}(?: the)? [A-Z][A-Za-z0-9-]*(?! [A-Z])`, "g"))].map(m => m[0]));
    return names.size === 1 ? [...names][0] : whole;
  });
}

/** "a screwjob finish" is the end of one match: «نهايات مثيرة للجدل» said the whole show was to end that way (Bayley, INCIDENTS #2003). */
export function oneScrewjobFinish(text: string, source: string): string {
  if (!/\bscrewjob (?:finish|ending)\b/i.test(String(source || "")) || /\b(?:finishes|endings|screwjobs)\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبل]?)نهايات (مثيرة للجدل|غير نظيفة|جدلية)(?![ء-ي])/g, "$1نهاية $2");
}

/** «The Rock Reacts to Clint Eastwood's Death» with a source that says he is mourning: «ينعى …», not «يعلق على وفاة …», which
 *  hides what he said (INCIDENTS #1826). Only when the source calls it mourning or a tribute. */
export function mournsNotComments(title: string, source: string): string {
  if (!/\bmourn(?:s|ed|ing)?\b|\bpa(?:ys|id|ying) tribute\b/i.test(String(source || ""))) return title;
  return String(title || "").replace(/(?<![ء-ي])([يت])علق على وفاة(?= [ء-يA-Za-z])/, "$1نعى");
}

/** «سبق لكودي رودز وزيلا فاتو أن يواجهن في الحدث الرئيسي» (INCIDENTS #1826): two named wrestlers who met each other is «سبق أن واجه
 *  أ ب», and two men never take the women's plural. */
export function fixMetEachOther(text: string, source: string): string {
  const women = /\b(?:she|her|women'?s)\b/i.test(String(source || "")) && !/\b(?:he|him|his)\b/i.test(String(source || ""));
  noWawRe();
  return String(text || "").replace(/(?<![ء-ي])سبق ل((?:[ء-ي]+ ){1,4}?)و((?:[ء-ي]+ ){1,4}?)أن ي(?:ت)?واجه(?:ن|وا|ان|ا)(?= (?:في|خلال|على|يوم|من))/g, (m, a, b) =>
    ALL_AR_NAMES.includes(a.trim()) && ALL_AR_NAMES.includes(b.trim()) ? `سبق أن ${women ? "واجهت" : "واجه"} ${a}${b.trim()}` : m);
}

/** «Hardcore Match» is «نزال هاردكور», not «نزال دموي»: a bloody match is another thing (GCW results, INCIDENTS #1818). */
export function hardcoreIsNotBloody(text: string, source: string): string {
  if (!/\bhardcore\b/i.test(String(source || "")) || /\b(?:death\s?match(?:es)?|blood\w*|bled|bleeding)\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/النزال(ات)? الدموي(?:ة)?(?![ء-ي])/g, "نزال$1 الهاردكور").replace(/(نزالا?|نزالات|مواجهة) دموي(?:ا|ة)?(?![ء-ي])/g, "$1 هاردكور");
}

/** "You can check out the full advertised card for this week's show below" in a story about a live event: the Madison
 *  Square Garden matches were written as the card of the next RAW (INCIDENTS #1816). Returns the sentence that puts a
 *  list of matches on the TV show. */
export function liveEventCardOnTv(body: string, rawTitle: string, source: string): string {
  if (!/\b(?:live event|house show)\b/i.test(String(rawTitle || "")) || !/\bcard for (?:this|the|that)\b[^.\n]{0,40}\b(?:show|event)\b/i.test(String(source || ""))) return "";
  for (const s of String(body || "").split(/[.!؟\n]+/)) {
    const tv = /(?<![A-Za-z])(?:WWE )?(?:RAW|SmackDown|NXT)(?![A-Za-z])/i.exec(s);
    if (tv && /(?<![ء-ي])[وبل]?(?:ال)?(?:بطاقة|قائمة|جدول)(?![ء-ي])/.test(s) && (s.match(/(?<![ء-ي])[وبل]?(?:ال)?(?:نزال|مواجهة|نزالا)(?![ء-ي])/g) || []).length >= 2) return s.trim();
  }
  return "";
}

/** «ذا أوسوز | فريق ذا 946» is two tags glued in one (three stories, INCIDENTS #1687): each name is its own tag page. */
export function splitGluedTags(tags: string[]): string[] {
  return [...new Set(tags.flatMap((t) => String(t || "").split(/\s*[|｜]\s*/)).map((t) => t.trim()).filter(Boolean))];
}

/** «يوم 25 ديسمبر المقبل» in a story published on 15 December (The Rock story, INCIDENTS #1685) reads as next year's
 *  December: a day still ahead in the month of publishing is «الجاري». */
export function nextMonthIsThisMonth(text: string, now: Date): string {
  const month = AR_MONTHS[now.getUTCMonth()];
  return text.replace(new RegExp(`(?<!\\d)(\\d{1,2}) (${month}) (?:المقبل|القادم)(?![\\u0621-\\u064A])(?! (?:عام )?\\d{4})`, "g"),
    (m, d, mo) => Number(d) >= now.getUTCDate() && Number(d) <= 31 ? `${d} ${mo} الجاري` : m);
}

/** Two quotes one after the other with nothing between them, when the source has them from two people
 *  («Levesque: “…” DeSantis: “…”», INCIDENTS #1685): the reader gives both to the first one. Returns the second quote. */
export function quoteSpeakerMissing(body: string, source: string): string {
  const speakers = new Set([...String(source || "").matchAll(/(?:^|[\n.!?”"] *)([A-Z][\w'’.-]+(?: [A-Z][\w'’.-]+){0,2}): ?["“]/g)].map((m) => m[1]));
  if (speakers.size < 2) return "";
  return /^>[^\n]*[ء-ي][^\n]*\n(?:\s*\n)+>\s*(["“«][^\n]{0,80})/m.exec(body)?.[1] || "";
}

/** «أوضح المصدر أن…» for a speaker the source names («Self Made Pro addressed…», Kevin Knight story, INCIDENTS #1689): the
 *  reader never learns who said it. Quiet when the source itself talks about a source, an insider or a report. */
export function speakerCalledSource(body: string, source: string): string {
  if (/\b(?:sources?|insiders?|report(?:s|ed|edly)?)\b/i.test(String(source || ""))) return "";
  return /(?<![ء-ي])[وف]?(?:أوضح|أكد|ذكر|أضاف|أشار|قال|كشف|صرح|تابع)\s+المصدر(?![ء-ي])[^\n.]{0,60}/.exec(body)?.[0] || "";
}

/** "not as far along in the process as Kyle" written «في مرحلة تطوير تسبق زميله كايل» (INCIDENTS #1689): the one who is
 *  behind reads as the one ahead. */
export function behindWrittenAsAhead(body: string, source: string): string {
  if (!/\bnot (?:quite )?as far along\b/i.test(String(source || ""))) return "";
  return /(?<![ء-ي])مرحلة(?:\s+[ء-ي]+){0,2}\s+(?:تسبق|تتقدم|متقدمة)(?![ء-ي])[^\n.،]{0,40}/.exec(body)?.[0] || "";
}

/** «جوش بيجاك» for Josh Bishop in a report that also names Donovan Dijak «ديجاك» (MLW Fusion title, INCIDENTS #1693): the
 *  surname is two surnames of the source melted into one. `names` are the Arabic names of the source's people. Only a word
 *  that starts like the right surname and ends (3+ letters) like another person's surname is changed. */
export function fixBlendedSurnames(text: string, names: string[]): string {
  const people = names.map((n) => String(n || "").split(" ")).filter((w) => w.length === 2 && w.every((x) => /^[ء-ي]{2,}$/.test(x)));
  const known = new Set(people.map((w) => w.join(" ")));
  let out = String(text || "");
  for (const [first, last] of people) {
    out = out.replace(new RegExp(`(?<![ء-ي])([وبلفك]?)${first} ([ء-ي]{4,})(?![ء-ي])`, "g"), (all, pre: string, w: string) => {
      if (known.has(`${first} ${w}`) || w[0] !== last[0]) return all;
      const melted = people.some(([, other]) => other !== last && other !== w && other.length >= 4 && w.endsWith(other.slice(-Math.max(3, other.length - 1))));
      return melted ? `${pre}${first} ${last}` : all;
    });
  }
  return out;
}

/** Triple H is "WWE CCO" (content), written «المدير التنفيذي للعمليات» (COO, INCIDENTS #1693). */
export function ccoNotOperations(text: string, source: string): string {
  const src = String(source || "");
  if (!/\bCCO\b|\bChief Content Officer\b/i.test(src) || /\bCOO\b|\bChief Operati(?:ng|ons) Officer\b/i.test(src)) return text;
  return text.replace(/(?<![ء-ي])(?:المدير التنفيذي للعمليات|مدير العمليات(?: التنفيذي)?|(?:ال)?رئيس (?:ال)?تنفيذي للعمليات)(?![ء-ي])/g, "المسؤول الإبداعي الأول");
}

/** "Brick Savage takes kendo shots from Everett" written «وجه بريك سافاج ضربات … لإيفريت» (INCIDENTS #1693): the one who
 *  was hit reads as the one who hit. Returns the Arabic phrase, or "". */
export function shotsTakenWrittenAsGiven(body: string, source: string, glossary: Record<string, string>): string {
  for (const m of String(source || "").matchAll(/([A-Z][\w'’.-]+(?: [A-Z][\w'’.-]+){0,2}) (?:takes|took|eats|ate) (?:[\w-]+ ){0,4}(?:shots?|strikes?|punches|kicks|blows) from /g)) {
    const words = m[1].split(" ");
    const ar = words.map((_w, i) => glossary[words.slice(i).join(" ")]).find(Boolean);
    const hit = ar && new RegExp(`(?<![ء-ي])[وف]?(?:وجه|وجهت|سدد|سددت)\\s+${ar}\\s+[^\\n.،]{0,40}?(?:ضرب|لكم|ركل)[^\\n.،]{0,50}`).exec(String(body || ""));
    if (hit) return hit[0];
  }
  return "";
}

/** "had previously urged people to…" at the end of a source written «وختم حديثه بالتأكيد…» (Triple H story, INCIDENTS
 *  #1693): an older statement reads as the end of this interview. */
export function earlierStatementAsClosing(body: string, source: string): string {
  const src = String(source || "");
  if (!/\bhad (?:previously|earlier) (?:urged|said|stated|asked|told|called|claimed|advised|encouraged)\b/i.test(src)) return "";
  if (/\b(?:conclud|clos(?:ed|ing)|end(?:ed|ing) (?:by|with|his|her)|finished (?:by|with|his|her)|wrapped up|lastly|finally)/i.test(src)) return "";
  return /(?<![ء-ي])[وف]?(?:ختم|ختمت|اختتم|اختتمت)\s+(?:حديث|كلام|تصريحات)[ء-ي]*[^\n.]{0,60}/.exec(String(body || ""))?.[0] || "";
}

/** "Grey closed out Tuesday's episode with a promo" written «افتتحت عرض الثلاثاء» (Kendal Grey, INCIDENTS #1694). Changed only
 *  when the source says someone closed the show and never says anyone opened it ("opened the floor" is not the show). */
export function closedWrittenAsOpened(text: string, source: string): string {
  const src = String(source || "");
  const show = "(?:[\\w'’\"“”.]+ ){0,4}(?:show|episode|broadcast|night|Raw|SmackDown|NXT|Dynamite|Collision|iMPACT)\\b";
  if (!new RegExp(`\\bclosed (?:out )?${show}`, "i").test(src)) return text;
  if (/\b(?:kick(?:s|ed|ing)? (?:things )?off|opening (?:segment|match|promo|bout)|opener|started (?:the|off)|began the)\b/i.test(src) || new RegExp(`\\bopen(?:s|ed|ing)? (?:up )?${show}`, "i").test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وف]?)افتتح(ت?)(?= (?:ال)?(?:عرض|حلقة|عروض|ليلة|أمسية)(?![ء-ي]))/g, "$1اختتم$2");
}

/** "should Baylor get involved, they will forfeit their rematch" written «مع فرض شروط صارمة تحذر من التدخل» (INCIDENTS #1694):
 *  the reader never learns the condition. Quiet once the story states any condition (إذا، في حال، لو). */
export function conditionLeftVague(body: string, source: string): string {
  const text = String(body || "");
  if (!/\b(?:if|should)\b[^.\n]{0,120}\b(?:interferes?|gets? involved)\b/i.test(String(source || ""))) return "";
  if (/(?<![ء-ي])[وف]?(?:إذا|لو|(?:في|ب)\s?حال(?:ة)?|بشرط)(?![ء-ي])/.test(text)) return "";
  return /(?<![ء-ي])(?:[وفب]|مع )?(?:فرض )?شروط(?:ا)? (?:صارمة|خاصة|محددة|مشددة|إضافية)[^\n.]{0,60}/.exec(text)?.[0] || "";
}

/** "a Christmas Chaos match" written «نزال أسلحة وعشوائية (Christmas Chaos)» (INCIDENTS #1696): an invented description of a named
 *  match is dropped and the name stays. Only when the source names that match and says nothing of weapons or lawlessness. */
export function inventedMatchGloss(text: string, source: string): string {
  const src = String(source || "");
  if (/\b(?:weapons?|street fight|extreme|hardcore|no[- ](?:dq|disqualification|holds[- ]barred|rules)|anything goes|unsanctioned|random)\b/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])((?:ال|لل|ل|ب|و)?نزال) ((?:[ء-ي]+ ){1,4})\(([A-Z][A-Za-z' ]+)\)/g, (all, match, gloss, name) =>
    /(?:أسلحة|عشوائي|فوضوي|فوضى|بلا قواعد|دون قواعد|دموي)/.test(gloss) && src.toLowerCase().includes(name.trim().toLowerCase()) ? `${match} ${name.trim()}` : all);
}

/** "figure out who he is without that attachment" written «هويته كمصارع مستقل» (Zilla Fatu, INCIDENTS #1696): an independent
 *  wrestler has no company. The word goes when the source never speaks of the independents. */
export function independentNotInSource(text: string, source: string): string {
  if (/\b(?:independents?|independently|indies?|indy|freelanc\w*|free[- ]agents?|free agency|unsigned)\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])(كمصارع|كمصارعة) مستقلة?(?![ء-ي])/g, "$1");
}

/** "Shiloh and Lizzy challenge Izzi and Niko" written «وتحدت إيزي ونيكو» (INCIDENTS #1696): the challenged side stands right after
 *  the verb and the challenger is not named in the sentence, so the reader takes it the other way round. Returns the sentence. */
export function challengerSwapped(body: string, source: string, glossary: Record<string, string>): string {
  const firsts = new Map<string, string>();
  for (const [en, ar] of Object.entries(glossary)) {
    if (!en.includes(" ") || !String(source || "").includes(en)) continue;
    const e = en.split(" ")[0], a = String(ar).split(" ")[0];
    if (e.length > 2 && a.length > 2) { firsts.set(e, a); firsts.set(en.split(" ").pop()!, a); }
  }
  for (const m of String(source || "").matchAll(/([^.\n]{0,80}?)\b(?:challenges?|challenged) ([^.\n]{2,50}?) (?:to|for) (?:an?|the)\b/g)) {
    const named = (s: string) => [...firsts].filter(([en]) => new RegExp(`\\b${en}\\b`).test(s)).map(([, ar]) => ar);
    const by = named(m[1]), target = named(m[2]);
    if (!by.length || !target.length || target.some((t) => by.includes(t))) continue;
    for (const s of String(body || "").split(/[.\n]/)) {
      const v = /(?<![ء-ي])[وف]?(?:تحدى|تحدت|تحدوا) ([ء-ي]+)/.exec(s);
      if (v && target.includes(v[1]) && !by.some((b) => s.includes(b))) return s.trim().slice(0, 120);
    }
  }
  return "";
}

/** «ظظهوره» → «ظهوره», «ععداوة» → «عداوة»: the letters doubled_first_letter refuses (#1238, #1396, #1799) are never a real word, so
 *  the slip is put right instead of refusing the whole story (Mustafa Ali story, INCIDENTS #1932). Idempotent. */
export function fixDoubledFirstLetter(text: string): string {
  return String(text || "")
    .replace(/(?<![ء-ي])([وفبكل]?ال)([ثجحخدذرزسشصضطظعغفقك])\2+(?=[ء-ي])/g, "$1$2")
    .replace(/(?<![ء-ي])([وبل]?)([ثجحخذرزسشصضطظعغق])\2+(?=[ء-ي])/g, "$1$2")
    .replace(/(?<![ء-ي])([وفبلك]?)أأ(?=[ء-ي])/g, "$1أ");
}

/** "work ethic" is how hard she works, not her morals: «سوء أخلاقها في العمل» accused Tyra Mae Steel of bad manners
 *  (INCIDENTS #1932). Only when the source says it. Idempotent. */
export function workEthicNotMorals(text: string, source: string): string {
  if (!/\bwork ethic\b/i.test(String(source || ""))) return text;
  return String(text || "")
    .replace(/(?<![ء-ي])([وبل]?)سوء أخلاق(?:يات)?(ه|ها|هم) في العمل(?![ء-ي])/g, "$1قلة جديت$2 في العمل")
    .replace(/(?<![ء-ي])([وبل]?)أخلاق(?:يات)?(ه|ها|هم) في العمل(?![ء-ي])/g, "$1جديت$2 في العمل")
    .replace(/(?<![ء-ي])([وبل]?)أخلاق(?:يات)? عمل(ه|ها|هم)(?![ء-ي])/g, "$1جديت$2 في العمل")
    .replace(/(?<![ء-ي])([وبل]?)أخلاق(?:يات)? العمل(?![ء-ي])(?!\s+ال)/g, (_m, p: string) => `${p === "ل" ? "لل" : `${p}ال`}جدية في العمل`);
}

export function applyCorrections(text: string, corrections = loadCorrections()): string {
  if (!text) return text;
  text = repairMojibake(text); // #1905
  let out = fixHangmanPage(fixEraCalledShow(fixMidCardMainEvent(fixHeadlessResults(fixResultAboveHeading(fixBestOfFalls(fixDrawTrophy(fixSubjunctiveDuals(fixCountDuals(fixTimeDuals(fixNumberGender(fixArabicSingleQuotes(decodeHtmlEntities(text)))))))))))));
  for (const c of withLamAlefForms(corrections)) {
    out = out.replace(correctionRegex(c), (m, prefix = "", ...rest) => {
      // a regex rule may carry named parts over: «نكوص (?<who>…) ب(?<what>وعده)» → «تراجع $<who> عن $<what>» (INCIDENTS #1261)
      const groups = typeof rest[rest.length - 1] === "object" ? rest[rest.length - 1] as Record<string, string | undefined> : undefined;
      const right = c.regex && groups ? c.right.replace(/\$<(\w+)>/g, (_g, n: string) => groups[n] ?? "") : c.right;
      // the text is already right: «لعودة→للعودة» read «للعودة» as «ل» + «لعودة» and wrote «لللعودة» (INCIDENTS #944)
      return m === right ? m :
      // "بـWWE SmackDown": a joined preposition before an English name takes a tatweel
      prefix && /^[A-Za-z]/.test(right) && !prefix.endsWith("و") ? `${prefix}ـ${right}` : `${prefix}${right}`;
    });
    // a rule that deletes a phrase leaves a double space behind
    if (!c.right) out = out.replace(/(\S) {2,}(?=\S)/g, "$1 ");
  }
  // the doubled letter after corrections.json: «سسترز أوف سين» has its own rule there (INCIDENTS #1932)
  return showYearNotSpan(fixDoubledFirstLetter(fixTrioLabelOfFour(fixDroppedBeforeB(fixPlainDuals(fixPeopleDuals(anySubjunctiveDual(womenSubjunctiveDuals(repeatedPairToPlural(predicateOfAnna(nounAfterPreposition(sinceIsNeverAhead(thingsLeftBehind(rivalPromotionsVerb(out)))))))))))))); // last: corrections.json has its own rules for «الثنائي سيشاركان»
}

function excerptAround(text: string, index: number, len = 0): string {
  const start = Math.max(0, index - 25);
  return text.slice(start, index + len + 25).replace(/\s+/g, " ").trim();
}

function stripNonProse(body: string): string {
  return body
    .replace(/<blockquote[\s\S]*?<\/blockquote>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^\s*\{%.*%\}\s*$/gm, " ");
}

interface Rule { code: string; severity: Severity; re: RegExp; message: string; fields?: ("title" | "body" | "tags")[] }
// Words that legitimately repeat (team names like "Bang Bang Gang").
// Words that legitimately repeat: team/wrestler names ("Bang Bang", "JJ"), the old
// letter-by-letter spellings of federations ("دبليو دبليو إي", "إيه إيه إيه") and
// quoted emphasis. Only words of 4+ letters are ever collapsed.
const TATWEEL_PREFIXES = new Set(["ب", "ل", "ال", "وب", "ول", "فب", "فل", "لل", "بال", "وال", "كال", "ولل", "وبال"]);
const LEGIT_DOUBLES = new Set(["بانغ", "بانج", "دبليو", "دابليو", "أبدا", "أبداً", "ابدا", "جدا", "جداً", "كلا", "هيا"]);
// Ring names that ARE a doubled word — «كيلي كيلي», «بووم بووم», «زي زي» — come from the names
// glossary: the repeated-word fix turned «Kelly Kelly» into «كيلي» (INCIDENTS #138).
try {
  const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
  for (const v of Object.values(names)) for (const m of String(v).matchAll(/(?<!\S)(\S+)\s+\1(?!\S)/g)) LEGIT_DOUBLES.add(m[1]);
} catch { /* the glossary is optional here */ }
// How many different glossary wrestler names (Arabic spelling) a line holds; longest names are
// taken first so «تانك ليدجر» isn't also counted as «تانك».
let GLOSSARY_AR: string[] | null = null;
function glossaryNamesIn(line: string): number {
  if (!GLOSSARY_AR) {
    try {
      const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
      GLOSSARY_AR = [...new Set(Object.values(names).map(String).filter((v) => /^[\u0621-\u064A ]{5,}$/.test(v)))].sort((a, b) => b.length - a.length);
    } catch { GLOSSARY_AR = []; }
  }
  let rest = ` ${line} `, n = 0;
  for (const name of GLOSSARY_AR) {
    const re = new RegExp(`(?<![\\u0621-\\u064A])و?${name}(?![\\u0621-\\u064A])`);
    if (re.test(rest)) { n++; rest = rest.replace(re, " "); }
  }
  return n;
}
// «يذكر أن إيفانز وبينتا يستعد للمنافسة»: two people joined by «و» before a singular verb — the verb has to be
// plural («يستعدون»), never dual (Jevon Evans story, round 2026-10-29). A glossary name whose second word starts
// with «و» («كيت ويلسون») is one person, not two, and stays.
export function pairSingularVerb(text: string): { index: number; match: string } | null {
  const re = /(?<![ء-ي])أن\s+(?!ال)([ء-ي]{3,})\s+و(?!ال)([ء-ي]{3,})\s+(?:ي|ت)(?:ستعد|نافس|واجه|خوض|شارك|عود|طمح|سعى|تطلع|دافع|حتفظ|ظهر|لتقي|نتظر|تحدث|خطط|حتفل|حاول|رغب|ريد)(?![ء-ي])/g;
  if (!GLOSSARY_AR) glossaryNamesIn("");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const joined = `${m[1]} و${m[2]}`;
    if ((GLOSSARY_AR || []).some((n) => n.includes(joined))) continue;
    return { index: m.index, match: m[0] };
  }
  return null;
}
// «مستقبل الشراكة وعلاقة العمل بين اتحاد TNA واتحاد OVW», «آخر المستجدات حول جوردين جريس»: a headline that names a topic
// and never says what happens, although the prompt forbids it (round 2026-10-29, INCIDENTS #985). Only when the
// headline holds no present/future verb («مستقبل كايري ساني مع AEW يظل غير حاسم» says something and stays).
export function titleVagueTopic(title: string): string | null {
  const t = (title || "").trim();
  // «تقارير تشكك في حسم المرشح الأول لاستضافة عرض WWE Royal Rumble 2028» hid the news (Orlando is no longer the
  // frontrunner) behind «doubt about settling the candidate» (INCIDENTS #1449).
  const doubt = t.match(/(?<![ء-ي])[تي]شكك\s+في\s+حسم(?![ء-ي])|(?<![ء-ي])حسم\s+(?:هوية\s+)?المرشح(?![ء-ي])/);
  if (doubt) return doubt[0];
  // «أوبا فيمي: الوضع الحالي لعودته إلى WWE وسط غيابه عن الشاشة» read like a quote and named only a topic; the news
  // was that WWE has no return date or plans for him (INCIDENTS #1594).
  const colonStatus = t.match(/^[^:]{3,40}:\s*((?:الوضع|آخر\s+(?:المستجدات|التطورات))(?![ء-ي])[^:]*)$/);
  if (colonStatus && !/(?<![ء-ي])(?:[وف]?[يت][ء-ي]{2,}|قد|سي[ء-ي]{3,}|لا|لم|لن)(?![ء-ي])/.test(colonStatus[1])) return t;
  // «ردود الفعل في الكواليس على صعود إيثان بايج» / «رد الفعل الداخلي بخصوص مسيرة …» copied Ringside News' «Backstage
  // Reaction To …» word for word and never said WHAT the reaction was (INCIDENTS #1611, #1612): say it («يحظى بإشادة»).
  const reaction = /^(?:رد|ردود)\s+(?:ال)?فعل\s+(?:(?:ال)?داخلي(?:ة)?|(?:في|خلف|داخل)\s+(?:ال)?كواليس)(?![ء-ي])/.test(t);
  // «تقارير: خطط WWE بشأن بطولة القارات للسيدات قبل عرض …» copied «WWE's Plans for …» and never said the plan or the
  // news (IYO SKY out for most of 2027) (INCIDENTS #1801).
  const plans = t.match(/^(?:(?:تقارير|تقرير)\s*:\s*)?((?:ال)?خطط\s+(?:[^\s:]+\s+){1,3}(?:بشأن|بخصوص|حول)\s[^:]*)$/);
  if (plans && !/(?<![ء-ي])(?:[وف]?[يت][ء-ي]{2,}|قد|سي[ء-ي]{3,})(?![ء-ي])/.test(plans[1])) return t;
  // «السبب وراء فوز داميان بريست ببطولة …» copied «Reason Behind …» and kept the reason itself for the text (INCIDENTS
  // #1802). A headline that gives it («سبب غياب … يعود إلى إصابة») or a colon stays.
  if (/^(?:(?:تقارير|تقرير)\s*:\s*)?(?:ال)?(?:سبب|أسباب)\s+[^:]*$/.test(t) && !/(?<![ء-ي])(?:هو|هي|كان|كانت|جاء|[يت]عود|[يت]كمن|[يت]رتبط|[يت]تعلق)(?![ء-ي])/.test(t)) return t;
  // «ديف ميلتزر يكشف السبب الحقيقي وراء استغناء WWE عن تايرا مي ستيل» copied «Real Reason WWE Released …» past the rule
  // above with a name in front, and kept the reason for the text (INCIDENTS #1932). A colon says it and stays.
  if (/^[^:]*(?<![ء-ي])[يت]?(?:كشفت?|وضحت?)\s+(?:عن\s+)?السبب\s+(?:الحقيقي|الفعلي)(?![ء-ي])[^:]*$/.test(t)) return t;
  // «بايج تكشف عما أرعبها أكثر من …» / «ما يقال في الكواليس حول إصابة …» copied «Reveals What …» / «What's Being Said …» and
  // kept the answer for the text (INCIDENTS #1950). A colon says it and stays.
  if (/^[^:]*(?<![ء-ي])[يت]?كشفت?\s+(?:عما|عن\s+ما)(?![ء-ي])[^:]*$/.test(t) || /^ما\s+(?:يقال|قيل|يدور|يتردد)(?![ء-ي])[^:]*$/.test(t)) return t;
  // «حقيقة منشور شون سبيرز الغامض حول اعتزاله» copied «Truth Behind …» and kept the truth for the text (INCIDENTS #1974)
  if (/^(?:ال)?حقيقة\s+[^:]*$/.test(t)) return t;
  // «خطط WWE الأصلية لفترة احتفاظ آيو سكاي ببطولة …» copied «WWE's Original Plans for …» and kept the plan itself for the
  // text (INCIDENTS #1803). A verb («… انهارت في اللحظة الأخيرة») or a colon gives the news and stays.
  const namedPlans = t.match(/^(?:(?:تقارير|تقرير)\s*:\s*)?((?:ال)?خطط\s[^:]*)$/);
  if (namedPlans && /(?<![ء-ي])(?:ال)?(?:أصلية|حالية|مستقبلية|محتملة|سابقة|مبدئية)(?![ء-ي])/.test(namedPlans[1])
    && !/(?<![ء-ي])(?:[وف]?[يت][ء-ي]{2,}|قد|كان|سي[ء-ي]{3,}|(?!ال)[ء-ي]{2,}[^اي\s]ت)(?![ء-ي])/.test(namedPlans[1])) return t;
  // «الكشف عن خطط WWE طويلة الأجل لبطولة جون سينا الكلاسيكية» / «تفاصيل خطط WWE لظهور ذا روك …» promise a plan and never
  // say it (INCIDENTS #1812). A plan named by its deed («لفوز/لنزال/تصعيد …») or a verb in the present stays.
  const revealed = t.match(/^(?:(?:تقارير|تقرير)\s*:\s*)?(?:(?:ال)?كشف\s+عن|(?:ال)?تفاصيل|توقعات\s+(?:حول|بشأن))\s+((?:ال)?خطط\s[^:]*)$/);
  if (revealed && !/(?<![ء-ي])(?:ل?(?:فوز|نزال|مواجهة|تصعيد|نقل|إقامة|ضم)|[وف]?[يت][ء-ي]{2,}|سي[ء-ي]{3,})(?![ء-ي])/.test(revealed[1].replace(/(?<![ء-ي])التي\s+لم\s+\S+/g, " "))) return t;
  // «WWE SmackDown: تفاصيل نزالات عرض 25 ديسمبر 2026 وكواليسه» copied «Full Match Card and Backstage Notes Revealed» and
  // named not one match (INCIDENTS #1806).
  if (/^(?:[^:]{2,40}:\s*)?(?:ال)?تفاصيل\s+(?:ال)?(?:نزالات|مواجهات|بطاقة|قائمة)(?![ء-ي])[^:]*$/.test(t) && !/(?<![ء-ي])(?:[وف]?[يت](?!فاصيل)[ء-ي]{2,}|قد|سي[ء-ي]{3,}|ضد)(?![ء-ي])/.test(t)) return t;
  // «جيفون إيفانز يعبر عن ارتيابه من قصة مستمرة في WWE» copied «Suspicious Of One Ongoing WWE Storyline» and hid the two
  // stars it is about (Punk and Rollins) (INCIDENTS #1912).
  const someStory = t.match(/(?<![ء-ي])[بل]?(?:قصة|أحداث|إحدى القصص)\s+(?:مستمرة|جارية|حالية|الحالية|المستمرة|الجارية)(?:\s+(?:في|داخل)\s+(?:اتحاد\s+)?(?:WWE|AEW|TNA))?$/);
  if (someStory) return someStory[0];
  // «تفاصيل حول برنامج واقعي محتمل يجمع بين …» copied «Details On A Potential …» and kept the news (TKO people back it)
  // for the text (INCIDENTS #1828). A colon says it and stays.
  // «تفاصيل جديدة حول انسحاب ويل أوسبراي …» copied «Additional Details On …» past it with an adjective (INCIDENTS #1931).
  if (/^(?:ال)?(?:تفاصيل|معلومات)\s+(?:(?:جديدة|إضافية|أخرى|حصرية|أكثر)\s+)?(?:حول|عن|بشأن|بخصوص)\s[^:]*$/.test(t)) return t;
  // «ويلي ماك يكشف تفاصيل جديدة ومحبطة عن وضع عقده» copied «Reveals Frustrating Update on …» with a name in front, «توني خان يكشف
  // مستجدات عودة …», «مستجدات وضع عقد بايلي»: the news (paid per appearance only) stayed in the text (INCIDENTS #1956). A colon says it and stays.
  if (/^[^:]*(?<![ء-ي])[يت]?كشفت?\s+(?:عن\s+)?(?:تفاصيل|معلومات)\s+(?:جديدة|إضافية|أخرى|حصرية)(?:\s+و?[ء-ي]+ة)?\s+(?:عن|حول|بشأن|بخصوص)(?![ء-ي])[^:]*$/.test(t)
    || /^(?:[^:]*(?<![ء-ي])[يت]?كشفت?\s+(?:عن\s+)?)?(?:آخر\s+)?(?:ال)?مستجدات(?![ء-ي])(?!\s+(?:مقلقة|مطمئنة|سارة|إيجابية|سلبية|محبطة|صادمة)(?![ء-ي]))[^:]*$/.test(t)) return t;
  // «غونتر يكشف عن المدة المتبقية في عقده مع WWE» copied «Reveals How Much Time Is Left on …» and kept the four years for the
  // text (INCIDENTS #1957). A colon or a number of years says it and stays.
  if (/^[^:]*(?<![ء-ي])[يت]?كشفت?\s+(?:عن\s+)?(?:ال)?(?:مدة|فترة)\s+(?:ال)?(?:متبقية|باقية)(?![ء-ي])[^:]*$/.test(t) && !/(?<![ء-ي])(?:سنوات|سنة|سنتين|عامين|أعوام|أشهر|شهرين|أسابيع)(?![ء-ي])/.test(t)) return t;
  // «تفاصيل كواليس WWE وردود الفعل على أزمة لاهيدرا وستيفاني فاكير» copied «Backstage Reaction to …» past the reaction rules
  // below and never said what the reaction was (INCIDENTS #1873). A colon says it and stays.
  if (/^(?:ال)?تفاصيل\s+(?:(?:من|في)\s+)?(?:ال)?كواليس(?![ء-ي])[^:]*$/.test(t)) return t;
  // «تفاصيل عدم رغبة اتحاد AEW في التوقيع مع …» / «تفاصيل توقيت عودة …» copied «Reason …» / «Current Timeline …» and kept the
  // reason or the date itself for the text (INCIDENTS #1952). A colon says it and stays.
  if (/^(?:ال)?تفاصيل\s+(?:عدم|رفض|رغبة|توقيت|الموعد|سبب|أسباب)(?![ء-ي])[^:]*$/.test(t)) return t;
  // «كيلاني جوردان تكشف النصيحة التي تلقتها من جون سينا» copied «Reveals Advice She Got From …» and kept the advice itself
  // for the text (INCIDENTS #1811). A colon or «أن/بعدم» after the advice says it and stays.
  if (/^[^:]*(?<![ء-ي])[يت]?كشفت?\s[^:]*(?<![ء-ي])(?:ال)?(?:نصيحة|نصائح)(?![ء-ي])[^:]*$/.test(t) && !/(?:نصيحة|نصائح)[^:]*(?<![ء-ي])(?:ب?أن|ب?ألا|بعدم)(?![ء-ي])/.test(t)) return t;
  // «الموعد المتوقع لعودة راندي أورتن …» copied «Current Return Timeline» and kept the date (Royal Rumble) for the text; «موقف
  // سويرف ستريكلاند من المشاركة في …» copied «Status For …» and never said he is unlikely to be there (INCIDENTS #1934).
  // A colon, a day/month or a verb in the present says it and stays.
  if (/^(?:(?:ال)?كشف\s+عن\s+)?(?:ال)?(?:موعد|توقيت|جدول)\s+(?:ال)?(?:متوقع|مرتقب|محتمل)\s+ل(?:عودة|رجوع|ظهور)(?![ء-ي])[^:]*$/.test(t)
    && !/(?<![ء-ي])(?:يوم|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر|هو|[وف]?سي[ء-ي]{3,})(?![ء-ي])/.test(t)) return t;
  if (/^(?:[^:]*(?<![ء-ي])[يت]ناقش(?:ون|ن)?\s+|(?:ال)?كشف\s+عن\s+)?موقف\s[^:]*(?<![ء-ي])من\s+(?:ال)?مشاركة(?![ء-ي])[^:]*$/.test(t)
    && !/(?<![ء-ي])(?:يظل|يبقى|لا|لن|لم|غير|قد|سي[ء-ي]{3,})(?![ء-ي])/.test(t)) return t;
  // «الكشف عن موعد ظهور شايلو هيل الأول داخل الحلبة …» copied «In-Ring Debut Revealed» and kept the date itself for the text
  // (INCIDENTS #1939). A colon or a day with its month says it and stays.
  if (/^(?:ال)?كشف\s+عن\s+(?:ال)?(?:موعد|تاريخ|توقيت|مكان)(?![ء-ي])[^:]*$/.test(t)
    && !/\d{1,2}\s+(?:يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)(?![ء-ي])/.test(t)) return t;
  // «تحديث حول مبيعات تذاكر عرض AEW Revolution 2027» / «يقدم تحديثا حول وضع عقده» copied «Update On …» and kept the update
  // itself (18,021 tickets) for the text (INCIDENTS #1930). A colon or an adjective («تحديثا مقلقا») says it and stays.
  if (/^(?:ال)?تحديث(?:ات)?\s+(?:(?:جديد|جديدة|من\s+(?:ال)?كواليس|(?:ال)?كواليس)\s+)?(?:حول|بشأن|بخصوص|عن|مستقبل|وضع|حالة)(?![ء-ي])[^:]*$/.test(t)
    || /(?<![ء-ي])[يت]قدم\s+(?:تحديثا|تحديثات)\s+(?:جديدا\s+|جديدة\s+)?(?:حول|بشأن|بخصوص|عن)(?![ء-ي])[^:]*$/.test(t)) return t;
  // «بات ماك أفي يشيد باتحاد AEW …، والأخير يرد» copied «…, MJF Responds» and never said the answer (INCIDENTS #1814).
  if (/(?<![ء-ي])و?(?:الأخير|الأخيرة)\s+(?:[يت]رد|[يت]علق|[يت]جيب)(?:\s+علي(?:ه|ها|هم))?\s*$/.test(t)) return t;
  // «كواليس تفاعل WWE الداخلي مع أداء فريق ذا 946» copied «WWE's Internal Reaction to …» past the rule above: «كواليس» came
  // first and the promotion's name stood before «الداخلي» (INCIDENTS #1815).
  if (/^(?:كواليس\s+)?(?:رد(?:ود)?\s+(?:ال)?فعل|تفاعل)\s+(?:[^\s:]+\s+){0,2}?(?:ال)?داخلي(?:ة)?(?![ء-ي])[^:]*$/.test(t)) return t;
  // «ويل أوسبراي يكشف تطورات تعافيه …» copied «Provides An Update On …» and never said whether he is better (INCIDENTS
  // #1816). An adjective («مستجدات مقلقة بشأن إصابتها») or a colon says it and stays.
  if (/(?<![ء-ي])[يت]كشف\s+(?:عن\s+)?(?:آخر\s+)?(?:ال)?(?:تطورات|مستجدات)\s+(?:(?:حول|بشأن)\s+)?(?:تعافي|حالت|إصابت|وضع)(?:ه|ها|هم)(?![ء-ي])[^:]*$/.test(t)) return t;
  // «ديف ميلتزر يقيم مبيعات تذاكر اليوم الأول …» copied «Assesses …» and never gave the verdict (INCIDENTS #1817). A colon, a
  // second verb or «بأنه» says it; «يقيم حفلا/عرضا/نزالا» (holds an event) is another verb.
  if (/^[^:]*(?<![ء-ي])[يت]قي[ّ]?م\s+(?!(?:ال)?(?:حفل|عرض|عروض|نزال|معسكر|بطول|مؤتمر|فعالي|مهرجان|دعوى|في(?![ء-ي])))[ء-ي][^:]*$/.test(t) && !/(?<![ء-ي])(?:لا|لن|لم|ب?أن|ب?أنه|ب?أنها)(?![ء-ي])|(?<![ء-ي])[يت]قي[ّ]?م\s.*(?<![ء-ي])(?:و[يت][ء-ي]{3,}|[0-9]+ من [0-9]+)(?![ء-ي])/.test(t)) return t;
  // «كواليس تأثير إصابة بانديدو على خطط …» copied «Backstage Update on Whether …» and never said that nothing changed; «كواليس
  // رد فعل WWE تجاه …» hid the reaction the same way (INCIDENTS #1819). A colon or a verb in the present says it.
  if (/^(?:كواليس\s+)?(?:تأثير|مدى\s+تأثير)\s[^:]*$|^كواليس\s+(?:رد|ردود)\s+(?:ال)?(?:فعل|أفعال)(?![ء-ي])[^:]*$/.test(t) && !/(?<![ء-ي])(?:[وف]?[يت](?!أثير|جاه)[ء-ي]{3,}|قد|لم|لن|لا|سي[ء-ي]{3,})(?![ء-ي])/.test(t)) return t;
  // «خسارة النجم غونتر للنزالات أقل إزعاجا مقارنة بهذه المشكلة» copied «Less Of A Concern Than This Prospect» and kept the
  // problem itself for the text (INCIDENTS #1836).
  if (/(?<![ء-ي])(?:[وف]?(?:ب|ل|من |عن |على |في )?هذ(?:ه|ا) (?:المشكلة|الأزمة|المسألة|الاحتمال|السبب|الأمر|الشيء))\s*$/.test(t)) return t;
  // «ديف ميلتزر يناقش توقيت بدء عرض …» copied «Assesses Start Times Of …» and never said the time he expects (INCIDENTS #1820).
  // A colon, «أن» or a second verb after it says it; «يناقش مع فلان» and «يناقش تفكيك فريق» are news themselves.
  const discussed = t.match(/^(?:(?:تقارير|تقرير)\s*:\s*)?[^:]*(?<![ء-ي])[يت]ناقش\s+(?:ال)?(?:توقيت|توقيتات|موعد|مواعيد|نهج|استراتيجي(?:ة|ته|تها))(?![ء-ي])([^:]*)$/);
  if (discussed && !/(?<![ء-ي])(?:ب?أن|ب?أنه|ب?أنها|لا|لن|لم|و[يت][ء-ي]{3,})(?![ء-ي])/.test(discussed[1])) return t;
  // «تقارير تكشف تفاصيل خطط جيمي فالون الملغاة لاستضافة …» copied «Scrapped … Plans Revealed» past the #1812 rule, which
  // starts at «تفاصيل», and never said why they were scrapped (INCIDENTS #1821). A colon or a second verb says it.
  const showsPlans = t.match(/^[^:]*?(?<![ء-ي])[يت]كشف(?:ون)?\s+(?:عن\s+)?(?:ال)?تفاصيل\s+(?:ال)?خطط(?![ء-ي])([^:]*)$/);
  if (showsPlans && !/(?<![ء-ي])(?:ب?أن|ب?أنه|ب?أنها|بسبب|لا|لن|لم|و[يت][ء-ي]{3,})(?![ء-ي])/.test(showsPlans[1])) return t;
  // «شينا باسلر تكشف تواصل روندا روزي مع فريق إبداع WWE بسبب …» copied «Recalls … Approaching WWE Creative» and never said
  // what she told them; «يحصل على مساعدة للدفاع عن بطولة …» copied «Gets Assist In Defending» and hid that he kept the title
  // (INCIDENTS #1824). A colon or a second verb says it.
  if (/^[^:]*(?<![ء-ي])[يت]كشف\s+(?:عن\s+)?تواصل\s[^:]*(?<![ء-ي])مع\s+(?:فريق\s+)?(?:ال)?(?:إبداع|كتابة|إدارة|مسؤولي)(?![ء-ي])[^:]*$/.test(t) && !/(?<![ء-ي])(?:ب?أن|ب?أنه|ب?أنها|و[يت][ء-ي]{3,})(?![ء-ي])/.test(t)) return t;
  if (/^[^:]*(?<![ء-ي])(?:[يت]حصل\s+على|[يت]تلقى)\s+مساعدة\s[^:]*(?:للدفاع|في\s+الدفاع|في\s+دفاع(?:ه|ها))\s+عن\s[^:]*$/.test(t)) return t;
  const topic = reaction || /^(?:آخر\s+(?:المستجدات|التطورات)|تطورات(?:\s+[^\s:]+)?|مستجدات)\s+(?:حول|بشأن)\s/.test(t) && !t.includes(":");
  if (!topic && !/^مستقبل\s/.test(t)) return null;
  const rest = t.split(/\s+/).slice(1).join(" ");
  if (/(?<![ء-ي])(?:[وف]?[يت][ء-ي]{2,}|قد|سي[ء-ي]{3,})(?![ء-ي])/.test(rest)) return null;
  return t;
}
// A name written half in Arabic and half in English: «مارك Briscoe» for Mark Briscoe went live in the Orange Cassidy
// story although the copy editor's rule 13 forbids it (INCIDENTS #935). Built from every two-word glossary name whose
// Arabic spelling has two words too, both ways round («مارك Briscoe» and «Mark بريسكو»).
let HALF_NAMES: { re: RegExp; ar: string }[] | null = null;
function halfNames(): { re: RegExp; ar: string }[] {
  if (HALF_NAMES) return HALF_NAMES;
  HALF_NAMES = [];
  try {
    const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
    const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const [en, ar] of Object.entries(names)) {
      const e = en.trim().split(/\s+/), a = String(ar).trim().split(/\s+/);
      // Longer names, cut at any word: «لوس بيروس del Mal» for Los Perros del Mal refused four stories (INCIDENTS #1706).
      if (e.length > 2 && e.length === a.length && e.every(w => /^[A-Za-z][A-Za-z'.-]+$/.test(w)) && a.every(w => /^[\u0621-\u064A]{2,}$/.test(w))) {
        const cuts = e.slice(1).map((_w, i) => i + 1);
        const join = (w: string[]) => w.map(esc).join("\\s+");
        const arFirst = cuts.map(k => `${join(a.slice(0, k))}\\s+${join(e.slice(k))}`).join("|");
        const enFirst = cuts.map(k => `${join(e.slice(0, k))}\\s+${join(a.slice(k))}`).join("|");
        HALF_NAMES.push({ re: new RegExp(`(?:(?<![\\u0621-\\u064A])([وفبل]?)(?:${arFirst})|(?<![A-Za-z])(?:${enFirst}))(?![\\p{L}])`, "giu"), ar: String(ar).trim() });
        continue;
      }
      if (e.length !== 2 || a.length !== 2 || !e.every(w => /^[A-Za-z][A-Za-z'.-]{2,}$/.test(w)) || !a.every(w => /^[\u0621-\u064A]{2,}$/.test(w))) continue;
      // An optional «و/ف/ب/ل» before the Arabic half: «وجادا Stone» went live (INCIDENTS #1333) — the prefix is kept.
      HALF_NAMES.push({ re: new RegExp(`(?:(?<![\\u0621-\\u064A])([وفبل]?)${esc(a[0])}\\s+${esc(e[1])}|(?<![A-Za-z])${esc(e[0])}\\s+${esc(a[1])})(?![\\p{L}])`, "giu"), ar: String(ar).trim() });
    }
  } catch { /* the glossary is optional here */ }
  return HALF_NAMES;
}
export function fixHalfEnglishNames(text: string): string {
  if (!text || !/[A-Za-z]/.test(text) || !/[\u0621-\u064A]/.test(text)) return text;
  for (const { re, ar } of halfNames()) { re.lastIndex = 0; if (re.test(text)) text = text.replace(re, (_m, pre) => (pre || "") + ar); }
  return text;
}
// «بين أوستن آريز لابرون كوزون»، «(جيف كوب روبي إكس وغايدو)»، «🏆 **الفائز:** كايل فليتشر كيفن نايت»: two glossary
// names side by side with no «و» between them, so the reader sees one person (MLW Fusion story, INCIDENTS #1334;
// 10 published stories had it). Only where two people are listed — after «بين/ضد/جهود/يجمع», right after «(» and on a winner line —
// never after a verb («واجه كودي رودز بارون كوربين» is subject + object). Names of two words or more on both sides,
// the first not a team («ذا …») or a title («بطولة …»), and the pair not itself one glossary name.
let NO_WAW_RE: RegExp | null = null;
let ALL_AR_NAMES: string[] = [];
function noWawRe(): RegExp {
  if (NO_WAW_RE) return NO_WAW_RE;
  try {
    const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
    ALL_AR_NAMES = [...new Set(Object.values(names).map((v) => String(v).trim()))];
    const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const people = ALL_AR_NAMES.filter((v) => /^[\u0621-\u064A]+(?: [\u0621-\u064A]+)+$/.test(v) && !/^(?:ذا|ال|بطولة|بطلة|بطل|فريق|عصابة|جماعة)(?: |$)/.test(v) && !/^ال/.test(v)).sort((a, b) => b.length - a.length);
    const alt = people.map(esc).join("|");
    NO_WAW_RE = alt ? new RegExp(`((?:(?<![\\u0621-\\u064A])(?:بين|ضد|جهود|[يت]?جمع) |\\(|الفائز(?:ون|ة|ات|ان)?:\\*{0,2} ))(${alt}) (${alt})(?![\\u0621-\\u064A])`, "g") : /(?!)/g;
    // «فيلانو الثالث جونيور وبانديدو فرانشيسكو أكيرا» (CMLL title, INCIDENTS #1500): a ONE-word glossary name right
    // after the list's «و», then a full multi-word name — the «و» between them is missing. One-word names were never
    // matched above. Only after « و» so a name's own surname is never split.
    const one = ALL_AR_NAMES.filter((v) => /^[\u0621-\u064A]{4,}$/.test(v) && !/^ال/.test(v)).sort((a, b) => b.length - a.length);
    NO_WAW_ONE_RE = one.length && alt ? new RegExp(`((?:^| |\\()و)(${one.map(esc).join("|")}) (${alt})(?![\\u0621-\\u064A])`, "g") : /(?!)/g;
  } catch { NO_WAW_RE = /(?!)/g; NO_WAW_ONE_RE = /(?!)/g; }
  return NO_WAW_RE;
}
let NO_WAW_ONE_RE: RegExp | null = null;
function noWawOneRe(): RegExp { noWawRe(); return NO_WAW_ONE_RE || /(?!)/g; }
export function fixNamesWithoutWaw(text: string): string {
  if (!text || !/[\u0621-\u064A]/.test(text)) return text;
  const re = noWawRe(); re.lastIndex = 0;
  const keep = (a: string, b: string) => ALL_AR_NAMES.some((v) => v.includes(`${a} ${b}`));
  const one = noWawOneRe(); one.lastIndex = 0;
  return text.replace(re, (m, pre, a, b) => (keep(a, b) ? m : `${pre}${a} و${b}`))
    .replace(one, (m, pre, a, b) => (keep(a, b) ? m : `${pre}${a} و${b}`));
}
// A letter typed three times: «ترددداته» (Orange Cassidy story), «لللعودة» and «لللقاءات» went live (INCIDENTS #935).
// Not «و» («ووودز» = و + وودز), «ه» (laughter) or «ت» («شتتت انتباهه» is a real verb).
const TRIPLED_LETTER = /([\u0621-\u0629\u062B-\u0646\u0649-\u064A])\1\1/g;
// «توجت كوين أميناتا ببطولة AEW TBS الجديدة»: she is the new champion, the belt isn't new (INCIDENTS #956)
const CROWNED_NEW_BELT = /(?<![\u0621-\u064A])(?:[وف]?(?:تو?جت?|تتو?ج|يتو?ج))(?![\u0621-\u064A])\s+(?:[^\s.،]+\s+){0,3}?بـ?بطولة\s+(?:[^\s.،]+\s+){1,5}?الجديدة(?![\u0621-\u064A])/;
export function fixTripledLetters(text: string): string {
  return text ? text.replace(TRIPLED_LETTER, "$1$1") : text;
}
/** Two alefs in a row are never Arabic spelling: «حركة أفاالانش» (Dragunov), «آيو سكااي», «تاايجي إيشيموري»,
 *  «بطاقات اائتمانية» went live (INCIDENTS #1329). The pair becomes one alef. */
export function fixDoubledAlef(text: string): string {
  return text ? text.replace(/(?<=[\u0621-\u064A])اا+|(?<![\u0621-\u064A])اا+(?=[\u0621-\u064A])/g, "ا") : text;
}
const SHOW_WORDS = "(?:العرض|عرض|عروض|WWE|AEW|TNA|RAW|Raw|SmackDown|NXT|Dynamite|Collision|Rampage|iMPACT|EVOLVE)";

const RULES: Rule[] = [
  { code: "tatweel_before_arabic", severity: "error", re: /\u0640(?=[\u0621-\u064A])|\u0640 +(?!ذا(?![\u0621-\u064A]))(?=[\u0621-\u064A])/g, message: "تطويل «ـ» (أو «ـ » بعدها مسافة) قبل اسم عربي («لـرويس»، «بـتايتشي») — التطويل بيتكتب بس قبل الاسم الإنجليزي (بـWWE)", fields: ["title", "body", "tags"] },
  { code: "show_feminine_adjective", severity: "error", re: /عرض\s+(?:[A-Za-z0-9'’!.&*-]+\s+){0,5}[A-Za-z0-9'’!.&*-]+\s+(?:الأخيرة|الاخيرة|القادمة|الماضية)(?![\u0621-\u064A])/g, message: "«عرض» مذكر: «عرض RAW الأخير/القادم» مش «الأخيرة/القادمة» (INCIDENTS #621)" },
  // «لخوض مواجهة المرتقبة»: a noun without «ال» before an adjective with «ال» — «المواجهة المرتقبة» (INCIDENTS #1196). «الأخير/الأخيرة» stay out: «عقب نزال الأخيرة» = «the latter's match»
  // «ولا أتقاضى أجري بطريقة لعينة» for «Not getting paid fucking in Chonko» (paid in chanko, the dojo's food): a curse
  // word used to stress a sentence is dropped, never turned into a manner — «بطريقة لعينة» means nothing (INCIDENTS #1308).
  { code: "curse_as_manner", severity: "error", re: /(?<![\u0621-\u064A])و?ب(?:طريقة|شكل|صورة)\s+لعين(?:ة)?(?![\u0621-\u064A])/g, message: "«بطريقة/بشكل لعين» — الشتيمة في الاقتباس للتأكيد بس: اتشال، والجملة تتكتب بمعناها («paid in chanko» = «أجري كان وجبات تشانكو») (INCIDENTS #1308)", fields: ["title", "body"] },
  { code: "indefinite_noun_definite_adjective", severity: "error", re: /(?<![\u0621-\u064A])(?:مواجهة|نزال|مباراة|عرض|فقرة|حلقة)\s+(?:المرتقبة?|القادمة?|المقبلة?|الكبيرة?|الكبرى|الماضية?)(?![\u0621-\u064A])/g, message: "اسم من غير «ال» قبل صفة فيها «ال» («لخوض مواجهة المرتقبة») — اكتب «المواجهة المرتقبة» أو «مواجهة مرتقبة» (INCIDENTS #1196)", fields: ["title", "body"] },
  { code: "verbless_opening", severity: "error", re: /(?:^|\n)\s*عرض\s+(?:اتحاد|شركة)\s+[^\n.،]{2,40}?\s+أحدث\s+(?:عرض|حلقة)\s+من/g, message: "جملة افتتاحية من غير فعل («عرض اتحاد X أحدث عرض من…») — ابدأ بفعل: «قدم اتحاد X أحدث حلقة من…» (INCIDENTS #783)", fields: ["body"] },
  // «نسب بينتا الفضل في وجود رياضة لـ lucha libre في المكسيك» — a lowercase English phrase between Arabic words is an untranslated
  // piece of the source; write it in Arabic («اللوتشا ليبري») or as a capitalised name (INCIDENTS #1604).
  { code: "lowercase_latin_phrase", severity: "error", re: new RegExp(`[${AR}]\\s+(?!vs\\b|ft\\b)[a-z]{2,}(?:\\s+[a-z]{2,})*\\s+[${AR}]`, "g"), message: "كلام إنجليزي بحروف صغيرة وسط جملة عربية («لـ lucha libre في») — اكتبه بالعربي («اللوتشا ليبري») أو كاسم بحروف كبيرة (INCIDENTS #1604)", fields: ["body"] },
  // «وبعد نحو 40 minutos، حضرت الشرطة»: a foreign word after a number, before a comma (INCIDENTS #1726)
  { code: "lowercase_latin_phrase", severity: "error", re: new RegExp(`[${AR}]\\s+[0-9]+\\s+(?!vs\\b|ft\\b|lbs\\b)[a-z]{3,}(?=\\s*[،؛.]|\\s+[${AR}])`, "g"), message: "كلمة أجنبية بعد رقم وسط جملة عربية («40 minutos») — اكتبها بالعربي («40 دقيقة»)", fields: ["title", "body"] },
  { code: "lowercase_latin_fragment", severity: "error", re: new RegExp(`[${AR}]\\s+(?!vs\\b|ft\\b)[a-z]{2,}\\s+(?:the\\s+)?[A-Z][a-z]`, "g"), message: "جزء إنجليزي صغير الحروف وسط اسم عربي («كايل ayla Kassidy»، «أناركي in the Arena») — الاسم اتكسر: اكتبه كله بالعربي أو كله بالإنجليزي (INCIDENTS #819، #1265)", fields: ["body"] },
  // «أكد توني خان حينها إقفال «الباب المحرم» محذرا من العودة» for «Tony Khan made it clear that the door was open» (Marina Shafir
  // story, INCIDENTS #1265): Gemini turned a plain «door» into the event name and flipped its meaning. The event keeps its English
  // name (glossary «Forbidden Door»), so «الباب المحرم» is never right in a story.
  { code: "forbidden_door_arabic", severity: "error", re: /(?<![\u0621-\u064A])(?:ال|بال|لل|وال)?باب\s+المحرم(?![\u0621-\u064A])/g, message: "«الباب المحرم» — اسم العرض بيتكتب Forbidden Door بالإنجليزي، و«the door is open» معناها «الباب مفتوح» مش اسم العرض (INCIDENTS #1265)", fields: ["title", "body"] },
  { code: "code_identifier_in_text", severity: "error", re: /\b(?:get|set|is|has|to|on)[A-Z][a-z]+(?:[A-Z][a-z]+)*\b/g, message: "كلمة برمجة («getKeys») دخلت النص بدل اسم — الاسم اتكسر: اكتبه من القاموس (INCIDENTS #1038)", fields: ["title", "body"] },
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])(?:الفوز|فوز|فاز|فازت|يفوز|تفوز)\s+بالثلاثة(?![ء-ي])/g, message: "«الفوز بالثلاثة» ترجمة حرفية لـ «won by three count» — الصح «الفوز بالتثبيت» (INCIDENTS #1110)", fields: ["title", "body"] },
  { code: "inconsistent_name", severity: "error", re: /إيثان\s+بايج[\s\S]*?(?<![ء-ي])(?<!آدم\s)(?<!هانغمان\s)بيدج(?![ء-ي])/g, message: "«إيثان بايج» اتكتب بعدها «بيدج» (ده آدم بيدج) — اسمه «بايج» في الخبر كله (INCIDENTS #1110)", fields: ["body"] },
  // «تدخل مرسيدس موني لصالح الأحداث» and «ضربة قاضية وحاسمة أسفرت عن تثبيت الخصم وإعلان الفوز»: words that say
  // nothing — who hit what on whom, and who was pinned, were in the source (Anarchy in the Arena, INCIDENTS #1320)
  // A result told with only its winner: «حقق يوتو آيس الفوز في المواجهة.» — the source said «Yuto-Ice def. Fuminori Abe» and the loser vanished (NJPW Bound For Unbound, INCIDENTS #1438).
  { code: "result_missing_loser", severity: "error", re: /(?:^|\n)(?:حقق|حققت|حققا|حققوا|حسم|حسمت)\s+(?:(?!على)[^\n.،]){2,60}?\s+(?:الفوز|الانتصار)\s+(?:في|ب)\s*(?:هذه\s+)?(?:المواجهة|النزال|المباراة)\s*[.،]?[ \t]*(?=\n|$)/g, message: "نتيجة من غير الخاسر («حقق فلان الفوز في المواجهة») — اكتب «فاز فلان على فلان» زي سطر المصدر (INCIDENTS #1438)", fields: ["body"] },
  { code: "vague_finish", severity: "error", re: /(?<![\u0621-\u064A])لصالح\s+الأحداث(?![\u0621-\u064A])|(?:أسفرت|أدت)\s+عن\s+تثبيت\s+الخصم|تثبيت\s+الخصم\s+وإعلان\s+(?:الفوز|فوزه|فوزها|فوزهم)|(?<![\u0621-\u064A])للسيطرة\s+على\s+الأجواء/gm, message: "نهاية أو تدخل من غير معنى («لصالح الأحداث»، «أسفرت عن تثبيت الخصم وإعلان الفوز»): اكتب مين عمل إيه في مين ومين اتثبت زي المصدر (INCIDENTS #1320)" },
  { code: "orphan_in_favor", severity: "error", re: /لصالح\s+(?:ضد|على|مع)(?![\u0621-\u064A])|(?<![\u0621-\u064A])لصالح(?=\s*(?:[،,.؟!؛:]|$))/gm, message: "«لصالح» من غير ضمير قبل «ضد/على» أو قبل علامة ترقيم («حسم النزال لصالح ضد منافسه»، «حسمه ري فينيكس لصالح،») — اكتب «لصالحه …» أو شيل «لصالح» (INCIDENTS #1208)" },
  { code: "spanish_article_mixed", severity: "error", re: new RegExp(`(?<![A-Za-z])(?:Los|Las|La|El)\\s+[${AR}]`, "g"), message: "أداة إسبانية إنجليزي (Los/La/El) ملزوقة في اسم عربي («Los بيروس ديل مال») — اكتب الاسم كله بالعربي («لوس بيروس ديل مال») أو كله إنجليزي", fields: ["title", "body"] },
  { code: "persian_letters", severity: "error", re: /[گکیپچژڤ]/g, message: "حروف فارسية بدل العربية" },
  { code: "glued_latin_arabic", severity: "error", re: new RegExp(`[A-Za-z][${AR}]|[${AR}]{2}[A-Za-z]|(?<![${AR}])[بلك](?=[A-Z]{2,})`, "g"), message: "حرف عربي ملزوق بكلمة إنجليزية (مثل: AEW Liveة، بWWE — اكتب «في WWE» أو «لـ WWE»)" },
  { code: "glued_prefix_quote", severity: "error", re: new RegExp(`(?<![${AR}])[بلك]["“«](?=[${AR}])`, "g"), message: "حرف جر ملزوق بعلامة اقتباس (ب\"الصدمة\") — اكتب «بالصدمة» بدون اقتباس أو الاقتباس كله بين علامتين" },
  { code: "broken_word", severity: "error", re: /(?<![ء-ي\w])(?:ص|ث|ج|ح|خ|ذ|ز|ش|ض|ط|ظ|غ|ق|ك)(?![ء-ي\w])(?=\s+(?:من|في|على|عن|إلى|الى)\s)/g, message: "كلمة مكسورة: حرف عربي واحد لوحده (غالبا «ص» بدل «صورة»)", fields: ["title", "body"] },
  // A pronoun ending typed twice — «وانتهى الشجار بينهمامم» reached the site (INCIDENTS #1681); no Arabic word ends in «امم» (الأمم has a hamza)
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])[ء-ي]{2,}امم(?![ء-ي])/g, message: "كلمة مكسورة: آخر الضمير متكرر («بينهمامم» ← «بينهما»)", fields: ["title", "body"] },
  // An English common noun spelled in Arabic letters — «سلالته ودونسته الخاصة» for «my own dynasty» (INCIDENTS #944)
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])(?:[وفبل]?(?:ال)?)(?:دونست|داينست|دايناست|لينياج)[ء-ي]*/g, message: "كلمة إنجليزية مكتوبة بحروف عربية (dynasty ← سلالة، lineage ← نسب)", fields: ["title", "body"] },
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])(?:أنها|أنه|إنها|إنه|بأنها|بأنه|وأنها|وأنه)\s+لست(?![ء-ي])/g, message: "نحو: «لست» مع ضمير الغائب — الصح «ليست/ليس»", fields: ["title", "body"] },
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])(?!(?:ال)?(?:مميتة|مستميتة)(?![ء-ي]))[ء-ي]{2,}يتة(?![ء-ي])/g, message: "كلمة مكسورة: «…يتة» (تاء زيادة — مثل «احترافيتة» بدل «احترافيته/احترافيتها»)", fields: ["title", "body"] },
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])(?:تحت(?:زام|حزام|ظهر|حبل|حبال|ضغط)|فوق(?:حبل|حبال))(?![ء-ي])/g, message: "كلمتين ملزوقين: «تحتزام» ← «تحت الحزام» (حرف «ال» اتشال والكلمتين اتلصقوا)", fields: ["title", "body"] },
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])وة(?![ء-ي])/g, message: "كلمة مكسورة: «وة» لوحدها (غالبا «و» + ترجمة مقطوعة لاسم — مثل «هانك وة تانك» بدل «هانك وتانك»)", fields: ["title", "body"] },
  // A preposition straight before a past verb — a sentence half rewritten: «هزمتها مجددا في حظيت المواجهة الثانية بإشادة» (Blake Monroe story, INCIDENTS #946)
  { code: "broken_word", severity: "error", re: /(?<![ء-ي])(?:في|على|إلى)\s+(?:حظي|حظيت|كان|كانت|أصبح|أصبحت|تم|قام|قامت|شهد|شهدت|أكد|أكدت|قال|قالت|نجح|نجحت|فاز|فازت)(?![ء-ي])/g, message: "جملة مكسورة: حرف جر قبل فعل ماضي («في حظيت المواجهة» ← «في نزال حظي بإشادة»)" },
  { code: "detached_prefix", severity: "error", re: new RegExp(`(?:^|\\s)[لب]\\s+(?=[${AR}])`, "g"), message: "حرف جر منفصل عن الكلمة (مثل: ل زينا)" },
  // The future «س» cut off its verb: «"س تكون طريقة رائعة"» (Matt Hardy story, INCIDENTS #945)
  { code: "detached_prefix", severity: "error", re: /(?<![ء-ي\w])س\s+(?=[تينأ][ء-ي]{2,})/g, message: "«س» منفصلة عن الفعل (مثل: س تكون ← ستكون)" },
  { code: "repeated_word", severity: "error", re: new RegExp(`(?<![${AR}])([${AR}]{4,})\\s+\\1(?![${AR}])`, "g"), message: "كلمة مكررة مرتين متتاليتين" },
  // «مستوحية ذلك من المسيرة المميزة لفيكي فيكي غيريرو» went live: the first copy carries «ل/ب» glued to it, so the rule above never saw it (round 2026-11-19)
  { code: "repeated_word", severity: "error", re: new RegExp(`(?<![${AR}])[لب]([${AR}]{4,})\\s+\\1(?![${AR}])`, "g"), message: "كلمة مكررة مرتين متتاليتين (الأولى لازق فيها حرف جر: «لفيكي فيكي»)", fields: ["title", "body"] },
  // A word typed twice where the first try stopped and restarted: «لكي أثبت للعالع العالم أجمع» — «العال» + the
  // first letter again, then the whole word (Kyle Fletcher story, INCIDENTS #1210). The broken copy ends with the
  // letter its stem starts with, and the real word follows (any prefix, but not «و»: «لايلا وايلد» is a name).
  { code: "stuttered_word", severity: "error", re: new RegExp(`(?<![${AR}])(?:[وفبكل]?(?:ال|لل)|[وفبكل])?([${AR}])([${AR}]{2,})\\1\\s+(?:[فبكل]?(?:ال|لل)|[فبكل])?\\1\\2(?!\\1)[${AR}](?![${AR}])`, "g"), message: "كلمة اتكتبت نصها وبعدين كاملة (مثل «للعالع العالم») — احذف النسخة المكسورة" },
  // «عرض» is too short for repeated_word: «في مواجهة بدون قوانين بعرض عرض AEW Redemption» (Jericho story, INCIDENTS #965)
  // The same preposition+two-word phrase twice (names lists legitimately repeat, so only «بعد/قبل/أثناء…» phrases) within a few words: «بعد شعوره بضيق شديد في التنفس بعد شعوره بضيق التنفس» (Gurv Sihra story, INCIDENTS #1065)
  { code: "repeated_phrase", severity: "error", re: new RegExp(`(?<![${AR}])((?:بعد|قبل|أثناء|خلال|بسبب|رغم|عند|حول|ضد|بين|لدى|عقب)\\s+[${AR}]{3,}\\s+[${AR}]{3,})(?![${AR}])[^.\\n]{0,30}?(?<![${AR}])\\1(?![${AR}])`, "g"), message: "نفس العبارة (٣ كلمات) مكررة في نفس الجملة — اكتبها مرة واحدة", fields: ["title", "body"] },
  // «خيارات أفضل بكثير ... خيارا أفضل بكثير» in one sentence (INCIDENTS #1190)
  // «خلال عرض AEW Collision في عرض AEW Collision يوم 24 أكتوبر» — the show name twice in a row; the 3-Arabic-words rule above misses Latin names (INCIDENTS #1266)
  { code: "repeated_phrase", severity: "error", re: /((?:عرض|عروض)\s+[A-Za-z][A-Za-z0-9'&.+-]*(?:\s+[A-Za-z0-9][A-Za-z0-9'&.+-]*){0,4})\s+(?:في|خلال|ضمن)\s+\1(?![A-Za-z0-9])/g, message: "اسم العرض مكرر ورا بعض («خلال عرض AEW Collision في عرض AEW Collision») — اكتبه مرة واحدة", fields: ["title", "body"] },
  { code: "repeated_phrase", severity: "error", re: new RegExp(`(?<![${AR}])([${AR}]{3,}\\s+بكثير)(?![${AR}])[^.\\n]{0,150}?(?<![${AR}])\\1(?![${AR}])`, "g"), message: "نفس الوصف («أفضل بكثير») مكرر في نفس الجملة — اكتبه مرة واحدة", fields: ["title", "body"] },
  // Two words typed twice in a row: «لم أصب بالذهول من قبل من قبل» (Tyreek Hill story, INCIDENTS #1238). Every such
  // repeat in 9,000+ stories was a slip. A name may stand twice («واجه بيشوب داير بيشوب داير»: two wrestlers, one
  // name), so only a run that opens with a small word or holds an «ال» word is blocked.
  { code: "repeated_phrase", severity: "error", re: new RegExp(`(?<![${AR}])((?:(?:من|في|على|إلى|عن|مع|قد|لم|لن|ما|لا|هذا|هذه|ذلك|تلك|كل|حتى|ثم|أن|إن|كان|كانت)\\s+[${AR}]{2,}|[${AR}]{2,}\\s+[وفبكل]?(?:ال|لل)[${AR}]{2,}|[وفبكل]?(?:ال|لل)[${AR}]{2,}\\s+[${AR}]{2,}))\\s+\\1(?![${AR}])`, "g"), message: "كلمتين مكررين ورا بعض («من قبل من قبل») — اكتبهم مرة واحدة", fields: ["title", "body"] },
  // A pair of names written twice around one verb: «أن داكس هاروود وكاش ويلر سيدافع داكس هاروود وكاش ويلر عن بطولة» (FTR story,
  // INCIDENTS #1468). No published story of 9,000+ had it on purpose.
  { code: "repeated_phrase", severity: "error", re: new RegExp(`(?<![${AR}])([${AR}]{2,}\\s+[${AR}]{2,}\\s+و[${AR}]{2,}(?:\\s+[${AR}]{2,})?)\\s+[${AR}]{2,}\\s+\\1(?![${AR}])`, "g"), message: "نفس الاسمين مكتوبين مرتين حوالين فعل («داكس هاروود وكاش ويلر سيدافع داكس هاروود وكاش ويلر») — اكتبهم مرة واحدة", fields: ["title", "body"] },
  // A letter typed twice right after «ال»: «يصل إلى الععد في موعده», «الششهيرة» (INCIDENTS #1238). No Arabic root
  // starts with two identical letters, so after «ال» a doubled first letter only comes from a prefix (م ت ن ي:
  // «الممثل»، «التتويج») or a borrowed word with «ب» («الببغاء»، «الببتيدات») — every other doubled letter is a typo.
  { code: "doubled_first_letter", severity: "error", re: new RegExp(`(?<![${AR}])[وفبكل]?ال([^ماتنيلأإآءوهب\\s])\\1[${AR}]+`, "g"), message: "حرف مكتوب مرتين في أول الكلمة بعد «ال» («الععد»، «الششهيرة») — غلطة كتابة" },
  // The same slip right after a one-letter prefix: «غريتا بصصحبة ميس ستار»، «لصصلحهم»، «لبانك وررودز» (INCIDENTS #1396).
  // Only «و/ب/ل»: «ف» and «ك» stand before words that start with their own letter («ففاز»، «ككل»), and «د» is left
  // out for «بددت». Every other hit in 9,000+ stories was a typo.
  { code: "doubled_first_letter", severity: "error", re: new RegExp(`(?<![${AR}])[وبل]([^ماتنيلأإآءوهبكفد\\s])\\1[${AR}]+`, "g"), message: "حرف مكتوب مرتين بعد حرف الجر أو الواو («بصصحبة»، «لصصلحهم»، «وررودز») — غلطة كتابة" },
  // «ليفاغئه» for «ليفاجئه» went live (The Rock story, round 2026-11-21): «غئ» stands in no Arabic word — the only hit in
  // every story, show and nostalgia page was that typo.
  // «وأأنشطته» for «وأنشطته» went live (Steve Austin story, INCIDENTS #1534): the classes above leave «أ» out, and no
  // word in any story starts with «أأ» — it is always a hamza typed twice.
  // «قبل الدخول في ععداوة مع رومان رينز» went live (The Vision story, INCIDENTS #1799): the doubled letter at the very start
  // of a bare word, no prefix. The same letters as above are left out (م ت ن ي … start real words: «ممكن»، «تتويج»); across
  // every story and show page, title and body, the only hit was that typo.
  { code: "doubled_first_letter", severity: "error", re: new RegExp(`(?<![${AR}])(?![ماتنيلأإآءوهبكفد])([${AR}])\\1[${AR}]+`, "g"), message: "حرف مكتوب مرتين في أول الكلمة («ععداوة») — غلطة كتابة", fields: ["title", "body"] },
  { code: "doubled_first_letter", severity: "error", re: /(?<![\u0621-\u064A])[وفبلك]?أأ[\u0621-\u064A]*/g, message: "«أ» مكتوبة مرتين في أول الكلمة («وأأنشطته») — غلطة كتابة", fields: ["title", "body"] },
  // «لابتتعاده» for «لابتعاده» went live (Ilja Dragunov story, INCIDENTS #1539): no word in any story, show or nostalgia
  // page has «ابتت» — it is always «ت» typed twice in a «ابتعاد/ابتكار/ابتسامة» word.
  { code: "impossible_letter_pair", severity: "error", re: /[\u0621-\u064A]*ابتت[\u0621-\u064A]*/g, message: "كلمة فيها «ابتت» («لابتتعاده») — التاء مكتوبة مرتين، غلطة كتابة («لابتعاده»)", fields: ["title", "body"] },
  // «ينتتقد» for «ينتقد» went live in a headline (D-Von Dudley story, round 2026-11-27): no word in any story, show or
  // nostalgia page has «نتت» — it is always «ت» typed twice in a «انتقد/انتظر/انتهى» word.
  { code: "impossible_letter_pair", severity: "error", re: /[\u0621-\u064A]*نتت[\u0621-\u064A]*/g, message: "كلمة فيها «نتت» («ينتتقد») — التاء مكتوبة مرتين، غلطة كتابة («ينتقد»)", fields: ["title", "body"] },
  { code: "impossible_letter_pair", severity: "error", re: /[\u0621-\u064A]*غئ[\u0621-\u064A]*/g, message: "كلمة فيها «غئ» («ليفاغئه») — مفيش كلمة عربية كده، غلطة كتابة («ليفاجئه»)", fields: ["title", "body"] },
  // «… إلى بطاقة عرض WWE SmackDown المقرر إقامته.» — the sentence ends before saying when (INCIDENTS #1286)
  // «ومع تأكيد المواعيد القضائية الجديدة لثمانية أسابيع ديسمبر وستشهد القضايا…»: a «ومع …» opening whose main verb comes
  // after a second «و» is a broken sentence with no main clause (Ludwig Kaiser story, INCIDENTS #1431)
  { code: "waw_after_ma_clause", severity: "error", re: /(?:^|[.!؟\n]\s*)و?مع\s[^.،,!؟\n]{4,90}?\sوس(?!تيف|تيل|تين|تون|تار|تاد|تيو|يط|يل)[تي][ء-ي]{2,}/g, message: "جملة «ومع …» بعدها «وس…»: الواو زيادة والجملة مكسورة — اكتب «ومع …، ستشهد…» أو قسّمها لجملتين مفهومتين" },
  { code: "dangling_scheduled", severity: "error", re: /المقرر\s+(?:إقامته|إقامتها|عقده|عقدها|بثه|بثها|إذاعته|إذاعتها)\s*[.،:]/g, message: "«المقرر إقامته» والجملة خلصت من غير ما تقول إمتى — اكتب اليوم والتاريخ أو اشطبها" },
  // Blocking (it was a warning-only «repeated_word»): «أثناء استضافة الرحلة لعرض عرض AEW Collision» went live (Kairi story, INCIDENTS #1315)
  { code: "doubled_show_word", severity: "error", re: /(?<![ء-ي])[وفبل]?عرض\s+عرض(?![ء-ي])/g, message: "كلمة «عرض» مكررة مرتين ورا بعض — اكتبها مرة واحدة" },
  // «أجرى X مقابلة مع Y في كواليس العرض الذي أكد…» — the place named twice in one sentence made «الذي» point at the show (SmackDown results, INCIDENTS #1030)
  { code: "repeated_backstage", severity: "error", re: /كواليس\s+(?:ال)?عرض[^.\n]{0,60}كواليس\s+(?:ال)?عرض/g, message: "«كواليس العرض» مكررة في نفس الجملة (و«الذي» بعدها تشير للعرض) — اذكرها مرة واحدة" },
  { code: "repeated_word_waw", severity: "error", re: new RegExp(`(?<![${AR}])(?:لل|ال|بال|كال)(?!كثير|نهائي|قمصان)([${AR}]{3,})\\s+وال\\1(?![${AR}])`, "g"), message: "نفس الكلمة مكررة حوالين «و» («للدعم والدعم المعنوي») — اشطب التكرار" },
  { code: "forbidden_term", severity: "error", re: new RegExp(`${arBoundL}(?:ال)?(?:مهرجان|يستذكر)${arBoundR}|${arBoundL}(?:ال)?حلق(?:ة|ات)\\s+${SHOW_WORDS}|${SHOW_WORDS}\\s+(?:ال)?حلق(?:ة|ات)${arBoundR}`, "g"), message: "مصطلح ممنوع (حلقة العرض/مهرجان/يستذكر) — المعتمد: عرض، يتذكر" },
  // A sentence that ends right on the verb of speech: «…لم يره الجمهور بالكامل بعد، وقال.» — the quote was lost (INCIDENTS #535)
  // A story must open with its first sentence, not a bold/markdown heading line («**المواجهة الأولى: نزال فرق للسيدات**» opened the Sisters of Sin story — INCIDENTS #558)
  { code: "stray_heading", severity: "error", re: /^\s*(?:\*\*[^*\n]{3,90}\*\*|#{1,6}\s[^\n]*)[ \t]*(?:\n|$)/, message: "الخبر بيبدأ بسطر عنوان فرعي (** أو #) بدل أول جملة", fields: ["body"] },
  // The source's raw result lines leaked unformatted at the end of a story: «المواجهة الثانية: نزال على بطولة GHC الوطنية / لويس مانتي يهزم …» (INCIDENTS #826)
  { code: "stray_result_block", severity: "error", re: /^المواجهة [^\n*:]{2,40}:[^\n]*$/gm, message: "سطر نتيجة من المصدر ظهر في آخر الخبر من غير تنسيق (المواجهة …:) — شيله أو اكتبه جملة", fields: ["body"] },
  // A results line that glues winner and loser with nothing between them: «هزمت ريو بولين.» / «هزم ليدز لويس داز بلاك.» — the reader can't tell who won (Bodyzoi Pressure, INCIDENTS #1614)
  { code: "glued_result_names", severity: "error", re: /^و?هزمت?(?:\s+(?!(?:(?:خصم|منافس|نظير)[ء-ي]*|المنافس|المنافسة|المصارع|المصارعة|النجم|النجمة|كلا|فريق|على|في|بعد|مع|و[ء-ي]+|بال[ء-ي]+)(?=[\s.]))[ء-ي]+){2,5}\.?$/gm, message: "سطر نتيجة لازق اسم الفائز باسم الخاسر («هزمت ريو بولين») — اكتب «فاز X على Y» أو «هزم X خصمه Y»", fields: ["body"] },
  // A lone Latin letter opening a paragraph: «T ضمن الفيديو مقطع…» (it was «تضمن» — Logan Paul story, INCIDENTS #1607)
  { code: "stray_latin_letter", severity: "error", re: /^[A-Za-z][ \t]+(?=[ء-ي])/gm, message: "حرف لاتيني لوحده في أول الفقرة (بقايا كلمة مكسورة) — صلّح الكلمة", fields: ["body"] },
  { code: "dangling_speech", severity: "error", re: /(?<![ء-ي])(?:و|ف)?(?:قال|قالت|أضاف|أضافت|تابع|تابعت|أكد|أكدت|أوضح|أوضحت|وصف|وصفت|كتب|كتبت)(?:\s*:(?!\s*[>"«“])|)\s*(?:\.|$)/gm, message: "جملة بتخلص عند «وقال.» بلا كلام — الاقتباس ضاع، شيل الجملة أو كمّلها", fields: ["body"] },
  // A quote opened with no «, or closed with no »: "> لم يكن ينبغي… مناسبا»." — one half of the pair was dropped (INCIDENTS #500)
  { code: "unbalanced_guillemets", severity: "error", re: /^[^«»\n]*[«»][^«»\n]*$/gm, message: "علامة اقتباس « أو » من غير زوجها — افتح وقفّل الاقتباس", fields: ["body"] },
  // Straight quote marks glued to the «» pair: «معلقا عليها بقوله: "«من الجيد العودة»"» — the reader sees doubled marks.
  { code: "doubled_quote_marks", severity: "error", re: /["“”]\*?«|»\*?["“”]/g, message: "علامة تنصيص \" ملزوقة في «» (حصل: \"«من الجيد»\") — استخدم «» بس", fields: ["body"] },
  // A quote run into the narration with no «»: «وأضاف: أنا سعيد بأن لدي هذا المقطع…» — the reader can't
  // tell where his words stop and ours start, and the writer then pinned his dream on Copeland (INCIDENTS #349).
  { code: "unquoted_quote", severity: "error", re: /(?<![؀-ۿ])(?:و?(?:أضاف|أضافت|قال|قالت|تابع|تابعت)|قائلا|قائلة|مضيفا|مضيفة)\s*:\s*(?:أنا|إنني|إني|لقد|نحن|كنت|شعرت|أعتقد|أعرف|لا أعرف|أنا سعيد)(?![؀-ۿ])/g, message: "اقتباس من غير علامات «» بعد «وأضاف:» — حط كلام الشخص بين «»", fields: ["body"] },
  // A quote block left in English inside the Arabic story — the wife's three paragraphs about Jeff Cannonball,
  // Chad Gable's whole answer (half of it with Arabic words dropped in the middle), West's tweet (INCIDENTS #376).
  // 6 English words in a row inside a «> » line; names, show titles and hashtags are shorter than that.
  // The source's name was scrubbed to «تقارير صحفية» and left a sentence that says it twice: «الصحفي البارز تقارير صحفية مطلعة من تقارير صحفية» (INCIDENTS #840)
  { code: "scrubbed_source_garbage", severity: "error", re: /تقارير\s+صحفية(?:\s+مطلعة)?\s+(?:ال)?سا+ب(?![ء-ي])|تقارير\s+صحفية[^.!؟\n]*?\s(?:عبر|من\s+خلال)\s+(?:ال)?تقارير\s+(?:ال)?صحفية|تقارير\s+صحفية(?:\s+مطلعة)?\s+من\s+تقارير\s+صحفية|الصحفي(?:\s+\S+)?\s+تقارير\s+صحفية|تقارير\s+صحفية\s+و\*?تقارير\s+صحفية|(?<![؀-ۿ])مع\s+\S+(?:\s+\S+)?\s+من\s+تقارير\s+صحفية/g, message: "اسم المصدر اتمسح وسابله جملة مكسورة («تقارير صحفية» مكررة) — لازم تتكتب من غير الاسم", fields: ["title", "body"] },
  // «يذكر أن توجت باكسلي وبليس…» — the subject must come before the verb after «يذكر أن» (INCIDENTS #841);
  // present tense too: «يذكر أن يعرف تيكسانو وإنفيرنا باسم…» went live (INCIDENTS #1470)
  { code: "verb_after_yudhkar", severity: "error", re: /يذكر أن (?:توجت|توج|خاض|خاضت|فاز|فازت|حقق|حققت|انضم|انضمت|عاد|عادت|ظهر|ظهرت|احتفظ|احتفظت|هزم|هزمت|تغلب|تغلبت|أنهى|أنهت|دخل|دخلت|فازا|حققا|خاضا|أصبح|أصبحت|أعلن|أعلنت|كان|كانت|قرر|قررت|وقع|وقعت|غادر|غادرت|تعرض|تعرضت|شارك|شاركت|حصل|حصلت|فقد|فقدت|بدأ|بدأت|ترك|تركت|رحل|رحلت|يعرف|تعرف|يعتبر|تعتبر|يعد|تعد|يعمل|تعمل|يمتلك|تمتلك|يحمل|تحمل|يملك|تملك)(?![\u0600-\u06FF])/g, message: "بعد «يذكر أن» لازم الفاعل يسبق الفعل (يذكر أن باكسلي توجت)", fields: ["title", "body"] },
  // …also when it sits inside «»: «have diverticulitis, he would've never been defeated in UFC…» closed the Heyman/Lesnar
  // story (INCIDENTS #979)
  { code: "english_caption_line", severity: "error", re: /^(?![ \t]*>)[ \t]*[«‹]?(?:[A-Za-z0-9'’,.;:!?()$&"“”-]+[ \t]+){5,}[A-Za-z0-9'’.!?"“”)-]+[»›]?[ \t]*$/gm, message: "سطر كامل بالإنجليزي (كابشن صورة/فيديو من المصدر) جوه الخبر العربي — لازم يتشال أو يتترجم", fields: ["body"] },
  { code: "english_quote", severity: "error", re: /^>[^\n]*?(?<![A-Za-z'’])(?:[A-Za-z][A-Za-z'’]+[\s,.;:!?—-]+){6,}[A-Za-z][A-Za-z'’]+/gm, message: "اقتباس بالإنجليزي جوه الخبر العربي — لازم يتترجم للعربي", fields: ["body"] },
  // «لعبت بيرسيفوني ضد جيبسي ماك» / «لعب فريق ذا إيليت ضد…» is the language of a ball game — a match is «واجه/فاز على»
  // (Dynamite/Collision 11 نوفمبر live update, INCIDENTS #1252)
  { code: "played_against", severity: "error", re: /(?:^|[\n.]\s*)[وف]?(?:لعب|لعبت|لعبوا)\s+(?!دور|أدوار)[^.\n]{2,120}?\s+ضد(?![ء-ي])/g, message: "«لعب… ضد» تعبير كرة — في المصارعة «واجه» أو «فاز على»" },
  // a draw under the winner's trophy: «🏆 **النتيجة:** تعادل» (INCIDENTS #1252) — a draw is «🤝»
  { code: "draw_trophy", severity: "error", re: /🏆\s*\*\*[^*\n]{0,20}\*\*\s*(?:ب?ال)?(?:تعادل|انتهاء العد|عد خارجي)/g, message: "نتيجة تعادل تحت علامة الفائز 🏆 — التعادل علامته 🤝" },
  { code: "game_terms", severity: "error", re: /مجريات اللعب|المباراة الكروية|الشوط (?:الأول|الثاني)|أرض الملعب/g, message: "تعبير رياضي غير مناسب للمصارعة (المعتمد: مجريات النزال)" },
  // A word the model broke in two scripts: «شخصية أك uma الشهيرة» (Akuma — INCIDENTS #143). Latin names in
  // the text are capitalised (WWE, SiriusXM); a short lowercase fragment glued after Arabic is a broken word.
  // A big number written out in words is where the model gets the number wrong: «ألفا وخمسمائة وواحدا
  // وخمسين دولارا وفلسين» for $1,501.51 (INCIDENTS #188). Amounts and years stay in digits.
  { code: "spelled_number", severity: "error", re: /(?<![\u0600-\u06FF])(?:ألفين|ألفا|ألف)\s+و(?:مائة|مئة|مائتين|ثلاثمائة|أربعمائة|خمسمائة|ستمائة|سبعمائة|ثمانمائة|تسعمائة|ستة|سبعة|خمسة|أربعة|ثلاثة|تسعة|ثمانية|اثنين|واحد|عشرة|عشرين|ثلاثين|أحد|اثني)|(?<![\u0600-\u06FF])(?:مئتي|مائتي)\s+(?:يوم|أسبوع|شهر|مرة)|(?<![\u0600-\u06FF])(?:فلسين|فلسا|سنتا|سنتات)(?![\u0600-\u06FF])|(?<![\u0600-\u06FF])(?:(?:واحد|اثنين|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة)\s+و)?(?:ال)?(?:عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين)\s+(?:عاما|عامًا|عام|سنة)(?![\u0600-\u06FF])/g, message: "رقم كبير أو سنة أو سن أو مبلغ مكتوب بالحروف — يتكتب بالأرقام زي المصدر", fields: ["title", "body"] },
  // \u00AB\u0641\u064A \u0627\u0644\u062A synergies \u0627\u0644\u0633\u0646\u0648\u064A\u0629\u00BB \u2014 a 9-letter fragment slipped past the old {2,8} limit (INCIDENTS #303)
  { code: "number_word_digits", severity: "error", re: /(?<![\u0621-\u064A])[لبوفك]?(?:أحد عشر|إحدى عشرة|اثنا عشر|اثني عشر|اثنتا عشرة|ثلاثة عشر|أربعة عشر|خمسة عشر|ستة عشر|سبعة عشر|ثمانية عشر|تسعة عشر|عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين|مئة|مائة|عشرة|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة) \d/g, message: "كلمة رقم عربية قدام رقم بالأرقام (مثل: أحد عشر 1000) — اكتب الرقم مرة واحدة", fields: ["title", "body"] },
  // alif wasl dropped after «ال»: «القتناع» ← «الاقتناع» (the writer glued ال to a word that starts with a hidden alif) — INCIDENTS #499
  { code: "dropped_alef", severity: "error", re: /(?<![ء-ي])[لبوفك]?ال(?:قتناع|ستخدام|ستمرار|نتصار|نتقال|نتظار|جتماع|حتفال|ختيار|عتماد|ستعداد|نسحاب|نضمام|ستقالة|ستثناء|ستقرار|ستقبال|رتباط|نطلاق|نتهاء|عتراف|عتذار|فتتاح|ستسلام|ستحقاق|نفجار|نقسام|ستلام)(?![ء-ي])/g, message: "ألف الوصل ساقطة بعد «ال» (القتناع ← الاقتناع)", fields: ["title", "body"] },
  { code: "broken_word", severity: "error", re: /(?<=[\u0600-\u06FF]) (?!vs\b)(?:[a-z]{2,14})(?=[\s،,.؛:!؟?)]|$)(?! [A-Za-z])/g, message: "كلمة مكسورة: حروف إنجليزي صغيرة ملزوقة في كلمة عربي", fields: ["title", "body"] },
  // «بأنها» glued to the verb before it: «ووصفتهابأنها» (INCIDENTS #1222). No Arabic word ends in «…بأنها» after four letters.
  { code: "glued_arabic_words", severity: "error", re: /(?<![\u0600-\u06FF])[\u0621-\u064A]{4,}بأن(?:ها|ه|هم|ني|نا)?(?![\u0600-\u06FF])/g, message: "كلمتين عربي ملزوقين من غير مسافة (مثل: ووصفتهابأنها)", fields: ["title", "body"] },
  // Two Arabic words run together with no space: «ترقب جماهيريدائم» (INCIDENTS #680). A nisba ending in ي glued to a common adjective/noun.
  // A dual pronoun glued to the next word, as Gemini wrote «العداوة المستمرة بينهمامستمرة بينهم» (INCIDENTS #740)
  // A preposition glued to the next word: «صارعت تحتاسم يوليسا ليون» (INCIDENTS #1599)
  { code: "glued_arabic_words", severity: "error", re: /(?<![\u0600-\u06FF])(?:تحت|ضد|خلال|منذ)(?:اسم|ال[\u0621-\u064A]{3,})(?![\u0600-\u06FF])/g, message: "حرف جر ملزوق بالكلمة اللي بعده (مثل: تحتاسم)", fields: ["title", "body"] },
  { code: "glued_arabic_words", severity: "error", re: /(?<![\u0600-\u06FF])(?:بينهما|عليهما|منهما|عنهما|معهما|فيهما|ضدهما)[\u0621-\u064A]{3,}(?![\u0600-\u06FF])/g, message: "كلمتين عربي ملزوقين من غير مسافة (مثل: بينهمامستمرة)", fields: ["title", "body"] },
  { code: "glued_arabic_words", severity: "error", re: /(?<![\u0600-\u06FF])[\u0621-\u064A]{2,}ي(?:دائم|مستمر|كبير|كامل|واسع|ضخم|هائل|مثير|قوي|رسمي|مباشر|مفاجئ)(?![\u0600-\u06FF])/g, message: "كلمتين عربي ملزوقين من غير مسافة (مثل: جماهيريدائم)", fields: ["title", "body"] },
  // «أعلن توني خان رسمي عن» / «وقع عقدا رسمي» — the adverb «رسميا» lost its alif (an auto-learned rule did it to 450 stories, INCIDENTS #789/#790). After a verb or an accusative noun it is always «رسميا».
  // After an English name too: «أعلن اتحاد WWE رسمي عن», «CMLL (CMLL المكسيكي) رسمي عن», «WWE تروج رسمي لمشاركة» (INCIDENTS #898).
  { code: "adverb_without_alef", severity: "error", re: /(?<![\u0621-\u064A])(?:[وفلب]?(?:أعلن|أعلنت|أعلنوا|يعلن|تعلن|ويعلن|ليعلن|ينضم|انضم|انضمت|تنضم|وانضم|وتنضم|وقع|وقعت|توقع|يوقع|عاد|تعود|يعود|الإعلان|تحدد|يحدد|حدد|حددت|تروج|يروج|روج|روجت|تلمح|يلمح|ألمح|ألمحت|تؤكد|يؤكد|أكد|أكدت|تبدأ|يبدأ|بدأ|بدأت|يصبح|تصبح|أصبح|أصبحت)(?: (?:[\u0621-\u064A]+|[A-Za-z][\w&.'-]*|\([^)\s]{1,20}\))){0,3}|[\u0621-\u064A]{3,}ا|[A-Za-z][\w&.'-]*|\)|[\u0621-\u064A]+\))(?<! [وبلك]?(?:إعلان|بيان|تأكيد|عقد|توضيح|ظهور|نفي|تعليق|طلب|رد|تصريح|حساب|موقع|بشكل|توقيع|اتفاق|موعد|قرار|اعتذار|منشور|فيديو|دعوة)) رسمي(?= (?:عن|إلى|على|مع|في|بعد|عبر|لصالح|مواعيد|موعد|ل[\u0621-\u064A]+)(?![\u0621-\u064A]))/g, message: "«رسميا» اتكتبت «رسمي» من غير ألف", fields: ["title", "body"] },
  // The verb right before «رسمي» (or one English name between): «تعلن رسمي توسيع»، «تأكد رسمي إقامة»، «أعلن رسمي أن» — always «رسميا», whatever word follows (INCIDENTS #1087).
  { code: "adverb_without_alef", severity: "error", re: /(?<![\u0621-\u064A])[وفلب]?(?:أعلن|أعلنت|أعلنوا|يعلن|تعلن|تأكد|تأكدت|أكد|أكدت|يؤكد|تؤكد|كشف|كشفت|يكشف|تكشف|أصبح|أصبحت|يصبح|تصبح|انضم|انضمت|ينضم|تنضم|وقع|وقعت|يوقع|تعاقد|تعاقدت|يتعاقد|تتعاقد|عاد|عادت|يعود|تعود|حدد|حددت|يحدد|تحدد)(?: [A-Za-z][\w&.'-]*){0,2} رسمي(?![\u0621-\u064A])/g, message: "«رسميا» اتكتبت «رسمي» من غير ألف بعد فعل", fields: ["title", "body"] },
  // «Wrestling» spelled in Arabic letters inside a promotion/show name («تبرانس ساوث ورايتسلينغ», «برو ريسلينغ إيف»): promotion names stay in English (INCIDENTS #687).
  { code: "arabic_wrestling_name", severity: "error", re: /(?<![\u0600-\u06FF])[وبلفك]?(?:رايتسلينغ|رايستلينغ|ريستلينغ|ريسلينغ|ريسلنغ|رسلينغ)(?![\u0600-\u06FF])/g, message: "اسم اتحاد أو برنامج فيه Wrestling مكتوبة بحروف عربي (لازم بالإنجليزي)", fields: ["title", "body"] },
  { code: "artifact", severity: "error", re: /\bundefined\b|\bNaN\b|\[object Object\]|\{\{|\}\}|```|\\n|&amp;|&quot;|&#\d+;/g, message: "بقايا كود أو رموز غير مفهومة", fields: ["title", "body"] },
  // Gemini sometimes swaps one letter of a name for a look-alike from another script:
  // «وパاتريك» (Japanese), «ناтан» (Cyrillic), «مصارعة חברה» (Hebrew tag) — INCIDENTS #54.
  { code: "foreign_script", severity: "error", re: /[\u0370-\u03FF\u0400-\u058F\u0590-\u05FF\u0900-\u0DFF\u0E00-\u0E7F\u1000-\u109F\u10A0-\u10FF\u1200-\u137F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]+/g, message: "حروف من لغة أخرى (يابانية/روسية/عبرية/بورمية...) داخل النص" },
  // The writer talks ABOUT its source inside the story when a result is missing: «انتهى النزال بلا نتيجة محددة في المصدر»,
  // «ولم يذكر المصدر نتيجة النزال», «(النزال لا يزال جاريا في المصدر)». The reader has no «source» — a match with no
  // known result is simply left without a winner line (INCIDENTS #854).
  { code: "source_meta", severity: "error", re: /(?:في المصدر|(?:لم|لا|ولم)\s+(?:يذكر|يحدد|يوضح|يتضمن|تذكر|تحدد)\s+المصدر)(?![\u0600-\u06FF])/g, message: "الخبر بيتكلم عن «المصدر» جوه النص (مثل: بلا نتيجة في المصدر) — القارئ مالوش مصدر؛ احذف الجملة أو اكتب اللي حصل بس", fields: ["title", "body"] },
  // A non-human subject doing a human action: «وجاء هذا التفاعل بعد مقابلة صحفية أجراها تقارير صحفية مطلعة مع…»
  // (Dustin Rhodes, live 2026-10-27). The source named its journalist; the translation turned him into a report.
  { code: "broken_attribution", severity: "error", re: /(?<![ء-ي])(?:أجراها|أجراه|أجرته|أجرتها|أجرا|أجرت)\s+(?:تقارير|مصادر|صحف|وكالات)(?![ء-ي])/g, message: "فعل منسوب لغير عاقل («مقابلة أجراها تقارير صحفية») — اكتب اسم الصحفي أو الموقع اللي عمل المقابلة زي ما المصدر قاله", fields: ["title", "body"] },
  { code: "ai_leak", severity: "error", re: /كنموذج ذكاء|بصفتي نموذج|as an AI|I cannot|here is the|ترجمة:|النص المترجم|body_markdown|"title"\s*:/gi, message: "نص تسرب من رد الذكاء الاصطناعي" },
  // Not blocking (ai_leak is): the copy editor removes it — «خلال إضافة علامات التنصيص… كما في المصدر» (INCIDENTS #254)
  { code: "echoed_instruction", severity: "error", re: /علامات التنصيص|كما (?:في|ورد في) المصدر/g, message: "تعليمات للكاتب اتنقلت جوه النص — احذفها", fields: ["title", "body"] },
  { code: "editor_note", severity: "error", re: /(?:^|\n)[ \t]*(?:تبسيط|تعديل|تصحيح|حذف|إضافة|تغيير|تحسين|توحيد|ضبط)\s+[^\n]{0,80}(?:لتتوافق|ليتوافق|لتطابق|بما يتوافق|معيار|الفصحى|دون زيادات|عبارة الختم|الصياغة المعتمدة)[^\n]*/g, message: "ملاحظة المحرر لنفسه اتكتبت كفقرة في الخبر — احذفها", fields: ["body"] },
  // The copy editor wrote its own grammar note into a story: «…لولا فايس اللتي يحصلن على الفرص بسهولة أو تكرار الاسم حسب قواعد جمع المؤنث والمثنى بحسب وصفها» (INCIDENTS #1262). Same code, so it blocks publishing and editIsAnImprovement refuses any proofread edit that adds it.
  // «المواجهة لم تذكر نتائجها تفصيليا في النص المتاح، وتصحيح الخطأ الإملائي: «…»» went live as a match's text (INCIDENTS #1672)
  { code: "editor_note", severity: "error", re: /(?:وتصحيح|تصحيح)\s+(?:ال)?(?:خطأ|أخطاء)\s+(?:ال)?(?:إملائي|نحوي|لغوي)|الخطأ\s+(?:الإملائي|النحوي|اللغوي)|(?:في|من|حسب)\s+(?:النص|المصدر)\s+(?:المتاح|المتوفر|المرفق|الإنجليزي|الأصلي)(?![ء-ي])/g, message: "ملاحظة من المحرر عن النص أو المصدر اتكتبت جوه الخبر («في النص المتاح»، «تصحيح الخطأ الإملائي») — احذفها واكتب الجملة نفسها بس", fields: ["title", "body"] },
  { code: "editor_note", severity: "error", re: /(?:حسب|بحسب|وفق|وفقا\s+ل|طبقا\s+ل)\s*(?:ال)?قواعد\s+(?:اللغة|النحو|الدليل|التحرير|الإملاء|الأسلوب|جمع|المثنى)|قواعد\s+(?:جمع|المثنى|النحو|الإملاء|الدليل|التحرير)|جمع\s+(?:المؤنث|المذكر)(?:\s+(?:السالم|والمثنى))?|صيغة\s+(?:المثنى|الجمع)|(?<![\u0600-\u06FF])(?:وال|ال)مثنى(?![\u0600-\u06FF])|تكرار\s+الاسم/g, message: "ملاحظة نحوية من المحرر اتكتبت جوه الخبر (مثل: حسب قواعد جمع المؤنث والمثنى) — احذفها", fields: ["title", "body"] },
  // «دون … إضافات خارج المصدر»: the writer's rule told to the reader (Worlds Collide: Doomsday, INCIDENTS #1700)
  { code: "editor_note", severity: "error", re: /(?:إضاف(?:ة|ات)|معلومات|تفاصيل|شيء|نتائج|كلام)\s+(?:من\s+)?خارج\s+المصدر(?![ء-ي])/g, message: "قاعدة من تعليمات الكاتب اتكتبت جوه الخبر («دون إضافات خارج المصدر») — احذفها", fields: ["title", "body"] },
  { code: "empty_brackets", severity: "error", re: /\(\s*\)|\[\s*\]|«\s*»|""/g, message: "أقواس أو علامات تنصيص فاضية" },
  { code: "english_jargon", severity: "error", re: new RegExp(`[${AR}]\\s+(?:segment|promo|promoter|heel|babyface|face turn|heel turn|feud|spot|push|booking|booker|squash|botch|kayfabe|go-home|angle|storyline|run-in|pop(?!['’])|heat|tag team(?!\\s+classic)|finisher|jobber|mic skills|main event|midcard|house show)\\b|(?<!عرض|TNA)\\s+impact\\s+(?=ال)|\\b(?:segment|promo|heel|babyface|feud|booking|squash|botch|kayfabe|go-home|storyline)\\s+[${AR}]`, "gi"), message: "مصطلح مصارعة إنجليزي داخل جملة عربية (مثل segment ← فقرة، promo ← خطاب/حوار)", fields: ["title", "body"] },
  { code: "english_title_name", severity: "error", re: new RegExp(`[${AR}]\\s+(?:[A-Z][A-Za-z']+\\s+){0,4}(?:(?<!Fighting\\s)Championships?(?!\\s+Wrestling)|Titles?)\\b`, "g"), message: "اسم لقب بالإنجليزي داخل النص (يُكتب بالعربية: بطولة العالم للوزن الثقيل...). أسماء الدورات (Cup/Classic/Tournament) تبقى بالإنجليزي", fields: ["title", "body"] },
  { code: "glossary_artifact", severity: "error", re: /بطلة? \((?:الاتحاد|العالمي|العالم|القارات|الأمريكي|أمريكا الشمالية|إن إكس تي|سبيد|الاتحاد للفرق|العالمي للفرق|إن إكس تي للفرق|إيفولف|إيفولف للفرق|دبليو دبليو إن)\)/g, message: "اسم بطولة مكسور من القاموس القديم مثل «بطل (الاتحاد)» — يُحذف أو يُكتب اسم البطولة الصحيح (بطولة WWE، بطولة العالم للوزن الثقيل...)", fields: ["title", "body"] },
  // «ونزال أناركي في الأ، مرورا» for «Anarchy in the Arena»: the word was cut right after «ال» + one letter — «الأ/الح» alone is
  // never a word (Full Gear 2026 hated/loved, INCIDENTS #1322). «الف» (ألف) and «الـ» stay out.
  { code: "truncated_word", severity: "error", re: /(?<![\u0621-\u064A])ال[\u0621-\u0626\u0628-\u063A\u0642-\u0648](?![\u0621-\u064A])/g, message: "كلمة مقطوعة بعد «ال» + حرف واحد («أناركي في الأ» بدل «أناركي إن ذا أرينا») — اكتب الكلمة كاملة", fields: ["title", "body"] },
  { code: "truncated_word", severity: "error", re: /(?<=\s)(?:ال|لل)\s*$/g, message: "العنوان مقطوع بعد «ال» — اكتب الكلمة الأخيرة كاملة", fields: ["title"] },
  { code: "truncated_word", severity: "error", re: /(?<=^|\s)[ءآأؤإئاتثجحخدذرزسشصضطظعغقمنهةى](?=\s)/g, message: "حرف منفرد — كلمة مبتورة (حصل: «ق ليحكم»، «تضرب الح للمرة»)", fields: ["title", "body"] },
  // A win by disqualification HAS a winner: «🤝 **النتيجة:** بلا نتيجة بسبب الاستبعاد» under «Fieras del Ring def. Depredadores
  // via Disqualification» (CMLL Viernes Espectacular 6/11, INCIDENTS #1132) told the reader nobody won.
  // «هزمت سول روكا ليفوز ببطولة…»: a woman's win followed by a masculine purpose verb (INCIDENTS #1136).
  { code: "fem_win_masc_purpose", severity: "error", re: /(?:^|[\s«])(?:هزمت|تغلبت|فازت|انتصرت)\s[^.،\n]{0,80}?\sلي(?:فوز|حصد|توج|نتزع|حرز|ظفر)(?=[\s.،]|$)/g, message: "فعل الفوز مؤنث وبعده «ليفوز/ليحصد» مذكر — اكتب «لتفوز/لتحصد»", fields: ["title", "body"] },
  { code: "dq_as_no_result", severity: "error", re: /النتيجة:\*{0,2}\s*(?:انتهى\s+النزال\s+)?(?:بلا|بدون|دون)\s+(?:نتيجة|فائز)\s+(?:بسبب\s+|عبر\s+|ب)(?:ال)?(?:استبعاد|إقصاء|طرد)[^\n]*/g, message: "الفوز بالاستبعاد له فائز — اكتب «🏆 **الفائز:** <الاسم> (بالاستبعاد)» مش «بلا نتيجة بسبب الاستبعاد»", fields: ["body"] },
  // «تختاران»، «حافظتا على الحزام»، «قطعتين معدنيتين»، «بطلي فرق WWE NXT» went live in three stories (INCIDENTS #1132);
  // «بطلي TNA العالمية للفرق» / «بطلي الوزن الثقيل» slipped past it (INCIDENTS #1273)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:ي|ت|سي|ست)(?:ختار|حافظ|كشف|عبر|ناقش|فضل|تمنى|رفض)ان|[وف]?حافظ(?:ا|تا)(?=\s+على)|[وف]?(?:ب|ل)?(?:ال)?قطعت(?:ين|ان)|[وف]?(?:ب|ل)?بطلي\s+(?:فرق|الفرق|بطولة|لقب|العالم|الوزن|[A-Z][A-Za-z0-9]*(?![A-Za-z0-9])))(?![ء-ي])/g, message: "صيغة مثنى (تختاران/حافظتا/قطعتين/بطلي فرق) ممنوعة — اجمع الفعل أو كرر الاسم", fields: ["title", "body"] },
  { code: "draw_as_winner", severity: "error", re: /الفائز(?:ة|ان|تان|ون|ين|ات)?:\*{0,2}\s*(?:انتهى|انتهت|انتهاء|لا\s+يوجد|لا\s+فائز|بلا\s|بدون\s|لم\s|غير\s+(?:محدد|معروف|معلن)|تعادل|التعادل|النزال\s+(?:انتهى|بلا))[^\n]*/g, message: "سطر «الفائز» فيه تعادل أو «بلا نتيجة» — اكتبه «🤝 **النتيجة:** …» (حصل: «الفائز: انتهى النزال بالتعادل»)", fields: ["body"] },
  // A live report's headline written from a match with no result yet: «نتائج عرض WWE NXT (27 أكتوبر 2026): فوز ولم يتم
  // الإعلان عن نتيجة النزال في الحدث الرئيسي» (INCIDENTS #910). The headline names the match, never a missing result.
  // The same word twice in one headline: «…الموعد، القنوات، ومكان إقامة العرض الليلة» after «العرض … الليلة» (TNA Impact guide, INCIDENTS #1084)
  { code: "repeated_word", severity: "error", re: /(?<![ء-ي])(الليلة|اليوم|الأسبوع|الآن)(?![ء-ي])[^\n]{8,80}(?<![ء-ي])\1(?![ء-ي])/g, message: "نفس الكلمة (الليلة/اليوم…) مكررة في العنوان — اكتبها مرة واحدة", fields: ["title"] },
  // The same speech verb twice in one headline: «بوبي لاشلي يؤكد أنه لا يفكر في الاعتزال ويؤكد: ما زال لدي الكثير» (INCIDENTS #1473)
  { code: "title_repeated_verb", severity: "error", re: /(?<![ء-ي])[يت](ؤكد|كشف|علن|صرح|شيد|نتقد|عترف|وضح|لمح|تحدث|علق)(?![ء-ي])[^\n]{3,90}(?<![ء-ي])[وف]?[يت]\1(?![ء-ي])/g, message: "نفس الفعل («يؤكد … ويؤكد») مكرر في العنوان — اكتبه مرة واحدة واستعمل فعلا تانيا أو اشطب التكرار", fields: ["title"] },
  // «تقارير تؤكد قرب عودة ام جيه اف إلى عروض AEW قريبا» — «قرب» and «قريبا» say the same thing twice (INCIDENTS #1258)
  { code: "redundant_soon", severity: "error", re: /(?<![ء-ي])(?:[وب]?قرب|[وب]?اقتراب|وشك|اقترب|يقترب|تقترب)(?![ء-ي])[^\n]{0,80}(?<![ء-ي])قريب(?:ا|ًا)(?![ء-ي])/g, message: "العنوان بيقول «قرب» و«قريبا» مع بعض — نفس المعنى مرتين، اكتبه مرة واحدة", fields: ["title"] },
  // «لم يحسم شيء إلا قبل ساعات من العرض» is a guest talking about a name or a plan, not a missing result (Big Cass, INCIDENTS #1918)
  { code: "title_no_result", severity: "error", re: /(?:لم|ولم)\s+(?:يتم\s+(?:الإعلان|إعلان|حسم|تحديد)|يُ?علن|تُ?علن|يحسم|تحسم)(?![ء-ي])(?!\s+(?:عن\s+)?(?:أي\s+)?(?:شيء|شيئا|أمر|قرار|اسم|اسمه|اسمها|مستقبل|مستقبله|مستقبلها|موقفه|موقفها)(?![ء-ي]))|فوز\s+ولم|نتيجة\s+(?:غير\s+(?:معروفة|محددة|معلنة)|مجهولة)/g, message: "العنوان بيقول إن النتيجة لسه ما اتعلنتش («فوز ولم يتم الإعلان…») — العنوان يذكر أطراف المواجهة بس", fields: ["title"] },
  { code: "vague_result", severity: "error", re: /الفائز(?:ة|ان|تان|ون|ين|ات)?:\*{0,2}\s*(?:و\s*)?(?:تم\s+حسم|تحديد|حسم\s+النتيجة|غير\s+معروف|لم\s+يتم|لم\s+يحسم|قيد\s+الانتظار|بانتظار|سيتم|يحدد\s+لاحقا|انتهى\s+الحدث|انتهت\s+الأحداث|[^\n]{0,25}وسط\s+أجواء)[^\n]*/g, message: "سطر «الفائز» بلا اسم — نتيجة مخترعة أو ناقصة (حصل: «تم حسم النتيجة وتحديد الفائز في أجواء تنافسية»)", fields: ["body"] },
  // Filler that stands in for a missing fact — «حيث تخوض داكوتا كاي خطواتها القادمة» when the source said «last wrestled in April» (INCIDENTS #293)
  { code: "vague_filler", severity: "error", re: /بمناسبات\s+خاصة|(?:شهدت|تشهد)\s+(?:الأحداث|العروض|الساحة)\s+تفاصيل\s+متنوعة|تفاصيل\s+متنوعة\s+عبر\s+(?:عروض|منافسات)/g, message: "جملة حشو مبهمة مكان واقعة — اكتب اللي قاله المصدر بالظبط (حصل: «تحتفل الأسماء البارزة بمناسبات خاصة وشهدت الأحداث تفاصيل متنوعة» والمصدر: كريس جيريكو وأليكس ويندسور احتفلوا بعيد ميلادهم، INCIDENTS #1188)", fields: ["title", "body"] },
  { code: "vague_filler", severity: "error", re: /(?:ت|ي)خوض(?:ان)?\s+(?:[ء-ي]+\s+){0,3}خطوات(?:ها|ه|هما)\s+(?:القادمة|المقبلة|التالية)/g, message: "جملة حشو مبهمة مكان واقعة — اكتب اللي قاله المصدر بالظبط (حصل: «تخوض داكوتا كاي خطواتها القادمة» والمصدر: آخر نزال لها في أبريل)", fields: ["title", "body"] },
  // The reporter's name is scrubbed to «تقارير صحفية» but his first-person «he asked / he checked» stays — «أكدت تقارير صحفية مطلعة أنه تحرى عن وضع هوليداي» (INCIDENTS #333)
  { code: "scrubbed_reporter_pronoun", severity: "error", re: /تقارير\s+صحفية(?:\s+مطلعة)?\s+(?:ب?[أإا]نه|ب?[أإا]نها)\s+(?:تحرى|تحرّى|سأل|استفسر|تواصل|تحقق|علم|اطلع|اتصل|تحدث)/g, message: "اسم الصحفي اتشال وفضل ضميره («تقارير صحفية أنه تحرى») — الجملة مش مفهومة، اكتب الواقعة من غير ضمير الصحفي (مثلا: «وبحسب تقارير صحفية مطلعة، فإن...»)", fields: ["title", "body"] },
  // The scrubbed reporter placeholder stuck after a job word — «مع الصحفي تقارير صحفية مطلعة» (INCIDENTS #498)
  { code: "scrubbed_reporter_role", severity: "error", re: /(?:الصحفي|الصحفية|المراسل|المراسلة|الكاتب|المحلل)\s+تقارير\s+صحفية/g, message: "اسم الصحفي اتشال وفضلت كلمة «الصحفي» قبل «تقارير صحفية» — اكتب «تقارير صحفية مطلعة» من غير «الصحفي»", fields: ["title", "body"] },
  // The reporter's name was scrubbed to «تقارير صحفية» but his masculine participle stayed: «أكدت تقارير صحفية مطلعة … موضحا أن ما حدث» (Oba Femi story, INCIDENTS #1446)
  { code: "scrubbed_reporter_gender", severity: "error", re: /(?<![ء-ي])(?:أكدت|ذكرت|كشفت|أفادت|أشارت|أوضحت|نقلت)\s+(?:ال)?تقارير\s+(?:ال)?صحفية[^.!؟\n]{0,120}?(?<![ء-ي])(?:موضحا|مشيرا|مؤكدا|مضيفا|لافتا|قائلا)(?![ء-ي])/g, message: "«التقارير» مؤنث: «أكدت تقارير صحفية … موضحة/مشيرة» مش «موضحا/مشيرا» — اسم الصحفي اتشال وفضل فعله بالمذكر", fields: ["title", "body"] },
  // A phrase of 3+ words written twice in a row, with or without «في/إلى جانب/و» between: «في مركز أداء WWE في مركز أداء WWE»،
  // «عودة سويرف ستريكلاند إلى جانب عودة سويرف ستريكلاند» (Zelina Vega / Full Gear buys stories, INCIDENTS #1446)
  { code: "repeated_phrase", severity: "error", re: /(?<![^\s،.(])((?:[ء-يA-Za-z0-9]+\s+){2,5}[ء-يA-Za-z0-9]+)\s+(?:في|خلال|ضمن|إلى\s+جانب|بالإضافة\s+إلى|و)?\s*\1(?=\s*(?:[،.؛!؟)\n]|$)|\s+(?:و|في|على|من|إلى|مع|بعد|قبل|حيث|ثم|لكن|كما|بينما)\s)/g, message: "نفس العبارة (٣ كلمات أو أكتر) مكتوبة مرتين ورا بعض («في مركز أداء WWE في مركز أداء WWE») — اكتبها مرة واحدة", fields: ["title", "body"] },
  // Body-part duals: «كفايتا تبدآن بالعرق» for «my palms started sweating» (Sherilyn Guerrero story, INCIDENTS #1446)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])[وف]?(?:[تي]بدآن|بدأتا|كفاي|كفايتا|كفتا|يدا(?:ي|ه|ها)|عينا(?:ي|ه|ها)|قدما(?:ي|ه|ها)|ذراعا(?:ي|ه|ها))(?![ء-ي])/g, message: "صيغة مثنى («كفاي/يداه/تبدآن») ممنوعة — اكتب «يدي» أو «بدأ العرق يتصبب من يدي»", fields: ["title", "body"] },
  // The reporter's name was scrubbed to «تقارير صحفية» but his appearance stayed: «أكدت تقارير صحفية مطلعة، خلال ظهوره في حوار صحفي، أنه تحدث…» (Mercedes Moné story, INCIDENTS #1457)
  { code: "scrubbed_reporter_appearance", severity: "error", re: /تقارير\s+(?:ال)?صحفية(?:\s+مطلعة)?[^.!؟\n]{0,40}?(?<![ء-ي])(?:خلال|أثناء|في|عند|بعد)\s+ظهوره(?![ء-ي])/g, message: "«التقارير» مش شخص وماينفعش «تظهر» في بودكاست — اسم الصحفي اتشال وفضل «خلال ظهوره»؛ اكتب «وبحسب تقارير صحفية مطلعة، فإن…» من غير ظهوره", fields: ["title", "body"] },
  // «مقابلة صحفية أجراها تقارير صحفية مطلعة» — the scrubbed placeholder itself became the interviewer (INCIDENTS #869)
  { code: "scrubbed_reporter_interviewer", severity: "error", re: /(?:أجراه|أجراها|أجرته|أجرتها)\s+(?:تقارير|وكالات|وسائل)\s+صحفية/g, message: "«تقارير صحفية» مش شخص ومينفعش تكون هي اللي أجرت المقابلة — اكتب اسم الصحفي لو موجود، أو «في مقابلة صحفية» / «بعد تقرير صحفي»", fields: ["title", "body"] },
  // American football: a touchdown is «تاتشداون», never «هدف» (INCIDENTS #498)
  { code: "touchdown_as_goal", severity: "error", re: /(?:بتسجيل|سجل|سجلت|بإحراز|أحرز|أحرزت)\s+(?:هدفين|هدفا|أهداف\w*|هدفه|هدفيه)\s+(?:خلال|في|ضد)\s+مواجهة\s+فريقه/g, message: "touchdown في الكرة الأمريكية يتكتب «تاتشداون» مش «هدف»", fields: ["title", "body"] },
  // A multi-word name listed twice in a row — «ويل أوسبراي وهينيرا وغريت أو خان وغريت أو خان» (INCIDENTS #294)
  { code: "doubled_name", severity: "error", re: /(?:(?<![ء-ي])|(?<=(?<![ء-ي])و))((?:[ء-ي]+\s+){1,3}[ء-ي]+)\s+و\1(?![ء-ي])(?!\s*(?:الثاني|الثانية|جونيور|جونير|سينيور|الابن|II|2)(?![ء-ي]))/g, message: "اسم مكتوب مرتين ورا بعض — اكتب أعضاء الفريق زي المصدر (حصل: «غريت أو خان وغريت أو خان»)", fields: ["title", "body"] },
  // «خلال عرض WWE RAW في عرض WWE RAW بتاريخ 21 سبتمبر» — the show named twice in one breath (INCIDENTS #299)
  { code: "doubled_show_phrase", severity: "error", re: /عرض\s+((?:[A-Za-z0-9'’-]+\s+){0,3}[A-Za-z0-9'’-]+)\s+(?:في|خلال|ب)\s*عرض\s+\1(?![A-Za-z0-9])/g, message: "اسم العرض مكرر في نفس الجملة — اكتبه مرة واحدة (حصل: «خلال عرض WWE RAW في عرض WWE RAW»)", fields: ["title", "body"] },
  // The source wrote only «Gabe» for the man who runs WWE ID / Evolve (Gabe Sapolsky) and the writer guessed the AEW wrestler «جيب كيد» (INCIDENTS #883)
  { code: "wrong_gabe", severity: "error", re: /جيب\s+كيد(?=[\s\S]*(?:WWE\s+ID|WWE\s+Evolve|EVOLVE|برنامج\s+ID))|(?:WWE\s+ID|WWE\s+Evolve|برنامج\s+ID)[\s\S]*جيب\s+كيد/g, message: "«جيب كيد» مصارع AEW — المسؤول عن WWE ID وWWE Evolve هو «جيب سابولسكي» (Gabe Sapolsky)", fields: ["title", "body"] },
  // «تواجه كل من كراتوس روميو كيفيدو في نزال» — the «و» between the two names dropped (INCIDENTS #301)
  { code: "kol_min_no_waw", severity: "error", re: /كل\s+من\s+(?:(?!و)[ء-ي]+\s+){2,4}في\s+نزال/g, message: "«كل من» بعدها اسمين من غير «و» بينهم (حصل: «تواجه كل من كراتوس روميو كيفيدو» والصح «كراتوس وروميو كيفيدو»)", fields: ["title", "body"] },
  // «فى فيلم»، «الذى دفعه»، «لقاء صحفى» — ى مكان ي في آخر الكلمة (INCIDENTS #303)
  { code: "alif_maqsura_ya", severity: "error", re: /(?<![ء-ي])(?:فى|الذى|التى|صحفى|عربى|الثنائى|الثلاثى|الرباعى|التاريخى|الرسمى|حوارى|جوهرى|نارى|الدولى|المحلى|العالمى|الأسبوعى|الاسبوعى|الإعلامى|الاعلامى|الأمريكى|الامريكى|الشخصى|المهنى|الرئيسى|الحقيقى|النهائى|السعى)(?![ء-ي])/g, message: "ى مكان ي (حصل: «فى WWE»، «الذى»، «صحفى»، «الثنائى»، «التاريخى») — الصح «في»، «الذي»، «صحفي»، «الثنائي»، «التاريخي» (INCIDENTS #594)", fields: ["title", "body"] },
  // «خلال استضافتها في برنامج أن المخطط…» — the show/podcast name was dropped and the sentence has no name after «برنامج» (INCIDENTS #594)
  { code: "dropped_show_name", severity: "error", re: /(?<![ء-ي])(?:في|خلال|عبر|على)\s+(?:برنامج|بودكاست)\s+(?:أن|إن|حيث|التي|الذي)(?![ء-ي])/g, message: "«في برنامج» وبعدها مباشرة «أن/حيث» — اسم البرنامج اتشال (حصل: «استضافتها في برنامج أن المخطط»). اكتب اسم البرنامج من المصدر أو احذف «في برنامج»", fields: ["title", "body"] },
  // Latin letters glued to an Arabic stem that is not a prefix: «يOH» (for YOH), «نagai», «إيفيs» — a name half-transliterated (INCIDENTS #438)
  // …and an accented letter counts too: «مكارá» (Makará), «مغنético» (Magnético) passed because á/é are not A-Z (INCIDENTS #1802)
  { code: "mixed_script_word", severity: "error", re: /(?<![ء-ي])(?!(?:و|ب|ل|ك|ف|ال|لل|وال|بال|كال|فال|وب|ول|وبال|ولل|فب|فل|وس|س)\u0640?(?=[A-Za-zÀ-ÖØ-öø-ɏ]))[ء-ي]+(?=[A-Za-zÀ-ÖØ-öø-ɏ])/g, message: "حروف عربي ملزوقة في حروف إنجليزي جوه نفس الاسم (حصل: «يOH»، «نagai») — اكتب الاسم كله إنجليزي أو كله عربي", fields: ["title", "body"] },
  // Noun duals the verb-dual check above does not see: «إضافة نزالين»، «مواجهتين» (INCIDENTS #438)
  { code: "punt_kick_wording", severity: "error", re: /(?<![ء-ي])[وفبلك]?(?:ال)?ركلة\s+(?:ال)?(?:قاضية|مباشرة)(?![ء-ي])|(?<![ء-ي])[وفبلك]?(?:ال)?بانت\s+(?:ال)?قاضية(?![ء-ي])|ضربة\s+قاضية\s+باستخدام/g, message: "Punt Kick تتكتب «ركلة البانت» — مش «الركلة القاضية/المباشرة» (الضربة القاضية = KO)", fields: ["title", "body"] },
  // Arabic word glued to an English possessive: «جوش بارنيت's Bloodsport X» — write the whole name in English (INCIDENTS #1091)
  { code: "arabic_possessive_s", severity: "error", re: /[ء-ي]'s(?![A-Za-z])/g, message: "اسم عربي ملزوق فيه 's الإنجليزية («جوش بارنيت's») — اكتب الاسم كله بالإنجليزي («Josh Barnett's») أو أعد الصياغة", fields: ["title", "body"] },
  { code: "doubled_show_word", severity: "error", re: /(?<![ء-ي])[وفبلك]?(?:عرض|عروض)\s+عروض(?![ء-ي])/g, message: "كلمة «عرض/عروض» متكررة («عرض عروض») — اكتب «بث عروض» أو «عروض» بس", fields: ["title", "body"] },
  // «شارك بانك في نزاعين» (two matches) and «اتحادين WWE وWCW» (Lizzy Rain / Kevin Nash stories, INCIDENTS #1361):
  // «نزاع» was not listed, and a dual «اتحادين/اتحادي» right before an English promotion name is a dual in a name list.
  { code: "dual_noun", severity: "error", re: /(?<![ء-ي])(?:[وفبلك]?(?:ال)?|لل)(?:نزال(?:ين|ان)|نزاع(?:ين|ان)|اتحاد(?:ين|ان|ي)(?=\s+[A-Z])|مواجهت(?:ين|ان)|لقب(?:ين|ان)|حزام(?:ين|ان)|حزامي(?=\s+(?:بطولة|ال|[A-Za-z]))|حدث(?:ين|ان)|عرض(?:ين|ان)|مباراتين|مباراتان|بطولت(?:ين|ان)|تاتشداون(?:ين|ان)|فوزين|انتصارين|هزيمتين|ضربتين|ظهور(?:ين|ان)|حجز(?:ين|ان)|فريق(?:ين)|فريقي(?=\s)|أخ(?:وين|وان)|توأم(?:ين|ان)|توأمت(?:ين|ان)|شقيق(?:ين|ان)|طاولت(?:ين|ان)|جولت(?:ين|ان)|ليلتا|ليلتان|ليلتين|أسبوع(?:ين|ان)|شهر(?:ين|ان)|عام(?:ين|ان)|سنت(?:ين|ان)|يوم(?:ين|ان)(?!\s+\d)|ساعت(?:ين|ان)|دقيقت(?:ين|ان)|اثنتين|الاثنتين|اثنتان|الاثنتان|عضوت(?:ين|ان)|عضو(?:ين|ان)|نجمت(?:ين|ان)|نجمتي(?=\s)|معلمت(?:ين|ان|يها|يه|يهم|ي(?=\s))|أسطورت(?:ين|ان)|نجم(?:ين|ان)|مصارعت(?:ين|ان)|مجموعت(?:ين|ان)|خصمت(?:ين|ان)|خصم(?:ين|ان)|غريم(?:ين|ان)|شخصيت(?:ين|ان)|مرحلت(?:ين|ان)|درجت(?:ين|ان)|فترت(?:ين|ان)|طفل(?:ين|ان)|طفلت(?:ين|ان)|ولد(?:ين|ان)|ابن(?:ين|ان)|ابنت(?:ين|ان)|مشجعان|بدلت(?:ين|ان)|بطل(?:ين|ان)|مطابقت(?:ين|ان)|مقعد(?:ين|ان)|مكان(?:ين|ان)|أغنيت(?:ين|ان)|منفردت(?:ين|ان)|باهظت(?:ي|ا)(?=\s+الثمن)|شخص(?:ين|ان)|حلقت(?:ين|ان)|ندوت(?:ين|ان)|ركلت(?:ين|ان)|إصابت(?:ين|ان)|طويلت(?:ي|ا)(?=\s+الأمد)|حركت(?:ين|ان)|صديق(?:ين|ان)|صديقت(?:ين|ان)|زوج(?:ين|ان)|خطيب(?:ين|ان)|ممثلت(?:ين|ان)|ممثلان|شقيقت(?:ين|ان)|زميلت(?:ين|ان)|منافست(?:ين|ان)|متنافست(?:ين|ان)|مرشحت(?:ين|ان)|متحديت(?:ين|ان)|تسجيل(?:ين|ان)|يومي(?=\s+\d)|عضوتي(?=\s+(?:فريق|ال))|عضوي(?=\s+(?:فريق|ال))|عملاقي(?=\s+ال)|نائب(?:ا|ان|ي|ين)(?=\s+(?:ال)?رئيس))(?![ء-ي])/g, message: "اسم مثنى (نزالين//مواجهتين/لقبين…) ممنوع — قول «نزالات» أو «نزال فرق ونزال سيدات» أو العدد (2)", fields: ["title", "body"] },
  // Two alefs in a row inside a word: «حركة أفاالانش» (Ilja Dragunov story, INCIDENTS #1329) — autoFix makes it one alef
  { code: "doubled_alef", severity: "error", re: /[\u0621-\u064A]*اا[\u0621-\u064A]*/g, message: "ألفين ورا بعض في كلمة («أفاالانش»، «سكااي») — غلطة كتابة، اكتبها بألف واحدة", fields: ["title", "body"] },
  // A move named by a vague beating: «قبل تنفيذ حركة ضرب مبرحة» for «putting him through a giant swing» (Austin Gunn, INCIDENTS #1328)
  { code: "move_as_beating", severity: "error", re: /(?<![ء-ي])(?:ال)?حركة\s+(?:ضرب|لكم|اعتداء)(?![ء-ي])(?:\s+(?:مبرح|مبرحة|عنيف|عنيفة|قوي|قوية))?/g, message: "«حركة ضرب مبرحة» مش اسم حركة — اكتب الحركة اللي في المصدر باسمها العربي («حركة الدوران العملاق» لـ giant swing)", fields: ["title", "body"] },
  // Sportsbook ad copy («UFC 333 odds courtesy of MyBookie») is an advert, not news — never publish a story that promotes a betting site.
  { code: "betting_promo", severity: "error", re: /(?<![A-Za-z])(?:MyBookie|MyBookkie|BetOnline|Bovada|DraftKings|FanDuel|BetMGM|Stake\.com|1xBet)(?![A-Za-z])|برعاية\s+(?:موقع\s+)?(?:مراهنات|رهانات)/gi, message: "خبر ترويجي لموقع مراهنات (MyBookie…) — مش خبر", fields: ["title", "body"] },
  // «2 عرض متتاليين» (the RAW 6pm story): the digit 2 before a singular noun is a dual in disguise, and «متتاليين» is a dual adjective.
  // Not a count when the same name just came with 1: «كيد ليكوس 1 وكيد ليكوس 2 فريق مانابو سويا» (NOAH results, INCIDENTS #2026).
  // «لن تتمكنا من اللحاق بالعرض» (Hartwell and Brookside, Destination X travel story, INCIDENTS #1335): a feminine dual
  // subjunctive after «لن/أن/كي/لكي» passed every dual check (the lists had only the indicative «تفوزان»). It has no
  // single right form (two women → «لن تتمكنا» must become «لن تتمكن أي منهما» or a plural «لن تتمكن هارتويل وبروكسايد»), so it blocks.
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:لن|أن|ألا|كي|لكي|حتى)\s+ت(?:تمكن|ستطيع|حسم|حقق|فوز|توج|حافظ|حتفظ|صبح|تأهل|واجه|عود|نتزع|ستعيد|نال|كمل|خطف|حصل|خوض|نجح|تغلب|هزم|دافع|نضم|ظهر|شارك|نتصر|خرج|حجز|لحق|صل|حضر|سافر)ا(?![ء-ي])/g, message: "صيغة مثنى مؤنث بعد «لن/أن» (لن تتمكنا/أن تفوزا) ممنوعة — اكتب الجملة بالجمع أو بالمفرد", fields: ["title", "body"] },
  { code: "dual_noun", severity: "error", re: /(?<![\d.\/:-])(?<!(?<![ء-ي])\1\s+#?1(?!\d)[^\d\n]{0,40}\s([ء-ي]{3,})\s+#?)2\s+(?:عرض|نزال|لقب|مباراة|مصارع|فريق|حدث|ليلة|مواجهة)(?![ء-ي])|(?<![ء-ي])(?:متتالي(?:ين|ان)|متتاليت(?:ين|ان)|إضافيت(?:ين|ان)|منفصل(?:ين|ان)|مختلف(?:ين|ان)|مقيدت(?:ين|ان)|شديد(?:ين|ان)|شديدت(?:ين|ان)|[وفبل]?(?:ال)?جديد(?:ين|ان)|[وفبل]?(?:ال)?جديدت(?:ين|ان))(?![ء-ي])/g, message: "مثنى مقنّع (2 عرض / متتاليين) ممنوع — اكتب الجملة بشكل تاني (سيقام عدة عروض / عروض متتالية)", fields: ["title", "body"] },
  // «يحقق دخلا كافيا» is income, not «they both entered» (INCIDENTS #1764)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?!دخلا\s+(?:كافيا|كبيرا|ماليا|إضافيا|جيدا|سنويا|شهريا|ضخما|ثابتا|هائلا|أكبر|أعلى|يصل|قدره))(?:اللذان|اللذين|اللتان|اللتين|قاما|واصلا|(?<!جي\s)فازا|حققا|(?:ي|ت|سي|ست)(?:واجه|شارك|ستعد|خوض|نضم|لتق|ظهر|تنافس)ان|قدما(?=\s+(?:دعم|(?!عندما|بعدما|حينما|بينما|مثلما|كلما|ربما|حيثما|طالما)[ء-ي]+ا\s))|(?:ي|ت)(?:فوز|حتفظ|هزم|تغلب|نجح|تعاون|دخل|عود|علن|حصل|خسر|تأهل|نتصر|ستعيد|دافع|توج)ان|(?:ل|[وف])?(?!تدخلا)(?:ت)?(?:احتفظ|تغلب|هزم|نجح|توج|دخل|عاد|تعمد)(?:ا|تا)|(?:فازتا|حققتا|واصلتا)|(?:ال|ب)?بطلت(?:ين|ان)|بطلتا(?=\s)|بطلا\s+(?:العالم|الفرق|الزوجي)|حاملت(?:ي|ا)\s+(?:ال|لقب)|(?:[بلوفك]|وب|ول|فب|فل)?اتحادي(?=\s)|اتحادا(?=(?:\s+[ء-ي]+){1,3}\s+و(?!أن|إن|ان|لم|لا|لن|ما|هو|هي|كان|قد|كل|بين)[ء-ي])|أجريتا|أجرتا|[ء-ي]{2,}تيهما|(?:و|ف)?(?:عرفا|كشفا|شاركا|أكدا|هزما|خسرا|دخلا|عادا|نجحا|حصلا|وصلا)(?=\s)|(?:ال)?(?:نجمان|ثنائيان|مصارعان|فريقان|خصمان|بطلان|طريقيهما)|حياتهما|(?:ل)?صالحهما|(?:ب|و|ف)?(?:بينهما|عليهما|معهما|عنهما|إليهما|فيهما)|خاضا|ارتديا|(?:ي|س)?يرتديان|ليقحما|نفسيهما|مواجهتهما|أنهما|كلاهما|كليهما|كلتاهما|كليكما|كلاكما|[ء-ي]{3,}تهما)(?![ء-ي])/g, message: "صيغة مثنى (اللذان/اللذين/حققا/واصلا/يواجهان/يحتفظان/تفوزان/البطلتين/حاملتي...) ممنوعة — اجمع الفعل والضمير (اللي، حققوا، واصلوا، يواجهون) أو كرر الاسم", fields: ["title", "body"] },
  // Past/present dual verbs the list above missed: «ظهرا للمرة الأولى»، «تحالفا مع»، «تنافسا»، «يتأهلان» (Kofi/Creed story, INCIDENTS #540).
  // «ظهرا» also means «at noon» («الساعة 2 ظهرا في…») — only the verb sense (followed by للمرة/معا/مع…) is flagged.
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:و|ف)?(?:ظهرا(?=\s+(?:للمرة|معا|سويا|مع\s|بجانب|ضمن))|(?:عملا|لعبا|عاشا|سافرا|تدربا|صارعا|قضيا|وقفا|تشاركا|تعاملا|تنقلا)(?=\s+(?:معا|سويا|جنبا))|(?:تعاملا|تعاملتا)(?=\s+ب(?:مزاح|سخرية|جدية|مرح|هدوء|احترافية|لطف|عنف)(?![ء-ي]))|(?:(?<!ننا\s)تمكنا(?=\s+من)|تحالفا(?=\s+(?:في|ضد|لمواجهة))|(?<![0-9٠-٩]\s)ظهرا(?=\s+(?:في|على|خلال|أيضا|مؤخرا|ك[ء-ي]))|اجتمعا|ارتبطا|تعاونا(?=\s+(?:في|مع|على))|انفصلا|تصارعا|تقاتلا|واجها(?=\s)|اشتكيا|اشتكتا|يتحولان|تتحولان|تحولتا|يتقمصان|تتقمصان|تجتمعان|يجتمعان|اجتمعتا|تحالفتا|تقاطعا(?=\s+(?:في|مع|خلال|لفترة|سابقا))|(?:تقاطع|غادر|مر|قام|حصل|شارك|خاض|هزم|ظهر|وصل|أعلن|أكد|قال|انضم|عمل|بدأ|رحل|فقد|خسر|أصبح|كسب|تعرض|ارتد|أظهر|أطاح|أنهت|دخل|عاد|تحدث|فاز)تا(?=\s)|تتقابلان|يتقابلان|تتحدثان|يتناولان|تتناولان|تتصالحان|يتصالحان|يكونا|تكونا|بقيا(?=\s)|ظلا(?=\s)|حققاها|حققاه|سمعاها|سمعاه|سمعاهم|انضما(?=\s)|اشتهرا(?=\s)|كانا(?=\s)|كانتا(?=\s)|قالا(?=\s)|أضافا|تحدثا|شاهدا|لاحظا|تلقيا|تحالفا(?=\s+مع\s)|تنافسا(?=\s+(?:على|ضد|مع|في)\s)|التقي(?:ا|تا)|التقتا|تزوجا|قررا|احتفظا|غادرا|تواجه(?:ا|تا)|أصبحا|اختارا|أعلنا|يتواجهان|الاثنان|يعرفان|يخوضان|يتقاسمان|يجمعان|يتشاركان|يشتركان|يحاولان|يقدمان|يسعيان|يملكان|يمتلكان|يتمتعان|يمثلان|يبدوان|يعتبران|يطمئنان|(?:ي|ت)(?:حقق|سجل|واصل|جذب|تصدر|حصد|تجاوز|كمل|ستمر|ستحوذ|حتل|صنع|قدم|ضم|تخطى|بلغ|رتفع|نخفض|تراجع|عيد|رقص|مثل)ان|(?:ال)?عرضا(?=\s+[A-Za-z])|يمتلكا|يحملان|يتبادلان|يقودان|يريدان|يلتقيان|يستعدان|يتأهلان|يدافعان|(?:ي|ت)(?:علق|تحدث|عبر|شكر|رد|ؤكد|صرح|كشف|ناقش|علن|روي|ستعرض|وجه|نشر|شيد|حتفل)ان|يعملان|يشاركان|ترتبطان|تصبحان|تستعدان|تتواجهان|تلتقيان|تشاركان|تتنافسان|تستمران|تواجهان|تظهران|تتحديان|تتحدان|دفعاه|دفعاها|دفعاهم|دفعتاه|(?:ألهم|ساعد|شجع|أقنع|حفز)(?:تا|ا)(?:ه|ها|هم)|جعلاه|جعلاها|جعلتاه|تسببا(?=\s+في)|تسببتا(?=\s+في)|ساهمتا|ساهما(?=\s+في)|تراجعا(?=\s+عن)|تراجعتا(?=\s+عن)|(?:ل|ف|و)?يقررا|منحاه(?:ا|م)?|أكسباه(?:ا|م)?|وهباه(?:ا|م)?|جلباه(?:ا|م)?|(?:س|ل|ف|و)?يتحالفان|(?:س|ل|ف|و)?تتحالفان|(?:س|ل|ف|و)?يتحدان|(?:س|ل|ف|و)?يتعاونان)(?![ء-ي]))/g, message: "فعل مثنى (ظهرا/تحالفا مع/التقيا/يتأهلان…) ممنوع — اجمع الفعل (ظهروا، تحالفوا، يتأهلون) أو كرر الاسم", fields: ["title", "body"] },
  // Reaction verbs with two people as the subject, and «أمام عيني X وY» (the Hardys story, INCIDENTS #1219).
  // the feminine dual subjunctive «لتحصلا على الأحزمة»، «لتنضما إلى البطاقة» (INCIDENTS #1251); the masculine one is rewritten by fixSubjunctiveDuals
  { code: "dual_form", severity: "error", re: new RegExp(`(?<![ء-ي])(?:[لفوك]|ول)?(?:ت|ي)(?:${SUBJ_DUAL_VERBS}|لتقي|حظي|بقي|نهي|مضي|سعي|رتقي|نتهي|كتفي)ا(?![ء-ي])`, "g"), message: "فعل مثنى منصوب (لتحصلا/ليحسما/أن يلتقيا) ممنوع — اجمع الفعل («ليحسموا») أو استخدم المفرد لغير العاقل («لتنضم إلى البطاقة»)", fields: ["title", "body"] },
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:صفقا|هتفا|احتفلا|وفرا(?=\s+(?:ال)?فرص)|تعانقا|تبادلا(?!\s+(?:[ء-ي]+ا\s+)?ل)|حرصا(?=\s+(?:بشدة|كثيرا|دائما|جميعا)))|أمام\s+عيني\s+[ء-ي]+\s+و[ء-ي]+)(?![ء-ي])/g, message: "صيغة مثنى (صفقا/احتفلا/أمام عيني X وY…) ممنوعة: اكتب فعل جمع («مات وجيف صفقوا») أو «أمام X وY»." },
  // Dual verbs and the dual verb with a pronoun glued on, which the lists above miss: «يقدمانها»، «يخوضانه»، «انتقدا»، «يخططان»، «واتفقا»، «أنهيا» (INCIDENTS #812)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:(?:ي|ت)(?:قدم|خوض|خطط|نتقد|طلب|واجه|شارك|عمل|لعب|حقق)ان(?:ه|ها|هم|ته|تها)?|[وف]?(?:قدماه|قدماها|قدمتاه|قدمتاها|انتقدا|أعجبا|ابتكرا|اتفقا|اختلفا|أنهيا|أكملا|وافقا|بدأا))(?![ء-ي])/g, message: "صيغة مثنى (يقدمانها/يخوضانه/انتقدا/اتفقا/أنهيا…) ممنوعة — اكتب الأسماء بفعل جمع أو أعد صياغة الجملة", fields: ["title", "body"] },
  // «لأننا مجنونان بما يكفي» (Young Bucks quote) and «الوقت الذي قضياه معا» (Eddie Guerrero's daughter; also two older stories with «قضياها»)
  // passed every dual check: a dual adjective in «ان» and the dual of a weak past verb with a pronoun (INCIDENTS #1282).
  // Only the «ان» ending: «سعيدين/مستعدين» is also the sound masculine plural; «سعيا/مشيا» are left out (also the masdar «سعيا وراء»).
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وفل]?(?:مجنون|سعيد|مستعد|قادر|جاهز|متحمس|فخور|مصمم|عازم|مقتنع|راض)ان|[وف]?(?:قض|أمض)(?:يا|تا)(?:ه|ها|هم)?)(?![ء-ي])/g, message: "صيغة مثنى (مجنونان/مستعدان/قضياه/أمضيا…) ممنوعة — اجمع («مجانين»، «قضوها») أو أعد صياغة الجملة («الوقت الذي قضته معه»)", fields: ["title", "body"] },
  // «don't expect him to visit a therapist anytime soon» written word for word: «لكن لا يتوقع أحد أن يزور طبيبا قريبا» (Heyman story, INCIDENTS #986)
  { code: "dont_expect_literal", severity: "error", re: /لكن(?:ه)?\s+لا\s+(?:يتوقع|تتوقع|ينتظر)\s+أحد\s+أن/g, message: "«لا يتوقع أحد أن…» ترجمة حرفية لـ«don't expect him to…» — اكتب «لكنه لا ينوي…» أو «لكنه لن…»", fields: ["title", "body"] },
  // A quote block opened with a straight " and never closed: «> "بعض الناس يرثون… إلى الأبد.» (Brooke Hogan story, INCIDENTS #812)
  { code: "unclosed_straight_quote", severity: "error", re: /^>\s*["“][^"”\n]{5,}$/gm, message: "اقتباس بدأ بعلامة \" ومتقفلش — اقفله بنفس العلامة", fields: ["body"] },
  // A team member joins a team «لمواجهة WWE Survivor Series» — a team faces another team, not a show: «ينضم إلى فريق المكسيك في عرض WWE Survivor Series» (Rey Fenix story, INCIDENTS #1290)
  { code: "team_faces_show", severity: "error", re: /(?<![ء-ي])[وف]?(?:ي|ت|س[يت])?(?:ن|ان)ضم(?:ام|ت|وا)?\s+(?:إلى\s+|ل)?(?:ال)?فريق[^.،\n]{0,40}?\s+لمواجهة\s+(?:عرض\s+)?(?:WWE|AEW|TNA|ROH|NJPW|NXT)\s+[A-Z]/g, message: "الفريق بيواجه فريق، مش عرض: «ينضم إلى فريق المكسيك لمواجهة WWE Survivor Series» ← «ينضم إلى فريق المكسيك في عرض WWE Survivor Series»", fields: ["title", "body"] },
  // «نجمي WWE تريك ويليامز وأوبا فيمي»، «لنجمي التميز نوام دار وروميو مورينو» (construct dual of «نجم», RAW preview 16 Nov 2026) — «نجمي المفضل» (my favorite star) stays allowed.
  // Not duals, refused for days (INCIDENTS #1864): «ولديها خلفية» (and she has) and «نزالي الأخير/لقبي الأول» (my last match).
  // Duals the lists above missed, found in published stories: «ابنيه/ابنيها/شقيقيه» (dual noun + pronoun), «اتحادا WWE وAEW» (dual noun before Latin names), «مواجهتي بطولة / لقبي بطولة» (construct dual) — INCIDENTS #815
  { code: "dual_noun", severity: "error", re: /(?<![ء-ي])(?:[وفبلك]?(?:ال)?|لل)(?:ابني|ابنتي|شقيقي|شقيقتي|أخوي|زميلي|طفلي|صديقي)(?:ه|ها|هم|هن)(?![ء-ي])|(?<![ء-ي])(?:[وف]?[بل]|وو)ولدي(?:ه|ها|هم|هن)(?![ء-ي])|(?<=(?<![ء-ي])(?:مع|من|إلى|عن|على|بين)\s)ولدي(?:ه|ها|هم|هن)(?![ء-ي])|(?<![ء-ي])[وفبلك]?اتحادا(?=\s+[A-Za-z])|(?<![ء-ي])(?:مواجهتي|نزالي|لقبي|بطولتي|عرضي|فريقي)\s+(?:بطولة|لقب|على\s+(?:لقب|بطولة)|ضمن)(?![ء-ي])|(?<![ء-ي])[وفبل]?(?:نزالي|مواجهتي|لقبي|بطولتي|مباراتي|حدثي|مركزي|شبكتي|قناتي|منصتي|موقعي)\s+(?!ال(?:أخيرة?|أولى?|ثانية?|ثالثة?|قادمة?|مقبلة?|سابقة?|حالية?|جديدة?|قديمة?|خاصة?|مفضلة?|وحيدة?|أهم|أكبر|أفضل|شخصية?)(?![ء-ي]))(?=[A-Za-z]|ال[ء-ي])|(?<![ء-ي])[وفبل]?(?:نزالي|مواجهتي)\s+(?=أل[ء-ي]|فرق(?![ء-ي])|سلم|طاولات|سيدات)|(?<![ء-ي])[وفبل]?(?:لل|بال)?نجمي\s+(?=[A-Z]|ال[ء-ي])(?!المفضل)|(?<![ء-ي])[وفبل]?شركتي\s+(?=[A-Z])/g, message: "اسم مثنى (ابنيه/شقيقيه/اتحادا/لقبي بطولة/مواجهتي بطولة…) ممنوع — قول «أبنائه/إخوته/اتحاد X واتحاد Y/نزالات/بطولة كذا وبطولة كذا/شركة X وشركة Y»", fields: ["title", "body"] },
  // Construct dual of an era word before two names: «على عكس عهده وعهدي رومان رينز وكودي رودز» (John Cena on Oba Femi, INCIDENTS #1659) — «وعهد رومان رينز وكودي رودز»
  { code: "dual_noun", severity: "error", re: /(?<![ء-ي])[وفبل]?(?:عهدي|حقبتي|عصري|جيلي)\s+(?!ال)[ء-ي]+\s+[ء-ي]+\s+و[ء-ي]+/g, message: "مثنى مضاف (عهدي فلان وفلان) ممنوع — قول «عهد فلان وفلان»", fields: ["title", "body"] },
  // Construct duals of a time word before two dates: «خلال شهري أكتوبر ونوفمبر»، «بين عامي 2017 و2023» (Lana story; 51 stories had it — INCIDENTS #1182)
  { code: "dual_noun", severity: "error", re: /(?<![ء-ي])[وفبل]?(?:ال)?(?:عامي\s+\d{4}\s+و\s*\d{4}|شهري\s+(?:يناير|فبراير|مارس|أبريل|إبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)\s+و(?:يناير|فبراير|مارس|أبريل|إبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر))(?![ء-ي])/g, message: "مثنى «عامي 2017 و2023 / شهري أكتوبر ونوفمبر» ممنوع — للمدة اكتب «من 2017 إلى 2023» أو «بين عام 2017 وعام 2023»، وللعامين بعينهما «عام 2017 وعام 2023» أو «شهر أكتوبر وشهر نوفمبر»", fields: ["title", "body"] },
  // «عرضي AEW Dynamite وAEW Collision»، «في حلقتي مسلسل Visionquest» (INCIDENTS #945)
  // «واجه روب فان دام عائقين … تمثلا في»، «لسببين»، «أمران أساسيان»، «خيارين» passed every dual check — the noun lists named
  // matches, titles and people, not reasons, things and options (RVD story; 13 published stories had them — INCIDENTS #1312).
  { code: "dual_noun", severity: "error", re: /(?<![ء-ي])(?:[وفبلك]|لل)?(?:ال)?(?:سبب(?:ين|ان)|أمر(?:ين|ان)|طلب(?:ين|ان)|علامت(?:ين|ان)|تجاريت(?:ين|ان)|خيار(?:ين|ان)|عائق(?:ين|ان)|مشكلت(?:ين|ان)|عقبت(?:ين|ان)|احتمال(?:ين|ان)|سيناريو(?:ين|هان)|طريق(?:ين|ان)|عبارت(?:ين|ان)|منشور(?:ين|ان)|تغريدت(?:ين|ان)|تهمت(?:ين|ان)|تهمتي(?=\s)|جنحت(?:ين|ان)|اتهام(?:ين|ان)|قضيت(?:ين|ان))(?![ء-ي])|(?<![ء-ي])[وف]?(?:تمثلا|تمثلتا|يتمثلان|تتمثلان)(?![ء-ي])/g, message: "مثنى (سببين/أمرين/خيارين/عائقين/تمثلا) ممنوع — اكتب «لأكثر من سبب: أولها…»، «أكثر من خيار»، «مشكلة مزدوجة: …» أو اذكر الشيئين باسميهما", fields: ["title", "body"] },
  // «تحت اسمي دابينا روز وميا يم»: two ring names as a dual (INCIDENTS #1222); «تحت اسمي الحقيقي» in a quote is "my name" and stays allowed.
  { code: "dual_noun", severity: "error", re: /(?<![ء-ي])تحت\s+اسمي(?![ء-ي])(?!\s+(?:الحقيقي|الأصلي|الخاص))/g, message: "اسم مثنى (تحت اسمي فلان وفلان) ممنوع — اكتب «باسم دابينا روز وباسم ميا يم»" },
  { code: "dual_noun", severity: "error", re: /(?<![ء-ي])[وفبل]?(?:عرضي(?=\s+[A-Za-z])|حلقتي(?=\s+(?:مسلسل|برنامج|بودكاست|فيلم)))/g, message: "اسم مثنى (عرضي WWE RAW وSmackDown / حلقتي مسلسل) ممنوع — «عرض X وY» أو «حلقات من مسلسل»", fields: ["title", "body"] },
  // «أحدهم … والآخر» pairs "one of them" with "the other" of TWO things — the dual «أحدهما» was lost («عقدين، أحدهم كمصارع والآخر…», Billy Gunn story, INCIDENTS #816)
  { code: "one_of_two", severity: "error", re: /(?<![ء-ي])أحدهم(?![ء-ي])[^.\n]{0,40}(?<![ء-ي])و?(?:الآخر|الأخر)(?![ء-ي])/g, message: "«أحدهم … والآخر» بتتقال عن اتنين (مثنى ممنوع) — قول «واحد … وواحد» أو «الأول … والتاني»", fields: ["body"] },
  // Dual pronoun «هما» on prepositions/nouns the lists above miss: «عند صعودهما الطائرة»، «فمر بالقرب منهما» (INCIDENTS #755)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?<!(?:واحد|واحدة|أحدهم|أحد|إحدى)\s)(?:منهما|لهما|بهما)|(?:صعود|دخول|خروج|وصول|عودة|لقاء|ضد|حول|أمام|وراء|خلف|بعد|قبل|بجانب|جانب)هما)(?![ء-ي])/g, message: "ضمير مثنى (منهما/لهما/بهما/صعودهما…) ممنوع — قول «منهم/لهم/بهم» أو كرر الاسم", fields: ["title", "body"] },
  // A dual noun with the dual pronoun «…يهما» and «الزميلان/زميلين»: «انضمام دومينيك إلى فريقيهما»، «ليتواجه الزميلان الجديدان»
  // (Penta & Je'Von story — INCIDENTS #1204). Every «-يهما» word is a dual (لقبيهما، عقديهما، والديهما، فيهما…).
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[ء-ي]{2,}يهما|(?:[وفبلك]|لل)?(?:ال)?زميل(?:ين|ان))(?![ء-ي])/g, message: "مثنى (فريقيهما/لقبيهما/الزميلان) ممنوع — قول «فريقهم/لقبهم/الزملاء» أو كرر الأسماء", fields: ["title", "body"] },
  // Dual verbs «حلا محل / حلتا / يوقعا / وقعا / يحلا» (Gabe Kidd story: «وهو حلا محلهم», INCIDENTS #1089)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:حلا|حلتا)(?=\s+(?:محل|مكان))|(?:ي|ت)?(?:وقع|حل|غاد|رحل|ترك|أخذ|اخذ|وضع)(?:ا|تا)(?=\s+(?:عقود|عقد|محل|مكان|مكانهم|بدل))|(?:ي|ت)وقعان)(?![ء-ي])/g, message: "فعل مثنى (حلا محل/يوقعا عقودا…) ممنوع — اجمع الفعل أو كرر الاسم", fields: ["title", "body"] },
  // Dual demonstratives and «إنهما/لأنهما» the lists above missed: «كان هذان الرجلان إشبينين… إنهما بمثابة عائلتي» (Big E story),
  // «لأنهما سمحا لنا», «هذين اللقبين» — found in 13 published stories (INCIDENTS #1141).
  // «مشيرا إلى أن اثنين من النجوم عرضا السفر جوا» (خبر Destination X، INCIDENTS #1309): a past verb in the dual right
  // after «اثنين من <noun>» — any verb, so the rule looks at the shape (a short word ending in «ا» after the count),
  // minus the adverbs that end the same way («اثنين من النجوم أيضا»). One hit in all published stories: this one.
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])[وف]?(?:اثنين|اثنان|اثنتين|اثنتان)\s+من\s+(?:ال)?[ء-ي]+\s+(?!(?:أيضا|معا|سويا|حاليا|سابقا|مؤخرا|رسميا|تقريبا|جدا|كثيرا|دائما|أبدا|غالبا|يوما|كذلك|هذا|هنا|كما|ربما|عندما|بينما|بعدما|حينما|ممن|إما|أما|لما|فقط|أخيرا|علنا|سرا|جميعا|سنويا|أسبوعيا|شهريا|يوميا|تماما|أولا|ثانيا|لاحقا|مجددا|سريعا|مبكرا|فعليا|عمليا|تدريجيا|خصيصا)(?![ء-ي]))(?![ء-ي]{1,5}وا(?![ء-ي]))[وف]?[ء-ي]{2,5}ا(?![ء-ي])/g, message: "فعل مثنى بعد «اثنين من…» («اثنين من النجوم عرضا») ممنوع — اجمع الفعل: «اثنين من النجوم عرضوا السفر…»", fields: ["title", "body"] },
  // «أنهما/بأنهما» and «العملاقين» passed it into 21 stories («أخبرها اثنان من الأطباء بأنهما من معجبيها»، «بين العملاقين أوسكار ولانس آرتشر», INCIDENTS #1263)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وفل]?(?:هذان|هاتان|هذين|هاتين)|[وف]?(?:إنهما|لأنهما|كأنهما|وكأنهما|لكنهما|أنهما|بأنهما)|(?:[وفبلك]|لل)?(?:ال)?عملاق(?:ين|ان)|(?:ال)?إشبين(?:ين|ان)|(?:ال)?رجلان)(?![ء-ي])/g, message: "صيغة مثنى (هذان/هذين/إنهما/لأنهما/الرجلان) ممنوعة — قول «هؤلاء/إنهم/لأنهم» أو كرر الاسمين", fields: ["title", "body"] },
  // Second-person dual pronouns and a dual vocative inside quotes: «مرحبا بكما في العالم يا طفلي الرائعين» (Nina Samuels twins story) — INCIDENTS #849
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:ب|ل|إل)(?:كما)|[وف]?(?:منكما|عليكما|عنكما|إليكما|معكما|أنتما|كلاكما|بينكما)|طفلي\s+ال[ء-ي]+ين)(?![ء-ي])/g, message: "ضمير مثنى للمخاطب (بكما/لكما/منكما…) أو نداء مثنى (طفلي الرائعين) ممنوع — قول «بكم/لكم/منكم» أو «صغاري»", fields: ["title", "body"] },
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:ال)?(?:أخيرتين|أولتين|سابقتين|جديدتين|مقبلتين|ماضيتين|ثانيتين|قادمتين)(?![ء-ي])/g, message: "صفة مثنى مؤنث (الأخيرتين/الأولتين/السابقتين…) ممنوعة — اكتب «ختام» أو «آخر الجولات» بدون مثنى (INCIDENTS #850)", fields: ["title", "body"] },
  // Dual verb «يتحديان/يتنافسان على…» and dual noun «كمالكين/كشريكين» (INCIDENTS #858)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:ي|ت)(?:تحد|ضم|رشح|تصدر|ستقبل|تقدم|عود|خوض|ستضيف|ستهدف|سعي|لعب)ي?ان(?![ء-ي])|(?<![ء-ي])ك(?:مالك|شريك)(?:ين|ان)(?![ء-ي])/g, message: "فعل أو اسم مثنى (يتحديان/كمالكين/كشريكين…) ممنوع — اكتب «ضد» أو «يواجه» أو اذكر الاسمين بفعل جمع", fields: ["title", "body"] },
  // Duals the lists above missed: «يساعدان دانهاوزن»، «حضور ضيفين مميزين … وهما بابا شانغو وذا بوغيمان» (INCIDENTS #942)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:ي|ت|سي|ست|لي|لت)(?:ساعد|حاول|نقذ|ستعين|ستضيف|حمل|هرب|رتبط)ان|ضيف(?:ين|ان)|وهما)(?![ء-ي])/g, message: "صيغة مثنى (يساعدان/ضيفين/وهما…) ممنوعة — اكتب فعل جمع (يساعدون، وهم) أو «ضيوفا» أو أعد صياغة الجملة", fields: ["title", "body"] },
  // Dual verbs in the «ليهزما / ويتوجا» shape the lists above miss — «تحالف مع كيفن أوينز ليهزما فريق ذا أوسوز ويتوجا ببطولة WWE للفرق» (INCIDENTS #862)
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:ل|لي|كي|في)?|س)?(?:يهزم|تهزم|يفوز|تفوز|يحقق|تحقق|يتوج|تتوج|يعود|تعود|يشارك|تشارك|يدافع|تدافع|ينتصر|تنتصر|يخسر|تخسر|يتغلب|تتغلب|يلتقي|تلتقي|يتواجه|تتواجه)ا(?![ء-ي])/g, message: "فعل مثنى (ليهزما/ويتوجا/يفوزا…) ممنوع — اجمع الفعل (هزم، توج، فازوا) أو كرر الاسم", fields: ["title", "body"] },
  // INCIDENTS #1241: «طوله ووزنه جعلا نجوم WWE يظهرون أصغر» and the headline «League of Legends والمصارعة متشابهتان» went live.
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:ال)?متشابه(?:تان|تين|ان|ين)|[وف]?جعلا(?=\s)|[وف]?جعلتا)(?![ء-ي])/g, message: "صيغة مثنى (جعلا/متشابهتان) ممنوعة — «X وY جعلت…» أو «X تشبه Y»", fields: ["title", "body"] },
  // «استغل نيك واين انتصاريه على كريس جيريكو» and «اللقب الذي خسراه سابقا» went live (26 November, INCIDENTS #1548):
  // a dual noun or a dual past verb with a pronoun glued to it — the lists above only knew the bare forms.
  { code: "dual_form", severity: "error", re: /(?<![ء-ي])(?:[وفبل]?(?:انتصاري|فوزي|هزيمتي|خسارتي|نزالي|لقبي|مواجهتي|عرضي)(?:ه|ها|هم)|[وف]?(?:خسرا|هزما|حققا|ربحا|انتزعا|استعادا|حملا|فقدا)(?:ه|ها|هم))(?![ء-ي])/g, message: "مثنى متصل بضمير (انتصاريه/خسراه/لقبيهم) ممنوع — «فوزه مرتين»، «الذي خسروه/خسرته»", fields: ["title", "body"] },
  // «تخلي» (the verbal noun of تخلّى) takes «عن»: «قبل تخلي قناعه» is a broken sentence (INCIDENTS #862)
  // Only the broken shape «تخلي + noun with a possessive pronoun» («قبل تخلي قناعه»): «التخلي وإلغاء» and «التخلي تماما عن» are correct
  { code: "tarakki_without_an", severity: "error", re: /(?<![ء-ي])(?:ال)?تخلي\s+(?!عن)[ء-ي]{2,}(?:ه|ها|هم|هن)(?![ء-ي])/g, message: "«تخلي» لازم يتبعها «عن» — اكتب «التخلي عن …» أو «قبل أن يتخلى عن …»", fields: ["title", "body"] },
  // Feminine-plural verb glued to «كن» — «يقدمكن» for «يقدمن» (INCIDENTS #422)
  { code: "fem_plural_kn", severity: "error", re: /(?<![ء-ي])[يت](?:قدم|شارك|ظهر|حقق|واجه|قدّم|عمل|لعب|فز|خسر)كن(?![ء-ي])/g, message: "فعل جمع المؤنث غلط («يقدمكن» الصح «يقدمن»)", fields: ["title", "body"] },
  // «فالي» is a name («جامعة يوتا فالي» = Utah Valley, flagged 2026-10-28), so only «الي/والي» count
  { code: "missing_hamza", severity: "error", re: /(?<![\u0621-\u064A])(?:[وف]?الى|و?الي)(?![\u0621-\u064A])/g, message: "«الى/الي» بلا همزة — «إلى» (حرف الجر) أو «إليّ» حسب المعنى (حصل: «للوصول الي» والمقصود «إليّ»)", fields: ["title", "body"] },
  // A draft that dropped hamzas everywhere («انها»، «اشار إلى ان»، «اطلق»…) is a bad
  // Gemini output, not a few typos — the counted check below blocks it (INCIDENTS #64).
  // An all-caps English film/book title half-transliterated — «بعنوان I FOUGHT جون موكسلي» for «I FOUGHT JON MOXLEY» (INCIDENTS #339)
  { code: "mixed_caps_title", severity: "error", re: /(?<![A-Za-z])(?!(?:WWE|AEW|NXT|TNA|NJPW|ROH|AAA|CMLL|NWA|UFC|MLW|GCW|DX)\b)[A-Z]{2,}(?:\s+[A-Z]{2,})*\s+(?=[ء-ي]+\s+[ء-ي]+)(?<=(?:بعنوان|اسم|عنوان)\s+[A-Z\s]+)/g, message: "عنوان إنجليزي كله كابيتال واسم عربي ملزوق فيه (حصل: «بعنوان I FOUGHT جون موكسلي») — اكتب العنوان كامل زي المصدر بين «»", fields: ["title", "body"] },
  // One speaker, two genders in the same sentence — «مشيرا إلى … موضحة أنه» about Kevin Owens (INCIDENTS #345)
  // Only a «حال» followed by أن/إلى/على…: «معلومات مؤكدة حول» is an adjective, not the speaker.
  { code: "mixed_haal_gender", severity: "error", re: /(?<![ء-ي])(?:مشيرا|مؤكدا|موضحا|مضيفا|معربا|لافتا|منتقدا|معتبرا)(?=\s+(?:أن|إن|إلى|على|عن|بأن|لأن)[ء-ي]{0,3}(?![ء-ي]))[^.؟!\n]{0,200}?(?<![ء-ي])(?:مشيرة|مؤكدة|موضحة|مضيفة|معربة|لافتة|منتقدة|معتبرة)(?=\s+(?:أن|إن|إلى|على|عن|بأن|لأن)[ء-ي]{0,3}(?![ء-ي]))|(?<![ء-ي])(?:مشيرة|مؤكدة|موضحة|مضيفة|معربة|لافتة|منتقدة|معتبرة)(?=\s+(?:أن|إن|إلى|على|عن|بأن|لأن)[ء-ي]{0,3}(?![ء-ي]))[^.؟!\n]{0,200}?(?<![ء-ي])(?:مشيرا|مؤكدا|موضحا|مضيفا|معربا|لافتا|منتقدا|معتبرا)(?=\s+(?:أن|إن|إلى|على|عن|بأن|لأن)[ء-ي]{0,3}(?![ء-ي]))/g, message: "حال مذكر ومؤنث لنفس المتكلم في جملة واحدة (حصل: «مشيرا إلى… موضحة أنه» عن كيفن أوينز) — وحّد التذكير أو التأنيث حسب المتكلم", fields: ["body"] },
  // A masculine verb and a feminine «لصالحها» for the same winner — «واستطاع إي كي بروسبر حسم المواجهة لصالحها»،
  // «ونجح الثنائي … لصالحها»، «وتمكن فريق … لصالحها» (INCIDENTS #1150). Same clause only (no comma or full stop between).
  { code: "mixed_verb_gender", severity: "error", re: /(?<![ء-ي])(?:[وف]?(?:استطاع|تمكن|نجح))\s+[^.؟!،\n]{0,80}?(?<![ء-ي])لصالحها(?![ء-ي])|(?<![ء-ي])(?:[وف]?(?:استطاعت|تمكنت|نجحت))\s+[^.؟!،\n]{0,80}?(?<![ء-ي])لصالحه(?![ء-ي])/g, message: "فعل مذكر و«لصالحها» (أو فعل مؤنث و«لصالحه») لنفس الفائز — المصارع «لصالحه»، المصارعة «لصالحها»، الفريق «لصالحه»، المجموعة «لصالحهم»", fields: ["body"] },
  // An old event glued as the date of today's words — «ومنذ رحيل بانك إلى WWE في عام 2023، أكد كينغستون» for an interview of this week (INCIDENTS #1871)
  { code: "since_event_said", severity: "error", re: /(?<![ء-ي])و?منذ (?:رحيل|مغادرة|انتقال|خروج|انضمام|عودة)[^،.؟!\n]{2,80}، (?:أكد|أوضح|قال|صرح|أضاف|ذكر)ت?(?![ء-ي])/g, message: "«منذ [حدث قديم]، أكد…» معناها إن الكلام اتقال من وقتها — اكتب الحدث في جملة لوحده، وبعدها كلام الضيف في جملة تانية", fields: ["body"] },
  { code: "double_punct", severity: "warning", re: /[،,]\s*[،,.]|:\s*:|؟\s*؟/g, message: "علامات ترقيم مكررة", fields: ["title", "body"] },
  // A federation written in Arabic letters although the style guide names it in English («اتحاد رينغ أوف هونر»)
  // …and any other federation the glossary used to spell in Arabic letters (Dragon Gate, RevPro, Stardom — round 2026-10-27)
  { code: "federation_arabic_name", severity: "error", re: /(?<![ء-ي])(?:(?:رينغ|رينج) أوف هونر(?: \(ROH\))?|دراغون غيت|ريف برو|ستاردوم|ميجر ليج ريسلينج|جيم تشينجر ريسلينج|سيلف ميد برو|نتائج نزاعات)/g, message: "أسماء الاتحادات بالإنجليزي دايمًا: ROH / Dragon Gate / RevPro / Stardom مش بالعربي (style-guide §3)", fields: ["title", "body", "tags"] },
  // «Gabe» in the source with no surname is Gabe Sapolsky (the WWE ID program), never Gabe Kidd the NJPW wrestler:
  // the writer took the surname from the glossary (Monica Monroe story, live 2026-10-27)
  // «being pushed in ROH» is not «الحصول على دفعات» (payments): the wrestler wants a bigger role (AEW story, 2026-10-27)
  { code: "push_as_payments", severity: "error", re: /الحصول على دفعات(?= (?:في|على) عروض)/g, message: "«being pushed» مش «دفعات» (payments) — اكتب «الحصول على دور أكبر» أو «الدور الأقوى»", fields: ["title", "body"] },
  // «rather than appearing on Dynamite» became «…دور أكبر في عروض ROH على الظهور في …»: «على» here joins nothing
  // (AEW story, round 2026-10-27). The rewrite goes back to the source sentence: «بدلا من الظهور».
  { code: "role_on_appearing", severity: "error", re: /دور أكبر[^.؟!\n]{0,40}?\sعلى (?:ال)?ظهور/g, message: "«preferring to be pushed in ROH rather than appearing on …» = «… بدلا من الظهور في …» مش «… على الظهور»", fields: ["title", "body"] },
  // style-guide §2: a wrestling show is «عرض», never «مهرجان» — only the wrestling forms, so a film festival stays
  { code: "banned_word_festival", severity: "error", re: /(?<![ء-ي])(?:بمهرجان|لمهرجان|مهرجانها|مهرجانه|مهرجانهم)(?![ء-ي])|(?<![ء-ي])مهرجان\s+(?=[A-Za-z])|(?<![ء-ي])المهرجان\s+(?=[A-Za-z])/g, message: "دليل الأسلوب §2: اسم العرض «عرض» مش «مهرجان» — «في عرض Heatwave» مش «في مهرجان Heatwave»", fields: ["title", "body"] },
];

const TRANSLITERATED_SHOWS = /(?:سماك\s*داون|(?:داينامايت|ديناميت|داينمايت)(?!\s*كيد)|كوليجن|(?<!«)رامبيج(?!»|\s*جاكسون)|إمباكت|(?<![ء-ي])راو(?![ء-ي])|(?<![ء-ي])الرو(?![ء-ي])|[إا]ن\s*[إا]كس\s*تي|[إا]يفولف)/g;

/** A tag must name a person, team, show, federation or topic — never a date ("تاريخ 24 سبتمبر 2026", seen live). */
export function isJunkTag(tag: string): boolean {
  const t = (tag || "").trim();
  // A one-word generic tag (a medium, «independent») names no one and no show (INCIDENTS #169)
  return !t || /^تاريخ(?:\s|$)/.test(t) || /^\d+$/.test(t) || /^(?:pro[ -])?wrestling$/i.test(t) || /^(?:تلفزيون|التلفزيون|اندبندنت|إندبندنت|مستقل|المستقلة|رياضة|مصارعة|المصارعة|الرجل|رجل|المرأة|البطل|البطلة)$/.test(t)
    // «تحديد المنافس الأول» is a match stipulation with no title named (MJF ladder story, INCIDENTS #1840)
    || /^(?:نزال\s+)?(?:ل)?تحديد\s+(?:المنافس|المنافسة)(?:\s+(?:الأول|الأولى|القادم|القادمة))?$/.test(t)
    // INDIE is the site's own section, not a promotion: «اتحاد INDIE» names nobody (INCIDENTS #194)
    || /^اتحاد\s+INDIE$/i.test(t)
    // «تيم عرض TNA iMPACT» (Destination X travel story, INCIDENTS #1286): «تيم/فريق» glued to «عرض» names no team and no show
    || /(?:^|\s)(?:تيم|فريق)\s+عرض(?:\s|$)/.test(t)
    || /(?:يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)\s+\d{4}/.test(t);
}

/** A tag that is really a sentence: a comma-joined list, or a 4+ word phrase
 *  lifted straight out of the headline ("توني خان يتحدث عن اندماج باراماونت وWBD"). */
export function isHeadlineTag(tag: string, title: string): boolean {
  const t = (tag || "").trim();
  if (/[،,]/.test(t)) return true;
  return t.split(/\s+/).length >= 4 && (title || "").includes(t);
}

const SHOW_WEEKDAY: [RegExp, number][] = [[/WWE RAW/i, 1], [/WWE NXT/i, 2], [/AEW Dynamite/i, 3], [/TNA iMPACT/i, 4], [/WWE SmackDown/i, 5], [/AEW Collision/i, 6]];
const AR_UNITS = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع"];
function arabicDay(word: string): number | null {
  const w = word.trim();
  if (/^\d{1,2}$/.test(w)) return Number(w);
  if (w === "العاشر") return 10;
  if (w === "الحادي عشر") return 11;
  if (w === "الثاني عشر") return 12;
  if (w === "العشرين") return 20;
  if (w === "الثلاثين") return 30;
  const teen = AR_UNITS.indexOf(w.replace(/ عشر$/, ""));
  if (/ عشر$/.test(w) && teen >= 3) return 10 + teen;
  const m = w.match(/^(\S+) و(العشرين|الثلاثين)$/);
  if (m) { const u = m[1] === "الحادي" ? 1 : AR_UNITS.indexOf(m[1]); if (u > 0) return (m[2] === "العشرين" ? 20 : 30) + u; }
  const u = AR_UNITS.indexOf(w);
  return u > 0 ? u : null;
}
const AR_WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
/** The year a date written without one means: the closest to today. In December «السبت 10 أبريل» is next April — judged in
 *  the current year, every WrestleMania 43 story was refused for a right weekday (INCIDENTS #1671). */
function nearestYear(month: number, day: number, now: Date): number {
  const y = now.getUTCFullYear(), away = (yr: number) => Math.abs(Date.UTC(yr, month, day) - now.getTime());
  return [y, y - 1, y + 1].reduce((best, yr) => (away(yr) < away(best) ? yr : best));
}
/** «الثلاثاء الثلاثين من سبتمبر» when the 30th was a Wednesday (INCIDENTS #198): the excerpt, else null. */
export function weekdayNotOnDate(text: string, year?: number, now = new Date()): string | null {
  const re = new RegExp(`(${AR_WEEKDAYS.join("|")})،?\\s+(?:الموافق\\s+)?(\\d{1,2}|ال[\\u0600-\\u06FF]+(?: (?!من )و?[\\u0600-\\u06FF]+)?)\\s+(?:من\\s+)?(${AR_MONTHS.join("|")})(?:\\s+(\\d{4}))?`, "g");
  for (const m of text.matchAll(re)) {
    const day = arabicDay(m[2]), month = AR_MONTHS.indexOf(m[3]);
    if (!day || day > 31 || month < 0) continue;
    const yr = m[4] ? +m[4] : year ?? nearestYear(month, day, now);
    if (new Date(Date.UTC(yr, month, day)).getUTCDay() !== AR_WEEKDAYS.indexOf(m[1])) return m[0];
  }
  return null;
}
const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** «عيد الميلاد يوم الأربعاء» when the source says «Christmas is coming on Friday» and names no Wednesday (Nia Jax vs. Tatum
 *  Paxley, INCIDENTS #1794). Only a bare weekday: one followed by its date is weekdayNotOnDate's. The excerpt, else null. */
export function weekdayNotInSource(text: string, sourceText: string): string | null {
  const src = String(sourceText || "");
  const named = EN_WEEKDAYS.filter(d => new RegExp(`\\b${d}`, "i").test(src));
  if (!named.length) return null;
  const re = new RegExp(`(?<![ء-ي])(?:يوم|ليلة|مساء)\\s+(${AR_WEEKDAYS.join("|")})(?![ء-ي])(?!،?\\s+(?:الموافق\\s+)?(?:\\d|ال[ء-ي]+(?: [ء-ي]+)? (?:من )?(?:${AR_MONTHS.join("|")})))`, "g");
  for (const m of String(text || "").matchAll(re)) {
    if (!named.includes(EN_WEEKDAYS[AR_WEEKDAYS.indexOf(m[1])])) return m[0];
  }
  return null;
}
/** Nights a weekly show really aired on another day: the check called these right dates wrong and the copy editor «repaired» them (INCIDENTS #1990). */
const MOVED_SHOWS: [RegExp, string][] = [[/NXT/i, "2026-11-4"], [/Dynamite/i, "2027-1-1"]];
/** The excerpt when a weekly show is dated to a day it doesn't air on (this year), else null. */
export function showOnWrongWeekday(text: string, year?: number, now = new Date()): string | null {
  const re = new RegExp(`(WWE RAW|WWE NXT|AEW Dynamite|TNA iMPACT|WWE SmackDown|AEW Collision)[^.،\\n]{0,40}?(?:يوم|مساء|ليلة|صباح) (\\d{1,2}|ال[\\u0600-\\u06FF]+(?: و?[\\u0600-\\u06FF]+)?) (?:من )?(${AR_MONTHS.join("|")})(?: (20\\d\\d))?`, "gi");
  for (const m of text.matchAll(re)) {
    const day = arabicDay(m[2]);
    const month = AR_MONTHS.indexOf(m[3]);
    // «18 يناير 2027» is judged in 2027; with no year, the closest one
    const yr = m[4] ? Number(m[4]) : year ?? nearestYear(Math.max(month, 0), day || 1, now);
    const want = SHOW_WEEKDAY.find(([r]) => r.test(m[1]))?.[1];
    if (!day || day > 31 || month < 0 || want === undefined) continue;
    if (/Live|المحلي|الحي|جولة|house|غير (?:ال)?متلفز/i.test(m[0])) continue; // house shows run any night
    if (MOVED_SHOWS.some(([r, d]) => r.test(m[1]) && d === `${yr}-${month + 1}-${day}`)) continue;
    const actual = new Date(Date.UTC(yr, month, day)).getUTCDay();
    // «عرض AEW Dynamite وAEW Collision … يوم 16 ديسمبر»: one joint night, dated by the first show's day (INCIDENTS #1738)
    const joint = text.slice(0, m.index).match(/(WWE RAW|WWE NXT|AEW Dynamite|TNA iMPACT|WWE SmackDown|AEW Collision)\s+(?:و|&|and)\s*(?:عرض\s+)?$/i);
    if (joint && SHOW_WEEKDAY.find(([r]) => r.test(joint[1]))?.[1] === actual) continue;
    // «سجل اتحاد WWE عرض WWE NXT يوم 16 ديسمبر»: a taping runs on any day (NXT spoilers of 22 and 29 December, INCIDENTS #1748)
    const sentence = text.slice(0, m.index! + m[0].length).split(/[.\n]/).pop() || "";
    if (/(?<![ء-ي])(?:[وفبل]?(?:ال)?تسجيل(?:ات)?|[وف]?(?:سجل|سجلت|يسجل|تسجل|سيسجل|صور)|[وف]?(?:ال)?مسجلة?)(?![ء-ي])/.test(sentence)) continue;
    if (actual !== want) return m[0];
  }
  return null;
}

/**
 * Codes that stop a story from being published after the copy editor has had its go (processPost in fightful-watcher.ts).
 * dual_noun / dual_form joined them in INCIDENTS #471: ~4% of stories reached the site with «نزالين» / «حققا» / «أنهما»
 * although the style guide bans the dual. english_title_name is not blocking: «Championship» is also part of tournament names.
 */
export const BLOCKING_QA_CODES = ["speaker_missing", "glued_result_names", "title_watch_info_missing", "vague_title_subject", "intro_main_event_not_last", "title_promo_uncovered", "wrong_current_month", "title_verbal_noun_passive", "duplicate_match", "curse_as_manner", "unnamed_person_title", "wrong_team_members", "verb_missing_object", "repeated_win_clause", "dangling_headquarters", "repeated_phrase", "betting_promo", "title_no_result", "invented_winner", "adverb_without_alef", "title_not_arabic", "english_quote", "english_caption_line", "artifact", "foreign_script", "hamza_dropped", "ai_leak", "editor_note", "body_too_short", "mangled_date", "vague_result", "draw_as_winner", "dq_as_no_result", "fem_win_masc_purpose", "broken_word", "fem_plural_kn", "glued_latin_arabic", "detached_prefix", "glued_prefix_quote", "number_word_digits", "dropped_alef", "mixed_script_word", "tatweel_before_arabic", "dual_noun", "dual_form", "dangling_speech", "stray_heading", "show_wrong_day", "weekday_mismatch", "show_feminine_adjective", "punt_kick_wording", "singles_label_team_winner", "singles_label_multi_body", "team_size_label", "glued_arabic_words", "arabic_wrestling_name", "federation_mismatch", "winner_mismatch", "verbless_opening", "lowercase_latin_fragment", "lowercase_latin_phrase", "orphan_in_favor", "inconsistent_name", "spanish_article_mixed", "title_cut_word", "scrubbed_source_garbage", "verb_after_yudhkar", "title_date_not_in_body", "title_period_mismatch", "same_title_published", "truncated_word", "tarakki_without_an", "broken_attribution", "scrubbed_reporter_interviewer", "wrong_gabe", "federation_arabic_name", "push_as_payments", "attention_verb", "role_on_appearing", "banned_word_festival", "title_missing_preposition", "hidden_stipulation_title", "hidden_match_title", "federation_as_championship", "half_english_name", "tripled_letter", "crowned_new_belt", "title_champions_no_name", "pair_singular_verb", "title_vague_topic", "dont_expect_literal", "invisible_char", "empty_parens", "repeated_backstage", "period_vs_itself", "winner_not_in_match", "doubled_show_word", "arabic_possessive_s", "unbalanced_quotes", "ddp_surname", "mixed_verb_gender", "indefinite_noun_definite_adjective", "stuttered_word", "doubled_first_letter", "played_against", "draw_trophy", "redundant_soon", "forbidden_door_arabic", "dangling_scheduled", "team_faces_show", "title_name_not_in_body", "hype_closing", "reader_link_claim", "source_self_promo", "vague_finish", "move_as_beating", "doubled_alef", "names_without_waw", "program_around_clock", "ultimate_x_as_tag", "masc_verb_woman", "waw_after_ma_clause", "result_missing_loser", "scrubbed_reporter_gender", "scrubbed_reporter_appearance", "impossible_letter_pair", "title_repeated_verb", "clipped_surname", "garbled_surname", "match_without_text", "narration_in_quote", "title_unquoted_chant", "tanween_fa", "rhodes_spelling", "stuttered_ending", "stray_latin_letter", "viewership_direction_mixed", "new_champions_count", "repeated_fact_sentence", ];
/** Blocking codes that are one-off Gemini glitches: a fresh translation on the next run usually comes out clean. */
export const RETRYABLE_QA_CODES = ["speaker_missing", "verbless_opening", "glued_prefix_quote", "new_champions_count", "glued_result_names", "title_watch_info_missing", "vague_title_subject", "title_promo_uncovered", "wrong_current_month", "title_verbal_noun_passive", "duplicate_match", "curse_as_manner", "unnamed_person_title", "wrong_team_members", "verb_missing_object", "repeated_win_clause", "dangling_headquarters", "repeated_phrase", "artifact", "title_no_result", "invented_winner", "adverb_without_alef", "foreign_script", "hamza_dropped", "ai_leak", "editor_note", "vague_result", "results_without_winners", "fem_win_masc_purpose", "english_quote", "english_caption_line", "mixed_script_word", "name_not_in_source", "main_wrestler_missing", "spanish_article_mixed", "orphan_in_favor", "dual_noun", "dual_form", "dangling_speech", "stray_heading", "show_wrong_day", "weekday_mismatch", "show_feminine_adjective", "punt_kick_wording", "singles_label_team_winner", "singles_label_multi_body", "team_size_label", "arabic_wrestling_name", "federation_mismatch", "winner_mismatch", "title_cut_word", "scrubbed_source_garbage", "verb_after_yudhkar", "title_date_not_in_body", "title_period_mismatch", "truncated_word", "tarakki_without_an", "broken_attribution", "scrubbed_reporter_interviewer", "wrong_gabe", "federation_arabic_name", "push_as_payments", "attention_verb", "role_on_appearing", "banned_word_festival", "title_missing_preposition", "hidden_stipulation_title", "hidden_match_title", "federation_as_championship", "half_english_name", "tripled_letter", "crowned_new_belt", "title_champions_no_name", "pair_singular_verb", "title_vague_topic", "dont_expect_literal", "repeated_backstage", "period_vs_itself", "winner_not_in_match", "doubled_show_word", "arabic_possessive_s", "unbalanced_quotes", "mixed_verb_gender", "indefinite_noun_definite_adjective", "stuttered_word", "doubled_first_letter", "redundant_soon", "forbidden_door_arabic", "dangling_scheduled", "team_faces_show", "title_name_not_in_body", "hype_closing", "reader_link_claim", "source_self_promo", "vague_finish", "move_as_beating", "doubled_alef", "names_without_waw", "masc_verb_woman", "waw_after_ma_clause", "result_missing_loser", "scrubbed_reporter_gender", "scrubbed_reporter_appearance", "impossible_letter_pair", "title_repeated_verb", "clipped_surname", "garbled_surname", "match_without_text", "narration_in_quote", "title_unquoted_chant", "tanween_fa", "rhodes_spelling", "stuttered_ending", "stray_latin_letter", "repeated_fact_sentence", ];


/** Winners («🏆 **الفائز:** …») whose name isn't in the text of their own match block. */
export function winnersNotInMatch(body: string): string[] {
  const out: string[] = [];
  const norm = (x: string) => x.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  let block = "";
  for (const line of body.split("\n")) {
    const w = line.match(/^\s*🏆\s*\*\*\s*(?:الفائز|الفائزة|الفائزان|الفائزتان|الفائزون|الفائزات)\s*:?\s*\*\*\s*:?\s*(.+)$/);
    if (!w) {
      if (/^\s*\*\*[^*]+\*\*\s*$/.test(line)) block = ""; // a new match heading
      else block += " " + line;
      continue;
    }
    const name = w[1].replace(/\([^)]*\)/g, " ").replace(/\*/g, "").trim();
    if (!name || !block.trim()) { block = ""; continue; }
    // Names left out: «حسمتها النتيجة لصالح المنتصرة»
    if (/لصالح\s+(?:المنتصر|الفائز)|حسمتها النتيجة|بين الطرفين حسم/.test(block)) { out.push(name); block = ""; continue; }
    // Another winner in the text: «تفوق آلان على…» above «الفائزة: شانتل جوردان»
    const skip = /^(?:فريق|الثنائي|الثلاثي|الفريق|ثنائي|ثلاثي|ذا|بطل|بطلة|البطل|البطلة|المصارع|المصارعة|النجم|النجمة|كل|من)$/;
    const first = (x: string) => norm((x.split(/\s+/).find(y => y.length > 1 && !skip.test(y)) || "").replace(/[،,.]/g, ""));
    const said = block.match(/(?:^|\s)(?:تفوق|تفوقت|تغلب|تغلبت|فاز|فازت|هزم|هزمت)\s+(?:فريق\s+|الثنائي\s+|الثلاثي\s+)?([\u0600-\u06FF][^،.]{1,40}?)\s+على\s/);
    const k = first(name), sk = said ? first(said[1]) : "";
    // A singles finish told with «نجحت بايلي في … وتثبيتها لخطف الفوز» above «🏆 الفائزة: ستيفاني فاكير» —
    // the text gives the win to the other wrestler (WWE RAW 14/12/2026, INCIDENTS #1655). Singles only: in a
    // tag match the one who pins is a partner of the winning team.
    if (k && /^\s*🏆\s*\*\*\s*(?:الفائز|الفائزة)\s*:/.test(line)) {
      const finishes = [...block.matchAll(/(?<![؀-ۿ])(?<!(?:لم|كاد|كادت|حاول|حاولت|أن)\s)(?:و|ف)?(?:نجح|نجحت|تمكن|تمكنت|استطاع|استطاعت)\s+([؀-ۿ][؀-ۿ ]{1,30}?)\s+(?:في|من)\s+[^.!؟\n]{0,90}?(?:الفوز|الانتصار|تثبيت|إخضاع)/g)];
      const fin = finishes.length ? first(finishes[finishes.length - 1][1]) : "";
      if (fin && fin !== k && !/^(?:منافس|خصم|ال)/.test(fin) && norm(block).includes(fin) && !norm(w[1]).includes(fin)) { out.push(name); block = ""; continue; }
    }
    if (k && sk && k !== sk && !norm(block).includes(k)) out.push(name);
    // The winner line names the LOSER: «فاز فريق بيرسيفوني وبريت بيكر على فريق داني لونا وهايان» above
    // «🏆 الفائز: داني لونا وهايان» (AEW Dynamite/Collision 14/10)
    else if (k && sk && k !== sk) {
      const lost = block.match(/\sعلى\s+(?:فريق\s+|الثنائي\s+|الثلاثي\s+)?([\u0600-\u06FF][^،.]{1,40})/);
      if (lost && first(lost[1]) === k) out.push(name);
    }
    block = "";
  }
  return out;
}
/** «… فليتشر … سيتعاون مع كايل فليتشر»: a sentence where the partner after «يتعاون/يتحالف مع» carries the surname that already
 *  appeared earlier in the same sentence — the source repeated the same name for both partners. Returns the excerpt, or null. */
export function selfPartnered(text: string): string | null {
  for (const sentence of stripNonProse(String(text)).split(/(?<=[.!؟?\n])/)) {
    const m = new RegExp(`(?<![${AR}])(?:و|ف)?(?:س)?[يت](?:تعاون|تحالف|تحد|شارك|تشارك)\\s+مع\\s+([${AR}]+\\s+[${AR}]+)`).exec(sentence);
    if (!m) continue;
    // a relative shares the surname legitimately: «يتحد مع شقيقه رايان نيميث»
    if (/^(?:شقيق|أخي|اخي|أخيه|اخيه|ابن|والد|زوج|عم|خال|قريب|إخوة|اخوة)/.test(m[1].trim())) continue;
    const last = m[1].trim().split(/\s+/).pop()!.replace(/^ال/, "");
    if (last.length < 4 || /^(?:فريق|اتحاد|بطولة|عرض|نزال|مباراة|منافس|لاعب|مصارع|الثنائي|الثلاثي)/.test(last)) continue;
    const before = sentence.slice(0, m.index);
    if (new RegExp(`(?<![${AR}])(?:[وفبلك]|ال)?${last}(?![${AR}])`).test(before)) return sentence.slice(Math.max(0, m.index - 20), m.index + m[0].length).trim();
  }
  return null;
}

/**
 * A match with no winner is not a «🏆 الفائز:» line. «🏆 الفائز: انتهى النزال بلا نتيجة» / «تعادل» /
 * «لم يُعلن» read as a nonsense winner (INCIDENTS #635: ROH TV 15/10 — and 16 more results stories).
 * Rewrites such a line to «🤝 **النتيجة:** …». A real winner line is left alone.
 */
// «ولم يتم الإعلان عن نتيجة النزال» (NXT 27/10, INCIDENTS #910): a leading «و» hid it
export const NO_WINNER_VALUE = /^(?:و\s*)?(?:انتهى|انتهت|انتهاء|لا\s+يوجد|لا\s+فائز|بلا\s|بدون\s|دون\s+(?:نتيجة|فائز)|لم\s|تعادل|التعادل|غير\s+(?:محدد|معروف|معلن)|النزال\s+(?:انتهى|انتهت|بلا))/;
export function noWinnerLines(body: string): string {
  return String(body || "").replace(/^([ \t]*(?:[*-][ \t]+)?)🏆[ \t]*\*{0,2}[ \t]*الفائز(?:ة|ان|تان|ون|ات)?[ \t]*:?[ \t]*\*{0,2}[ \t]*:?[ \t]*([^\n]+)$/gm, (all, lead, value) => {
    const v = String(value).trim();
    if (!NO_WINNER_VALUE.test(v)) return all;
    let out = v.replace(/^و\s*(?=[ء-ي])/, "").replace(/^لا\s+يوجد(?:\s+فائز)?\s*/, "").replace(/^\(\s*([^)]*?)\s*\)\s*$/, "$1").trim();
    if (/^(?:لم\s+يُ?عل[نم]|لم\s+يتم|غير\s+(?:محدد|معروف|معلن))/.test(out)) out = "لم تُعلن النتيجة";
    out = out.replace(/\s*\/\s*غير\s+محدد$/, "").replace(/^لم\s+يُ?حدد(?![ء-ي])/, "لم تحدد النتيجة");
    if (!out) out = "بدون فائز";
    return `${lead}🤝 **النتيجة:** ${out}`;
  });
}


/** «…للمرة الرابعة في مسيرته. 🏆 الفائز: ام جيه اف. وكشف ماك أفي…»: the copy editor put a results report's winner line in
 *  the middle of a news paragraph (INCIDENTS #1814). A winner line stands on a line of its own; one that follows a finished
 *  sentence on the same line, in a story with no real winner line, only repeats what the sentence said, so it goes. */
/** In a report with match headings the same line is the result itself: «فاز إيس أوستن على ماندرز. 🏆 الفائز: إيس أوستن» under every
 *  match lost all seven winners here, and ROH TV of 24 December was refused as «بلا أي نتيجة» (INCIDENTS #1866). There it moves to its own line. */
export function dropInlineWinner(body: string): string {
  const text = String(body || "");
  if (/^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*$/m.test(text))
    return text.replace(/(?<=[^\s*-])[ \t]+🏆[ \t]*\*{0,2}[ \t]*(الفائز(?:ة|ان|تان|ون|ات)?)[ \t]*(?::[ \t]*\*{0,2}|\*{2}[ \t]*:)[ \t]*(?=\S)/g, "\n\n🏆 **$1:** ");
  if (/^[ \t]*(?:[*-][ \t]+)?🏆/m.test(text)) return text;
  return text.replace(/(?<=[.!؟»"])[ \t]+🏆[ \t]*\*{0,2}[ \t]*الفائز(?:ة|ان|تان|ون|ات)?[ \t]*:[ \t]*\*{0,2}[ \t]*[^\n.]{2,80}(?:\.|(?=\n|$))/g, "");
}

/** A headline that joins a presence word to a show name with no preposition:
 *  «حضور مسؤولي وارنر براذرز عرض AEW Dynamite» instead of «… في عرض AEW Dynamite»
 *  (Tony Khan story, round 2026-10-28). «حضور عرض الرو» and «حضور جماهيري في عرض الرو» are fine. */
/** «أبطال AEW العالمي للفرق: توني خان لا ينال ما يكفي من الثناء»: the speaker named only by his title, copied
 *  from the source's «AEW World Tag Team Champions:» — the reader can't tell who is talking (INCIDENTS #982).
 *  Fires only when every word before «:» is a title word or a federation code, so «بطل WWE كودي رودز:» passes. */
export function titleChampionsWithoutName(title: string): string | null {
  const m = /^\s*((?:أبطال|بطل|بطلة|بطلات|حامل|حاملو|حاملة)\s[^:«»"]{0,60}?)\s*:/.exec(title || "");
  if (!m) return null;
  const titleWord = /^(?:أبطال|بطل|بطلة|بطلات|حامل|حاملو|حاملة|لقب|ألقاب|حزام|بطولة|الجدد|الجديد|الجديدة|الحالي|الحاليون|الحالية|السابق|السابقون|السابقة|العالم|العالمي|العالمية|العالميون|للفرق|الفرق|فرق|للسيدات|السيدات|الثنائي|الثلاثي|الولايات|المتحدة|أمريكا|الشمالية|القارات|التاج|تيم|الوزن|المتوسط|الثقيل|الدولي|الدولية|التلفزيوني|التلفزيونية|و|في|لـ?)$/;
  const words = m[1].replace(/ـ/g, " ").split(/\s+/).filter(Boolean);
  return words.every(w => titleWord.test(w) || /^[A-Z0-9][A-Z0-9&!.-]*$/.test(w)) ? m[1] : null;
}

export function titleMissingPreposition(title: string): string | null {
  const re = /(?<![ء-ي])[وف]?(?:حضور|ظهور|مشاركة)\s+([^.،:!؟\n]{2,60}?)\s+(?<![ء-ي])(?:عرض|RAW|Raw|SmackDown|NXT|Dynamite|Collision|Rampage|iMPACT|EVOLVE)(?![ء-ي])/;
  const m = re.exec(title || "");
  if (!m) return null;
  const between = ` ${m[1]} `;
  if (/(?:^|\s)(?:في|فى|خلال|داخل|أمام|مع|على|من|إلى|ضد|ل|ب)(?:\s|$)/.test(between)) return null;
  // «لعرض Dynamite» already carries its preposition, glued to the word
  if (/(?:ل|ب|ك)عرض/.test(m[0])) return null;
  // only a group of people before the show name: «حضور مسؤولي وارنر براذرز عرض …». A verb phrase
  // («حضور أسطوري لـ… تشعل عرض SmackDown») is a different sentence and stays.
  if (!/(?:مسؤول|نجوم|نجم|مصارع|مصارعة|فريق|بطل|بطلة|رئيس|مدير|وفد|ممثل)/.test(m[1])) return null;
  if (m[1].trim().split(/\s+/).length < 2) return null;
  return m[0];
}

/**
 * A present-tense dual verb of any root: «يخطفان الأنظار»، «يحضران مباراة»، «سيلعبان»، «تقتحمان»، «يجسدانها».
 * The dual_form rules list verbs one by one, so every new verb slipped through — 27 stories in two weeks and 164 in all
 * carried one, 7 of them in the headline (Damian Priest story, round 2026-11-09, INCIDENTS #1157). The shape
 * (ي|ت) + 3-6 letters + ان is a dual verb in this corpus except for names, so glossary words and a few known
 * words (يستهان، يونان، فيشرمان…) are skipped; ت-words that start like transliterated names (تا/تو/تي/تر/تث) are skipped too.
 */
let DUAL_SKIP: Set<string> | null = null;
function dualSkip(): Set<string> {
  if (DUAL_SKIP) return DUAL_SKIP;
  DUAL_SKIP = new Set(["يستهان", "يونان", "اليونان", "يونغستان", "فيشرمان", "تشاتمان", "يابان", "اليابان"]);
  try {
    const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
    for (const ar of Object.values(names)) for (const w of String(ar).split(/\s+/)) if (w) DUAL_SKIP.add(w);
  } catch { /* the glossary is optional here */ }
  return DUAL_SKIP;
}
/**
 * A name nobody put in the glossary yet and that ends in «ان» looks like a dual verb: «إل ليندامان» (El Lindaman) refused the GLEAT
 * results run after run (INCIDENTS #1978), as «فيلدمان» and «تشيرمان» did before it. The story's own source answers it: the word is a
 * name when a capitalised source word ending in -an/-en/-on/-un has the same consonants (four or more).
 */
let sourceNameSkeletons = new Set<string>();
const latinSkeleton = (w: string) => w.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").replace(/ch/g, "ts").replace(/sh/g, "s").replace(/ph/g, "f").replace(/th/g, "t")
  .replace(/x/g, "ks").replace(/[cq]/g, "k").replace(/z/g, "s").replace(/v/g, "f").replace(/p/g, "b").replace(/j/g, "g").replace(/[aeiouywh]/g, "").replace(/(.)\1+/g, "$1");
const AR_LATIN: Record<string, string> = { ب: "b", ت: "t", ط: "t", ث: "t", ج: "g", غ: "g", خ: "k", ك: "k", ق: "k", د: "d", ض: "d", ذ: "d", ر: "r", ز: "s", س: "s", ص: "s", ش: "s", ف: "f", ل: "l", م: "m", ن: "n" };
const arabicSkeleton = (w: string) => [...w].map((c) => AR_LATIN[c] || "").join("").replace(/(.)\1+/g, "$1");
export function noteSourceNames(source: string): void {
  sourceNameSkeletons = new Set((String(source || "").match(/(?<!\p{L})\p{Lu}[\p{L}]*(?:an|en|on|un|AN|EN|ON|UN)n?(?!\p{L})/gu) || []).map(latinSkeleton).filter((s) => s.length >= 4));
}
const isSourceName = (w: string) => sourceNameSkeletons.size > 0 && [w, w.replace(/^[وفل]/, "")].some((x) => sourceNameSkeletons.has(arabicSkeleton(x)));
export function presentDualVerb(text: string): string | null {
  const re = /(?<![ء-ي])[وفل]?س?(?:ي|ت(?![اويرث]))[ء-ي]{3,6}[اآ]ن(?:ه|ها|هم|ني|نا)?(?![ء-ي])/g;
  const skip = dualSkip();
  for (const m of String(text || "").matchAll(re)) {
    const w = m[0];
    if (skip.has(w) || skip.has(w.replace(/^[وفل]/, "")) || skip.has(w.replace(/^[وفل]?س?/, "")) || isSourceName(w)) continue;
    // a surname the glossary does not have, right after one person's first name: «المؤسس ديفيد فيلدمان» refused the
    // McMahon trademarks story five times (INCIDENTS #1914). After «و» it can be two people («بانك وكودي يخطفان»).
    // «بشخصية ذا تشيرمان»: after «ذا» (The) it is a ring name; it refused the Shawn Spears story twice (INCIDENTS #1958)
    if (/(?<![ء-ي])ذا[ \t]+$/.test(String(text).slice(0, m.index))) continue;
    const before = String(text).slice(0, m.index).match(/([ء-ي]+)[ \t]+([ء-ي]+)[ \t]+$/);
    if (before && nameFirsts().has(before[2]) && !/^و/.test(before[1])) continue;
    return w;
  }
  return null;
}

/**
 * «ال» glued to a person's surname: «الكراوس يغادر» after «سيث كراوس» (Seth Krauss story, INCIDENTS #1303), «لعائلة الهاردي»,
 * «فريق الليثال تويست», «عائلة التونغا». A word counts as a surname when the same text has it right after a glossary first
 * name («سيث كراوس») and its «ال» form is rare in the published stories (an ordinary word like «الفائز»/«الرسمي» is not).
 * The «ال» is dropped and a joined «و/ف/ب/ل» stays: «والكراوس» → «وكراوس»، «بالهاردي» → «بهاردي»، «للهاردي» → «لهاردي».
 */
let NAME_FIRSTS: Set<string> | null = null;
// borrowed common nouns that rightly take «ال» («اتفاق النوستالجيا») even right after a name
const DEFINITE_OK = new Set(["نوستالجيا", "هاردكور"]);
let DEFINITE_COUNTS: Map<string, number> | null = null;
function nameFirsts(): Set<string> {
  if (NAME_FIRSTS) return NAME_FIRSTS;
  NAME_FIRSTS = new Set();
  try {
    const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
    const words = new Set<string>();
    for (const v of Object.values(names)) for (const w of String(v).split(/\s+/)) words.add(w);
    for (const [en, v] of Object.entries(names)) {
      const ar = String(v).trim().split(/\s+/), e = en.trim().split(/\s+/);
      if (ar.length < 2 || ar.length !== e.length || !/^[\u0621-\u064A]{3,}$/.test(ar[0]) || ar[0].startsWith("ال")) continue;
      if (SHORT_NAME_PARTS.has(ar[0]) || words.has(`ال${ar[0]}`) || !/^[A-Z]/.test(e[0]) || /^(?:The|El|La|Los|Las|Team|Mr|Big|Bad|Iron)$/.test(e[0])) continue;
      NAME_FIRSTS.add(ar[0]);
    }
  } catch { /* the glossary is optional here */ }
  return NAME_FIRSTS;
}
function definiteCounts(): Map<string, number> {
  if (DEFINITE_COUNTS) return DEFINITE_COUNTS;
  DEFINITE_COUNTS = new Map();
  const dir = path.join(process.cwd(), "content", "news");
  let files: string[] = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".md")); } catch { /* no stories here */ }
  for (const f of files) {
    let t = "";
    try { t = fs.readFileSync(path.join(dir, f), "utf-8"); } catch { continue; }
    for (const m of t.matchAll(/(?<![\u0621-\u064A])ال([\u0621-\u064A]{3,})/g)) DEFINITE_COUNTS.set(m[1], (DEFINITE_COUNTS.get(m[1]) || 0) + 1);
  }
  return DEFINITE_COUNTS;
}
/** The surnames in `text` written with «ال» («الكراوس»), or [] — see above. */
export function definiteSurnames(text: string): string[] {
  const firsts = nameFirsts();
  if (!firsts.size || !text) return [];
  const plain = String(text).replace(/https?:\/\/\S+/g, " ");
  const found: string[] = [];
  for (const m of plain.matchAll(/(?<![\u0621-\u064A])([\u0621-\u064A]{3,}) ([\u0621-\u064A]{4,})(?![\u0621-\u064A])/g)) {
    const x = m[2];
    if (!firsts.has(m[1]) || x.startsWith("ال") || found.includes(x) || DEFINITE_OK.has(x)) continue;
    if (!new RegExp(`(?<![\\u0621-\\u064A])(?:[وفبك]|وب|فب)?(?:ال|لل)${x}(?![\\u0621-\\u064A])`).test(plain)) continue;
    if ((definiteCounts().get(x) || 0) > 2) continue;
    found.push(x);
  }
  return found;
}
export function fixDefiniteSurnames(text: string): string {
  for (const x of definiteSurnames(text)) {
    text = text.replace(new RegExp(`(?<![\\u0621-\\u064A])([وفبك]|وب|فب)?(ال|لل)${x}(?![\\u0621-\\u064A])`, "g"), (_m, pre = "", art: string) => `${pre}${art === "لل" ? "ل" : ""}${x}`);
  }
  return text;
}

/**
 * A surname cut by its last letter after the full name was written right: «برودي كينج» then «مما منح كين الفوز» and
 * «وقال كين» (Brody King / Daniel Garcia story, INCIDENTS #1493 — «كين» is Kane). Returns [surname, clipped] pairs.
 * Only surnames ending in «نج»; a clipped form that is a word of another glossary name in the same text («كين شامروك») is left alone.
 */
let GLOSSARY_FULL: string[] | null = null;
export function clippedSurnames(text: string): Array<[string, string]> {
  if (!GLOSSARY_FULL) {
    GLOSSARY_FULL = [];
    try {
      const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
      for (const v of Object.values(names)) if (/^[\u0621-\u064A]{3,}(?: [\u0621-\u064A]{2,})+$/.test(String(v).trim())) GLOSSARY_FULL.push(String(v).trim());
    } catch { /* the glossary is optional here */ }
  }
  const plain = String(text || "").replace(/https?:\/\/\S+/g, " ");
  const word = (w: string) => new RegExp(`(?<![\\u0621-\\u064A])${w}(?![\\u0621-\\u064A])`);
  const present = GLOSSARY_FULL.filter((n) => plain.includes(n) && word(n).test(plain));
  const out: Array<[string, string]> = [];
  for (const n of present) {
    const s = n.split(" ").pop()!;
    // only the English «ng» ending («كينج» → «كين»): other one-letter cuts are real words or other names («بلاك/بلا»، «غانغ/غان»)
    if (s.length < 4 || !s.endsWith("نج")) continue;
    const c = s.slice(0, -1);
    if (out.some(([x]) => x === s) || present.some((o) => o.split(" ").includes(c))) continue;
    if (new RegExp(`(?<![\\u0621-\\u064A])[وفبل]?${c}(?![\\u0621-\\u064A])`).test(plain)) out.push([s, c]);
  }
  return out;
}

/**
 * A surname rewritten as another name later in the story: «دانيال غارسيا» then «إثر إصابة غاريسون في ذراعه» (Ciampa story,
 * live 2026-11-26 — the source says «Garcia»). Returns [surname, garbled] pairs: a standalone word of 5+ letters with the
 * surname's first three letters, two or three letters away from it, that is no word of any glossary name and is not used in
 * two or more published stories (so it is no common Arabic word or real name).
 */
let GLOSSARY_WORDS: Set<string> | null = null;
/**
 * A speaker called by another wrestler's surname: «كيفن ناش» then «سئل نيس»، «وأوضح نيس» (Tony Nese — INCIDENTS #1783). Returns
 * [surname, stranger] pairs: after a speech verb stands a bare word that is no name of this story, and a person who is in it
 * has a surname with the same first letter and length, one or two letters away. The first line of the text is the headline.
 */
let GLOSSARY_SINGLE: Set<string> | null = null;
/** True when at least `min` published stories use this word: a real word («وقال إلى»، «ردا»), not a one-off slip. */
function storiesUse(word: string, min: number): boolean {
  const re = new RegExp(`(?<![\\u0621-\\u064A])${word}(?![\\u0621-\\u064A])`);
  let n = 0;
  try {
    const dir = path.join(process.cwd(), "content", "news");
    for (const f of fs.readdirSync(dir)) if (f.endsWith(".md") && re.test(fs.readFileSync(path.join(dir, f), "utf-8")) && ++n >= min) return true;
  } catch { /* no published stories here */ }
  return false;
}
export function strangerSurnames(text: string): Array<[string, string]> {
  clippedSurnames("");
  if (!GLOSSARY_SINGLE) {
    GLOSSARY_SINGLE = new Set();
    try {
      const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
      for (const v of Object.values(names)) if (!/\s/.test(String(v).trim())) GLOSSARY_SINGLE.add(String(v).trim());
    } catch { /* the glossary is optional here */ }
  }
  const plain = String(text || "").replace(/https?:\/\/\S+/g, " ");
  const headline = plain.split("\n")[0];
  const said = new Set([...plain.matchAll(/(?<![\u0621-\u064A])[وف]?(?:سئل|سئلت|قال|قالت|أوضح|أوضحت|أضاف|أضافت|أكد|أكدت|تابع|تابعت|ذكر|ذكرت|أشار|أشارت|كشف|كشفت|صرح|صرحت|علق|علقت|اعترف|اعترفت|تحدث|تحدثت|يرى|ترى)\s+([\u0621-\u064A]{3,})(?![\u0621-\u064A])/g)].map((m) => m[1]));
  if (!said.size) return [];
  const present = GLOSSARY_FULL!.filter((n) => plain.includes(n) && new RegExp(`(?<![\\u0621-\\u064A])[وفبل]?${n}(?![\\u0621-\\u064A])`).test(plain));
  const known = new Set(present.flatMap((n) => n.split(" ")));
  const out: Array<[string, string]> = [];
  for (const w of said) {
    // «سي جيه بيري» then «قالت بيري»: a name written in full, or in the headline, is its own person
    if (known.has(w) || GLOSSARY_SINGLE.has(w) || headline.includes(w)) continue;
    garbledSurnames("");
    if ([...plain.matchAll(new RegExp(`([\\u0621-\\u064A]+) ${w}(?![\\u0621-\\u064A])`, "g"))].some((m) => GLOSSARY_WORDS!.has(m[1]))) continue;
    const s = present.map((n) => n.split(" ").pop()!).find((x) => x !== w && x[0] === w[0] && x.length === w.length && editDistance(x, w) <= 2);
    if (s && !storiesUse(w, 3)) out.push([s, w]);
  }
  return out;
}

// Words found in 2+ published stories are real Arabic words or real names («سلالم», «سيكون», «براندين»), never a one-off garble.
let NEWS_COMMON_WORDS: Set<string> | null = null;
// Like newsCommonWords but from 4 letters («عاما»), for the stuttered-ending check only.
let NEWS_SHORT_WORDS: Set<string> | null = null;
function newsShortWords(): Set<string> {
  if (NEWS_SHORT_WORDS) return NEWS_SHORT_WORDS;
  const seen = new Map<string, number>();
  try {
    const dir = path.join(process.cwd(), "content", "news");
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".md")) continue;
      for (const w of new Set(fs.readFileSync(path.join(dir, f), "utf-8").match(/[\u0621-\u064A]{4,}/g) || [])) seen.set(w, (seen.get(w) || 0) + 1);
    }
  } catch { /* no published stories here */ }
  NEWS_SHORT_WORDS = new Set([...seen].filter(([, n]) => n >= 2).map(([w]) => w));
  return NEWS_SHORT_WORDS;
}
function newsCommonWords(): Set<string> {
  if (NEWS_COMMON_WORDS) return NEWS_COMMON_WORDS;
  const seen = new Map<string, number>();
  try {
    const dir = path.join(process.cwd(), "content", "news");
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".md")) continue;
      for (const w of new Set(fs.readFileSync(path.join(dir, f), "utf-8").match(/[\u0621-\u064A]{5,}/g) || [])) seen.set(w, (seen.get(w) || 0) + 1);
    }
  } catch { /* no published stories here */ }
  NEWS_COMMON_WORDS = new Set([...seen].filter(([, n]) => n >= 2).map(([w]) => w));
  return NEWS_COMMON_WORDS;
}
export function garbledSurnames(text: string): Array<[string, string]> {
  clippedSurnames("");
  if (!GLOSSARY_WORDS) {
    GLOSSARY_WORDS = new Set();
    try {
      const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
      for (const v of Object.values(names)) for (const w of String(v).split(/\s+/)) GLOSSARY_WORDS.add(w);
    } catch { /* the glossary is optional here */ }
  }
  const plain = String(text || "").replace(/https?:\/\/\S+/g, " ");
  const present = GLOSSARY_FULL!.filter((n) => new RegExp(`(?<![\\u0621-\\u064A])${n}(?![\\u0621-\\u064A])`).test(plain));
  const words = [...new Set(plain.match(/[\u0621-\u064A]+/g) || [])];
  const out: Array<[string, string]> = [];
  for (const n of present) {
    const s = n.split(" ").pop()!;
    if (s.length < 5 || s.startsWith("ال")) continue;
    for (const raw of words) {
      if (/^[وفبلك]?ال/.test(raw)) continue;
      for (const w of [raw, raw.replace(/^و/, "")]) {
        if (w.length < 5 || w === s || GLOSSARY_WORDS!.has(w) || GLOSSARY_WORDS!.has(raw) || w.slice(0, 3) !== s.slice(0, 3)) continue;
        if (present.some((o) => o.split(" ").includes(w)) || newsCommonWords().has(w) || newsCommonWords().has(raw)) continue;
        // a word right after an uncommon one is a full name of its own («بيانكا كاريلي» next to «كيانو كارفر»)
        // or after another wrestler's first name: «بيانكا» is common in the archive, and «كاريلي» stopped being so once old
        // stories were deleted, so a correct name was blocked (INCIDENTS #1813).
        const own = [...plain.matchAll(new RegExp(`([\\u0621-\\u064A]+) ${raw}(?![\\u0621-\\u064A])`, "g"))].some((m) => m[1].length >= 3 && !/^[وفب]?ال/.test(m[1])
          && (!newsCommonWords().has(m[1]) || (m[1] !== n.split(" ")[0] && GLOSSARY_FULL!.some((o) => o.startsWith(`${m[1]} `)))));
        if (own) continue;
        const dist = editDistance(w, s);
        if (dist >= 2 && dist <= 3 && w.length >= s.length && !out.some(([, g]) => g === w)) out.push([s, w]);
      }
    }
  }
  return out;
}

// Known rosters (editorial/team-members.json): «<team> (A و B)» where A or B is another glossary wrestler, or the team's
// own name, is a member list copied from the wrong line — «ذا نيو ليفل (مارك ديفيس وجيك دويل)» in the Full Gear odds
// story, «(كوفي وأوستن غان)», «بروديدو (بروديدو)» (INCIDENTS #1250).
let TEAM_ROSTERS: Record<string, string[]> | null = null;
let GLOSSARY_MULTI: string[] | null = null;
export function wrongTeamMembers(text: string): string | null {
  if (!TEAM_ROSTERS) {
    try { TEAM_ROSTERS = JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "team-members.json"), "utf-8")).teams || {}; } catch { TEAM_ROSTERS = {}; }
    try {
      const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
      GLOSSARY_MULTI = [...new Set(Object.values(names).map(String).filter((v) => /^[\u0621-\u064A]+(?: [\u0621-\u064A]+)+$/.test(v)))].sort((a, b) => b.length - a.length);
    } catch { GLOSSARY_MULTI = []; }
  }
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const [team, roster] of Object.entries(TEAM_ROSTERS!)) {
    const re = new RegExp(`(?<![\\u0621-\\u064A])[وبل]?${esc(team)}\\s*\\(([^()\\n]{2,120})\\)`, "g");
    for (const m of text.matchAll(re)) {
      const inner = m[1].replace(/^(?:ال)?(?:مكون|مكونة)\s+من\s+/, "").trim();
      if (inner === team) return m[0];
      let rest = ` ${inner} `;
      for (const name of GLOSSARY_MULTI!) {
        const nre = new RegExp(`(?<![\\u0621-\\u064A])و?${esc(name)}(?![\\u0621-\\u064A])`);
        if (!nre.test(rest)) continue;
        if (!roster.includes(name)) return m[0];
        rest = rest.replace(nre, " ");
      }
    }
  }
  return null;
}

// Glossary names of two words or more («يوتا تسوجي», «ديث رايدرز», «تريبل إتش») by their Arabic spelling, with the
// English spellings that map to each (a story may keep «The Undertaker» in English inside the text).
let TITLE_NAMES: Map<string, string[]> | null = null;
const AR_WORD = /[\u0621-\u064A]+/g;
const TEAM_AS_MEMBERS: Record<string, string[]> = { "موتور سيتي ماشين جانز": ["شيلي", "سابين"] };
const SHORT_NAME_PARTS = new Set(["ذا", "دي", "فان", "دا", "لا", "إل", "ال"]);
/** Glossary names written in the headline that the text never mentions (no part of the name, no English spelling). */
export function titleNamesMissingFromBody(title: string, body: string): string[] {
  if (!TITLE_NAMES) {
    TITLE_NAMES = new Map();
    try {
      const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
      for (const [en, ar] of Object.entries(names)) {
        const v = String(ar || "").trim();
        if (!/^[\u0621-\u064A]+(?: [\u0621-\u064A]+)+$/.test(v)) continue;
        TITLE_NAMES.set(v, [...(TITLE_NAMES.get(v) || []), en]);
      }
    } catch { /* the glossary is optional here */ }
  }
  if (!TITLE_NAMES.size || !body.trim()) return [];
  const plain = body.replace(/https?:\/\/\S+/g, " ");
  const bodyWords = new Set<string>();
  for (const w of plain.match(AR_WORD) || []) {
    bodyWords.add(w);
    for (const pre of ["و", "ب", "ل", "ف", "ك", "وب", "ول", "لل", "ال", "وال", "بال", "فال"]) if (w.startsWith(pre) && w.length - pre.length >= 3) bodyWords.add(w.slice(pre.length));
  }
  const lower = plain.toLowerCase();
  const words = (title.match(AR_WORD) || []).map((w) => (/^[وبلف]/.test(w) && TITLE_NAMES!.has(w.slice(1)) ? w.slice(1) : w));
  const missing: string[] = [];
  for (let i = 0; i < words.length; i++) {
    for (let n = 4; n >= 2; n--) {
      let first = words[i];
      const tryNames = [words.slice(i, i + n).join(" ")];
      if (/^[وبلف]/.test(first)) tryNames.push([first.slice(1), ...words.slice(i + 1, i + n)].join(" "));
      const name = tryNames.find((g) => TITLE_NAMES!.has(g));
      if (!name) continue;
      i += n - 1;
      const parts = name.split(" ").filter((p) => p.length >= 3 && !SHORT_NAME_PARTS.has(p));
      // a team written as a plural («ذا هارديز», «ذا أوسوز») is in the text as its members («جيف هاردي», «جي أوسو»)
      const inBody = parts.length ? parts.some((p) => bodyWords.has(p) || (p.length >= 5 && p.endsWith("ز") && bodyWords.has(p.slice(0, -1)))) : plain.includes(name);
      const english = (TITLE_NAMES!.get(name) || []).some((en) => en.length >= 3 && lower.includes(en.toLowerCase()));
      // …and a team the text gives as its two members (Alex Shelley and Chris Sabin, INCIDENTS #1753)
      const asMembers = TEAM_AS_MEMBERS[name]?.every((p) => bodyWords.has(p));
      if (!inBody && !english && !asMembers && !missing.includes(name)) missing.push(name);
      break;
    }
  }
  return missing;
}

// «كايل فليتشر ينسب الفضل إلى أحد نجوم AEW في ابتكار لقبه» copied the source's teaser («an AEW original») while the
// text itself names him two lines down («ليقوم أنجيليكو بالبحث…»): when the headline says «أحد نجوم <promo>» and the
// text, right after its own «أحد نجوم…», names a glossary wrestler the headline doesn't, the headline must name him
// (INCIDENTS #1309). Blocking+retryable: the writer retries with the name.
export function teaserTitleHidesName(title: string, body: string): string | null {
  const teaser = /(?<![ء-ي])(?:[لبو]|إلى\s+|من\s+)?(?:أحد|إحدى)\s+(?:نجوم|نجمات|أساطير|مصارعي|مصارعات|أعضاء|أبطال|مواهب)\s+(?:اتحاد\s+)?[A-Z]{2,5}(?![A-Za-z])/;
  if (!teaser.test(title || "")) return null;
  if (!GLOSSARY_AR) glossaryNamesIn("");
  const text = (body || "").replace(/https?:\/\/\S+/g, " ");
  const m = /(?<![ء-ي])(?:[وبل]|ول)?(?:أحد|إحدى)\s+(?:نجوم|نجمات|أساطير|مصارعي|مصارعات|أعضاء|أبطال|مواهب)(?![ء-ي])/.exec(text);
  if (!m) return null;
  const before = text.slice(0, m.index);
  const after = text.slice(m.index + m[0].length, m.index + m[0].length + 320);
  const has = (hay: string, name: string) => new RegExp(`(?<![ء-ي])(?:[وبلف]|وب|ول)?${name.replace(/ /g, "\\s+")}(?![ء-ي])`).test(hay);
  for (const name of GLOSSARY_AR || []) {
    if (has(after, name) && !has(before, name) && !has(title, name)) return name;
  }
  return null;
}

let WOMEN_VERB_RE: RegExp | null | undefined;
/** «تسبب بليك مونرو في تشتيت…، وقام مونرو بمهاجمة» → «تسببت…، وقامت…»: a past verb that takes no object, right before a
 *  woman's name, is hers (SmackDown report of 25 December, INCIDENTS #1878). «هزم/واجه» stay out: she may be the object. */
export function feminineVerbBeforeWoman(text: string): string {
  if (WOMEN_VERB_RE === undefined) {
    let names: string[] = [];
    try { names = JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "women-wrestlers.json"), "utf-8")).names || []; } catch {}
    const esc = names.filter(Boolean).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|");
    WOMEN_VERB_RE = esc ? new RegExp(`(?<![ء-ي])([وف]?(?:انضم|عاد|ظهر|فاز|نجح|انسحب|غاب|قام|تمكن|تحدث|تأهل|شارك|تسبب(?=\\s+(?:${esc})\\s+(?:في|ب[ء-ي]{2,}))))(?=\\s+(?:${esc})(?![ء-ي]))`, "g") : null;
  }
  return WOMEN_VERB_RE ? text.replace(WOMEN_VERB_RE, "$1ت") : text;
}

let WOMEN_RE: RegExp | null | undefined;
/** The first «<masculine intransitive verb> [إليه|لاحقا…] <woman's name>» in the text, or null (INCIDENTS #1345). */
export function mascVerbBeforeWoman(text: string): string | null {
  if (WOMEN_RE === undefined) {
    let names: string[] = [];
    try { names = JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "women-wrestlers.json"), "utf-8")).names || []; } catch {}
    const esc = names.filter(Boolean).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
    WOMEN_RE = esc.length ? new RegExp(`(?<![ء-ي])[وف]?(?:ينضم|انضم|سينضم|يعود|عاد|سيعود|ظهر|يفوز|فاز|سيفوز|ينجح|نجح|يتوج|توج|ينسحب|انسحب|يغيب|غاب|سيغيب)(?:\\s+(?:إليه|إليهم|إليهما|إليها|لاحقا|مجددا|أيضا|رسميا|بدوره)){0,2}\\s+(?:${esc.join("|")})(?![ء-ي])`) : null;
  }
  const m = WOMEN_RE ? WOMEN_RE.exec(text) : null;
  return m ? m[0] : null;
}
const GREGORIAN_MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
/** The month named «X الجاري/الحالي» when it is not the month of `now` (Mecca time, the site's clock); null when fine. */
export function currentMonthMismatch(text: string, now: Date): string | null {
  const month = new Date(now.getTime() + 3 * 3600_000).getUTCMonth();
  const re = new RegExp(`(?<![ء-ي])(?:شهر\\s+)?(${GREGORIAN_MONTHS_AR.join("|")})\\s+(?:الجاري|الحالي)(?![ء-ي])`, "g");
  for (const m of text.matchAll(re)) if (GREGORIAN_MONTHS_AR.indexOf(m[1]) !== month) return m[1];
  return null;
}

/**
 * «قائمة إصابات المصارعين في اتحادات WWE وAEW وTNA وNJPW» whose body has a part for WWE, AEW and TNA but never says
 * one word about NJPW (Fightful injury report, 2026-11-24, INCIDENTS #1514): the writer cut the source's last section
 * and kept its promotion in the headline and the opening line. When a headline lists three or more promotions, each
 * must have a sentence of its own in the body (a sentence that names it and none of the others). Returns the promotions
 * that only appear in the headline or in the shared opening sentence.
 */
const TITLE_PROMO_ALIASES: Record<string, RegExp> = {
  WWE: /(?<![A-Za-z])(?:WWE|WWF|Raw|SmackDown|NXT)(?![A-Za-z])/i,
  AEW: /(?<![A-Za-z])(?:AEW|Dynamite|Collision|Rampage)(?![A-Za-z])/i,
  TNA: /(?<![A-Za-z])(?:TNA|Impact)(?![A-Za-z])/i,
  NJPW: /(?<![A-Za-z])(?:NJPW|New Japan)(?![A-Za-z])|نيو\s+جابان/i,
  ROH: /(?<![A-Za-z])(?:ROH|Ring of Honor)(?![A-Za-z])/i,
};
/**
 * A watch guide whose headline promises «موعد الانطلاق» or «كيفية المشاهدة» while the text gives no hour or no
 * platform: WrestlePalooza 2026 (12 Dec) promised both and the body listed only the matches (INCIDENTS #1627).
 * Returns what the headline promises and the text lacks.
 */
export function titleWatchInfoMissing(title: string, body: string): string[] {
  const t = String(title || ""), b = String(body || "");
  const out: string[] = [];
  if (/دليل|مشاهدة|الليلة/.test(t) && /موعد\s+(?:الانطلاق|البدء|البداية|العرض|انطلاق)/.test(t)
    && !/الساعة|صباحا|مساء|ظهرا|عصرا|بتوقيت|\d{1,2}[:.]\d{2}|\d{1,2}\s*(?:AM|PM|ET)\b/i.test(b)) out.push("موعد الانطلاق");
  if (/(?:كيفية|طريقة|كيف|أين)\s+(?:تتم\s+)?(?:المشاهدة|مشاهدة|تشاهد|متابعة)/.test(t)
    && !/Netflix|Peacock|ESPN|USA Network|Tubi|YouTube|TNT|TBS|HBO|FITE|Triller|منصة|شبكة|قناة|تطبيق/i.test(b)) out.push("كيفية المشاهدة");
  return out;
}
export function titlePromotionsUncovered(title: string, body: string): string[] {
  // Only roundups («قائمة …» / «في اتحادات …») whose headline chains 3+ promotions with «و»: an opinion or a news story
  // that names «TNA وWWE وAEW» in passing is not promising a part for each.
  const t = String(title || "");
  if (!/قائمة|اتحادات/.test(t)) return [];
  const P = "(?:WWE|AEW|TNA|NJPW|ROH|AAA|CMLL|GCW|MLW|NOAH)";
  const chain = new RegExp(`(?<![A-Za-z])${P}(?:\\s*[،,]?\\s*و${P}){2,}(?![A-Za-z])`).exec(t);
  if (!chain) return [];
  const listed = [...new Set(chain[0].match(new RegExp(P, "g")) || [])];
  if (listed.length < 3) return [];
  const alias = (p: string) => TITLE_PROMO_ALIASES[p] || new RegExp(`(?<![A-Za-z])${p}(?![A-Za-z])`);
  const sentences = String(body || "").split(/[.!؟?\n]+/).map(x => x.trim()).filter(Boolean);
  return listed.filter(p => !sentences.some(x => alias(p).test(x) && !listed.some(o => o !== p && alias(o).test(x))));
}
/**
 * A results report whose opening paragraph names a «النزال الرئيسي» that is not the show's last match: AEW Dynamite
 * 25 Nov opened «وتصدر النزال الرئيسي مواجهة جمعت بين بانديدو وهانغمان آدم بيدج» while Bandido never wrestled and the
 * last match was Kyle Fletcher vs. Andrade (INCIDENTS #1548). Glossary names in that sentence must appear in the last
 * match block; when none does, returns the sentence, else null.
 */
export function introMainEventNotLast(body: string): string | null {
  if (!body || !/الحدث الرئيسي|النزال الرئيسي/.test(body)) return null;
  const blocks = body.split(/\n(?=\s*\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*)/);
  if (blocks.length < 3) return null;
  const intro = blocks[0], last = blocks[blocks.length - 1].split(/\n\s*\n(?!\s*🏆)/).slice(0, 3).join("\n");
  if (!GLOSSARY_AR) glossaryNamesIn("");
  for (const sentence of intro.split(/[.\n؛]+/)) {
    if (!/(?:الحدث|النزال) الرئيسي/.test(sentence)) continue;
    const names = (GLOSSARY_AR || []).filter((n) => new RegExp(`(?<![\\u0621-\\u064A])و?${n}(?![\\u0621-\\u064A])`).test(sentence));
    if (names.length && !names.some((n) => last.includes(n))) return sentence.trim();
  }
  return null;
}

/** Two prose sentences of one story that tell the same fact (≥8 shared words, Dice ≥ 0.65); returns the later one. Quotes,
 *  bullets, headings, «🏆» lines and sentences with parentheses are left out (INCIDENTS #1758). */
export function repeatedFactSentence(body: string): string | null {
  const norm = (w: string) => w.replace(/^(?:و|ف|ب|ل|ك)?(?:ال)?/, "").replace(/[ةه]$/, "");
  const sents = body.split(/\n+/).filter(l => !/^\s*(?:\*\*|[-*>#]|🏆|https?:)/.test(l)).join("\n")
    .split(/(?<=[.!؟])\s+|\n+/).map(x => x.trim()).filter(x => x && !/[«»"“”:()]/.test(x));
  const toks = sents.map(x => new Set((x.match(/[\u0621-\u064AA-Za-z0-9]{3,}/g) || []).map(norm).filter(w => w.length >= 3)));
  for (let i = 0; i < sents.length; i++) for (let j = i + 1; j < sents.length; j++) {
    const a = toks[i], b = toks[j];
    let c = 0; for (const w of a) if (b.has(w)) c++;
    if (c >= 8 && (2 * c) / (a.size + b.size) >= 0.65) return sents[j];
  }
  return null;
}

/** The body gives the day in digits («4 يناير») or in words («الرابع من يناير»): a right headline was refused because
 *  its story wrote the same day in words (INCIDENTS #1943). */
export function bodyGivesDay(body: string, day: number, arMonth: string): boolean {
  if (new RegExp(`(?<!\\d)${day}\\s+(?:من\\s+)?(?:شهر\\s+)?${arMonth}`).test(body)) return true;
  const words = new RegExp(`((?:[ء-ي]+\\s+)?[ء-ي]+)\\s+(?:من\\s+)?(?:شهر\\s+)?${arMonth}(?![ء-ي])`, "g");
  for (const m of body.matchAll(words)) {
    const said = m[1].replace(/\s+/g, " ");
    // «الرابع والعشرين» is 24, never 20; «يوم الرابع» is 4
    if ((arabicDay(said) ?? arabicDay(said.split(" ").pop()!)) === day) return true;
  }
  return false;
}
/** Does the source's address or headline give this day («…-december-18-2026-…», «12/18/2026»)? (INCIDENTS #1797) */
export function sourceGivesDay(source: string, day: number, arMonth: string): boolean {
  const m = AR_MONTHS.indexOf(arMonth);
  if (m < 0 || !source) return false;
  const en = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"][m];
  return new RegExp(`\\b${en}[-\\s]+0?${day}(?:st|nd|rd|th)?(?!\\d)|(?<![\\d/])0?${m + 1}/0?${day}(?![\\d])|(?<!\\d)(?<!\\d-)0?${m + 1}-0?${day}-(?:20)?\\d{2}(?!\\d)`, "i").test(source);
}

/** `source`: the source's address and headline, for an article already published (its full text is gone). */
/** «عادت بنية سي ام عضلة سي ام بانك الجسدية»: a three-word name broken off after two words and written again in full right
 *  after (CM Punk's physique, INCIDENTS #1895). Two people who share a start («إيه جيه ستايلز ضد إيه جيه لي») are not that. */
let threeWordNames: { starts: Map<string, Set<string>> } | null = null;
export function nameStartedTwice(text: string): string | null {
  if (!threeWordNames) {
    const starts = new Map<string, Set<string>>();
    try {
      const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")) as Record<string, string>;
      for (const n of Object.values(names)) {
        const w = String(n).trim().split(/\s+/);
        if (w.length < 3 || !w.every((x) => /^[ء-ي]+$/.test(x))) continue;
        const start = `${w[0]} ${w[1]}`;
        if (!starts.has(start)) starts.set(start, new Set());
        starts.get(start)!.add(w[2]);
      }
    } catch {}
    threeWordNames = { starts };
  }
  for (const line of String(text || "").split(/[\n.،:؛]/)) {
    const w = line.trim().split(/\s+/);
    for (let i = 0; i + 5 < w.length; i++) {
      const thirds = threeWordNames.starts.get(`${w[i]} ${w[i + 1]}`);
      if (!thirds || thirds.has(w[i + 2]) || /^و/.test(w[i + 2])) continue;
      for (const j of [i + 3, i + 4]) {
        if (w[j] === w[i] && w[j + 1] === w[i + 1] && thirds.has((w[j + 2] || "").replace(/[^ء-ي]/g, ""))) return w.slice(i, j + 3).join(" ");
      }
    }
  }
  return null;
}

export function checkArticle(title: string, body: string, tags: string[] = [], opts: { now?: Date; source?: string } = {}): QaIssue[] {
  const issues: QaIssue[] = [];
  {
    const hit = nameStartedTwice(`${title || ""}\n${body || ""}`);
    if (hit) issues.push({ code: "repeated_phrase", severity: "error", field: "body", message: "اسم المصارع اتقطع واتكتب تاني ورا بعض — اكتبه مرة واحدة كامل", excerpt: hit });
  }
  // «تتويج ثلاثة أبطال جدد» while the results list four title changes (HOG Revelations, 2026-12-12): the model copied the
  // source headline's count («Three New Champions Crowned») instead of counting the results.
  {
    const n = newChampionsCountMismatch(title, body);
    if (n) issues.push({ code: "new_champions_count", severity: "error", field: "title", message: `العنوان بيقول ${n.title} أبطال جدد والنتائج فيها ${n.body} ألقاب اتنقلت — عدّ من النتائج نفسها مش من عنوان المصدر`, excerpt: n.phrase });
  }
  const wrongMain = introMainEventNotLast(body);
  if (wrongMain) issues.push({ code: "intro_main_event_not_last", severity: "error", field: "body", message: "أول الخبر بيقول إن النزال الرئيسي كان بين ناس مش في آخر نزال في التقرير — اكتب النزال الرئيسي صح أو شيل الجملة", excerpt: wrongMain });
  for (const w of titleWatchInfoMissing(title, body)) {
    issues.push({ code: "title_watch_info_missing", severity: "error", field: "body", message: `العنوان بيوعد بـ«${w}» والخبر مفيهوش — اكتبه من المصدر (الساعة والمنصة) أو شيله من العنوان`, excerpt: w });
  }
  for (const p of titlePromotionsUncovered(title, body)) {
    issues.push({ code: "title_promo_uncovered", severity: "error", field: "body", message: `العنوان بيذكر ${p} والخبر مفيهوش ولا جملة عنه — كل اتحاد في العنوان لازم ياخد جملة خاصة بيه في المتن، أو يتشال من العنوان`, excerpt: p });
  }
  // «بنهاية شهر ديسمبر الجاري» in a story published in November (AEW/HBO Max story, 2026-11-24, INCIDENTS #1512):
  // «الجاري/الحالي» is only the month the story is published in. Checked only when the caller passes the publish time
  // (the publish pipeline), so re-checking old stories never flags the month they were written in.
  if (opts.now) {
    const hit = currentMonthMismatch(`${title || ""}\n${body || ""}`, opts.now);
    if (hit) issues.push({ code: "wrong_current_month", severity: "error", field: "body", message: `«${hit} الجاري» والخبر منشور في شهر تاني — اكتب «${hit} المقبل» (أو الماضي) حسب تاريخ الخبر`, excerpt: hit });
  }
  // «قبل أن ينضم إليهم لاحقا ميلا مور» (The Dollhouse story, 2026-11-16): a masculine intransitive verb whose subject is
  // a woman named right after it. The verb comes first, so it must be feminine («تنضم ميلا مور») — INCIDENTS #1345.
  {
    const hit = mascVerbBeforeWoman(`${title || ""}\n${body || ""}`);
    if (hit) issues.push({ code: "masc_verb_woman", severity: "error", field: "body", message: "فعل مذكر قبل اسم مصارعة — الفعل لازم يبقى مؤنث («تنضم ميلا مور»، «فازت ريا ريبلي»)", excerpt: hit });
  }
  // «عشرين عامفا … تمامفا … موضحفا» (Tyson Kidd story, 2026-12-08): «ًا» written as «فا» — lib/tanween-fa.cjs
  {
    const hits = findTanweenFa(`${title || ""}\n${body || ""}`);
    if (hits.length) issues.push({ code: "tanween_fa", severity: "error", field: "body", message: `«فا» مكان التنوين في آخر الكلمة («${hits[0]}») — الصح من غير الفاء («عاما»، «تماما»)`, excerpt: hits.slice(0, 3).join("، ") });
  }
  // Zero-width / bidi characters and an empty «()» left where the model dropped a name (Jake Paul quote, 2026-11-02: «يتحدى في الماضي (⁠⁠) بعد»)
  const invisible = /[\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/.exec(`${title || ""}\n${body || ""}`);
  if (invisible) issues.push({ code: "invisible_char", severity: "error", field: "body", message: "حروف مخفية (zero-width) جوه النص", excerpt: `U+${invisible[0].codePointAt(0)!.toString(16).toUpperCase()}` });
  const emptyParens = /[(（]\s*[)）]/.exec(`${title || ""}\n${body || ""}`);
  if (emptyParens) issues.push({ code: "empty_parens", severity: "error", field: "body", message: "قوسين فاضيين «()» — اسم أو كلمة اتحذفت من الجملة", excerpt: emptyParens[0] });
  // «دايموند دالاس بيج» is written correctly in the headline but the model then calls him «بايج» in the text
  // (Paige's spelling) — round 2026-11-07, INCIDENTS #1122. Blocks a story that names DDP and has «بايج» but never Paige.
  {
    const text = `${title || ""}\n${body || ""}`;
    if (/دالاس\s+بيج/.test(text) && /(?<![ء-ي])بايج(?![ء-ي])/.test(text) && !/Paige|بايج\s+(?:العائدة|ترفض)|المصارعة\s+بايج/.test(text)) {
      issues.push({ code: "ddp_surname", severity: "error", field: "body", message: "اسم دايموند دالاس بيج اتكتب «بايج» (دي بايج المصارعة) — الصح «بيج»", excerpt: "بايج" });
    }
  }
  // Cody/Dusty are «رودز», Dustin is «رودس» (glossary): «تلميذا لرودس» in a story about Cody and MJF with no Dustin in it
  // (round 2026-12-09, INCIDENTS #1587). garbled_surname skips it because «رودس» is a glossary word.
  {
    const text = `${title || ""}\n${body || ""}`;
    const m = /(?<![ء-ي])[وفبلك]?رودس(?![ء-ي])/.exec(text);
    if (m && /(?:كودي|داستي)\s+رودز/.test(text) && !/داستن/.test(text)) {
      issues.push({ code: "rhodes_spelling", severity: "error", field: "body", message: "كودي (وداستي) لقبه «رودز» بالزاي — «رودس» لداستن بس، والخبر مفيهوش داستن", excerpt: m[0] });
    }
  }
  // A word with its last syllable typed twice: «عاماما» for «عاما» (Heyman story, INCIDENTS #1587). Only when the word
  // without the extra syllable is a common news word and the word itself is not.
  {
    const text = `${title || ""}\n${body || ""}`.replace(/https?:\/\/\S+/g, " ");
    for (const w of new Set(text.match(/[\u0621-\u064A]{6,}/g) || [])) {
      const t = w.slice(-4);
      if (t[0] !== t[2] || t[1] !== t[3] || t[0] === t[1]) continue;
      // plural/feminine endings make real words («يكونون») and glossary names keep theirs («ساياكا كورارا»)
      if (/(?:ون|ين|ان|ات|ها|نا|هم)$/.test(w)) continue;
      garbledSurnames("");
      if (GLOSSARY_WORDS && (GLOSSARY_WORDS.has(w) || GLOSSARY_WORDS.has(w.replace(/^[وفبل]/, "")))) continue;
      const fixed = w.slice(0, -2);
      if (newsShortWords().has(fixed) && !newsShortWords().has(w)) {
        issues.push({ code: "stuttered_ending", severity: "error", field: "body", message: `آخر مقطع في «${w}» اتكتب مرتين — الصح «${fixed}»`, excerpt: w });
      }
    }
  }
  for (const [s, g] of garbledSurnames(`${title || ""}\n${body || ""}`)) {
    issues.push({ code: "garbled_surname", severity: "error", field: "body", message: `لقب «${s}» اتكتب بعد كده «${g}» — اكتبه «${s}» زي المصدر في الخبر كله`, excerpt: g });
  }
  for (const [s, g] of strangerSurnames(`${title || ""}\n${body || ""}`)) {
    issues.push({ code: "stranger_surname", severity: "error", field: "body", message: `«${g}» لقب مصارع تاني مش في الخبر — المتكلم لقبه «${s}»، اكتبه كده في الخبر كله (INCIDENTS #1783)`, excerpt: g });
  }
  for (const [s, c] of clippedSurnames(`${title || ""}\n${body || ""}`)) {
    issues.push({ code: "clipped_surname", severity: "error", field: "body", message: `لقب «${s}» اتكتب «${c}» من غير آخر حرف — اكتبه «${s}» في الخبر كله (INCIDENTS #1493)`, excerpt: c });
  }
  // An English sentence glued in the middle of an Arabic paragraph (Arlovski story, 2026-11-07: «…World Series of Fighting 2. In 2013,
  // Anthony Johnson defeated Andrei Arlovski by unanimous decision at World تعرض أرلوفسكي…») — the model leaked its own English draft.
  // A run of 7+ Latin words with 4+ plain lowercase words is a sentence, not a name or a title (INCIDENTS #1127).
  for (const line of String(body || "").split("\n")) {
    if (/^\s*>/.test(line)) continue; // quotes are english_quote's job
    for (const m of line.matchAll(/(?<![A-Za-z'’])(?:[A-Za-z0-9][A-Za-z0-9'’.,&-]*[ \t]+){6,}[A-Za-z0-9][A-Za-z0-9'’.]*/g)) {
      const lower = m[0].split(/\s+/).filter(w => /^[a-z]{2,}[,.]?$/.test(w)).length;
      if (lower >= 4 && /[\u0600-\u06FF]/.test(line)) {
        issues.push({ code: "english_sentence_in_arabic", severity: "error", field: "body", message: "جملة إنجليزية كاملة وسط فقرة عربي (مسودة الموديل اتسربت) — لازم تتشال", excerpt: m[0].slice(0, 80) });
        break;
      }
    }
  }
  {
    const wrong = wrongTeamMembers(`${title || ""}\n${body || ""}`);
    if (wrong) issues.push({ code: "wrong_team_members", severity: "error", field: "body", message: "أعضاء فريق غلط بين القوسين (اتاخدوا من سطر تاني) — اكتب أعضاء الفريق زي المصدر أو شيل القوسين (حصل: «ذا نيو ليفل (مارك ديفيس وجيك دويل)»)", excerpt: wrong });
  }
  for (const tag of tags) if (isJunkTag(tag)) issues.push({ code: "junk_tag", severity: "error", field: "tags", message: "وسم عبارة عن تاريخ أو رقم", excerpt: tag });
  // A paragraph break left as «</p><p>» inside the Arabic text, which stripNonProse hides (INCIDENTS #751)
  const strayP = /[ء-ي.،»"]\s*<\/p>\s*<p>/.exec(body || "");
  if (strayP) issues.push({ code: "artifact", severity: "error", field: "body", message: "بقايا كود أو رموز غير مفهومة (</p><p>)", excerpt: excerptAround(body, strayP.index, strayP[0].length) });
  // «انخفضت 1% مقارنة بالربع الثالث من عام 2026» inside a story about the Q3 2026 report: the source had a
  // typo and the period is compared with itself (Shapiro story, round 2026-11-05, INCIDENTS #1069)
  {
    const text = `${title || ""}\n${body || ""}`;
    const cmp = /مقارنة\s+ب(?:ال)?(ربع|شهر)\s+([ء-ي]+)\s+من\s+(?:عام|سنة)\s+(20\d\d)/.exec(text);
    if (cmp) {
      const own = new RegExp(`(?:نتائج|تقرير|أرباح|مكالمة)[^.\\n]{0,30}?ال${cmp[1]}\\s+${cmp[2]}\\s+من\\s+(?:عام|سنة)\\s+${cmp[3]}`).test(text.replace(cmp[0], ""));
      if (own) issues.push({ code: "period_vs_itself", severity: "error", field: "body", message: "مقارنة فترة بنفسها: لو المصدر غلط في السنة اكتب «مقارنة بالربع نفسه من العام الماضي»", excerpt: cmp[0] });
    }
  }
  // «برنامجه الإذاعي الخاص TNA Wrestling Radio، والذي سيعمل على مدار الساعة»: a show doesn't run 24/7 — the source's
  // "24/7 TNA Wrestling Radio" is a station (محطة إذاعية) / channel (قناة), not a program (INCIDENTS #1339)
  const clockProgram = /برنامج[ء-ي]*(?:\s+(?:ال)?(?:إذاعي|تلفزيوني|رقمي)[ء-ي]*)?(?:\s+[ء-ي]+)?[^.\n؛]{0,60}?(?:ي|سي|ت|ست)(?:عمل|بث|ذاع)\s+على\s+مدار\s+(?:الساعة|اليوم|24\s*ساعة)/.exec(`${title || ""}\n${body || ""}`);
  if (clockProgram) issues.push({ code: "program_around_clock", severity: "error", field: "body", message: "«برنامج» مش بيشتغل على مدار الساعة: الـ«24/7 radio» محطة إذاعية والـ«24/7 channel» قناة — اكتب «محطة إذاعية تبث على مدار الساعة»", excerpt: clockProgram[0].slice(0, 80) });
  // «فوزها بنزال ألتيميت إكس للسيدات … في نزال فرق سداسي»: Ultimate X is every woman for herself (a six-way), not a
  // tag match — the source's "six-woman Ultimate X" became «نزال فرق سداسي» (Tasha Steelz story, INCIDENTS #1339)
  {
    const text = `${title || ""}\n${body || ""}`;
    // same sentence only: a card story can name an Ultimate X match and, in another sentence, a real three-way tag match
    for (const sentence of text.split(/[.\n؟!]+/)) {
      if (!/ألتيميت\s+إكس|Ultimate\s+X/i.test(sentence) || /فرق\s+(?:ال)?ألتيميت|ألتيميت\s+إكس\s+(?:لل)?فرق|Ultimate\s+X\s+(?:للفرق|tag)/i.test(sentence)) continue;
      const tag = /نزال\s+(?:ال)?فرق\s+(?:ال)?(?:سداسي|رباعي|ثلاثي|خماسي)[ء-ي]*/.exec(sentence);
      if (tag) { issues.push({ code: "ultimate_x_as_tag", severity: "error", field: "body", message: "نزال Ultimate X كل واحد فيه لوحده (نزال سداسي/رباعي) مش «نزال فرق» — اكتب «نزال سداسي»", excerpt: excerptAround(sentence, tag.index, tag[0].length) }); break; }
    }
  }
  // «قبل أن تنصرف انتباه الجماهير إلى أمر آخر»: «انتباه» masculine singular, so the verb is «ينصرف» —
  // the model turned the subject into the object (live 2026-10-27)
  const attention = /(?:^|\s)(?:ت|ن)نصرف\s+انتباه/.exec(body || "");
  if (attention) issues.push({ code: "attention_verb", severity: "error", field: "body", message: "«انتباه» مذكر: «ينصرف انتباه الجماهير» مش «تنصرف انتباه»", excerpt: excerptAround(body, attention.index, attention[0].length) });
  // «… الشهير في Power Slap. ومقره في مدينة لاس فيغاس، ويستعد …»: «ومقره» opens a sentence and points at nothing
  // (the source's "X is based in Las Vegas and is expecting…" split in two) — INCIDENTS #1221
  // «كما شارك مؤخرا مع زوجته إيه جيه لي.»: شارك في إيه؟ the object of the verb got lost (the source said "tagged alongside") — INCIDENTS #1227
  const noObject = /(?<![ء-ي])[وف]?(?:شارك|شاركت)(?:\s+مؤخرا)?\s+مع\s+(?:(?!\sفي\s)[^.،؛\n]){2,40}[.،؛\n]/.exec(body || "");
  if (noObject) issues.push({ code: "verb_missing_object", severity: "error", field: "body", message: "«شارك مع فلان» من غير ما يقول شارك في إيه: اكتب «خاض نزال فرق مع فلان» أو «شارك مع فلان في …»", excerpt: excerptAround(body, noObject.index, noObject[0].length) });
  // «تمكن من هزيمة مو جاباري … إضافة إلى هزيمته لمو جاباري»: the same win told twice in one sentence — INCIDENTS #1227
  // «حقق جاك بيري الفوز على ذا بيست مورتوس، قبل أن … ويبصق عليها، ويهزم ذا بيست مورتوس» — INCIDENTS #1320
  const sameWin = /(?:هزيمة|هزم|الفوز\s+على|تغلب(?:ه|ها)?\s+على)\s+([ء-ي]+\s+[ء-ي]+)[^.\n]{0,220}(?:(?:إضافة\s+إلى|فضلا\s+عن)\s+(?:هزيمت(?:ه|ها)\s+ل|فوز(?:ه|ها)\s+على\s+|تغلب(?:ه|ها)\s+على\s+)|(?<![ء-ي])[وف](?:ي|ت)?(?:هزم|تغلب\s+على|يفوز\s+على|فوز\s+على)\s+)\1(?![ء-ي])/.exec(body || "");
  if (sameWin) issues.push({ code: "repeated_win_clause", severity: "error", field: "body", message: "نفس الفوز مكتوب مرتين في جملة واحدة: احذف التكرار", excerpt: excerptAround(body, sameWin.index, sameWin[0].length) });
  const hq = /[.؟!]\s+ومقر(?:ه|ها)\s+(?:في|ب)/.exec(body || "");
  if (hq) issues.push({ code: "dangling_headquarters", severity: "error", field: "body", message: "جملة بتبدأ بـ«ومقره في» من غير حاجة ترجع عليها: اكتب اسم الشركة في الجملة نفسها («وتستعد الشركة، التي يقع مقرها في …»)", excerpt: excerptAround(body, hq.index, hq[0].length) });
  // «حضور مسؤولي وارنر براذرز عرض AEW Dynamite»: the headline lost the preposition before the show's
  // name, so it reads broken (Tony Khan story, round 2026-10-28). Only a presence word + at least two
  // words + a show name with no «في/خلال/…» between them; «حضور عرض X» and «حضور جماهيري في عرض X» stay.
  for (const [field, text] of [["title", title || ""], ["body", stripNonProse(body || "")]] as [QaIssue["field"], string][]) {
    const pair = pairSingularVerb(text);
    if (pair) issues.push({ code: "pair_singular_verb", severity: "error", field, message: "بعد اسمين بينهم «و» الفعل يبقى جمع: «أن إيفانز وبينتا يستعدون» مش «يستعد» (ومن غير مثنى)", excerpt: excerptAround(text, pair.index, pair.match.length) });
  }
  const vagueTopic = titleVagueTopic(title || "");
  const nobody = speakerlessAppearance(body || "");
  if (nobody) issues.push({ code: "speaker_missing", severity: "error", field: "body", message: "المتكلم مش مذكور («خلال ظهور في برنامج…، كشف عن») — اكتب اسم اللي قال الكلام زي ما هو في المصدر", excerpt: nobody });
  if (vagueTopic) issues.push({ code: "title_vague_topic", severity: "error", field: "title", message: "العنوان موضوع عام من غير خبر («مستقبل…»، «آخر المستجدات حول…»، «السبب وراء…») — اكتب اللي حصل أو السبب نفسه أو هيحصل («اتحاد TNA يخطط لتسجيل عروض Xplosion في صالة OVW»)", excerpt: vagueTopic });
  // «… يتضمن نزالا على بطولة» (WWE NXT November 24 story, 2026-11-18): the headline ends on an indefinite
  // «بطولة/لقب» and never says WHICH championship — the reader learns nothing. Name it (INCIDENTS #1394).
  const bareTitle = /(?<![\u0621-\u064A])(?:على|ب|في)\s+(?:بطولة|لقب)\s*$/.exec((title || "").trim());
  if (bareTitle) issues.push({ code: "title_vague_topic", severity: "error", field: "title", message: "العنوان بيخلص بـ«على بطولة» من غير اسم البطولة — اكتب أي بطولة («على بطولة أمريكا الشمالية للسيدات»)", excerpt: bareTitle[0] });
  // «صديق تيفاني ستراتون يوشم شعار WWE في عرض WWE» (INCIDENTS #1583): a headline ending on «في عرض WWE»
  // names no show — the promotion alone is not a show. Name the show («في عرض WWE RAW») or drop the phrase.
  const bareShow = /(?<![ء-ي])(?:في|خلال|ضمن)\s+(?:عرض|عروض)\s+(?:WWE|AEW|TNA|ROH|NJPW|AAA|CMLL|GCW|MLW)\s*$/.exec((title || "").trim());
  if (bareShow) issues.push({ code: "title_vague_topic", severity: "error", field: "title", message: "العنوان بيخلص بـ«في عرض WWE» من غير اسم العرض — اسم الاتحاد مش عرض: اكتب العرض («في عرض WWE RAW») أو احذف العبارة", excerpt: bareShow[0] });
  // «أبرز الرابحين والخاسرين لهذا الأسبوع 2026» (2026-12-15): the source's date «(December 14, 2026)» became a bare
  // year after «هذا الأسبوع» — a relative period needs no year and the year tells the reader nothing.
  const periodYear = /(?:هذا|لهذا|خلال|في)\s+(?:الأسبوع|الشهر|اليوم|الليلة)(?:\s+(?:الجاري|الحالي|الماضي))?\s*\(?\s*20\d\d\)?\s*$/.exec((title || "").trim());
  if (periodYear) issues.push({ code: "title_vague_topic", severity: "error", field: "title", message: "سنة بعد «هذا الأسبوع/الشهر» في آخر العنوان ملهاش معنى — احذف السنة واكتب الخبر نفسه (أسماء أبرز الرابحين/الخاسرين)", excerpt: periodYear[0] });
  // «نتائج عرض NWA Powerrr (12 ديسمبر 2026): مواجهات قوية وتصفيات مثيرة» (INCIDENTS #1761): a results headline whose
  // whole subtitle is praise for «the matches» names nobody and tells the reader nothing. Name the main result.
  const hypeResults = /^نتائج\s[^:]*:\s*(?:ال)?(?:مواجهات|نزالات|أحداث|لحظات|معارك)\s+(?:ال)?(?:قوية|مثيرة|نارية|حماسية|مشتعلة|حاسمة|مميزة|كبيرة|قوية)(?=\s|$)[^:]*$/.exec((title || "").trim());
  if (hypeResults) issues.push({ code: "title_vague_topic", severity: "error", field: "title", message: "عنوان النتائج كلام عام («مواجهات قوية وتصفيات مثيرة») من غير أي نتيجة — اكتب أهم نتيجة: «نتائج عرض X (التاريخ): فوز فلان على فلان»", excerpt: hypeResults[0] });
  const missingPrep = titleMissingPreposition(title || "");
  const champsOnly = titleChampionsWithoutName(title || "");
  if (champsOnly) issues.push({ code: "title_champions_no_name", severity: "error", field: "title", message: "العنوان بيذكر صاحب الكلام بلقبه بس («أبطال AEW العالمي للفرق:») — اكتب اسمه («ذا يانغ باكس:»)", excerpt: champsOnly });
  if (missingPrep) issues.push({ code: "title_missing_preposition", severity: "error", field: "title", message: "العنوان ناقص حرف جر قبل اسم العرض — «حضور X في عرض Y» مش «حضور X عرض Y»", excerpt: missingPrep });
  // «فاز فريق هانك وتانك على…» right above «الفائز: ولم يتم الإعلان عن نتيجة النزال»: a win the source never gave (INCIDENTS #910)
  const winNoResult = /(?:^|\n)[^\n]*(?:(?<![ء-ي])(?:فاز|فازت|تغلب|تغلبت|انتصر|انتصرت)\s|من\s+(?:الفوز|الانتصار|تحقيق\s+(?:الفوز|الانتصار)))[^\n]*\n+\s*(?:🏆[ \t]*\*{0,2}[ \t]*الفائز[^\n:]*:\*{0,2}\s*(?:و\s*)?(?:لم|غير)|🤝\s*\*{0,2}النتيجة:?\*{0,2}\s*(?:و\s*)?(?:لم|غير))/.exec(body || "");
  if (winNoResult) issues.push({ code: "winner_mismatch", severity: "error", field: "body", message: "النص بيقول إن حد فاز والسطر اللي تحته بيقول النتيجة ما اتعلنتش — فوز مخترع", excerpt: excerptAround(body, winNoResult.index, Math.min(winNoResult[0].length, 160)) });
  // «تمكن A من الفوز على B» followed by «الفائز: B» — the winner line contradicts the sentence above it (INCIDENTS #761)
  const winnerSwap = /(?:تمكن(?:ت)?|فاز(?:ت)?|انتصر(?:ت)?)\s+([^\n.«»]{3,80}?)\s+(?:من\s+الفوز\s+)?على\s+(?:فريق\s+)?([^\n.،«»]{3,80}?)(?:\s+(?:بعد|في|خلال|بفضل|عبر)\s[^\n]*)?\.?\s*\n+\s*🏆\s*\*\*الفائز(?:ة|ون|ين|ات)?:\*\*\s*([^\n]+)/.exec(body || "");
  if (winnerSwap) {
    const norm = (t: string) => t.replace(/^(?:فريق|ال)\s*/, "").replace(/\s+/g, " ").trim();
    const a = norm(winnerSwap[1]), b = norm(winnerSwap[2]), w = norm(winnerSwap[3]);
    if (b && w.includes(b) && !w.includes(a.split(" و")[0].trim())) issues.push({ code: "winner_mismatch", severity: "error", field: "body", message: "سطر «الفائز» بيذكر الخاسر — عكس الجملة اللي فوقه", excerpt: excerptAround(body, winnerSwap.index, Math.min(winnerSwap[0].length, 160)) });
  }
  for (const [field, text] of [["title", title || ""], ["body", body || ""]] as [QaIssue["field"], string][]) {
    if (fixHalfEnglishNames(text) !== text) {
      const m = halfNames().map(({ re }) => { re.lastIndex = 0; return re.exec(text); }).find(Boolean)!;
      issues.push({ code: "half_english_name", severity: "error", field, message: "اسم مصارع نصه عربي ونصه إنجليزي («مارك Briscoe») — اكتبه كله زي المسرد", excerpt: excerptAround(text, m.index, m[0].length) });
    }
    if (fixNamesWithoutWaw(text) !== text) {
      const re = noWawRe(); re.lastIndex = 0; const one = noWawOneRe(); one.lastIndex = 0;
      const m = re.exec(text) || one.exec(text) || Object.assign([text.slice(0, 40)], { index: 0 }) as RegExpExecArray;
      issues.push({ code: "names_without_waw", severity: "error", field, message: "اسمين مصارعين جنب بعض من غير «و» («بين أوستن آريز لابرون كوزون») — اكتب «بين أوستن آريز ولابرون كوزون»", excerpt: excerptAround(text, m.index, m[0].length) });
    }
    TRIPLED_LETTER.lastIndex = 0;
    const t3 = TRIPLED_LETTER.exec(text);
    if (t3) issues.push({ code: "tripled_letter", severity: "error", field, message: "حرف مكتوب ٣ مرات ورا بعض («ترددداته»، «لللعودة») — غلطة كتابة", excerpt: excerptAround(text, t3.index, t3[0].length) });
    const nb = CROWNED_NEW_BELT.exec(text);
    if (nb) issues.push({ code: "crowned_new_belt", severity: "error", field, message: "«توج ببطولة X الجديدة» — البطولة مش جديدة، المصارع هو البطل الجديد: اكتب «توج بطلا جديدا لبطولة X» أو «فاز ببطولة X»", excerpt: excerptAround(text, nb.index, nb[0].length) });
  }
  // A quote opened and never closed («...» next to a lone "), the Nixi XS and Goldberg stories of round 2026-11-05 (INCIDENTS #1092):
  // checked per paragraph, links removed
  for (const para of (body || "").split(/\n\s*\n/)) {
    const t = para.replace(/https?:\/\/\S+/g, "");
    const open = (t.match(/«/g) || []).length, close = (t.match(/»/g) || []).length, straight = (t.match(/"/g) || []).length;
    // «… استثنائي»«.» — a closing mark with no opening one before it (Chad Gable, INCIDENTS #1655): the counts match, the order does not
    let depth = 0, misordered = false;
    for (const ch of t) { if (ch === "«") depth++; else if (ch === "»") { if (depth === 0) { misordered = true; break; } depth--; } }
    if (open !== close || straight % 2 || misordered) {
      issues.push({ code: "unbalanced_quotes", severity: "error", field: "body", message: "علامة اقتباس اتفتحت ومتقفلتش (أو «» مع \" مخلوطين) — اقفل الاقتباس بنفس العلامة اللي اتفتح بيها", excerpt: excerptAround(t, 0, Math.min(t.length, 120)) });
      break;
    }
  }
  // A woman's first-person quote that slides into narration about her: «أعرف كيف أكون قاسية… كنت الفتاة التي تجادل
  // والدها دائما، واستغلت ذلك لتقديم شخصية حقيقية» (Tiffany Stratton story, 2026-11-24). The geminate verb gives it
  // away: in her own words it is «استغللت ذلك»، «اضطررت لذلك»; «استغلت ذلك» with no subject is the reporter talking.
  for (const q of (body || "").matchAll(/«([^«»]{10,})»/g)) {
    const inner = q[1];
    if (!/(?<![ء-ي])(?:كنت|أنني|إنني|أنا|أعرف|لدي|نفسي)(?![ء-ي])/.test(inner)) continue;
    const m = /(?<![ء-ي])[وف]?(?:استغلت|اضطرت|استمرت|احتلت)\s+(?:ذلك|هذا|هذه|الفرصة|الأمر)(?![ء-ي])/.exec(inner);
    if (m) {
      issues.push({ code: "narration_in_quote", severity: "error", field: "body", message: "كلام الراوي دخل جوه اقتباس بلسان المتكلم («كنت… واستغلت ذلك») — اقفل الاقتباس قبلها واكتبها خبر («وأوضحت أنها استغلت ذلك…») أو خليها بلسانها («واستغللت ذلك»)", excerpt: excerptAround(inner, m.index, m[0].length) });
      break;
    }
  }
  const fields: [QaIssue["field"], string][] = [["title", title || ""], ["body", stripNonProse(body || "")], ["tags", tags.join(" | ")]];
  for (const [field, text] of fields) {
    for (const rule of RULES) {
      if (rule.fields && !rule.fields.includes(field)) continue;
      rule.re.lastIndex = 0;
      let m = rule.re.exec(text);
      while (m && rule.code === "repeated_word" && LEGIT_DOUBLES.has(m[1])) m = rule.re.exec(text);
      if (m) issues.push({ code: rule.code, severity: rule.severity, field, message: rule.message, excerpt: excerptAround(text, m.index, m[0].length) });
    }
    TRANSLITERATED_SHOWS.lastIndex = 0;
    const show = TRANSLITERATED_SHOWS.exec(text);
    if (show) issues.push({ code: "transliterated_show", severity: "error", field, message: "اسم عرض/اتحاد مكتوب بالعربي بدل الإنجليزي", excerpt: excerptAround(text, show.index, show[0].length) });
    for (const c of loadCorrections()) {
      const re = correctionRegex(c);
      const m = re.exec(text);
      if (m) issues.push({ code: "known_wrong", severity: "error", field, message: `"${c.wrong}" → "${c.right}"${c.note ? ` (${c.note})` : ""}`, excerpt: excerptAround(text, m.index, m[0].length) });
    }
  }

  // A chant named in the headline without its quote marks: «… في نجاح هتاف ما» reads as «some chant»
  // while the body says هتاف "ما؟" (Steve Austin's «What?» chant, INCIDENTS #1536)
  {
    const chantRe = /(?:هتاف|هتافات|صيحة|صيحات|شعار)\s*["«“]([^"»”\n]{1,20})["»”]/g;
    for (const m of (body || "").matchAll(chantRe)) {
      const word = m[1].replace(/[؟?!.،]+$/, "").trim();
      if (!word) continue;
      const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const bare = new RegExp(`(?:هتاف|هتافات|صيحة|صيحات|شعار)\\s+${esc}(?=[\\s؟?!.،:]|$)`);
      if (bare.test(title || "")) { issues.push({ code: "title_unquoted_chant", severity: "error", field: "title", message: `اسم الهتاف «${word}» في العنوان من غير علامات تنصيص — بيتقري غلط`, excerpt: word }); break; }
    }
  }

  // A headline whose last word is a 2-3 letter stub that appears nowhere in the body: the quote was cut
  // mid-word («… وأنا لا أعل», INCIDENTS #832).
  const lastTitleWord = (title || "").trim().replace(/[.!؟?"»”'\s]+$/, "").split(/\s+/).pop() || "";
  // Whole 2-3 letter words a headline may legitimately end on although the body never uses them («شخص سيء», «عن قرب»)
  const WHOLE_SHORT_WORDS = new Set(["سيء", "سيئ", "قرب", "جيد", "جدا", "بعد", "قبل", "حقا", "فقط", "غدا", "أمس", "امس", "الان", "كثيرا", "قريب", "بعيد", "هناك", "هنا", "دائما", "أبدا", "ابدا", "معا", "منه", "معه", "لها", "له", "عنه", "عنها", "منها", "معها", "بها", "به", "فيه", "فيها", "عليه", "عليها", "لي", "مني", "معي", "بي", "لنا", "منا", "معنا", "لهم", "منهم", "معهم", "عنهم", "بهم", "ما", "مرة", "وقت", "يوم", "يرد"]);
  if (/^[ء-ي]{2,3}$/.test(lastTitleWord) && (title || "").length > 40 && !WHOLE_SHORT_WORDS.has(lastTitleWord)) {
    const stem = lastTitleWord.replace(/^(?:و|ف|ب|ل|ك)?(?:ال)?/, "");
    const bodyWords = stripNonProse(body || "").split(/[^ء-ي]+/);
    const inBody = bodyWords.some((w) => w === lastTitleWord || (stem.length >= 2 && w.replace(/^(?:و|ف|ب|ل|ك)?(?:ال)?/, "") === stem));
    if (!inBody) issues.push({ code: "title_cut_word", severity: "error", field: "title", message: "العنوان بينتهي بكلمة مبتورة مش موجودة في الخبر — الاقتباس اتقطع", excerpt: lastTitleWord });
  }

  // A cut word can also end up two letters long: «…وأنا متحمس جدا لر إلى أين ستصل الأمور» (INCIDENTS #868).
  // The one-letter rule above cannot see it, and no Arabic word of two letters starts with ل/ب/ك/ف
  // except the short words listed here — so anything else is the tail of a word the model cut.
  // «لف» (wrapping: «أثناء لف الأسلاك الشائكة حول ركبته») is a whole word, not a cut one (INCIDENTS #946)
  const SHORT_PREFIX_WORDS = new Set(["في", "فى", "فن", "فخ", "فم", "فض", "فك", "لف", "لص", "فر", "لا", "لم", "لن", "له", "لي", "لو", "لك", "لل", "لب", "لـ", "بـ", "به", "بك", "بي", "بل", "بن", "بو", "بث", "بد", "كم", "كي", "كو", "كن", "كل", "كب", "كف", "كـ"]);
  for (const [field, text] of fields) {
    const stub = /(?<![ء-ي])[لبكف][ء-ي](?![ء-ي])/g;
    let m: RegExpExecArray | null;
    while ((m = stub.exec(text))) {
      if (SHORT_PREFIX_WORDS.has(m[0])) continue;
      issues.push({ code: "truncated_word", severity: "error", field, message: `كلمة عربية مقطوعة من حرفين («${m[0]}») — اكتب الكلمة كاملة`, excerpt: excerptAround(text, m.index, m[0].length) });
      break;
    }
  }

  // Any present-tense dual verb («يخطفان»، «يحضران»، «سيلعبان»، «تقتحمان»), not only the listed ones (INCIDENTS #1157)
  for (const [field, text] of fields.slice(0, 2)) {
    const dual = presentDualVerb(text);
    if (dual) { issues.push({ code: "dual_form", severity: "error", field, message: `فعل مثنى («${dual}») ممنوع — اجمع الفعل («يخطفون»، «يحضرون»، «ستتواجه») أو كرر الاسم`, excerpt: dual }); }
  }

  // The same paragraph/bullet twice (a Gemini list slip: INCIDENTS #400). Compared without «و», spaces and punctuation.
  const lineKeys = new Set<string>();
  for (const line of stripNonProse(body || "").split(/\n+/)) {
    const key = line.replace(/[^\u0621-\u064Aa-zA-Z0-9]/g, "").replace(/و/g, "");
    if (key.length < 60) continue;
    if (lineKeys.has(key)) { issues.push({ code: "duplicate_paragraph", severity: "error", field: "body", message: "نفس الفقرة/النقطة مكررة مرتين", excerpt: line.slice(0, 80) }); break; }
    lineKeys.add(key);
  }

  // The same fact told twice in two prose sentences of a news story: «ونفذت الخطة في عرض Survivor Series 1998 عندما هزم ذا روك
  // المصارع مانكايند في نهائيات بطولة Deadly Game» then «وكان ذا روك قد فاز على مانكايند في نهائي بطولة Deadly Game في عرض
  // Survivor Series 1998» (The Rock story, INCIDENTS #1758). Results reports and live coverage repeat names by design, so skipped.
  if (!/^(?:نتائج|تغطية)/.test(title.trim())) {
    const dup = repeatedFactSentence(body || "");
    if (dup) issues.push({ code: "repeated_fact_sentence", severity: "error", field: "body", message: "نفس المعلومة مكتوبة مرتين في جملتين مختلفتين — احذف الجملة المكررة", excerpt: dup.slice(0, 120) });
  }

  // The same match block twice in a results report («المواجهة الثالثة: فاز موس على صامويل شو بالاستبعاد» copied as the
  // fourth match — TNA iMPACT 12 Nov, INCIDENTS #1274). Short lines slip under duplicate_paragraph's 60 letters, so whole
  // match blocks (result line + winner line) are compared, whatever their length.
  {
    const seen = new Set<string>();
    const blocks = (body || "").split(/\n(?=\s*\*\*(?:المواجهة|الحدث الرئيسي|النزال)[^*\n]*\*\*)/);
    for (const block of blocks.slice(1)) {
      const content = block.replace(/^\s*\*\*[^*\n]*\*\*/, "").replace(/\n-{3,}[\s\S]*$/, "");
      const key = content.replace(/[^\u0621-\u064Aa-zA-Z0-9]/g, "");
      if (key.length < 15) continue;
      if (seen.has(key)) { issues.push({ code: "duplicate_match", severity: "error", field: "body", message: "نفس النزال مكتوب مرتين في التقرير — احذف النسخة المكررة", excerpt: content.trim().slice(0, 80) }); break; }
      seen.add(key);
    }
  }

  // A phrase of 3+ words written twice back to back («…وتلك كانت الحقبة الذهبية، وتلك كانت الحقبة الذهبية» — Santino
  // Marella story, INCIDENTS #1017). dropRepeatedClause needs 7 words; this catches the short ones.
  for (const line of stripNonProse(body || "").split(/\n+/)) {
    const rep = findAdjacentRepeatedPhrase(line);
    if (rep) { issues.push({ code: "repeated_phrase", severity: "error", field: "body", message: "جملة قصيرة مكررة ورا بعض — اكتبها مرة واحدة", excerpt: rep }); break; }
  }

  // The same dated fact written twice in one sentence with a few words changed: «يذكر أن رينز هزم أندرتيكر لاحقا في عرض
  // WrestleMania 33 عام 2017، لكن السلسلة كانت قد انتهت بالفعل، ورومان رينز هزم أندرتيكر في WrestleMania 33 عام 2017»
  // (Carlito story, INCIDENTS #1248). dropRepeatedClause wants seven identical words; this one skips «في/عرض/لاحقا…».
  for (const line of stripNonProse(body || "").split(/\n+/)) {
    const rep = findRepeatedFact(line);
    if (rep) { issues.push({ code: "repeated_phrase", severity: "error", field: "body", message: "نفس المعلومة (بتاريخها) مكتوبة مرتين في نفس الجملة — اكتبها مرة واحدة", excerpt: rep }); break; }
  }

  // A result block whose prose says one wrestler won while the «الفائز» line names the other
  // (INCIDENTS #437: «حسم سوسا النتيجة» above «الفائز: إدي إدواردز»).
  for (const block of (body || "").split(/\n(?=\*\*المواجهة)/)) {
    const win = block.match(/الفائز(?:ة)?:\*{0,2}\s*([^\n]+)/);
    const said = block.match(/(?<![ء-ي])(?:حسم|حسمت|يحسم|تحسم|فاز|فازت)\s+([ء-ي]+(?:\s+[ء-ي]+)?)\s+(?:النتيجة|النزال|المواجهة)/);
    if (!win || !said) continue;
    const names = said[1].split(/\s+/).filter((w) => w.length > 2);
    if (names.length && !names.some((w) => win[1].includes(w.replace(/^ال/, "")))) {
      issues.push({ code: "winner_contradiction", severity: "error", field: "body", message: "النص بيقول فاز واحد وسطر «الفائز» بيقول التاني — راجع النتيجة من المصدر", excerpt: said[0] });
      break;
    }
  }

  // A finished match told in the present tense: «تواجه ار تروث وداميان بريست في نزال فردي» above «الفائز: داميان بريست»
  // — the writer turned «faced» into «تواجه/يواجه» (INCIDENTS #645). A result block narrates in the past: «واجه».
  for (const block of (body || "").split(/\n(?=\*\*(?:المواجهة|الحدث))/)) {
    if (!/^\*\*(?:المواجهة|الحدث)/.test(block) || !/الفائز|النتيجة:/.test(block)) continue;
    const m = block.match(/(?:^|\n|\.\s|،\s)(?:تواجه|يواجه)\s+(?!ال)[ء-ي]+(?:\s+[ء-ي]+){0,2}\s+و(?:داميان|[ء-ي]{3,})[^\n.]{0,40}\s+في\s+نزال/);
    if (m) { issues.push({ code: "result_present_tense", severity: "error", field: "body", message: "نزال انتهى مكتوب بالمضارع («تواجه … وداميان بريست») — اكتبه بالماضي: «واجه فلان فلان»", excerpt: m[0].trim().slice(0, 80) }); break; }
  }

  // «نزال فردي» above «الفائز: فريق موتور سيتي ماشين غانز» — a tag match labelled as a singles match
  // (INCIDENTS #672). A singles winner is never «فريق …».
  for (const block of (body || "").split(/\n(?=\*\*(?:المواجهة|الحدث))/)) {
    const head = block.match(/^\*\*(?:المواجهة|الحدث)[^\n]*?:\s*([^\n]*)\*\*/);
    const win = block.match(/الفائز(?:ة)?:\*{0,2}\s*([^\n]+)/);
    if (head && win && /نزال فردي/.test(head[1]) && /^فريق\s/.test(win[1].trim())) {
      issues.push({ code: "singles_label_team_winner", severity: "error", field: "body", message: "المواجهة مكتوبة «نزال فردي» والفائز «فريق …» — النزال فرق، صحح طبيعة المواجهة من سطر المصدر", excerpt: head[1].slice(0, 60) });
      break;
    }
  }

  // «**المواجهة الخامسة: نزال فردي**» with only «🏆 الفائزون: بانديدو وفرانشيسكو أكيرا» under it, while the
  // sentence of that match sat above the heading, after the «---» (CMLL Domingo Familiar 22-11: INCIDENTS #1500).
  // A match heading always has its own sentence before its result line; one that goes straight to 🏆/🤝 lost it
  // or had it moved into the section before (CMLL 6-11 lost a winner the same way).
  {
    const bare = (body || "").match(/^\*\*(?:المواجهة|الحدث)[^\n]*\*\*[ \t]*\n(?:[ \t]*\n)*[ \t]*(?:🏆|🤝)[^\n]*/m);
    if (bare) issues.push({ code: "match_without_text", severity: "error", field: "body", message: "مواجهة تحت عنوانها سطر النتيجة بس من غير جملة النزال (الجملة ضاعت أو اتكتبت فوق العنوان) — كل مواجهة: العنوان، ثم جملة النزال من سطر المصدر، ثم سطر الفائز", excerpt: bare[0].replace(/\n+/g, " / ").slice(0, 80) });
  }
  // «نزال فردي» above «الفائزون: بانديدو وفرانشيسكو أكيرا» — a plural/dual winners label is never a singles match (#1500).
  for (const block of (body || "").split(/\n(?=\*\*(?:المواجهة|الحدث))/)) {
    const head = block.match(/^\*\*(?:المواجهة|الحدث)[^\n]*?:\s*([^\n]*)\*\*/);
    if (head && /نزال فردي/.test(head[1]) && /الفائز(?:ون|ين|ان|ات|تان):/.test(block)) {
      issues.push({ code: "singles_label_team_winner", severity: "error", field: "body", message: "المواجهة مكتوبة «نزال فردي» وسطر الفائز بالجمع («الفائزون») — النزال فرق، صحح طبيعة المواجهة من سطر المصدر", excerpt: head[1].slice(0, 60) });
      break;
    }
  }

  // «نزال فردي» in the heading but the paragraph under it says «نزال ثلاثي/رباعي/فرق» — the label contradicts
  // the match itself (MLW Fusion results, Jumbo vs Jumbo Martinez and Breaux Keller: INCIDENTS #1113).
  for (const block of (body || "").split(/\n(?=\*\*(?:المواجهة|الحدث))/)) {
    const head = block.match(/^\*\*(?:المواجهة|الحدث)[^\n]*?:\s*([^\n]*)\*\*/);
    if (!head || !/نزال فردي/.test(head[1])) continue;
    const rest = block.slice(block.indexOf("\n"));
    if (/نزال\s+(?:ثلاثي|رباعي|خماسي|فرق|غير متكافئ|الفرق)/.test(rest)) {
      issues.push({ code: "singles_label_multi_body", severity: "error", field: "body", message: "المواجهة مكتوبة «نزال فردي» والفقرة تحتها بتقول «نزال ثلاثي/فرق» — صحح العنوان حسب سطر المصدر", excerpt: head[1].slice(0, 60) });
      break;
    }
  }

  // «نزال فرق سداسي» above a winners line with four names: 4 vs 4 is «نزال فرق ثماني» (INCIDENTS #689).
  // Four glossary names in the winners line can't be a 3-on-3 match.
  for (const block of (body || "").split(/\n(?=\*\*(?:المواجهة|الحدث))/)) {
    const head = block.match(/^\*\*(?:المواجهة|الحدث)[^\n]*?:\s*([^\n]*)\*\*/);
    const win = block.match(/الفائز(?:ون|ين|ات|ة)?:\*{0,2}\s*([^\n]+)/);
    if (!head || !win || !/فرق سداسي/.test(head[1]) || /^فريق\s/.test(win[1].trim())) continue;
    // Indie names are not in the glossary: also count the names joined by « و»/«،» (INCIDENTS #938).
    // Two one-word pieces in a row are one name whose surname starts with «و» («شيلبي وايلدر», «آرون وولف»).
    let joined = 0, lastSingle = false;
    for (const part of win[1].replace(/\*/g, "").replace(/،\s*/g, " و").split(/\s+و(?=[\u0621-\u064A])/)) {
      const words = part.trim().split(/\s+/).filter(Boolean).length;
      if (!words) continue;
      if (words === 1 && lastSingle) { lastSingle = false; continue; }
      joined++; lastSingle = words === 1;
    }
    if (!/[()（]/.test(win[1]) && (glossaryNamesIn(win[1]) >= 4 || joined >= 4)) {
      issues.push({ code: "team_size_label", severity: "error", field: "body", message: "المواجهة مكتوبة «نزال فرق سداسي» والفائزين أربعة — ٤ ضد ٤ هو «نزال فرق ثماني»", excerpt: head[1].slice(0, 60) });
      break;
    }
  }

  // The heading's team size contradicts the paragraph under it: «نزال فرق سداسي» over
  // «… في نزال فرق عشاري» (EVE 157, a 10-woman tag — INCIDENTS #1136).
  for (const block of (body || "").split(/\n(?=\*\*(?:المواجهة|الحدث))/)) {
    const head = block.match(/^\*\*(?:المواجهة|الحدث)[^\n]*?:\s*([^\n]*)\*\*/);
    const hs = head?.[1].match(/فرق\s+(سداسي|ثماني|عشاري)/);
    if (!head || !hs) continue;
    const bs = block.slice(head[0].length).match(/نزال\s+(?:فرق\s+|ال)?(سداسي|ثماني|عشاري)/);
    if (bs && bs[1] !== hs[1]) {
      issues.push({ code: "team_size_label", severity: "error", field: "body", message: `المواجهة مكتوبة «نزال فرق ${hs[1]}» والفقرة تحتها بتقول «${bs[1]}» — صحح العنوان حسب عدد المصارعين في سطر المصدر`, excerpt: head[1].slice(0, 60) });
      break;
    }
  }

  // A weekly show on a date that isn't its day: «AEW Dynamite يوم الثامن والعشرين من سبتمبر»
  // (a Monday) — the tribute Dynamite was the 30th; the writer made the date up (INCIDENTS #151).
  const wrongDay = showOnWrongWeekday(body || "");
  if (wrongDay) issues.push({ code: "show_wrong_day", severity: "error", field: "body", message: "تاريخ العرض مش في يومه الأسبوعي — راجع التاريخ من المصدر", excerpt: wrongDay });
  const badWeekday = weekdayNotOnDate(`${title || ""}\n${body || ""}`);
  if (badWeekday) issues.push({ code: "weekday_mismatch", severity: "error", field: "body", message: "اسم اليوم مش مطابق للتاريخ — صحح اليوم من التاريخ", excerpt: badWeekday });

  // A wrestler teamed with himself: «فليتشر … سيتعاون مع كايل فليتشر» (the source wrote «Fletcher will team with Fletcher» — INCIDENTS #602)
  const selfPartner = selfPartnered(`${title || ""}\n${body || ""}`);
  if (selfPartner) issues.push({ code: "self_partner", severity: "error", field: "body", message: "المصارع متعاون مع نفسه — اسم الشريك غلط أو مكرر، احذفه أو اكتب «شريكه»", excerpt: selfPartner });

  // A results story of one federation naming another one's titles: «ACW Mischief Night … بطولة AEW الوطنية» (INCIDENTS #731)
  if (/\bACW\b/.test(title || "") && !/\bAEW\b/.test(title || "") && /(?:بطولة|لقب|حزام)\s+AEW\b/.test(body || "")) issues.push({ code: "federation_mismatch", severity: "error", field: "body", message: "العنوان عن ACW والنص بيقول «بطولة AEW» — اسم الاتحاد غلط", excerpt: ((body || "").match(/(?:بطولة|لقب|حزام)\s+AEW[^\n]{0,20}/) || [""])[0] });

  // Dropped hamzas across the text = a broken Gemini draft: retranslate it.
  // No «ف» prefix («روب فان دام»), and «ان» before a number is «N-1 Victory», not «أن».
  const HAMZALESS = /(?<![\u0621-\u064A])[وبل]?(?:ان|انه|انها|انهم|اذا|اشار|اشارت|اكد|اكدت|اطلق|اضاف|اوضح|اكثر|ايضا|اخر|امام|اصبح|اصبحت|اعلن|اعلنت|تاثير|اسلوب|اثار|اثارت|اثارة|اقدم|اقدمت|اقامة|اقصائية|اقصائي|الامر|اقل|اربعة|اجنحة|اعادت|اعاد|الانجاز|ازمة|اصدار|اسماء|امريكا|ابرزها|ابرز|اضافة|اسقاطها|اسقاط|اهم|اخرى|اخيرا|اولى|اكبر|احدى|اصيب|اصابة|اصابات|اعلى|احداث|اظهر|اظهرت|اعتبر|اعتبرت|اراد|ارادت)(?![\u0621-\u064A]|[\s-]*(?:\d|واحد))/g;
  const hamzaless = ((body || "") + " " + (title || "")).match(HAMZALESS) || [];
  if (hamzaless.length >= 3) issues.push({ code: "hamza_dropped", severity: "error", field: "body", message: `همزات ساقطة في ${hamzaless.length} مواضع — النص يحتاج إعادة ترجمة`, excerpt: hamzaless.slice(0, 6).join("، ") });

  const t = title || "";
  // Show/federation names legitimately stay English, so judge by how many real
  // Arabic words the headline has rather than by its Latin letter ratio.
  const arabicWords = t.split(/\s+/).filter(w => new RegExp(`[${AR}]{2,}`).test(w)).length;
  if (arabicWords < 3) issues.push({ code: "title_not_arabic", severity: "error", field: "title", message: "العنوان مش جملة عربية (أقل من 3 كلمات عربية)", excerpt: t });
  if (t.length > 0 && t.length < 25) issues.push({ code: "title_too_short", severity: "warning", field: "title", message: "العنوان قصير جدًا", excerpt: t });
  // "AEW Collision-9-2026": a source date like 9/23/2026 mangled into a slug-ish fragment
  if (/[A-Za-z]-\d{1,2}-\d{4}|\d{1,2}\/\d{1,2}\/\d{4}/.test(t)) issues.push({ code: "mangled_date", severity: "error", field: "title", message: "تاريخ مكتوب بصيغة غير عربية أو مكسور في العنوان (الصيغة المعتمدة: 23 سبتمبر 2026)", excerpt: t });
  // INCIDENTS #1378: «إخبار زوي سيرانو قبل… بأن WWE…» — an English passive («X was told») turned into a verbal noun that opens the headline.
  if (/^(?:إخبار|إبلاغ|إعلام|تبليغ)\s+(?!(?:عن|حول)\s)/.test(t)) issues.push({ code: "title_verbal_noun_passive", severity: "error", field: "title", message: "العنوان بيبدأ بمصدر («إخبار فلان بأن…») منقول من مبني للمجهول إنجليزي — ابدأ بالفاعل أو صاحب الكلام («زوي سيرانو: WWE أخبرتني…»)", excerpt: t });
  if (/^(تصريحات نارية|صدمة مدوية|ليلة نارية|اعترافات صادمة|مفاجأة كبرى)/.test(t)) issues.push({ code: "title_cliche", severity: "error", field: "title", message: "بادئة كليشيه ممنوعة", excerpt: t });
  // «نجم TNA يجذب اهتمام أطراف خارجية…» hid the name the story is about (live 2026-10-27, George Iceman): the
  // guide already asks for the wrestler's name in the headline, so the writer retries with the source's name.
  // Only when the phrase goes straight into a verb: «نجم WWE السابق جيمس إلسورث يؤكد…» and «بطلة WWE NXT
  // كيلاني جوردان تواجه…» DO name the wrestler, and the old pattern blocked both (live 2026-10-28) — a
  // blocking+retryable code that fires on a good headline wastes a rewrite and can hold the story.
  const vagueSubject = /^(?:نجم|نجمة|مصارع|مصارعة|موهبة|أسطورة|بطل|بطلة)\s+(?:WWE|AEW|TNA|NJPW|ROH|MLW|AAA|CMLL|UFC|GCW)\b(.*)$/.exec(t);
  if (vagueSubject) {
    const afterPromo = vagueSubject[1]
      .replace(/^\s+(?:السابق|السابقة|الحالي|الحالية|المخضرم|المخضرمة|الأسطوري|الأسطورية|الشهير|الشهيرة|الأسبق|الأمريكي|الأمريكية|المكسيكي|المكسيكية|الياباني|اليابانية|الأسترالي|الأسترالية|الإنجليزي|الإنجليزية|الكندي|الكندية|الفرنسي|الفرنسية)+/, "")
      .trim();
    const firstWord = afterPromo.split(/\s+/)[0] || "";
    const genericVerb = /^(?:يجذب|تجذب|يريد|تريد|يكشف|تكشف|يعلن|تعلن|يتحدث|تتحدث|يواجه|تواجه|يعود|تعود|ينتظر|تنتظر|يرفض|ترفض|يخسر|تخسر|يفوز|تفوز|يستعد|تستعد|يطلب|تطلب|يؤكد|تؤكد|يحسم|تحسم|يخطط|تخطط|يغادر|تغادر|ينضم|تنضم|يوضح|توضح|يهاجم|تهاجم|يرد|ترد|يثير|تثير|يقرر|تقرر|يلمح|تلمح|يحدد|تحدد|يترقب|يتحول|يحضر|يحذر|يحقق|يشارك|يستبعد|يبدأ|يستمر|يفكر|يواصل|يتعرض|يستضيف)$/;
    if (!afterPromo || genericVerb.test(firstWord)) issues.push({ code: "vague_title_subject", severity: "error", field: "title", message: "العنوان من غير اسم الشخص («نجم TNA…») — اكتب اسم المصارع اللي في الخبر", excerpt: t });
  }
  // «تومي دريمر: نجم WWE RAW هذا يحتاج إلى دفعة قوية» kept the source's «This WWE Raw Star» and hid Joe Hendry (INCIDENTS #1891)
  if (/(?<![ء-ي])[وبل]?(?:نجم|نجمة|مصارع|مصارعة|بطل|بطلة|أسطورة)\s+(?:[A-Za-z]+\s+){1,3}(?:السابق\s+|السابقة\s+)?(?:هذا|هذه)(?![ء-ي])/.test(t)
    || /(?<![ء-ي])[وبل]?(?:هذا|هذه)\s+(?:النجم|النجمة|المصارع|المصارعة)(?![ء-ي])/.test(t)) issues.push({ code: "vague_title_subject", severity: "error", field: "title", message: "العنوان بيقول «نجم WWE RAW هذا» من غير اسمه — اكتب اسم المصارع اللي في الخبر («تومي دريمر: جو هندري يحتاج إلى دفعة قوية»)", excerpt: t });
  // «بيج كاس يكشف أن نجم WWE السابق قاده إلى مصحة التعافي» hid Shannon Moore in the middle of the headline (INCIDENTS #1893)
  if (/(?<![ء-ي])[وف]?(?:أن|إن|لأن)\s+(?:نجم|نجمة|مصارع|مصارعة|بطل|بطلة|أسطورة)\s+(?:WWE|AEW|TNA|NJPW|ROH|MLW|AAA|CMLL|UFC|GCW)(?:\s+(?:RAW|NXT|SmackDown))?(?:\s+(?:السابق|السابقة|الحالي|الحالية|الشهير|الشهيرة|الأسبق|الصاعد|الصاعدة))*\s+(?:(?!جيه)[ء-ي]{3,}(?:ه|ها)|كان|كانت|هو|هي|سيكون|ستكون|يستحق|تستحق|ساعد|ساعدت|أنقذ|أنقذت|رفض|رفضت|طلب|طلبت)(?![ء-ي])/.test(t)) issues.push({ code: "vague_title_subject", severity: "error", field: "title", message: "العنوان بيقول «أن نجم WWE السابق…» من غير اسمه — اكتب اسم المصارع اللي في الخبر («بيج كاس يكشف أن شانون مور قاده إلى مصحة التعافي»)", excerpt: t });
  // «راكيل رودريغيز تتمنى لو أنها حصلت على نهاية واضحة لقصتها مع العضو السابق في فريق ذا جادجمنت داي» copied the
  // source's teaser and hid the one name the story is about (Carlito) — a headline that ends on «the former member of
  // <group>» must name him. Blocking+retryable: the writer retries with the name (INCIDENTS #1271). A name right after
  // the group («…في فريق ذا شيلد دين أمبروز يعود») is longer than the four words allowed after «فريق».
  if (/(?:^|\s)(?:ب|ل|و|مع\s+)?(?:ال)?(?:عضو|عضوة|زميل|زميلة|شريك|شريكة|رفيق|رفيقة)\s+(?:ال)?سابق(?:ة)?\s+(?:في|ب|لـ?)\s*(?:فريق|مجموعة|جماعة|تحالف|ثنائي)(?:\s+\S+){1,4}$/.test(t)) issues.push({ code: "unnamed_person_title", severity: "error", field: "title", message: "العنوان بيقول «العضو السابق في فريق…» من غير اسمه — اكتب اسم الشخص اللي في الخبر", excerpt: t });
  // «ري ميستيريو يقدم العضو الجديد لفريق المكسيك» — the headline hides who joined (Rey Fénix; INCIDENTS #1293)
  if (/(?<![ء-ي])[وبل]?(?:ال|لل)(?:عضو|عضوة|منضم|منضمة|وافد|وافدة)\s+(?:ال)?جديد(?:ة)?(?![ء-ي])/.test(t)) issues.push({ code: "unnamed_person_title", severity: "error", field: "title", message: "العنوان بيقول «العضو الجديد» من غير اسمه — اكتب اسم المصارع («ري ميستيريو يقدم ري فينيكس عضوا جديدا في فريق المكسيك»)", excerpt: t });
  // «نتائج عرض CMLL Viernes Espectacular: لم شمل سكاي تيم وظهور يوتا تسوجي» named a wrestler the text never mentions,
  // and «كارل فريدريكس يكشف … دعم تريبل إتش لإدارة ترامب» put a name on what the text calls «مسؤولي الاتحاد»: every
  // glossary name in a headline must be in the story (INCIDENTS #1294)
  for (const name of titleNamesMissingFromBody(t, body || "")) issues.push({ code: "title_name_not_in_body", severity: "error", field: "title", message: `العنوان فيه «${name}» والنص مفيهوش الاسم ده خالص — يا تكتب في النص اللي حصل معاه زي المصدر، يا تشيل الاسم من العنوان`, excerpt: name });
  {
    const hidden = teaserTitleHidesName(t, body || "");
    if (hidden) issues.push({ code: "unnamed_person_title", severity: "error", field: "title", message: `العنوان بيقول «أحد نجوم…» والنص نفسه بيسميه «${hidden}» — اكتب الاسم في العنوان`, excerpt: hidden });
  }
  // «قرب انتهاء عقد نجمة أخرى في اتحاد TNA» — the headline hides who the story is about (INCIDENTS #1287)
  if (/(?<![ء-ي])(?:ال)?(?:نجم|نجمة|مصارع|بطل|بطلة)\s+(?:آخر|أخرى)(?![ء-ي])/.test(t)) issues.push({ code: "unnamed_person_title", severity: "error", field: "title", message: "العنوان بيقول «نجمة أخرى/نجم آخر» من غير اسم — اكتب اسم المصارع اللي في الخبر («قرب انتهاء عقد كسيا بروكسايد مع اتحاد TNA»)", excerpt: t });
  // «تعاقد مصارعين اثنين مع AEW بعد رحيلهم عن TNA» hid who signed (Mance Warner and Steph De Lander, named in the
  // text): a headline that counts unnamed wrestlers must write their names (INCIDENTS #1629)
  if (/(?<![ء-ي])[وبل]?(?:ال)?(?:مصارعين|مصارعتين|مصارعات|نجوم|نجمات|لاعبين)\s+(?:اثنين|اثنان|اثنتين|اثنتان|ثلاثة|ثلاث|أربعة|أربع|خمسة)(?![ء-ي])/.test(t)) issues.push({ code: "unnamed_person_title", severity: "error", field: "title", message: "العنوان بيعدّ المصارعين («مصارعين اثنين») من غير أسمائهم — اكتب الأسماء اللي في الخبر («AEW تضم مانس وارنر وزوجته ستيف دي لاندر رسميا»)", excerpt: t });
  // «تافيون هايتس ومايلز بورن يحددان نوع مواجهتهم…» hid the one fact of the story (a Weapons Wild match, picked by a
  // wheel): a headline that only says a match type was set must say which one (INCIDENTS #922)
  if (/(?:^|\s)(?:يحدد|يحددان|تحدد|تحددان|يحددون|تحديد|يكشف|يكشفان|تكشف|الكشف\s+عن|الإعلان\s+عن|يعلن\s+عن|الاستقرار\s+على)\s+(?:نوع|شرط|طبيعة|شكل)\s+(?:مواجهت|نزال|المواجهة|النزال|مباراة|المباراة)/.test(t)) issues.push({ code: "hidden_stipulation_title", severity: "error", field: "title", message: "العنوان بيقول إن نوع النزال اتحدد من غير ما يقول هو إيه — اكتب نوع النزال نفسه في العنوان (مثلا «نزال Weapons Wild بين…»)", excerpt: t });
  // «إشارة محتملة لمواجهة جديدة أخرى في عرض WWE Crown Jewel 2026» and «الإعلان عن نزال جديد في عرض…» hid who is in the
  // match — the only fact of the story: an announced/advertised match must be named in the headline (INCIDENTS #930)
  if (/(?:^|\s)(?:إشارة|إشارات|تلميح|تلميحات|مؤشر|مؤشرات|الإعلان\s+عن|إضافة|تأكيد|تقارير\s+عن)\s+(?:محتملة?\s+)?(?:إلى\s+)?ل?(?:مواجهة|نزال|مباراة)\s+(?:جديدة?|أخرى|آخر|مرتقبة?|كبرى?)(?:\s|$)/.test(t) && !/(?:^|\s)(?:بين|ضد|أمام)\s/.test(t)) issues.push({ code: "hidden_match_title", severity: "error", field: "title", message: "العنوان بيقول إن فيه نزال جديد من غير ما يقول بين مين — اكتب طرفي النزال في العنوان (مثلا «نزال غونتر ضد فين بالور في عرض…»)", excerpt: t });
  // A federation is not a championship: «مصارعو AEW يعتقدون أن NJPW بطولة سهلة» (live 2026-10-28) — the source said NJPW is
  // an easy *in* and the headline turned the company into a title. Blocking+retryable: the writer rewords it (INCIDENTS #933).
  if (/(?<![A-Za-z])(?:NJPW|WWE|AEW|TNA|ROH|MLW|AAA|CMLL|UFC|GCW)\s+بطولة/.test(t)) issues.push({ code: "federation_as_championship", severity: "error", field: "title", message: "اسم الاتحاد متبوع بـ«بطولة» — الاتحاد مش بطولة (اكتب «الوصول إلى NJPW سهل» أو اسم البطولة الحقيقي)", excerpt: t });
  // A quip lifted word for word into the headline: «...في دار أيتام بالمكسيك على ما أعتقد» (INCIDENTS #299)
  if (/على ما (?:أعتقد|أظن)|(?:^|\s)(?:أعتقد|أظن)$/.test(t)) issues.push({ code: "title_first_person", severity: "error", field: "title", message: "العنوان فيه تحفظ بصيغة المتكلم منقول حرفيًا من تصريح ساخر — اكتب العنوان بصيغة الخبر", excerpt: t });
  // «تقرير نسب المشاهدة والتقييمات لعرض WWE NXT 2026» — says nothing about which night (INCIDENTS #299)
  // A date in the headline that the story never gives: «…WWE Royal Rumble (26 أكتوبر)» on a story about an old show — Gemini used the publish day (INCIDENTS #850)
  for (const dm of t.matchAll(/(?<!\d)(\d{1,2})\s+(يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)/g)) {
    if (!bodyGivesDay(body || "", +dm[1], dm[2]) && !sourceGivesDay(opts.source || "", +dm[1], dm[2])) issues.push({ code: "title_date_not_in_body", severity: "error", field: "title", message: "تاريخ في العنوان مش مذكور في نص الخبر — احذفه أو اكتب التاريخ الصحيح من المصدر", excerpt: dm[0] });
  }
  if (/^تقرير (?:أرقام|نسب)/.test(t) && !/\d{1,2} (?:يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)|الليلة|الماضي|الأخير/.test(t)) issues.push({ code: "ratings_title_no_date", severity: "error", field: "title", message: "عنوان تقرير المشاهدة من غير تاريخ العرض — اكتب اليوم والشهر (مثل: بتاريخ 29 سبتمبر)", excerpt: t });

  const prose = stripNonProse(body || "");

  // A headline's anniversary count contradicts the text: «مرور عام على إصابته» over a body that says
  // «العام الثاني»/«24 شهرا»/«عامين» (Chris Bey's two-year anniversary — INCIDENTS #874). Blocking: the
  // writer must read the source's own duration and use it in both places.
  const oneYear = /(?:مرور|ذكرى|بعد)\s+(?:عام(?!ين|ان|ا)(?![ء-ي])|سنة(?![ء-ي])|سنه(?![ء-ي]))/.test(t);
  if (oneYear) {
    const twoYears = /(?:العام|السنة|السنه)\s+(?:الثاني|الثانية|الثانى|الثانيه)|(?<![\d])(?:24|٢٤)\s*شهر|(?:^|\s)(?:عامين|عامان|سنتين|بعامين|بسنتين)(?![ء-ي])/;
    const sentence = prose.split(/(?<=[.!؟])\s+|\n+/).find((s) => /(?:مرور|مرت|ذكرى|منذ|أتم|أكمل)/.test(s) && twoYears.test(s));
    if (sentence) issues.push({ code: "title_period_mismatch", severity: "error", field: "title", message: "العنوان بيقول «مرور عام» والنص بيقول عامين/24 شهرا — اكتب المدة الصح اللي في المصدر في العنوان والنص", excerpt: sentence.replace(/\s+/g, " ").trim().slice(0, 90) });
  }
  const englishRun = prose.match(/(?:\b[A-Za-z][A-Za-z'’-]*\b[\s,]+){10,}/);
  if (englishRun) issues.push({ code: "english_sentence", severity: "warning", field: "body", message: "جملة إنجليزية كاملة داخل النص", excerpt: englishRun[0].slice(0, 80) });
  // «ومن المتوقع أن تضفي هذه الأسماء مزيدا من الإثارة على هذا النزال» — a hype closer the source never says (INCIDENTS #1314).
  const hype = (body || "").match(/[^.\n]{0,60}(?:أن|ان) (?:تضفي|يضفي|تضيف|يضيف|تمنح|يمنح)[^.\n]{0,50}(?:مزيدا|المزيد) من (?:الإثارة|الحماس|التشويق|الندية)[^.\n]{0,80}/);
  if (hype) issues.push({ code: "hype_closing", severity: "error", field: "body", message: "جملة حماس من عندك («تضفي مزيدا من الإثارة») مش في المصدر — احذفها", excerpt: hype[0].trim().slice(0, 90) });
  // «Fans can check out the lineup here» is a link in the source, not a fact: «يمكن للجماهير الاطلاع على قائمة النزالات عبر الموقع الرسمي» / «يمكنكم متابعة التغطية عبر موقعنا» (INCIDENTS #1314).
  const linkClaim = (body || "").match(/(?:يمكن\S*|بإمكان\S*)\s+(?:لل\S+\s+)?(?:الاطلاع على|متابعة)\s+[^.\n]{0,60}?(?:قائمة|بطاقة|التغطية|النتائج|تفاصيل|أحداث(?![^.\n]*(?:مباشر|بث))|ملخص|ما فات)[^.\n]{0,60}?(?:عبر|على|من خلال|في)\s+(?:الموقع الرسمي|موقعنا|موقع\S* الرسمي)/);
  // The source's own coverage written as ours: «تتوفر تغطية حية للعرض عبر موقعنا… عبر قناة اليوتيوب الخاصة بنا»
  // (Fightful's «Fightful will have live coverage… post-show on YouTube», AEW Collision preview 21/11).
  const selfPromo = (body || "").match(/[^.\n]{0,60}(?:(?:عبر|على|في|من خلال)\s+(?:موقعنا|قناتنا|صفحتنا|حساباتنا)|(?:قناة|صفحة|موقع|بودكاست|برنامج)\s+(?:اليوتيوب\s+)?(?:ال)?خاص(?:ة)?\s+بنا|(?<![ء-ي])(?:تغطيتنا|بودكاستنا|برنامجنا)(?![ء-ي]))[^.\n]{0,40}/);
  if (selfPromo) issues.push({ code: "source_self_promo", severity: "error", field: "body", message: "تغطية/قناة الموقع المصدر مكتوبة كأنها بتاعتنا («عبر موقعنا/قناتنا») — احذف الجملة", excerpt: selfPromo[0].trim().slice(0, 90) });
  if (linkClaim) issues.push({ code: "reader_link_claim", severity: "error", field: "body", message: "جملة «تقدروا تشوفوا القائمة/التغطية على الموقع» جاية من رابط «here» في المصدر — احذفها", excerpt: linkClaim[0].slice(0, 90) });
  if (prose.replace(/\s/g, "").length < 250) issues.push({ code: "body_too_short", severity: "error", field: "body", message: "نص الخبر قصير جدًا أو فاضي", excerpt: prose.slice(0, 80) });
  if (((body || "").match(/\*\*/g) || []).length % 2 === 1) issues.push({ code: "broken_bold", severity: "warning", field: "body", message: "تنسيق ** غير مقفول", excerpt: "" });

  // A results block whose winner isn't in its own match text: «تاركة بصمتها في النزال، تفوق آلان على…
  // 🏆 الفائزة: شانتل جوردان», «حسمتها النتيجة لصالح المنتصرة» with no names (EVE 2/10 — INCIDENTS #269)
  const lost = winnersNotInMatch(body || "");
  if (lost.length) issues.push({ code: "winner_not_in_match", severity: "error", field: "body", message: `الفائز مش مذكور في وصف نزاله (${lost.length}) — اكتب النزال من المصدر بأسماء الطرفين`, excerpt: lost.slice(0, 3).join("، ") });

  // «ارتفع عدد مشاهدي وتقييمات عرض NXT» while the same story says the rating fell («منخفضا عن تقييم 0.11»):
  // viewers and the demo rating moved in opposite ways and one sentence claimed both rose (INCIDENTS #1628).
  const mixedMove = prose.match(/(ارتفع|ارتفعت|ارتفاع|زاد|زادت|زيادة|انخفض|انخفضت|انخفاض|تراجع|تراجعت)\s+(?:في\s+)?(?:عدد\s+|نسب[ةه]?\s+)?(?:مشاهد[يا]\S*|المشاهد\S*)\s+و\s*(?:ال)?تقييم(?:ات)?/);
  if (mixedMove) {
    const up = /^(ارتفع|ارتفعت|ارتفاع|زاد|زادت|زيادة)$/.test(mixedMove[1]);
    const opposite = up ? /(?:منخفض|انخفض|تراجع)/ : /(?:مرتفع|ارتفع|زيادة)/;
    if (opposite.test(prose.replace(mixedMove[0], ""))) {
      issues.push({ code: "viewership_direction_mixed", severity: "error", field: "body", message: "الخبر بيقول إن المشاهدين والتقييم الاتنين اتحركوا في نفس الاتجاه، وهو نفسه بيقول إن واحد منهم اتحرك عكسه — افصل الاتنين: المشاهدين ارتفعوا/انخفضوا، والتقييم ارتفع/انخفض", excerpt: mixedMove[0] });
    }
  }

  const titleDay = t.match(/\((\d{1,2}) ([ء-ي]+) (\d{4})\)/);
  if (titleDay) {
    const bodyDays = [...prose.matchAll(new RegExp(`(\\d{1,2}) ${titleDay[2]}`, "g"))].map(m => m[1]);
    if (bodyDays.length && !bodyDays.includes(titleDay[1])) {
      issues.push({ code: "title_body_date", severity: "warning", field: "title", message: `تاريخ العنوان (${titleDay[1]}) غير موجود في النص (${[...new Set(bodyDays)].join("، ")})`, excerpt: t });
    }
  }
  return issues;
}

/**
 * Deterministic fixes for defects with exactly one correct repair. Safe to run
 * repeatedly (idempotent) and on published articles. Anything needing judgment
 * (gender agreement, meaning, which spelling is right) is left to the AI copy
 * editor and editorial/corrections.json.
 */
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const AR_ORDINALS = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة",
  "الحادية عشرة", "الثانية عشرة", "الثالثة عشرة", "الرابعة عشرة", "الخامسة عشرة", "السادسة عشرة", "السابعة عشرة", "الثامنة عشرة", "التاسعة عشرة", "العشرون"];

/**
 * A results report where some matches got only a «---» separator instead of their
 * «**المواجهة N: …**» heading (wXw Extreme Wrestling Party 25/09: matches 2, 3 and 6).
 * Give each one a heading and renumber every «المواجهة» heading in order.
 */
export function headUnheadedMatches(text: string): string {
  const HEADING = /^\*\*المواجهة\s/;
  const lines = text.split("\n");
  if (!lines.some(l => HEADING.test(l.trim()))) return text;
  // Only touch reports that really have a match without a heading.
  const unheaded = (i: number) => {
    if (!/^-{3,}$/.test(lines[i].trim())) return false;
    let j = i + 1;
    while (j < lines.length && !lines[j].trim()) j++;
    const next = (lines[j] || "").trim();
    if (!next || next.startsWith("**") || next.startsWith("🏆")) return false;
    return lines.slice(j + 1, j + 4).some(l => l.trim().startsWith("🏆"));
  };
  // A match written as a bare result paragraph straight after a finished match («فاز ليو راش على … بالاستبعاد»
  // between «المواجهة الرابعة» and «السادسة» in the PRODUCE Volume 5 report): same missing heading.
  const bare = new Set<number>();
  let prevEnded = false;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) continue;
    if (t.startsWith("🏆")) { prevEnded = true; continue; }
    if (prevEnded && /^(?:فاز|فازت|حقق|حققت)\s/.test(t)) { bare.add(i); continue; }
    prevEnded = false;
  }
  if (!lines.some((_, i) => unheaded(i)) && !bare.size) return text;
  const ORDINAL = new RegExp(`^(\\*\\*المواجهة\\s+)(?:${[...AR_ORDINALS].sort((a, b) => b.length - a.length).join("|")}|\\d+)`);
  let n = 0;
  for (let i = 0; i < lines.length && n < AR_ORDINALS.length; i++) {
    const line = lines[i].trim();
    if (HEADING.test(line)) {
      // Renumber only the ordinal; keep «(نزال فردي): …» and the rest as written.
      if (ORDINAL.test(line)) lines[i] = line.replace(ORDINAL, `$1${AR_ORDINALS[n]}`);
      n++;
    } else if (unheaded(i)) {
      lines[i] = `**المواجهة ${AR_ORDINALS[n]}**\n`;
      n++;
    } else if (bare.has(i)) {
      lines[i] = `**المواجهة ${AR_ORDINALS[n]}**\n\n${lines[i]}`;
      n++;
    }
  }
  return lines.join("\n");
}

const FILLER_NOUNS = "مواجهات|نزالات|أحداثا|منافسات";
const FILLER_ADJ = "حماسية|نارية|مثيرة|قوية";

/**
 * A finished show's results title that only names the match («نتائج عرض AAA on FOX (26
 * سبتمبر 2026): مستر إغوانا في مواجهة تيروس») says nothing the reader came for. When the
 * report's own 🏆 lines name one side as the winner, state the outcome instead.
 */
/**
 * Counts in a title are written in words: «عرض AEW All Out: 3 أمور كرهناها» rendered with
 * the 3 flipped to the wrong side of the English name (bidi), unreadable (owner, 2026-09-27,
 * INCIDENTS #85). Numbers 3–10 take the opposite gender of the counted noun's singular,
 * so only nouns whose gender is known are converted; others are left for Gemini's rule.
 */
const NUM_WORDS: Record<string, [string, string]> = { // [before a masculine noun, before a feminine noun]
  "3": ["ثلاثة", "ثلاث"], "4": ["أربعة", "أربع"], "5": ["خمسة", "خمس"], "6": ["ستة", "ست"], "7": ["سبعة", "سبع"],
  "8": ["ثمانية", "ثماني"], "9": ["تسعة", "تسع"], "10": ["عشرة", "عشر"],
};
const MASC_PLURALS = "أمور|أشياء|أسباب|عروض|نزالات|مصارعين|نجوم|أسئلة|أيام|أشهر|أعوام|أسابيع|ألقاب|أبطال|فرق|دروس|أخطاء|أسرار|تغييرات|أحداث|أسماء|مواسم|أرقام|أهداف|عقود|أجزاء";
const FEM_PLURALS = "مواجهات|بطولات|لحظات|مفاجآت|نقاط|حلقات|مباريات|مرات|ساعات|دقائق|سنوات|صفقات|مصارعات|نجمات|فقرات|تحديات|قصص|علامات|رسائل|أفكار|طرق|قواعد|توقعات|ملاحظات|حقائق|نسخ";
/**
 * A story about tonight's show says «الليلة», not today's date: «الكشف عن خطط جايدا باركر في عرض
 * WWE RAW يوم 28 سبتمبر» was written during RAW on 28 September (US time) — the owner: «ده تاريخ
 * النهارده، يتكتب عليه عرض الليلة» (INCIDENTS #114). Shows are dated in US Eastern time. Not for
 * results reports, whose title is show + date.
 */
export function tonightInTitle(title: string, now = Date.now()): string {
  // a review of the show is read in the days after it: its title keeps the show's date (INCIDENTS #1942)
  if (/(?<![ء-ي])(?:كرهناها|أحببناها)(?![ء-ي])/.test(title)) return title;
  const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const us = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "numeric", day: "numeric" }).formatToParts(new Date(now));
  const m = Number(us.find(p => p.type === "month")?.value) - 1, d = Number(us.find(p => p.type === "day")?.value);
  const re = new RegExp(`\\s*(?:(?<=\\s)في\\s+)?(?:(?<![ء-ي])(?:يوم|ليلة|بتاريخ))?\\s*(?:(?:الأحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)\\s+)?\\(?(\\d{1,2})\\s+(${months.join("|")})(?:\\s+\\d{4})?\\)?`, "g");
  // «ليلة» only as a word of its own: «SmackDown الليلة (18 ديسمبر)» lost the end of «الليلة» with the date and went
  // live as «… SmackDown ال» (INCIDENTS #1773)
  // «WWE RAW ال 12 أكتوبر» (the date came after a stray «ال») must not become «ال الليلة» (INCIDENTS #466),
  // nor «WWE RAW ل 16 نوفمبر» «ل الليلة» (INCIDENTS #1370)
  // A title that already says «الليلة» just loses the date: «عرض WWE NXT الليلة: … والموقع (15 ديسمبر)» went live with
  // «الليلة» twice, after the repeated-word check had passed (INCIDENTS #1677)
  // «المكالمة الإعلامية لعرض AEW Worlds End في 17 ديسمبر» is the date of the call, days before the show: it went live as
  // «… Worlds End في الليلة» (INCIDENTS #1754)
  const pressCall = /(?:المكالمة|المكالمات) الإعلامية|المؤتمر (?:الصحفي|الإعلامي)/.test(title);
  if (pressCall) title = title.replace(/(لعرض\s+[A-Za-z][\w!&'’.\- ]*?)\s+(?:في\s+)?الليلة(?![ء-ي])/g, "$1");
  let said = pressCall || /(?<![ء-ي])الليلة(?![ء-ي])/.test(title);
  const tonight = () => (said ? "" : ((said = true), " الليلة"));
  return title.replace(re, (all, day, month, offset: number, whole: string) => (+day === d && months.indexOf(month) === m && !/(الأسبوع|الشهر|اليوم)\s*$/.test(whole.slice(0, offset)) ? tonight() : all)).replace(/(^|\s)(?:ال|لـ?)\s+الليلة/g, "$1الليلة").replace(/\s{2,}/g, " ").trim();
}

/**
 * «(بتوقيت أمريكا)» explains a date inside a story; in a headline it is clutter: «WWE RAW 28 سبتمبر 2026
 * (بتوقيت أمريكا): ثلاثة أمور كرهناها…» (INCIDENTS #122). The body keeps it.
 */
export function dropTimezoneFromTitle(title: string): string {
  // A lone apostrophe glued to the start/end of a headline: «…عرض Heatwave 2026'» (62 August stories, INCIDENTS #414)
  if ((title.match(/'/g) || []).length === 1) title = title.replace(/^\s*'|'\s*$/, "");
  return title
    // «عرض WWE NXT/2026»: a year glued to a show name by a slash (INCIDENTS #268)
    .replace(/([A-Za-z])\/20\d\d\b/g, "$1")
    // An Arabic headline quotes with «», not "": «بولي راي يشيد بـرومان رينز: "هو يؤدي…"» (INCIDENTS #268)
    .replace(/"([^"\n]+)"/g, "«$1»")
    // "Escapes <show> with the title" is a retention, not surviving a show: «داربي ألين ينجو من عرض
    // AEW Grand Slam: France ويحتفظ ببطولة TNT» (INCIDENTS #319)
    .replace(/(^|\s)([يت])نجو من (عرض .+?) و[يت]حتفظ (ب.+)$/, "$1$2حتفظ $4 في $3")
    .replace(/\s*[(（]?\s*(?:ب|و)?توقيت\s+(?:أمريكا|امريكا|الولايات المتحدة|أمريكا الشمالية|الساحل الشرقي)\s*[)）]?/g, "").replace(/\s+([:،])/g, "$1").replace(/\s{2,}/g, " ").trim()
    // never the same name twice in a row: «نتائج عرض WWE RAW WWE RAW» (INCIDENTS #462)
    .replace(/^.*$/s, (t) => collapseRepeatedNames(t));
}

/**
 * "Walks away from Team USA" is leaving the ring in anger, not quitting the team: the CM Punk story went
 * out as «سي ام بانك ينسحب من فريق أمريكا» while the source (and the story's own last line) said he is
 * still on the team (INCIDENTS #1513). When the source uses the walk-away idiom and never says the person
 * quit, «ينسحب من فريق X» becomes «يغادر الحلبة تاركا فريق X».
 */
export function walkedAwayNotQuit(text: string, source: string): string {
  if (!/\bwalk(?:s|ed|ing)?\s+(?:away|out|off)\b/i.test(source)) return text;
  if (/\b(?:quit(?:s|ting)?|withdr[ae]w[ns]?|withdrawing|pull(?:s|ed)?\s+out|no\s+longer\s+(?:a\s+)?(?:member|part)|leav(?:es|ing)\s+the\s+team|left\s+the\s+team|removed\s+from)\b/i.test(source)) return text;
  const map: Array<[RegExp, string]> = [
    [new RegExp(`(^|[^ء-ي])(و?)ينسحب\\s+من(\\s+(?:فريق|الفريق))`, "g"), "$1$2يغادر الحلبة تاركا$3"],
    [new RegExp(`(^|[^ء-ي])(و?)تنسحب\\s+من(\\s+(?:فريق|الفريق))`, "g"), "$1$2تغادر الحلبة تاركة$3"],
    [new RegExp(`(^|[^ء-ي])(و?)انسحب\\s+من(\\s+(?:فريق|الفريق))`, "g"), "$1$2غادر الحلبة تاركا$3"],
    [new RegExp(`(^|[^ء-ي])(و?)انسحبت\\s+من(\\s+(?:فريق|الفريق))`, "g"), "$1$2غادرت الحلبة تاركة$3"],
  ];
  return map.reduce((t, [re, to]) => t.replace(re, to), text);
}

/**
 * "Shelved / on hold / tabled" is a pause, not a cancellation: «اتحاد AEW يلغي خططه لنزال بنمط
 * Elimination Chamber» when the source said the match is "still shelved and tabled" (INCIDENTS #291).
 * Unless the source itself cancels (cancel/scrap/nix/axe/drop), cancellation wording becomes freezing.
 */
export function shelvedNotCancelled(text: string, source: string): string {
  if (!/\b(?:shelved|shelve|on hold|tabled|on the back burner|on ice|put aside)\b/i.test(source)) return text;
  if (/\b(?:cancel(?:l?ed|s|ling)?|cancellation|scrap(?:ped|s)?|nix(?:ed)?|axed|called off|dropped|abandon(?:ed)?|killed)\b/i.test(source)) return text;
  const map: Array<[RegExp, string]> = [
    [/(^|[^ء-ي])يلغي(?![ء-ي])/g, "$1يجمّد"],
    [/(^|[^ء-ي])تلغي(?![ء-ي])/g, "$1تجمّد"],
    [/(^|[^ء-ي])(و?)(?:ألغى|الغى)(?![ء-ي])/g, "$1$2جمّد"],
    [/(^|[^ء-ي])(و?)(?:ألغت|الغت)(?![ء-ي])/g, "$1$2جمّدت"],
    [/(^|[^ء-ي])(و?[بل]?)(?:إلغاء|الغاء)(?![ء-ي])/g, "$1$2تجميد"],
    [/(^|[^ء-ي])(و?)ال(?:إلغاء|الغاء)(?![ء-ي])/g, "$1$2التجميد"],
  ];
  return map.reduce((t, [re, to]) => t.replace(re, to), text);
}

/**
 * A bare "Vince" is not always McMahon: the Choppa City story about Vince Russo leaving JCW went out as
 * «مغادرة فينس مكمان لاتحاد JCW» while its own body said «روسو» (INCIDENTS #294). When the source names
 * Russo and never McMahon, every «مكمان» in the draft is Russo.
 */
/**
 * "X def. Y via time limit expiration to retain" is a WIN (a title rule where the champion keeps the belt
 * when time runs out), not a draw: the NWA Powerrr results said «انتهى النزال بالتعادل … 🤝 النتيجة: تعادل»
 * for MZRY's retained TV title (INCIDENTS #1199). When every time-limit line of the source has a winner
 * ("def." / "retains") and none says draw, a «تعادل» in the story is a wrong result.
 */
export function timeLimitWinAsDraw(body: string, source: string): string {
  const lines = source.split(/\n+/).filter(l => /time[ -]limit|time expir|time ran out|clock ran out/i.test(l));
  if (!lines.length) return "";
  if (lines.some(l => /\bdraw\b|\bno winner\b|\bno contest\b|ended (?:in )?a tie/i.test(l))) return "";
  if (!lines.every(l => /\bdef\.|\bdefeat(?:s|ed)\b|\bretain(?:s|ed)?\b|\bwins?\b|\bbeat(?:s)?\b/i.test(l))) return "";
  const m = body.match(/[^\n]{0,60}(?:ال)?تعادل[^\n]{0,40}/);
  return m ? m[0].trim() : "";
}

export function vinceIsRusso(text: string, source: string): string {
  if (!/\bRusso\b/i.test(source) || /\bMcMahon\b/i.test(source)) return text;
  return text.replace(/(^|[^ء-ي])(و?[بل]?)(?:ماك\s?ماهون|مكماهون|مكمان)(?![ء-ي])/g, "$1$2روسو");
}

/**
 * The social shield's note lands in the front matter and on the dashboard; the model once wrote
 * «عюدات» there (a Cyrillic «ю» inside an Arabic word) and no check reads that field (INCIDENTS #295).
 * Letters from another script are dropped from the note before it is written.
 */
export function cleanSpoilerNote(note: string): string {
  return note.replace(/[Ͱ-ϿЀ-֏֐-׿ऀ-෿฀-๿က-႟Ⴀ-ჿሀ-፿぀-ヿ㐀-鿿가-힯]+/g, "").replace(/\s{2,}/g, " ").trim();
}

export function numberWordsInTitle(title: string): string {
  // «ثاندر روزا تتحدث ثاندر روزا عن نزالها…»: the subject written again after its verb (INCIDENTS #96)
  title = title.replace(/^((?:[^\s:]+\s+){0,3}[^\s:]+)\s+([^\s:]+)\s+\1(?=\s)/, "$1 $2");
  const used: Record<string, string> = {};
  const conv = (gender: 0 | 1) => (_m: string, pre: string | undefined, n: string) => {
    const word = NUM_WORDS[n][gender]; used[n] = word;
    // «بـ 6 أيام» → «بستة أيام», «لـ 3 ساعات» → «لثلاث ساعات»
    return `${pre ? pre[0] : ""}${word} `;
  };
  let out = title
    .replace(new RegExp(`(?<![\\d.,/:])(?:([بل]ـ\\s*))?\\b(10|[3-9])\\s+(?=(?:${MASC_PLURALS})(?![\\u0621-\\u064A]))`, "g"), conv(0))
    .replace(new RegExp(`(?<![\\d.,/:])(?:([بل]ـ\\s*))?\\b(10|[3-9])\\s+(?=(?:${FEM_PLURALS})(?![\\u0621-\\u064A]))`, "g"), conv(1));
  // «ثلاثة أمور كرهناها و3 أحببناها»: the same count repeated without its noun.
  out = out.replace(/(^|\s)و(10|[3-9])\s+(?=[\u0621-\u064A])/g, (m, sp, n) => used[n] ? `${sp}و${used[n]} ` : m);
  return out;
}

const OUTCOME_VERB = /(?:يفوز|تفوز|يفوزون|يفوزان|فوز|يتغلب|تتغلب|يتغلبان|ينتصر|تنتصر|ينتصرون|انتصار|يهزم|تهزم|يحتفظ|تحتفظ|يحتفظان|احتفاظ|يتوج|تتوج|تتويج|يسقط|تسقط|يحسم|تحسم|حسم|يخطف|تخطف|ينتزع|تنتزع|يتأهل|تتأهل|يطيح|تطيح|يكتسح|يقصي|خسارة|سقوط)/;
const VAGUE_SUBTITLE = /(?:بطل جديد|بطلة جديدة|التفاصيل الكاملة|مواجهات|نزالات|منافسات|أحداث|ليلة|قمة|صراع|صراعات|بقيادة|حافل|حافلة|قوية|كبرى|نارية|مثيرة|ملحمية|حماسية)/;
/**
 * A finished show's results title with only filler («نتائج عرض WWE x AAA Worlds Collide (26
 * سبتمبر 2026): مواجهات كبرى بقيادة سي ام بانك…») names the main-event winner instead,
 * read from the report's own «الحدث الرئيسي» block (INCIDENTS #80).
 */
function mainEventTitle(title: string, body: string): string {
  // «نتائج عرض wXw Pro-Wrestling Grand Prix (الليلة الثانية)» — no subtitle at all: once
  // the main event has a winner, the finished report's title names it (INCIDENTS #96).
  const m = title.includes(":") ? title.match(/^(نتائج\s+[^:]+:\s*)(.+)$/) : [title, `${title.trim()}: `, "…"] as RegExpMatchArray;
  // Filler («مواجهات كبرى…») or a bare line-up («يوتا تسوجي ضد هيرووكي غوتو وجيب كيد ضد…»):
  // once the report's main event has a winner, the title says who won it.
  const plainSub = m ? m[2].replace(/[\u064B-\u0652\u0670]/g, "") : "";  // «يُسقط» → «يسقط»
  // «فوز فريق في الحدث الرئيسي»: an earlier cut-off name — rebuild it from the report.
  const brokenOwn = /^فوز\s+(?:فريق|الفريق|ثنائي|الثنائي|ثلاثي|ات|ون|ين|ان|تان|ة)?\s*في الحدث الرئيسي$/.test(plainSub.trim());
  if (!m || (!brokenOwn && OUTCOME_VERB.test(plainSub)) || !(brokenOwn || m[2] === "…" || VAGUE_SUBTITLE.test(m[2]) || /(?:^|\s)(?:ضد|في\s+مواجهة|يواجه|تواجه|يواجهان)\s/.test(m[2]))) return title;
  // MMA cards split into prelims/main card: «the main event» of a report is not reliable there.
  if (/\b(?:UFC|PFL|Bellator|ONE|KSW|MMA)\b/i.test(m[1])) return title;
  const main = body.split(/\n(?=\*\*|#{2,4}\s)/).find(b => /^(?:\*\*|#{2,4}\s*)?الحدث الرئيسي/.test(b.trim()));
  const w = main && main.match(/🏆\s*\*{0,2}\s*(الفائز(?:ات|ة|ان|تان|ون|ين)?)(?:\s*\([^)\n]*\))?\s*:?\s*\*{0,2}:?\s*([^\n(*]+)/);
  if (!w) return title;
  // Only the name: drop «بالاستبعاد», «للاحتفاظ بالبطولة», «بعد…» and anything after them.
  const winner = w[2].replace(/\s+(?:بال(?:استبعاد|تثبيت|إخضاع|عد|ضربة)|(?:و|ل|لل)?(?:ال)?(?:احتفاظ|يحتفظ|تحتفظ|يتوج|تتوج|تتويج|انتزاع)|بعد|عبر|إثر|وسط|في\s+(?:الحدث|النزال|المواجهة|عرض|نزال|مواجهة|الجولة))(?:\s.*)?$/, "").replace(/[.!؟?،,؛:]+$/, "").trim();
  // A bare «فريق» (its name cut off) is not a winner's name — never title with it.
  // «ات»/«ون»: a plural ending of «الفائزات/الفائزون» read as the name (RAW 23/11, INCIDENTS #1515) — never a name.
  if (!winner || winner.split(/\s+/).length > 9 || /^(?:فريق|الفريق|ثنائي|الثنائي|ثلاثي|ات|ون|ين|ان|تان|ة)$/.test(winner) || winner.replace(/[^\u0621-\u064A]/g, "").length < 3) return title;
  // «فوز X» has no gender or number: right for a man, a woman or a team alike.
  return `${m[1]}فوز ${winner} في الحدث الرئيسي`;
}

/**
 * A man's name opens the title with a feminine present verb: «بروس بريتشارد تطالب الجماهير بالهدوء» went
 * live while the body said «أعرب بروس بريتشارد… وقال بريتشارد» (INCIDENTS #1279). When the body speaks of the
 * title's subject only with masculine verbs, the title verb takes «ي». Only verbs whose «ت» form can never be a
 * masculine past tense are touched («تحدث/تذكر/تعرض» stay as they are).
 */
const FEM_PRESENT_TITLE_VERBS = new Set(["تطالب", "تكشف", "تؤكد", "توضح", "تعلق", "ترد", "تعلن", "تنتقد", "تشيد", "تصف", "تعترف", "تهاجم", "تسخر", "تريد", "تأمل", "تنفي", "تفتح", "تعود", "تقول", "تواجه", "تحذر", "تثني", "تدعو", "تعبر", "ترفض", "تنضم", "تغادر", "تحتفل", "تطلق", "تشارك", "تفسر", "تنشر", "تبدي", "تعرب", "تمدح", "تهنئ", "تعتذر", "تقترب", "ترغب", "تسعى", "تصرح", "تلمح", "تكرم", "تستعيد", "تفكر", "تبحث", "تنصح", "تشرح", "تروي", "تحسم", "تهدد", "تصدم", "توجه", "تحكي", "تودع", "تطمئن", "تعد", "تتحدث", "تتذكر", "تتلقى", "تتعرض", "تستعد", "تتهم", "تتمنى", "تتراجع", "تتوقع", "تتحدى", "تتعهد", "تتساءل", "تتطلع", "تستذكر", "تستبعد", "تستهدف"]);
const MASC_SPEECH = "قال|أعرب|أكد|كشف|أوضح|تحدث|أشار|أضاف|علق|صرح|اعترف|كتب|نشر|عاد|ظهر|طالب|وجه|ختم|تابع|استرجع|تطرق|شدد|يرى|يقول|يؤكد|يكشف|يعتقد";
export function fixTitleSubjectGender(title: string, body: string): string {
  const m = title.match(/^((?:[\u0621-\u064A]+\s+){1,3}?)(ت[\u0621-\u064A]{2,6})(?=\s)/);
  if (!m || !FEM_PRESENT_TITLE_VERBS.has(m[2])) return title;
  const names = m[1].trim().split(/\s+/).filter(w => w.length > 2);
  if (!names.length) return title;
  // «جاسبر تروي يكشف»: the «verb» is the man's surname when the body writes the two together, or a verb follows it
  const next = title.slice(m[0].length).trim().split(/\s+/)[0] || "";
  if (body.includes(`${m[1].trim()} ${m[2]}`) || /^[يت][\u0621-\u064A]{2,}$/.test(next) && FEM_PRESENT_TITLE_VERBS.has(`ت${next.slice(1)}`)) return title;
  const nameRe = `(?:${names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`;
  const before = (verbs: string) => new RegExp(`(?<![\u0621-\u064A])[وف]?(?:${verbs})\\s+(?:(?:المصارع|المصارعة|النجم|النجمة|الأسطورة)\\s+)?${nameRe}(?![\u0621-\u064A])`);
  const masc = before(MASC_SPEECH).test(body) || new RegExp(`(?<![\u0621-\u064A])(?:المصارع|النجم|المسؤول|المعلق|المدير)\\s+(?:[\u0621-\u064A]+\\s+){0,4}?${nameRe}(?![\u0621-\u064A])`).test(body);
  const femVerbs = MASC_SPEECH.split("|").filter(v => !v.startsWith("ي")).map(v => v + "ت").join("|");
  const fem = before(femVerbs).test(body) || new RegExp(`(?<![\u0621-\u064A])(?:المصارعة|النجمة|البطلة)\\s+${nameRe}(?![\u0621-\u064A])`).test(body);
  if (!masc || fem) return title;
  return title.replace(m[1] + m[2], m[1] + "ي" + m[2].slice(1));
}

/**
 * A house show's results named as the TV episode: «نتائج عرض WWE NXT (14 نوفمبر 2026)» for Fightful's «WWE NXT
 * Holiday Live Tour Results (11/14)» — a Friday live event in Detroit read like Tuesday's NXT (INCIDENTS #1327). When the
 * source calls it a live event / tour / house show and the title's show name is only the start of that name, the title
 * and the report's opening take the source's full event name («WWE NXT Holiday Live Tour»).
 */
export function liveEventName(title: string, sourceTitle: string): { from: string; to: string } | null {
  const m = (title || "").match(/^نتائج\s+عرض\s+([^(:]+?)\s*(?:[(:]|$)/);
  if (!m || /\b(?:Live|House\s+Show|Tour)\b|الحي|جولة/i.test(m[1])) return null;
  const s = (sourceTitle || "").match(/^(.+?\b(?:Live(?:\s+(?:Tour|Event))?|House\s+Show|Tour))\s+Results\b/i);
  if (!s) return null;
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, " ").trim();
  const from = m[1].trim(), to = s[1].trim();
  if (!norm(to).startsWith(norm(from) + " ")) return null;
  return { from, to };
}
export function liveEventInResults(title: string, body: string, sourceTitle: string): { title: string; body: string } {
  const n = liveEventName(title, sourceTitle);
  if (!n) return { title, body };
  const esc = n.from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const fixedTitle = title.replace(new RegExp(`^(نتائج\\s+عرض\\s+)${esc}`), `$1${n.to}`);
  // only the opening sentence names the event; later «عرض WWE NXT» mentions (a title, a past episode) stay
  const fixedBody = (body || "").replace(new RegExp(`^([^\\n]*?عرض\\s+)${esc}(?![\\w ]*?(?:Live|Tour))`), `$1${n.to}`);
  return { title: fixedTitle, body: fixedBody };
}

/** The results of a taping that hasn't aired («WWE Worlds Collide: Doomsday Spoilers (12/15/26)», on air the next day) went out
 *  titled «نتائج عرض … فوز كودي رودز في الحدث الرئيسي» (INCIDENTS #1700): the title says it is a taping and never names a winner. */
export function tapingResultsTitle(title: string, sourceTitle: string): string {
  if (!/\bspoilers?\b|\btap(?:ing|ings|ed)\b/i.test(sourceTitle || "") || !/^نتائج\s+(?:تسجيل\s+|تسريبات\s+|تسجيلات\s+)?عرض\s/.test(title || "")) return title;
  const t = title.replace(/^نتائج\s+(?:تسجيل\s+|تسريبات\s+|تسجيلات\s+)?عرض\s/, "نتائج تسجيلات عرض ");
  const m = t.match(/^(.*\)|[^:]*):\s*([^:]+)$/);
  return m && /(?<![ء-ي])(?:و|ب)?(?:فوز|[يت]فوز(?:ون|ان)?|[يت]توج(?:ون)?|تتويج|[يت]حتفظ(?:ون)?|احتفاظ|[يت]هزم(?:ون)?|هزيمة|[يت]نتزع(?:ون)?|[يت]تغلب(?:ون)?|[يت]خسر(?:ون)?|خسارة|[يت]سقط|بطل(?:ة)?\s+جديد(?:ة)?|أبطال\s+جدد)(?![ء-ي])/.test(m[2]) ? m[1].trim() : t;
}

export function resultsTitleOutcome(title: string, body: string): string {
  if (!/^نتائج\s+(?:عرض|نهائي|الليلة|تسريبات)/.test(title)) return title;
  const byMain = mainEventTitle(title, body);
  if (byMain !== title) return byMain;
  // The whole subtitle must be exactly «A في مواجهة B»: no «..», «،» or second clause.
  const m = title.match(/^(.*?:\s*)([^:.،,؛]+?)\s+(?:في\s+مواجهة|يواجه|تواجه|يواجهان|تواجهان|ضد)\s+([^:.،,؛]+?)\s*$/);
  if (!m) return title;
  const [, head, a, b] = m;
  const words = (x: string) => x.trim().split(/\s+/).length;
  if (words(a) > 5 || words(b) > 5 || /(?:^|\s)(?:و|ضد)\s/.test(` ${b} `) || /^(?:دامية|قوية|نارية|مثيرة|حاسمة)/.test(b)) return title;
  const norm = (x: string) => x.replace(/^(?:فريق|الفريق|ثنائي|الثنائي|البطل|البطلة)\s+/, "").replace(/[.!…]+$/, "").trim();
  const [na, nb] = [norm(a), norm(b)];
  // The winner line must belong to THIS match: its block (up to the next heading) names both sides.
  for (const block of body.split(/\n(?=\*\*|#{2,4}\s|---)/)) {
    if (!block.includes(na) || !block.includes(nb)) continue;
    const w = block.match(/🏆\s*\*{0,2}\s*(الفائز(?:ات|ة|ان|تان|ون|ين)?)(?:\s*\([^)\n]*\))?\s*:?\s*\*{0,2}:?\s*([^\n(*]+)/);
    if (!w) continue;
    const who = norm(w[2]);
    const winner = who === na ? a : who === nb ? b : "";
    if (!winner) continue;
    const loser = winner === a ? b : a;
    const feminine = w[1] === "الفائزة" || /(?:تغلبت|تفوقت|فازت|نجحت|انتصرت|احتفظت|توجت|حسمت|تمكنت|خطفت)/.test(block);
    const verb = /ان$|تان$|ون$/.test(w[1]) ? "يتغلبان على" : feminine ? "تتغلب على" : "يتغلب على";
    return `${head}${winner} ${verb} ${loser}`;
  }
  return title;
}

/**
 * An English title name the term rules cut in half: «NWA World بطولة السيدات TV Championship»,
 * «NXT بطولة السيدات North American Championship», «إيفولفبطولة السيدات» (INCIDENTS #189).
 * A «بطولة السيدات» standing between English words of one title name goes back to «Women's».
 */
export function repairMixedTitles(text: string): string {
  if (!text) return text;
  const W = "[A-Za-z0-9][\\w'’.&-]*";
  const promo = /^(?:[A-Z0-9]{2,6}|C4)$/; // C4, MLP, ROW, NWA… come before «Women's»; Speed, TV, US come after
  return text
    .replace(/إيفولف\s*بطولة\s+السيدات/g, "WWE EVOLVE Women's Championship")
    .replace(/بطولة العالم للسيدات\s+Tag\s+Team\s+Championships?/g, "بطولة العالم للفرق النسائية")
    .replace(/(بطولة العالم للزوجي)\s+(?:Tag\s+Team\s+)?Championships?/g, "$1")
    // English words on both sides: «NWA World بطولة السيدات TV Championship» → «NWA World Women's TV Championship»
    .replace(new RegExp(`((?:${W}\\s+)+)بطولة\\s+السيدات\\s+((?:${W})(?:\\s+${W})*)`, "g"), "$1Women's $2")
    // English only after: «بطولة السيدات C4 Championship» → «C4 Women's Championship», «بطولة السيدات Speed Championship» → «Women's Speed Championship»
    .replace(new RegExp(`بطولة\\s+السيدات\\s+(${W})\\s+(Championships?)`, "g"), (_m, a: string, c: string) => promo.test(a) && !/^(?:US|TV)$/.test(a) ? `${a} Women's ${c}` : `Women's ${a} ${c}`)
    .replace(new RegExp(`بطولة\\s+السيدات\\s+((?:${W}\\s+)+Championships?)`, "g"), "Women's $1")
    // English only before, closing the name: «*NXT بطولة السيدات*» → «*NXT Women's Championship*»
    .replace(new RegExp(`((?:${W}\\s+)+)بطولة\\s+السيدات(?=\\s*[*)])`, "g"), "$1Women's Championship");
}

const AGE_UNITS: Record<string, number> = { واحد: 1, اثنين: 2, ثلاثة: 3, أربعة: 4, خمسة: 5, ستة: 6, سبعة: 7, ثمانية: 8, تسعة: 9,
  // the accusative after «عمره/البالغ»: «تسعا وأربعين عاما» (INCIDENTS #269)
  واحدا: 1, ثلاثا: 3, أربعا: 4, خمسا: 5, ستا: 6, سبعا: 7, ثمانيا: 8, تسعا: 9 };
const AGE_TENS: Record<string, number> = { عشرين: 20, ثلاثين: 30, أربعين: 40, خمسين: 50, ستين: 60, سبعين: 70, ثمانين: 80, تسعين: 90 };
/**
 * Body only (titles keep counts in words): an age or a span of years written out becomes digits —
 * «البالغ من العمر سبعين عاما» ← «70 عاما». The copy editor was told and left it (INCIDENTS #202).
 */
/**
 * An age in the Arabic body that the source never states: Dawn Marie «تقترب من عامها السادس
 * والستين» when the source said 56 (INCIDENTS #341). Returns the numbers to block on.
 */
export function ageNotInSource(body: string, source: string): string[] {
  const text = String(body || "").replace(/https?:\/\/\S+/g, " ");
  const found: string[] = [];
  const re = /الـ\s?(\d{2})\s+(?:من\s+(?:عمره|عمرها|العمر)|عامه|عامها)|(?:عامه|عامها)\s+الـ\s?(\d{2})|(?:البالغ|البالغة)\s+من\s+العمر\s+(\d{2})\s+عاما/g;
  for (const m of text.matchAll(re)) {
    const n = m[1] || m[2] || m[3];
    if (!new RegExp(`(?<!\\d)${n}(?!\\d)`).test(source) && !found.includes(n)) found.push(n);
  }
  return found;
}
/**
 * A span "ago" in the Arabic body that the source states differently: Matt Cardona's «surgery just over 2 months ago» became
 * «قبل أكثر من شهر بقليل» (INCIDENTS #1111). Reads «قبل/منذ [أكثر من|نحو] شهر / شهرين / N أشهر» (month, week, year) and
 * compares the count with every «N months» of the source; only blocks when the source states that unit with another count
 * (a source that gives no count for the unit proves nothing). Returns the Arabic spans to block on.
 */
export function agoSpanNotInSource(body: string, source: string): string[] {
  const text = String(body || "").replace(/https?:\/\/\S+/g, " ");
  const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const unitOf = (u: string) => (/^month/i.test(u) ? "m" : /^week/i.test(u) ? "w" : "y");
  const src = new Map<string, Set<number>>();
  for (const m of String(source || "").toLowerCase().matchAll(/(?<![\w.])(\d{1,2}|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[\s-]+(months?|weeks?|years?)(?![a-z])/g)) {
    const n = /^\d/.test(m[1]) ? Number(m[1]) : WORDS[m[1]];
    const u = unitOf(m[2]);
    if (!src.has(u)) src.set(u, new Set());
    src.get(u)!.add(n);
  }
  const found: string[] = [];
  const re = /(?<![\u0621-\u064A])(?:قبل|منذ)\s+(?:أكثر\s+من\s+|نحو\s+|حوالي\s+|قرابة\s+)?(?:(\d{1,2})\s+(أشهر|شهور|اشهر|أسابيع|اسابيع|سنوات|أعوام)|(شهرين|أسبوعين|اسبوعين|سنتين|عامين)|(شهر|أسبوع|اسبوع|سنة|عام)(?![\u0621-\u064A])(?!\s+\d{4}))/g; // «منذ عام 2004» is a date (INCIDENTS #1701)
  for (const m of text.matchAll(re)) {
    const word = m[2] || m[3] || m[4];
    const u = /شهر|شهور|أشهر|اشهر/.test(word) ? "m" : /سبوع|سابيع/.test(word) ? "w" : "y";
    const n = m[1] ? Number(m[1]) : m[3] ? 2 : 1;
    const known = src.get(u);
    if (known && known.size && !known.has(n)) found.push(m[0]);
  }
  // «In June of last year» became «في شهر يونيو من العام قبل الماضي» (Roxanne Perez, INCIDENTS #1214): the year before
  // last only when the source says so.
  const lastYear = /\blast year\b/i.test(String(source || ""));
  const twoYears = /year before last|two years ago|2 years ago/i.test(String(source || ""));
  for (const m of text.matchAll(/(?:العام|السنة|عام|سنة)\s+(?:قبل\s+الماضي(?:ة)?|ما\s+قبل\s+الماضي(?:ة)?)/g)) {
    if (lastYear && !twoYears) found.push(m[0]);
  }
  return found;
}
/**
 * A claim the source never makes, written in as a fact (INCIDENTS #1138): Cathy Kelley «برزت كمرشحة بارزة لخلافة جاما»
 * when she had only tweeted she'd like the job; Jada Stone «أبلغت الاتحادات بإلغاء ارتباطاتها القادمة» when the source
 * says nothing about her bookings; Chelsea Green won «the vacant title» when she beat Liv Morgan for the Crown Jewel
 * Championship. Each rule is a claim and the words a source uses when it makes it; the claim with none of those words
 * in the source is invented. Returns the claims to block on (Arabic text with `ar`, English with `en`).
 */
const SOURCE_CLAIMS: { label: string; ar: RegExp; en: RegExp; source: RegExp }[] = [
  {
    // Lars Sullivan / Brody King story: «F*** ICE» chants became «هتفت الجماهير بشعارات مناهضة للهجرة» and «anti-immigration
    // slogans» — chants against the immigration agency (ICE) turned into chants against immigrants, the opposite (INCIDENTS #1307)
    label: "مناهض للهجرة بدل ضد دائرة الهجرة (ICE) / anti-immigration for anti-ICE",
    ar: /(?<![ء-ي])(?:ال)?(?:مناهض|معاد|معادي|رافض)(?:ة|ين|ون)?\s+(?:لل|ل)هجرة(?![ء-ي])|(?<![ء-ي])ضد\s+(?:ال)?هجرة(?![ء-ي])/,
    en: /\banti-?immigration\b|\bagainst immigration\b/i,
    source: /\banti-?immigra|\bagainst (?:immigration|immigrants)\b|\bimmigrants? (?:out|go home)\b/i,
  },
  {
    // Booker T story: «واجه كيفن أوينز لينهي عداوة قديمة»; the source said Owens "finally got his vengeance" — INCIDENTS #1227
    label: "لينهي عداوة / to end the feud",
    ar: /(?<![ء-ي])[وف]?لين?هي(?:ا|وا)?\s+(?:بذلك\s+)?(?:ال)?(?:عداوة|صراع|خلاف)(?![ء-ي])/,
    en: /\bto (?:end|finish|put an end to) (?:their|the|his|her) (?:long-?standing |long-?running |bitter )?(?:feud|rivalry)\b/i,
    source: /\bconclu(?:de|ded|des|sion|ding)\b|blow-?off|\bfinal (?:chapter|match|encounter|battle)\b|\bsettle[ds]?\b|\bput an end\b|\b(?:end|ends|ended|ending) (?:the|their|his|her|its|this) (?:\w+ )?(?:feud|rivalry)\b|\b(?:feud|rivalry)\b[^.]{0,40}\b(?:ended|over|came to an end)\b/i,
  },
  {
    label: "مرشح بارز / candidate",
    ar: /(?:مرشح(?:ة|ين)?\s+(?:بارز|قوي|أبرز|أول)|أبرز\s+المرشح|(?:المرشح|المرشحة)\s+(?:الأبرز|الأوفر|الأقرب)|مرشح(?:ة)?\s+(?:محتمل(?:ة)?\s+)?لخلافة|كمرشح(?:ة)?(?![\u0621-\u064A]))/,
    en: /\b(?:front-?runner|top candidate|leading candidate|strong candidate|(?:the )?favou?rite to (?:replace|succeed|take over))\b/i,
    source: /candidat|front-?runner|favou?rite|odds|in the running|short-?list|contender|linked|rumou?red|considered|in talks|pegged|tipped|top choice|being eyed/i,
  },
  {
    label: "لقب شاغر / vacant",
    ar: /الشاغر(?:ة)?(?![\u0621-\u064A])/,
    en: /\bvacant\b/i,
    source: /vacan|vacated|relinquish|stripped|forfeit/i,
  },
  {
    label: "إلغاء ارتباطات / cancelled bookings",
    ar: /(?:إلغاء|ألغى|ألغت|يلغي|تلغي)\s+(?:جميع\s+|كل\s+)?(?:ارتباطات|مواعيد|حجوزات|التزامات|مشاركات|ظهور)|(?:ارتباطات|التزامات|حجوزات)(?:ه|ها)\s+(?:القادمة|المقبلة)/,
    en: /\b(?:cancel(?:l?ed|l?ing|lations?|s)?|pull(?:ed|ing)? out of|withdr[ae]w(?:n|ing)? from)\b[^.\n]{0,40}\b(?:bookings?|dates|appearances|commitments|shows|events)\b/i,
    source: /cancel|pull(?:ed|ing|s)? out|withdr|\bmiss(?:ed|es|ing)?\b|off (?:of )?(?:upcoming|future|all)|out of (?:upcoming|future|all|his|her|their)|bookings|no-?show/i,
  },
  {
    // "we're going to have to readjust your push" became «تعديل الدفعات» (payments) — Meltzer on GUNTHER, INCIDENTS #1217.
    // A push is a wrestler's place on the card; money words need money in the source.
    label: "دفعات مالية / payments",
    ar: /(?<![ء-ي])(?:وال|بال|لل|ال)?(?:دفعات|مدفوعات|المستحقات|أجور|رواتب)(?:ه|ها|هم)?(?![ء-ي])(?!\s+(?:تصعيد|من\s|جديدة\s+من))|(?<![ء-ي])(?:خصم|تخفيض|تقليص)\s+(?:من\s+)?(?:راتب|أجر|مستحقات)/,
    en: /\b(?:payments?|pay ?cuts?|docked (?:his |her |their )?pay|paychecks?|salar(?:y|ies))\b/i,
    source: /\bpa(?:y|id|yment|ycheck)|salar|money|wage|dock|compensat|\$\s?\d|\bearn|financ|bonus|fine[ds]?\b/i,
  },
  {
    // "Cena has also shed more light on the details" (already done) became «ومن المتوقع أن يكشف سينا المزيد من
    // التفاصيل خلال الأيام القادمة» and "he will provide further details soon" — John Cena Classic, INCIDENTS #1224.
    // A promise of details to come needs a promise in the source.
    label: "تفاصيل هتتكشف قريب / details to come",
    ar: /(?<![ء-ي])و?من\s+المتوقع\s+أن\s+[يت](?:كشف|علن|وضح|قدم|شارك|عطي)(?![ء-ي])/,
    en: /\b(?:will|is expected to|plans to|is set to|is going to)\s+(?:\w+\s+){0,2}?(?:provide|reveal|share|give|announce|offer|disclose|unveil)\s+(?:\S+\s+){0,3}?(?:details?|information|updates?)\b/i,
    source: /\b(?:will|expected to|set to|plans? to|going to|intends? to|hopes? to|promised to|looks? to|about to)\s+(?:\w+\s+){0,3}?(?:reveal|announc|shar|explain|provid|giv|detail|discuss|unveil|disclos|shed|address|talk)|\bmore (?:details|information)\b[^.]{0,60}\b(?:soon|later|coming|next)\b|\bstay tuned\b|\bteas(?:e|ed|es|ing)\b/i,
  },
  {
    // MJF «hadn't appeared on AEW television since All In on August 30» became «منذ عرض AEW All Out يوم 30 أغسطس» —
    // two AEW events one letter apart; the one the story names must be the one in the source (INCIDENTS #1320).
    label: "All Out بدل All In",
    ar: /\bAll\s+Out\b/i,
    en: /\bAll\s+Out\b/,
    source: /\bAll\s+Out\b/i,
  },
  {
    label: "All In بدل All Out",
    ar: /\bAll\s+In\b(?!\s+the\b)/,
    en: /\bAll\s+In\b(?!\s+the\b)/,
    source: /\bAll\s+In\b/i,
  },
  {
    // Texas Death: «Strickland drilled him with a House Call and left him unable to answer the ten-count» became
    // «بعد أن تمكن ستريكلاند من تثبيت هانغمان بيدج» — a Texas Death / Last Man Standing match ends on a ten-count,
    // so a pin needs a pin in the source (Bandido, INCIDENTS #1320).
    label: "تثبيت في نزال يتحسم بالعد لعشرة / pin in a ten-count match",
    ar: /(?:Texas\s+Death|Last\s+Man\s+Standing|تكساس\s+ديث)[\s\S]{0,3000}?(?<![ء-ي])[وفبل]?(?:ال)?(?:تثبيت|ثبت|يثبت|ثبته|ثبتها|تثبيته|تثبيتها)(?![ء-ي])|(?<![ء-ي])[وفبل]?(?:ال)?(?:تثبيت|ثبت|يثبت|ثبته|ثبتها|تثبيته|تثبيتها)(?![ء-ي])[\s\S]{0,3000}?(?:Texas\s+Death|Last\s+Man\s+Standing|تكساس\s+ديث)/,
    en: /(?:Texas Death|Last Man Standing)[\s\S]{0,3000}?\bpin(?:s|ned|fall)?\b|\bpin(?:s|ned|fall)?\b[\s\S]{0,3000}?(?:Texas Death|Last Man Standing)/i,
    source: /\bpin(?:s|ned|ning|fall)?\b|\bcover(?:ed|s)?\b|three[- ]count|\b1-2-3\b/i,
  },
  {
    // Deonna Purrazzo: "that's what's going to get us those storylines" became «هو السبيل الوحيد للحصول على قصص أطول» —
    // "the only way" is a claim the speaker never made (INCIDENTS #1310). A negated «ليس الحل الوحيد» stays allowed.
    label: "السبيل الوحيد / the only way",
    ar: /(?<!(?:ليس|ليست|لا\s+يعد|لا\s+تعد|ليسا)\s+)(?<![ء-ي])(?:ال)?(?:سبيل|طريق|طريقة|حل|خيار)\s+(?:ال)?وحيد(?:ة)?(?![ء-ي])/,
    en: /(?<!\bnot\s)\bthe only (?:way|path|route|solution|option)\b/i,
    source: /\bonly\b|\bsole(?:ly)?\b|\bnothing else\b|\bthe one (?:way|thing)\b|\bexclusive(?:ly)?\b/i,
  },
  {
    // Meltzer on the John Cena Classic voting: the source says there is no evidence WWE touched the vote totals, and the
    // story closed with «وهو ما يثير التساؤلات حول نزاهة العرض» — an accusation nobody made (INCIDENTS #1679).
    label: "التشكيك في نزاهة العرض أو التصويت / integrity in question",
    ar: /(?<![ء-ي])[وبل]?نزاهة\s+(?:هذا\s+|هذه\s+|نتائج\s+|نظام\s+)?(?:ال)?(?:عرض|تصويت|بطولة|نتيجة|نتائج|نزال|نزالات|مسابقة|منافسة|منافسات|حدث|تحكيم|اتحاد|شركة)(?![ء-ي])/,
    en: /\bintegrity of\b/i,
    source: /\bintegrity\b|\blegitima|\bcredib|\brigg(?:ed|ing)\b|\bfraud|\bcorrupt|\bscandal|\bcheat(?:ed|ing)\b|\b(?:un)?fair(?:ness)?\b|\bhonest/i,
  },
  {
    // MJF / WrestleMania 43 story: "naming Riyadh right in the opening paragraph" became «البيان الرسمي … ذكر الرياض صراحة
    // منذ البداية», the opposite of a story about a location first left out (INCIDENTS #1682).
    label: "بيان أو إعلان ذكر الأمر «منذ البداية» / statement said it from the start",
    ar: /(?<![ء-ي])(?:و|ف)?(?:ال)?(?:بيان|إعلان)(?![ء-ي])[^.\n]{0,90}?(?<![ء-ي])(?:منذ|من)\s+البداية(?![ء-ي])/,
    en: /\b(?:statement|press release|announcement)\b[^.\n]{0,90}\bfrom the (?:start|beginning|outset)\b/i,
    source: /\b(?:from|since|at) (?:the )?(?:very )?(?:start|beginning|outset|get-go|jump|day one)\b|\ball along\b|\bin the first place\b/i,
  },
];
/**
 * «Hangman Adam Page, Brody King, and Bandido defended their belts against Swerve Strickland and the New Level …
 * Following their victory, Kofi …» became «دافع هانغمان آدم بيدج وبرودي كينج وبانديدو عن ألقابهم أمام سويرف … وبعد الفوز
 * وتحقيق اللقب» (and "Page … defended … Following their victory"): the challengers won the titles, the story reads as
 * if the champions kept them (Kofi/Full Gear story, INCIDENTS #1335). When the source says the belts changed hands
 * (recaptured / captured / won the … titles / new champions / dethroned / "We are your … Champions") and never says
 * «retain», a story that only says «دافع … أمام» / "defended … against" with no word for the change is refused.
 * A champion who really kept the belt once («her only successful title defense came against …») is not such a story (INCIDENTS #1995).
 * Returns the phrase.
 */
export function titleChangeWrittenAsDefense(text: string, source: string, lang: "ar" | "en" = "ar"): string {
  const src = String(source || "");
  if (/\bretain(?:s|ed|ing)?\b|\bsuccessfully defended\b|\bsuccessful (?:title |championship )?defen[cs]es?\b|\bstill champions?\b/i.test(src)) return "";
  if (!/\b(?:re)?captur(?:e|es|ed|ing) (?:the |their |his |her )?[^.\n]{0,40}\b(?:titles?|championships?|belts?|gold)\b|\bwon the [^.\n]{0,40}\b(?:titles?|championships?|belts?)\b|\bnew [^.\n]{0,30}\bchampions?\b|\bdethron(?:e|es|ed|ing)\b|\bwe are (?:your|the) [^.\n]{0,40}\bchampions?\b|\btitle change\b/i.test(src)) return "";
  const t = String(text || "").replace(/https?:\/\/\S+/g, " ");
  if (lang === "en") {
    const m = /\bdefended (?:the |their |his |her )?[^.\n]{0,80}\bagainst\b[^.\n]{0,80}/i.exec(t);
    if (!m || /\b(?:won|win|wins|captur\w*|recaptur\w*|took|dethron\w*|new champions?|lost|dropped)\b/i.test(t)) return "";
    return m[0];
  }
  const m = /(?<![\u0621-\u064A])(?:و|ف)?(?:دافع|يدافع|دافعوا|دافعت|تدافع)(?![\u0621-\u064A])[^.\n،]{0,80}?عن\s+(?:ألقاب|لقب|بطول|حزام|أحزمة)[^.\n]{0,80}?أمام[^.\n]{0,60}/.exec(t);
  if (!m || /(?<![\u0621-\u064A])(?:و|ف|ل)?(?:انتزع|ينتزع|استعاد|يستعيد|استعادة|انتزاع|توج|تتويج|خسر|يخسر|خسارة|فقد|يفقد|أطاح|سلب)|الأبطال\s+الجدد|أبطال\s+جدد|بطل(?:ة)?\s+جديد|(?:فاز|فازوا|فازت|يفوز|يفوزون|الفوز)(?![ء-ي])[^.\n]{0,40}?ب(?:ال)?(?:لقب|ألقاب|بطول|حزام)/.test(t)) return "";
  return m[0];
}
/**
 * «Ric Flair Set For First Wrestling Appearance Since Scary Fall» became «ريك فلير يظهر علنا لأول مرة منذ سقوطه…»:
 * an appearance still two weeks away, headlined as if it had happened (INCIDENTS #1167). When the source headline
 * says the thing is scheduled (set for / set to / scheduled / slated / will / to appear) and the Arabic headline
 * carries a bare «يظهر/يعود/ظهر/عاد» with nothing that says it is coming (س…، يستعد، المقبل، موعد، date…),
 * returns the verb so the story is rewritten before publishing.
 */
export function upcomingTitleAsDone(arTitle: string, sourceTitle: string): string {
  const src = String(sourceTitle || "");
  if (!/\b(?:set (?:for|to)|scheduled (?:for|to)|slated (?:for|to)|will (?:appear|return|make|be back)|to (?:appear|return|make (?:his|her|their) (?:return|debut|first)))\b/i.test(src)) return "";
  const t = String(arTitle || "");
  if (/(?:^|[\s«"])(?:سي|ست|سن)[\u0621-\u064A]{2,}|يستعد|تستعد|يتأهب|تتأهب|المقبل|القادم|موعد|مرتقب|يخطط|تخطط|الليلة|غدا|الأسبوع|الشهر|(?:في|يوم)\s+\d|بعد\s+غد/.test(t)) return "";
  // A bare present verb before a named show («ميكي جيمز تظهر في عرض TNA Bound for Glory») reads as coming; past
  // tense, or a present verb with «علنا» / «لأول مرة منذ», reads as already done.
  const past = /(?<![\u0621-\u064A])(?:و)?(ظهر|ظهرت|عاد|عادت)(?![\u0621-\u064A])/.exec(t);
  if (past) return past[1];
  const present = /(?<![\u0621-\u064A])(?:و)?(يظهر|تظهر|يعود|تعود)(?![\u0621-\u064A])/.exec(t);
  return present && /علنا|لأول\s+مرة\s+منذ/.test(t) ? present[1] : "";
}
/**
 * Tony Khan's tweet («In the 4th incredible battle, FTR have evened the score») became «أعلن فريق إف تي آر عن المواجهة
 * عبر وسائل التواصل» (and "FTR announced the matchup on social media"), INCIDENTS #1225. When Tony Khan's tweet is the
 * only one embedded and a story says someone announced it on social media, it has to name him. Returns the phrase.
 */
export function tonyKhanTweetMisattributed(text: string, embeds: string, lang: "ar" | "en" = "ar"): string {
  const handles = [...String(embeds || "").matchAll(/(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status/gi)].map(m => m[1].toLowerCase());
  if (!handles.length || handles.some(h => h !== "tonykhan")) return "";
  const prose = String(text || "").replace(/https?:\/\/\S+/g, " ");
  if (lang === "en") {
    if (/\bTony Khan\b/i.test(prose)) return "";
    return /\b(?:announced|revealed|confirmed)\b[^.\n]{0,60}\b(?:on|via|through) (?:social media|X|Twitter)\b/.exec(prose)?.[0] || "";
  }
  if (/توني\s*خان/.test(prose)) return "";
  return /(?:أعلن|كشف|أكد)ت?(?![ء-ي])[^.\n]{0,60}عبر\s+(?:وسائل\s+التواصل|مواقع\s+التواصل|منصة\s+إكس)/.exec(prose)?.[0] || "";
}
export function claimNotInSource(text: string, source: string, lang: "ar" | "en" = "ar"): string[] {
  const src = String(source || "");
  if (src.replace(/\s+/g, " ").trim().length < 200) return [];
  const t = String(text || "").replace(/https?:\/\/\S+/g, " ");
  const out = SOURCE_CLAIMS.filter(r => r[lang].test(t) && !r.source.test(src)).map(r => r.label);
  if (lang === "ar" && yearRangeAsTwoYears(t, src)) out.push(YEAR_RANGE_LABEL);
  return out;
}
export const YEAR_RANGE_LABEL = "مدة «من 2002 إلى 2005» صارت عامين «عام 2002 وعام 2005»";
/**
 * «عمل محمد حسن مع الاتحاد عام 2002 وعام 2005» when the source says "worked for WWE from 2002 to 2005" (INCIDENTS
 * #1311): the dual «عامي 2002 و2005» is banned, the writer drops it for «عام 2002 وعام 2005», and a three-year run
 * reads as two single years. A pair with no «بين/من» before it, whose years the source joins with to/-/through/until
 * (or between … and), is a range written as two years. Returns the Arabic phrase.
 */
export function yearRangeAsTwoYears(text: string, source: string): string {
  const src = String(source || "");
  for (const m of String(text || "").matchAll(/(?<![ء-ي])(?:(?:خلال|في|بين|من)\s+)?(?:ال)?عام\s+(\d{4})\s+وعام\s+(\d{4})/g)) {
    if (/^(?:بين|من)\s/.test(m[0])) continue;
    const [a, b] = [m[1], m[2]];
    if (Number(b) - Number(a) < 2) continue;
    const range = new RegExp(`\\b${a}\\s*(?:to|-|–|—|through|until|till)\\s*(?:${b}|${b.slice(2)})\\b|\\bbetween\\s+${a}\\s+and\\s+${b}\\b`, "i");
    if (range.test(src)) return m[0];
  }
  return "";
}
/**
 * «يملك مصارع WWE مات كاردونا مجموعة ضخمة…» when the source never ties Cardona to WWE (it named WWE only for his
 * wife, INCIDENTS #1176): a promotion label glued to a wrestler is a fact, and the writer invents it. For each
 * «مصارع/نجم <PROMO> <name>» whose name is in the glossary, the source must name that promotion (or its shows)
 * within ~150 letters of that wrestler. Returns the labels with no such support («WWE مات كاردونا»).
 */
const PROMO_ALIASES: Record<string, RegExp> = {
  WWE: /\b(?:WWE|WWF|Raw|SmackDown|NXT)\b/i,
  AEW: /\b(?:AEW|Dynamite|Collision|Rampage)\b/i,
};
export function promotionLabelNotInSource(text: string, source: string, glossary: Record<string, string>): string[] {
  const src = String(source || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (src.replace(/\s+/g, " ").trim().length < 120) return [];
  const rev = new Map<string, string[]>();
  for (const [en, ar] of Object.entries(glossary || {})) {
    if (!ar || !en) continue;
    rev.set(ar, [...(rev.get(ar) || []), en]);
  }
  const out: string[] = [];
  const re = /(?<![ء-ي])(?:ال)?(?:مصارع|مصارعة|نجم|نجمة)\s+(?:اتحاد\s+)?(WWE|AEW|TNA|NJPW|ROH|NXT|WCW|ECW|CMLL|AAA|GCW|MLW)\s+((?:[ء-ي]+\s+){0,2}[ء-ي]+)/g;
  for (const m of String(text || "").matchAll(re)) {
    const promo = m[1];
    const words = m[2].split(/\s+/);
    let ar = "", ens: string[] = [];
    for (let n = Math.min(3, words.length); n >= 1 && !ens.length; n--) {
      const cand = words.slice(0, n).join(" ");
      if (rev.has(cand)) { ar = cand; ens = rev.get(cand)!; }
    }
    if (!ens.length) continue;
    const alias = PROMO_ALIASES[promo] || new RegExp(`\\b${promo}\\b`, "i");
    let seen = false, backed = false;
    for (const en of ens) {
      const nameRe = new RegExp(en.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"), "gi");
      for (const hit of src.matchAll(nameRe)) {
        seen = true;
        const i = hit.index || 0;
        if (alias.test(src.slice(Math.max(0, i - 150), i + hit[0].length + 150))) { backed = true; break; }
      }
      if (backed) break;
    }
    if (seen && !backed) out.push(`${promo} ${ar}`);
  }
  return out;
}
/**
 * «تحدث داميان بريست عن فترته الأولى كبطل العالم في WWE في عرض WWE SmackDown» when the source only says
 * '"WWE SmackDown" star Damian Priest' and the talk was a podcast (INCIDENTS #1563): a brand label became an
 * event at that show. For each «في/خلال/ضمن عرض <show>» in the text, the source must name that show somewhere
 * other than a "<show> star/superstar/talent" label. Returns the phrases with no such support.
 */
const WEEKLY_SHOWS = ["Raw", "SmackDown", "NXT", "Dynamite", "Collision", "Rampage"];
export function showEventFromBrandLabel(text: string, source: string): string[] {
  const src = String(source || "");
  if (src.replace(/\s+/g, " ").trim().length < 200) return [];
  const out: string[] = [];
  for (const show of WEEKLY_SHOWS) {
    const re = new RegExp(`(?<![ء-ي])(?:في|خلال|ضمن)\\s+عرض\\s+(?:(?:WWE|AEW)\\s+)?${show}(?![A-Za-z])`, "gi");
    const hits = [...String(text || "").matchAll(re)].map(m => m[0]);
    if (!hits.length) continue;
    const showRe = new RegExp(`\\b${show}\\b`, "i");
    if (!showRe.test(src)) continue; // never named at all: other checks own that case
    const label = new RegExp(`\\b(?:WWE\\s+|AEW\\s+)?${show}["”'’]?\\s+(?:super)?(?:stars?|talents?|wrestlers?|roster(?:\\s+member)?)\\b`, "gi");
    if (showRe.test(src.replace(label, " "))) continue;
    out.push(...hits);
  }
  return out;
}
/**
 * «بدأ مسيرته في عالم المصارعة عام 1987» must be what the source says (began / started his
 * career, debuted). "He started working for the then-WWFW in 1987" is a company start, not a
 * career start: the writer compressed it and gave the career a year that is not its own — Bruce
 * Prichard began at 10 (1973) and joined the WWF in 1987 (INCIDENTS #906). When no source
 * sentence ties that year to a career start, the year is dropped before publishing.
 */
export function careerStartNotInSource(text: string, source: string): string {
  if (!text) return text;
  const sentences = String(source || "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+/);
  const backed = (year: string) => sentences.some(s => s.includes(year)
    && (/\b(?:began|started|launched)\b[^.]{0,60}\b(?:career|wrestling|training|business)\b/i.test(s)
      || /\b(?:debuted|made (?:his|her|their) (?:in-ring )?debut)\b/i.test(s)));
  return String(text).replace(
    /(بدأ(?:ت)?\s+(?:[\u0621-\u064A]+(?:[\s\u00A0]+[\u0621-\u064A]+){0,3}\s+)?(?:مسيرته|مسيرتها|مشواره|مشوارها)(?:\s+الطويلة)?(?:\s+في\s+(?:عالم\s+)?المصارعة)?)\s+عام\s+((?:19|20)\d{2})/g,
    (whole, head: string, year: string) => backed(year) ? whole : head);
}
// «مليونين ومئة ألف مشاهد»، «مليونا وثمانمئة ألف مشاهد»: only the last part became digits, «ومئة 1000 مشاهد», and the check refused the
// Raw-on-Netflix story (INCIDENTS #1958). The whole number is written at once: «2.1 مليون مشاهد»، «1.8 مليون مشاهد».
const HUNDRED_WORD = "(?:(?:ثلاث|أربع|خمس|ست|سبع|ثماني?|تسع)?(?:مائة|مئة)|(?:مائت|مئت)(?:ي|ين|ا|ان))";
const hundredOf = (w: string): number => {
  if (/^(?:مائت|مئت)/.test(w)) return 200;
  const i = ["ثلاث", "أربع", "خمس", "ست", "سبع", "ثمان", "تسع"].findIndex((p) => w.startsWith(p));
  return i === -1 ? 100 : (i + 3) * 100;
};
function spelledMillions(text: string): string {
  const units: Record<string, number> = { ثلاثة: 3, أربعة: 4, خمسة: 5, ستة: 6, سبعة: 7, ثمانية: 8, تسعة: 9 };
  return text.replace(new RegExp(`(?<![ء-ي\\d])(?<!\\d[\\s\\u00A0])([وف]?)([بل]?)(?:(مليونين|مليونان|مليوني)|(مليونا|مليون)|(${Object.keys(units).join("|")})\\s+ملايين)\\s+و(${HUNDRED_WORD})\\s+(?:ألفا?|1000)(?![ء-ي\\d])`, "g"),
    (_m, and: string, pre: string, two: string | undefined, one: string | undefined, few: string | undefined, h: string) =>
      `${and}${pre ? pre + "ـ" : ""}${(two ? 2 : one ? 1 : units[few!]) + hundredOf(h) / 1000} مليون`);
}
export function spelledAgesToDigits(body: string): string {
  return spelledMillions(String(body || "")).replace(/(?<![\u0600-\u06FF])(?:(واحدا|ثلاثا|أربعا|خمسا|ستا|سبعا|ثمانيا|تسعا|واحد|اثنين|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة)\s+و)?(?:ال)?(عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين)\s+(عاما|عامًا|عام|سنة)(?![\u0600-\u06FF])/g,
    (_m, u: string | undefined, t: string, w: string) => `${(u ? AGE_UNITS[u] : 0) + AGE_TENS[t]} ${w}`)
    // Round hundreds before a unit: «مسافة لا تقل عن خمسمائة قدم» ← «500 قدم» (INCIDENTS #225)
    .replace(/(?<![\u0600-\u06FF\d])(?<![\d][\s\u00A0])(مائة|مئة|مائتي|مائتين|ثلاثمائة|أربعمائة|خمسمائة|ستمائة|سبعمائة|ثمانمائة|تسعمائة)\s+(قدم|أقدام|متر|أمتار|ميل|كيلومتر|دولار|رطل|كيلوغرام|مشجع|متفرج)(?![\u0600-\u06FF])/g,
      (_m, h: string, w: string) => `${HUNDREDS[h]} ${w}`)
    // An age as an ordinal: «سيكون في الثالثة والأربعين من عمره» ← «في الـ43 من عمره» (INCIDENTS #239)
    .replace(/(?<![\u0600-\u06FF])(?:ال)?(الحادية|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|الحادي|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع)\s+و(?:ال)?(عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين)\s+(من\s+(?:عمره|عمرها|العمر)|عامه|عامها)(?![\u0600-\u06FF])/g,
      (_m, u: string, t: string, w: string) => `الـ${ORD_UNITS[u.replace(/^ال/, "")] + AGE_TENS[t]} ${w}`)
    // «عامها السادس والستين» ← «عامها الـ66» (INCIDENTS #341)
    .replace(/(?<![\u0600-\u06FF])(عامه|عامها)\s+(?:ال)?(الحادية|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|الحادي|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع)\s+و(?:ال)?(عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين)(?![\u0600-\u06FF])/g,
      (_m, w: string, u: string, t: string) => `${w} الـ${ORD_UNITS[u.replace(/^ال/, "")] + AGE_TENS[t]}`)
    // Tens and hundreds of thousands first: «أكثر من ثمانين ألف متفرج» became «ثمانين 1000 متفرج» and refused the story (INCIDENTS #1764)
    .replace(/(?<![\u0600-\u06FF])(?:(واحد|اثنين|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة)\s+و)?(عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين)\s+(?:ألفا?|1000)(?=\s+[\u0621-\u064A])/g,
      (_m, u: string | undefined, t: string) => `${(u ? AGE_UNITS[u] : 0) + AGE_TENS[t]} ألف`)
    .replace(/(?<![\u0600-\u06FF\d])(مائة|مئة|مائتي|مئتي|(?:ثلاث|أربع|خمس|ست|سبع|ثماني?|تسع)(?:مائة|مئة))\s+(?:ألف|1000)(?=\s+(?:تذكرة|مشجع|متفرج|مشاهد|دولار|قدم|متر|ميل)(?![\u0600-\u06FF]))/g,
      (_m, h: string) => `${hundredOf(h)} ألف`)
    // …and round thousands: «أكثر من ألفي تذكرة» ← «2000 تذكرة» (INCIDENTS #238)
    // Never after a number: «899 ألف مشاهد» became «899 1000 مشاهد» (INCIDENTS #244)
    .replace(/(?<![\u0600-\u06FF\d])(?<![\d][\s\u00A0])(ألف|ألفي|ألفين|ألفا)\s+(تذكرة|مشجع|متفرج|مشاهد|دولار|قدم|متر|ميل)(?![\u0600-\u06FF])/g,
      (_m, k: string, w: string) => `${k === "ألف" ? 1000 : 2000} ${w}`)
    // «بمليوني مشاهدة» (dual) ← «بـ2 مليون مشاهدة»
    .replace(/(?<![\u0600-\u06FF\d])(?<![\d][\s\u00A0])([بل])?(?:مليوني|مليونا)\s+(مشاهدة|مشاهد|دولار|تذكرة|مشترك|متابع)(?![\u0600-\u06FF])/g,
      (_m, pre: string | undefined, w: string) => `${pre ? pre + "ـ" : ""}2 مليون ${w}`)
    // Round hundreds before a span of time or a count: «لأكثر من مئتي يوم» ← «200 يوم» (INCIDENTS #508)
    .replace(/(?<![\u0600-\u06FF\d])(?<![\d][\s\u00A0])(مئتي|مئتين|مائة|مئة|مائتي|مائتين|ثلاثمائة|أربعمائة|خمسمائة|ستمائة|سبعمائة|ثمانمائة|تسعمائة)\s+(يوم|يوما|أسبوع|أسبوعا|شهر|شهرا|مرة|مباراة|نزال)(?![\u0621-\u064A])/g,
      (_m, h: string, w: string) => `${h.startsWith("مئتي") || h.startsWith("مئتين") ? 200 : HUNDREDS[h] ?? 100} ${w}`)
    // A year written out: «في عام ألفين وتسعة عشر» ← «في عام 2019» (INCIDENTS #508)
    .replace(/(?<![\u0600-\u06FF])ألفين\s+و(?:(واحد|اثنين|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة)\s+و)?(?:ال)?(عشرين|ثلاثة\s+عشر|أربعة\s+عشر|خمسة\s+عشر|ستة\s+عشر|سبعة\s+عشر|ثمانية\s+عشر|تسعة\s+عشر|أحد\s+عشر|اثني\s+عشر|عشرة|واحد|اثنين|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة)(?![\u0621-\u064A])/g,
      (_m, u: string | undefined, t: string) => {
        const teens: Record<string, number> = { "أحد عشر": 11, "اثني عشر": 12, "ثلاثة عشر": 13, "أربعة عشر": 14, "خمسة عشر": 15, "ستة عشر": 16, "سبعة عشر": 17, "ثمانية عشر": 18, "تسعة عشر": 19, عشرة: 10, عشرين: 20, واحد: 1, اثنين: 2, ثلاثة: 3, أربعة: 4, خمسة: 5, ستة: 6, سبعة: 7, ثمانية: 8, تسعة: 9 };
        return String(2000 + (teens[t.replace(/\s+/g, " ")] ?? 0) + (u ? AGE_UNITS[u] : 0));
      });
}
/**
 * A price written out in words becomes digits: «ستة وعشرين دولارا وتسعة وتسعين سنتا» ← «26.99 دولار»,
 * «دولار واحد وتسعة وتسعين سنتا» ← «1.99 دولار». Amounts stay numerals (style guide); the writer spelled
 * both parts of a Prime Video price (INCIDENTS #495).
 */
export function spelledMoneyToDigits(body: string): string {
  const U = "(?:واحدا|اثنين|ثلاثة|ثلاثا|أربعة|أربعا|خمسة|خمسا|ستة|ستا|سبعة|سبعا|ثمانية|ثمانيا|تسعة|تسعا)";
  const T = "(?:عشرة|عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين)";
  const NUM = `(?:${U}\\s+و${T}|${T}|${U})`;
  const val = (w: string): number => {
    let n = 0;
    for (const x of w.trim().split(/\s+و?/).filter(Boolean)) n += AGE_UNITS[x] ?? AGE_TENS[x] ?? (x === "عشرة" ? 10 : 0);
    return n;
  };
  const re = new RegExp(`(?<![\\u0600-\\u06FF])(?:(${NUM})\\s+دولارا?|دولار\\s+واحد)\\s+و(${NUM})\\s+سنتا(?![\\u0621-\\u064A])`, "g");
  return String(body || "").replace(re, (m, d: string | undefined, c: string) => {
    const dollars = d ? val(d) : 1;
    const cents = val(c);
    return dollars && cents && cents < 100 ? `${dollars}.${String(cents).padStart(2, "0")} دولار` : m;
  });
}
const ORD_UNITS: Record<string, number> = { حادية: 1, ثانية: 2, ثالثة: 3, رابعة: 4, خامسة: 5, سادسة: 6, سابعة: 7, ثامنة: 8, تاسعة: 9, حادي: 1, ثاني: 2, ثالث: 3, رابع: 4, خامس: 5, سادس: 6, سابع: 7, ثامن: 8, تاسع: 9 };
const HUNDREDS: Record<string, number> = { مائة: 100, مئة: 100, مائتي: 200, مائتين: 200, ثلاثمائة: 300, أربعمائة: 400, خمسمائة: 500, ستمائة: 600, سبعمائة: 700, ثمانمائة: 800, تسعمائة: 900 };

/** First phrase of 3+ Arabic words that is immediately repeated (ignoring punctuation and a leading «و»), or null. */
/** A fact carrying a year («هزم أندرتيكر في WrestleMania 33 عام 2017») written twice in one sentence, with filler words
 *  («في، عرض، لاحقا، بالفعل…») ignored (INCIDENTS #1248). Six words, two of them Arabic and one a year. Quotes are left alone. */
const FACT_FILLERS = new Set(["في", "عرض", "بعرض", "لاحقا", "بالفعل", "فعليا", "قد", "عام", "خلال", "ضمن"]);
export function findRepeatedFact(line: string, n = 6): string | null {
  if (/^\s*(?:>|https?:)/.test(line)) return null;
  for (const sentence of line.replace(/«[^»]*»|"[^"\n]*"|“[^”]*”/g, " ").split(/[.!?؟](?=\s|$)/)) {
    const w = [...sentence.matchAll(/\S+/g)].map((m) => m[0].replace(/[،,:؛«»"()]/g, "").replace(/^و(?=[\u0621-\u064A]{3,})/, "")).filter((x) => x && !FACT_FILLERS.has(x));
    for (let i = 0; i + n <= w.length; i++) {
      for (let j = i + n; j + n <= w.length; j++) {
        let k = 0;
        while (k < n && w[i + k] === w[j + k]) k++;
        if (k < n) continue;
        const g = w.slice(i, i + n);
        if (g.filter((x) => /[\u0621-\u064A]{3,}/.test(x)).length >= 2 && g.some((x) => /^(?:19|20)\d\d$/.test(x))) return g.join(" ");
      }
    }
  }
  return null;
}

export function findAdjacentRepeatedPhrase(line: string): string | null {
  const words = [...line.matchAll(/\S+/g)].map(m => m[0].replace(/[،,.:؛!?؟«»"()]/g, "").replace(/^و(?=[\u0621-\u064A]{3,})/, ""));
  for (let n = 3; n <= 12; n++) {
    for (let i = 0; i + 2 * n <= words.length; i++) {
      let same = true;
      for (let k = 0; k < n && same; k++) same = !!words[i + k] && /^[\u0621-\u064A0-9]+$/.test(words[i + k]) && words[i + k] === words[i + n + k];
      // a phrase made only of digits/one Arabic word is a list («2020 2020») — needs 2+ Arabic words
      if (same && words.slice(i, i + n).filter((w) => /[\u0621-\u064A]/.test(w)).length >= 2) return words.slice(i, i + n).join(" ");
    }
  }
  // Two-word «X ال…» phrase written twice («للوزن الثقيل للوزن الثقيل», INCIDENTS #1061). Only when the phrase carries an
  // «ال» so repeated names («بيشوب داير») are left alone.
  for (let i = 0; i + 4 <= words.length; i++) {
    const [a, b] = [words[i], words[i + 1]];
    if (a && b && /^[\u0621-\u064A]{4,}$/.test(a) && /^[\u0621-\u064A]{4,}$/.test(b) && a === words[i + 2] && b === words[i + 3] && (/^(?:[وبكفل])?(?:لل|ال)/.test(a) || /^ال/.test(b))) return `${a} ${b}`;
  }
  return null;
}

/**
 * A clause written twice in one paragraph: «…إثر تغلبه على دومينيك ميستيريو في عرض AAA
 * TripleMania 34 الشهر الماضي، وهذا يأتي بعد تغلبه على دومينيك ميستيريو في عرض AAA
 * TripleMania 34 الشهر الماضي حيث…» (INCIDENTS #258). Seven or more words repeated
 * word-for-word are never intended: drop the second copy and its lead-in back to the
 * comma that ends the first one.
 * Not when one copy is what he said and the other tells it: «أشار خان إلى أن AEW كان أول من أعلن عن موعد 10 أبريل. وقال:
 * "كنا أول من أعلن عن موعد 10 أبريل، وأعتقد…"» was cut to «"كنا وأعتقد…"», twice (INCIDENTS #1779).
 */
export function dropRepeatedClause(line: string, minWords = 7): string {
  const quoted = (pos: number) => {
    const before = line.slice(0, pos);
    return (before.match(/"/g) || []).length % 2 === 1 || before.lastIndexOf("«") > before.lastIndexOf("»") || before.lastIndexOf("“") > before.lastIndexOf("”");
  };
  for (let guard = 0; guard < 5; guard++) {
    const words = [...line.matchAll(/\S+/g)].map(m => ({ w: m[0].replace(/[،,.:؛!?؟«»"()]/g, ""), start: m.index!, end: m.index! + m[0].length }));
    let hit: { i: number; j: number; n: number } | null = null;
    for (let i = 0; i < words.length && !hit; i++) {
      for (let j = i + minWords; j + minWords <= words.length && !hit; j++) {
        let n = 0;
        while (j + n < words.length && i + n < j && words[i + n].w && words[i + n].w === words[j + n].w) n++;
        if (n >= minWords && quoted(words[i].end) === quoted(words[j].end)) hit = { i, j, n };
      }
    }
    if (!hit) return line;
    const firstEnd = words[hit.i + hit.n - 1].end;
    const comma = line.lastIndexOf("،", words[hit.j].start);
    const cut = comma >= firstEnd - 1 ? comma + 1 : words[hit.j].start;
    line = (line.slice(0, cut).replace(/\s+$/, "") + " " + line.slice(words[hit.j + hit.n - 1].end).replace(/^[\s،,]+/, "")).replace(/\s+$/, "");
  }
  return line;
}

/**
 * The same name written twice in one list: «…يضم هيذر باي إليغانس وإم باي إليغانس ومستر إليغانس، وإم باي إليغانس،
 * ومستر إليغانس.» and «Ash By Elegance, Heather By Elegance, Ash By Elegance, and Mr. Elegance» went live in the
 * George Iceman story (INCIDENTS #892). An item of two to five words repeated as its own list item in the same
 * sentence is never intended: the later copy and the separator before it go.
 */
export function dropRepeatedListItem(text: string): string {
  if (!text) return text;
  const SEP = /(،\s*و?|,\s+(?:and\s+)?)/g;
  const norm = (s: string) => s.replace(/[«»"“”()*]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  const subItems = (s: string) => s.split(/\s+(?:and\s+|و(?=[\u0621-\u064A]))/).slice(-4).map(norm);
  const short = (k: string) => { const n = k.split(" ").length; return n >= 2 && n <= 5; };
  return text.split("\n").map(line => {
    if (/^\s*(?:>|https?:|<|\|)/.test(line)) return line;
    return line.replace(/[^.!?؟]+[.!?؟]*/g, (sentence: string, offset: number) => {
      const parts = sentence.split(SEP); // [segment, sep, segment, sep, segment…]
      if (parts.length < 5) return sentence;
      let head = norm(parts[0]);
      let run: string[] = short(head) ? [head] : [];
      const keep: string[] = [parts[0]];
      for (let i = 1; i < parts.length; i += 2) {
        const sep = parts[i], raw = parts[i + 1] ?? "";
        const item = raw.replace(/[.!?؟]+\s*$/, "");
        const key = norm(item);
        const before = line.slice(0, offset) + keep.join(""); // a quote is never touched: «pushing me, pushing me»
        const inQuote = (before.split("«").length > before.split("»").length) || (before.split('"').length % 2 === 0) || (before.split("“").length > before.split("”").length);
        // the run started by a longer part: «…الذي يضم أيضا هيذر باي إليغانس وإم باي إليغانس ومستر إليغانس»,
        // «which includes Ash By Elegance»
        if (!inQuote && short(key) && !/\d/.test(key) && key.replace(/[^\p{L}]/gu, "").length >= 6 &&
            ([head, ...run].some(p => p === key || p.endsWith(" " + key)) || subItems(head).includes(key))) {
          keep.push(raw.slice(item.length)); // keep the sentence's end mark
          continue;
        }
        if (short(key)) run.push(key); else { head = key; run = []; }
        keep.push(sep, raw);
      }
      return keep.join("");
    });
  }).join("\n");
}

/**
 * A block the writer glued onto the end of a paragraph: «…(9:18). **المواجهة الثالثة…**» (CMLL Viernes
 * Espectacular) and «…قال: > "…"» (Booker T, Lash Legend) rendered as plain text with a stray «>» or «**».
 * A match heading or a quote marker always starts its own paragraph (INCIDENTS #404).
 */
export function splitQuoteNarration(text: string): string {
  if (!text) return text;
  const ATTR = /^((?:[A-Z][\w'.’-]*\s+){1,4}(?:said|says|wrote|tweeted|added|noted|explained|continued|interjected|stated|told\s+\S+|recalled|replied|admitted|revealed|posted|claimed)\b[^.!?]*[.!?])\s+(\S.*)$/;
  return text.split("\n").map((line) => {
    const m = /^(\s*>\s*)(["“][^"“”]*[.!?]["”])\s+([A-Z].*)$/.exec(line);
    if (!m) return line;
    const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
    const a = ATTR.exec(m[3]);
    if (a) return words(a[2]) >= 4 && !/^["“]/.test(a[2]) ? `${m[1]}${m[2]} ${a[1]}\n\n${a[2]}` : line;
    return words(m[3]) >= 6 ? `${m[1]}${m[2]}\n\n${m[3]}` : line;
  }).join("\n");
}

export function splitGluedBlocks(text: string): string {
  if (!text) return text;
  return splitQuoteNarration(text)
    .replace(/([.!؟?)”"»:])[ \t]+(\*\*(?:المواجهة|الحدث الرئيسي)\s)/g, "$1\n\n$2")
    .replace(/([^\n>])[ \t]+> (?=["«“])/g, "$1\n\n> ")
    // «…حول إعداد ألعاب نارية إضافية للعرض. > لقد سربنا…»: a quote with no opening mark glued after a sentence
    // showed a literal «>» in the Jinder Mahal story, Arabic and English (INCIDENTS #1442)
    .replace(/([.!؟?”"»])[ \t]+>[ \t]+(?=[^\s>])/g, "$1\n\n> ")
    // A line of narration right under a quote line becomes part of the quote in Markdown (lazy continuation): the
    // Stephanie Vaquer story showed «Vaquer competed at three live events…» inside Meltzer's quote (INCIDENTS #1223)
    .replace(/^(>[^\n]*)\n(?=[ \t]*[^>\s])/gm, "$1\n\n");
}

/**
 * «وفي سياق متصل،» and «على صعيد آخر،» open a sentence and say nothing: the style guide bans them, and 184 stories had
 * them when the Rhio roundup went live (INCIDENTS #1223). At the start of a sentence the phrase simply goes.
 */
/**
 * «…available at this link» means nothing without the source's link: «وأضافت أن كتابها متاح عبر الرابط المخصص له.»
 * went live in the CJ Perry story (INCIDENTS #1226). The sentence goes; a sentence inside a quote stays.
 */
export function dropLinkPointerSentences(text: string): string {
  if (!text || !/الرابط|الموقع الرسمي|موقعنا/.test(text)) return text;
  // «If you missed anything from this week's episode, catch up by clicking here» became «يمكنكم متابعة أحداث العرض الأخيرة
  // عبر الموقع الرسمي لاتحاد WWE.» (Cena on LA Knight, INCIDENTS #1678). A live broadcast on the official site is real
  // viewing information and stays.
  const out = text.replace(/(?<=^|[.؟!»"][ \t]+)و?(?:يمكن|بإمكان)[^.؟!\n«»"]*?(?:الاطلاع على|متابعة)\s+(?![^.؟!\n]*(?:مباشر|بث))[^.؟!\n«»"]{0,60}?(?:أحداث|قائمة|بطاقة|التغطية|تغطية|النتائج|نتائج|تفاصيل|ملخص|ما فات)[^.؟!\n«»"]{0,60}?(?:عبر|على|من خلال|في)\s+(?:الموقع الرسمي|موقعنا)[^.؟!\n«»"]*\.?[ \t]*(?=$|\n|[ء-ي])/gm, "").replace(/(?<=^|[.؟!»"][ \t]+)[^.؟!\n«»"]*(?:متاح|متاحة|متوفر|متوفرة|يتوفر|تتوفر)[^.؟!\n«»"]{0,50}?(?:عبر|من خلال|على|في)\s+(?:هذا\s+)?الرابط(?:\s+(?:المخصص(?:\s+(?:له|لها))?|التالي|المرفق))?\.?[ \t]*(?=$|\n|[ء-ي])/gm, "");
  return out === text ? text : out.replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * A closing sentence that explains the joke instead of reporting it: «يذكر أنه من غير المعتاد الذهاب إلى المدرسة الثانوية
 * للحصول على شهادة جامعية، في إطار الطابع الساخر لتصريحاته.» (RJ City story 20/11 — INCIDENTS #1444). No source says it:
 * a whole sentence outside a quote that names the «ساخر/هزلي/طريف/مازح» nature of the remarks, with no digit, goes.
 */
export function dropJokeExplainers(text: string): string {
  if (!text || !/الطابع|طابع/.test(text)) return text;
  const out = text.replace(/(?<=^|[.؟!»"][ \t]+)[^.؟!\n«»"\d]*(?:ال)?طابع\s+(?:ال)?(?:ساخر|هزلي|طريف|مازح|فكاهي|كوميدي)\s+(?:ل|في\s+)?(?:تصريحات|حديث|كلام|تعليق|منشور|رد)(?:ه|ها|هم)?[^.؟!\n«»"\d]*\.[ \t]*/gm, "");
  return out === text ? text : out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function dropFillerOpeners(text: string): string {
  if (!text) return text;
  return text.replace(/(?<=^|[.؟!»"][ \t]+)(?:و?في سياق متصل|و?على صعيد (?:آخر|متصل)|و?من جهة أخرى)[،,][ \t]*(?=\S)/gm, "");
}

/**
 * The dual pronoun «-هما» is never written (style guide: no dual at all): «علاقتهما» → «علاقتهم», «بينهما» → «بينهم».
 * About a quarter of the stories carried it (INCIDENTS #463). Words whose verb or predicate must agree with the dual
 * («أنهما ستواجهان», «وهما», «كلاهما») and dual nouns («لقبيهما») are left to the dual_form check and the editor.
 */
const DUAL_PRONOUN_KEEP = /^(?:[وفبلك]?(?:مهما|هما)|[وفبلك]?(?:أنهما|إنهما|لكنهما|كأنهما)|ولكنهما|[وفبلك]?(?:متهما|ملهما|مبهما|مساهما|متفاهما|سهما|درهما)|كلاهما|كليهما|كلتاهما|كلتيهما|وكلاهما)$/;
const DUAL_PRONOUN_PREP = /^[وف]?(?:عل|إل|ف|لد)يهما$/;
export function dualPronounsToPlural(text: string): string {
  if (!text) return text;
  // «أول لقب لهما في WWE»: one letter before «هما», so the general rule below never saw it (INCIDENTS #1889)
  return text.replace(/(?<![ء-ي])([وف]?ل)هما(?![ء-ي])/g, "$1هم").replace(/(?<![ء-ي])[ء-ي]{2,}هما(?![ء-ي])/g, (w) => {
    if (DUAL_PRONOUN_KEEP.test(w)) return w;
    if (/يهما$/.test(w) && !DUAL_PRONOUN_PREP.test(w)) return w;
    return w.slice(0, -1);
  });
}

/** A prose paragraph that stops with no full stop («…في كواليس العروض» at the end of the Tiffany Stratton story,
 *  INCIDENTS #1493) gets one. Prose only: long Arabic lines, never a quote, list, heading, card or link line. */
export function endProseParagraphs(body: string): string {
  return String(body || "").split("\n").map((line) => {
    const t = line.trimEnd();
    if (t.length < 60 || /^\s*(?:[>#*|\-–•]|\d+[.)-]|https?:|<|!\[|\{)/.test(t)) return line;
    if ((t.match(/[\u0621-\u064A]/g) || []).length < 30 || t.split(/\s+/).length < 10) return line;
    if (/🏆|\*\*|:\s(?!«)/.test(t)) return line; // winner lines and labelled card lines are not prose
    return /[\u0621-\u064A]»?$/.test(t) ? `${t}.` : line;
  }).join("\n");
}

/** «ثلاثي دون كاليس فاميلي المكون من جوش ألكسندر ووهيتشيسيرو وروكي روميرو» and «(المكون من وواردلو، ترينت بيريتا…)»
 *  went live (Collision and Dynamite stories of 26 November, INCIDENTS #1548): the list's «و» typed twice before a name,
 *  or a «و» before the FIRST name of a list. A glossary word is the proof: «وو» + a name that doesn't start with «و»
 *  is one «و» too many (names of five letters or more only: «ووجود» is «و» + «وجود», not a name «جود»; «ووكر/وودز» stay), and «من و» + a name that starts with «و»
 *  loses the stray «و» only when what is left is a glossary word and the «و»-form isn't. */
let WAW_WORDS: Set<string> | null = null;
export function fixDoubledWaw(text: string): string {
  if (!text || !text.includes("وو")) return text;
  if (!WAW_WORDS) {
    noWawRe();
    WAW_WORDS = new Set(ALL_AR_NAMES.flatMap((v) => v.split(/\s+/)).filter((w) => /^[\u0621-\u064A]{3,}$/.test(w)));
  }
  const words = WAW_WORDS;
  return text
    .replace(/(?<![\u0621-\u064A])وو([\u0621-\u064A]{5,})(?![\u0621-\u064A])/g, (m, w: string) =>
      !w.startsWith("و") && words.has(w) && !words.has(`وو${w}`) ? `و${w}` : m)
    .replace(/((?:^|[\s(])(?:من|المكون من|المكونة من|بقيادة|ضم|تضم|يضم)\s)و(و[\u0621-\u064A]{2,})(?![\u0621-\u064A])/g, (m, pre: string, w: string) =>
      words.has(w) && !words.has(`و${w}`) ? `${pre}${w}` : m);
}

/** «حركة rolling senton وحركة PME»: a move's name copied in small letters stopped the whole SmackDown report of 25 December
 *  (lowercase_latin_phrase). Straight after «حركة» it is a move's name, so it takes its capitals: «حركة Rolling Senton» (INCIDENTS #1877). */
export function capitalMoveNames(text: string): string {
  return String(text || "").replace(/(?<![ء-ي])([وفبل]{0,2}(?:ال)?(?:حركة|حركتي|حركات|لحركة)\s+)([a-z][a-z'’-]+(?:\s+[a-z][a-z'’-]+){0,4})(?![A-Za-z0-9/.])/g,
    (_m, pre: string, name: string) => pre + name.replace(/(^|[\s-])([a-z])/g, (_x, b: string, c: string) => b + c.toUpperCase()));
}

/** «تلقى موجة كبيرة من التعليقات من الجماهير» when the source says the fans turned on him (Ricky Saints story): the headline spoke of
 *  criticism and the body never did. When the source reports criticism, a wave of «comments» is a wave of criticism (INCIDENTS #1882). */
export function criticismNotComments(body: string, source: string): string {
  if (!/\b(?:backlash (?:over|from|for|after|online)|(?:caught|catching|drew|drawing|receiv\w+|taking|took) (?:\w+ ){0,3}(?:heat|backlash|criticism|flak)|(?:fans|people) (?:\w+ ){0,3}(?:criticiz|criticis|slam|blast)\w+)\b/i.test(String(source || ""))) return body;
  return String(body || "").replace(/((?:موجة|سيل)(?:ا)?(?: (?:كبيرة?|واسعة?|هائلة?|ضخمة?))? من )(?:التعليقات|ردود الفعل|الردود)(?= (?:من )?(?:قبل )?(?:الجماهير|الجمهور|المشجعين|المتابعين))/g, "$1الانتقادات");
}

/** «megalomaniacal» is «مهووس بالعظمة»; «مهووس بالسيطرة» is a control freak (Tamyra Mensah Stock story, INCIDENTS #1887). */
export function megalomaniacNotControlFreak(text: string, source: string): string {
  const s = String(source || "");
  if (!/\bmegalomania/i.test(s) || /\bcontrol(?:ling|[- ]freak)/i.test(s)) return text;
  return String(text || "").replace(/((?<![ء-ي])[وف]?(?:ال)?مهووس(?:ا|ة|ين|ون|ات)?) بالسيطرة(?![ء-ي])/g, "$1 بالعظمة");
}

/** «Okada is one of the most decorated wrestlers ever» came out as a quote with no subject: «أفضل المصارعين المحترفين على مر
 *  التاريخ، فهو…». When the source says «one of the …», a quote opening on that bare superlative is «هو من أفضل …» (INCIDENTS #1887). */
export function oneOfTheBestInQuote(body: string, source: string): string {
  if (!/\bone of the (?:most|best|greatest|biggest|finest)\b/i.test(String(source || ""))) return body;
  return String(body || "").replace(/«((?:أفضل|أعظم|أكثر|أشهر) (?:المصارعين|النجوم|الأساطير|الأبطال)(?: ال[ء-ي]+)? على (?:مر التاريخ|الإطلاق)، (?:ف|و)?هو(?![ء-ي]))/g, "«هو من $1");
}

let WOMEN_PAIR_RE: RegExp | null | undefined;
/** «تحدثت كل من هارلي كاميرون وكريس ستاتلاندر عن تجربتهم»: dualPronounsToPlural turns «تجربتهما» into «تجربتهم» even when
 *  the two are women. Right after a pair of women that nothing else is listed with, «-هم» is «-هن» (INCIDENTS #1884). */
export function feminineTheirsAfterWomen(text: string): string {
  if (WOMEN_PAIR_RE === undefined) {
    let names: string[] = [];
    try { names = JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "women-wrestlers.json"), "utf-8")).names || []; } catch {}
    const w = names.filter(Boolean).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|");
    WOMEN_PAIR_RE = w ? new RegExp(`((?<![ء-ي])(?:كل من|الثنائي|بين|دفاع|[ء-ي]{2,}ت|ت[ء-ي]{3,})\\s+(?:${w})\\s+و(?:${w})\\s+(?:(?:عن|في|خلال|على|بعد|قبل)\\s+)?(?!ال|لت|لي)[ء-ي]{3,})هم(?![ء-ي])`, "g") : null;
  }
  return womenOnlyTheirs(WOMEN_PAIR_RE ? text.replace(WOMEN_PAIR_RE, "$1هن") : text);
}

let WOMEN_NAMES: Set<string> | undefined;
let ALL_NAMES_RE: RegExp | undefined;
/** The words whose «-هم» is made «-هن»; «تاريخهم معا وفوزهم» (Paige and AJ Lee) was not among them (INCIDENTS #1922). */
const WOMEN_THEIRS_RE = /(?<![ء-ي])([وف]?[بل]?(?:بين|مسيرت|علاقت|مواجهت|نزال|نزالات|منافست|تاريخ|فوز|شراكت|صداقت|تعاون|قصت|خلاف|عودت|تحالف))هم(?![ء-ي])/;
/** «لا تمانع بايج العودة لمواجهة مرسيدس موني، مؤكدة وجود قصة جاهزة بينهم نظرا لما حدث خلال مسيرتهم»: the two women are not side by side, so
 *  the pair rule above never saw them (INCIDENTS #1921). Only when every name in the sentence is a woman's, two or more of them, and no
 *  other group of people is mentioned. */
export function womenOnlyTheirs(text: string): string {
  if (!WOMEN_THEIRS_RE.test(String(text || ""))) return text;
  if (!WOMEN_NAMES) {
    noWawRe(); // fills ALL_AR_NAMES
    try { WOMEN_NAMES = new Set(JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "women-wrestlers.json"), "utf-8")).names || []); } catch { WOMEN_NAMES = new Set(); }
    const all = [...new Set([...ALL_AR_NAMES, ...WOMEN_NAMES])].filter(n => n && n.length > 2 && !/[A-Za-z]/.test(n)).sort((a, b) => b.length - a.length);
    ALL_NAMES_RE = new RegExp(`(?<![ء-ي])[وفبل]?(${all.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![ء-ي])`, "g");
  }
  // «بايج» alone is Paige unless the story is about Ethan or Michael Page, so she can't be in the shared list
  const woman = (n: string) => WOMEN_NAMES!.has(n) || (n === "بايج" && !/(?:إيثان|مايكل|فينوم) (?:فينوم )?بايج/.test(text));
  return text.replace(/[^.!؟\n]+/g, (sentence) => {
    if (!WOMEN_THEIRS_RE.test(sentence)) return sentence;
    if (/(?<![ء-ي])[وفبل]?(?:ال)?(?:مصارعين|رجال|نجوم|جماهير|جمهور|مشجعين|مسؤولين|لاعبين|أعضاء|فريق|زوج|زوجها|والدها|مدرب|مدربها)(?![ء-ي])/.test(sentence)) return sentence;
    const named = new Set([...sentence.matchAll(ALL_NAMES_RE!)].map(m => m[1]));
    if (named.size < 2 || [...named].some(n => !woman(n))) return sentence;
    return sentence.replace(new RegExp(WOMEN_THEIRS_RE.source, "g"), "$1هن");
  });
}

/** «كشف هيل…، مشيرا إلى أنه نال إعجاب الجماهير» when it is the outlet that says «Hill impressed the fanbase»: the writer's own
 *  remark is told as news, never put in the wrestler's mouth (Shiloh Hill story, INCIDENTS #1884). */
export function outletPraiseNotHisWords(body: string, source: string): string {
  const said = String(source || "").split(/(?<=[.!?]["”]?)\s+/).filter(s => /\bimpressed (?:the )?(?:\w+ )?(?:fans|fanbase|crowd|audience)\b/i.test(s));
  if (!said.length || said.some(s => /["“”]|\b(?:said|says|noted|added|claim(?:s|ed)|stated|believes|feels|felt)\b/i.test(s))) return body;
  return String(body || "").replace(/،\s*(?:مشيرا|مؤكدا|موضحا|مضيفا) (?:إلى )?أنه نال إعجاب/g, "، ونال إعجاب")
    .replace(/،\s*(?:مشيرة|مؤكدة|موضحة|مضيفة) (?:إلى )?أنها نالت إعجاب/g, "، ونالت إعجاب");
}

/** «نظرا لكونهما يؤديان الشخصيات الشريرة»: dualPronounsToPlural makes the pronoun «لكونهم» and its verb stayed dual, so the check
 *  refused the MJF/Okada story in every try. Right after a plural «-هم» pronoun the verb is plural whatever its root, and «يؤديان دور/شخصية»
 *  is always people. «يستهان/يستعان بهم» are passive singulars and stay (INCIDENTS #1885). Idempotent. */
export function pluralVerbAfterTheirs(text: string): string {
  const plural = (pre: string, stem: string) => `${pre}${stem.replace(/ي$/, "")}ون`;
  return String(text || "")
    .replace(/(?<![ء-ي])([وف]?(?:لكونهم|كونهم|بكونهم|لأنهم|بأنهم|أنهم|إنهم|لكنهم)\s+(?:(?:لا|قد)\s+)?س?)(ي(?!ستهان|ستعان)[ء-ي]{3,6})ان(?![ء-ي])/g,
      (_m, pre: string, stem: string) => plural(pre, stem))
    // «أن التقدم في العمر وعالم التمثيل في هوليوود قد دفعاه لتحقيق»: two things, not two people, take the feminine singular; people take the plural (CM Punk story, INCIDENTS #1894)
    .replace(/([^.!؟\n]{0,120})(?<![ء-ي])([وف]?)دفعا(ه|ها|هم)(?![ء-ي])/g, (_m, before: string, pre: string, obj: string) =>
      `${before}${pre}${/(?<![ء-ي])[وفبل]?(?:ال)?(?:عالم|تمثيل|هوليوود|ضغط|ضغوط|عمر|رغبة|طموح|شهرة|إصابة|إصابات|غضب|حماس|خوف|ظروف|عودة|مظهر|عمل)(?![ء-ي])/.test(before) ? "دفعت" : "دفعو"}${obj}`)
    // «يعتقد أنهما غرما ماليا» (Batista/Booker T fight, INCIDENTS #1888)
    .replace(/(?<![ء-ي])([وف]?(?:لأنهم|بأنهم|أنهم|إنهم))ا? غرما(?: ماليا)?(?![ء-ي])/g, "$1 دفعوا غرامة مالية")
    // «بأنهما تعرضا لغرامة مالية», «مثلا مصدر إلهام كبير له وجعلاه يرغب» (JBL and The Righteous stories, INCIDENTS #1889)
    .replace(new RegExp(`(?<![${AR}])([وف]?(?:لأن|بأن|أن|إن|لكن)هم)ا?(\\s+(?:قد\\s+)?)(${PEOPLE_PAST_DUALS}|تعرض)ا(?![${AR}])`, "g"), "$1$2$3وا")
    .replace(/(?<![ء-ي])([وف]?)مثلا(?=\s+(?:مصدر|قدوة|نموذجا)(?![ء-ي]))/g, "$1مثلوا")
    .replace(/(?<![ء-ي])([وف]?)جعلا(ه|ها|هم|ني|نا)(?![ء-ي])/g, "$1جعلو$2")
    .replace(/(?<![ء-ي])([وف]?س?)يؤديان(?=\s+(?:ال)?(?:دور|أدوار|شخصي|شخصيات|عروض|حرك))/g, "$1يؤدون");
}

/** «Reports have placed Amore backstage at the Performance Center» came out as a fact: «الذي تواجد مؤخرا في كواليس…»
 *  (Big Cass story). What the source gives as reports stays a report (INCIDENTS #1888). Idempotent. */
export function reportedBackstage(body: string, source: string): string {
  if (!/\breports? (?:have |has |had )?(?:placed|put|had) (?:[\w.'’-]+ ){1,4}backstage\b/i.test(String(source || "")) || /تقارير|تقرير/.test(body || "")) return body;
  return String(body || "").replace(/(?<![ء-ي])(الذي|التي) (تواجدت?|كانت? (?:متواجد|موجود)(?:ا|ة))(?= (?:مؤخرا )?(?:في|خلف|وراء) (?:ال)?كواليس)/g,
    (_m, who: string, was: string) => `${who} ذكرت تقارير ${who === "التي" ? "أنها" : "أنه"} ${was}`);
}

/** «وبطل d العالم للفرق», «عام c يخبرونه»: one stray Latin letter left between two Arabic words (INCIDENTS #1890).
 *  «v» and «x» are left alone: they can stand for «versus» and «times». */
export function dropStrayLatinLetter(text: string): string {
  return String(text || "").replace(/(?<=[ء-ي][،:]?) [a-uwyz](?= [ء-ي])/g, "")
    // «بودكاست My World w/ جيف جاريت»: the source's shorthand for «with»
    .replace(/(?<=[A-Za-zء-ي] )w\/ ?(?=[ء-ي])/g, "مع ");
}

/** «Danielson also teased a return to the ring» came out as «لمحت تقارير إلى إمكانية عودة براين دانيلسون إلى الحلبة»: the
 *  wrestler said it, no report did (New Level story, INCIDENTS #1890). Only when the source names no report at all. */
export function teasedByHimselfNotReports(body: string, source: string): string {
  const src = String(source || "");
  if (!/\bteas(?:ed|es|ing)\b[^.]{0,30}\breturn/i.test(src) || /\b(?:report(?:s|ed|edly|ing)?|rumou?rs?|sources?|speculation)\b/i.test(src)) return body;
  let women: string[] = [];
  try { women = JSON.parse(fs.readFileSync(path.join(EDITORIAL_DIR, "women-wrestlers.json"), "utf-8")).names || []; } catch {}
  return String(body || "").replace(/(?<![ء-ي])([وف]?)[أا]?لمحت (?:بعض )?(?:ال)?تقارير إلى ((?:إمكانية|احتمال|احتمالية) )?عودة ([ء-ي]+(?: [ء-ي]+){0,2}?)(?= (?:إلى|للحلبة|في|خلال)(?![ء-ي]))/g,
    (_m, w: string, maybe: string | undefined, who: string) => {
      const her = women.includes(who);
      return `${w}ألمح${her ? "ت" : ""} ${who} إلى ${maybe || ""}${her ? "عودتها" : "عودته"}`;
    });
}

/** The same Arabic quote twice, inside the text and again as a «> "…"» block under it (Tommy Dreamer on Joe Hendry, INCIDENTS #1891):
 *  the block goes when its whole text already stands in the paragraphs. Idempotent. */
/** «كما أعلنت مرسيدس موني توقيع عقد جديد…» came back word for word two matches after «وأعلنت مرسيدس موني…» (Dynamite results, INCIDENTS
 *  #2039). A whole sentence of ten words or more told again goes, the first stays; quotes, headings and winner lines are left alone. */
export function dropRepeatedSentence(body: string): string {
  const seen = new Set<string>();
  return String(body || "").split("\n").map(line => {
    if (!line.trim() || /^\s*(?:\*\*|[-*>#|]|🏆|🤝|https?:|<)/.test(line)) return line;
    const parts = line.split(/(?<=[.!؟])(\s+)/);
    let dropped = false, out = "";
    for (let i = 0; i < parts.length; i += 2) {
      const key = parts[i].trim().replace(/^(?:كما\s+|و(?=[ء-ي]))/, "").replace(/[.!؟،]/g, "").replace(/\s+/g, " ");
      const whole = /[.!؟]$/.test(parts[i].trim()) && !/[«»"“”]/.test(key) && key.split(" ").length >= 10;
      if (whole && seen.has(key)) { dropped = true; continue; }
      if (whole) seen.add(key);
      out += parts[i] + (parts[i + 1] || "");
    }
    return dropped ? out.trimEnd() : line;
  }).join("\n").replace(/\n{3,}/g, "\n\n");
}

export function dropRepeatedArabicQuote(body: string): string {
  const flat = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const lines = String(body || "").split("\n");
  const prose = ` ${flat(lines.filter((l) => !/^\s*>/.test(l)).join("\n"))} `;
  const kept = lines.filter((l) => {
    if (!/^\s*>/.test(l) || !/[ء-ي]/.test(l)) return true;
    const quote = flat(l);
    return quote.length < 30 || !prose.includes(` ${quote} `);
  });
  return kept.length === lines.length ? String(body || "") : kept.join("\n").replace(/\n{3,}/g, "\n\n");
}

/** «JBL Believes Matt & Jeff Hardy Will End Their Careers In WWE» opened with «أكد … سينهون مسيرتهم»: what the source's headline
 *  gives as a belief about the future is «توقع» in the opening, not «أكد» (INCIDENTS #1891). Idempotent. */
export function believesNotConfirms(body: string, sourceTitle: string): string {
  if (!/\b(?:Believes?|Thinks?|Expects?|Predicts?)\b.*\bWill\b/i.test(String(sourceTitle || ""))) return body;
  return String(body || "").replace(/^(\s*)أكد(ت?)(?= [^.\n]*(?<![ء-ي])أن[^.\n]* س[يت][ء-ي]{3,})/, "$1توقع$2");
}

/** Joe Hendry's nickname «Global Hero» came out as «البطل العالمي», which reads as a world champion (INCIDENTS #1891). */
export function globalHeroNotChampion(body: string, source: string): string {
  if (!/\bGlobal Hero\b/i.test(String(source || ""))) return body;
  return String(body || "")
    .replace(/["«“]?البطل العالمي["»”]? (?=جو هندري)/g, "")
    .replace(/["«“]?البطل العالمي["»”]?(?![ء-ي])/g, "جو هندري");
}

/** «في أحدث حلقة من بودكاست Something To Wrestle» while the source only says «during an episode of»: «أحدث» stays only when the
 *  source calls it the latest one or gives its date (JBL on the Hardys, INCIDENTS #1892). Idempotent. */
export function latestEpisodeOnlyIfSaid(body: string, source: string): string {
  const src = String(source || "");
  if (!src.trim() || /\b(?:latest|newest|most recent|new (?:episode|edition))\b/i.test(src)) return body;
  if (/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}\b[^.\n]{0,20}\b(?:episode|edition)\b/i.test(src)) return body;
  return String(body || "").replace(/(?<![ء-ي])([وف]?(?:في|خلال)) أحدث حلقة من (?=بودكاست|برنامج)/g, "$1 حلقة من ");
}

/** «miniature tables, ladders and chairs» (WeeLC) came out as «أثاث مصغر», furniture (Hornswoggle and El Torito, INCIDENTS #1892). */
export function miniatureWeaponsNotFurniture(body: string, source: string): string {
  if (!/\b(?:mini(?:ature)?|tiny|small)[- ]+tables,? ladders,? (?:and|&) chairs\b/i.test(String(source || ""))) return body;
  return String(body || "").replace(/(?<![ء-ي])([وبل]?)(?:أثاث|قطع أثاث) (?:مصغرة?|صغيرة?)(?![ء-ي])/g, "$1طاولات وسلالم وكراسي مصغرة");
}

/** «I am so thrilled» inside a quote lost its «أنا»: «…خلال عام 2026، وسعيد جدا لأنهم…» (Tony Khan, INCIDENTS #1892). Idempotent. */
export function thrilledNeedsSpeaker(body: string): string {
  return String(body || "").replace(/«[^«»]*»/g, (quote) => quote.replace(/([،.] )و(سعيدة?) جدا (?=لأن|ب)/g, "$1وأنا $2 جدا "));
}

/** «will be back way sooner than everyone thinks» came out as «سيعود قريبا جدا وبشكل يفوق توقعات الجميع», a grand return, not an early one (Swerve, INCIDENTS #1896). */
export function soonerThanThought(text: string, source: string): string {
  const said = String(source || "").match(/\b(?:(way|much|far|a lot) )?sooner than (?:every(?:one|body)|any(?:one|body)|people|you|most|we)\b[^.\n]{0,20}\b(?:think|expect|believe|imagine)/i);
  if (!said) return text;
  return String(text || "").replace(/(?<![ء-ي])(?:قريبا(?: جدا)? )?و?(?:بشكل|بسرعة|بصورة) [يت]فوق (?:كل )?(?:توقعات|تصور|تصورات) الجميع(?![ء-ي])/g, `أسرع ${said[1] ? "بكثير " : ""}مما يتوقع الجميع`);
}

/** «يصف تعليق ام جيه اف باللطيف» for "those comments were cute" (Bischoff, INCIDENTS #1899): calling a rival's words cute is mockery,
 *  and «لطيف» reads as praise. Only when the source calls a comment cute. */
export function cuteIsMockery(text: string, source: string): string {
  if (!/\b(?:comments?|remarks?|statements?|claims?|words|take)\b[^.\n]{0,60}?(?:\b(?:was|were|is|are|as)\s+)?['‘"“]?\bcute\b/i.test(String(source || ""))) return text;
  return String(text || "")
    .replace(/(?<![ء-ي])(و?)(يصف|وصف) ((?:تعليق|تعليقات|تصريح|تصريحات|كلام)(?![ء-ي])[^.\n«»]{1,90}?) (?:بأنها? )?[«"]?(?:باللطيفة?|لطيفة?)[»"]?(?![ء-ي])/g, (_m, w, v, what) => `${w}${v === "يصف" ? "يسخر" : "سخر"} من ${what}`)
    .replace(/(?<![ء-ي])(و?)(يصف|وصف)(ها|ه) (?:باللطيفة?|بأنها? لطيفة?)(?![ء-ي])/g, (_m, w, v, it) => `${w}${v === "يصف" ? "يسخر" : "سخر"} من${it}`);
}

/** «This simply wasn't going to do» means not good enough; it came out as «هذا الأمر لم يكن ليمر ببساطة», and «an attraction that you build to» as
 *  «عنصر جذب يبنى له الترقب» (Liv Morgan, INCIDENTS #1901). Each is fixed only when the source says the English idiom. */
export function notGoingToDoAndBuildTo(text: string, source: string): string {
  const src = String(source || "").replace(/[‘’]/g, "'");
  let out = String(text || "");
  if (/\b(?:this|that|it)\b[^.\n]{0,20}\b(?:wasn't|isn't|was not|is not|won't|will not|wouldn't)\b[^.\n]{0,12}\b(?:going to |gonna )?do(?=\s*(?:[.!,"”…]|$))/im.test(src)) {
    out = out.replace(/(?<![ء-ي])(و?)(?:هذا|ذلك)(?: الأمر)? (?:ببساطة )?(?:لم يكن|لن يكون|ما كان) (?:ليمر|ليحدث)(?: ببساطة)?(?![ء-ي])/g, "$1هذا ببساطة لم يكن كافيا");
  }
  if (/\battraction\b[^.\n]{0,30}\bbuild\b/i.test(src)) {
    out = out.replace(/(?<![ء-ي])عنصر جذب (?:يبنى|يتم بناء) (?:له الترقب|الترقب له)(?![ء-ي])/g, "عامل جذب يحتاج إلى تمهيد طويل");
  }
  return out;
}

/** «ليف مورغان وراكيل رودريغيز يتخلن عن…» in a headline, «تخلى عنها زميلاتها», and «متوجهتين … بمفردهم بعد خسارتهم … تاركتين … خلفهم» for
 *  women (INCIDENTS #1902): the women's plural of a verb ending in «ى» keeps its «ي», and a sentence with a women's dual participle speaks
 *  about women all through. */
export function womenPluralForms(text: string): string {
  const parts: Record<string, string> = { "متوجهتين": "متوجهات", "تاركتين": "تاركات" };
  const dual = /(?<![ء-ي])(و?)(متوجهتين|تاركتين)(?![ء-ي])/g;
  return String(text || "")
    .replace(/(?<![ء-ي])([وف]?س?ي)(تخل|تول|لتق|سع)ن(?![ء-ي])/g, "$1$2ين")
    .replace(/(?<![ء-ي])([وف]?)تخلى (عنها|عنه|عنهن|عنهم) (زميلات|شريكات|صديقات)/g, "$1تخلت $2 $3")
    .replace(/[^.!؟\n]+/g, (sentence) => sentence.search(dual) < 0 ? sentence : sentence
      .replace(dual, (_m, w, p) => w + parts[p])
      .replace(/(?<![ء-ي])([وفبل]?)(بمفرد|وحد|خسارت|هزيمت|فوز|خلف|وراء)هم(?![ء-ي])/g, "$1$2هن"));
}

/** «في عرض SummerSlam قبل أربعة وعشرين شهرا» for a spoken "at SummerSlam two years ago", in a story that already says «SummerSlam عام 2025»
 *  (Nikki Bella, INCIDENTS #1996): the show's own year is the true one. Only when the story gives that show one year. Idempotent. */
export function showYearNotSpan(text: string): string {
  return String(text || "").replace(/(?<![A-Za-z])([A-Z][A-Za-z]*(?: [A-Z][A-Za-z]*)*) قبل (?:أربعة وعشرين شهرا|عامين|سنتين)(?![ء-ي])/g, (whole, show: string) => {
    const years = new Set([...text.matchAll(new RegExp(`(?<![A-Za-z])${show} (?:في |ل)?عام (20\\d\\d)(?!\\d)`, "g"))].map((m) => m[1]));
    return years.size === 1 ? `${show} عام ${[...years][0]}` : whole;
  });
}

/** Two women as the subject of a feminine dual: «قبل أن تتحالفا لاحقا وتفوزا على نيكي وبري بيلا» and «إلا أنهما لم تتواجها» refused
 *  Paige's stories (INCIDENTS #1920). Only verbs people do, and never in a sentence about companies («الشركتان»): those keep the block. */
export function womenSubjunctiveDuals(text: string): string {
  if (!/(?<![ء-ي])(?:[ولف]{0,2}ت[ء-ي]+ا|الاثنتين)(?![ء-ي])/.test(String(text || ""))) return text;
  return String(text).replace(/[^.!؟\n]+/g, (sentence) => /شركت|اتحاد(?:ا|ي|ين|ان)(?![ء-ي])(?! متنافس)|شبكت|منصت/.test(sentence) ? sentence : sentence
    .replace(/(?<![ء-ي])([وف]?)(?:أنهما|(إلا )أنهما)(?= لم تت?واجها(?![ء-ي]))/g, (_m, pre: string, but = "") => `${pre}${but}أنهن`)
    .replace(/(?<![ء-ي])([وف]?)ت(تحالف|تعاون|تصالح|تواجه|تغلب|هزم)ا(?![ء-ي])/g, "$1ي$2ن")
    .replace(/(?<![ء-ي])([وف]?)تفوزا(?![ء-ي])/g, "$1يفزن")
    .replace(/(?<![ء-ي])([وفبل]?)عمل الاثنتين(?![ء-ي])/g, "$1عملهن"));
}

/** «وفي مقابلة صحفية» for "Speaking with Fightful" (Matt Riddle, INCIDENTS #1924): the reader is told where he said it. Only when the
 *  source names one known outlet as the interviewer. Idempotent. */
export function interviewOutletNamed(text: string, source: string): string {
  const outlets: [string, string, RegExp][] = [
    ["موقع", "Fightful", /Fightful(?!\s+Select)/], ["موقع", "The Sporting Tribune", /The Sporting Tribune/], ["موقع", "Sports Illustrated", /Sports Illustrated/],
    ["موقع", "TMZ Sports", /TMZ Sports/], ["شبكة", "ESPN", /ESPN/], ["مجلة", "Forbes", /Forbes/], ["مجلة", "Variety", /Variety/],
  ];
  const named = outlets.filter(([, , re]) => new RegExp(`\\b(?:[Ss]peaking (?:with|to)|[Ss]poke (?:with|to)|[Ii]nterview with) (?:${re.source})\\b`).test(String(source || "")));
  if (named.length !== 1 || String(text || "").includes(named[0][1])) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفل]?)مقابلة صحفية(?: (?:حديثة|جديدة|أخيرة))?(?! (?:مع|عبر|على|لصالح)(?![ء-ي]))(?![ء-ي])/, `$1مقابلة مع ${named[0][0]} ${named[0][1]}`);
}

/** «خدمتها المجتمعية» for "my ministry": it is a religious one (Rosa Mendes, INCIDENTS #1926). Idempotent. */
export function ministryIsReligious(text: string, source: string): string {
  if (!/\b(?:my|her|his|their) (?:\w+ )?ministry\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبل]?خدمت(?:ها|ه|هم)) المجتمعية(?![ء-ي])/g, "$1 الدينية");
}

/** A tweet the source itself calls private or deleted shows as an empty box: its link leaves the story when X answers that it is
 *  gone (the Bayley fan's locked account, INCIDENTS #1926). `status` gives X's HTTP answer for a tweet; any doubt keeps the link. */
export async function dropGoneTweets(body: string, source: string, status: (url: string) => Promise<number>): Promise<string> {
  if (!/\b(?:account|twitter|profile|goes|went|gone)\b[^.\n]{0,40}\bprivate\b|\bdelet\w+ (?:\w+ ){0,3}(?:tweet|post)s?\b|\b(?:tweet|post)s? (?:\w+ ){0,3}deleted\b/i.test(String(source || ""))) return body;
  let out = String(body || "");
  for (const url of new Set(out.match(/^https:\/\/x\.com\/\w+\/status\/\d+$/gm) || [])) {
    const code = await status(url).catch(() => 0);
    if (code === 403 || code === 404) out = out.split("\n").filter((l) => l !== url).join("\n").replace(/\n{3,}/g, "\n\n").trimEnd();
  }
  return out;
}

/** «نجمة WWE ريا ريبلي» when the source never ties her to WWE → «المصارعة ريا ريبلي»: the label is dropped instead of refusing the
 *  story (Mick Foley's dream opponents, INCIDENTS #1925). Same test as promotionLabelNotInSource. Idempotent. */
export function dropUnsupportedPromotion(text: string, source: string, glossary: Record<string, string>): string {
  let out = String(text || "");
  for (const label of promotionLabelNotInSource(out, source, glossary)) {
    const cut = label.indexOf(" ");
    const promo = label.slice(0, cut), name = label.slice(cut + 1);
    out = out.replace(new RegExp(`(?<![ء-ي])(?:ال)?(?:مصارع|نجم)(ة?)\\s+(?:اتحاد\\s+)?${promo}\\s+(?=${name}(?![ء-ي]))`, "g"), "المصارع$1 ");
  }
  return out;
}

const MOVES_TAKEN: [string, string][] = [
  ["برين باستر", "brainbuster"], ["بايل درايفر", "piledriver"], ["باور بومب", "powerbomb"], ["سوبلكس", "suplex"], ["تشوك سلام", "chokeslam"], ["دي دي تي", "DDT"],
];
/** «بسبب تنفيذه حركة برين باستر» for "for taking a brainbuster": he received it (Kevin Nash on MJF, INCIDENTS #1925). Only when the
 *  source has nobody performing that same move. Idempotent. */
export function moveTakenNotPerformed(text: string, source: string): string {
  const src = String(source || "");
  let out = String(text || "");
  for (const [ar, en] of MOVES_TAKEN) {
    if (!new RegExp(`\\btaking (?:[\\w'’-]+ ){1,4}${en}`, "i").test(src)) continue;
    if (new RegExp(`\\b(?:deliver|hit|perform|execut|giv|land|nail|plant)\\w* (?:[\\w'’-]+ ){0,6}${en}`, "i").test(src)) continue;
    out = out.replace(new RegExp(`(?<![ء-ي])([وفبل]?)تنفيذ(ه|ها) (?:حركة|لحركة) (?=(?:ال)?${ar})`, "g"), "$1تلقي$2 حركة ");
  }
  return out;
}

/** «(بمساعدة جايدا باركر)» for "(w/ Jaida Parker)": she was at ringside, no help is told (INCIDENTS #1925). Idempotent. */
/** «I retire somewhat reluctantly» is «بشيء من التردد», never «بكثير من التردد» (Tamyra Mensah Stock, INCIDENTS #2026). */
export function somewhatReluctant(text: string, source: string): string {
  const src = String(source || "");
  if (!/\b(?:somewhat|slightly|a (?:little|bit)) (?:reluctant|hesitant)(?:ly)?\b/i.test(src) || /\b(?:very|extremely|deeply) (?:reluctant|hesitant)/i.test(src)) return text;
  return String(text || "").replace(/(?<![ء-ي])(?:بكثير من|بالكثير من|بقدر كبير من) التردد(?![ء-ي])/g, "بشيء من التردد").replace(/(?<![ء-ي])بتردد (?:كبير|شديد)(?![ء-ي])/g, "بشيء من التردد");
}

export function withIsAccompanied(text: string, source: string): string {
  if (!/\(\s*(?:w\/|with\s)/i.test(String(source || ""))) return text;
  let out = String(text || "").replace(/\(بمساعدة (?=[ء-ي])/g, "(برفقة ");
  // «فاز جوسلين على جيرمين ماربري بمساعدة Benny» for "def. Jermaine Marbury (w/ Benny …)": the loser's companion became the winner's
  // helper (INCIDENTS #1956). Only when the source tells of no help at all.
  if (/\b(?:help|assist|aid|interfer|distract)/i.test(source)) return out;
  // «دافع فريق إم إف تي عن بطولته بمساعدة هاكو، …» for "The MFTs (c) (with Haku) def. …" (INCIDENTS #2024)
  out = out.replace(/(?<![ء-ي])بمساعدة (?=[ء-ي]+(?: [ء-ي]+){0,2}،)/g, "برفقة ");
  const losers = /\bdef\.[^\n]*\(\s*w\//i.test(source) && !/\(\s*w\/[^\n]*\bdef\./i.test(source);
  if (losers) out = out.replace(/((?<![ء-ي])فازت? [^.\n]*? على [^.\n()]+?) بمساعدة ([^.\n()،]+)(?=\.)/g, "$1 (برفقة $2)");
  return out;
}

/** The wrestlers a results source names by initials alone, as a member of a team: «Midday Motion (Chicago Desailly & RJW)» → RJW. */
export function initialsInTeams(source: string): string[] {
  const out = new Set<string>();
  for (const [, list] of String(source || "").matchAll(/\(([^()\n]*(?:&|, | and )[^()\n]*)\)/g))
    for (const name of list.split(/\s*(?:&|,|\band\b)\s*/)) if (/^[A-Z]{3,4}$/.test(name.trim())) out.add(name.trim());
  return [...out];
}

/** «(شيكاغو ديسايلي وRJ)» for "(Chicago Desailly & RJW)": a letter of the initials was dropped (INCIDENTS #1957). The whole initials
 *  come back, in Arabic when the glossary has them. Idempotent. */
export function teamInitialsWhole(text: string, source: string, glossary: Record<string, string> = {}): string {
  let out = String(text || "");
  for (const name of initialsInTeams(source)) {
    const short = name.slice(0, -1);
    if (!new RegExp(`(?<![A-Za-z0-9])${short}(?![A-Za-z0-9])`).test(source)) out = out.replace(new RegExp(`(?<=[(،و]\\s?)${short}(?=\\s*[)،&]| و)`, "g"), name);
    if (glossary[name]) out = out.replace(new RegExp(`(?<=[(،و]\\s?)${name}(?=\\s*[)،&]| و)`, "g"), glossary[name]);
  }
  return out;
}

/** «مرتين في تاريخه، أبرزها نسخة عام 2011» when the source tells of 2011 alone (Royal Rumble format, INCIDENTS #1925). Idempotent. */
export function noInventedTwice(text: string, source: string): string {
  if (/\b(?:twice|two|second|both|2)\s*(?:times|time|occasions|editions|instances)?\b[^.]{0,60}\b(?:history|before|previously|past)\b|\btwice\b|\btwo (?:times|occasions|editions)\b|\bsecond time\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])مرتين في تاريخ(?:ه|ها)، (?:أبرزها|أبرزهما|آخرها|أشهرها) (?:في )?نسخة عام (?=\d{4})/g, "في نسخة عام ");
}

/** «تدخلت بليك مونرو وكلفته النزال» about Chelsea Green: the source says «cost her the match» (INCIDENTS #1923). Only when every
 *  «cost <someone>» in the source is a woman's. Idempotent. */
export function costHerMatch(text: string, source: string): string {
  const s = String(source || "");
  if (!/\bcost(?:s|ing)? her\b/i.test(s) || /\bcost(?:s|ing)? (?:him|them|[A-Z][a-z]+)\b/.test(s)) return text;
  return String(text || "").replace(/(?<![ء-ي])([وف]?(?:كلف|كلفت|يكلف|تكلف))ه(?= (?:ال)?(?:نزال|مباراة|لقب|بطولة|فوز|خسارة)(?![ء-ي]))/g, "$1ها");
}

/** The source itself dates the show to that day: Paige's NXT return «يوم 4 نوفمبر 2026» was a Wednesday special, and the weekday check
 *  refused the story as an invented date (INCIDENTS #1920). `excerpt` is what showOnWrongWeekday returned. */
export function sourceDatesShow(excerpt: string, source: string): boolean {
  const show = String(excerpt || "").match(/RAW|NXT|Dynamite|iMPACT|SmackDown|Collision/i);
  const when = String(excerpt || "").match(new RegExp(`(\\d{1,2}|ال[\\u0600-\\u06FF]+(?: و?[\\u0600-\\u06FF]+)?) (?:من )?(${AR_MONTHS.join("|")})(?: (20\\d\\d))?$`));
  const day = when && arabicDay(when[1]);
  if (!show || !when || !day) return false;
  const month = RECENT_EN[AR_MONTHS.indexOf(when[2])];
  const date = new RegExp(`\\b${month} ${day}(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?`, "i");
  return String(source || "").split(/(?<=[.!?])\s+|\n/).some((s) => {
    const said = s.match(date);
    return !!said && new RegExp(`\\b${show[0]}\\b`, "i").test(s) && !(said[1] && when[3] && said[1] !== when[3]);
  });
}

/** «بايج تكشف عن نصيحة ذا روك المهنية التي قدمها لها» hides the advice the story quotes, so the vague-headline check refused it in every
 *  try (INCIDENTS #1920): the headline takes the quote, «بايج تكشف نصيحة ذا روك لها: ابق متواضعا وشغوفا». */
export function adviceInTitle(title: string, body: string): string {
  const t = String(title || "").trim();
  if (/[:«"]/.test(t)) return title;
  const head = t.match(/^(\S+(?: \S+){0,2}?) ([يت]كشف)(?: عن)? (?:ال)?نصيحة(?![ء-ي])(.*)$/);
  if (!head) return title;
  const giver = head[3].match(/قدمها (?:لها|له) (.+?)(?: شخصيا)?$/)?.[1]
    || head[3].match(/^ (.+?)(?: (?:المهنية|الشخصية|الذهبية))? التي قدمها (?:لها|له)$/)?.[1];
  if (!giver || giver.split(" ").length > 3) return title;
  const said = [...String(body || "").matchAll(/[«"]([^«»"\n]+)[»"]/g)]
    .map(m => (m[1].match(/قال لي: *(.+)$/)?.[1] || m[1]).replace(/[.،]+$/, "").trim())
    .find(s => /^(?:ابق|كن|لا ت|حافظ|اعمل|استمر|تعلم)/.test(s) && s.split(/\s+/).length <= 7);
  return said ? `${head[1]} ${head[2]} نصيحة ${giver} ${head[2].startsWith("ت") ? "لها" : "له"}: ${said}` : title;
}

/** «… بعد 17 يوما فقط من أزمتها مع أوبا فيمي»: the source's own headline said «Oba Femi Controversy» and its text never named him, so
 *  the name-in-the-headline check refused the story six times (INCIDENTS #1930). The closing clause goes when the name is in neither
 *  the story nor the source's text; when the source does tell it, the check still asks for it in the story. */
export function dropHeadlineOnlyFeud(title: string, body: string, sourceText: string): string {
  const t = String(title || "");
  const source = String(sourceText || "").toLowerCase();
  for (const name of titleNamesMissingFromBody(t, String(body || ""))) {
    if ([name, ...(TITLE_NAMES?.get(name) || [])].some((n) => source.includes(n.toLowerCase()))) continue;
    const cut = t.replace(new RegExp("\\s+(?:من|بعد|وسط|عقب|إثر)\\s+(?:ال)?(?:أزمة|أزمتها|أزمته|جدل|جدلها|جدله|خلاف|خلافها|خلافه|واقعة|قضية)\\s+(?:(?:مع|حول|بشأن)\\s+)?" + name + "\\s*$"), "");
    if (cut !== t && cut.split(/\s+/).length >= 5) return cut;
    // «…: تتويج بطل جديد للوزن الثقيل وعودة جاك موريس»: his return too stood in the source's headline alone (INCIDENTS #2001)
    const back = t.replace(new RegExp("\\s*،?\\s+و(?:عودة|ظهور)\\s+" + name + "\\s*$"), "");
    if (back !== t && back.split(/\s+/).length >= 5) return back;
  }
  return title;
}

/** Paige's Comic Con stories (INCIDENTS #1920): «بكينا بدموعنا» for "I cried my eyes out", and «اللعب إلى جانبها» for "tag with her". */
export function criedAndTagged(text: string, source: string): string {
  let out = String(text || "");
  const src = String(source || "");
  if (/\bI cried\b/i.test(src) && !/\bwe (?:all |both )?cried\b/i.test(src)) out = out.replace(/(?<![ء-ي])بكينا(?: بدموعنا| بدموع غزيرة)?(?![ء-ي])/g, "بكيت بشدة");
  if (/\btag(?:ging)? with\b/i.test(src)) out = out.replace(/(?<![ء-ي])اللعب (?:إلى جانب|بجانب|بجوار)(ها|ه)(?![ء-ي])/g, "التعاون مع$1");
  return out;
}

/** «يتحدث عن فصل نفسه عن فريق ذا بلودلاين» for "separating himself from The Bloodline" (Zilla Fatu, INCIDENTS #1903): «فصل» reads as a firing. */
export function separatingIsDistance(text: string, source: string): string {
  if (!/\bseparat\w+ (?:him|her|them)sel(?:f|ves)\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])([وبل]?)فصل نفس(ه|ها) عن(?![ء-ي])/g, "$1ابتعاد$2 عن");
}

/** «المدربين والوكلاء» for a wrestling company's "coaches" and "agents" (Paul London, INCIDENTS #1903): a backstage agent produces the
 *  matches, and «وكلاء» reads as the wrestlers' business agents. */
export function backstageAgents(text: string, source: string): string {
  if (!/\bcoaches\b[^.\n]{0,40}\bagents\b|\bagents\b[^.\n]{0,40}\bcoaches\b/i.test(String(source || ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])([وبل]?المدربين) والوكلاء(?![ء-ي])/g, "$1 ومنتجي النزالات");
}

/** «نزال فرق سباعي» for a seven-on-seven match (AEW Halftime Havoc, INCIDENTS #1899): «سداسي» counts everyone in the match, so
 *  «سباعي» reads as seven people when there are fourteen. The number on each side is said in words. */
export function sidesNotTotal(text: string, source: string): string {
  const sides: Array<[string, string, string]> = [["four|4", "رباعي", "بأربعة"], ["five|5", "خماسي", "بخمسة"], ["six|6", "سداسي", "بستة"], ["seven|7", "سباعي", "بسبعة"], ["eight|8", "ثماني", "بثمانية"]];
  let out = String(text || "");
  for (const [en, ar, count] of sides) {
    if (!new RegExp(`\\b(${en})[-\\s]on[-\\s](?:${en})\\b`, "i").test(String(source || ""))) continue;
    out = out.replace(new RegExp(`(?<![ء-ي])(نزال(?:ا)?) (?:فرق|زوجي) ${ar}(?![ء-ي])`, "g"), `$1 فرق ${count} مصارعين في كل جانب`).replace(/نزالا فرق /g, "نزال فرق ");
  }
  return out;
}

/** «لعائلته والراحل والده أوماغا» for "his late father Umaga" (Zilla Fatu, INCIDENTS #1899): the adjective follows the noun. */
export function lateAfterRelative(text: string): string {
  return String(text || "").replace(/(?<![ء-ي])(و?)(ل?)(?:ال)?راحل(ة?) ((?:والد|والدت|شقيق|شقيقت|زوج|زوجت|جد|عم|خال)(?:ه|ها|هم))(?![ء-ي])/g,
    (_m, w, l, f, kin) => `${w}${l}${kin} الراحل${f}`);
}

/** «قال إن بيشوف عمل بجد، وأن تفوق…» (INCIDENTS #1899): what is joined to «قال إن» is «وإن». Left alone when another «أن» comes between. */
export function saidThatStaysInna(text: string): string {
  return String(text || "").replace(/(?<![ء-ي])[وف]?(?:قال|قالت|يقول|تقول) (?:[^.،:\n«»"]{0,45} )?إن(?:ه|ها|هم)? [^.:\n«»"]{5,160}?، وأن(?=(?:ه|ها|هم)? )/g,
    (m) => /(?<![ء-ي])[ولبكف]?أن/.test(m.slice(0, -4)) ? m : `${m.slice(0, -2)}إن`);
}

/** «يشهد العرض نزال على بطولة … ونزال على بطولة …» (New Year's Smash guide, INCIDENTS #2019): what the show «يشهد» is an object,
 *  «نزالا». Only before a word that can't make «نزال» the first half of a name («نزال فرق»، «نزال Royal Rumble» stay). */
export function matchAsObject(text: string): string {
  return String(text || "").replace(/(?<![ء-ي])[وف]?(?:س?[يت])?(?:شهد|شهدت|تضمن|تتضمن|يتضمن|ضم|ضمت) (?:العرض|الحدث|الحلقة|الأمسية|الليلة|البطاقة) نزال (?=(?:على|بين|لتحديد|يجمع|جمع) )[^.\n]*/g,
    (m) => m.replace(/ نزال (?=(?:على|بين|لتحديد|يجمع|جمع) )/, " نزالا ")
      // after «إضافة إلى نزال» the next one follows «إلى», not the verb
      .replace(/، ونزال (?=على (?:بطولة|لقب) [^،.]{2,60}? بين )/g, (x, at, all) => /إضافة إلى/.test(all.slice(0, at)) ? x : "، ونزالا "));
}

/** «ظهور مرتقب للمرسيدس موني» (same story): «لل» is «ل» + «ال», and a name from the glossary has no «ال» */
export function nameWithoutAl(text: string): string {
  if (!/(?<![ء-ي])[وف]?لل/.test(String(text || ""))) return text;
  if (!GLOSSARY_AR) glossaryNamesIn("");
  const names = new Set(GLOSSARY_AR || []);
  return text.replace(/(?<![ء-ي])([وف]?)لل([ء-ي]+)((?: [ء-ي]+){1,2})/g, (m, w, first, rest) => {
    const words = rest.trim().split(" ");
    for (let n = words.length; n; n--) {
      const name = [first, ...words.slice(0, n)].join(" ");
      if (names.has(name) && !names.has(`ال${name}`)) return `${w}ل${first}${rest}`;
    }
    return m;
  });
}

export function autoFix(text: string): string {
  if (!text) return text;
  text = nameWithoutAl(matchAsObject(text)); // #2019
  text = saidThatStaysInna(lateAfterRelative(text)); // #1899
  text = dropStrayLatinLetter(text);
  text = text.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g, "");
  // «عرض اتحاد TNA أحدث عرض من TNA iMPACT» was only refused, and its results waited run after run (INCIDENTS #1915)
  text = text.replace(/(^|\n)([ \t]*)عرض(\s+(?:اتحاد|شركة)\s+[^\n.،]{2,40}?\s+أحدث\s+)(?:عرض|حلقة)(?=\s+من(?![\u0621-\u064A]))/g, (_m, nl, sp, mid) => `${nl}${sp}${/شركة/.test(mid) ? "قدمت" : "قدم"}${mid}حلقة`);
  text = capitalMoveNames(text);
  text = feminineVerbBeforeWoman(text);
  text = splitGluedBlocks(text);
  text = dropRepeatedListItem(text);
  text = dropFillerOpeners(text);
  text = dropLinkPointerSentences(text);
  text = dropJokeExplainers(text);
  text = fixNamesWithoutWaw(fixHalfEnglishNames(fixDoubledWaw(fixDoubledAlef(fixTripledLetters(text)))));
  text = fixDefiniteSurnames(text);
  // «عرض» is masculine: «في عرض SmackDown الأخيرة» went live in 28 stories (INCIDENTS #621) — the adjective agrees with it
  text = text.replace(/(عرض\s+(?:[A-Za-z0-9'’!.&*-]+\s+){0,5}[A-Za-z0-9'’!.&*-]+\s+)(الأخير|الاخير|القادم|الماضي)ة(?![\u0621-\u064A])/g, "$1$2");
  // «103.7 درجات» — a decimal count takes the singular «درجة» (Alexa Bliss story, INCIDENTS #1279)
  text = text.replace(/(\d+[.,٫]\d+)\s+درجات(?![\u0621-\u064A])/g, "$1 درجة");
  text = dualPronounsToPlural(text);
  text = feminineTheirsAfterWomen(text);
  text = pluralVerbAfterTheirs(text);
  text = teamVerbSingular(text);
  text = showRelativeMasculine(text);
  // «مواجهة بين فريق A ضد فريق B» mixes two ways of naming a match; «بين» goes, «A ضد B» stays (INCIDENTS #1247)
  text = text.replace(/(?<![\u0621-\u064A])(مواجهة|مواجهات|نزال|نزالا|نزالات|مباراة) بين ((?:(?!\sبين\s)[^.،؛\n]){3,60}?) ضد /g, "$1 $2 ضد ");
  // A match card copied from the source keeps «(c)» for the champion: «كيلاني جوردان (c) ضد رين سنكلير» went live (INCIDENTS #508)
  text = text.replace(/(^[^\n]*\n(?:[^\n]*\n){0,2}?)?([^\n]*?)\s*\(c\)/gim, (m: string, prev: string | undefined, line: string) =>
    `${prev || ""}${line} (${/للسيدات|السيدات|للنساء/.test((prev || "") + line) ? "البطلة" : "البطل"})`);
  // A straight quote glued to the «» pair: > "«أنا حتى لا أعرف…»" went live in the Russo story (INCIDENTS #489) — the
  // «» stays, the extra marks go
  text = text.replace(/["“”]+(\*{0,2})«/g, "$1«").replace(/»(\*{0,2})["“”]+/g, "»$1");
  // A space inside the brackets: «أوكس آدامز ( برفقة بريت رايان غوسيلين)» (INCIDENTS #979)
  text = text.replace(/\([ \t]+(?=\S)/g, "(").replace(/(?<=\S)[ \t]+\)/g, ")");
  // A sentence glued to the end of a quote: «…لولا وجودك».يذكر أن… (Steve Maclin story, INCIDENTS #1211)
  text = text.replace(/»([.،؛])(?=[ء-ي])/g, "»$1 ");
  // A quote marker written in the middle of a sentence («وقال بيشوف: > نعم…») shows as a literal «>» — the quote goes
  // on its own line (INCIDENTS #470)
  text = text.replace(/^([^>\n][^\n]*?[:：،])[ \t]+>[ \t]+(?=\S)/gm, "$1\n\n> ");
  text = repairMixedTitles(text);
  // «فازت أوليمبيا على رينا إيسيس» above «🏆 **الفائز:** أوليمبيا»: a feminine verb with a masculine winner label
  // (CMLL Martes de Arena México 3/11) — the label follows the sentence it closes
  text = text.replace(/(^|\n)(فازت\s+(?:(?!\sو|\sعلى\s)[^\n])+\s+على\s[^\n]*\n(?:[ \t]*\n)?[ \t]*🏆[ \t]*\*\*)الفائز(?=:)/g, "$1$2الفائزة");
  // An instruction the writer echoed into the text: «خلال إضافة علامات التنصيص وعلامة الاستفهام كما في
  // المصدر، استرجع شيفاني…» went live (INCIDENTS #254) — the clause goes, the sentence stays
  text = text.replace(/(?:^|(?<=[\n.،]\s?))(?:خلال|مع|بعد|عبر)\s+إضافة\s+علامات\s+التنصيص[^،.\n]*(?:كما\s+(?:في|ورد\s+في)\s+المصدر)?[،,]\s*/g, "");
  // The editor's note to itself as its own paragraph: «تبسيط عبارة الختم لتتوافق مع معيار الفصحى البيضاء البسيطة ودون
  // زيادات» ended the Bowens/PAC story (INCIDENTS #485) — the whole line goes, the editor_note check blocks the rest
  text = text.replace(/(?:^|\n)[ \t]*(?:تبسيط|تعديل|تصحيح|حذف|إضافة|تغيير|تحسين|توحيد|ضبط)\s+[^\n]{0,80}(?:لتتوافق|ليتوافق|لتطابق|بما يتوافق|معيار|الفصحى|دون زيادات|عبارة الختم|الصياغة المعتمدة)[^\n]*[ \t]*(?=\n|$)/g, "");
  // An editor's note to itself left in the text: «(المصدر يشير إلى أنه اختار AEW بدلا من WWE NXT، وليس أنه
  // انتقل فعليا…)» went live in the David Finlay story (INCIDENTS #251)
  // «(مع تصحيح اسم المصارع إلى تايران تاكي)» went live in the NXT pre-show story (INCIDENTS #321)
  text = text.replace(/\s*\((?:المصدر|ملاحظة|ملحوظة|توضيح|للتوضيح|تنبيه|(?:مع|بعد|تم)\s+(?:تصحيح|تعديل))(?:\s|:)[^()\n]{0,240}\)/g, "");
  // «ال» written twice: «والالثنائي سيخوض» (INCIDENTS #229). Only before nouns that never start with «ال»
  // themselves, so «الالتزام» and «الالتفاف» stay as they are.
  text = text.replace(/(?<![\u0600-\u06FF])([وفبلك]?)الال(?=(?:ثنائي|فريق|نجم|نجمة|مصارع|مصارعة|عرض|اتحاد|بطل|بطلة|بطولة|نزال|لقب)(?![\u0600-\u06FF]))/g, "$1ال");
  // A match heading never carries the outcome: «…Bound for Glory: BDE ينهزم أمام Mr Elegance**» sat above
  // «الفائز: BDE» (INCIDENTS #221). The winner line says who won; the heading keeps the match only.
  text = text.replace(/^(\*\*(?:المواجهة|الحدث الرئيسي|النزال)[^\n*]*?):\s*[^\n*:]*?(?:ينهزم|يهزم|تهزم|تنهزم|يفوز|تفوز|يتغلب|تتغلب|ينتصر|تنتصر|يسقط|تسقط)[^\n*]*\*\*$/gm, "$1**");
  // A word cut after «الأ» and its rest glued to the next one: «بالأ اتحادات» ← «بالاتحادات» (INCIDENTS #195)
  text = text.replace(/(?<![\u0600-\u06FF])([بلوفك]?)الأ ا(?=[\u0600-\u06FF]{2,})/g, "$1الا");
  // The same members in brackets twice: «ذا كريد برذرز (جوليوس كريد وبروتوس كريد) (جوليوس كريد وبروتوس كريد)»
  // went live in the 20/10 NXT card story (INCIDENTS #507) — one copy stays
  text = text.replace(/(\([^()\n]{2,120}\))(?:[ \t]*\1)+/g, "$1");
  // …and once in brackets, once after «المكون من»: «فريق ذا جادجمنت داي (جي دي ماكدونا ودومينيك ميستيريو) المكون
  // من جي دي ماكدونا ودومينيك ميستيريو» (WWE Main Event story, round 2026-10-30) — the brackets stay
  text = text.replace(/\(([^()\n]{3,120})\)\s+(?:ال)?(?:مكون|مكونة|مؤلف|مؤلفة)\s+من\s+\1(?![ء-ي])/g, "($1)");
  // «حسم النتيجة صالحه»: the «ل» of «لصالحه» fell off (same story)
  text = text.replace(/(?<=(?:النتيجة|النزال|المواجهة|المباراة|الأمور|الكفة)\s+)صالح(ه|ها|هم)(?![ء-ي])/g, "لصالح$1");
  // «ك» left alone before a quoted word: «دوره ك "الحكيم"»، «بحركة بدت ك "سبيناروني"» in 15 stories (round
  // 2026-10-30). Glued («ك"الحكيم"») is blocked by glued_prefix_quote, so the quote marks go and «ك» joins the word.
  text = text.replace(/(?<![ء-ي])ك\s+["“«]([ء-ي][^"“”«»\n]{0,40}?)["”»]/g, "ك$1");
  // «ووصف أوجا المصارع السابق ب«كرايباك»»: one or two quoted words glued to «ب/ل/ك» only refused the story, for good (INCIDENTS #1916)
  text = text.replace(/(?<![\u0621-\u064A])([بلك])["“«]([\u0621-\u064A]+(?: [\u0621-\u064A]+)?)["”»]/g, (_m, pre, w) => pre === "ل" && /^ال/.test(w) ? `لل${w.slice(2)}` : `${pre}${w}`);
  // HTML line breaks written into the markdown body («<br><br>**المواجهة الأولى…»)
  text = text.replace(/<br\s*\/?>/gi, "\n").replace(/\n{3,}/g, "\n\n");
  const urls: string[] = [];
  let out = text.replace(/https?:\/\/\S+|<[^>]+>/g, m => `\u0000${urls.push(m) - 1}\u0000`);
  // Gemini sometimes writes the intro twice — as two paragraphs (SmackDown 25/09) or
  // two consecutive lines (C4 18/09) — INCIDENTS #58/#59. A long line repeated
  // word-for-word is never intended: keep the first, and drop a «---» left orphaned.
  const seenLines = new Set<string>();
  out = out.split("\n").map(line => dropRepeatedClause(line)).filter(line => {
    const key = line.replace(/\s+/g, " ").trim();
    if (key.length < 60) return true;
    if (seenLines.has(key)) return false;
    seenLines.add(key);
    return true;
  }).join("\n").replace(/(\n-{3,}[ \t]*)(?:\n[ \t]*)*\n-{3,}[ \t]*(?=\n)/g, "$1").replace(/\n{3,}/g, "\n\n");
  out = dropRepeatedSentence(out);
  out = headUnheadedMatches(out);
  // A prose paragraph that stops with no full stop before the next one: «…إلى اليابان للتعلم واكتساب الخبرات» then a blank
  // line (Hyperactive story, INCIDENTS #1216). Only a long Arabic sentence ending on a letter — never a heading, a list,
  // a quote or a card line.
  out = out.replace(/^([ء-ي][^\n*#>|🏆\u0000]*[ء-ي])[ \t]*(?=\n[ \t]*\n)/gm, (m: string, line: string) => (line.split(/\s+/).length >= 12 ? line + "." : m));
  // …and the story's LAST paragraph, after an earlier one («…نيك واين مع توماسو تشامبا» at the very end, INCIDENTS #1546);
  // never a lone line or a match line («فريق … ضد فريق …»).
  out = out.replace(/(\n[ \t]*\n)([ء-ي][^\n*#>|🏆\u0000]*[ء-ي])[ \t]*(\s*)$/, (m: string, gap: string, line: string, tail: string) => (line.split(/\s+/).length >= 12 && !/(?<![ء-ي])ضد(?![ء-ي])/.test(line) ? gap + line + "." + tail : m));
  out = out
    // "TNA iMPACT (9/24/2026)": an American M/D/YYYY date copied from the source
    // title used to get the whole article blocked (mangled_date) — convert it.
    .replace(/\b(1[0-2]|0?[1-9])\/(3[01]|[12]\d|0?[1-9])\/(20\d\d)\b/g, (_m, mo, d, y) => `${Number(d)} ${AR_MONTHS[Number(mo) - 1]} ${y}`)
    // Ringside News ends articles with "Do you think…? Let us know in the comments"
    // — Gemini translated it as a closing paragraph («شاركنا رأيك في التعليقات»).
    // It's the source's sign-off, not news: drop that paragraph.
    .replace(/(^|\n)[^\n]*(?:شاركنا|شاركونا|أخبرنا|أخبرونا|اتركوا|اترك)[^\n]*(?:التعليقات|رأيك|رأيكم)[^\n]*(?=\n|$)/g, "")
    // …and its other sign-off: «ما رأيك في دخول ويل أوسبراي…? هل تراه…?» (INCIDENTS #98)
    .replace(/(^|\n)[ \t]*(?:ما|وما)\s+رأيك(?:م)?(?![\u0600-\u06FF])[^\n]*(?=\n|$)/g, "")
    // …and «وهل تعتقد أن كيز وجد مكانه الصحيح في عروض WWE?» as the last line (INCIDENTS #226)
    .replace(/(^|\n)[ \t]*(?:و|ف)?(?:هل\s+(?:تعتقد|تعتقدون|تظن|تظنون|ترى|ترون|تتوقع|تتوقعون)|برأيك|برأيكم)(?![\u0600-\u06FF])[^\n]*[?؟][ \t]*(?=\n?$)/g, "")
    // An English «?» or «,» right after an Arabic word («عرض AEW All Out?» is English; «بيكر,» is not)
    .replace(new RegExp(`([${AR}])\\?`, "g"), "$1؟").replace(new RegExp(`([${AR}]),(?=\\s)`, "g"), "$1،")
    // Punctuation orphaned when the copy editor deletes a clause: «كانديس ليراي، .»
    // (INCIDENTS #57) — keep the stronger mark, drop the space before it.
    // «ة» only ends a word: one glued to the next word lost its space («عالم المصارعةجاز»,
    // «المصارعةالحرة» — INCIDENTS #107)
    .replace(/ة(?=[\u0621-\u064A])/g, "ة ")
    // A connective written twice («رغبتها في أن أن يكون» — Lola Vice, INCIDENTS #107): keep one.
    // «لا لا» is left alone (it can be a quoted «no, no»).
    .replace(/(?<![\u0600-\u06FF])(في|من|على|أن|إلى|عن|مع|قد|ما|التي|الذي|بعد|قبل|حيث|كما|هذا|هذه|بين|لم|لن|إن|أو|ثم)\s+\1(?![\u0600-\u06FF])/g, "$1")
    // A dash left stuck to the end of a quote: «…رقم 18."-» (Cena story, INCIDENTS #1747)
    .replace(/(["”»])[-–—]+[ \t]*(?=\n|$)/g, "$1")
    .replace(/[،,؛]\s*([.!؟?])/g, "$1")
    .replace(/([،؛])\s*[،,؛]/g, "$1")
    .replace(/[ \t]+([.،؛!؟])(?=\s|$)/g, "$1")
    // «---**المواجهة الثانية**»: a separator glued to the next heading renders as literal text
    .replace(/(^|\n)(-{3,})[ \t]*(?=[^\s-])/g, "$1$2\n\n")
    // Filler Gemini keeps adding although the style guide bans it (All Out 26/09 — INCIDENTS #72)
    .replace(/(?:^|(?<=[\n.]\s*))تجهيزا\s+(?:للمنافسات|للمنافسة|للمواجهة|للنزال)(?:\s+(?:القوية|الكبرى|المرتقبة))?[،,]\s*/g, "")
    .replace(new RegExp(`[،,]\\s*(?:و)?شهد(?:ت)?\\s+(?:العرض|الأمسية|الليلة)\\s+(?:${FILLER_NOUNS})\\s+(?:${FILLER_ADJ})[^.\\n]*(?=\\.)`, "g"), "")
    .replace(new RegExp(`(^|[.!])[ \\t]*(?:و)?شهد(?:ت)?\\s+(?:العرض|الأمسية|الليلة)\\s+(?:${FILLER_NOUNS})\\s+(?:${FILLER_ADJ})[^.\\n]*\\.[ \\t]*`, "gm"), "$1")
    // «…، وسط ترقب جماهيري كبير.» closing a sentence, and a whole sentence «وتقام هذه الفعالية ضمن
    // التمهيد لعروض AEW المرتقبة» — no source says it (AEW Full Gear Tailgate Brawl 14/11 — INCIDENTS #1300).
    // Only the bare clause or its generic tails («لما ستسفر عنه…», «لهذه المواجهة») go: a tail with a
    // digit, a comma, a relative clause («التي تبث مجانا عبر يوتيوب») or more than ten words stays.
    .replace(/(?:[،,]\s*|[ \t]+)وسط\s+ترقب\s+جماهيري(?:\s+(?:كبير|واسع|هائل))?(?:\s+(?:لما\s+(?:ستسفر|سيسفر|سيقدمه|ستقدمه|سيحدث)|لهذه\s+(?:المواجهة|المواجهات|القمة))(?:\s+(?!(?:التي|الذي|عبر|بالمجان|مجانا)(?![؀-ۿ]))[^\s.\n،,\d]+){0,10})?(?=[.\n]|$)/g, "")
    .replace(/(?<=^|\n|[.!؟])[ \t]*(?:و)?(?:تقام|يقام|تأتي|يأتي)\s+(?:هذه|هذا)\s+(?:الفعالية|العرض|المواجهة|الحدث|النزال)\s+ضمن\s+(?:التمهيد|التحضيرات|الاستعدادات)[^.\n\d]*\./g, "")
    // A closing sentence no source says: «وتواصل المنصة مراقبة أداء عروض WWE بالتزامن مع توسع انتشارها
    // الدولي.» (WWE RAW on Netflix ratings 17/11 — INCIDENTS #1387). Only a whole sentence with no digit goes.
    .replace(/(?<=^|\n|[.!؟])[ \t]*(?:و)?(?:تواصل|يواصل|تستمر|يستمر)\s+(?:المنصة|الشبكة|الشركة|الاتحاد|Netflix|WWE|AEW)\s+(?:في\s+)?(?:مراقبة|متابعة|رصد)\s+(?:أداء|نسب|أرقام)[^.\n\d]*\./g, "")
    // Empty filler Gemini writes when the source has no intro text: «لا تفاصيل أخرى، وإليك نتائج
    // المواجهات كما وردت في العرض---» (CMLL Lunes Clásico 02/11 — INCIDENTS #1029). It says nothing and its
    // «---» glued to the end (and the lone separator before it) rendered as stray lines on the page.
    .replace(/(?:(?:^|\n)[ \t]*-{3,}[ \t]*\n+)?(?:^|\n)[ \t]*لا\s+(?:توجد\s+)?(?:أي\s+)?تفاصيل\s+(?:أخرى|إضافية)[^\n]*(?=\n|$)/g, "\n")
    // The prompt's own rule copied into the report: «دون تكرار أي نتيجة أو إضافات خارج المصدر، إليكم تفاصيل المواجهات…: ---»
    // (Worlds Collide: Doomsday, INCIDENTS #1700). The rule goes, the sentence stays; a «---» glued to its end goes too.
    .replace(/(^|\n|[.!؟][ \t])([ \t]*)(?:دون|بدون|من غير)\s+(?:تكرار|إضافة|أي\s+إضاف)[^\n.،]{0,60}خارج\s+المصدر[ \t]*[،:.]?[ \t]*/g, "$1$2")
    .replace(/([ء-ي»)][^\n]*?[ء-ي»)][ \t]*[.:]?)[ \t]+-{3,}[ \t]*(?=\n|$)/g, "$1")
    // Self-promotion lines («لا تنسى زيارة موقعنا باستمرار…», «لا تنسى الفواصل…»)
    .replace(/(^|\n)[ \t]*لا\s+تنس[ىي][^\n]*(?=\n|$)/g, "$1")
    // Leftovers of the old glossary: «(بطولة WWE الموحدة - بطل (الاتحاد))», «بطولة X (بطل (الاتحاد للفرق))»
    .replace(/\s*[-–]\s*بطل \(الاتحاد[^()\n]*\)/g, "")
    .replace(/\s*\(بطل \(الاتحاد[^()\n]*\)\)/g, "")
    // «عرض WWE WWE RAW»: a correction («مندي نايت رو» → «WWE RAW») after a federation name already there
    .replace(/\b(WWE|AEW|TNA|AAA|NJPW|ROH|NXT|UFC|CMLL|NOAH|GCW|wXw)\s+\1\b/g, "$1")
    // «فريق The نيو ليفل»: an English article left before an Arabic team name
    .replace(new RegExp(`\\b[Tt]he\\s+(?=[${AR}])`, "g"), "ذا ")
    // "What's Your Story؟": an Arabic question mark inside an English name
    .replace(/([A-Za-z])؟/g, "$1?")
    // "أارون" / "أاماساكي": hamza-alef + alef never occurs in Arabic — it is a long «آ»
    .replace(/[أإ]ا/g, "آ")
    .replace(/ک/g, "ك").replace(/ی/g, "ي").replace(/گ/g, "غ").replace(/پ/g, "ب").replace(/ژ/g, "ج").replace(/ڤ/g, "ف").replace(/چ/g, "تش")
    // "AEW Liveة" → "AEW Live": a lone Arabic letter glued after an English word is always debris
    .replace(new RegExp(`([A-Za-z])[ةه](?![${AR}])`, "g"), "$1")
    // "NXTبطولة" / "عرضMLP" → add the missing space
    .replace(new RegExp(`([A-Za-z])([${AR}])`, "g"), "$1 $2")
    .replace(new RegExp(`([${AR}]{2})([A-Za-z])`, "g"), "$1 $2")
    // «ك مصارع» → «كمصارع»: the preposition «ك» is always joined to its word; a lone «ك» before an
    // Arabic word is debris (Bully Ray story, INCIDENTS #1488)
    .replace(new RegExp(`(^|[\\s(«">])ك\\s+(?=[${AR}])`, "gm"), "$1ك")
    // «وأوضح بطولة العالم للوزن الثقيل السابق»: a speaking verb whose subject is «بطولة … السابق/الحالي»
    // means the champion — «بطل» (Bully Ray story, INCIDENTS #1488)
    .replace(new RegExp(`(?<![${AR}])([وف]?(?:قال|أوضح|أكد|أشار|صرح|اعترف|أقر|تابع|كشف))\\s+بطولة(?=(?:\\s+[^\\s.،]+){1,6}?\\s+(?:السابق|الحالي)(?![${AR}]))`, "g"), "$1 بطل")
    // «> كلام…»: a blockquote that lost its opening « (INCIDENTS #500)
    .replace(/^(>[ \t]*)([^«»\n]+»)/gm, "$1«$2")
    // «> "…". وبدلا من …»: the narration after a quote's closing mark was left inside the blockquote —
    // it goes back to its own paragraph (Kayla Braxton story, INCIDENTS #1520)
    .replace(/^(>[ \t]*["«“][^"«»“”\n]*["»”])[ \t]*[.،]?[ \t]+([\u0621-\u064A][^"«»“”\n]*)$/gm, "$1\n\n$2")
    // "ل زينا" → "لـزينا", "ل *NXT" → "لـ *NXT", "و سامي" → "وسامي"
    .replace(new RegExp(`(^|[\\s(«"])([لب])\\s+(?=[${AR}])`, "gm"), "$1$2ـ")
    .replace(/(^|[\s(«"])([لب])\s+(?=[*«"]?[A-Za-z0-9"«])/gm, "$1$2ـ ")
    .replace(new RegExp(`(?<=[${AR}.،!؟"»)*]\\s)و\\s+(?=[${AR}])`, "g"), "و")
    // «لـذا روك» reads as the word «لذا» (therefore) and «بـبطولة» as a typo: keep a space after the
    // prefix before «ذا» and drop the tatweel before the plain word «بطولة» (INCIDENTS #449)
    .replace(new RegExp(`(?<![${AR}])(و?[لب])ـذا(?=\\s)`, "g"), "$1ـ ذا")
    .replace(new RegExp(`(?<![${AR}])(و?[لب])ـ(?=بطول)`, "g"), "$1")
    // «بـأو خان» is Great-O-Khan with the first word dropped: «أو» alone is the conjunction «or»
    .replace(new RegExp(`(?<![${AR}])(و?[لب])ـأو\\s+خان`, "g"), "$1غريت أو خان")
    // "مؤقـتا" / "رسميـا" → "مؤقتا" / "رسميا": a tatweel inside a word is debris; only a joined
    // prefix keeps it («بـ» / «لـ» / «الـ» / «وبـ»…) (INCIDENTS #318)
    .replace(new RegExp(`(?<![${AR}])([${AR}]+)ـ(?=[${AR}])`, "g"), (m, w) => TATWEEL_PREFIXES.has(w) ? m : w)
    // "عرض MLP عرض MLP" → "عرض MLP"
    .replace(/(?<!\S)(\S+\s+\S+)(?:\s+\1)+(?!\S)/g, (m, phrase) => new RegExp(`[${AR}]`).test(phrase) ? phrase : m)
    // "وبداياته في بداياته في المصارعة" → "وبداياته في المصارعة": the same two words repeated with
    // «و/ف» joined only to the first copy (Jericho story, INCIDENTS #976)
    .replace(new RegExp(`(?<!\\S)([وف])([${AR}]{3,}\\s+[${AR}]{2,})\\s+\\2(?![${AR}])`, "g"), "$1$2")
    // "صالة صالة" → "صالة" (team names like "بانغ بانغ" are kept)
    .replace(new RegExp(`(?<![${AR}])([${AR}]{4,})(?:\\s+\\1)+(?![${AR}])`, "g"), (m, w) => LEGIT_DOUBLES.has(w) ? m : w)
    // "آدم بيرس (آدم بيرس)" → "آدم بيرس"
    .replace(/(?<![^\s(«"])((?:[^\s()]+\s){0,3}[^\s()]+)\s*\(\1\)/g, "$1")
    .replace(/،\s*،/g, "،").replace(/:\s*:/g, ":").replace(/؟\s*؟/g, "؟")
    // «"كيف تعاملكم لعبة GTA VI?"»: an Arabic quote ending on a Latin question mark (Markova story, INCIDENTS #1439)
    .replace(/(["«“])([\u0621-\u064A][^"«»“”\n?]*?)\?(?=["»”])/g, "$1$2؟");
  // A paragraph ending on a comma («…بسبب إصابة في الظهر عام 2022، »): the source's
  // "…which you can read here" link was dropped mid-sentence (INCIDENTS #93) — close it.
  out = out.split("\n").map(line => /^[ \t]*[-*#|>]/.test(line) || line.trim().length < 40 ? line
    : line.replace(/[،,][ \t]*$/, ".")).join("\n");
  // «… في AEW?» / «… في حدث Fallout?"»: an Arabic line whose question ends on an English word kept the Latin
  // question mark at the END of the line (four titles, one quote; «What's Your Story? هنا» mid-line stays — INCIDENTS #1439). URLs («watch?v=») are left alone.
  // A statement that ends on a NAME with its own question mark («تعلن انتهاء بودكاست What's Your Story?») is no Arabic question: the mark stays the name's (INCIDENTS #2008).
  const endsOnAskingName = (line: string) => /(?<![A-Za-z])[A-Z][A-Za-z'’]*(?: [A-Z][A-Za-z'’]*){2,}\?["»”*).]*\s*$/.test(line)
    && !/(?<![ء-ي])[وف]?(?:هل|كيف|ماذا|لماذا|متى|أين|كم|أي|ما|من هو|من هي|من سيكون)(?![ء-ي])|(?:^|[:»"«.]\s*)["«]?من (?=[ء-ي])/.test(line);
  out = out.split("\n").map(line => !/[\u0621-\u064A]/.test(line) || endsOnAskingName(line) ? line
    : line.replace(/(^|\s)(\S*?)\?(?=["»”*).]*\s*$)/g, (m, a: string, w: string) => /:\/\//.test(w) ? m : `${a}${w}؟`)).join("\n");
  // The glossary turns «بـRoman Reigns» into «بـرومان رينز» and leaves the tatweel behind. A tatweel joins a
  // preposition to an ENGLISH name only («بـWWE»); before an Arabic name it is a typo («لـرويس كيس»,
  // «بـتايتشي» sat in ~200 stories — INCIDENTS #564)
  out = out.replace(/\u0640+(?=[\u0621-\u064A])/g, "");
  // «وبـ إيجنت زيرو» (tatweel + space before an Arabic name) → «وبإيجنت زيرو»; «لـ ذا روك» keeps its space (#449)
  out = out.replace(/\u0640+ +(?!ذا(?![\u0621-\u064A]))(?=[\u0621-\u064A])/g, "");
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => urls[Number(i)]);
}

// ── Cross-article checks ──────────────────────────────────────────────────
export interface NewsFile { file: string; title: string; body: string; tags: string[]; date: number; sourceUrl?: string; sourceHeadline?: string; federation?: string }
export function loadNews(newsDir = path.join(process.cwd(), "content", "news")): NewsFile[] {
  return fs.readdirSync(newsDir).filter(f => f.endsWith(".md")).map(file => {
    const { data, content } = matter(fs.readFileSync(path.join(newsDir, file), "utf-8"));
    return { file, title: String(data.title || ""), body: content, tags: (data.tags || []).map(String),
      date: data.date ? new Date(data.date).getTime() : 0, sourceUrl: data.source_url, sourceHeadline: data.source_headline || data.source_title ? String(data.source_headline || data.source_title) : undefined, federation: data.federation ? String(data.federation) : undefined };
  });
}

const STOP = new Set(["في", "من", "على", "إلى", "الى", "عن", "مع", "بعد", "قبل", "بين", "حول", "أن", "إن", "ان", "هذا", "هذه", "التي", "الذي", "وهو", "وهي", "كان", "يكشف", "يعلق", "عرض", "WWE", "AEW", "TNA", "خبر", "رسميا", "رسميًا"]);
export function tokens(text: string): Set<string> {
  return new Set(text.replace(/[^ء-يA-Za-z0-9\s]/g, " ").split(/\s+/)
    .map(w => w.replace(/^(وال|بال|فال|كال|لل|ال|و)(?=[ء-ي]{3,})/, "")).filter(w => w.length > 2 && !STOP.has(w)));
}
export function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
}

export interface DuplicatePair { a: string; b: string; reason: string; score: number }
export function findDuplicates(news: NewsFile[], windowHours = 72): DuplicatePair[] {
  const out: DuplicatePair[] = [];
  const prepared = news.map(n => ({ n, t: tokens(n.title), b: tokens(n.body.slice(0, 1500)), tagset: new Set(n.tags.filter(t => !/^(WWE|AEW|TNA|ROH|NJPW|UFC|MLW|AAA|CMLL|NXT)$/i.test(t))) }))
    .sort((x, y) => x.n.date - y.n.date);
  for (let i = 0; i < prepared.length; i++) {
    for (let j = i + 1; j < prepared.length; j++) {
      const x = prepared[i], y = prepared[j];
      if (y.n.date - x.n.date > windowHours * 3600_000) break;
      if (x.n.sourceUrl && x.n.sourceUrl === y.n.sourceUrl) { out.push({ a: x.n.file, b: y.n.file, reason: "same source_url", score: 1 }); continue; }
      const titleSim = jaccard(x.t, y.t);
      const bodySim = jaccard(x.b, y.b);
      const sharedTags = [...x.tagset].filter(t => y.tagset.has(t)).length;
      const score = titleSim * 0.4 + bodySim * 0.6;
      if (bodySim >= 0.3 || (titleSim >= 0.45 && bodySim >= 0.18) || (sharedTags >= 2 && bodySim >= 0.22)) {
        out.push({ a: x.n.file, b: y.n.file, reason: `title ${titleSim.toFixed(2)} body ${bodySim.toFixed(2)} tags ${sharedTags}`, score });
      }
    }
  }
  return out.sort((p, q) => q.score - p.score);
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
const normalizeArabic = (s: string) => s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();

/** Tags are people/teams/shows — near-identical spellings across articles are almost always the same name spelled two ways. */
export function findNameVariants(news: NewsFile[]): { a: string; b: string; countA: number; countB: number }[] {
  const counts = new Map<string, number>();
  for (const n of news) for (const t of n.tags) if (/[ء-ي]/.test(t) && t.length >= 6) counts.set(t, (counts.get(t) || 0) + 1);
  const names = [...counts.keys()];
  const out: { a: string; b: string; countA: number; countB: number }[] = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = names[i], b = names[j];
    const na = normalizeArabic(a), nb = normalizeArabic(b);
    const d = na === nb ? 0 : editDistance(na.replace(/ /g, ""), nb.replace(/ /g, ""));
    if (d <= 1 || (d === 2 && Math.min(na.length, nb.length) >= 10)) {
      if (/\d/.test(a + b)) continue;
      out.push({ a, b, countA: counts.get(a)!, countB: counts.get(b)! });
    }
  }
  return out;
}

async function cli() {
  const args = process.argv.slice(2);
  const days = Number(args[args.indexOf("--days") + 1]) || 0;
  const all = loadNews();
  const since = days ? Date.now() - days * 86400_000 : 0;
  const scope = all.filter(n => n.date >= since);
  const report = {
    scanned: scope.length,
    articles: scope.map(n => ({ file: n.file, title: n.title, issues: checkArticle(n.title, n.body, n.tags, { source: `${n.sourceUrl || ""} ${n.sourceHeadline || ""}` }) })).filter(r => r.issues.length),
    duplicates: findDuplicates(all).filter(p => scope.some(n => n.file === p.a || n.file === p.b)),
    nameVariants: findNameVariants(all),
  };
  if (args.includes("--json")) { console.log(JSON.stringify(report, null, 2)); return; }
  const byCode = new Map<string, number>();
  for (const a of report.articles) for (const i of a.issues) byCode.set(`${i.severity}:${i.code}`, (byCode.get(`${i.severity}:${i.code}`) || 0) + 1);
  console.log(`Scanned ${report.scanned} articles; ${report.articles.length} with issues; ${report.duplicates.length} likely duplicate pairs; ${report.nameVariants.length} name variants.`);
  for (const [k, v] of [...byCode].sort((a, b) => b[1] - a[1])) console.log(`  ${k}: ${v}`);
  if (report.articles.some(a => a.issues.some(i => i.severity === "error")) || report.duplicates.length) process.exitCode = 1;
}
if (require.main === module) cli();

/**
 * A glossary wrestler the Arabic body talks about (twice or more) while the source never names him:
 * the story about El Hijo de Fishman said «إل هيخو ديل فيكينغو» all through, so a living wrestler was
 * named in a death (INCIDENTS #462). Returns the English names to block on. The name's last word must be
 * missing from the source, so nicknames and partial names don't trip it.
 */
// One stable swapped for another: the NXT 10 Nov results closed on «فرق ذا 946 وبيرثرايت…» while the source and the English
// written in the same request say DarkState. «The 946» is in the source (a promo mentions it), so wrestlerNotInSource can't see
// it; the paired English can: the Arabic names a stable the English doesn't while the English names one the Arabic doesn't
// (INCIDENTS #1228). Real stables only: «The Man»/«The World» are ordinary English.
export const STABLE_NAMES = ["The 946", "DarkState", "BirthRight", "Los Perros del Mal", "The Vision", "The Bloodline", "The Usos", "The Young Bucks", "The Elite", "The Hurt Syndicate", "The Hardys", "The Hardy Boyz", "The Wyatt Sicks", "The Acclaimed", "The Skyscrapers", "The Good Brothers", "The Opps", "Death Riders", "Vanity Project", "The Dropouts", "The Conglomeration", "FTR", "Motor City Machine Guns", "The Rascalz", "The System", "Fatal Influence"];
const RELATED_STABLES = [["The Bloodline", "The Usos"], ["The Elite", "The Young Bucks"], ["The Hardys", "The Hardy Boyz"]];
export function stableSwappedFromEnglish(arBody: string, enBody: string, glossary: Record<string, string>): { arabicOnly: string[]; englishOnly: string[] } | null {
  const ar = String(arBody || "");
  const en = String(enBody || "");
  if (!ar || en.length < 80) return null;
  const arabicOnly: string[] = [];
  const englishOnly: string[] = [];
  for (const name of STABLE_NAMES) {
    const arName = glossary[name];
    if (!arName) continue;
    const bare = name.replace(/^The\s+/, "");
    const inEnglish = en.includes(bare);
    const inArabic = ar.includes(arName) || ar.includes(arName.replace(/^ذا\s+/, "")) || ar.includes(bare);
    if (inArabic && !inEnglish) arabicOnly.push(name);
    if (inEnglish && !inArabic) englishOnly.push(name);
  }
  // The Usos are half of The Bloodline: the RAW 28 Dec source named both, the Arabic said one and the English the other, and the
  // whole results report was refused (INCIDENTS #1937). A team and the stable it belongs to are not a swap.
  const related = (a: string, b: string) => RELATED_STABLES.some(g => g.includes(a) && g.includes(b));
  const ao = arabicOnly.filter(a => !englishOnly.some(e => related(a, e)));
  const eo = englishOnly.filter(e => !arabicOnly.some(a => related(a, e)));
  return ao.length && eo.length ? { arabicOnly: ao, englishOnly: eo } : null;
}

// Look-alike names swapped against the English written in the same request: the TNA Personal Concierge story listed
// «آش باي إليغانس» where the English says M By Elegance, and the ROH Final Battle story gave Athena «بطولة ROH بيور
// للسيدات» while the English says ROH Women's Championship (INCIDENTS #1451). Returns the mismatches to block on.
// «ذا هيرت بيزنس» (MVP's old WWE stable) written for The Hurt Syndicate, his AEW one, in the Lashley/Lio Rush story (INCIDENTS #1465).
export const CONFUSABLE_NAME_GROUPS: string[][] = [["Ash By Elegance", "M By Elegance", "Heather By Elegance"], ["The Hurt Syndicate", "The Hurt Business"]];

/**
 * «the late 2010s» written «أواخر عشرينيات القرن الماضي» (the 1920s) in the Lashley/Lio Rush story (INCIDENTS #1465). When the
 * paired English names one decade of this century and no decade of the last, «<عقد>يات القرن الماضي» is that decade of this one.
 */
const AR_DECADES: Record<string, string> = { "عشرينيات": "2", "ثلاثينيات": "3", "أربعينيات": "4", "خمسينيات": "5", "ستينيات": "6", "سبعينيات": "7", "ثمانينيات": "8", "تسعينيات": "9" };
const THIS_CENTURY_DECADES: Record<string, string> = { "2000s": "العقد الأول من القرن الحالي", "2010s": "العقد الثاني من القرن الحالي", "2020s": "عشرينيات القرن الحالي" };
export function fixDecadeFromEnglish(arText: string, enText: string): string {
  const ar = String(arText || ""), en = String(enText || "");
  if (!ar.includes("القرن الماضي") || /\b19\d0s\b|'[1-9]0s\b|\b[1-9]0s\b/.test(en.replace(/\b20\d0s\b/g, ""))) return ar;
  const found = [...new Set((en.match(/\b20[012]0s\b/g) || []))];
  if (found.length !== 1) return ar;
  return ar.replace(new RegExp(`(?:ال)?(?:${Object.keys(AR_DECADES).join("|")}) القرن الماضي`, "g"), THIS_CENTURY_DECADES[found[0]]);
}
/**
 * «wrestling into his 50s» written «في عقده الخامس», which is 40 to 49 (Rey Mysterio at 52, INCIDENTS #1836). When the source
 * names one decade of age, a «عقده الـ…» becomes that decade in plain words.
 */
const AGE_DECADES: Record<string, string> = { "20": "العشرينيات", "30": "الثلاثينيات", "40": "الأربعينيات", "50": "الخمسينيات", "60": "الستينيات", "70": "السبعينيات", "80": "الثمانينيات" };
export function ageDecadeFromSource(body: string, sourceText: string | undefined | null): string {
  const found = [...new Set([...String(sourceText || "").matchAll(/\b(?:his|her|their|your|my) (?:(?:early|mid|late)[- ])?([2-8]0)['’]?s\b/gi)].map((m) => m[1]))];
  if (found.length !== 1) return body;
  return String(body || "").replace(/(?<![ء-ي])في (?:عقد(ه|ها|هم) (?:الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع)|العقد (?:الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع) من عمر(ه|ها|هم))(?![ء-ي])/g,
    (_m, a, b) => `في ${AGE_DECADES[found[0]]} من عمر${a || b}`);
}

/**
 * «Takeshita is scheduled to face Wardlow» written «كان من المقرر أن يواجه», which reads as called off (Dynamite flu story,
 * INCIDENTS #1836). Only when the source has the plan in the present and nothing planned in the past or cancelled.
 */
export function stillScheduled(body: string, sourceText: string | undefined | null): string {
  const src = String(sourceText || "");
  if (!/\b(?:is|are) (?:still |currently )?(?:scheduled|advertised|slated|set) (?:to|for)\b/i.test(src)) return body;
  if (/\b(?:was|were|been|originally|previously|initially) (?:\w+ )?(?:scheduled|advertised|slated|set|supposed|planned|expected|booked|due)\b|\bcancel|\bpulled from\b|\bno longer\b.{0,40}\b(?:face|wrestle|appear|compete)/i.test(src)) return body;
  return String(body || "").replace(/(?<![ء-ي])(?:كما كان|و?كان) من المقرر أن(?![ء-ي])/g, (m) => (m.startsWith("كان") ? "من المقرر أن" : "ومن المقرر أن"));
}
export function confusableSwappedFromEnglish(arBody: string, enBody: string, glossary: Record<string, string>): string[] {
  const ar = String(arBody || "");
  const en = String(enBody || "");
  if (!ar || en.length < 80) return [];
  const out: string[] = [];
  for (const group of CONFUSABLE_NAME_GROUPS) {
    const has = group.map(name => ({ name, inEn: en.toLowerCase().includes(name.replace(/^The\s+/, "").toLowerCase()), inAr: !!glossary[name] && ar.includes(glossary[name]) }));
    if (!has.some(h => h.inAr)) continue;
    for (const h of has) if (h.inEn && !h.inAr && glossary[h.name]) out.push(h.name);
  }
  if (/(?<![ء-ي])بيور(?![ء-ي])/.test(ar) && !/\bPure\b/i.test(en)) out.push("Pure Championship");
  return out;
}

/** «Lee Moriarty (c) vs. "Main Man" Oro Annan to retain the title.» is a finished match typed without its «def.»: the ROH report was
 *  refused on every try, its real main event called out of order and its winner «extra» (INCIDENTS #2035). Only names may stand between
 *  «vs.» and «to retain», so a preview («… vs. Annan, who hopes to retain») stays as it is. Idempotent. */
export function retainedMeansDefeated(text: string): string {
  return String(text || "").replace(/(\(c\)\s+)vs\.?(\s+)([^\n:!?()]{2,80}?)(?=\s+to retain\b)/g, (m, c: string, gap: string, who: string) =>
    /\b(?:def|vs)\b/i.test(who) || who.split(/\s+/).some(w => /^[a-z]/.test(w) && !/^(?:and|of|the|de|la|von|van|el)$/.test(w)) || /[a-z]{3,}\.\s/.test(who) ? m : `${c}def.${gap}${who}`);
}

/** The boss of a company is named in passing in its stories («giving Tony Khan a chance»): a faithful story may leave them out, and no
 *  wrestler is ever written in their place. Only a headline about them needs the name (Russo on Revolution, INCIDENTS #2035). */
const COMPANY_BOSSES = new Set(["Tony Khan", "Nick Khan", "Vince McMahon", "Dave Meltzer"]);

// A wrestler the source is about (full name + surname 4+ times) missing from the story is a swapped name:
// «Women's United States Champion Jacy Jayne» written «جايد كارغيل», another wrestler in the same source (INCIDENTS #1366).
// A play-by-play results page repeats every interviewer, rival talked about and «Blue League» four times: Renee Paquette, Okada,
// Ospreay and Skye Blue refused the Dynamite/Collision results 14 times running. With `resultLines` (the page line by line) only
// a name on a result line («Winner: …», «X def. Y») must be in the report (INCIDENTS #1738).
// A «3 Things We Hated & 3 We Loved» review has six subjects: names repeated inside one item (Cassidy, Page and Moxley in the
// Continental Classic item) refused it three times. With `headings` only a name in an item's heading must be there (INCIDENTS #1744).
export function mainWrestlerMissing(story: string, source: string, glossary: Record<string, string>, resultLines?: string, headings?: string[]): string[] {
  const text = String(story || "").replace(/https?:\/\/\S+/g, " ");
  const src = String(source || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (src.length < 200) return [];
  const missing: string[] = [];
  const seen = new Set<string>();
  const finishes = resultLines === undefined ? null : String(resultLines).normalize("NFD").replace(/[\u0300-\u036f]/g, "").split("\n")
    .filter(l => /^\s*(?:winners?|results?)\b[^:]{0,20}:|\bdef\.|\b(?:defeats?|defeated)\b/i.test(l) && l.length < 300).join("\n");
  for (const [en, ar] of Object.entries(glossary)) {
    const parts = en.split(/\s+/);
    if (parts.length !== 2 || !parts.every(p => /^[A-Z][A-Za-z']{2,}$/.test(p)) || /^(?:The|El|La|Los|Las|Team|Mr|Big|Bad|Iron)$/.test(parts[0])) continue;
    if (!new RegExp(`\\b${en}\\b`).test(src)) continue;
    if (finishes !== null && !new RegExp(`\\b${en}\\b`).test(finishes)) continue;
    if (COMPANY_BOSSES.has(en) && !new RegExp(`\\b${parts[1]}\\b`).test(src.split("\n")[0])) continue;
    if (headings?.length && !headings.some(h => new RegExp(`\\b${parts[1]}\\b`).test(h))) continue;
    // «World Champion», «World Tag Team Champion» are not Maya World: a surname that is also a title word counts only as the full
    // name (the «Best of 2026» awards were refused six times for a runner-up named twice, INCIDENTS #1981).
    const count = parts[1] === "World" ? (src.match(new RegExp(`\\b${en}\\b`, "g")) || []).length
      : (src.match(new RegExp(`\\b${parts[1]}\\b`, "g")) || []).length
      - (src.match(new RegExp(`\\b(?!${parts[0]}\\b)[A-Z][a-z]+ ${parts[1]}\\b`, "g")) || []).length
      - (src.match(new RegExp(`(?<!${parts[0]} )\\b${parts[1]} (?:League|Block|Brand)\\b`, "g")) || []).length; // «Blue League» is not Skye Blue
    if (count < 4) continue;
    const arParts = String(ar).split(/\s+/).filter(w => /^[ء-ي]{3,}$/.test(w));
    if (!arParts.length || seen.has(ar)) continue;
    seen.add(ar);
    // A show or place keeps its English name by the rules: «عروض Road to Tokyo Dome» is not a missing name (INCIDENTS #1705).
    if (new RegExp(`\\b${en}\\b`).test(text)) continue;
    // Any part of the name in the story clears it («ألياه ميستيريو» for the glossary's «ألياه غوتييرز»).
    if (!arParts.some(w => new RegExp(`(?<![ء-ي])(?:[وبلفك]|ال)?${w}(?![ء-ي])`).test(text))) missing.push(en);
  }
  return missing;
}

// Arabic form → the words the English source must have for it.
export const FAMOUS_TEAMS_AR: [string, string][] = [
  ["(?:ذا\\s+)?جادجمنت\\s+داي", "judgment day"],
  ["(?:ذا\\s+)?نيو\\s+داي", "new day"],
  ["وار\\s+رايدرز", "war raiders"],
  ["(?:الإخوة|الأخوة)\\s+فاغنر", "wagner"],
  ["(?:ذا\\s+)?هيرت\\s+سينديكيت", "hurt syndicate"],
  ["(?:ذا\\s+)?يونغ\\s+باكس", "young bucks"],
  ["(?:ذا\\s+)?وايت\\s+سيكس", "wyatt sicks"],
];

/**
 * Wording that says a person is dead. «توفي» needs its own end: «توفير» (to provide) and «توفيق» read as a death, so a
 * John Cena story was refused as «الخبر يصف شخصا بالمتوفى» (INCIDENTS #1713).
 */
export function mentionsDeath(text: string): boolean {
  return /(?:^|[^ء-ي])(?:[وبل]?ال)?(?:راحل|راحلة|الراحلين)(?![ء-ي])(?!\s+عن)|وفاته|وفاتها|توفيت?(?![ء-ي])|رحل عن عالمنا|رحيله عن الحياة/.test(String(text || ""));
}

/**
 * The source calls a known wrestler by the first name alone («she wrestled with Nattie, Charlotte got in there with
 * her») and the story writes the full «شارلوت فلير»: right, not an invented name (INCIDENTS #1713). Only a first name that
 * one glossary person has, standing alone in the source (no surname after it, and not a place: «in Charlotte»).
 */
function firstNameAloneInSource(en: string, source: string, glossary: Record<string, string>): boolean {
  const first = en.split(/\s+/)[0];
  if (!/^[A-Z][a-z]{4,}$/.test(first)) return false;
  const people = new Set(Object.entries(glossary).filter(([k]) => k.startsWith(first + " ")).map(([, ar]) => ar));
  if (people.size !== 1) return false;
  return new RegExp("(?<!\\b(?:[Ii]n|[Aa]t|[Ff]rom|[Tt]o|[Nn]ear)\\s)(?<![A-Z][a-z]+\\s)\\b" + first + "\\b(?!\\s+[A-Z])(?!,\\s+(?:NC|North))").test(source);
}

/**
 * The same team under its other name: «The Hardy Boys» in the source and «ذا هارديز» in the story is right. The Elayna Black
 * and The Righteous re-signing was refused 17 times for it (INCIDENTS #1798). A brother named alone is not the team.
 */
const TEAM_OTHER_NAMES: Record<string, RegExp> = {
  "The Hardys": /\bhardy (?:boy[sz]|brothers)\b|\bmatt (?:hardy )?(?:and|&) jeff hardy\b|\bjeff (?:hardy )?(?:and|&) matt hardy\b/,
  "The Usos": /\buso (?:brothers|twins)\b|\bjimmy (?:uso )?(?:and|&) jey uso\b|\bjey (?:uso )?(?:and|&) jimmy uso\b/,
};

/**
 * The same man under his WWE name: «Edge and Christian» in the source, «آدم كوبلاند وكريستيان كيج» in the story is right.
 * The Dudley Boyz story was refused for both (INCIDENTS #2017). Case matters: «the edge of the ring», «a Christian» and
 * the show names «Over the Edge» / «The Cutting Edge» are not the men.
 */
const PERSON_OTHER_NAMES: Record<string, RegExp> = {
  "Adam Copeland": /(?<!\b(?:[Tt]he|[Cc]utting)\s)\bEdge\b/,
  "Christian Cage": /\bEdge\s*(?:and|&)\s*Christian\b|\bChristian\s*(?:and|&)\s*Edge\b/,
};

/**
 * «يويا أويمورا» (Uemura) written for the source's Yuya Aoki: the refused name goes back to the one person in the source with the
 * same first name, when the story leaves that person out (Otani anniversary results, INCIDENTS #2027). Anything less certain stays refused.
 */
export function sameFirstNameRestored(text: string, whole: string, source: string, glossary: Record<string, string>): string {
  let out = String(text || "");
  for (const en of wrestlerNotInSource(whole, source, glossary)) {
    const [first, last, ...more] = en.split(/\s+/);
    if (!last || more.length || !/^[A-Za-z]{3,}$/.test(first)) continue;
    const people = new Set([...String(source || "").matchAll(new RegExp(`\\b${first}[ \\t]+([A-Z][A-Za-z'-]+)`, "g"))].map(m => `${first} ${m[1]}`));
    const [right] = people;
    const wrongAr = glossary[en], rightAr = glossary[right];
    if (people.size !== 1 || !wrongAr || !rightAr || wrongAr === rightAr || whole.includes(rightAr)) continue;
    out = out.replace(new RegExp(`(?<![ء-ي])([وبلفك]?)${wrongAr}(?![ء-ي])`, "g"), `$1${rightAr}`);
  }
  return out;
}

export function wrestlerNotInSource(body: string, source: string, glossary: Record<string, string>): string[] {
  const text = String(body || "").replace(/https?:\/\/\S+/g, " ");
  // "American" is no wrestler: the stem «america» of «El Grande Americano» matched "AAA Latin American Champion La Parka",
  // so «إل غراندي أمريكانو» written in La Parka's place went live (Kevin Owens story, INCIDENTS #1687).
  const src = String(source || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\bamerica(?:ns?)?\b/g, " ");
  if (src.length < 200) return [];
  const found: string[] = [];
  // A one-word stable the source never names, written once in place of another: «فريق بيرثرايت» for the source's
  // «Brawling Birds» (AEW Dynamite 11 Nov, INCIDENTS #1253). One-word names are skipped below, so stables count here.
  for (const name of STABLE_NAMES) {
    const ar = glossary[name];
    const bare = name.replace(/^The\s+/, "");
    if (!ar || bare.includes(" ") || ar.replace(/^ذا\s+/, "").length < 5) continue;
    if (src.includes(bare.toLowerCase())) continue;
    if (TEAM_OTHER_NAMES[name]?.test(src)) continue;
    if (new RegExp(`(?<![ء-ي])(?:[وبلفك])?${ar.replace(/^ذا\s+/, "")}(?![ء-ي])`).test(text)) found.push(name);
  }
  // A famous team the source never names, written for a small promotion's team: Fightful's «King Bees (Danni Bee &
  // Charity King)» came out «ذا جادجمنت داي (داني بي وتشاريتي كينغ)» in a Marvelous Pro report (INCIDENTS #1472).
  // These names are two words, so the glossary checks above and below skip them.
  for (const [ar, en] of FAMOUS_TEAMS_AR) {
    if (src.includes(en)) continue;
    if (new RegExp(`(?<![ء-ي])(?:[وبلفك])?${ar}(?![ء-ي])`).test(text)) found.push(en.replace(/\b\w/g, c => c.toUpperCase()));
  }
  // A one-word «The X» ring name the source never names: «ذا أندرتيكر» written for The Sandman in a BCW story
  // (INCIDENTS #1364). The two-word rule below skips «The Undertaker» (one word of 4+ letters), so it counts here,
  // even once and with or without its «ذا».
  for (const [en, ar] of Object.entries(glossary)) {
    const m = /^The ([A-Za-z]{6,})$/.exec(en);
    const bareAr = String(ar).replace(/^ذا\s+/, "");
    if (!m || STABLE_NAMES.includes(en) || !/^ذا\s+[ء-ي]{6,}$/.test(String(ar))) continue;
    if (src.includes(m[1].toLowerCase().slice(0, Math.max(5, m[1].length - 2)))) continue;
    if (new RegExp(`(?<![ء-ي])(?:[وبلفك])?(?:ذا\\s+)?${bareAr}(?![ء-ي])`).test(text)) found.push(en);
  }
  // Aliases share one Arabic name («Stephanie McHare» and «Stephanie Vaquer»): any alias in the source clears it.
  const named = new Set<string>();
  for (const [en, ar] of Object.entries(glossary)) {
    const w = en.split(/\s+/).filter(x => /^[A-Za-z]{4,}$/.test(x)).pop();
    if (w && src.includes(w.toLowerCase().slice(0, Math.max(4, w.length - 2)))) named.add(ar);
  }
  // A relative the source names in place of the one the story wrote: «داستن رودس» in a story whose source
  // says Dusty Rhodes (Paul Heyman story, INCIDENTS #974). The shared surname cleared it, so when another
  // glossary name with that surname has its first name in the source and this one's first name is not, it
  // counts even once.
  const word = (w: string) => new RegExp(`\\b${w.toLowerCase()}\\b`).test(src);
  // The source's own spelling of the same man is not a relative: «Tala Tonga» for Talla Tonga, next to Tama Tonga, had the
  // Nashville results refused 21 times (INCIDENTS #1993). Only a doubled letter may differ, so Tama never passes for Talla.
  const single = (w: string) => w.toLowerCase().replace(/(.)\1+/g, "$1");
  const sameManOtherSpelling = (first: string, last: string) =>
    [...src.matchAll(new RegExp(`\\b([a-z]{3,})\\s+${last.toLowerCase()}\\b`, "g"))].some(m => single(m[1]) === single(first));
  const bySurname = new Map<string, [string, string][]>();
  for (const [en, ar] of Object.entries(glossary)) {
    const parts = en.split(/\s+/);
    if (parts.length !== 2 || !parts.every(p => /^[A-Za-z]{3,}$/.test(p))) continue;
    const key = parts[1].toLowerCase();
    bySurname.set(key, [...(bySurname.get(key) || []), [parts[0], ar]]);
  }
  for (const [en, ar] of Object.entries(glossary)) {
    const parts = en.split(/\s+/);
    // A belt has no relatives: «بطولة التلفزيون» for the source's «Knockouts Television Championship» was read as another
    // «… Championship», and the Elayna Black story was refused 6 times (INCIDENTS #2034).
    const kin = parts.length === 2 && !/^Championships?$/.test(parts[1]) ? bySurname.get(parts[1].toLowerCase()) || [] : [];
    if (named.has(ar) && kin.length > 1 && !word(parts[0]) && kin.some(([first, kar]) => kar !== ar && word(first))
      && !kin.some(([first, kar]) => kar === ar && word(first)) && !sameManOtherSpelling(parts[0], parts[1])) {
      // «وداستن رودس»: a one-letter prefix is part of the written word
      const at = text.search(new RegExp(`(?<![ء-ي])(?:[وبلفك])?${ar}(?![ء-ي])`));
      if (at !== -1) { found.push(en); continue; }
    }
    if (named.has(ar)) continue;
    // A job is no wrestler: «المسؤول الإبداعي الأول» for Triple H, whose source never spells the job out, had the Matt
    // Riddle story refused as an invented name (INCIDENTS #2014).
    if (/\bOfficer$/.test(en)) continue;
    // «ري ميستيريو» written for the source's Rey Fenix on the SmackDown card (INCIDENTS #2034): the rule below skips a first
    // name of three letters. It counts when the source gives that first name only to another glossary person the story leaves out.
    if (parts.length === 2 && /^[A-Z][a-z]{2}$/.test(parts[0]) && /^[A-Z][A-Za-z]{3,}$/.test(parts[1]) && /^[ء-ي ]{6,}$/.test(ar)
      && !src.includes(parts[1].toLowerCase()) && new RegExp(`(?<![ء-ي])[وبلفك]?${ar}(?![ء-ي])`).test(text)
      && Object.entries(glossary).some(([other, oar]) => oar !== ar && other.startsWith(`${parts[0]} `) && /^[A-Za-z]+ [A-Za-z]{3,}$/.test(other)
        && !text.includes(oar) && word(other))) { found.push(en); continue; }
    const words = en.split(/\s+/).filter(w => /^[A-Za-z]{4,}$/.test(w));
    if (words.length < 2 || ar.length < 8 || !/^[؀-ۿ ]+$/.test(ar)) continue;
    // A belt with a generic Arabic name: «بطولة الوزن الخفيف» for the source's «Global Cruiserweight Series» was read as the
    // AAA Cruiserweight Championship (Lince Dorado story, INCIDENTS #1705). Its own word in the source clears it.
    if (/\bChampionships?$/.test(en) && words.some(w => !/^(?:Championships?|World|Women|Team|Heavyweight)$/.test(w) && src.includes(w.toLowerCase()))) continue;
    // «بطولة العالم» / «بطولة العالم للفرق» alone name no belt in particular: the glossary gives them to ACTION's title and to
    // the WWE tag title, and the Swerve/Busta Rhymes story (AEW Trios Titles) was refused for both (INCIDENTS #1753).
    if (/\bChampionships?$/.test(en) && /^بطولة العالم(?: للفرق| للسيدات| للوزن الثقيل)*$/.test(ar) && /\b(?:titles?|championships?|belts?|champions?)\b/.test(src)) continue;
    let hits = 0;
    for (let i = text.indexOf(ar); i !== -1 && hits < 2; i = text.indexOf(ar, i + ar.length)) {
      // «وكاتسويوري شيباتا»: a one-letter prefix (و/ب/ل/ف/ك) is part of the written word — the invented name in the
      // Lance Storm story hid behind its «و» (INCIDENTS #1211)
      const before = text[i - 1] || "";
      const free = !/[ء-ي]/.test(before) || (/[وبلفك]/.test(before) && !/[ء-ي]/.test(text[i - 2] || ""));
      if (free && !/[ء-ي]/.test(text[i + ar.length] || "")) hits++;
    }
    // One mention is enough when the surname is not in the source: «يوشيكي إينامورا» stood for Yuki Iino in a NOAH
    // story (INCIDENTS #463), and «جورج آيسمان» stood for George Barrios once in the title and once in the text — the
    // shared first name «George» used to clear it (INCIDENTS #927).
    const surname = words[words.length - 1];
    const surnameInSource = src.includes(surname.toLowerCase().slice(0, Math.max(4, surname.length - 2)));
    if (hits < 2 && !(hits === 1 && !surnameInSource)) continue;
    if (PERSON_OTHER_NAMES[en]?.test(String(source || ""))) continue;
    if (!surnameInSource && firstNameAloneInSource(en, String(source || ""), glossary)) continue;
    found.push(en);
  }
  return found;
}

/**
 * A glossary name the story writes one letter off: «قوين أميناتا» for «كوين أميناتا», «جوش أكسندر» for
 * «جوش ألكسندر» (INCIDENTS #956). `names` are the glossary spellings the source names but the story
 * never writes. A run of the same number of words in a row, one of them identical, one letter off in all
 * (two in names of 10+ letters), takes the glossary spelling.
 */
const vowelSkeleton = (s: string) => s.replace(/[اويء]/g, "");
// A full first name the source gives, cut to its short form in Arabic: «Alexis» (Mercedes Moné's sister) came out
// «أليكس» (INCIDENTS #1235). When the source has the long name and never the short one, the short Arabic word is the
// long name cut short, so it takes the full spelling.
const SHORTENED_FIRST_NAMES: [long: string, short: string, arLong: string, arShort: string][] = [
  ["Alexis", "Alex", "أليكسيس", "أليكس"],
  ["Christopher", "Chris", "كريستوفر", "كريس"],
  ["Christina", "Chris", "كريستينا", "كريس"],
  ["Nicholas", "Nick", "نيكولاس", "نيك"],
  ["Matthew", "Matt", "ماثيو", "مات"],
  ["Samantha", "Sam", "سامانثا", "سام"],
  ["Jacqueline", "Jackie", "جاكلين", "جاكي"],
  ["Michael", "Mike", "مايكل", "مايك"],
  ["Daniel", "Dan", "دانيال", "دان"],
  ["Anthony", "Tony", "أنتوني", "توني"],
];
export function fixShortenedFirstNames(text: string, source: string): string {
  let out = text;
  for (const [long, short, arLong, arShort] of SHORTENED_FIRST_NAMES) {
    if (!new RegExp(`\\b${long}\\b`).test(source) || new RegExp(`\\b${short}\\b`).test(source)) continue;
    out = out.replace(new RegExp(`(^|[\\s«(\\[،"])([وبلك]?)${arShort}(?=$|[\\s»)\\]،.:؛!؟"])`, "gu"), `$1$2${arLong}`);
  }
  return out;
}

// «during an episode of his Kliq This podcast» came out «في برنامج الكواليس الخاص به» (INCIDENTS #1259): a podcast or
// show the source names in English keeps its English name in the Arabic story (editorial/style-guide.md). Returns the
// names the source gives that the story translated away (the story speaks of «برنامج/بودكاست» but never names it).
export const KNOWN_PODCASTS = [
  "Kliq This", "What Do You Want To Talk About?", "What Do You Wanna Talk About?", "Busted Open", "Grilling JR", "83 Weeks", "Something to Wrestle",
  "Talk Is Jericho", "Insight with Chris Van Vliet", "Out of Character", "Marking Out", "The Bump", "Bear Hug",
  "Gabby AF", "The Ringer Wrestling Show", "Wrestling Observer Radio", "Wrestling with Freddie", "Notsam Wrestling",
  "Ariel Helwani Show", "The Kurt Angle Show", "Oh You Didn't Know", "Hey! (EW)", "Partners in Rhyme",
  "My World with Jeff Jarrett", "Strictly Business", "The Undertaker's Six Feet Under", "Six Feet Under",
  "Bully Ray's Busted Open", "Power Alley", "Uncle Howdy", "Raw Recap", "Cheap Heat", "Swerve City Podcast",
];
export function podcastNameTranslated(text: string, source: string): string[] {
  const story = String(text || "").toLowerCase();
  // only when the story gives the show an Arabic name of its own («برنامج الكواليس») — «برنامجه»، «البرنامج»،
  // «بودكاست حول…» or a plain description («برنامج الحواري/الشهير/الخاص») is left alone
  if (!/(?<![ء-ي])[وبلف]?(?:برنامج|بودكاست)\s+ال(?!(?:خاص|شهير|حواري|بودكاست|واقع|تطوير|إذاعي|اذاعي|أسبوعي|جديد|أشهر|رسمي|صوتي|معروف|يومي|تلفزيوني|مخصص|ذي|تي|تابع)(?![ء-ي]))[ء-ي]{3,}/.test(text)) return [];
  const norm = (s: string) => s.toLowerCase().replace(/[?!']/g, "");
  return KNOWN_PODCASTS.filter(n => new RegExp(`(^|[^A-Za-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z]|$)`, "i").test(source))
    .filter(n => !norm(story).includes(norm(n)))
    // a longer known name that contains this one and is in the story covers it («Six Feet Under» inside «The Undertaker's Six Feet Under»)
    .filter((n, _i, all) => !all.some(m => m !== n && m.includes(n)));
}

// «a five-part documentary series titled The Toni Storm Tapes» came out «سلسلة … بعنوان توني ستورم التقديمية»
// (INCIDENTS #1445): a series, documentary, film or book titled in English keeps its English name. Returns the names
// the source gives after «series/documentary/docuseries/film/book/episode … titled/called/named» that the story lost.
export function seriesTitleTranslated(text: string, source: string): string[] {
  const story = String(text || "").toLowerCase().replace(/[‘’'"“”]/g, "");
  const out: string[] = [];
  const re = /\b(?:series|docuseries|documentary|docu-series|film|movie|book|miniseries)\b[^.\n]{0,40}?\b(?:titled|entitled|called|named)\s+["“‘']?((?:The\s+)?[A-Z][A-Za-z0-9'’&:-]*(?:\s+(?:of|the|and|in|on|a|[A-Z0-9][A-Za-z0-9'’&:-]*)){0,6})/g;
  for (const m of String(source || "").matchAll(re)) {
    const name = m[1].replace(/\s+(?:of|the|and|in|on|a)$/i, "").replace(/[:’']+$/, "").trim();
    if (name.split(/\s+/).length < 2) continue;
    if (!story.includes(name.toLowerCase().replace(/[‘’'"“”]/g, ""))) out.push(name);
  }
  // The name first: «with "The Toni Storm Tapes," a five-part series of YouTube specials» came out «توني ستورم الترام» (INCIDENTS #1791)
  for (const m of String(source || "").matchAll(/["“]([A-Z][A-Za-z0-9'’&: -]{2,60}?),?["”],?\s+(?:an?|the|its|their)\s+(?:[\w-]+\s+){0,4}?(?:series|docuseries|documentary|docu-series|miniseries)\b/g)) {
    const name = m[1].trim();
    if (name.split(/\s+/).length >= 2 && !story.includes(name.toLowerCase().replace(/[‘’'"“”]/g, ""))) out.push(name);
  }
  return [...new Set(out)];
}

// «Last we saw each other was backstage at Natural Born Killers» (a GCW/Bloodsport event) came out «في كواليس فيلم
// Natural Born Killers» because the story is about a movie (INCIDENTS #1267). An English name the story calls «فيلم»
// becomes «عرض» when the source names it but never calls it a movie or film.
export function fixEventCalledMovie(text: string, source: string): string {
  const src = String(source || "");
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return String(text || "").replace(/(^|[^ء-ي])([وبلف]?)فيلم(\s+)([A-Z][A-Za-z0-9'&.:-]*(?:\s+[A-Z0-9][A-Za-z0-9'&.:-]*){0,5})/g, (m, pre, pfx, sp, name) => {
    const n = esc(name.replace(/[.:]+$/, ""));
    if (!new RegExp(`(^|[^A-Za-z])${n}([^A-Za-z]|$)`, "i").test(src)) return m;
    // «the 2026 adaptation of Street Fighter» is a film: «فيلم Street Fighter» became «عرض Street Fighter» (Cody Rhodes story, INCIDENTS #1465)
    const movie = new RegExp(`\\b(?:movie|film|picture)s?\\s+(?:called\\s+|titled\\s+|the\\s+)?${n}|\\b(?:adaptation|remake|reboot|biopic)s?\\s+of\\s+(?:the\\s+)?${n}|${n}\\s+(?:adaptation|remake|reboot|biopic)\\b|${n}['’]?s?\\s+(?:\\(\\d{4}\\)\\s+)?(?:\\w+\\s+){0,2}(?:movie|film)|\\b\\d{4}\\s+(?:\\w+\\s+)?(?:movie|film)\\s+${n}|${n}\\s*\\(\\d{4}\\)`, "i");
    if (movie.test(src)) return m;
    // «John Travolta's famous scene from Pulp Fiction» (no «movie» word) became «عرض Pulp Fiction» (Chad Gable story,
    // INCIDENTS #1570): a scene, clip or cast is a film signal, and only a name the source puts at an event becomes «عرض».
    if (new RegExp(`\\b(?:scenes?|clips?|cast|starred|stars|starring|actor|actress|sequel|trailer)\\b[^.\\n]{0,30}?\\b(?:from|in|of)\\s+(?:the\\s+)?${n}`, "i").test(src)) return m;
    // «showed up at the Avengers: Doomsday world premiere» turned a right «فيلم» into «لعرض Avengers: Doomsday» (Drew
    // McIntyre story, INCIDENTS #1670): a premiere or a screening is a film signal.
    if (new RegExp(`${n}['’]?s?\\s+(?:(?:world|red[- ]carpet|film|movie|Hollywood)\\s+)?(?:premiere|screening)\\b|\\b(?:premiere|screening)\\s+(?:of|for)\\s+(?:the\\s+)?${n}`, "i").test(src)) return m;
    const event = new RegExp(`\\b(?:at|during|attended|attend|attending)\\s+(?:the\\s+)?${n}|${n}\\s+(?:event|show|PPV|pay-per-view|card|tapings?)\\b`, "i");
    return event.test(src) ? `${pre}${pfx}عرض${sp}${name}` : m;
  });
}

// «during the Divas Era» came out «خلال فترة عرض Divas Era» (Layla story, INCIDENTS #1268): an era is a period, not a
// show. «(فترة) عرض X Era» becomes «حقبة X» («Divas Era» → «حقبة الديفاز»), for every story, before publishing.
export function fixEraCalledShow(text: string): string {
  return String(text || "").replace(/(^|[^ء-ي])([وبلف]?)(?:(?:فترة|حقبة|عصر)\s+)?عرض\s+((?:[A-Z][A-Za-z'’-]*\s+){0,2}[A-Z][A-Za-z'’-]*)\s+Era(?![A-Za-z0-9]|\s+[A-Za-z0-9])/g,
    (_m, pre, pfx, name: string) => `${pre}${pfx}حقبة ${/^Divas$/i.test(name.trim()) ? "الديفاز" : name}`);
}

// «after I came back from my injury and I was Divas Champion» came out «وكنت بطلة WWE للسيدات» (Layla story, INCIDENTS
// #1268): the Divas Championship is its own title. When the source says Divas Champion and never Women's Champion,
// «بطلة WWE للسيدات» becomes «بطلة الديفاز».
export function fixDivasChampion(text: string, source: string): string {
  if (!/\bDivas?\s+Champion/i.test(source) || /\bWomen['’]?s\s+Champion/i.test(source)) return text;
  return String(text || "").replace(/(^|[^ء-ي])([وبلفك]?)(بطلة|لقب|بطولة)\s+WWE\s+للسيدات(?![ء-ي])/g, (_m, pre, pfx, w) => `${pre}${pfx}${w} الديفاز`);
}

// «CMLL World Welterweight Championship» came out «بطولة العالم للوزن الخفيف» (CMLL Martes story, 2026-12-10, INCIDENTS
// #1595): Welterweight is «وزن الويلتر». When the source names a Welterweight title and no lighter class (Lightweight,
// Junior Heavyweight, Cruiserweight, Light Heavyweight), «(لل)وزن الخفيف» becomes «(ل)وزن الويلتر».
export function fixWelterweightAsLightweight(text: string, source: string): string {
  if (!/welterweight/i.test(source) || /\blight[\s-]?weight|junior[\s-]+heavyweight|cruiserweight|light[\s-]+heavyweight/i.test(source)) return String(text || "");
  return String(text || "")
    .replace(/(^|[^ء-ي])(?:لل|ل)وزن\s+الخفيف(?![ء-ي])/g, "$1لوزن الويلتر")
    .replace(/(^|[^ء-ي])([وبف]?)ال?وزن\s+الخفيف(?![ء-ي])/g, "$1$2وزن الويلتر");
}

// NJPW's top title is «IWGP Heavyweight Championship» again since January 2026, yet «for the IWGP Heavyweight
// Championship» came out «بطولة IWGP العالمية للوزن الثقيل», the retired belt (INCIDENTS #1967). When the source never
// says «IWGP World», the invented «العالمية» goes.
export function fixIwgpWorldTitle(text: string, source: string): string {
  if (!/\bIWGP\s+Heavyweight\b/i.test(source) || /\bIWGP\s+World\b/i.test(source)) return String(text || "");
  return String(text || "").replace(/(IWGP)\s+العالمي(?:ة)?\s+(للوزن\s+الثقيل)(?![ء-ي])/g, "$1 $2");
}

// «those two failed trigonometry», said of Kyle Fletcher and MJF in a singles match, came out «فالفريقان فشلا» (INCIDENTS #1975).
// When the source says «those two / the two / both» and has no word of a team, the pair is «الثنائي», not two teams.
export function twoPeopleNotTeams(text: string, source: string): string {
  const t = String(text || "");
  if (!/\b(?:(?:those|these|the)\s+two|both)\b/i.test(source)) return t;
  if (/\b(?:tag|teams?|teammates?|trios?|duos?|factions?|stables?|squads?|sides?|pairs?|crews?|brothers|partners?|groups?|units?|clubs?)\b/i.test(source)) return t;
  return t
    .replace(/(?<![ء-ي])([وف]{0,2})الفريقان\s+(ي[ء-ي]{2,}|[ء-ي]{2,}[^اويىءئؤآن\s])(?:ان|ا)(?![ء-ي])/g, "$1الثنائي $2")
    .replace(/(?<![ء-ي])([وف]{0,2})(ال|لل|بال)فريق(?:ان|ين)(?![ء-ي])(?!\s+ال[ء-ي]+(?:ان|ين)(?![ء-ي]))/g, "$1$2ثنائي");
}

// «a very humbling experience» came out «درس متواضع كبير», which says the lesson itself was modest (INCIDENTS #1975).
export function humblingIsNotModest(text: string, source: string): string {
  if (!/\bhumbling\b/i.test(source)) return String(text || "");
  return String(text || "")
    .replace(/(?<![ء-ي])((?:[وفبل]|بال|لل|ال)?درس)(ا?)\s+(?:ال)?متواضعا?(?:\s+(?:كبيرا?|جدا|للغاية))?(?![ء-ي])/g, "$1$2 في التواضع")
    .replace(/(?<![ء-ي])([وفبل]?تجربة)\s+متواضعة(?:\s+(?:كبيرة|جدا|للغاية))?(?![ء-ي])/g, "$1 تعلم التواضع");
}

// «Marigold Wrestlers Featured» came out «ونجمات Stardom» in a headline (INCIDENTS #1978). A women's promotion the source never
// names takes the name of the only one it does.
const JOSHI_PROMOTIONS = ["Stardom", "Marigold", "TJPW", "Sendai Girls", "Ice Ribbon", "Marvelous", "SEAdLINNNG"];
export function joshiPromotionFromSource(text: string, source: string): string {
  const inSource = JOSHI_PROMOTIONS.filter((p) => new RegExp(`\\b${p}\\b`, p === "Marvelous" ? "" : "i").test(source));
  if (inSource.length !== 1) return String(text || "");
  return JOSHI_PROMOTIONS.filter((p) => p !== inSource[0]).reduce((t, p) => t.replace(new RegExp(`(?<![A-Za-z])${p}(?![A-Za-z])`, "g"), inSource[0]), String(text || ""));
}

// «has made multiple wrestling appearances while sidelined» came out «ظهر في مناسبات قليلة»: the opposite (INCIDENTS #1976).
export function multipleIsNotFew(text: string, source: string): string {
  if (!/\b(?:multiple|several|numerous|many)\s+(?:[a-z-]+\s+)?(?:appearances|occasions|times)\b/i.test(source)) return String(text || "");
  if (/\b(?:few|fewer|handful|rare(?:ly)?|sporadic(?:ally)?|limited|couple|seldom|occasional(?:ly)?|once or twice)\b/i.test(source)) return String(text || "");
  return String(text || "").replace(/(?<![ء-ي])([وف]?)في\s+(?:مناسبات|مرات)\s+(?:قليلة|نادرة|محدودة)(?![ء-ي])/g, "$1في عدة مناسبات");
}

// «when you get to national TV» came out «عند الوصول إلى الشاشات الكبرى», which reads as cinema (INCIDENTS #1976).
export function nationalTvNotBigScreen(text: string, source: string): string {
  if (!/\bnational\s+(?:tv|television)\b/i.test(source) || /\b(?:big|silver)\s+screens?|\b(?:movies?|films?|cinemas?|hollywood)\b/i.test(source)) return String(text || "");
  return String(text || "").replace(/(?<![ء-ي])([وفبل]?)(?:الشاشات\s+(?:الكبرى|الكبيرة)|الشاشة\s+الكبيرة)(?![ء-ي])/g, "$1شاشات التلفزيون");
}

// A rock festival is no wrestling show: «مهرجان» is a banned word, so «Three Matches At Rock Festival» came out «في عرض روك فيستيفال»
// and «ضمن عرض Rock Festival» (INCIDENTS #1984). It is «حفل روك».
export function rockFestivalIsNotAShow(text: string, source: string): string {
  if (!/\b(?:rock|music)\s+festival\b/i.test(source)) return String(text || "");
  return String(text || "")
    .replace(/(?<![ء-ي])([وفبل]?)(?:ال)?(?:عرض|مهرجان)\s+(?:روك\s+(?:فيستيفال|فستيفال)|Rock\s+Festival)\s+السنوي(?![ء-ي])/gi, "$1حفل الروك السنوي")
    .replace(/(?<![ء-ي])([وفبل]?)(?:ال)?(?:عرض|مهرجان)\s+(?:(?:روك|الروك)(?:\s+(?:فيستيفال|فستيفال))?|(?:موسيقى|موسيقي)\s+(?:ال)?روك|Rock\s+Festival)(?![ء-يA-Za-z])/gi, (m, p) => `${p}حفل ${/الروك/.test(m) ? "الروك" : "روك"}`);
}

// «a rather casual response» came out «رد باستهتار تام», an insult the source never makes (INCIDENTS #1984).
export function casualIsNotReckless(text: string, source: string): string {
  if (!/\b(?:casual(?:ly)?|nonchalant(?:ly)?|laid[- ]back)\b/i.test(source) || /\b(?:reckless|careless|irresponsib|disrespect|dismissive)/i.test(source)) return String(text || "");
  return String(text || "").replace(/(?<![ء-ي])باستهتار(?:\s+(?:تام|كامل|شديد|كبير|واضح))?(?![ء-ي])/g, "بهدوء");
}

// «He's a first ballot» (Hall of Famer) came out «من الدفعة الأولى» (INCIDENTS #1984).
export function firstBallotIsFirstNomination(text: string, source: string): string {
  if (!/\bfirst[- ]ballot\b/i.test(source) || /\b(?:first|inaugural)\s+class\b/i.test(source)) return String(text || "");
  return String(text || "").replace(/(?<![ء-ي])(?:من|في)\s+(?:الدفعة|الاقتراع|الجولة)\s+(?:الأولى|الأول)(?![ء-ي])/g, "من أول ترشيح");
}

// «Fans shouldn't expect» came out «لا يجب أن تتوقع», which says «they don't have to» (INCIDENTS #1989). Left alone when the source also
// has a «doesn't have to».
export function shouldNotIsForbidding(text: string, source: string): string {
  if (!/\b(?:should|must|ought)(?:n['’]t|\s+not|\s+never)\b/i.test(source) || /\b(?:do|does|did)(?:n['’]t|\s+not)\s+(?:have|need)\s+to\b|\bneed(?:n['’]t|\s+not)\b/i.test(source)) return String(text || "");
  return String(text || "").replace(/(?<![ء-ي])([وف]?)لا\s+يجب\s+أن(?=\s+[يتن][ء-ي])/g, "$1يجب ألا");
}

// A «celebrity dead pool» site is a game of guessing which celebrities die next; it came out «متخصص في رصد شائعات الوفيات» (INCIDENTS #1986).
export function deadPoolIsGuessing(text: string, source: string): string {
  if (!/\bdead[- ]?pool\b/i.test(source) || !/\b(?:celebrity|website|site)\b/i.test(source)) return String(text || "");
  return String(text || "").replace(/(?<![ء-ي])(?:رصد|متابعة|نشر|تتبع)\s+(?:شائعات|أخبار)\s+(?:الوفيات|الوفاة|وفيات\s+المشاهير|وفاة\s+المشاهير)(?![ء-ي])/g, "توقع وفيات المشاهير");
}

// «Their idea of heat» (the crowd's hatred of a heel) came out «لتحقيق العداء» (INCIDENTS #1986).
export function heatIsCrowdHate(text: string, source: string): string {
  if (!/\bheat\b/i.test(source)) return String(text || "");
  return String(text || "").replace(/(?<![ء-ي])لتحقيق\s+(?:العداء|الحرارة|السخونة)(?![ء-ي])/g, "لإثارة كراهية الجماهير");
}

// «It was claimed that Briscoe required and got knee surgery» came out «خضع لعملية جراحية ناجحة» (INCIDENTS #1495):
// the source never said the surgery went well. When the source has no word of success, «ناجحة» after a surgery goes.
export function fixUnsourcedSurgerySuccess(text: string, source: string): string {
  if (/\bsuccess(?:ful(?:ly)?)?\b|\bwent (?:well|smoothly|great)\b|\bwithout complications?\b/i.test(source)) return text;
  return String(text || "").replace(/((?:عملية\s+جراحية|عملية|جراحة)(?:\s+(?:في|على)\s+\S+)?)\s+ناجحة(?![ء-ي])/g, "$1");
}

// «ولم يصدر أي تعليق رسمي من WWE أو شركة ديزني» closed a story whose source never spoke of a statement (Disney security,
// INCIDENTS #1711): nobody checked, so the site can't say it. A sentence that is only that claim goes when the source has
// no word about a statement, a reply or silence. A sentence that carries anything else («بينما…»، «كما…») stays.
export function dropUnsourcedNoComment(body: string, source: string): string {
  if (/\b(?:statements?|respon(?:d|ds|ded|se|ses)|repl(?:y|ied)|publicly|official(?:ly)?|confirm(?:ed|ation)?|announce(?:d|ment)?|address(?:ed)?|comment(?:ed|ing)?\s+(?:on|about|publicly)|no\s+(?:word|comment|update)|silen(?:t|ce)|declined|reached\s+out|yet\s+to|(?:has|have)(?:n['’]t|\s+not)\s+(?:said|spoken|commented|issued|released))\b/i.test(source)) return String(body || "");
  return String(body || "")
    .replace(/(^|[.!؟\n])([ \t]*)(?:و?(?:حتى\s+(?:الآن|اللحظة)|إلى\s+الآن)،?\s+)?و?لم\s+[يت]صدر\s+(?:حتى\s+الآن\s+)?(?:أي\s+)?(?:تعليق|بيان|رد|توضيح)(?![ء-ي])(?:(?!\s(?:بينما|كما|لكن|ولكن|فيما|حيث|مما|إلا)(?![ء-ي]))[^.!؟\n]){0,160}\.(?=\s|$)/g, "$1")
    .replace(/\n{3,}/g, "\n\n").trimEnd();
}

// «وفي الحدث الرئيسي، سيقام نزال رباعي للفرق» for the last line of a plain line-up (Worlds Collide: Doomsday preview,
// INCIDENTS #1716): the source never said which match is the main event. An upcoming match keeps its place in the list only.
export function dropUnsourcedMainEvent(body: string, source: string): string {
  if (/\bmain[- ]event|\bheadlin(?:e|es|ed|er|ing)\b|\bclos(?:e|es|ing) (?:out )?the show\b/i.test(source)) return String(body || "");
  return String(body || "").replace(/(^|[.!؟\n]\s*)و?في\s+الحدث\s+الرئيسي(?:\s+(?:للعرض|من\s+العرض))?،?\s+س?(يقام|تقام)(?![ء-ي])/g, "$1كما $2");
}

// «multi time world champion» came out «بطلة عالمية سابقة» while Liv Morgan holds the title (INCIDENTS #1716). When the
// source counts the reigns and never says former, the Arabic counts them too.
export function fixMultiTimeAsFormer(text: string, source: string): string {
  if (!/\b(?:multi(?:ple)?|two|three|four|five|six|\d+)[-\s]?times?\s+(?:[\w'’]+\s+){0,3}world\s+(?:[\w'’]+\s+){0,2}champion/i.test(source)) return text;
  if (/\bformer\b|\bex-|\bpast\b|\bprevious(?:ly)?\b/i.test(source)) return text;
  return String(text || "").replace(/(^|[^ء-ي])(و?)(بطلة?)\s+(?:عالمية?|للعالم|العالم)\s+(?:ال)?سابقة?(?![ء-ي])/g, "$1$2$3 العالم أكثر من مرة");
}

// «just over a week before the show» (Dec 16 → Dec 26) came out «قبل أسبوع واحد فقط من موعد العرض» (Rey Mysterio at MSG,
// INCIDENTS #1719). Only when the source says «just over a week» and never «a/one week before/away».
export function fixJustOverAWeek(text: string, source: string): string {
  if (!/\b(?:just|a little) over (?:a|one) week\b/i.test(source) || /\b(?:just|only) (?:a|one) week\b/i.test(source)) return text;
  return String(text || "").replace(/(^|[^ء-ي])(و?قبل)\s+أسبوع(?:\s+واحد)?(?:\s+فقط)?\s+من(?![ء-ي])/g, "$1$2 أكثر من أسبوع بقليل من");
}

// «down from the 0.28 rating last Friday», in a report on the December 11 show posted on December 16, came out «الذي سجله
// العرض يوم الجمعة الماضي»: to the reader last Friday IS December 11 (INCIDENTS #1728). The earlier show is «الأسبوع السابق».
export function fixPreviousRatingDay(text: string): string {
  return String(text || "").replace(
    /((?:تقييم|معدل)\s+[0-9]+\.[0-9]+\s+الذي\s+(?:سجله|حققه)(?:\s+العرض)?)\s+(?:(?:في\s+)?(?:يوم\s+)?(?:السبت|الأحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الخميس|الجمعة)\s+الماضية?|(?:في\s+)?الأسبوع\s+الماضي)(?![ء-ي])/g,
    "$1 في الأسبوع السابق",
  );
}

// «already more than two months removed from his last match» came out «اقتراب انقضاء ثمانية أسابيع على غيابه» under a headline
// saying more than eight weeks (Dante Martin, INCIDENTS #1729). Only when the source says «more than N months/weeks» and the
// story itself already gives the same span as passed.
export function fixSpanAlreadyPassed(text: string, title: string, source: string): string {
  if (!/\b(?:more than|over)\s+(?:\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:months?|weeks?|years?)\b/i.test(source)) return text;
  const body = String(text || "");
  const whole = `${title || ""}\n${body}`;
  return body.replace(
    /(?<![ء-ي])([وفبل]?)(?:اقتراب|قرب)\s+(?:انقضاء|مرور|اكتمال)\s+((?:[ء-ي]+|\d+)\s+(?:أسابيع|أشهر|سنوات|أعوام))(?=\s+على\s+(?:غياب|ابتعاد|إصابت|آخر))/g,
    (m, pre, span) => (new RegExp(`أكثر\\s+من\\s+${span.replace(/\s+/g, "\\s+")}(?![ء-ي])`).test(whole) ? `${pre}مرور أكثر من ${span}` : m),
  );
}

// «a big weekend event» came out «حدث أسبوعي ضخم» (a weekly event) (MJF on AEW Revolution, INCIDENTS #1721).
export function fixWeekendAsWeekly(text: string, source: string): string {
  if (!/\bweekend\b[^.]{0,20}\bevents?\b/i.test(source) || /\b(?:weekly|every week|each week)\b/i.test(source)) return text;
  return String(text || "").replace(/(^|[^ء-ي])([وفبل]?(?:ال)?حدثا?)\s+(?:ال)?أسبوعيا?((?:\s+(?:ال)?(?:ضخم|كبير)ا?)?)(?![ء-ي])/g, "$1$2$3 على مدار عطلة نهاية الأسبوع");
}

// «my niece» with no brother or sister named came out «ابنة أخيها» (Stephanie McMahon, whose only brother has sons,
// INCIDENTS #1721). Arabic has to pick a side English never gave, so the neutral word is used.
export function fixGuessedNiece(text: string, source: string): string {
  if (!/\bnieces?\b/i.test(source) || /\b(?:brothers?|sisters?|siblings?|uncles?|aunts?|daughter of)\b/i.test(source)) return text;
  return String(text || "").replace(/(^|[^ء-ي])([وبل]?)ابنة\s+(?:أخي|أخت|شقيق|شقيقت)(ها|ه)(?![ء-ي])/g, "$1$2إحدى قريبات$3");
}

// «Continental Champion Jon Moxley» came out «بطل AEW العالمي جون موكسلي» while the world title was vacant (Dynamite 16/12,
// INCIDENTS #1727). The belt the source puts before the name wins, unless it also calls that person a World Champion.
const BELT_AR: Record<string, string> = { continental: "القاري", national: "الوطني", international: "الدولي" };
export function fixWrongWorldChampion(text: string, source: string, names: Record<string, string>): string {
  let out = String(text || "");
  if (!/بطل\s+AEW\s+العالمي/.test(out)) return out;
  for (const m of String(source || "").matchAll(/(former\s+)?(?:AEW\s+)?\b(Continental|National|International) Champion ((?:[A-Z][\w.'’-]*)(?: [A-Z][\w.'’-]*){0,3})/g)) {
    if (m[1]) continue;
    const words = m[3].split(" ");
    let en = "";
    for (let n = words.length; n > 0 && !en; n--) if (names[words.slice(0, n).join(" ")]) en = words.slice(0, n).join(" ");
    const ar = en && names[en];
    if (!ar || !/[ء-ي]/.test(ar)) continue;
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`World Champion,? ${esc(en)}|${esc(en)}[^.]{0,60}\\bWorld Champion`).test(source)) continue;
    out = out.replace(new RegExp(`(بطل\\s+AEW\\s+)العالمي(\\s+${esc(ar)})(?![ء-ي])`, "g"), `$1${BELT_AR[m[2].toLowerCase()]}$2`);
  }
  return out;
}

// «The former TNT Champion followed up with…» came out «بطل AEW السابق» (Wardlow story, INCIDENTS #1791): a reader takes it for the
// world title. Only when the source calls someone a former TNT/TBS champion and nobody a former AEW or world champion.
export function fixFormerTntChampion(text: string, source: string): string {
  const src = String(source || "");
  const belts = new Set([...src.matchAll(/\b[Ff]ormer\s+(?:AEW\s+)?(TNT|TBS)\s+[Cc]hampion\b/g)].map((m) => m[1]));
  if (belts.size !== 1 || /\b[Ff]ormer\s+(?:(?:\w+-time|AEW|Women['’]s|Tag|Team|Trios|International|Continental|National|World)\s+)+[Cc]hampions?\b/.test(src.replace(/\b[Ff]ormer\s+AEW\s+(?:TNT|TBS)\s+[Cc]hampion\b/g, ""))) return text;
  return String(text || "").replace(/(?<![ء-ي])([وفبلك]?)(بطلة?)\s+(?:اتحاد\s+)?AEW\s+(السابقة?)(?![ء-ي])/g, `$1$2 ${[...belts][0]} $3`);
}

// «Sami Zayn Claims He's Suffering…» (an excuse in the story of the show) titled «يؤكد معاناته», and «WWE Appears to Edit
// Out…» titled «WWE تحذف» as a fact (INCIDENTS #1792). The source's own doubt stays in the title.
export function keepHeadlineDoubt(title: string, rawTitle: string): string {
  const raw = String(rawTitle || "").replace(/[‘’ʼ]/g, "'");
  let out = String(title || "");
  if (/\bClaims? (?:He|She|They|That|His|Her|Their)\b/.test(raw))
    out = out.replace(/(?<![ء-ي])([يت])ؤكد(?= (?:أن|معانات|إصابت|تعرض))/, "$1دعي");
  if (/^[^:"“]*\bAppears? to [A-Z]/i.test(raw) && !/يبدو|ربما|محتمل|احتمال|(?<![ء-ي])قد (?=[يت])|تقارير|[:؟]/.test(out)) {
    noWawRe();
    const m = out.match(/^(.+?) [يت][ء-ي]{2,}(?= )/);
    if (m && (/^(?:WWE|AEW|TNA|ROH|NJPW|UFC|NXT)$/.test(m[1]) || ALL_AR_NAMES.includes(m[1]))) out = `يبدو أن ${out}`;
    // «إلغاء قصة عداوة بيكي لينش …» for «WWE Appears to Have Scrapped …»: no verb to hang «يبدو أن» on (INCIDENTS #1822).
    else if (/^(?:إلغاء|إنهاء|التخلي|تخلي|توقف|استبعاد|تأجيل)(?= )/.test(out)) out = `تقارير: ${out}`;
  }
  return out;
}

// «…ولسنا نحن». قالت هارلي كاميرون..» — the quote was already given to her, then a second «قالت فلانة» with nothing
// after it closed the paragraph (Toni Storm story, INCIDENTS #1723). Cut after a finished quote, at the end of a line only.
export function dropDanglingSpeaker(body: string): string {
  return String(body || "").replace(/([»”"][.!؟]|[.!؟][»”"])[ \t]+و?(?:قالت?|أضافت?|صرحت?|أوضحت?|أكدت?|تابعت?)(?:[ \t]+[ء-ي]+){1,4}[ \t]*(?:\.{1,3}|…)?[ \t]*$/gm, "$1");
}

// «هارلي كاميرون وكريس ستاتلاندر تنفي» (INCIDENTS #1723, the rule is #682): two people open the title, the verb after them is
// plural. Only when both are glossary names; hollow verbs («تعود/يريد») change their stem and are left alone.
// The dual after them («تكشفان», «تنفيان») refused two stories 7–8 times and takes the same plural (INCIDENTS #1724).
// «بينتا وجيفون إيفانز يدافع عن …»: the verbs of a match were not in the list of talking verbs (INCIDENTS #1816).
const PAIR_MATCH_VERBS = new Set(["دافع", "حتفظ", "هزم", "خسر", "نتزع", "تغلب", "تأهل", "نافس", "تنافس"]);
export function fixTwoNamesSingularVerb(title: string, body: string): string {
  const d = String(title || "").match(/^((?:[ء-ي]+ ){1,4}?)و((?:[ء-ي]+ ){1,4}?)([يت])([ء-ي]{2,6})ان(?= )/);
  if (d) {
    noWawRe();
    if (ALL_AR_NAMES.includes(d[1].trim()) && ALL_AR_NAMES.includes(d[2].trim()) && !/[اوي][ء-ي]$/.test(d[4])) {
      const people = d[3] === "ت" ? `ي${d[4]}ن` : `ي${d[4].replace(/ي$/, "")}ون`;
      return title.replace(d[0], `${d[1]}و${d[2]}${people}`);
    }
  }
  const m = String(title || "").match(/^((?:[ء-ي]+ ){1,4}?)و((?:[ء-ي]+ ){1,4}?)([يت][ء-ي]{2,6})(?= )/);
  if (!m) return title;
  noWawRe();
  const [a, b, verb] = [m[1].trim(), m[2].trim(), m[3]];
  if (!ALL_AR_NAMES.includes(a) || !ALL_AR_NAMES.includes(b) || !(FEM_PRESENT_TITLE_VERBS.has(`ت${verb.slice(1)}`) || PAIR_MATCH_VERBS.has(verb.slice(1)))) return title;
  if (/[اوي][ء-ي]$/.test(verb)) return title;
  const aMan = new RegExp(`(?<![ء-ي])[وف]?(?:${MASC_SPEECH})\\s+(?:${a}|${b})(?![ء-ي])`).test(body);
  const stem = `ي${verb.slice(1)}`;
  const plural = verb[0] === "ت" && !aMan ? `${stem.replace(/ى$/, "ي")}ن` : `${stem.replace(/[ىيو]$/, "")}ون`;
  return title.replace(m[0], m[0].slice(0, -verb.length) + plural);
}

// «Elijah» (Elias's musical persona in TNA) came out «إيليا» again and again (INCIDENTS #1268, #1274) — the glossary
// and the site say «إلياس». When the source names Elijah (not Elijah Holyfield/Dragon) and no Ilja, a lone «إيليا»
// is him. «إيليا دراغونوف»/«إيليا هوليفيلد»/«إيليا سميث» are other people and stay.
export function fixElijahAsIlya(text: string, source: string): string {
  if (!/\bElijah\b(?!\s+(?:Holyfield|Dragon|Smith))/.test(source) || /\bIlja\b|\bIlya\b/i.test(source)) return text;
  return String(text || "").replace(/(^|[^ء-ي])([وبلفك]?)إيليا(?![ء-ي])(?!\s+(?:دراغونوف|دراجونوف|هوليفيلد|سميث|دراغو))/g, "$1$2إلياس");
}

// «You were the first person that came to me» came out «كنت أول شخص يأتي إلي» — with no tashkeel that reads «I was»
// and the quote means nothing (INCIDENTS #1259). When the source says «you were the first», a quote that opens with
// «كنت أول» gets its «أنت».
export function fixYouWereQuote(text: string, source: string): string {
  if (!/\byou were the (?:first|only|one)\b/i.test(source)) return text;
  return String(text || "").replace(/([«"]\s*)كنت (أول|الوحيد|الوحيدة|من)(?![ء-ي])/g, "$1أنت $2");
}

// «Jimmy Jacobs serving as the special enforcer» came out «وجود جيمي جاكوبز حكما خاصا» (INCIDENTS #1236): an enforcer
// stands at ringside, he is not the referee. When the source says enforcer and never referee, the Arabic says «مراقب».
export function fixEnforcerAsReferee(text: string, source: string): string {
  if (!/\benforcer\b/i.test(source) || /\breferee\b/i.test(source)) return text;
  return String(text || "")
    .replace(/حكما خاصا/g, "مراقبا خاصا").replace(/حكمًا خاصًا/g, "مراقبا خاصا")
    .replace(/(^|[^ء-ي])([وبلك]?)حكم خاص(?![ء-ي])/g, "$1$2مراقب خاص");
}

// «IWA Originals (2 Tuff Tony, Corporal Robinson, Hy-Zaya, …)» came out «كوربورال روبنسون هاي-زايا» — two wrestlers
// read as one name (INCIDENTS #1236). Two names the source lists one after the other (comma or «and»), written back to
// back in Arabic with only a space between them, get their «و».
export function fixJoinedListedNames(text: string, source: string, names: Record<string, string>): string {
  let out = String(text || "");
  const keys = Object.keys(names).filter(k => k.length > 2 && source.includes(k)).sort((a, b) => b.length - a.length);
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const a of keys) for (const b of keys) {
    if (a === b || !new RegExp(`${esc(a)}\\s*(?:,|,? and)\\s*${esc(b)}`).test(source)) continue;
    const arA = names[a], arB = names[b];
    if (!arA || !arB || arA === arB) continue;
    out = out.replace(new RegExp(`${esc(arA)} (?=${esc(arB)}(?![\\u0621-\\u064A]))`, "g"), `${arA} و`);
  }
  return out;
}

// «speaking to Jimmy V3» came out «مقابلة مع جيمي في 3» — the letter V spelled «في» reads «in 3» (INCIDENTS #1237).
// A name the source writes as a word + one capital letter with digits (Jimmy V3, Rhyno X2…) keeps its English
// spelling when the Arabic spelled the letter out and left the number beside it.
const LETTER_SPELLINGS: Record<string, string[]> = {
  V: ["في", "فى"], X: ["إكس", "اكس", "أكس"], B: ["بي"], C: ["سي"], D: ["دي"], G: ["جي"], P: ["بي"], T: ["تي"],
  Z: ["زد", "زي"], K: ["كيه", "كاي"], J: ["جيه", "جاي"], M: ["إم", "ام"], N: ["إن", "ان"], R: ["آر", "ار"],
  S: ["إس", "اس"], L: ["إل"], E: ["إي"], F: ["إف", "اف"], H: ["إتش", "اتش"], Q: ["كيو"], Y: ["واي"], W: ["دبليو"],
};
const NOT_A_NAME = new Set(["مع", "في", "عن", "من", "إلى", "على", "لدى", "عبر", "قناة", "برنامج", "بودكاست", "مقابلة"]);
export function fixLetterDigitHandles(text: string, source: string): string {
  let out = String(text || "");
  for (const m of String(source || "").matchAll(/\b([A-Z][A-Za-z]{2,}) ([A-Z])(\d{1,3})\b/g)) {
    const [, word, letter, digits] = m;
    const spells = LETTER_SPELLINGS[letter];
    if (!spells) continue;
    const re = new RegExp(`(^|[^\\u0621-\\u064A])([\\u0621-\\u064A]{3,}) (?:${spells.join("|")})[ -]?${digits}(?![0-9٠-٩])`, "g");
    out = out.replace(re, (all, pre: string, ar: string) => NOT_A_NAME.has(ar) ? all : `${pre}${word} ${letter}${digits}`);
  }
  return out;
}

// A name tag spelled two letters off from a glossary name the story itself uses
// («ليوه روش» as a tag while the body says «ليو راش», INCIDENTS #1247) takes the
// story's spelling. Only a tag that appears nowhere in the story, with the same
// number of words, and only names written in the title/body are candidates.
export function snapTagsToStoryNames(tags: string[], title: string, body: string, glossary: Record<string, string>): string[] {
  const text = `${title}\n${body}`;
  const used = [...new Set(Object.values(glossary))].filter(v => /^[\u0621-\u064A]+( [\u0621-\u064A]+)+$/.test(v) && text.includes(v));
  // «تakanori Ito»: a word half Arabic, half Latin is no tag (INCIDENTS #1978). «وWWE» is a joined «و», not a mix.
  // «كاي la براكستون»: a small Latin piece between two Arabic words is a broken name too (INCIDENTS #2000).
  // «إي دبليو في»: letters of a promotion no one names in the story are an invented tag (Wrestling Open results, INCIDENTS #2034).
  const letters = /^(?:إي|ايه|بي|سي|دي|اف|إف|جي|جيه|اتش|آي|اي|كيه|ال|إل|ام|إم|ان|إن|او|أو|كيو|ار|آر|اس|إس|تي|يو|في|دبليو|اكس|إكس|واي|زد)(?: (?:إي|ايه|بي|سي|دي|اف|إف|جي|جيه|اتش|آي|اي|كيه|ال|إل|ام|إم|ان|إن|او|أو|كيو|ار|آر|اس|إس|تي|يو|في|دبليو|اكس|إكس|واي|زد))+$/;
  tags = tags.filter(tag => !letters.test(String(tag || "").trim()) || text.includes(String(tag).trim()));
  return [...new Set(tags.filter(tag => !/[\u0621-\u064A][a-z]|[A-Za-z][\u0621-\u064A]|[\u0621-\u064A] +[a-z]+ +[\u0621-\u064A]/.test(String(tag || ""))).map(tag => {
    let t = String(tag || "").trim();
    // «وسيما» for CIMA: the joining «و» of the sentence stayed on the tag (INCIDENTS #2028). «ويل أوسبراي» is a name of its own.
    const names = Object.values(glossary);
    if (/^و[\u0621-\u064A]{3,}/.test(t) && !names.includes(t) && names.includes(t.slice(1))) t = t.slice(1);
    if (!/^[\u0621-\u064A]+( [\u0621-\u064A]+)+$/.test(t) || text.includes(t) || used.includes(t) || Object.values(glossary).includes(t)) return t;
    const flat = normalizeArabic(t).replace(/ /g, "");
    let best = "", bestD = 3;
    for (const name of used) {
      if (name.split(" ").length !== t.split(" ").length) continue;
      const d = editDistance(flat, normalizeArabic(name).replace(/ /g, ""));
      if (d > 0 && d < bestD && flat.length >= 5) { best = name; bestD = d; }
    }
    return best || t;
  }))];
}

export function fixNearGlossaryNames(text: string, names: string[]): string {
  let out = String(text || "");
  for (const name of names) {
    const words = String(name || "").split(" ").filter(Boolean);
    // Belts and awards are not people: «بعد خسارته بطولة يونيفرسال» became «خسارته بطل يونيفرسال» because the source also
    // said «Universal Champion», two letters away (Kevin Owens story, INCIDENTS #1979).
    if (/^(?:ال)?(?:بطل|بطلة|بطولة|لقب|جائزة|حقيبة|نزال|مباراة)$/.test(words[0] || "")) continue;
    // A one-word name of 5+ letters written with one letter swapped (\u00AB\u0641\u064A\u0631\u0648\u0633\u00BB for Feroz \u00AB\u0641\u064A\u0631\u0648\u0632\u00BB, INCIDENTS #1156):
    // only a whole word of the same length (or with a leading \u00AB\u0648\u00BB), exactly one letter different, takes the glossary spelling.
    if (words.length === 1 && /^[\u0621-\u064A]{5,}$/.test(name) && !out.includes(name)) {
      out = out.replace(/(?<![\u0621-\u064A])(\u0648?)([\u0621-\u064A]+)(?![\u0621-\u064A])/g, (all, pre: string, w: string) => {
        // One long vowel (\u0627/\u0648/\u064A) left out: \u00AB\u0647\u064A\u0627\u0646\u00BB for Hyan \u00AB\u0647\u0627\u064A\u0627\u0646\u00BB (Full Gear Tailgate Brawl, INCIDENTS #1315).
        if (w.length === name.length - 1 && w.length >= 4) {
          for (let k = 1; k < name.length - 1; k++) if ("\u0627\u0648\u064A".includes(name[k]) && name.slice(0, k) + name.slice(k + 1) === w) return pre + name;
          return all;
        }
        // A misspelled name keeps its first letter; another first letter is another word («حريتي» is not «بريتي», INCIDENTS #2029).
        if (w.length !== name.length || normalizeArabic(w)[0] !== normalizeArabic(name)[0]) return all;
        let diff = 0;
        for (let k = 0; k < w.length; k++) if (w[k] !== name[k]) diff++;
        return diff === 1 ? pre + name : all;
      });
      continue;
    }
    // A short one-word name with the English «g» written the other way («داجا» for Daga «داغا»): the same letters, only ج/غ swapped (INCIDENTS #2031).
    if (words.length === 1 && /^[\u0621-\u064A]{4}$/.test(name) && /[جغ]/.test(name) && !out.includes(name)) {
      const other = name.replace(/[جغ]/g, c => (c === "ج" ? "غ" : "ج"));
      out = out.replace(new RegExp(`(?<![\u0621-\u064A])([وبلفك]?)${other}(?![\u0621-\u064A])`, "g"), `$1${name}`);
      continue;
    }
    if (words.length < 2 || !words.every(w => /^[\u0621-\u064A]+$/.test(w)) || out.includes(name)) continue;
    const flat = normalizeArabic(name).replace(/ /g, "");
    const limit = flat.length >= 10 ? 2 : 1;
    const tokens = [...out.matchAll(/[\u0621-\u064A]+/g)];
    const hits: [number, number][] = [];
    for (let i = 0; i + words.length <= tokens.length; i++) {
      const run = tokens.slice(i, i + words.length);
      if (run.some((t, k) => k > 0 && out.slice(run[k - 1].index! + run[k - 1][0].length, t.index) !== " ")) continue;
      // «وكارلي برايفر» for «كارلي برافو» (ROH TV 12 Nov, INCIDENTS #1272): a one-letter prefix (و/ب/ل/ف/ك) joined to
      // the first word is not part of the name — it is kept and the rest is compared.
      const pre = run[0][0] !== words[0] && run[0][0].length > words[0].length && /^[وبلفك]/.test(run[0][0]) && run[0][0].slice(1) === words[0] ? run[0][0][0]
        // «وديويوس كاس» for «ديفيوس كاس» (GCW results, INCIDENTS #1703): the joined «و» counted as a second wrong letter.
        // Only when the rest of the name is written exactly and the first word keeps its first letter.
        : run[0][0][0] === "و" && words[0][0] !== "و" && run[0][0][1] === words[0][0] && run.slice(1).every((t, k) => t[0] === words[k + 1]) ? "و" : "";
      const word0 = (t: RegExpMatchArray, k: number) => k === 0 && pre ? t[0].slice(1) : t[0];
      const got = normalizeArabic(run.map((t, k) => word0(t, k)).join(""));
      const d = editDistance(got, flat);
      // «وآيفري ستيلز» for «إيفري ستايلز» (TNA Destination X, INCIDENTS #1336): no word written exactly, but the same
      // consonants word by word and at most two letters off still is the source's name.
      const wordSkeletons = run.every((t, k) => normalizeArabic(word0(t, k))[0] === normalizeArabic(words[k])[0] && vowelSkeleton(normalizeArabic(word0(t, k))) === vowelSkeleton(normalizeArabic(words[k])));
      if (!run.some((t, k) => word0(t, k) === words[k]) && !(wordSkeletons && d > 0 && d <= 2)) continue;
      // Long vowels written another way («لايلا ديجز» for «ليلى ديجز», INCIDENTS #1146): same consonants, up to 3 vowel letters off.
      const sameSkeleton = d > 0 && d <= 3 && vowelSkeleton(got) === vowelSkeleton(flat);
      if ((d > 0 && d <= limit) || sameSkeleton) { hits.push([run[0].index! + pre.length, run[run.length - 1].index! + run[run.length - 1][0].length]); i += words.length - 1; }
    }
    for (const [from, to] of hits.reverse()) out = out.slice(0, from) + name + out.slice(to);
  }
  return out;
}

/**
 * «تري مونتانا» for Trey Miguel (TNA Destination X story, INCIDENTS #1336): the story kept the source person's first
 * name (same consonants as the glossary «تراي») but glued on the surname of another glossary wrestler (Cruz Montana)
 * whom the source never names. `names` are the glossary Arabic names of source people missing from the story;
 * every such «<first> <borrowed surname>» pair becomes the source's name. Only when exactly one wanted name fits.
 */
export function fixSwappedSurnames(text: string, names: string[], source: string): string {
  let out = String(text || "");
  const src = String(source || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let gl: Record<string, string> = {};
  try { gl = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8")); } catch { return out; }
  const knownAr = new Set(Object.values(gl));
  // Arabic surname → its English surnames; a surname counts as borrowed only when none of them is in the source
  const surnames = new Map<string, string[]>();
  for (const [en, ar] of Object.entries(gl)) {
    const p = en.split(/\s+/), a = String(ar).split(/\s+/);
    if (p.length === 2 && a.length === 2 && /^[ء-ي]{4,}$/.test(a[1])) surnames.set(a[1], [...(surnames.get(a[1]) || []), p[1]]);
  }
  const borrowed = (w: string) => {
    const ens = surnames.get(w);
    return !!ens && !ens.some(e => src.includes(e.toLowerCase().slice(0, Math.max(4, e.length - 2))));
  };
  const sk = (w: string) => vowelSkeleton(normalizeArabic(w));
  const wanted = names.map(n => String(n || "").split(" ")).filter(w => w.length === 2 && w.every(x => /^[ء-ي]+$/.test(x)) && sk(w[0]).length >= 2);
  out = out.replace(/(?<![ء-ي])([وبلفك]?)([ء-ي]{2,}) ([ء-ي]{4,})(?![ء-ي])/g, (all, pre: string, first: string, last: string) => {
    if (knownAr.has(`${pre}${first} ${last}`) || knownAr.has(`${first} ${last}`) || !borrowed(last)) return all;
    const fits = wanted.filter(([f, l]) => l !== last && (sk(f) === sk(first) || (pre && sk(f) === sk(pre + first))));
    if (fits.length !== 1) return all;
    const [f, l] = fits[0];
    return (sk(f) === sk(first) ? pre : "") + `${f} ${l}`;
  });
  return out;
}

/**
 * «كان من المخطط إقامة ثلاثة نزالات» for the source's «Two Three-Way Matches» (World X Cup, TNA Destination X,
 * INCIDENTS #1336): «three-way» is the kind of match (ثلاثي), not how many. Returns the Arabic phrase, or "".
 */
export function threeWayAsCount(text: string, source: string): string {
  const src = String(source || "");
  if (!/\bthree[-\s]way\b/i.test(src) || /\b(?:three|3)\s+(?:matches|bouts|fights)\b/i.test(src)) return "";
  const m = String(text || "").match(/(?<![ء-ي])ثلاث(?:ة)?\s+(?:نزالات|مواجهات|مباريات)(?![ء-ي])/);
  return m ? m[0] : "";
}

/** The Arabic headline calls a «نزال» what the English edition (written in the same Gemini request from the same
 *  source) calls a segment: «تفاصيل وموعد نزال غير معلن… عرض WWE RAW الليلة» over a Cody Rhodes / Rey Mysterio
 *  segment — the source's URL said «unadvertised-match» (INCIDENTS #1184). Returns a message, or null. */
export function titleSegmentAsMatch(arTitle: string, enTitle: string | undefined | null): string | null {
  if (!enTitle || !arTitle) return null;
  const enSegment = /\bsegments?\b/i.test(enTitle) && !/\b(?:match|matches|bout|fight)\b/i.test(enTitle);
  const arMatch = /(?<![ء-ي])[وفبل]?(?:ال)?(?:نزال|نزالات|مواجهة|مباراة)(?![ء-ي])/.test(arTitle) && !/فقر(?:ة|ات)/.test(arTitle);
  return enSegment && arMatch ? "العنوان العربي بيقول «نزال» والنسخة الإنجليزي بتقول segment (فقرة) — اكتب «فقرة» في العنوان" : null;
}

/** The Arabic headline ties two claims with «بسبب/لأن» while the source title lists them as separate facts
 *  («…No Reason For A Wrestler To Sign With MLW, They Also Have A Clause That Says You Can't Wrestle For GCW» headlined
 *  «لا يوجد سبب… للتوقيع مع اتحاد MLW بسبب بند يمنعهم…» — INCIDENTS #1192). Returns a message, or null. */
export function titleCauseNotInSource(arTitle: string, sourceTitle: string | undefined | null): string | null {
  if (!arTitle || !sourceTitle) return null;
  const arCause = /(?<![ء-ي])(?:بسبب|لأن|لأنه|لأنها|نظرا\s+ل)(?![ء-ي])/.test(arTitle);
  const srcAlso = /(?:[,;:]\s*(?:and\s+)?(?:they|he|she|it|we|i)?\s*also\b|\bthey\s+also\b|\bplus\b)/i.test(sourceTitle);
  const srcCause = /\b(?:because|due\s+to|over|as\s+a\s+result|after|amid|following|thanks\s+to|caus\w*|since)\b/i.test(sourceTitle);
  return arCause && srcAlso && !srcCause
    ? "العنوان ربط معلومتين بـ«بسبب/لأن» والمصدر بيقول إنهم معلومتين منفصلتين (also) — افصلهم بـ«،» أو «و»"
    : null;
}

/**
 * A quote in the English headline that is not the source's words: «Explains Why He Feels 'Weird'» became
 * «Why He Feels 'I'm Weird'» (Ethan Page, INCIDENTS #1214). Every '…' / "…" / “…” phrase of the English title must be
 * found in the source title or text (case and curly quotes ignored). Returns the quotes to block on.
 */
export function quotedTitleNotInSource(enTitle: string, source: string): string[] {
  const norm = (s: string) => String(s || "").replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").toLowerCase();
  const title = norm(enTitle);
  const src = norm(source);
  const found: string[] = [];
  // a quote opens after a space or the start and closes before a space, punctuation or the end (so «He's» is no quote)
  for (const m of title.matchAll(/(?:^|[\s(])(['"])(\S.{0,78}?\S)\1(?=$|[\s,.:;!?)])/g)) {
    const q = m[2].trim().replace(/[,.:;!?]+$/, "");
    if (q && !src.includes(q)) found.push(q);
  }
  return found;
}

// «فريق بوم آند دوم (Boom & Doom) قد حققوا الفوز» went live (INCIDENTS #1276): the no-dual rule pushes Gemini to a
// plural verb, but «فريق <name>» is one subject — the verb right after it is singular. «أعضاء فريق X فازوا» and a
// subject joined by «و/مع» («فريق X وزميلهم فازوا») keep the plural.
// «ومقارنة بعرض يوم 4 نوفمبر 2026، والتي سجلت 552 ألف مشاهد» went live (INCIDENTS #1278): «عرض» is masculine, so the
// relative pronoun and its verb are «الذي سجل». Only a bare «عرض <English name> (date)» right before «والتي» is fixed:
// «أحداث/نسخة/حلقة/فقرة عرض X، والتي» refer to the feminine or plural word and stay.
export function showRelativeMasculine(text: string): string {
  if (!text) return text;
  return text.replace(
    /(?<![ء-ي])(?<!(?:أحداث|نسخة|حلقة|فقرة|ليلة|سهرة|نسخ|حلقات|بطاقة|قائمة)\s)((?:ب|ل)?عرض(?:\s+[A-Za-z][A-Za-z0-9.&'’ -]{0,30}?)?(?:\s+\([^)\n]{0,30}\))?(?:\s+يوم\s+\d{1,2}\s+[ء-ي]+(?:\s+\d{4})?)?)\s*،?\s+والتي\s+(سجل|حقق|استقطب|شهد|جذب|جمع|حصد)ت(?![ء-ي])/g,
    "$1، الذي $2");
}

export function teamVerbSingular(text: string): string {
  if (!text) return text;
  return text.replace(
    /(?<![ء-ي])(?<!(?:أعضاء|أفراد|عناصر|نجوم|مصارعو|مصارعي|لاعبو|لاعبي)\s)(فريق\s+(?:(?!\s(?:و|مع|من|إلى|على|في|بعد|عندما|حين)[ء-ي]*\s)[^.،؛:\n]){2,45}?\s+(?:قد\s+)?)(حقق|نجح|فاز|تمكن|خسر|توج|تغلب|انتصر)وا(?![ء-ي])/g,
    "$1$2");
}

/**
 * A show dated by the embedded tweet's sign-off instead of the show's own day. AEW Full Gear was on Saturday 14
 * November (US time); Tony Khan's tweet is signed «— Tony Khan (@TonyKhan) November 15, 2026» (UTC), and both the
 * Arabic and the English story of the Kasper Brothers said «Full Gear … on November 15» (INCIDENTS #1317).
 * Returns the article's date phrase when that day/month appears in the source only inside tweet sign-offs, and the
 * article ties it to a show («عرض … يوم 15 نوفمبر», «at … on November 15», «the November 15 episode»), and that day is
 * today in UTC while it is still the day before in the US; else null.
 */
const QA_EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const QA_AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export function tweetDateAsShowDate(text: string, sourceText: string, now = new Date()): string | null {
  const src = String(sourceText || "");
  // only while the UTC day is already the next one in the US (00:00–08:00 UTC): a sign-off date is then a day ahead
  const et = new Date(now.getTime() - 5 * 3600_000);
  if (et.getUTCDate() === now.getUTCDate()) return null;
  const utcToday = `${now.getUTCMonth()}-${now.getUTCDate()}`;
  const signoff = new RegExp(`\\(@\\w+\\)\\s+(${QA_EN_MONTHS.join("|")})\\s+(\\d{1,2}),\\s+\\d{4}`, "g");
  const tweetDays = new Set([...src.matchAll(signoff)].map(m => `${QA_EN_MONTHS.indexOf(m[1])}-${+m[2]}`));
  if (!tweetDays.size) return null;
  const rest = src.replace(signoff, " ");
  const said = new Set([...rest.matchAll(new RegExp(`\\b(${QA_EN_MONTHS.join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "g"))].map(m => `${QA_EN_MONTHS.indexOf(m[1])}-${+m[2]}`));
  for (const m of rest.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/g)) said.add(`${+m[1] - 1}-${+m[2]}`);
  const bad = (k: string) => k === utcToday && tweetDays.has(k) && !said.has(k);
  const t = String(text || "");
  const ar = new RegExp(`عرض[^\\n.]{0,80}?(?:يوم|بتاريخ|في)\\s+(\\d{1,2})\\s+(${QA_AR_MONTHS.join("|")})`, "g");
  for (const m of t.matchAll(ar)) if (bad(`${QA_AR_MONTHS.indexOf(m[2])}-${+m[1]}`)) return m[0].slice(-40);
  const en = new RegExp(`(?:\\b(?:at|during)\\s+(?:the\\s+)?[A-Z][^\\n.]{0,60}?\\s+on\\s+(?:[A-Z][a-z]+day,\\s+)?|\\bthe\\s+)(${QA_EN_MONTHS.join("|")})\\s+(\\d{1,2})\\b`, "g");
  for (const m of t.matchAll(en)) if (bad(`${QA_EN_MONTHS.indexOf(m[1])}-${+m[2]}`)) return m[0].slice(-40);
  return null;
}

const NEW_CHAMP_COUNT: Record<string, number> = { "اثنين": 2, "اثنان": 2, "ثلاثة": 3, "أربعة": 4, "اربعة": 4, "خمسة": 5, "ستة": 6, "سبعة": 7, "ثمانية": 8 };
/** Title «تتويج N أبطال جدد» against the number of result paragraphs that crown a new champion
 * («وانتزاعه للبطولة»، «وتتويجها ببطولة»، «وانتزاعهم لألقاب»). Null when the title names no count or they agree. */
export function newChampionsCountMismatch(title: string, body: string): { title: number; body: number; phrase: string } | null {
  const m = /(اثنين|اثنان|ثلاثة|أربعة|اربعة|خمسة|ستة|سبعة|ثمانية)\s+أبطال\s+جدد/.exec(title || "");
  if (!m) return null;
  const want = NEW_CHAMP_COUNT[m[1]];
  const paras = String(body || "").split(/\n\s*\n/);
  const got = paras.filter(p => /(?:انتزاع|تتويج)(?:ه|ها|هم|هما)\s+(?:للبطولة|للقب|باللقب|بالبطولة|ببطولة|بلقب|لألقاب|بألقاب|لحزام|بحزام)/.test(p)).length;
  if (got < 2 || got === want) return null;
  return { title: want, body: got, phrase: m[0] };
}
