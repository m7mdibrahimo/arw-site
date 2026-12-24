import { test } from "node:test";
import assert from "node:assert/strict";
import { fixTeamListFirstName } from "../scripts/news-qa.ts";
import { matchesLeftOut } from "../scripts/fightful-watcher.ts";

const names = { "Marina Shafir": "مارينا شافير", "Laynie Luck": "لايني لاك", "Kevin Knight": "كيفن نايت", "Darius Martin": "داريوس مارتن", "Christyan XO": "كريستيان إكس أو", "Shawn Dean": "شون دين" };
const src = "Jack Perry was confronted backstage. Marina Shafir picked up a victory over Laynie Luck. Kevin Knight defeated Darius Martin in singles competition.";

test("a match the report never mentions is found, «picked up a victory over» included (#1860)", () => {
  assert.deepEqual(matchesLeftOut(src, "فاز كيفن نايت على داريوس مارتن.", names), ["Marina Shafir picked up a victory over Laynie Luck."]);
  assert.deepEqual(matchesLeftOut(src, "فاز كيفن نايت على داريوس مارتن. فازت مارينا شافير على لايني لاك.", names), []);
  assert.deepEqual(matchesLeftOut("Last week, Marina Shafir defeated Laynie Luck.", "فاز كيفن نايت.", names), []);
  assert.deepEqual(matchesLeftOut("Marina Shafir defeated a local wrestler.", "فاز كيفن نايت.", names), []);
});

test("a garbled first name in a team's list takes the glossary spelling (#1860)", () => {
  const s = "Shane Taylor Promotions (Shawn Dean and Christyan XO) defeated CJ Martin";
  assert.equal(fixTeamListFirstName("هزم الفريق (شون دين وريتشان إكس أو) خصومه", s, names), "هزم الفريق (شون دين وكريستيان إكس أو) خصومه");
  assert.equal(fixTeamListFirstName("هزم المصارع إكس أو خصمه", s, names), "هزم المصارع إكس أو خصمه");
  assert.equal(fixTeamListFirstName("(شون دين وريتشان إكس أو)", "Shawn Dean won", names), "(شون دين وريتشان إكس أو)");
});
