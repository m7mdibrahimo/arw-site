// INCIDENTS #1945 — the owner: «مش عايزه يفضل معتمد عليك عايزه هو يفهم من نفسه».
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { brokenPieces, repairIsSafe, repairWording } from "../scripts/editorial";
import { BLOCKING_QA_CODES } from "../scripts/news-qa";
import { usableModels } from "../scripts/fightful-watcher";
import { agreed, lessonOf } from "../scripts/second-look";

const root = process.cwd();
/** A little site of its own: the scripts read the story and the editorial files from the folder they run in. */
function inFolder(script: string, setup: (dir: string) => void, env: Record<string, string> = {}): any {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arw-second-look-"));
  try {
    for (const d of ["content/news", "editorial", "scripts"]) fs.mkdirSync(path.join(dir, d), { recursive: true });
    fs.copyFileSync("scripts/wrestler-names.json", path.join(dir, "scripts/wrestler-names.json"));
    fs.writeFileSync(path.join(dir, "editorial/corrections.json"), JSON.stringify({ corrections: [] }));
    setup(dir);
    fs.writeFileSync(path.join(dir, "run.mts"), script.replaceAll("@/", root + "/"));
    const out = execFileSync(path.join(root, "node_modules/.bin/tsx"), ["run.mts"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, GEMINI_API_KEYS: "k1", GEMINI_API_KEY: "k1", GEMINI_MODEL: "", GEMINI_FALLBACK_MODELS: "", ...env } });
    return JSON.parse(out.trim().split("\n").pop()!);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test("a retired main model: the fallbacks write, and it is asked once only", () => {
  const r = inFolder(`
    globalThis.setTimeout = ((fn) => { fn(); return 0; });
    const calls = [];
    globalThis.fetch = async (url) => { const m = String(url).match(/models\\/([^:]+):/)[1]; calls.push(m);
      return m === "gemini-3.5-flash-lite" ? new Response('{"error":{"code":404,"status":"NOT_FOUND"}}', { status: 404 }) : Response.json({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }); };
    const m = await import("@/scripts/fightful-watcher.ts");
    const a = await m.queryGemini("x"), b = await m.queryGemini("y");
    console.log(JSON.stringify({ a, b, calls }));`, () => {});
  assert.deepEqual(r, { a: "ok", b: "ok", calls: ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.6-flash"] });
});

test("every model in the code is retired: Google's own list says which to use; a bad key is still a bad key", () => {
  const r = inFolder(`
    globalThis.setTimeout = ((fn) => { fn(); return 0; });
    const asked = [];
    globalThis.fetch = async (url) => {
      if (/models\\?/.test(String(url))) return Response.json({ models: ["gemini-5-flash", "gemini-5-flash-lite", "gemini-5-pro", "gemini-5-flash-lite-preview", "gemini-5-flash-image"].map(n => ({ name: "models/" + n, supportedGenerationMethods: ["generateContent"] })) });
      const m = String(url).match(/models\\/([^:]+):/)[1]; asked.push(m);
      return m === "gemini-5-flash-lite" ? Response.json({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }) : new Response('{"error":{"code":404}}', { status: 404 }); };
    const m = await import("@/scripts/fightful-watcher.ts");
    console.log(JSON.stringify({ text: await m.queryGemini("x"), last: asked.at(-1), n: asked.length }));`, () => {});
  assert.deepEqual(r, { text: "ok", last: "gemini-5-flash-lite", n: 6 });
  const bad = inFolder(`
    globalThis.setTimeout = ((fn) => { fn(); return 0; });
    let n = 0; globalThis.fetch = async () => { n++; return new Response('{"error":{"code":400,"message":"API key not valid.","status":"INVALID_ARGUMENT"}}', { status: 400 }); };
    const m = await import("@/scripts/fightful-watcher.ts");
    console.log(JSON.stringify({ text: await m.queryGemini("x"), n }));`, () => {});
  assert.deepEqual(bad, { text: null, n: 1 });
  assert.deepEqual(usableModels([{ name: "models/gemini-4-flash", supportedGenerationMethods: ["embedContent"] }]), []);
});

const story = { title: "دراغون لي يواجه كارميلو هايز في عرض WWE RAW", tags: ["WWE"], body: [
  "أعلن اتحاد WWE عن مواجهة جديدة في عرض WWE RAW يوم 4 يناير، وتحدث كودي رودز عن العرض خلال لقاء مع الصحافة وقال إنه ينتظره.",
  "سيخوض دراغون لي وكارميلو هايز المواجهة يوم 4 يناير، وقد ظهرا معا في الحلبة. وينتظر الجمهور هذا العرض."].join("\n\n") };
test("only the refused sentence is rewritten, and only with the same facts", async () => {
  const pieces = brokenPieces(story, BLOCKING_QA_CODES);
  assert.equal(pieces.length, 1);
  assert.match(pieces[0].text, /ظهرا معا/);
  assert.doesNotMatch(pieces[0].text, /ينتظر الجمهور/);
  const good = "سيخوض دراغون لي وكارميلو هايز المواجهة يوم 4 يناير، وقد ظهر النجوم معا في الحلبة.";
  const src = "Dragon Lee and Carmelo Hayes will wrestle on Raw January 4.";
  const ask = (text: string) => async () => JSON.stringify({ fixed: [{ id: 0, text }] });
  const r = await repairWording(story, BLOCKING_QA_CODES, src, ask(good));
  assert.equal(r.repaired.length, 1);
  assert.equal(brokenPieces(r.article, BLOCKING_QA_CODES).length, 0);
  assert.match(r.article.body, /وينتظر الجمهور هذا العرض/);
  for (const bad of [good.replace("4", "5"), good.replace("دراغون لي", "المصارع"), good + " وسيفوز في 2027.", ""])
    assert.equal((await repairWording(story, BLOCKING_QA_CODES, src, ask(bad))).article.body, story.body, bad);
  assert.equal((await repairWording(story, BLOCKING_QA_CODES, src, async () => null)).repaired.length, 0);
  assert.equal(repairIsSafe(pieces[0].text, pieces[0].text, BLOCKING_QA_CODES, src), false);
});

test("a lesson is a phrase that is really in the source, with everyday words, and right by the site's rules", () => {
  const src = "She apologized for the hateful comments made in less than two weeks. Cody Rhodes was there.";
  const e = { field: "body" as const, find: "x", replace: "y", kind: "meaning", en: "hateful comments", wrong: "توابع الكراهية", right: "تعليقات الكراهية" };
  assert.deepEqual(lessonOf(e, src), { en: "hateful comments", wrong: "توابع الكراهية", right: "تعليقات الكراهية" });
  assert.equal(lessonOf({ ...e, en: "Cody Rhodes" }, src), null);
  assert.equal(lessonOf({ ...e, en: "angry comments here" }, src), null);
  assert.equal(lessonOf({ ...e, kind: "spelling" }, src), null);
  assert.equal(lessonOf({ ...e, right: "هما اللذان ظهرا معا" }, src), null);
  assert.deepEqual(agreed('{"verdicts":[{"id":0,"ok":"no"},{"id":1,"ok":"yes"}]}', [e, { ...e, find: "z" }]).map(x => x.find), ["z"]);
  assert.deepEqual(agreed("not json", [e]), []);
});

const file = "20261229100000-story.md";
const md = (extra = "") => `---
title: "كايلا براكستون تنتقد التصريحات الأخيرة"
date: 2026-12-29T10:00:00.000+03:00
published_at: 2026-12-29T07:00:00.000Z
source_id: 1
source_url: "https://example.com/story/"
tags:
  - WWE
image: /content/images/a.jpg
---
نشرت كايلا براكستون تعليقا على منصة إكس، وقالت إنها ترفض توابع الكراهية التي وصلتها بعد التصريحات الأخيرة.

وأكدت أنها ستواصل الحديث عن رأيها بصراحة خلال الفترة المقبلة، وأنها لا تخاف من ردود الفعل على كلامها.${extra}
`;
const lookScript = (judge: string) => `
  const { secondLook, waitingStories } = await import("@/scripts/second-look.ts");
  const { lessonsForSource } = await import("@/scripts/editorial.ts");
  import fs from "fs";
  const now = Date.parse("2026-12-29T09:00:00Z"); let asked = 0;
  const tools = { source: async () => ({ title: "Kayla Braxton responds", text: "She said she rejects the hateful comments she received after the latest remarks. ".repeat(5) }),
    ask: async (p) => { asked++; return p.includes("verdicts") ? ${JSON.stringify(judge)} : JSON.stringify({ edits: [{ field: "body", kind: "meaning", find: "توابع الكراهية", replace: "تعليقات الكراهية", en: "hateful comments", wrong: "توابع الكراهية", right: "تعليقات الكراهية" }] }); } };
  const waiting = waitingStories(now);
  const r = await secondLook(tools, { now });
  const again = await secondLook(tools, { now });
  console.log(JSON.stringify({ waiting, r, again, asked, body: fs.readFileSync("content/news/${file}", "utf8"), hint: lessonsForSource("Fans left hateful comments online"), none: lessonsForSource("Nothing here") }));`;
test("a published story is read against its source once, corrected in place, and the lesson is shown for the next one", () => {
  const r = inFolder(lookScript('{"verdicts":[{"id":0,"ok":"yes"}]}'), d => fs.writeFileSync(path.join(d, "content/news", file), md()));
  assert.deepEqual(r.waiting, [file]);
  assert.deepEqual(r.r, { read: 1, fixed: 1, lessons: 1 });
  assert.deepEqual(r.again, { read: 0, fixed: 0, lessons: 0 });
  assert.equal(r.asked, 2);
  assert.equal(r.body, md().replace("توابع الكراهية", "تعليقات الكراهية"));
  assert.match(r.hint, /hateful comments.*تعليقات الكراهية/);
  assert.equal(r.none, "");
});
test("a correction the second question doesn't agree with changes nothing and teaches nothing", () => {
  const r = inFolder(lookScript('{"verdicts":[{"id":0,"ok":"no"}]}'), d => fs.writeFileSync(path.join(d, "content/news", file), md()));
  assert.deepEqual(r.r, { read: 1, fixed: 0, lessons: 0 });
  assert.equal(r.body, md());
  assert.equal(r.hint, "");
});

test("a misspelling written nowhere else is learned from its first time; a word the site uses is not", () => {
  const run = (find: string) => inFolder(`
    const { learnCorrections } = await import("@/scripts/learn-corrections.ts");
    console.log(JSON.stringify(learnCorrections().map(l => [l.wrong, l.right])));`, d => {
    for (let i = 0; i < 3; i++) fs.writeFileSync(path.join(d, "content/news", `${i}.md`), md("\n\nوكتب المشجعون متسائلين عن السبب، وكان الجمهور متحمسين."));
    fs.writeFileSync(path.join(d, "editorial/proofread-log.jsonl"), JSON.stringify({ file: "a.md", field: "body", find, replace: "متسائلين", confirmed: "spelling" }) + "\n");
  });
  assert.deepEqual(run("متساءلين"), [["متساءلين", "متسائلين"]]);
  assert.deepEqual(run("متحمسين"), []);
});
