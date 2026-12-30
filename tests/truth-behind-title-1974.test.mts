// INCIDENTS #1974 — «Truth Behind …» copied into the headline, the truth itself left for the text.
import test from "node:test";
import assert from "node:assert/strict";
import { titleVagueTopic } from "../scripts/news-qa";

test("a headline that promises the truth and hides it is refused", () => {
  assert.ok(titleVagueTopic("حقيقة منشور شون سبيرز الغامض حول اعتزاله"));
  assert.equal(titleVagueTopic("برايان ألفاريز: تلميح شون سبيرز إلى الاعتزال قد يكون مجرد مزحة"), null);
  assert.equal(titleVagueTopic("حقيقة اعتزال شون سبيرز: المنشور مجرد مزحة"), null);
});
