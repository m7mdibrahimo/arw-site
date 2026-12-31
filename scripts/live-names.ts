// ── The boxers' names in Arabic, for «بث مباشر» (INCIDENTS #2007) ──────────────
// The live section finds the boxing cards by itself (worker/src/live.ts, boxingCards) and says on /live/status which boxers it
// has no Arabic name for. This writes them to editorial/live-names.json, which the section reads: «عرض ديفين هاني ضد ليام بارو».
// Until a card's two names are there it is «عرض ملاكمة», with the boxers' names on its English line. The site's own glossary
// comes first; the free model writes the rest, and a second question reads them again. Run by the news bot every round.
import fs from "fs";
import path from "path";

export interface Tools { ask: (prompt: string) => Promise<string | null>; wanted?: () => Promise<string[]> }
const STATUS = "https://arw-site-bot.m7mdibrahimpc.workers.dev/live/status";
const FILE = () => path.join(process.cwd(), "editorial", "live-names.json");
const GLOSSARY = () => path.join(process.cwd(), "scripts", "wrestler-names.json");
const readJson = (f: string): any => { try { return JSON.parse(fs.readFileSync(f, "utf-8")); } catch { return {}; } };

async function wantedNames(): Promise<string[]> {
  const r = await fetch(STATUS, { signal: AbortSignal.timeout(15000) });
  const j: any = r.ok ? await r.json() : null;
  return Array.isArray(j?.fights?.names) ? j.fights.names.map(String) : [];
}
/** An Arabic name and nothing else: plain letters, no vowel marks, about as many words as the English one */
export function goodName(en: string, ar: unknown): string | null {
  const a = String(ar ?? "").replace(/[\u064b-\u0652\u0640]/g, "").replace(/\s+/g, " ").trim();
  const n = en.trim().split(/[\s-]+/).length, k = a.split(" ").length;
  return /^[\u0621-\u064a]{2,}(?: [\u0621-\u064a]+)*$/.test(a) && k <= n + 1 && k >= Math.max(1, n - 1) && !/(?:^| )ضد(?: |$)/.test(a) ? a : null;
}
const parse = (raw: string | null): Record<string, unknown> => { try { const j = JSON.parse(String(raw || "").replace(/^[^{]*/, "").replace(/[^}]*$/, "")); return j && typeof j.names === "object" && j.names ? j.names : {}; } catch { return {}; } };

export async function liveNames(tools: Tools): Promise<{ wanted: number; written: string[] }> {
  const file = readJson(FILE()), names: Record<string, string> = file.names || {};
  // names come from a public page: only what looks like a name goes on
  const wanted = (await (tools.wanted || wantedNames)()).filter((n) => !names[n] && /^[\p{L}][\p{L}'’. -]{2,48}$/u.test(n)).slice(0, 20);
  if (!wanted.length) return { wanted: 0, written: [] };
  const glossary = readJson(GLOSSARY()), written: string[] = [];
  const keep = (n: string, ar: unknown) => { const a = goodName(n, ar); if (a) { names[n] = a; written.push(n); } };
  for (const n of wanted) keep(n, glossary[n]);
  const left = wanted.filter((n) => !names[n]);
  if (left.length) {
    const rules = `- انقل نطق الاسم الحقيقي زي ما المواقع الرياضية العربية بتكتبه، حسب بلد الملاكم (Dmitry Bivol = ديمتري بيفول، Canelo Alvarez = كانيلو ألفاريز، Tyson Fury = تايسون فيوري، Jake Paul = جيك بول، Devin Haney = ديفين هاني).
- الاسم كامل بنفس عدد كلماته، و«Jr» = جونيور. حروف عربية بس، من غير تشكيل ومن غير حروف زي ڤ أو چ أو پ.
- ممنوع تترجم معنى الاسم.`;
    const first = parse(await tools.ask(`اكتب أسماء الملاكمين دي بالعربي لموقع رياضي.\n${rules}\n\nالأسماء:\n${left.map((n) => `- ${n}`).join("\n")}\n\nأعد JSON فقط: {"names":{"الاسم الإنجليزي بالحرف":"الاسم العربي"}}`));
    const draft = Object.fromEntries(left.map((n) => [n, goodName(n, first[n])] as const).filter(([, a]) => a));
    if (Object.keys(draft).length) {
      const second = parse(await tools.ask(`راجع كتابة أسماء الملاكمين دي بالعربي، وصلّح اللي نطقه غلط أو ناقص كلمة، وسيب الصح زي ما هو.\n${rules}\n\n${JSON.stringify(draft)}\n\nأعد JSON فقط بكل الأسماء: {"names":{"الاسم الإنجليزي بالحرف":"الاسم العربي"}}`));
      for (const n of Object.keys(draft)) keep(n, second[n]);   // a name the second reading didn't answer waits for the next round
    }
  }
  if (written.length) {
    fs.mkdirSync(path.dirname(FILE()), { recursive: true });
    fs.writeFileSync(FILE(), JSON.stringify({ _comment: "أسماء الملاكمين بالعربي لقسم البث المباشر (scripts/live-names.ts). لو اسم محتاج تعديل عدّله هنا والموقع ياخده لوحده", names: Object.fromEntries(Object.entries(names).sort(([a], [b]) => a.localeCompare(b))) }, null, 1) + "\n", "utf-8");
    console.log(`[LiveNames] ${written.map((n) => `${n} = ${names[n]}`).join("، ")}`);
  }
  return { wanted: wanted.length, written };
}
