import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, titleVagueTopic, videoNotPhoto } from "../scripts/news-qa.ts";

test("«كواليس تأثير/رد فعل …» headlines that hide the news are vague (#1819)", () => {
  assert.ok(titleVagueTopic("كواليس تأثير إصابة بانديدو على خطط بطولة Continental Classic في اتحاد AEW"));
  assert.ok(titleVagueTopic("كواليس رد فعل WWE تجاه قبلة سي ام بانك وسيث رولينز في عرض WrestlePalooza"));
  assert.ok(titleVagueTopic("كواليس ردود الفعل داخل اتحاد AEW على لقطة شرب الدماء في عرض AEW Full Gear"));
  assert.equal(titleVagueTopic("تقرير: إصابة بانديدو لم تغير خطط AEW لبطولة Continental Classic وفوز جون موكسلي"), null);
  assert.equal(titleVagueTopic("كواليس غياب غرايسون والر عن مدينة بيرث خلال أيام عرض WWE Wrestlepalooza"), null);
});

test("a posted video is not «صورة» (#1819)", () => {
  const src = "He also posted a video of his badly swollen and discolored ankle.";
  assert.equal(videoNotPhoto("نشر بانديدو لاحقا صورة لكاحله المتورم", src), "نشر بانديدو لاحقا مقطع فيديو لكاحله المتورم");
  const kept = "نشر بانديدو صورة لكاحله";
  assert.equal(videoNotPhoto(kept, "He posted a photo of his ankle."), kept);
  assert.equal(videoNotPhoto(kept, src + " He shared a picture too."), kept);
  assert.equal(videoNotPhoto("نشرت صورة جديدة", src), "نشرت صورة جديدة");
});

test("«cost them some money» is corrected (#1819)", () => {
  assert.equal(applyCorrections("وإذا كنت WWE، فستكلفهم بعض الأموال"), "وإذا كنت مكان WWE، فاجعلهم يخسرون بعض المال");
});
