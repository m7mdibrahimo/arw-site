import test from "node:test";
import assert from "node:assert/strict";
import { dropUnsourcedNoComment } from "../scripts/news-qa.ts";

const src = "These are accusations from individual fans, so there's another side that hasn't been heard yet. Let us know in the comments.";

test("INCIDENTS #1711: «no official comment» goes when the source never said it", () => {
  assert.equal(dropUnsourcedNoComment("اشتكى المتابعون من الأمن. ولم يصدر أي تعليق رسمي من WWE أو شركة ديزني بخصوص هذه الاتهامات.", src), "اشتكى المتابعون من الأمن.");
  assert.equal(dropUnsourcedNoComment("جملة أولى.\n\nوحتى الآن، لم يصدر أي بيان رسمي من WWE.\n\nجملة أخيرة.", src), "جملة أولى.\n\nجملة أخيرة.");
});

test("INCIDENTS #1711: it stays when the source said it, or when the sentence says more", () => {
  const ar = "اشتكى المتابعون. ولم يصدر أي تعليق رسمي من WWE.";
  assert.equal(dropUnsourcedNoComment(ar, "WWE has not issued a statement."), ar);
  assert.equal(dropUnsourcedNoComment(ar, "WWE has yet to comment."), ar);
  const more = "اشتكى المتابعون. ولم يصدر أي تعليق رسمي من WWE، بينما غادر رودز القاعة.";
  assert.equal(dropUnsourcedNoComment(more, src), more);
});
