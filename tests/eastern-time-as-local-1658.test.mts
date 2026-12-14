import { test } from "node:test";
import assert from "node:assert/strict";
import { fixEasternTimeAsLocal } from "../scripts/news-qa.ts";

test("ET in the source is not «بالتوقيت المحلي» (INCIDENTS #1658)", () => {
  const src = "WWE's official YouTube channel has scheduled the Countdown for 7 PM ET.";
  assert.equal(
    fixEasternTimeAsLocal("في تمام الساعة السابعة مساء بالتوقيت المحلي، أي قبل ساعة", src),
    "في تمام الساعة السابعة مساء بتوقيت شرق أمريكا، أي قبل ساعة");
  assert.equal(fixEasternTimeAsLocal("الساعة الخامسة مساء بالتوقيت المحلي", "starts at 5 PM PT"), "الساعة الخامسة مساء بتوقيت غرب أمريكا");
});

test("a source that really says local time keeps «بالتوقيت المحلي»", () => {
  const t = "الساعة السابعة مساء بالتوقيت المحلي";
  assert.equal(fixEasternTimeAsLocal(t, "Doors open at 7 PM local time, 8 PM ET"), t);
  assert.equal(fixEasternTimeAsLocal(t, "The show starts at 7."), t);
});
