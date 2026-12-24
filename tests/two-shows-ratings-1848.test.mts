import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle, fixPlainDuals } from "../scripts/news-qa.ts";

// What the bot really wrote, one per refused try of the 16 December ratings report
const written: [string, string][] = [
  ["شهد عرض AEW Dynamite وAEW Collision التمهيديان لعرض Worlds End ارتفاعا. وأقيم العرضان متتاليين يوم 16 ديسمبر 2026.", "شهد عرض AEW Dynamite وAEW Collision قبل عرض Worlds End ارتفاعا. وأقيمت العروض متتالية يوم 16 ديسمبر 2026."],
  ["قبل عرض Worlds End، وحقق العرضان أفضل أداء لهما منذ أربعة أسابيع.", "قبل عرض Worlds End، وحقق كل عرض أفضل أداء له منذ أربعة أسابيع."],
  ["شهد عرض AEW Dynamite وAEW Collision اللذان سبقا عرض Worlds End ارتفاعا، حيث حقق العرضان أعلى أرقام لهما في أربعة أسابيع.", "شهد عرض AEW Dynamite وAEW Collision قبل عرض Worlds End ارتفاعا، حيث حقق كل عرض أعلى أرقام له في أربعة أسابيع."],
  ["حيث سجل العرضان أعلى مستوياتهم في أربعة أسابيع.", "حيث سجل كل عرض أعلى مستوياته في أربعة أسابيع."],
  ["ليحقق العرضان أعلى مستوياتهم في أربعة أسابيع.", "ليحقق كل عرض أعلى مستوياته في أربعة أسابيع."],
];

test("a report on two shows together is reworded, not refused (#1848)", () => {
  for (const [bad, good] of written) {
    assert.equal(fixPlainDuals(bad), good);
    assert.equal(fixPlainDuals(good), good);
    const dual = checkArticle("نسب مشاهدة عروض AEW", good).filter((i: any) => /dual/.test(i.code));
    assert.deepEqual(dual, []);
  }
});

test("other sentences stay as written (#1848)", () => {
  for (const s of ["حقق عرض AEW Dynamite أعلى أرقام له.", "أقيم عرض AEW Collision يوم السبت.", "شهد العرض أحداثا كثيرة لهم."]) assert.equal(fixPlainDuals(s), s);
});
