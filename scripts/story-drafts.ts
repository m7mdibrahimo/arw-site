import fs from "fs";
import path from "path";
import crypto from "crypto";

/**
 * Stories Gemini has written whose copy editor didn't answer. They used to be thrown away: with the day's quota nearly
 * gone, the one request Google let through every few minutes wrote a story, the editor got nothing, and the next run
 * paid to write it again (INCIDENTS #1668). The draft waits here and the next run goes straight to the editor.
 * Under editorial/ on purpose: every «does this push rebuild the site» list already treats that folder as bookkeeping.
 */
const DIR = () => path.join(process.cwd(), "editorial", "drafts");
const USABLE_HOURS = 12; // «الليلة» and «غدا» are written into the text
const KEEP_HOURS = 36;

/** `refused`: written and edited, then stopped by a language check; the copy editor gets one more go at it (INCIDENTS #1671). */
interface Saved<T> { source: string; at: string; link: string; checkedAgainst: string[]; article: T; refused?: boolean }

const hash = (s: string) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);
const fileOf = (link: string) => path.join(DIR(), `${hash(link.replace(/\/+$/, ""))}.json`);

/** `sourceText` = title + text at the source: a page that changed since (live results) is written again. */
export function saveDraft<T>(link: string, sourceText: string, article: T, checkedAgainst: string[] = [], now = Date.now(), refused = false): void {
  if (!link) return;
  try {
    fs.mkdirSync(DIR(), { recursive: true });
    // a draft used again keeps its first date, so it can't outlive USABLE_HOURS
    const at = loadDraft<T>(link, sourceText, now)?.at || new Date(now).toISOString();
    const saved: Saved<T> = { source: hash(sourceText), at, link, checkedAgainst, article, ...(refused ? { refused } : {}) };
    fs.writeFileSync(fileOf(link), JSON.stringify(saved, null, 1) + "\n", "utf-8");
    for (const f of fs.readdirSync(DIR())) {
      const p = path.join(DIR(), f);
      let written = 0;
      try { written = Date.parse(JSON.parse(fs.readFileSync(p, "utf-8")).at) || 0; } catch { /* broken: removed */ }
      if (now - written > KEEP_HOURS * 3600_000) fs.rmSync(p, { force: true });
    }
  } catch (e: any) { console.warn("[Drafts] not saved:", e?.message || e); }
}

export function loadDraft<T>(link: string, sourceText: string, now = Date.now()): Saved<T> | null {
  try {
    const saved: Saved<T> = JSON.parse(fs.readFileSync(fileOf(link), "utf-8"));
    if (saved.source !== hash(sourceText) || !(now - Date.parse(saved.at) <= USABLE_HOURS * 3600_000)) return null;
    return { ...saved, checkedAgainst: saved.checkedAgainst || [] };
  } catch { return null; }
}

export function dropDraft(link: string): void {
  if (link) fs.rmSync(fileOf(link), { force: true });
}
