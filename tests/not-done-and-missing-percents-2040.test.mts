import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { editorialGuideForPrompt, missingPercents, notDoneInSource, proofreadPrompt } from "../scripts/editorial.ts";
import { reviewPrompt } from "../scripts/second-look.ts";

const psa = "Instead of giving the usual PSA to stop listening to obvious scammers pretending to be me, I’m asking those with common sense to fight back.";
const figures = "13.4 percent of the WWE roster was out while the AEW percentage was 8.9 percent. Those cases put it at 9.52%. AEW comes out to 10.36%.";
const story = "13.4 بالمئة من نجوم WWE غائبون، بينما بلغت النسبة في AEW نحو 8.9 بالمئة. لكن مراجعة كشفت عن ثغرات.";

test("what the source says was not done reaches the writer and the second reader (#2040)", () => {
  assert.deepEqual(notDoneInSource(psa), ["Instead of giving the usual PSA to stop listening to obvious scammers pretending to be me"]);
  assert.deepEqual(notDoneInSource("He won instead of Cena. She would rather wrestle."), []);
  assert.match(editorialGuideForPrompt(psa), /المصدر بيقول إنها ماحصلتش[\s\S]*usual PSA to stop/);
  assert.doesNotMatch(editorialGuideForPrompt("He won the match."), /المصدر بيقول إنها ماحصلتش/);
});

test("a story about figures is asked for the figures it leaves out (#2040)", () => {
  assert.deepEqual(missingPercents(story, figures), ["9.52", "10.36"]);
  assert.deepEqual(missingPercents("فاز سينا بالنزال.", figures), []);
  assert.deepEqual(missingPercents(story + " 9.52 بالمئة و10.36 بالمئة", figures), []);
  assert.match(reviewPrompt("ع", story, { title: "t", text: figures }, ""), /9\.52%، 10\.36%/);
  assert.match(proofreadPrompt({ title: "ع", body: story, tags: [] }, "t", figures, "", []), /9\.52%، 10\.36%/);
});

test("a sentence does not start with «حيث» after a full stop (#2040)", () => {
  assert.equal(applyCorrections("يوم السبت 2 يناير 2027. حيث يلتقي أوستن كريد"), "يوم السبت 2 يناير 2027، حيث يلتقي أوستن كريد");
  assert.equal(applyCorrections("في الحلبة، حيث يلتقي الجميع"), "في الحلبة، حيث يلتقي الجميع");
});
