import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, mainWrestlerMissing } from "../scripts/news-qa.ts";
import { isListOrReviewArticle, reviewHeadings } from "../scripts/fightful-watcher.ts";

const names = { "Jon Moxley": "جون موكسلي", "Orange Cassidy": "أورانج كاسيدي", "Kyle Fletcher": "كايل فليتشر" };
const source = [
  "Loved: Kyle Fletcher and MJF's Last Meeting",
  "Kyle Fletcher was great. Fletcher outshone MJF. Fletcher is a star. Fletcher could win the title on Saturday.",
  "Loved: The C2 Leagues Deliver",
  "Orange Cassidy's early win over Jon Moxley mattered. Moxley beat Wayne. Cassidy lost to Bailey. Moxley won. Cassidy is in. Moxley and Cassidy advance.",
].join("\n");

test("a review is not refused for names repeated inside one item (#1744)", () => {
  assert.ok(isListOrReviewArticle("AEW Dynamite/Collision - 12/16/2026: 3 Things We Hated & 3 Things We Loved"));
  const heads = reviewHeadings(source);
  assert.equal(heads.length, 2);
  const story = "مواجهة كايل فليتشر وام جيه اف كانت رائعة، ومجموعات البطولة قدمت نزالات قوية.";
  assert.deepEqual(mainWrestlerMissing(story, source, names, undefined, heads), []);
  // the subject of an item's heading is still required
  assert.deepEqual(mainWrestlerMissing("مواجهة داربي ألين وام جيه اف كانت رائعة.", source, names, undefined, heads), ["Kyle Fletcher"]);
  // an ordinary story keeps the old rule
  assert.deepEqual(mainWrestlerMissing(story, source, names), ["Jon Moxley", "Orange Cassidy"]);
});

test("«ستات lander» is written in Arabic (#1744)", () => {
  assert.equal(applyCorrections("تحلم بها كريس ستات lander وهارلي كاميرون"), "تحلم بها كريس ستاتلاندر وهارلي كاميرون");
});

test("«الفريقين» that refused the review's next try is reworded (#1744)", () => {
  for (const [bad, good] of [
    ["نجحت الجلسة في إبراز تاريخ الفريقين وإضافة بعد قصصي قوي.", "نجحت الجلسة في إبراز تاريخ كل فريق وإضافة بعد قصصي قوي."],
    ["قدم كلا الفريقين أداء قويا.", "قدم كل فريق أداء قويا."],
    ["الخلاف بين الفريقين مستمر.", "الخلاف بين الفرق مستمر."],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => i.code.startsWith("dual_")), []);
  }
});

test("literal wording of the published review is corrected (#1744)", () => {
  assert.equal(applyCorrections("لا يزال واردلو بلا خطة سينمائية واضحة"), "لا يزال واردلو بلا خطة واضحة");
  assert.equal(applyCorrections("سوء حجز بطولة العالم للفرق"), "سوء التخطيط لبطولة العالم للفرق");
  assert.equal(applyCorrections("الجولات الختامية لمجموعتي الذهب والزرقاء"), "الجولات الختامية للمجموعة الذهبية والمجموعة الزرقاء");
});
