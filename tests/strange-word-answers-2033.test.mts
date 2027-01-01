// INCIDENTS #2033 — «كنت أتناه» was on the list of unusual words, and the automatic reader still called the story clean.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { applyProofEdits } from "../scripts/editorial.ts";
import { reviewPrompt, wordFindings } from "../scripts/second-look.ts";

const draft = { title: "هورنسواغل يخضع لجراحة", body: "لم أكن نشيطا بالقدر الذي كنت أتناه، لكن لا بأس بذلك.", tags: [] };
const say = (words: unknown[]) => JSON.stringify({ edits: [], words });

test("an unusual word answered «no» becomes a correction the guards accept", () => {
  const f = wordFindings(say([{ word: "نشيطا", ok: "yes", right: "" }, { word: "أتناه", ok: "no", right: "أتمناه" }]), draft, ["نشيطا", "أتناه"]);
  assert.deepEqual(f.map(e => [e.field, e.find, e.replace]), [["body", "كنت أتناه", "كنت أتمناه"]]);
  assert.match(applyProofEdits(draft, f, "as physical as I would've wanted to be", false).article.body, /كنت أتمناه،/);
});

test("a word nobody asked about, another word in its place, or an unreadable answer changes nothing", () => {
  assert.deepEqual(wordFindings(say([{ word: "بذلك", ok: "no", right: "بذالك" }]), draft, ["أتناه"]), []);
  assert.deepEqual(wordFindings(say([{ word: "أتناه", ok: "no", right: "أريده بشدة" }]), draft, ["أتناه"]), []);
  assert.deepEqual(wordFindings(say([{ word: "أتناه", ok: "no", right: "يريده" }]), draft, ["أتناه"]), []);
  assert.deepEqual(wordFindings("no json", draft, ["أتناه"]), []);
  assert.deepEqual(wordFindings(say([{ word: "أتناه", ok: "no", right: "أتمناه" }]), draft, ["أتناه"], [{ field: "body", find: "الذي كنت أتناه", replace: "الذي أردته" }]), []);
});

test("the reader must answer for every word", () => {
  assert.match(reviewPrompt("ع", "ن", { title: "t", text: "x" }, ""), /"words":\[/);
});

test("the slips themselves are corrected before publishing", () => {
  assert.equal(applyCorrections("بالقدر الذي كنت أتناه، لكن"), "بالقدر الذي كنت أتمناه، لكن");
  assert.equal(applyCorrections("القيام بما يفعلوه حاليا"), "القيام بما يفعلونه حاليا");
  assert.equal(applyCorrections("نزال إحسائي"), "نزال إقصائي");
  assert.equal(applyCorrections("في عرض AEW Dynamite ضمن عرض Holiday Bash، حيث"), "في عرض AEW Dynamite Holiday Bash، حيث");
});

test("right sentences stay as they are", () => {
  for (const t of ["هذا ما يدعوه إلى العودة", "قال إن ما يرجوه هو الفوز", "لم يفعلوه من قبل", "هذا ما لم يتوقعوه أبدا"]) assert.equal(applyCorrections(t), t);
});
