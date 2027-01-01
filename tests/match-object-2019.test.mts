import { test } from "node:test";
import assert from "node:assert/strict";
import { autoFix } from "../scripts/news-qa.ts";

test("a match the show holds is an object: «نزالا» (INCIDENTS #2019)", () => {
  assert.equal(
    autoFix("يشهد العرض نزال على بطولة AEW العالمية بين ام جيه اف وتاكيشيتا، ونزال على بطولة TNT بين داربي ألين وكايل فليتشر، إضافة إلى نزال على بطولة TBS بين كوين أميناتا وميجان باين، ونزال على لقب ROH بين أثينا وبيلي ستاركز."),
    "يشهد العرض نزالا على بطولة AEW العالمية بين ام جيه اف وتاكيشيتا، ونزالا على بطولة TNT بين داربي ألين وكايل فليتشر، إضافة إلى نزال على بطولة TBS بين كوين أميناتا وميجان باين، ونزال على لقب ROH بين أثينا وبيلي ستاركز.");
  for (const ok of ["سيشهد العرض نزال فرق يجمع بين داربي ألين وستيفن بوردن.", "يتضمن العرض نزال WarGames للرجال.", "أقيم نزال على بطولة TNT."]) assert.equal(autoFix(ok), ok);
});

test("a wrestler's name takes «ل», not «لل»", () => {
  assert.equal(autoFix("مع ظهور مرتقب للمرسيدس موني."), "مع ظهور مرتقب لمرسيدس موني.");
  for (const ok of ["عودة لليف مورغان بعد الإصابة.", "فرصة للمصارع كودي رودز."]) assert.equal(autoFix(ok), ok);
});
