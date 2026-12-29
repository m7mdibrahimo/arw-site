import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyGivesDay, checkArticle, sourceGivesDay } from "../scripts/news-qa.ts";

// INCIDENTS #1943
const refused = (title: string, body: string) => checkArticle(title, body, []).some(i => i.code === "title_date_not_in_body");

test("a headline's day that the story writes in words is not a made-up date", () => {
  const title = "دراغون لي يواجه كارميلو هايز في عرض WWE RAW المقرر إقامته يوم 4 يناير";
  assert.equal(refused(title, "يقام النزال في أول عرض WWE RAW لعام 2027 والمقرر إقامته في الرابع من يناير."), false);
  assert.equal(refused(title, "يقام النزال في الخامس من يناير."), true);
  assert.equal(refused(title, "يقام النزال في أول عرض لعام 2027."), true);
});

test("days in words are read whole", () => {
  assert.equal(bodyGivesDay("يوم الرابع والعشرين من ديسمبر", 24, "ديسمبر"), true);
  assert.equal(bodyGivesDay("يوم الرابع والعشرين من ديسمبر", 20, "ديسمبر"), false);
  assert.equal(bodyGivesDay("يوم الرابع والعشرين من ديسمبر", 4, "ديسمبر"), false);
  assert.equal(bodyGivesDay("مساء الثالث عشر من شهر مارس", 13, "مارس"), true);
  assert.equal(bodyGivesDay("مساء 14 يناير", 4, "يناير"), false);
});

test("a day the source's own headline gives without brackets counts", () => {
  assert.equal(sourceGivesDay("Dragon Lee vs. Carmelo Hayes Added To 1/4 WWE Raw", 4, "يناير"), true);
  assert.equal(sourceGivesDay("Dragon Lee vs. Carmelo Hayes Added To 1/4 WWE Raw", 5, "يناير"), false);
});
