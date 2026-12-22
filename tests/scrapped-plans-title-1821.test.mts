import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nameTheProgramme, titleVagueTopic } from "../scripts/news-qa.ts";

test("«تكشف تفاصيل خطط …» headlines that hide the news are vague (#1821)", () => {
  assert.ok(titleVagueTopic("تقارير تكشف تفاصيل خطط جيمي فالون الملغاة لاستضافة عرض WrestleMania"));
  for (const ok of ["كاتب سابق في WWE: جيمي فالون انسحب من تقديم عرض WrestleMania 34 بسبب كيد روك",
    "سبايك دادلي يكشف تفاصيل توقيعه عقد أساطير مع WWE"]) assert.equal(titleVagueTopic(ok), null);
});

test("a podcast the source names is named (#1821)", () => {
  const body = "أوضح راينمان، خلال حديثه في أحد برامج البودكاست، أن الخطط كانت جاهزة.";
  assert.equal(nameTheProgramme(body, "He left. Speaking on the Two Man Power Trip of Wrestling podcast, former WWE writer Jon Rineman was discussing it."),
    "أوضح راينمان، خلال حديثه في بودكاست Two Man Power Trip of Wrestling، أن الخطط كانت جاهزة.");
  assert.equal(nameTheProgramme(body, "Speaking on a podcast, Rineman said so."), body);
});

test("«كان قريب» and «الفقرة تعرضت لضغط» corrections (#1821)", () => {
  assert.equal(applyCorrections("فالون كان قريب للغاية من استضافة العرض"), "فالون كان قريبا للغاية من استضافة العرض");
  assert.equal(applyCorrections("وأوضح جو أن الفقرة تعرضت لضغط زمني كبير"), "وأوضح جو أن وقت الفقرة تم اختصاره كثيرا");
  assert.equal(applyCorrections("كان قريبا من الفوز"), "كان قريبا من الفوز");
});

test("a podcast named in quotes is named too (#1821)", () => {
  assert.equal(nameTheProgramme("خلال استضافته في أحد برامج البودكاست.", 'MJF proclaimed during an appearance on the "Soder Podcast." He laughed.'), "خلال استضافته في بودكاست Soder.");
  assert.equal(nameTheProgramme("خلال حديثه في أحد برامج البودكاست.", 'JBL said during an episode of the "Something To Wrestle" podcast.'), "خلال حديثه في بودكاست Something To Wrestle.");
});
