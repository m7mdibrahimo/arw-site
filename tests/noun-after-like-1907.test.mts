// INCIDENTS #1907: a past verb after «مثل», «مشابها إياه», «هتافات الصاخبين», «عضوا فريق» for women, «ملعب» for an Arena.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, championNotInSource } from "../scripts/news-qa.ts";

test("the wrong forms are corrected", () => {
  for (const [bad, good] of [
    ["أحداثا كبرى مثل انتزع توماسو تشامبا لقب البطولة", "أحداثا كبرى مثل انتزاع توماسو تشامبا لقب البطولة"],
    ["برابط توأم الروح، مشابها إياه بالنجم ستيف أوستن", "برابط توأم الروح، مشبها إياه بالنجم ستيف أوستن"],
    ["وهو يقبل خصومه وسط هتافات الصاخبين، معتبرا", "وهو يقبل خصومه وسط هتافات الجماهير الصاخبة، معتبرا"],
    ["تسعى فيه عضوا فريق ذا جادجمنت داي", "تسعى فيه عضوات فريق ذا جادجمنت داي"],
    ["والذي سيحتضنه ملعب Benchmark International Arena في مدينة تامبا", "والذي ستحتضنه صالة Benchmark International Arena في مدينة تامبا"],
    ["يقام في ملعب Benchmark International Arena", "يقام في صالة Benchmark International Arena"],
  ]) assert.equal(applyCorrections(bad), good);
});

test("right sentences stay as they are", () => {
  for (const s of ["وتصبح عضوا في فريق ذا جادجمنت داي", "في ملعب Allianz Arena", "في ملعب Rogers Centre في تورونتو", "كان مشابها له", "مثل انتزاع اللقب", "يسعى عضوا فريق"]) {
    if (s === "يسعى عضوا فريق") assert.ok(!applyCorrections(s).includes("عضوات"));
    else assert.equal(applyCorrections(s), s);
  }
});

test("nobody is called the WWE champion unless the source says it", () => {
  const src = "The former WWE head writer said WWE is giving The American Nightmare something to do. Corbin, the former United States Champion, wants into the championship picture. Gable became the Intercontinental Champion.";
  assert.equal(championNotInSource("لفت أنظار بطل WWE كودي رودز، الذي أكد", src), "لفت أنظار نجم WWE كودي رودز، الذي أكد");
  assert.equal(championNotInSource("بل تمنح بطل اتحاد WWE شيئا يفعله", src), "بل تمنح نجم WWE شيئا يفعله");
  for (const s of ["بطل WWE السابق كودي رودز", "بطل WWE للفرق", "بطل WWE NXT"]) assert.equal(championNotInSource(s, src), s);
  assert.equal(championNotInSource("بطل WWE بلا منازع سامي زين", "Undisputed WWE Champion Sami Zayn"), "بطل WWE بلا منازع سامي زين");
  assert.equal(championNotInSource("بطل WWE سامي زين", "Zayn won the WWE title in September"), "بطل WWE سامي زين");
});
