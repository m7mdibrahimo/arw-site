import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nameTheProgramme } from "../scripts/news-qa.ts";

test("the outlet of «speaking to X in a new interview» is named (#1833)", () => {
  const src = "He is back. While speaking to Good Karma Wrestling in a new interview, Orange Cassidy was asked about 2027.";
  assert.equal(nameTheProgramme("وفي مقابلة صحفية، تحدث كاسيدي.", src), "وفي مقابلة مع Good Karma Wrestling، تحدث كاسيدي.");
  assert.equal(nameTheProgramme("قال كاسيدي خلال لقاء صحفي: «نعم».", src), "قال كاسيدي في مقابلة مع Good Karma Wrestling: «نعم».");
  const other = "While speaking to Fightful in a new interview, he said yes.";
  assert.equal(nameTheProgramme("وفي مقابلة صحفية، تحدث كاسيدي.", other), "وفي مقابلة صحفية، تحدث كاسيدي.");
});

test("a story that opens with «تحدث فلان عن» says on which programme (#1833)", () => {
  const src = "He took a shot. Speaking on Developmentally Speaking, London was looking back.";
  assert.equal(nameTheProgramme("تحدث المصارع بول لندن عن مسيرته في اتحاد WWE.", src), "تحدث المصارع بول لندن في برنامج Developmentally Speaking عن مسيرته في اتحاد WWE.");
  const named = "تحدث بول لندن في برنامج إذاعي عن مسيرته.";
  assert.equal(nameTheProgramme(named, src), named);
  assert.equal(nameTheProgramme("تحدث بول لندن عن مسيرته.", "London spoke."), "تحدث بول لندن عن مسيرته.");
});

test("two separate accidents read right without a dual, and the independent scene is no promotion (#1833)", () => {
  assert.equal(applyCorrections("تبين أنها حادثتان منفصلتان تماما."), "تبين أن كل حادثة منفصلة عن الأخرى.");
  assert.equal(applyCorrections("قضى سنوات ضمن اتحاد المصارعة المستقلة في المكسيك."), "قضى سنوات في عروض المصارعة المستقلة في المكسيك.");
  assert.equal(applyCorrections("قال إنها باكستان."), "قال إنها باكستان.");
});
