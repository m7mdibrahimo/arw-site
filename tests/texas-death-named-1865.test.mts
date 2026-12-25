import { test } from "node:test";
import assert from "node:assert/strict";
import { texasDeathNamed, applyCorrections } from "../scripts/news-qa.ts";

const source = "One of their latest challenges pushed them into unfamiliar territory: a Texas Death Match.";

test("a Texas Death Match keeps its name (#1865)", () => {
  assert.equal(texasDeathNamed("سبب ضرورة نزال الموت لفريق ذا نيو ليفل", source), "سبب ضرورة نزال Texas Death لفريق ذا نيو ليفل");
  assert.equal(texasDeathNamed("أشاد خان بنزال الموت", "He praised the Texas Deathmatch at Full Gear."), "أشاد خان بنزال Texas Death");
});

test("another deathmatch is left alone (#1865)", () => {
  assert.equal(texasDeathNamed("نزال الموت", "They had a deathmatch."), "نزال الموت");
  assert.equal(texasDeathNamed("نزال الموت", source + " He also had a barbed wire deathmatch."), "نزال الموت");
  assert.equal(texasDeathNamed("نزال الموتى", source), "نزال الموتى");
});

test("Levesque's name and «asked to work» a show (#1865)", () => {
  assert.equal(applyCorrections("كشف لييفيسك السبب"), "كشف ليفيسك السبب");
  assert.equal(applyCorrections("كيف طلب منه العمل في عرض WrestleMania 37"), "كيف طلب منه المشاركة في عرض WrestleMania 37");
  assert.equal(applyCorrections("سبق له العمل في عرض WWE NXT"), "سبق له العمل في عرض WWE NXT");
});
