import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("women's duals, a clipped «روزا» and the literal «تخرج من عرض» are fixed before publishing (#1743)", () => {
  for (const [bad, good] of [
    ["كان النزال قويا، حيث تبادلتا السيطرة على مجرياته.", "كان النزال قويا، حيث تبادلن السيطرة على مجرياته."],
    ["تبادلن التحية قبل أن تتعرضا لهجوم من الخلف.", "تبادلن التحية قبل أن يتعرضن لهجوم من الخلف."],
    ["قد انتزعتا اللقب، ليضعتا حدا لفترة طويلة.", "قد انتزعن اللقب، ليضعن حدا لفترة طويلة."],
    ["وقد استعادتا اللقب.", "وقد استعدن اللقب."],
    ["وواجهتا نيكيتا ليونز.", "وواجهن نيكيتا ليونز."],
    ["فازت على ثاندر روزا.\n\nثم تبادلت أميناتا وروز التحية.", "فازت على ثاندر روزا.\n\nثم تبادلت أميناتا وروزا التحية."],
    ["كوين أميناتا تخرج من عرض AEW Dynamite محتفظة ببطولة AEW TBS", "كوين أميناتا تحتفظ ببطولة AEW TBS في عرض AEW Dynamite"],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
  }
  for (const same of [
    "واجهت ثاندر روزا نايلا روز، ثم غادرت روز الحلبة.",
    "تحدثت نايلا روز عن غيابها.",
    "فاز باتيستا في مواجهتا الأخيرة.",
    "عليها أن تواجه بطلة العالم.",
  ]) assert.equal(applyCorrections(same), same);
});
