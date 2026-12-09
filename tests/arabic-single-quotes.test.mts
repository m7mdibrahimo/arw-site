import { test } from "node:test";
import assert from "node:assert/strict";
import { fixArabicSingleQuotes, applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1584: «تشانينج 'ستاكس' لورينزو» and «شعر ب 'غضب بسيط'» were published with straight quotes.
test("an Arabic nickname in single quotes takes «»", () => {
  assert.equal(fixArabicSingleQuotes("وأريانا جريس، وتشانينج 'ستاكس' لورينزو."), "وأريانا جريس، وتشانينج «ستاكس» لورينزو.");
  assert.equal(fixArabicSingleQuotes("وتشانينج ‘ستاكس’ لورينزو"), "وتشانينج «ستاكس» لورينزو");
  assert.equal(fixArabicSingleQuotes("أنه شعر ب 'غضب بسيط' في البداية"), "أنه شعر «بغضب بسيط» في البداية");
  assert.ok(applyCorrections("وتشانينج 'ستاكس' لورينزو").includes("«ستاكس»"));
});

test("English quotes, YAML and text already right stay as they are", () => {
  for (const ok of ["title: 'كايلا براكستون'", "Channing 'Stacks' Lorenzo", "وتشانينج «ستاكس» لورينزو", "نجم 'WWE' الأول"]) assert.equal(fixArabicSingleQuotes(ok), ok);
});
