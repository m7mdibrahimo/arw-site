import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, lostNotStripped, nameCreditedOutlet, nameTheProgramme, titleVagueTopic } from "../scripts/news-qa.ts";
import { federationIsIndie } from "../scripts/fightful-watcher.ts";

test("the one outlet the source credits is named (#1824)", () => {
  const src = "According to WrestleVotes on Fightful Select, a WWE source indicated that both are headed to NXT.";
  assert.equal(nameCreditedOutlet("تشير تقارير صحفية إلى احتمالية انتقال سلاتر.", src), "يشير موقع WrestleVotes إلى احتمالية انتقال سلاتر.");
  assert.equal(nameCreditedOutlet("وبحسب تقارير صحفية، يرى البعض ذلك.", src), "وبحسب موقع WrestleVotes، يرى البعض ذلك.");
  assert.equal(nameCreditedOutlet("كشفت تقارير صحفية عن تفاصيل الحادث.", "According to Super Luchas, Octagón was hurt."), "كشف موقع Super Luchas عن تفاصيل الحادث.");
  const two = "According to WrestleVotes, yes. Dave Meltzer said no.";
  assert.equal(nameCreditedOutlet("وبحسب تقارير صحفية، نعم.", two), "وبحسب تقارير صحفية، نعم.");
});

test("a title dropped in a match is lost, not given away (#1824)", () => {
  const src = "The 22-year-old dropped the TNA World Championship to Jeff Hardy.";
  assert.equal(lostNotStripped("وتنازله عن بطولة TNA العالمية لصالح جيف هاردي مؤخرا", src), "وخسارته بطولة TNA العالمية أمام جيف هاردي مؤخرا");
  assert.equal(lostNotStripped("تنازل سلاتر عن اللقب لصالح جيف هاردي", src), "خسر سلاتر اللقب أمام جيف هاردي");
  assert.equal(lostNotStripped("تنازل سلاتر عن اللقب لصالح جيف هاردي", "He relinquished the title."), "تنازل سلاتر عن اللقب لصالح جيف هاردي");
});

test("«Speaking to A and B on Show,» names the show (#1824)", () => {
  assert.equal(nameTheProgramme("وفي تصريحات صحفية، سئلت مونرو.", "They differ. Speaking to Donnie DaSilva and Jimmy Korderas on Huge Pop, Monroe was asked."), "وفي برنامج Huge Pop، سئلت مونرو.");
});

test("headlines that hide what was said or the result are vague (#1824)", () => {
  assert.ok(titleVagueTopic("شينا باسلر تكشف تواصل روندا روزي مع فريق إبداع WWE بسبب قصر وقت قسم السيدات"));
  assert.ok(titleVagueTopic("جاكسون دريك يحصل على مساعدة للدفاع عن بطولة WWE NXT لأمريكا الشمالية"));
  for (const ok of ["شينا باسلر: روندا روزي أبلغت WWE باستعدادها للرحيل بسبب تقليص وقت السيدات",
    "جاكسون دريك يحتفظ ببطولة WWE NXT لأمريكا الشمالية بمساعدة مايكا لوكوود",
    "جاكسون دريك يتلقى مساعدة من فريق فانيتي بروجيكت ليحتفظ بلقب أمريكا الشمالية في عرض NXT TLC"]) assert.equal(titleVagueTopic(ok), null);
});

test("an AAA story that never names AEW is not AEW (#1824)", () => {
  assert.deepEqual(federationIsIndie("AEW", ["AEW", "AAA", "سينتيلا"], "Before AAA confirmed that the wrestler had passed away."), { federation: "INDIE", tags: ["AAA", "سينتيلا"] });
  assert.equal(federationIsIndie("WWE", ["WWE"], "The AAA star will be on WWE NXT.").federation, "WWE");
  assert.equal(federationIsIndie("AEW", ["AEW"], "He signed a new deal.").federation, "AEW");
});

test("corrections (#1824)", () => {
  assert.equal(applyCorrections("مستخدمو الإنترنت يتمتعون بذكاء منخفض"), "مستخدمو الإنترنت ذكاؤهم محدود");
  assert.equal(applyCorrections("مونستهر كلاون"), "مونستر كلاون");
});
