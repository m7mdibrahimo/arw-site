// INCIDENTS #2006 — «في بطولة King of الكيج» reached the site; «يتوقع أن يتحرك لضمه» and «القيم الكبيرة لموهبتها» said nothing.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, halfArabicEnglishName } from "../scripts/news-qa";
import { applyProofEdits, lessonsForSource } from "../scripts/editorial";

const source = "Former UFC and King of the Cage referee Larry Landless passed away at the age of 62 after a long battle with cancer. He was the referee for Takanori Gomi vs. BJ Penn at King of the Cage. He last refereed in 2019.";

test("an English name with its last word in Arabic is written whole, as the source has it", () => {
  assert.equal(halfArabicEnglishName("بي جي بين في بطولة King of الكيج، وكان آخر ظهور", source), "بي جي بين في بطولة King of the Cage، وكان آخر ظهور");
  assert.equal(halfArabicEnglishName("في King of the كيج عام 2019", source), "في King of the Cage عام 2019");
});

test("anything the source does not settle stays", () => {
  for (const ok of ["في بطولة King of the Cage وكان آخر ظهور", "عرض WWE RAW في الرياض", "لقب King of the Ring هذا العام"]) assert.equal(halfArabicEnglishName(ok, source), ok);
  assert.equal(halfArabicEnglishName("في King of الكيج", "He won it in 2019."), "في King of الكيج");
  assert.equal(halfArabicEnglishName("في King of الكيج", "King of the Cage and King of the Ring"), "في King of الكيج");
});

test("the federation is expected to move, it does not expect itself to", () => {
  assert.equal(applyCorrections("فإن اتحاد WWE يتوقع أن يتحرك لضمه رسميا"), "فإن من المتوقع أن يتحرك WWE لضمه رسميا");
  assert.equal(applyCorrections("قال إن اتحاد WWE يتوقع أن يعود النجم"), "قال إن اتحاد WWE يتوقع أن يعود النجم");
  assert.equal(applyCorrections("لتجديد عقدها، نظرا للقيم الكبيرة لموهبتها التي تحظى بتقدير كبير"), "لتجديد عقدها، لأن موهبتها تحظى بتقدير كبير");
});

test("the illness is named, and both bots know", () => {
  assert.match(lessonsForSource(source), /مرض السرطان/);
  assert.match(fs.readFileSync("scripts/fightful-watcher.ts", "utf-8"), /body: halfArabicEnglishName\(/);
  assert.match(fs.readFileSync("scripts/second-look.ts", "utf-8"), /halfArabicEnglishName\(/);
});

test("a sentence the source never says goes out whole, a piece of one never does", () => {
  const invented = "ويبدو كازوتشيكا أوكادا مستقرا تماما في تجربته الحالية مع AEW، وهو ما يجعل مسؤولي WWE يستبعدون فكرة الدخول في مفاوضات جادة لضمه في الوقت الحالي.";
  const body = `تشير التوقعات إلى بقاء كازوتشيكا أوكادا في AEW.\n\n${invented}`;
  const cut = (find: string) => applyProofEdits({ title: "عنوان", body, tags: [] }, [{ field: "body", find, replace: "", reason: "مش في المصدر" }], "Okada is widely expected to stay in AEW.", true);
  assert.equal(cut(invented).article.body.trim(), "تشير التوقعات إلى بقاء كازوتشيكا أوكادا في AEW.");
  assert.equal(cut("وهو ما يجعل مسؤولي WWE يستبعدون فكرة الدخول في مفاوضات جادة لضمه في الوقت الحالي.").applied.length, 0);
  assert.equal(cut("تشير التوقعات إلى بقاء كازوتشيكا أوكادا في AEW.").applied.length, 0);
});
