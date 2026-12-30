// INCIDENTS #1962 — the second look turned «لقبهن» into «لقبهم» in a live Stardom report; MJF's interview in Men's Journal.
import test from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, editMakesWomenMasculine } from "../scripts/editorial";
import { applyCorrections } from "../scripts/news-qa";

const edit = (find: string, replace: string) => ({ field: "body", find, replace, reason: "" }) as any;
test("a right feminine plural is never made masculine in a story about women", () => {
  const body = "دافع الثنائي مايكا وهاناكو عن لقبهن بنجاح.\n\n🏆 **الفائزات:** مايكا وهاناكو";
  assert.equal(applyProofEdits({ title: "", body, tags: [] }, [edit("لقبهن", "لقبهم")], "source", true).applied.length, 0);
  assert.equal(editMakesWomenMasculine("عن لقبهن", "عن لقبهم", "دافعت ريا ريبلي وزميلتها عن لقبهن."), true);
});
test("other corrections still go through", () => {
  const kids = "قالت المصارعات إن الأطفال هن أكبر معجزة.";
  assert.equal(editMakesWomenMasculine("الأطفال هن", "الأطفال هم", kids), false);
  assert.equal(editMakesWomenMasculine("لقبهم", "لقبهن", "دافعت البطلات عن لقبهم."), false);
  const men = "دافع ذا أوسوز عن لقبهن بنجاح.";
  assert.equal(applyProofEdits({ title: "", body: men, tags: [] }, [edit("لقبهن", "لقبهم")], "source", true).applied.length, 1);
});
test("an interview names the journalist and the magazine once", () => {
  assert.equal(applyCorrections("قال في مقابلته مع مجلة Men's Journal مع الصحفية إيلا جاي: «نعم»"), "قال في مقابلة مع الصحفية إيلا جاي من مجلة Men's Journal: «نعم»");
  assert.equal(applyCorrections("قال في مقابلته مع مجلة Men's Journal إنه سعيد."), "قال في مقابلته مع مجلة Men's Journal إنه سعيد.");
});
