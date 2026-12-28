// INCIDENTS #1922: «تاريخهم معا وفوزهم» was written about Paige and AJ Lee; the women-only rule knew only six words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { womenOnlyTheirs } from "../scripts/news-qa.ts";

test("«تاريخهم» and «فوزهم» about women only become feminine", () => {
  const s = "كشفت بايج عن رغبتها في إعادة إحياء الشراكة مع إيه جيه لي متى ما قررت العودة إلى عروض WWE، مستعرضة تاريخهم معا وفوزهم في عرض WrestleMania 31 ضد نيكي وبري بيلا.";
  const out = womenOnlyTheirs(s);
  assert.ok(out.includes("تاريخهن معا وفوزهن في"), out);
  assert.equal(womenOnlyTheirs(out), out);
});

test("men and mixed names keep «تاريخهم» and «فوزهم»", () => {
  for (const s of [
    "تحدث كودي رودز عن رومان رينز وتاريخهم معا وفوزهم باللقب.",
    "تحدثت بايج عن تريبل إتش وإيه جيه لي وتاريخهم معا.",
    "تحدثت بايج وإيه جيه لي عن الجماهير وتاريخهم مع العروض.",
  ]) assert.equal(womenOnlyTheirs(s), s);
});
