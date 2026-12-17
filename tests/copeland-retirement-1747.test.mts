import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix } from "../scripts/news-qa.ts";

test("literal and garbled phrases of the 17 December stories are repaired (#1747)", () => {
  assert.equal(applyCorrections("تفاصيل نزاله الاعتدالي الأخير، بانتظار العروض"), "تفاصيل نزال اعتزاله، بانتظار العروض");
  assert.equal(applyCorrections("قد يواجه فرصة المنافسة على بطولة AEW العالمية"), "قد ينافس على بطولة AEW العالمية");
  assert.equal(applyCorrections("أن الاتحاد سبق ومهد لقصة"), "أن الاتحاد سبق أن مهد لقصة");
  assert.equal(applyCorrections("فريق ذا دونس فاميلي"), "دون كاليس فاميلي");
  assert.equal(applyCorrections("كال رئيس اتحاد AEW توني خان المديح للمصارع كايل فليتشر"), "أشاد رئيس اتحاد AEW توني خان بالمصارع كايل فليتشر");
  assert.equal(applyCorrections("كال خان المديح لفليتشر"), "أشاد خان بفليتشر");
});

test("Meltzer gets his full name at the first mention only (#1747)", () => {
  assert.equal(applyCorrections("حيث يرى ميلتزر أن البيع جيد. لكن ميلتزر لا يتوقع"), "حيث يرى ديف ميلتزر أن البيع جيد. لكن ميلتزر لا يتوقع");
  for (const s of ["قال ديف ميلتزر إن البيع جيد. ويرى ميلتزر أن", "سبق وصوله إلى الحلبة", "نزال اعتزاله الأخير"]) assert.equal(applyCorrections(s), s);
});

test("a dash stuck to the end of a quote goes (#1747)", () => {
  assert.equal(autoFix('> "ليحققوا رقم 18."-\n\nمن جهته، أبدى فلير احتراما.'), '> "ليحققوا رقم 18."\n\nمن جهته، أبدى فلير احتراما.');
});
