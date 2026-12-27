// INCIDENTS #1899: «باللطيف» for a mocking «cute», «نزال فرق سباعي» for seven-on-seven, «والراحل والده», «قال إن … وأن».
import { test } from "node:test";
import assert from "node:assert/strict";
import { autoFix, cuteIsMockery, lateAfterRelative, saidThatStaysInna, sidesNotTotal } from "../scripts/news-qa.ts";

test("calling a rival's comment cute is mockery", () => {
  for (const src of ["Eric Bischoff Calls MJF's Comment About AEW Surpassing WCW Nitro 'Cute,' Says", "Oh, those comments were cute."]) {
    assert.equal(cuteIsMockery("إيريك بيشوف يصف تعليق ام جيه اف بشأن AEW باللطيف.. ويؤكد", src), "إيريك بيشوف يسخر من تعليق ام جيه اف بشأن AEW.. ويؤكد");
    assert.equal(cuteIsMockery("قلل من شأن هذه التصريحات ووصفها باللطيفة، مشيرا", src), "قلل من شأن هذه التصريحات وسخر منها، مشيرا");
  }
  const kind = "نيك خان يصف إيدي هيرن بالشاب اللطيف";
  assert.equal(cuteIsMockery(kind, "Those comments were cute."), kind);
  assert.equal(cuteIsMockery("ووصفها باللطيفة", "She has a cute dog and is nice"), "ووصفها باللطيفة");
});

test("seven-on-seven is fourteen people", () => {
  assert.equal(sidesNotTotal("سيقام نزال فرق سباعي يضم", "It will be a seven-on-seven tag team match"), "سيقام نزال فرق بسبعة مصارعين في كل جانب يضم");
  assert.equal(sidesNotTotal("في نزال فرق سداسي ضد", "a six-man tag team match"), "في نزال فرق سداسي ضد");
});

test("the late father, and «قال إن … وإن»", () => {
  assert.equal(lateAfterRelative("لعائلته والراحل والده أوماغا"), "لعائلته ووالده الراحل أوماغا");
  assert.equal(lateAfterRelative("تحدث عن والده الراحل أوماغا"), "تحدث عن والده الراحل أوماغا");
  assert.equal(saidThatStaysInna("وقال ام جيه اف إن بيشوف عمل بجد لنجاح Nitro، وأن تفوق AEW صعب."), "وقال ام جيه اف إن بيشوف عمل بجد لنجاح Nitro، وإن تفوق AEW صعب.");
  assert.equal(saidThatStaysInna("قال إنه سعيد بالعودة، وأنه جاهز."), "قال إنه سعيد بالعودة، وإنه جاهز.");
  for (const s of ["قال إن بيشوف يعتقد أن العرض نجح، وأن الجمهور سعيد.", "أكد أن العرض نجح، وأن الجمهور سعيد."]) assert.equal(saidThatStaysInna(s), s);
  assert.match(autoFix("وقال إن العرض كان ناجحا جدا، وأن الجمهور كان سعيدا."), /وإن الجمهور/);
});
