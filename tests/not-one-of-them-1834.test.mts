import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nameTheProgramme, notOneOfThem } from "../scripts/news-qa.ts";

const names = { "Christian Cage": "كريستيان كيج" };
test("a wrestler the source rules out is never listed among them", () => {
  const src = 'I believe that is the case," he said. "One of them was not Christian Cage, who nearly died in one of these freaking matches."';
  assert.equal(notOneOfThem("وأشار ميلتزر إلى أن من بين هؤلاء المصارعين كريستيان كيج، الذي تعرض لإصابات.", src, names), "وأشار ميلتزر إلى أنه ليس من بين هؤلاء المصارعين كريستيان كيج، الذي تعرض لإصابات.");
  assert.equal(notOneOfThem("ومن بينهم كريستيان كيج.", src, names), "وليس من بينهم كريستيان كيج.");
  const right = "وأشار إلى أن من بين هؤلاء المصارعين كريستيان كيج.";
  assert.equal(notOneOfThem(right, "One of them was Christian Cage.", names), right);
});
test("the opening sentence says where it was said", () => {
  const ddp = "While speaking to Sportskeeda in a new interview, Diamond Dallas Page spoke of the first time.";
  assert.equal(nameTheProgramme("أكد عضو قاعة المشاهير دايموند دالاس بيج أن زيلا فاتو يملك مستقبلا كبيرا.", ddp), "أكد عضو قاعة المشاهير دايموند دالاس بيج في مقابلة مع Sportskeeda أن زيلا فاتو يملك مستقبلا كبيرا.");
  const rock = "It happened. Speaking with Kerry Washington on Street You Grew Up On, The Rock recalled how his family left.";
  assert.equal(nameTheProgramme("استرجع ذا روك ذكريات طفولته عندما تعرضت عائلته للطرد.", rock), "استرجع ذا روك ذكريات طفولته في برنامج Street You Grew Up On عندما تعرضت عائلته للطرد.");
  const named = "أكد دايموند دالاس بيج أن فاتو موهوب. وقال ذلك في حوار مع الموقع.";
  assert.equal(nameTheProgramme(named, ddp), named);
  assert.equal(nameTheProgramme("أكد دايموند دالاس بيج أن فاتو موهوب.", "Page said so."), "أكد دايموند دالاس بيج أن فاتو موهوب.");
});
test("«هذا الموهبة» is feminine", () => {
  assert.equal(applyCorrections("حثه على متابعة هذا الموهبة."), "حثه على متابعة هذه الموهبة.");
});
