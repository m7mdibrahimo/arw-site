import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, fixWinnerSurnameFromGlossary, hardcoreIsNotBloody } from "../scripts/news-qa.ts";
import { editIsAnImprovement } from "../scripts/editorial.ts";

const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
const src = "Hardcore Match: Do Not Resuscitate def. Buck Nasty\nAnubis, Rayo Star & Rey Horus def. Mala Fama (Latigo & Toxin) & Oni El Bendito";

test("a winner's surname comes from the glossary, everywhere in the report (#1818)", () => {
  const body = "هزم كل من أنوبيس ورايو ستار وري فيوركس فريق Mala Fama.\n\n🏆 **الفائزون:** أنوبيس ورايو ستار وري فيوركس";
  assert.equal(fixWinnerSurnameFromGlossary(body, src, names), body.replaceAll("ري فيوركس", "ري هوروس"));
});

test("a right name, or a first name two wrestlers share, is left alone (#1818)", () => {
  const right = "هزم ري هوروس خصمه.\n\n🏆 **الفائز:** ري هوروس";
  assert.equal(fixWinnerSurnameFromGlossary(right, src, names), right);
  const two = "فاز كيفن سميث.\n\n🏆 **الفائز:** كيفن سميث";
  assert.equal(fixWinnerSurnameFromGlossary(two, "Kevin Smith def. John Doe. Kevin Knight was at ringside.", { "Kevin Knight": "كيفن نايت" }), two);
  const verb = "هزم ري خصمه بعد نزال طويل.";
  assert.equal(fixWinnerSurnameFromGlossary(verb, src, names), verb);
});

test("a Hardcore Match is «نزال هاردكور», a deathmatch may be bloody (#1818)", () => {
  assert.equal(hardcoreIsNotBloody("**المواجهة الثانية: نزال دموي**", src), "**المواجهة الثانية: نزال هاردكور**");
  assert.equal(hardcoreIsNotBloody("في النزال الدموي", src), "في نزال الهاردكور");
  assert.equal(hardcoreIsNotBloody("نزال دموي", "A Hardcore night with a bloody deathmatch"), "نزال دموي");
  assert.equal(hardcoreIsNotBloody("نزال دموي", "They had a cage match"), "نزال دموي");
});

test("the jumbled «استفزاز» is corrected and the copy editor can't bring it in (#1818)", () => {
  assert.equal(applyCorrections("عمدا لاستفزافه ومواجهته"), "عمدا لاستفزازه ومواجهته");
  assert.equal(applyCorrections("عمدا لاستزفافه"), "عمدا لاستفزازه");
  assert.equal(applyCorrections("استنزاف المصارعين"), "استنزاف المصارعين");
  assert.equal(editIsAnImprovement("لاستزفافه", "لاستفزافه"), false);
});
