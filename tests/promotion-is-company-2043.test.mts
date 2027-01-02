import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { editorialGuideForPrompt, proofreadPrompt } from "../scripts/editorial.ts";
import { reviewPrompt } from "../scripts/second-look.ts";

test("a ridiculous promotion is a company, not an advert (#2043)", () => {
  assert.equal(applyCorrections("يا له من ترويج سخيف. ماذا لو فزت"), "يا له من اتحاد سخيف. ماذا لو فزت");
  assert.equal(applyCorrections("بدأ ترويج النزال مبكرا"), "بدأ ترويج النزال مبكرا");
  const src = "What a ridiculous promotion. What if I win it?";
  assert.match(editorialGuideForPrompt(src), /يا له من اتحاد سخيف/);
  assert.match(proofreadPrompt({ title: "ع", body: "ن", tags: [] }, "t", src, "", []), /الاتحاد نفسه مش الدعاية/);
  assert.match(reviewPrompt("ع", "ن", { title: "t", text: src }, ""), /الاتحاد نفسه مش الدعاية/);
});

test("a count agrees with its masculine noun (#2043)", () => {
  assert.equal(applyCorrections("عند 65 يوما بعد سبع دفاعات ناجحة"), "عند 65 يوما بعد سبعة دفاعات ناجحة");
  assert.equal(applyCorrections("وثماني نزالات"), "وثمانية نزالات");
  for (const ok of ["سبعة دفاعات ناجحة", "سبع مواجهات", "ثلاث سنوات", "خمسة أيام"]) assert.equal(applyCorrections(ok), ok);
});

test("Natural Selection has one spelling (#2043)", () => {
  assert.equal(applyCorrections("حركتها ناتشورال سيلكشن لتثبتها"), "حركتها ناتشورال سيليكشن لتثبتها");
});
