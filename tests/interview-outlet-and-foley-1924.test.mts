// INCIDENTS #1924: eight stories of one afternoon: a hidden interviewer, a missing «ضد», «المجامرة», «اللعب أمام الجمهور», «WWE's» in Arabic.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, interviewOutletNamed } from "../scripts/news-qa.ts";

test("the outlet that held the interview is named", () => {
  const src = "Speaking with Fightful, Riddle was looking back at some of the people he'd clashed with.";
  const out = interviewOutletNamed("وفي مقابلة صحفية، أوضح ريدل أنه نجح.", src);
  assert.equal(out, "وفي مقابلة مع موقع Fightful، أوضح ريدل أنه نجح.");
  assert.equal(interviewOutletNamed(out, src), out);
});

test("no outlet, two outlets, or one already told: left alone", () => {
  const b = "وفي مقابلة صحفية، أوضح ريدل أنه نجح.";
  assert.equal(interviewOutletNamed(b, "Riddle spoke about Goldberg. H/T Fightful."), b);
  assert.equal(interviewOutletNamed(b, "Speaking with Fightful, he agreed. He spoke to ESPN last year."), b);
  const c = "وفي مقابلة صحفية مع برنامج آخر، أوضح ريدل.";
  assert.equal(interviewOutletNamed(c, "Speaking with Fightful, he agreed."), c);
});

test("the afternoon's wrong forms are repaired before publishing", () => {
  const pairs: [string, string][] = [
    ["ولا يمكنك المجامرة بهذه الطريقة", "ولا يمكنك المخاطرة بهذه الطريقة"],
    ["رفقة إف تي آر واستوكلي هاثاواي", "رفقة إف تي آر وستوكلي هاثاواي"],
    ["بسبب نزاله الشهير ذا أندرتيكر في السعودية", "بسبب نزاله الشهير ضد ذا أندرتيكر في السعودية"],
    ["عن اللعب أمام الجمهور الأسترالي", "عن المصارعة أمام الجمهور الأسترالي"],
    ["بعد عرض WWE's WrestlePalooza في أستراليا", "بعد عرض WrestlePalooza في أستراليا"],
    ["بانك ورولينز خلقا لبعضهم بعد", "بانك ورولينز خلق كل منهم للآخر بعد"],
    ["ليؤكد غياب درو أنه كان لأسباب عائلية", "ليتأكد أن غياب درو كان لأسباب عائلية"],
    ["سبب غياب درو كاسبر في عرض AEW Dynamite", "سبب غياب درو كاسبر عن عرض AEW Dynamite"],
  ];
  for (const [a, b] of pairs) { assert.equal(applyCorrections(a), b); assert.equal(applyCorrections(b), b); }
  assert.equal(applyCorrections("سبب غياب أي تكريم لبرونسون ريد في عرض WWE RAW"), "سبب غياب أي تكريم لبرونسون ريد في عرض WWE RAW");
});
