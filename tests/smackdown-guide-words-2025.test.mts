import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("small grammar slips the second look missed are fixed by themselves (INCIDENTS #2025)", () => {
  for (const [wrong, right] of [
    ["ويمكن للمتابعة مشاهدته عبر شبكة USA Network.", "ويمكن للمتابعين مشاهدته عبر شبكة USA Network."],
    ["وهي تضع أصابعيها في أذنيها.", "وهي تضع أصابعها في أذنيها."],
    ["وهو ما دفعت عدة مصارعات للرد عليه.", "وهو ما دفع عدة مصارعات للرد عليه."],
    ["توقف مسيرة جوردان في الحلبة بسبب الإصابة لم تمنعه من الاستمرار.", "توقف مسيرة جوردان في الحلبة بسبب الإصابة لم يمنعه من الاستمرار."],
    ["عن زميله السابق في فرق الثنائي جيسون جوردان.", "عن شريكه السابق في الفريق جيسون جوردان."],
    ["تأثر بعد رحيل النجم الراحل لوك هاربر.", "تأثر بعد رحيل النجم لوك هاربر."],
  ]) assert.equal(applyCorrections(wrong), right);
});

test("right sentences stay as they are", () => {
  for (const ok of [
    "وهو ما دفعت ثمنه ريد لاحقا.",
    "وهو ما دفعت إليه الشركة.",
    "يمكن للمتابعة اليومية أن تساعد.",
    "توقفت مسيرة جوردان، لكن الإصابة لم تمنعه من العمل.",
    "توقف مسيرة جوردان، والإصابة لم تمنعه من العمل.",
    "شريكه المفضل في فرق الثنائي.",
  ]) assert.equal(applyCorrections(ok), ok);
});
