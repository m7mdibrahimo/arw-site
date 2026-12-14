import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, winnersNotInMatch, checkArticle } from "../scripts/news-qa.ts";

// INCIDENTS #1655: أخطاء أخبار 14 ديسمبر 2026.
test("corrections of 14/12", () => {
  assert.equal(applyCorrections("****المواجهة العاشرة: نزال فردي****"), "**المواجهة العاشرة: نزال فردي**");
  assert.equal(applyCorrections("لتدافع عن البطولة وتغادر حافلة باللقب."), "لتدافع عن البطولة وتغادر محتفظة باللقب.");
  assert.equal(applyCorrections("دافعات غابي فورزا عن لقبها"), "دافعت غابي فورزا عن لقبها");
  assert.equal(applyCorrections("وقد استمتاعت بالعمل معه"), "وقد استمتعت بالعمل معه");
  assert.equal(applyCorrections("سأكون سعيدة جدا خوض نزال"), "سأكون سعيدة جدا بخوض نزال");
  assert.equal(applyCorrections("ورغم أن الاتحاد لم يكسم بعد هوية خصمه"), "ورغم أن الاتحاد لم يحسم بعد هوية خصمه");
  assert.equal(applyCorrections("عبارة عن إشارة استفهام"), "عبارة عن علامة استفهام");
  assert.equal(applyCorrections("وفوز بيبي بايلي لتصبح"), "وفوز بايلي لتصبح");
});

test("a singles finish that gives the win to the other wrestler is caught", () => {
  const body = "**المواجهة الأولى: نزال فردي**\n\nتبادلت ستيفاني فاكير وبايلي السيطرة. وفي النهاية، نجحت بايلي في عكس محاولة منافستها وتثبيتها لخطف الفوز.\n\n🏆 **الفائزة:** ستيفاني فاكير\n";
  assert.deepEqual(winnersNotInMatch(body), ["ستيفاني فاكير"]);
  assert.deepEqual(winnersNotInMatch(body.replace("🏆 **الفائزة:** ستيفاني فاكير", "🏆 **الفائزة:** بايلي")), []);
  // a tag team: the one who pins is a partner
  const tag = "**المواجهة الثانية: نزال فرق**\n\nنجح كروز مونتانا في تثبيت رايو أمريكانو لتحقيق الفوز.\n\n🏆 **الفائزون:** فريق ذا 946\n";
  assert.deepEqual(winnersNotInMatch(tag), []);
});

test("a closing quote mark before its opening one is caught", () => {
  const body = "وقال غيبل: كان بايج يضغط على أنفي وكان علي تقديم أداء استثنائي»«. وأضاف أنه قد ينشر صورة.\n\nفقرة ثانية طويلة بما يكفي ليقرأها الفحص كما هي دون أي مشكلة أخرى في النص.";
  const issues = checkArticle("تشاد غيبل يفكر في ترك أنفه المكسور دون علاج", body);
  assert.ok(issues.some((i: any) => i.code === "unbalanced_quotes"));
});
