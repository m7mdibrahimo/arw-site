import { test } from "node:test";
import assert from "node:assert/strict";
import { fixNotLastShowOfYear, nameCreditedOutlet, titleVagueTopic } from "../scripts/news-qa.ts";

test("«WrestleVotes on Fightful Select reports» names the outlet (#1828)", () => {
  const src = "WrestleVotes on Fightful Select reports, “A potential reality series has garnered support.”";
  assert.equal(nameCreditedOutlet("كشفت تقارير صحفية عن وجود توجه محتمل.", src), "كشف موقع WrestleVotes عن وجود توجه محتمل.");
  assert.equal(nameCreditedOutlet("كشفت تقارير صحفية عن وجود توجه محتمل.", "Subscribe for WrestleVotes radio."), "كشفت تقارير صحفية عن وجود توجه محتمل.");
});

test("one more edition to come: this show is not the year's last (#1828)", () => {
  const src = 'There is just one more edition of "WWE NXT" until the new year.';
  assert.equal(fixNotLastShowOfYear("شهد عرض WWE NXT الأخير قبل نهاية عام 2026 تركيزا كبيرا", src), "شهد عرض WWE NXT قبل الأخير في عام 2026 تركيزا كبيرا");
  assert.equal(fixNotLastShowOfYear("عرض WWE NXT قبل الأخير في عام 2026", src), "عرض WWE NXT قبل الأخير في عام 2026");
  assert.equal(fixNotLastShowOfYear("عرض WWE NXT الأخير في عام 2026", "The final show of 2026."), "عرض WWE NXT الأخير في عام 2026");
});

test("«تفاصيل حول …» names a topic, not the news (#1828)", () => {
  assert.ok(titleVagueTopic("تفاصيل حول برنامج واقعي محتمل يجمع بين تشيلسي غرين ومات كاردونا"));
  assert.equal(titleVagueTopic("دعم داخل TKO لإنتاج برنامج واقعي عن تشيلسي غرين ومات كاردونا"), null);
  assert.equal(titleVagueTopic("تفاصيل إصابة مشجعة على يد ام جيه اف بالخطأ في عرض AEW Full Gear"), null);
});
