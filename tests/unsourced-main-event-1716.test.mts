import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dropUnsourcedMainEvent, fixMultiTimeAsFormer } from "../scripts/news-qa.ts";

test("INCIDENTS #1716: a plain line-up names no main event", () => {
  const ar = "تتواجه الفرق.\n\nوفي الحدث الرئيسي، سيقام نزال رباعي للفرق.";
  assert.equal(dropUnsourcedMainEvent(ar, "Lineup Cody Rhodes vs. El Grande Americano"), "تتواجه الفرق.\n\nكما يقام نزال رباعي للفرق.");
  assert.equal(dropUnsourcedMainEvent(ar, "In the main event, Finn Balor teams with Charlotte Flair"), ar);
  const done = "وفي الحدث الرئيسي، تغلب كودي رودز على زيلا فاتو.";
  assert.equal(dropUnsourcedMainEvent(done, "Cody Rhodes def. Zilla Fatu"), done);
});

test("INCIDENTS #1716: «multi time world champion» is not a former champion", () => {
  const ar = "واحدة من أبرز نجمات القسم وبطلة عالمية سابقة، أنها";
  assert.equal(fixMultiTimeAsFormer(ar, "is a multi time world champion at this stage in her career"), "واحدة من أبرز نجمات القسم وبطلة العالم أكثر من مرة، أنها");
  assert.equal(fixMultiTimeAsFormer(ar, "the former world champion, a two-time world champion"), ar);
  assert.equal(fixMultiTimeAsFormer(ar, "one of the top stars"), ar);
});

test("INCIDENTS #1716: the broken phrases have corrections", () => {
  const c = JSON.parse(readFileSync("editorial/corrections.json", "utf8")).corrections;
  for (const w of ["يوما بييو", "لتغيير حدة قسم السيدات", "سوء التنسيق بينهم وأكد"]) assert.ok(c.some((x: { wrong: string }) => x.wrong === w), w);
});
