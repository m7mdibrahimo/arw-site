import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, sameFirstNameRestored, snapTagsToStoryNames, wrestlerNotInSource } from "../scripts/news-qa.ts";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
const pad = " The first episode of WWE Friday Night SmackDown in 2027 is a taped show. The matches took place on December 28th at the Benchmark International Arena in Tampa, Florida, and will air on January 1st.";

test("«ري ميستيريو» for the source's Rey Fenix is caught and put right (SmackDown card, INCIDENTS #2034)", () => {
  const src = "WWE United States Championship: Damian Priest (c) vs. Rey Fenix." + pad;
  const wrong = "نزال على بطولة الولايات المتحدة بين البطل داميان بريست وري ميستيريو.";
  assert.deepEqual(wrestlerNotInSource(wrong, src, names), ["Rey Mysterio"]);
  const right = sameFirstNameRestored(wrong, wrong, src, names);
  assert.equal(right, "نزال على بطولة الولايات المتحدة بين البطل داميان بريست وري فينيكس.");
  assert.deepEqual(wrestlerNotInSource(right, src, names), []);
  // the source names Mysterio too, or names no other Rey: nothing to refuse
  assert.deepEqual(wrestlerNotInSource(wrong, src + " Rey Mysterio is next.", names), []);
  assert.deepEqual(wrestlerNotInSource(wrong, "WWE United States Championship: Damian Priest (c) vs. Rey." + pad, names), []);
});

test("a television title is no relative of another championship (Elayna Black, INCIDENTS #2034)", () => {
  const src = "Black recently captured the TNA Knockouts Television Championship, recreating Punk's famous 2011 WWE Championship photo." + pad;
  assert.deepEqual(wrestlerNotInSource("فازت مؤخرا على بطولة التلفزيون للسيدات في TNA.", src, names), []);
});

test("one man is no team, «I Quit» keeps its name, an invented promotion is no tag (Wrestling Open results, INCIDENTS #2034)", () => {
  assert.equal(applyCorrections("هزم فريق Ichiban، وبراذر غريتنس كلا من فريق 23 Hazard، وبيتر جياني"), "هزم إتشيبان، وبراذر غريتنس كلا من 23 Hazard، وبيتر جياني");
  assert.equal(applyCorrections("نزال فرق من نوع استسلم أو انسحب"), "نزال فرق بنظام I Quit");
  assert.deepEqual(snapTagsToStoryNames(["إي دبليو في", "سي ام بانك", "ام جيه اف"], "عنوان", "فاز ام جيه اف.", names), ["سي ام بانك", "ام جيه اف"]);
});
