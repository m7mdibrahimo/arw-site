import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCorrections, oneSurnameSpelling, ownBeltsInTitle, twoLossesPlain } from "../scripts/news-qa.ts";
import { publishedReportHint, withoutOpenMatches } from "../scripts/fightful-watcher.ts";
import { proofreadPrompt } from "../scripts/editorial.ts";

const names = [...new Set(Object.values(JSON.parse(readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"))) as Set<string>)];
const report = `أقيم العرض في أتلانتا.

**المواجهة الأولى: بطولة AEW TNT**

هزم كايل فليتشر داربي ألين.

🏆 **الفائز:** كايل فليتشر (البطل الجديد)

**المواجهة الثانية: بطولة TBS**

تدافع كوين أميناتا عن بطولة TBS أمام ميجان باين، ولم تصدر نتيجة النزال حتى الآن.

**الحدث الرئيسي (Main Event): بطولة AEW العالمية**

يدافع ام جيه اف عن البطولة. ولم تصدر نتيجة النزال حتى الآن.`;

test("an undecided match of the published report is not handed to the writer of the update (#2038)", () => {
  const out = withoutOpenMatches(report);
  assert.match(out, /أتلانتا[\s\S]*كايل فليتشر \(البطل الجديد\)/);
  assert.doesNotMatch(out, /باين|ام جيه اف|الحدث الرئيسي/);
  assert.doesNotMatch(publishedReportHint(report), /لم تصدر نتيجة/);
  const whole = report.split("\n\n**المواجهة الثانية")[0];
  assert.equal(withoutOpenMatches(whole), whole);
});

test("a lone surname keeps the spelling of the full name, another person's stays (#2038)", () => {
  assert.equal(oneSurnameSpelling("هزم برودي كينج خصمه. وسيطر كينغ على النزال، ورغم محاولات كينغ خسر.", names), "هزم برودي كينج خصمه. وسيطر كينج على النزال، ورغم محاولات كينج خسر.");
  for (const s of ["هزم برودي كينج خصمه إيدي كينغ. وقال كينغ إنه جاهز.", "فاز برودي كينج على كايلون كينغ.", "قال كوفي كينغستون إن كينغ أسطورة."]) assert.equal(oneSurnameSpelling(s, names), s);
});

test("two champions with a belt each defend «ألقابهم», one team «لقبهم» (#2038)", () => {
  const t = "نتائج عرض ROH TV (31 ديسمبر 2026): مينا شيراكاوا ولي موريارتي يدافعون عن لقبهم بنجاح";
  assert.equal(ownBeltsInTitle(t, "🏆 **الفائزة:** مينا شيراكاوا\n\n🏆 **الفائز:** لي موريارتي"), t.replace("لقبهم", "ألقابهم"));
  assert.equal(ownBeltsInTitle(t, "🏆 **الفائزون:** مينا شيراكاوا ولي موريارتي"), t);
});

test("the writer's slips of the round are corrected, and the copy editor knows who asked (#2038)", () => {
  assert.equal(applyCorrections("منذ البداية، حيث تبادل الجميع الضربات القوية"), "منذ البداية، مع تبادل الضربات القوية");
  assert.equal(applyCorrections("أن عرض AEW Revolution ستقام فعاليته في ملعب"), "أن عرض AEW Revolution سيقام في ملعب");
  assert.match(proofreadPrompt({ title: "ع", body: "م", tags: [] }, "t", "s", "", []), /prompting Jericho to question/);
});

test("«two losses» is said without a dual before the name (#2038)", () => {
  assert.equal(twoLossesPlain("انتقد خسارتي جيريكو أمام نيك واين", "Jericho's two losses to Nick Wayne"), "انتقد خسارة جيريكو مرتين أمام نيك واين");
  assert.equal(twoLossesPlain("بعد هزيمتي شافير أمام موني", "suffered two losses against Mone"), "بعد خسارة شافير مرتين أمام موني");
  assert.equal(twoLossesPlain("قال: «خسارتي اليوم أمام موني» مؤلمة", "two losses"), "قال: «خسارتي اليوم أمام موني» مؤلمة");
  assert.equal(twoLossesPlain("خسارتي جيريكو أمام واين", "a loss"), "خسارتي جيريكو أمام واين");
});
