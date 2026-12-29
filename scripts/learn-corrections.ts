// Turns the AI copy editor's recurring fixes into permanent rules.
// Every edit the editor makes is logged to editorial/proofread-log.jsonl. When the
// same short Arabic correction (a misspelled name or term) has been made in 3+
// different articles, it is promoted into editorial/corrections.json — from then
// on it is fixed deterministically AND shown to Gemini as a spelling never to use,
// so the mistake stops being generated at all.
//   npx tsx scripts/learn-corrections.ts [--dry-run] [--min 3]
import fs from "fs";
import path from "path";
import { checkArticle } from "./news-qa";

/** A rule whose «right» side is itself a banned dual form (لصالحهما، كلاهما…) must never be learned (INCIDENTS #473). */
export function rightIsDual(right: string): boolean {
  return checkArticle("عنوان تجريبي للخبر", right).some(i => i.code === "dual_form" || i.code === "dual_noun");
}


/** How many times a word is written in the published Arabic news. A word used correctly dozens of times («رسميا») is never a spelling mistake (INCIDENTS #789). */
export function usesInPublishedNews(word: string): number {
  const dir = path.join(process.cwd(), "content", "news");
  if (!fs.existsSync(dir)) return 0;
  const re = new RegExp(`(?<![ء-ي])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![ء-ي])`, "g");
  let n = 0;
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".md")) n += (fs.readFileSync(path.join(dir, f), "utf-8").match(re) || []).length;
  return n;
}
const COMMON_WORD_USES = 10;

const ARABIC_PHRASE = /^[ء-يـ]+(?: [ء-يـ]+){0,3}$/;
// Grammar words whose "fix" depends on the sentence, never on the word itself.
const CONTEXTUAL = new Set(["في", "من", "على", "إلى", "عن", "أن", "إن", "التي", "الذي", "هذا", "هذه", "كان", "كانت", "قد", "لقد", "و", "أو"]);

export function learnCorrections(minArticles = 3, dryRun = false): { wrong: string; right: string; articles: number }[] {
  const LOG = path.join(process.cwd(), "editorial", "proofread-log.jsonl");
  const CORRECTIONS = path.join(process.cwd(), "editorial", "corrections.json");
  const GLOSSARY = path.join(process.cwd(), "scripts", "wrestler-names.json");
  if (!fs.existsSync(LOG)) return [];
  const data = JSON.parse(fs.readFileSync(CORRECTIONS, "utf-8"));
  const corrections: any[] = data.corrections;
  const canonical = new Set<string>([...corrections.map(c => c.right), ...Object.values(JSON.parse(fs.readFileSync(GLOSSARY, "utf-8"))) as string[]]);
  const known = new Set(corrections.filter(c => !c.regex).map(c => c.wrong));

  const seen = new Map<string, Set<string>>();
  const targets = new Map<string, Set<string>>();
  // The owner's own fixes in the panel (editorial/human-edits.jsonl, INCIDENTS #148) are authoritative:
  // one is enough. They go in first, counted as many articles as the threshold asks for.
  const HUMAN = path.join(process.cwd(), "editorial", "human-edits.jsonl");
  const humanLines = fs.existsSync(HUMAN) ? fs.readFileSync(HUMAN, "utf-8").split("\n") : [];
  for (const line of humanLines) {
    if (!line.trim()) continue;
    let e: any;
    try { e = JSON.parse(line); } catch { continue; }
    const find = String(e.find || "").trim(), replace = String(e.replace || "").trim();
    if (!ARABIC_PHRASE.test(find) || !ARABIC_PHRASE.test(replace) || find === replace) continue;
    if (find.split(" ").some(w => CONTEXTUAL.has(w)) || find.length < 3) continue;
    const key = `${find}\u0000${replace}`;
    if (!seen.has(key)) seen.set(key, new Set());
    for (let k = 0; k < minArticles; k++) seen.get(key)!.add(`owner:${e.file}:${k}`);
    if (!targets.has(find)) targets.set(find, new Set());
    targets.get(find)!.add(replace);
  }
  for (const line of fs.readFileSync(LOG, "utf-8").split("\n")) {
    if (!line.trim()) continue;
    let e: any;
    try { e = JSON.parse(line); } catch { continue; }
    const find = String(e.find || "").trim(), replace = String(e.replace || "").trim();
    if (!ARABIC_PHRASE.test(find) || !ARABIC_PHRASE.test(replace) || find === replace) continue;
    if (find.replace(/[\u064B-\u0652\u0670]/g, "") === replace.replace(/[\u064B-\u0652\u0670]/g, "")) continue; // tanween/diacritics only
    if (find.split(" ").some(w => CONTEXTUAL.has(w)) || find.length < 4) continue;
    const key = `${find}\u0000${replace}`;
    if (!seen.has(key)) seen.set(key, new Set());
    seen.get(key)!.add(String(e.file));
    // The second look (scripts/second-look.ts) found it, a separate question agreed, and the wrong word is written nowhere on the
    // site while the right one is: a misspelling, learned from its first time (INCIDENTS #1945).
    if (e.confirmed === "spelling" && !find.includes(" ") && !replace.includes(" ") && find.length >= 5 && usesInPublishedNews(find) === 0 && usesInPublishedNews(replace) >= 3)
      for (let k = 0; k < minArticles; k++) seen.get(key)!.add(`second-look:${k}`);
    if (!targets.has(find)) targets.set(find, new Set());
    targets.get(find)!.add(replace);
  }

  const learned: { wrong: string; right: string; articles: number }[] = [];
  for (const [key, files] of seen) {
    const [wrong, right] = key.split("\u0000");
    if (files.size < minArticles) continue;
    if (targets.get(wrong)!.size > 1) continue;    // editor isn't consistent about it — not a rule
    if (known.has(wrong) || canonical.has(wrong)) continue; // already handled, or would undo an approved spelling
    if (known.has(right)) continue;                 // would create a correction loop
    if (rightIsDual(right)) continue;               // the site never uses dual forms
    if (!wrong.includes(" ") && usesInPublishedNews(wrong) >= COMMON_WORD_USES) continue; // a word the site writes everywhere is not a mistake: «رسميا»→«رسمي» broke every «أعلن رسميا»
    learned.push({ wrong, right, articles: files.size });
  }
  if (learned.length && !dryRun) {
    for (const l of learned) corrections.push({ wrong: l.wrong, right: l.right, note: `تعلّمها المدقق الآلي من ${l.articles} أخبار أو تعديلات صاحب الموقع` });
    fs.writeFileSync(CORRECTIONS, JSON.stringify(data, null, 1));
  }
  return learned;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const min = Number(args[args.indexOf("--min") + 1]) || 3;
  const learned = learnCorrections(min, args.includes("--dry-run"));
  console.log(learned.length ? learned.map(l => `learned: ${l.wrong} → ${l.right} (${l.articles} articles)`).join("\n") : "Nothing new to learn.");
}
