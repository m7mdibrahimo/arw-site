import { test } from "node:test";
import assert from "node:assert/strict";
import { dropFanExcitement, nameTheProgramme } from "../scripts/news-qa.ts";
import { editorialGuideForPrompt, proofreadPrompt, untoldReplies } from "../scripts/editorial.ts";
import { reviewPrompt } from "../scripts/second-look.ts";

test("a podcast is named, never «تصريحات صحفية» (#2046)", () => {
  const body = "تحدث عن قصته.\n\nوفي تصريحات صحفية، أوضح ام جيه اف أن النهاية كانت مخيبة.";
  const want = body.replace("تصريحات صحفية", "بودكاست Tetragrammaton");
  assert.equal(nameTheProgramme(body, "MJF is sad. Speaking on Rick Rubin’s Tetragrammaton podcast, MJF looked back."), want);
  assert.equal(nameTheProgramme(body, "MJF is sad. During his appearance on Rick Rubin's Tetragrammaton podcast, MJF revealed it."), want);
  assert.equal(nameTheProgramme(body, "MJF told reporters. He spoke last year on the Tetragrammaton podcast about it."), body);
});

test("fans' excitement the source never mentions is dropped (#2046)", () => {
  const body = "ردت بأن عليه أن يفعل ذلك، مما زاد من حماس الجماهير.\n\nعادت بيكر.";
  assert.equal(dropFanExcitement(body, "Yes you should."), "ردت بأن عليه أن يفعل ذلك.\n\nعادت بيكر.");
  assert.equal(dropFanExcitement(body, "Fans were excited."), body);
  const more = "نشر صورة، مما زاد من حماس الجماهير لهذا الحدث.";
  assert.equal(dropFanExcitement(more, "He posted."), more);
});

test("a reply that is described but never told is put before both readers (#2046)", () => {
  const vague = "سألها متابع عن العودة، لترد مرسيدس بكلمات حاسمة أكدت عدم وجود نية للعودة.";
  const src = "She fired back. “My least favorite match”";
  assert.equal(untoldReplies(vague).length, 1);
  assert.equal(untoldReplies('ردت بكلمات حاسمة: "لن أعود".').length, 0);
  assert.match(reviewPrompt("ع", vague, { title: "t", text: src }, ""), /جمل بتوصف الرد/);
  assert.match(proofreadPrompt({ title: "ع", body: vague, tags: [] }, "t", src, "", []), /جمل بتوصف الرد/);
  assert.doesNotMatch(reviewPrompt("ع", "ردت بأنها لن تعود.", { title: "t", text: src }, ""), /جمل بتوصف الرد/);
  assert.match(editorialGuideForPrompt(src), /أقل نزال أفضله/);
});
