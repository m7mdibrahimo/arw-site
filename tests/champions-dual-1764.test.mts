import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, spelledAgesToDigits } from "../scripts/news-qa.ts";

const dual = (body: string) => checkArticle("عنوان الخبر", body).filter((i: any) => /^dual/.test(i.code));

test("the women's tag champions named by their title are plural (#1764)", () => {
  for (const [bad, good] of [
    ["وتحدثت بطلتا AEW العالمي للفرق للسيدات عن العرض.", "وتحدثت حاملات لقب AEW العالمي للفرق للسيدات عن العرض."],
    ["تحدثت بطلتا AEW العالمية للفرق للسيدات عن العرض.", "تحدثت حاملات لقب AEW العالمي للفرق للسيدات عن العرض."],
    ["أكدت بطلتا AEW للفرق للسيدات أن العرض كبير.", "أكدت بطلات AEW للفرق للسيدات أن العرض كبير."],
    ["تحدثت حاملتا لقب AEW العالمي للفرق للسيدات.", "تحدثت حاملات لقب AEW العالمي للفرق للسيدات."],
    ["وسط ترقب لما إذا كانتا ستدخلان ملعب SoFi Stadium.", "وسط ترقب لما إذا كن سيدخلن ملعب SoFi Stadium."],
  ]) {
    assert.equal(applyCorrections(bad), good);
    assert.equal(applyCorrections(good), good);
    assert.deepEqual(dual(good), []);
  }
});

test("wrestlers in the dual after «حيث», «المصارعان», «يتعرضان» (#1764)", () => {
  assert.equal(applyCorrections("قرب الفندق، حيث شاهدا إيه جيه ستايلز."), "قرب الفندق، حيث شاهدوا إيه جيه ستايلز.");
  assert.equal(applyCorrections("حيث أكدا أن عضوا ثالثا سينضم."), "حيث أكدوا أن عضوا ثالثا سينضم.");
  assert.equal(applyCorrections("كادا يتعرضان للاعتقال."), "كادا يتعرضون للاعتقال.");
  assert.equal(applyCorrections("من المقرر أن يظهر المصارعان في العروض."), "من المقرر أن يظهر المصارعون في العروض.");
  assert.doesNotMatch(applyCorrections("كاد المصارعان ديفون دادلي وساموا جو أن يدخلوا السجن."), /المصارعان/);
});

test("tens of thousands in words (#1764)", () => {
  assert.equal(spelledAgesToDigits("أمام أكثر من ثمانين ألف متفرج."), "أمام أكثر من 80 ألف متفرج.");
  assert.equal(spelledAgesToDigits("أمام أكثر من ثمانين 1000 متفرج."), "أمام أكثر من 80 ألف متفرج.");
  assert.equal(spelledAgesToDigits("أمام خمسة وسبعين ألف مشجع."), "أمام 75 ألف مشجع.");
  assert.equal(spelledAgesToDigits("أمام مائة ألف مشجع."), "أمام 100 ألف مشجع.");
  assert.equal(spelledAgesToDigits("أمام ألف مشجع."), "أمام 1000 مشجع.");
});

test("«دخلا كافيا» is income, «دخلا الحلبة» is still a dual (#1764)", () => {
  assert.deepEqual(dual("قال إن اتحاد AEW يحقق دخلا كافيا من التذاكر."), []);
  assert.ok(dual("فازا ثم دخلا الحلبة معا.").length > 0);
});
