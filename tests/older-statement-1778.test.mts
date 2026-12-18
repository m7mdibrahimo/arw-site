import { test } from "node:test";
import assert from "node:assert/strict";
import { findDuplicateCandidates } from "../scripts/editorial.ts";
import { nameTheProgramme, applyCorrections } from "../scripts/news-qa.ts";

const now = Date.parse("2026-12-18T15:50:00Z");
const draft = { title: "توني خان يتحدث عن إمكانية خوض ميك فولي نزالا في اتحاد AEW", body: "نص الخبر الجديد", tags: ["AEW", "توني خان", "ميك فولي"] };
const old = (title: string, hours: number) => ({ file: title, title, body: "نص آخر تماما", tags: ["AEW", "توني خان", "ميك فولي"], date: now - hours * 3600_000 }) as any;

// INCIDENTS #1778
test("the same interview told again 68 hours later reaches the same-story check", () => {
  const first = old("توني خان يكشف ما يمنع ميك فولي من خوض نزال أخير في AEW", 68);
  assert.deepEqual(findDuplicateCandidates(draft, [first], now).map((n) => n.file), [first.file]);
  assert.equal(findDuplicateCandidates(draft, [old("توني خان يكشف موعد عرض AEW القادم", 68)], now).length, 0, "one shared name is not enough");
  assert.equal(findDuplicateCandidates(draft, [old(first.title, 200)], now).length, 0, "older than a week");
});

test("the programme the source names is named", () => {
  const src = "During an interview on The Ariel Helwani Show, Tony Khan was asked about Foley.";
  assert.equal(nameTheProgramme("تحدث توني خان في مقابلة صحفية عن إمكانية خوض النزال.", src), "تحدث توني خان في برنامج The Ariel Helwani Show عن إمكانية خوض النزال.");
  assert.equal(nameTheProgramme("قال في مقابلة صحفية، إنه بخير.", "Speaking with Fightful Radio, he said."), "قال في مقابلة صحفية، إنه بخير.");
  assert.equal(nameTheProgramme("قال في مقابلة صحفية، إنه بخير.", "In an interview, he said."), "قال في مقابلة صحفية، إنه بخير.");
});

test("broken and heavy wording is corrected", () => {
  assert.equal(applyCorrections("لا أريد أن أتحمل عبئا ثقيلا عليه."), "لا أريد أن أحمله عبئا ثقيلا.");
  assert.equal(applyCorrections("أي منافس يرغب في انتزاع لقبه سيضطر لانتزاعه بقوة."), "أي منافس يريد لقبه سيضطر إلى أخذه منه بالقوة.");
  assert.equal(applyCorrections("استخدم قفاز الطاقة المتفجر"), "استخدم قفاز Power Glove المتفجر");
});
