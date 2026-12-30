// INCIDENTS #1988 — the second look added a sentence the story's next sentence already told (Kevin Owens on Steve Austin).
import test from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, editRepeatsWords, editTellsNeighbourTwice } from "../scripts/editorial";
import { applyCorrections } from "../scripts/news-qa";

const find = "أخبره عضو آخر بأن أوستن لن يشارك، وهو ما أحزن أوينز كثيرا.";
const body = `وبعد أسابيع، ${find} وبعد أيام قليلة وصله الخبر بأن أوستن وافق، فاتصل به فورا.`;
const twice = `${find} وبعد أيام قليلة، اتصلوا به وأخبروه بأنه سيشارك.`;
test("an added sentence never tells what the next one tells", () => {
  assert.equal(editTellsNeighbourTwice(find, twice, body), true);
  assert.equal(editRepeatsWords(find, twice, body), true); // so withoutRepetition asks for it again
  assert.equal(applyProofEdits({ title: "خبر", body, tags: [] }, [{ field: "body", find, replace: twice, reason: "" }], "They called me back.", true).applied.length, 0);
});
test("other added sentences, and openings the story had already, stay allowed", () => {
  assert.equal(editTellsNeighbourTwice(find, `${find} وكان ذلك في فبراير.`, body), false);
  assert.equal(editTellsNeighbourTwice("وافق أوستن", "رفض أوستن", body), false);
  assert.equal(editTellsNeighbourTwice(find, twice, `وبعد أسابيع، ${find}\n\nوبعد أيام قليلة وصله الخبر.`), false);
});
test("two sons are written as a plural", () => {
  assert.equal(applyCorrections("عندما كان ابناه تيرنس وتيريل يعملون"), "عندما كان أولاده تيرنس وتيريل يعملون");
});
