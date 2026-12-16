import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixWrongWorldChampion } from "../scripts/news-qa.ts";
import { isEmptyResultsStub, isShowResultsArticle, namedAsResults, showResultsKey } from "../scripts/fightful-watcher.ts";
import { parseWrestlingIncFeed } from "../scripts/wrestlinginc-watcher.ts";

const NAMES = { "Jon Moxley": "جون موكسلي", "Ilja Dragunov": "إيليا دراغونوف" };

test("INCIDENTS #1727: a live results page without the word «Results» is still one, and its stub waits", () => {
  const title = namedAsResults("AEW Dynamite & Collision 12/16/26 W/ Live Updates");
  assert.equal(title, "AEW Dynamite & Collision Results 12/16/26 W/ Live Updates");
  assert.ok(isShowResultsArticle(title));
  assert.ok(isEmptyResultsStub("Welcome to Wrestling Inc.'s live blog, coming to you live from Oklahoma City. Kevin Knight will be squaring off against Mike Bailey."));
  assert.deepEqual(showResultsKey(title), showResultsKey("AEW Dynamite & Collision Results (12/16): Moxley"));
  for (const t of ["WWE SmackDown Results 11/6/26 W/ Live Updates", "AEW Collision Preview 12/12: live coverage", "Fans want live updates on the arrest"]) assert.equal(namedAsResults(t), t);
  const [item] = parseWrestlingIncFeed("<item><title>AEW Dynamite &amp; Collision 12/16/26 W/ Live Updates</title><link>https://x.test/a</link></item>");
  assert.equal(item.title, title);
});

test("INCIDENTS #1727: the Continental Champion is not the World Champion", () => {
  const ar = "يواجه بطل AEW العالمي جون موكسلي خصمه نيك واين";
  assert.equal(fixWrongWorldChampion(ar, "while Continental Champion Jon Moxley of The Death Riders goes head-to-head. A new AEW World Champion will be crowned", NAMES), "يواجه بطل AEW القاري جون موكسلي خصمه نيك واين");
  assert.equal(fixWrongWorldChampion(ar, "AEW World Champion Jon Moxley, once Continental Champion Jon Moxley", NAMES), ar);
  assert.equal(fixWrongWorldChampion(ar, "former Continental Champion Jon Moxley", NAMES), ar);
  assert.equal(fixWrongWorldChampion(ar, "AEW National Champion Ilja Dragunov", NAMES), ar);
});

test("INCIDENTS #1727: the city's name, and two opponents are not «ثنائي»", () => {
  assert.equal(applyCorrections("في مدينة أولاهوما"), "في مدينة أوكلاهوما");
  assert.equal(applyCorrections("يستعد الثنائي كايل فليتشر وام جيه اف لخوض مواجهة على لقب AEW العالمي"), "يستعد كايل فليتشر وام جيه اف لخوض مواجهة على لقب AEW العالمي");
  const team = "يستعد الثنائي كيج وكريستيان لخوض نزال على لقب الفرق ضد يونغ باكس";
  assert.equal(applyCorrections(team), team);
});
