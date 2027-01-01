// INCIDENTS #2010 — Bobby Lashley's "spear" reached the site as «سبرير».
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { lessonsForSource } from "../scripts/editorial";

test("the spear is always «سبير», and names that look like it stay as they are", () => {
  assert.equal(applyCorrections("هزم ريكوشيه بحركة سبرير ليضمن الدخول"), "هزم ريكوشيه بحركة سبير ليضمن الدخول");
  assert.equal(applyCorrections("حركة سبيير وسبرير"), "حركة سبير وسبير");
  assert.equal(applyCorrections("شون سبيرز وإسبيريتو نيغرو"), "شون سبيرز وإسبيريتو نيغرو");
  assert.equal(applyCorrections("تعود آخر مشاركة سابقة للاشلي"), "تعود آخر مشاركة للاشلي");
  assert.match(lessonsForSource("He defeated Ricochet with a spear to earn the No. 1 entry."), /بحركة سبير/);
});
