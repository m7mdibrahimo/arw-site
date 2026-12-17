import { test } from "node:test";
import assert from "node:assert/strict";
import { fixGroupStageAsTournamentEnd } from "../scripts/news-qa.ts";

const bad = "اختتمت منافسات بطولة Continental Classic لعام 2026 في عرض مزدوج.";

test("the groups ended, the tournament did not (#1745)", () => {
  const src = "Tonight's show was the conclusion to the Blue and Gold Leagues. Now we have our final four.";
  assert.equal(fixGroupStageAsTournamentEnd(bad, src), "انتهت مرحلة المجموعات في بطولة Continental Classic لعام 2026 في عرض مزدوج.");
});

test("a tournament that really ended stays as it is (#1745)", () => {
  assert.equal(fixGroupStageAsTournamentEnd(bad, "Jon Moxley won the Continental Classic final at Worlds End."), bad);
});
