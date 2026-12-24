import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, revealerInTitle } from "../scripts/news-qa.ts";

const names = { "D-Von Dudley": "ديفون دادلي", "Vince McMahon": "فينس مكمان", "Bayley": "بايلي", "Liv Morgan": "ليف مورغان" };

test("the one who revealed it opens the title (#1863)", () => {
  const body = "كشف ديفون دادلي مؤخرا أن فينس مكمان كان يعتمد على استراتيجية هادئة.";
  assert.equal(revealerInTitle("كشف الاستراتيجية القاسية لفينس مكمان", body, names), "ديفون دادلي يكشف الاستراتيجية القاسية لفينس مكمان");
  assert.equal(revealerInTitle("الكشف عن سبب الغياب", "كشفت المصارعة ليف مورغان عن السبب.", names), "ليف مورغان تكشف عن سبب الغياب");
});

test("a title with no known revealer, or that names them, stays (#1863)", () => {
  assert.equal(revealerInTitle("الكشف عن النزال الختامي", "كشفت تقارير صحفية أن ليف مورغان", names), "الكشف عن النزال الختامي");
  assert.equal(revealerInTitle("كشف خطط ديفون دادلي", "كشف ديفون دادلي مؤخرا", names), "كشف خطط ديفون دادلي");
  assert.equal(revealerInTitle("ديفون دادلي يتحدث", "كشف ديفون دادلي مؤخرا", names), "ديفون دادلي يتحدث");
});

test("a clause that repeats the name and team just written is dropped, and «محسوبة» keeps its letter (#1863)", () => {
  assert.equal(applyCorrections("مثل بيكي لينش وروكسان بيريز وفريق ذا جادجمنت داي، خاصة مع وجود روكسان بيريز ضمن فريق ذا جادجمنت داي."), "مثل بيكي لينش وروكسان بيريز وفريق ذا جادجمنت داي.");
  assert.equal(applyCorrections("استراتيجية هادئة وحسوبة للغاية"), "استراتيجية هادئة ومحسوبة للغاية");
  const ok = "وروكسان بيريز وفريق ذا جادجمنت داي، خاصة مع وجود راكيل رودريغيز ضمن فريق ذا جادجمنت داي";
  assert.equal(applyCorrections(ok), ok);
});
