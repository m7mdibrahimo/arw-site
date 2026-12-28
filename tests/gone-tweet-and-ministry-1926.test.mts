// INCIDENTS #1926: a locked account's tweet under the story, «سؤدي», «خدمتها المجتمعية» for a ministry, an invented closing line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, dropGoneTweets, ministryIsReligious } from "../scripts/news-qa.ts";

const fan = "https://x.com/fan_19/status/2137341523679182891", star = "https://x.com/itsBayleyWWE/status/2137411548561744041";
const body = `نص الخبر.\n\n${fan}\n\n${star}`;
const locked = "The fan has since switched her Twitter account to private.";

test("a tweet X no longer shows leaves the story, only when the source says so", async () => {
  const status = async (u: string) => (u === fan ? 403 : 200);
  assert.equal(await dropGoneTweets(body, locked, status), `نص الخبر.\n\n${star}`);
  assert.equal(await dropGoneTweets(body, "She posted a new photo.", status), body);
  assert.equal(await dropGoneTweets(body, locked, async () => { throw new Error("timeout"); }), body);
  assert.equal(await dropGoneTweets(body, locked, async () => 500), body);
  assert.equal(await dropGoneTweets(`نص الخبر.\n\n${fan}`, "He deleted the tweet.", async () => 404), "نص الخبر.");
});

test("a ministry is a religious service", () => {
  assert.equal(ministryIsReligious("لصالح خدمتها المجتمعية", "I would donate all my money to my ministry"), "لصالح خدمتها الدينية");
  assert.equal(ministryIsReligious("لصالح خدمتها المجتمعية", "her community service"), "لصالح خدمتها المجتمعية");
});

test("the wording is put right before publishing", () => {
  const cases: [string, string][] = [
    ["عدم الإزالة سؤدي إلى إجراءات قانونية", "عدم الإزالة سيؤدي إلى إجراءات قانونية"],
    ["طرح سؤال جديد", "طرح سؤال جديد"],
    ["المشجعة التي أعلنت علنا عن مصادرة لافتتها", "المشجعة التي أعلنت عن مصادرة لافتتها"],
    ["يظل عائق كبير أمام عودة فولي", "يبقى هناك عائق كبير أمام عودة فولي"],
    ["يبقى تحديد إمكانية إقامة أحد هذه النزالات رهن استجابة جسده", "تتوقف إقامة أحد هذه النزالات على استجابة جسده"],
    ["دون تفسير رسمي، ليواصل المصارع تركيزه على تحقيق طموحاته الكبيرة متجاوزا كل تلك الأحداث.", "دون تفسير رسمي."],
  ];
  for (const [wrong, right] of cases) { assert.equal(applyCorrections(wrong), right); assert.equal(applyCorrections(right), right); }
});
