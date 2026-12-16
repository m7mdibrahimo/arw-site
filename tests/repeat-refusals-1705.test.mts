import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, checkArticle, mainWrestlerMissing, wrestlerNotInSource } from "../scripts/news-qa.ts";

const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));

test("duals that refused the same stories again and again are fixed, not refused (INCIDENTS #1705)", () => {
  for (const [bad, good] of [
    ["أعلن اتحاد AEW عن إضافة نزالين على بطولتي TNT وTBS في عروض AEW Dynamite وCollision.", "أعلن اتحاد AEW عن إضافة اثنين من النزالات على بطولة TNT وبطولة TBS في عروض AEW Dynamite وCollision."],
    ["وبعد مرور سنتين تماما، وتحديدا في 25 فبراير", "وبعد مرور أربعة وعشرين شهرا تماما، وتحديدا في 25 فبراير"],
    ["خلال السنتين الماضيتين", "خلال الأشهر الأربعة والعشرين الماضية"],
    ["ردت فاكير على المنشور بعبارة \"كلاهما\"، في إشارة إلى فلامر", "ردت فاكير على المنشور بعبارة \"كلهم\"، في إشارة إلى فلامر"],
    ["التقى سينا وتاناهاشي، وكلاهما من النجوم", "التقى سينا وتاناهاشي، وكل منهم من النجوم"],
    ["لم يتواجدا معا داخل حلبة", "لم يتواجدوا معا داخل حلبة"],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => /^dual/.test(i.code)), []);
  }
  assert.match(applyCorrections("خاض نزالين متتاليين"), /نزالين متتاليين/);
});

test("a show name kept in English is not a missing wrestler", () => {
  const src = "NJPW adds title bouts to the Road to Tokyo Dome shows. ".repeat(5);
  assert.deepEqual(mainWrestlerMissing("إضافة نزالات إلى عروض Road to Tokyo Dome", src, names), []);
  assert.deepEqual(mainWrestlerMissing("إضافة نزالات إلى عروض الاتحاد", src, names), ["Tokyo Dome"]);
});

test("«بطولة الوزن الخفيف» is fine when the source says cruiserweight, refused when it doesn't", () => {
  const story = "تلقى دورادو دعوة إلى بطولة الوزن الخفيف. وأقيمت بطولة الوزن الخفيف في 2016.";
  const pad = "Lince Dorado shared an old email from a former executive as motivation for other wrestlers. ".repeat(4);
  assert.ok(!wrestlerNotInSource(story, pad + "He was invited to the Global Cruiserweight Series.", names).includes("AAA Cruiserweight Championship"));
  assert.ok(wrestlerNotInSource(story, pad, names).includes("AAA Cruiserweight Championship"));
});
