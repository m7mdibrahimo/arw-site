// INCIDENTS #1930: «تحديث حول …» headlines that hide the update, and two stories refused on wordings the bot can repair.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, dropHeadlineOnlyFeud, titleNamesMissingFromBody, titleVagueTopic } from "../scripts/news-qa.ts";

test("a headline that only announces an update is refused", () => {
  for (const t of ["تحديث حول مبيعات تذاكر عرض AEW Revolution 2027", "تحديث كواليس مستقبل فريق ذا فيجن في WWE بعد وفاة برونسون ريد", "تراي ميجيل يقدم تحديثا حول وضع عقده مع اتحاد TNA"]) assert.ok(titleVagueTopic(t), t);
  for (const t of ["مبيعات تذاكر عرض AEW Revolution 2027 تتجاوز ثمانية عشر ألف تذكرة", "ريا ريبلي تقدم تحديثا مقلقا حول تعافيها من إصابة الركبة", "اتحاد WWE يبدأ مناقشة مستقبل فريق ذا فيجن بعد وفاة برونسون ريد",
    "تراي ميجيل يرغب في البقاء مع اتحاد TNA لثلاثة أعوام مع اقتراب نهاية عقده", "أليكسا بليس تطمئن الجماهير على حالتها بعد إصابتها في عرض Survivor Series: WarGames", "أوبا فيمي يقترب من العودة إلى WWE والإعلان عن ظهوره في عرض WWE RAW يوم 11 يناير"]) assert.equal(titleVagueTopic(t), null, t);
});

test("a feud only the source's headline names leaves the Arabic headline", () => {
  const title = "كايلا براكستون تعود إلى منصة إكس بعد 17 يوما فقط من أزمتها مع أوبا فيمي";
  const body = "عادت كايلا براكستون إلى منصة إكس بعد الجدل حول تصريحاتها عن WWE عقب وفاة برونسون ريد.";
  const out = dropHeadlineOnlyFeud(title, body, "Kayla Braxton is back on Twitter just 17 days after announcing a break.");
  assert.equal(out, "كايلا براكستون تعود إلى منصة إكس بعد 17 يوما فقط");
  assert.deepEqual(titleNamesMissingFromBody(out, body), []);
  assert.equal(dropHeadlineOnlyFeud(title, body, "Braxton criticized Oba Femi."), title);
  assert.equal(dropHeadlineOnlyFeud(title, `${body} وانتقدت أوبا فيمي.`, ""), `${title}`);
});

test("«ومعك شخصين» and «داخل وخارج الاتحاد»", () => {
  const out = applyCorrections("من المريح حقا أن تصعد ومعك شخصين بجانبك.");
  assert.equal(out, "من المريح حقا أن تصعد ومعك أشخاص بجانبك.");
  assert.ok(!checkArticle("خبر", out).some((i) => i.code === "dual_noun"));
  assert.equal(applyCorrections("المصارعات من داخل وخارج الاتحاد"), "المصارعات من داخل الاتحاد وخارجه");
  assert.equal(applyCorrections("فريق من شخصين"), "فريق من شخصين");
});
