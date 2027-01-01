import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("INCIDENTS #2021: a dropkick is not made a «شوتغن» one, and match moves read right", () => {
  assert.equal(applyCorrections("نفذ كاسيدي ركلة سقطة طائرة على دين."), "نفذ كاسيدي ركلة دروب كيك على دين.");
  assert.equal(applyCorrections("واستخدم الاثنين الشوكات ضد برافو."), "واستخدموا الشوكات ضد برافو.");
  assert.equal(applyCorrections("طبقت شافير حركة إخضاع بذراع أدورا."), "طبقت شافير حركة إخضاع على ذراع أدورا.");
  for (const ok of ["نفذ الاثنين الماضي هجوما على خصمه.", "أقيم العرض يوم الاثنين 28 ديسمبر."]) assert.equal(applyCorrections(ok), ok);
});
