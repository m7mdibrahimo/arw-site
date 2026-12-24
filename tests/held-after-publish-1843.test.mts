import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, healthReasonNotInSource, heldAfterPublish } from "../scripts/news-qa.ts";

const src = "On Wednesday's episode of WWE Main Event, Sol Ruca announced that she will compete on the January 11 episode of WWE Raw. The title was vacated this past Monday as IYO SKY is out for the foreseeable future.";
const post = "2026-12-24T01:56:49.463Z";

test("a show already held is never dated after the story (#1843)", () => {
  const bad = "خلال عرض WWE Main Event الذي أقيم يوم 25 ديسمبر، عن مشاركتها";
  assert.equal(heldAfterPublish(bad, src, post), "خلال عرض WWE Main Event الذي أقيم يوم 23 ديسمبر، عن مشاركتها");
  assert.equal(heldAfterPublish(bad, "Ruca announced it on Main Event.", post), "خلال عرض WWE Main Event الذي أقيم، عن مشاركتها");
  assert.equal(heldAfterPublish(bad, src + " It airs December 25.", post), bad);
  for (const ok of ["العرض الذي أقيم يوم 21 ديسمبر في واشنطن", "العرض الذي أقيم يوم 24 ديسمبر", "عرض RAW المقرر إقامته يوم 11 يناير", "العرض الذي أقيم يوم 25 ديسمبر 2025"]) assert.equal(heldAfterPublish(ok, src, post), ok);
  assert.equal(heldAfterPublish("العرض الذي أقيم يوم 25 ديسمبر", src, "2026-12-26T01:00:00Z"), "العرض الذي أقيم يوم 25 ديسمبر");
  assert.equal(heldAfterPublish("العرض الذي أقيم يوم 3 يناير", "On Friday's episode of SmackDown, he won.", "2027-01-02T03:00:00Z"), "العرض الذي أقيم يوم 1 يناير");
});

test("«لأسباب مرضية» only when the source speaks of health (#1843)", () => {
  const bad = "بعد غياب آيو سكاي عن الحلبات لأسباب مرضية لفترة غير محددة.";
  assert.equal(healthReasonNotInSource(bad, src), "بعد غياب آيو سكاي عن الحلبات لفترة غير محددة.");
  for (const s of ["", "She is dealing with an injury.", "She has health issues."]) assert.equal(healthReasonNotInSource(bad, s), bad);
});

test("Black Arrow, «my two favorites» and «earn his shot» (#1843)", () => {
  assert.equal(applyCorrections("واعتزال حركة السهم الأسود"), "واعتزال حركة بلاك آرو");
  assert.equal(applyCorrections("عرض Double or Nothing هما عرضا المفضلان شخصيا."), "عرض Double or Nothing من عروضه المفضلة.");
  assert.equal(applyCorrections("مؤكدا أن عليه استحقاق فرصته أولا"), "مؤكدا أن عليه أن يستحق فرصته أولا");
});
