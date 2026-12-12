import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1637: Fury/Bakole/Seth spellings, «الردة», «ليكافظ» and heavy literal words in four stories.
test("names keep their glossary spelling", () => {
  assert.equal(applyCorrections("ضمن بطاقة فوري ضد جوشوا"), "ضمن بطاقة فيوري ضد جوشوا");
  assert.equal(applyCorrections("عرض تايسون فوري ضد أنتوني جوشوا"), "عرض تايسون فيوري ضد أنتوني جوشوا");
  assert.equal(applyCorrections("سقط أمام مارتن باكول في الجولة"), "سقط أمام مارتن باكولي في الجولة");
  assert.equal(applyCorrections("مارتن باكولي فاز"), "مارتن باكولي فاز");
  assert.equal(applyCorrections("قبلة سي ام بانك وستيف رولينز"), "قبلة سي ام بانك وسيث رولينز");
});
test("wrong or heavy words are replaced", () => {
  assert.equal(applyCorrections("تأتي هذه الردة بعدما فاجأ"), "يأتي هذا الرد بعدما فاجأ");
  assert.equal(applyCorrections("لم يكن يشرب ليكافظ على لياقته"), "لم يكن يشرب ليحافظ على لياقته");
  assert.equal(applyCorrections("تناول معه مشروبا روحيا"), "تناول معه مشروبا كحوليا");
  assert.equal(applyCorrections("لتزامنها مع أيام عرض كوشيلا الموسيقي"), "لتزامنها مع كوتشيلا الموسيقي");
  assert.equal(applyCorrections("القمصان والقلنسوات والقبعات"), "القمصان والسترات ذات القبعة والقبعات");
  assert.equal(applyCorrections("وشارك بإشعار قصير"), "وشارك بعد استدعاء متأخر");
});
