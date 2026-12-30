import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceForWriter } from "../scripts/fightful-watcher.ts";
import { mainWrestlerMissing } from "../scripts/news-qa.ts";
import { reviewPrompt } from "../scripts/second-look.ts";

// INCIDENTS #1971: Gemini reads the first 8,000 letters of a source; the check asked for names that only came after them.
const names = { "Kevin Owens": "كيفين أوينز" };
const owens = "Kevin Owens spoke. Owens left. Owens came back. Owens won. ";
const story = "تحدث رايباك عن عودته إلى الحلبة.";

test("a name the writer never saw is not asked for", () => {
  const title = "Ryback's Hall Of Shame";
  const late = "Ryback talked about his return to the ring. ".repeat(200) + owens;
  assert.ok(late.length > 8000);
  assert.deepEqual(mainWrestlerMissing(story, `${title}\n${late}`, names), ["Kevin Owens"]);
  assert.deepEqual(mainWrestlerMissing(story, `${title}\n${sourceForWriter(title, late)}`, names), []);
});

test("a name inside what the writer saw is still asked for", () => {
  const early = owens + "Ryback talked about his return to the ring. ".repeat(200);
  assert.deepEqual(mainWrestlerMissing(story, sourceForWriter("Ryback", early), names), ["Kevin Owens"]);
});

test("the second look is told that «If I was younger» is not something that happened", () => {
  assert.match(reviewPrompt("عنوان", "متن", { title: "t", text: "x" }, ""), /If I was younger/);
});
