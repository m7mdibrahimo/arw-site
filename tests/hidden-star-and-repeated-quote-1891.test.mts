// INCIDENTS #1891: «نجم WWE RAW هذا», a quote told twice, a belief as a fact, «البطل العالمي» for «Global Hero», «شانون موري».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, believesNotConfirms, checkArticle, dropRepeatedArabicQuote, globalHeroNotChampion } from "../scripts/news-qa.ts";

const fix = (s: string) => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
const vague = (t: string) => checkArticle(t, "جو هندري يواجه إيثان بايج.", ["WWE"]).some((i) => i.code === "vague_title_subject");

test("a headline names the star", () => {
  assert.ok(vague("تومي دريمر: نجم WWE RAW هذا يحتاج إلى دفعة قوية"));
  assert.ok(!vague("تومي دريمر: جو هندري يحتاج إلى دفعة قوية في WWE RAW"));
  assert.ok(!vague("نجم WWE جو هندري يواجه إيثان بايج هذا الأسبوع"));
});

test("a quote already in the text is not repeated as a block", () => {
  const said = "جو هندري يحتاج إلى دفعة قوية. أنا أؤمن بقدرات جو هندري";
  assert.equal(dropRepeatedArabicQuote(`قال دريمر: "${said}".\n\n> "${said}."\n\nوأضاف.`), `قال دريمر: "${said}".\n\nوأضاف.`);
  const once = `قال دريمر:\n\n> "${said}."\n\nوأضاف.`;
  assert.equal(dropRepeatedArabicQuote(once), once);
});

test("a belief is not a confirmation", () => {
  const ar = "أكد الأسطورة جي بي إل أن مات هاردي وجيف هاردي سينهون مسيرتهم في WWE.";
  assert.equal(believesNotConfirms(ar, "JBL Believes Matt & Jeff Hardy Will End Their Careers In WWE"), ar.replace("أكد", "توقع"));
  assert.equal(believesNotConfirms(ar, "JBL Confirms The Hardys Will Retire In WWE"), ar);
});

test("«Global Hero» is Joe Hendry, not a world champion; Shannon Moore; Perth", () => {
  assert.equal(globalHeroNotChampion('الفرصة التي يحتاجها "البطل العالمي" حاليا', 'the boost that the "Global Hero" needs'), "الفرصة التي يحتاجها جو هندري حاليا");
  assert.equal(globalHeroNotChampion("لست البطل العالمي", "I am not the world champion"), "لست البطل العالمي");
  assert.equal(fix("أشاد بيج كاس بشانون موري في عرض Wrestlepalooza: بيرث"), "أشاد بيج كاس بشانون مور في عرض Wrestlepalooza: Perth");
});
