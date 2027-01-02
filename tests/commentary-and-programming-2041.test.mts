import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { editorialGuideForPrompt, proofreadPrompt } from "../scripts/editorial.ts";
import { reviewPrompt } from "../scripts/second-look.ts";

const src = "Williams came down before the match, angering the champion as he sat down for commentary.";

test("a TV programming change is not software (#2041)", () => {
  assert.equal(applyCorrections("أسابيع من التكهنات حول التعديل البرمجي."), "أسابيع من التكهنات حول التعديل في جدول البث.");
  assert.equal(applyCorrections("كان يعمل في مجال تطوير البرمجيات، ثم"), "كان يعمل في مجال تطوير البرمجيات، ثم");
});

test("«عقد العزم» becomes a plain verb (#2041)", () => {
  assert.equal(applyCorrections("عقد اتحاد WWE العزم رسميا على إعادة العرض"), "قرر اتحاد WWE رسميا إعادة العرض");
  assert.equal(applyCorrections("عقدت شركة AEW العزم على إقامة العرض"), "قررت شركة AEW إقامة العرض");
});

test("«قبل أن» is not said twice in a row (#2041)", () => {
  assert.equal(applyCorrections("قبل أن ينجح هيل في إسقاطه أرضا، قبل أن يتدخل ويلسون"), "قبل أن ينجح هيل في إسقاطه أرضا، ثم يتدخل ويلسون");
  assert.equal(applyCorrections("خسر النزال. وعاد قبل أن يتدخل ويلسون"), "خسر النزال. وعاد قبل أن يتدخل ويلسون");
});

test("who sat down for commentary reaches the writer and both readers (#2041)", () => {
  assert.match(editorialGuideForPrompt(src), /sat down for commentary[\s\S]*جلس ويليامز/);
  assert.match(proofreadPrompt({ title: "ع", body: "ن", tags: [] }, "t", src, "", []), /طرف النزال مابيقعدش على طاولة التعليق/);
  assert.match(reviewPrompt("ع", "ن", { title: "t", text: src }, ""), /الضيف هو اللي جلس للتعليق/);
});
