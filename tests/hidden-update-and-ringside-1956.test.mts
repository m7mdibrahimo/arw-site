// INCIDENTS #1956 — «ويلي ماك يكشف تفاصيل جديدة ومحبطة عن وضع عقده», a companion told as help, a name left in English in the winner line.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, titleVagueTopic, withIsAccompanied } from "../scripts/news-qa";
import { applyProofEdits, nameMadeArabic } from "../scripts/editorial";

test("a headline that promises an update and hides it is refused", () => {
  for (const t of ["ويلي ماك يكشف تفاصيل جديدة ومحبطة عن وضع عقده مع اتحاد AEW", "توني خان يكشف مستجدات عودة داربي ألين إلى عروض AEW", "مستجدات وضع عقد بايلي مع WWE", "ديف ميلتزر يكشف آخر مستجدات الحالة الصحية لنجم WWE لوغان بول"]) assert.ok(titleVagueTopic(t), t);
  for (const t of ["ويلي ماك: ما زلت في اتحاد AEW لكني أتقاضى أجري عن كل ظهور فقط", "توني خان يتوقع عودة داربي ألين إلى عروض AEW قريبا جدا", "تقارير: اتحاد WWE يتوقع بقاء بايلي وتجديد عقدها"]) assert.equal(titleVagueTopic(t), null, t);
});
test("the loser's companion is not the winner's helper", () => {
  const src = "Brett Ryan Gosselin def. Jermaine Marbury (w/ Benny The Basketball)\nLiviyah def. Gabby Forza";
  const text = "فاز بريت رايان جوسلين على جيرمين ماربري بمساعدة Benny The Basketball.";
  const fixed = withIsAccompanied(text, src);
  assert.equal(fixed, "فاز بريت رايان جوسلين على جيرمين ماربري (برفقة Benny The Basketball).");
  assert.equal(withIsAccompanied(fixed, src), fixed);
  assert.equal(withIsAccompanied(text, src + "\nBenny helped him win."), text);
  assert.equal(withIsAccompanied(text, "Gosselin (w/ Benny) def. Marbury"), text);
});
test("a name the editor puts in Arabic is Arabic in the whole story", () => {
  const find = "فاز فريق بوبي أورلاندو وRyan O'Neill على فريق داستن والر.", replace = "فاز فريق بوبي أورلاندو ورايان أونيل على فريق داستن والر.";
  assert.deepEqual(nameMadeArabic(find, replace), ["Ryan O'Neill", "رايان أونيل"]);
  assert.equal(nameMadeArabic("عرض Unfinished Business الليلة", "عرض Unfinished Business غدا"), null);
  const { article } = applyProofEdits({ title: "نتائج", tags: ["Ryan O'Neill"], body: find + "\n\n🏆 **الفائزون:** بوبي أورلاندو وRyan O'Neill" }, [{ field: "body", find, replace, reason: "" }] as any, "Bobby Orlando & Ryan O'Neill def. Dustin Waller");
  assert.match(article.body, /الفائزون:\*\* بوبي أورلاندو ورايان أونيل$/);
  assert.deepEqual(article.tags, ["رايان أونيل"]);
});
test("literal wording", () => {
  assert.equal(applyCorrections("لا أهتم طالما أن الأموال صحيحة، فأنا ما زلت هنا تقنيا"), "لا أهتم طالما أن المقابل المالي مناسب، فأنا ما زلت هنا رسميا");
  assert.equal(applyCorrections("عن احباطاته السابقة والاحباط"), "عن إحباطاته السابقة والإحباط");
  for (const ok of ["مصارع مميز تقنيا", "الأموال صحيحة"]) assert.equal(applyCorrections(ok), ok);
});
