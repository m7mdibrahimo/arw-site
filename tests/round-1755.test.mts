import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

test("a dual repaired by the copy editor never leaves another dual or the two names twice (#1755)", () => {
  for (const [bad, good] of [
    ["عرض AEW Dark وDark: Elevation، حيث وفرا فرصا للمصارعين", "عرض AEW Dark وDark: Elevation، مما وفر فرصا للمصارعين"],
    ["يستعد أليكس شيلي وكريس سابين لخوض مواجهة مرتقبة في عرض AEW Worlds End، حيث سينافس أليكس شيلي وكريس سابين فريق ذا يانغ باكس", "يستعد أليكس شيلي وكريس سابين لخوض مواجهة مرتقبة في عرض AEW Worlds End، حيث سينافسون فريق ذا يانغ باكس"],
    ["في نزال يجمعهم بمعيار النزالات التقليدية للمرة الأولى", "في نزال فرق عادي يجمعهم للمرة الأولى"],
    ["انسحاب دانيال غارسيا ووكذلك توماسو تشامبا", "انسحاب دانيال غارسيا وكذلك توماسو تشامبا"],
    ["لمناقشة طلب إلزامي تقدم به دفاع كايزر للحصول على السجلات الطبية", "لمناقشة طلب تقدم به دفاع كايزر لإلزام الادعاء بتسليم السجلات الطبية"],
  ]) {
    assert.equal(applyCorrections(bad), good);
    assert.equal(applyCorrections(good), good);
  }
  for (const fine of ["هي ووالدها ووصل ووضع", "يستعد كودي رودز لخوض نزال، حيث سيواجه راندي أورتن"]) assert.equal(applyCorrections(fine), fine);
  assert.ok(checkArticle("عنوان", "قال إن البرنامجين وفرا فرصا للمصارعين").some((i) => i.code === "dual_form"));
});
