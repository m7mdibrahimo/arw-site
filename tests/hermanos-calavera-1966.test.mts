// INCIDENTS #1966 — the team Hermanos Calavera («Calaveras») published as one wrestler, and under several names.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { applyNamesGlossary } from "../scripts/fightful-watcher";

const pair = "(كالافيرا جونيور الأول وكالافيرا جونيور الثاني)";
test("the Calavera team has one Arabic name", () => {
  assert.equal(applyCorrections(`على فريق يوتاني وكالافيرا ${pair}`), `على فريق يوتاني والإخوة كالافيرا ${pair}`);
  assert.equal(applyCorrections(`على فريق إيرمانوس كالافيرا ${pair}`), `على فريق الإخوة كالافيرا ${pair}`);
  assert.equal(applyCorrections(`فريق الإخوة كالافيرا ${pair}`), `فريق الإخوة كالافيرا ${pair}`);
  assert.match(applyNamesGlossary("فاز فريق Hermanos Calavera بالنزال"), /فريق الإخوة كالافيرا بالنزال/);
});
test("a single Calavera Jr. stays himself", () => {
  assert.equal(applyCorrections("فوز يوتاني وكالافيرا جونيور"), "فوز يوتاني وكالافيرا جونيور");
});
