import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";
import { applyNamesGlossary } from "../scripts/fightful-watcher.ts";

test("duals that refused the SmackDown title bout and the Hardys stories in every try are reworded (#1730)", () => {
  for (const [bad, good] of [
    ["فريق ذا هارديز يتصدران عرض House Of Glory Culture Clash يوم 9 أبريل", "فريق ذا هارديز يتصدر عرض House Of Glory Culture Clash يوم 9 أبريل"],
    ["أعلن اتحاد House of Glory عن تصدر الأسطورتين مات هاردي وجيف هاردي عرض Culture Clash.", "أعلن اتحاد House of Glory عن تصدر مات هاردي وجيف هاردي عرض Culture Clash."],
    ["مات هاردي وجيف هاردي يتصدران العرض.", "مات هاردي وجيف هاردي يتصدرون العرض."],
    ["شارلوت فلير وتايتوم باكسلي ستدافعان عن اللقب.", "شارلوت فلير وتايتوم باكسلي سيدافعن عن اللقب."],
    ["بعد الهجوم المباغت الذي تعرضت له البطلتان قبل أربعة عشر يوما.", "بعد الهجوم المباغت الذي تعرضت له البطلات قبل أربعة عشر يوما."],
    ["حافظ الفريق (البطلان) على ألقابهم بعد الفوز.", "حافظ الفريق (الأبطال) على ألقابهم بعد الفوز."],
    ["كانت الجماهير مع البطلين في العرض وخارجه.", "كانت الجماهير مع الأبطال في العرض وخارجه."],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => i.code.startsWith("dual_")), []);
  }
});

test("a name inside an English name with a capital «Of» stays English (#1730)", () => {
  assert.equal(applyNamesGlossary("يتصدر عرض House Of Glory Culture Clash"), "يتصدر عرض House Of Glory Culture Clash");
  assert.equal(applyNamesGlossary("هزم Jeff Hardy في العرض"), "هزم جيف هاردي في العرض");
});

test("two names glued over the «و» between them are parted (#1730)", () => {
  assert.equal(applyCorrections("فاز (رين يوشينوووتومي تشان) على الفريق"), "فاز (رين يوشينو وتومي تشان) على الفريق");
  assert.equal(applyCorrections("هزم كزافييه ووودز خصمه"), "هزم كزافييه ووودز خصمه");
});
