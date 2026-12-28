// INCIDENTS #1927: «حدد فولي كل من داربي ألين» — «كل» is the object, so «كلا من».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«كل من» as the object of the verb becomes «كلا من»", () => {
  const cases: [string, string][] = [
    ["حدد فولي كل من داربي ألين، وام جيه اف، وجون موكسلي", "حدد فولي كلا من داربي ألين، وام جيه اف، وجون موكسلي"],
    ["وهاجمت إم باي إليغانس كل من إيلينا بلاك وهيذر ريكليس", "وهاجمت إم باي إليغانس كلا من إيلينا بلاك وهيذر ريكليس"],
    ["مما يخرج كل من برون بريكر وأوستن ثيوري من حسابات العروض", "مما يخرج كلا من برون بريكر وأوستن ثيوري من حسابات العروض"],
  ];
  for (const [wrong, right] of cases) { assert.equal(applyCorrections(wrong), right); assert.equal(applyCorrections(right), right); }
});

test("a subject, «everyone who» and a genitive stay as they are", () => {
  for (const s of [
    "هاجم فولي كل من يعرف جون سينا وينتقده",
    "حدد الاتحاد موعد نزال كل من بايلي وستيفاني فاكير",
    "سيتواجه كل من داغا وليو راش",
  ]) assert.equal(applyCorrections(s), s);
});
