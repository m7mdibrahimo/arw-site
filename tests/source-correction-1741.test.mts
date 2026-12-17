import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceSwappedName } from "../scripts/fightful-watcher.ts";
import { applyCorrections } from "../scripts/news-qa.ts";

const names = { "Jon Moxley": "جون موكسلي", "Orange Cassidy": "أورانج كاسيدي", "Jay White": "جاي وايت", "Adam Page": "آدم بيدج", "Hangman Page": "هانغمان بيدج", "Royal Rumble": "Royal Rumble" };

test("the source put another wrestler in its headline after we published (#1741)", () => {
  const was = "Jon Moxley To Face Orange Cassidy In Continental Classic Gold League Semifinals At AEW Worlds End";
  assert.equal(sourceSwappedName(was, "Jon Moxley To Face Jay White In Continental Classic Semifinals At AEW Worlds End", names), true);
  // reworded, a name added, or the same man under another name: the story stays as it is
  assert.equal(sourceSwappedName(was, "Orange Cassidy Vs. Jon Moxley Set For AEW Worlds End", names), false);
  assert.equal(sourceSwappedName("Jon Moxley Set For Worlds End", "Jon Moxley &#038; Jay White Set For Worlds End", names), false);
  assert.equal(sourceSwappedName("Adam Page Set For Worlds End", "Hangman Page Set For Worlds End", names), false);
});

test("wording of the Dynamite/Collision report (#1741)", () => {
  assert.equal(applyCorrections("هزم فريق ذا دينجرس نيو ليفل وإيليا دراغونوف كلا من فريق ذا دون كاليس فاميلي."), "هزم فريق ذا دينجرس نيو ليفل وإيليا دراغونوف فريق دون كاليس فاميلي.");
  assert.equal(applyCorrections("هزم الفريق كلا من فريق ألفا وفريق سيجما."), "هزم الفريق كلا من فريق ألفا وفريق سيجما.");
  assert.equal(applyCorrections("احتفظت الملكة أميناتا بلقبها في دوري Continental Classic."), "احتفظت كوين أميناتا بلقبها في بطولة Continental Classic.");
  assert.equal(applyCorrections("نتائج عرض AEW Dynamite (16 ديسمبر 2026): تغطية مباشرة ومحدثة"), "نتائج عرض AEW Dynamite (16 ديسمبر 2026)");
});
