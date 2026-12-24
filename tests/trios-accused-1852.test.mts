import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, triosNotTripleThreat } from "../scripts/news-qa.ts";

test("a trios match is not a triple threat (#1852)", () => {
  const src = "Hathaway introduced him alongside FTR for a trios match against Místico, Máscara Dorada and Mike Bailey.";
  const bad = "لخوض نزال ثلاثي ضد ميستيكو";
  assert.equal(triosNotTripleThreat(bad, src), "لخوض نزال فرق سداسي ضد ميستيكو");
  assert.equal(triosNotTripleThreat("فاز بالنزال الثلاثي", src), "فاز بنزال الفرق السداسي");
  assert.equal(triosNotTripleThreat("وبعد النزال الثلاثي", src), "وبعد نزال الفرق السداسي");
  assert.equal(triosNotTripleThreat("خاض نزالا ثلاثيا", src), "خاض نزال فرق سداسيا");
  for (const s of ["", "A triple threat match.", src + " Fletcher won a three-way."]) assert.equal(triosNotTripleThreat(bad, s), bad);
});

test("the verb after «عاد مجددا», and ringside officials (#1852)", () => {
  assert.equal(applyCorrections("لكن الأمن عاد مجددا واتهامهن بتوجيه تهديدات"), "لكن الأمن عاد مجددا واتهمهن بتوجيه تهديدات");
  assert.equal(applyCorrections("توديع عدد من مسؤولي الحلبة"), "توديع عدد من المسؤولين بجانب الحلبة");
  assert.equal(applyCorrections("نفى الأمن اتهامهن بالتهديد"), "نفى الأمن اتهامهن بالتهديد");
});
