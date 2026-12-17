import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

test("duals that refused the Aminata TBS story and the Darby Allin TNT story are reworded (#1742)", () => {
  for (const [bad, good] of [
    ["رغم الاحترام المتبادل بين المصارعتين، شهد النزال منافسة قوية.", "رغم الاحترام المتبادل بين المصارعات، شهد النزال منافسة قوية."],
    ["تعرضت لهجوم من فريق ديفاين دومينيون، اللتين تركتاهم ممددتين على الحلبة.", "تعرضت لهجوم من فريق ديفاين دومينيون، اللواتي تركنهن ممددات على الحلبة."],
    ["وكان نايت وبيلي قد تواجها مؤخرا في بطولة Continental Classic.", "وكان نايت وبيلي قد تواجهوا مؤخرا في بطولة Continental Classic."],
    ["وكان كيفن نايت ومايك بيلي قد التقيا مؤخرا.", "وكان كيفن نايت ومايك بيلي قد التقوا مؤخرا."],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => i.code.startsWith("dual_")), []);
  }
  const same = "وكان نايت قد واجهها من قبل.";
  assert.equal(applyCorrections(same), same);
});
