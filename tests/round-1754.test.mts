import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, fixOfferedHelp, tonightInTitle } from "../scripts/news-qa.ts";

const now = Date.parse("2026-12-17T19:16:00Z");
test("the date of a media call is not the show's night, and «في 17 ديسمبر» never becomes «في الليلة» (#1754)", () => {
  const right = "أبرز تصريحات توني خان في المكالمة الإعلامية لعرض AEW Worlds End";
  for (const tail of [" في 17 ديسمبر 2026", " الليلة 17 ديسمبر 2026", " يوم 17 ديسمبر", " في الليلة", ""]) assert.equal(tonightInTitle(right + tail, now), right);
  assert.equal(tonightInTitle("بطاقة عرض AEW Dynamite في 17 ديسمبر", now), "بطاقة عرض AEW Dynamite الليلة");
  assert.equal(tonightInTitle("بطاقة عرض AEW Dynamite في 23 ديسمبر", now), "بطاقة عرض AEW Dynamite في 23 ديسمبر");
});

test("help that was offered is not help that was asked for (#1754)", () => {
  const src = "a female trainer approached him and offered to lend a hand. “Hey, can I help you stretch?”";
  assert.equal(fixOfferedHelp("اقتربت منه مدربة وتطلب مساعدته، ثم", src), "اقتربت منه مدربة وتعرض عليه المساعدة، ثم");
  assert.equal(fixOfferedHelp("اقتربت وتطلب مساعدته", "She asked him for help."), "اقتربت وتطلب مساعدته");
});

test("wording that reached the site is repaired (#1754)", () => {
  for (const [bad, good] of [
    ["التي أقيمت في صالة والت ديزني وورلد", "التي أقيمت في منتجع والت ديزني وورلد"],
    ["إضافة إلى دفاع بطولة الولايات المتحدة تريك ويليامز عن لقبه أمام داميان بريست", "إضافة إلى دفاع بطل الولايات المتحدة تريك ويليامز عن لقبه أمام داميان بريست"],
    ["تحالفت غرين مع بايج ليهزمن الثنائي المكون من بليك مونرو وتيفاني ستراتون", "تحالفت غرين مع بايج للفوز على بليك مونرو وتيفاني ستراتون"],
    ["لورين هاشيان التي كانت رفيقته عاطفيا وقتها، لتضبطه", "لورين هاشيان التي كانت صديقته وقتها، لتضبطه"],
    ["مبلغ يقارب 140 ألف دولار تقريبا.", "مبلغ يقارب 140 ألف دولار."],
    ["الوثائقي وتنزعج لمواصلة العمل بشكل طبيعي", "الوثائقي وتعتزم مواصلة العمل بشكل طبيعي"],
    ["للجمع بين مسيرة كاملة في الحلبات وأخرى في عالم التمثيل دون التخلي عن أي منهم.", "للجمع بين مسيرة كاملة في الحلبات وأخرى في عالم التمثيل في الوقت نفسه."],
  ]) {
    assert.equal(applyCorrections(bad), good);
    assert.equal(applyCorrections(good), good);
    assert.deepEqual(checkArticle("عنوان", good).filter(i => /^dual/.test(i.code)), []);
  }
  for (const fine of ["دفاع بطل العالم سيث رولينز عن لقبه", "نجح في دفاع بطولة العالم، وتحدث عن لقبه"]) assert.equal(applyCorrections(fine), fine);
});
