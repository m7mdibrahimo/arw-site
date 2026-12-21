import { test } from "node:test";
import assert from "node:assert/strict";
import { fixTournamentAsNewTitle, titleVagueTopic } from "../scripts/news-qa.ts";

const bad = "سواء عبر إعلان بطولة جديدة، أو سحب اللقب.";

test("a tournament is not a new championship (#1801)", () => {
  assert.equal(fixTournamentAsNewTitle(bad, "Whether Pearce announces a tournament, vacates the championship or goes in a different direction."), "سواء عبر إعلان بطولة إقصائية على اللقب، أو سحب اللقب.");
});

test("a championship that is really new stays (#1801)", () => {
  assert.equal(fixTournamentAsNewTitle(bad, "WWE announced a new women's tag championship and a tournament to crown the winners."), bad);
  assert.equal(fixTournamentAsNewTitle(bad, "WWE unveiled another belt."), bad);
});

test("«plans about» without the news is a vague headline (#1801)", () => {
  assert.ok(titleVagueTopic("تقارير: خطط WWE بشأن بطولة القارات للسيدات قبل عرض WWE RAW الليلة"));
  assert.equal(titleVagueTopic("تقارير: آيو سكاي تغيب معظم عام 2027 وWWE يستعد لحسم مصير بطولة القارات للسيدات"), null);
  assert.equal(titleVagueTopic("خطط ذا روك الأصلية لعرض WWE Survivor Series انهارت في اللحظة الأخيرة"), null);
});
