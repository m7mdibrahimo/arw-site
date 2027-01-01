import { test } from "node:test";
import assert from "node:assert/strict";
import { withIsAccompanied } from "../scripts/news-qa.ts";

test("#2024: «(with Haku)» on a result line is company, not help", () => {
  const src = "The MFTs (Tama Tonga & Tala Tonga) (c) (with Haku) def. The Street Profits";
  const text = "دافع فريق إم إف تي (تاما تونغا وتالا تونغا) عن بطولته بمساعدة هاكو، وهزموا فريق ستريت بروفتس.";
  assert.equal(withIsAccompanied(text, src), text.replace("بمساعدة", "برفقة"));
  assert.equal(withIsAccompanied(text, `${src}\nHaku helped them win.`), text);
  assert.equal(withIsAccompanied(text, "The MFTs def. The Street Profits"), text);
});
