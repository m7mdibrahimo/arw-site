import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { stripInventedMatchHype } from "../scripts/fightful-watcher.ts";

const R = "\n\n🏆 **الفائز:** تيتان";

test("a results lead is not left with «وشهد العرض مواجهات.» (#1810)", () => {
  assert.equal(stripInventedMatchHype("أقيم العرض في بويبلا بالمكسيك، وشهد العرض مواجهات قوية." + R), "أقيم العرض في بويبلا بالمكسيك." + R);
  assert.equal(stripInventedMatchHype("أقيم العرض في بويبلا بالمكسيك، وشهد مواجهات متنوعة." + R), "أقيم العرض في بويبلا بالمكسيك." + R);
  const real = "أقيم العرض في بويبلا، وشهد العرض مواجهات على لقبين." + R;
  assert.equal(stripInventedMatchHype(real), real);
});

test("Águila Egipcia has one spelling (#1810)", () => {
  assert.equal(applyCorrections("فاز مولتي وأغويلا إغيبسيا").trim(), "فاز مولتي وأغيلا إيخيبسيا");
  assert.equal(applyCorrections("على تايغر وأغيلا إيغيبسيا").trim(), "على تايغر وأغيلا إيخيبسيا");
});
