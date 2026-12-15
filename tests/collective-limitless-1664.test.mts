import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCorrections } from "../scripts/news-qa.ts";
import { applyProofEdits, editBorrowsAName } from "../scripts/editorial.ts";

// INCIDENTS #1664: أخبار 2026-12-14 و15.
test("The Collective and Limitless stay English in the glossary and in corrections", () => {
  const g = JSON.parse(readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
  assert.equal(g["The Collective"], "The Collective");
  assert.equal(g["Limitless"], "Limitless");
  assert.equal(applyCorrections("ضمن فعاليات ذا كوليكتيف 2027 التابعة لاتحاد GCW"), "ضمن فعاليات The Collective 2027 التابعة لاتحاد GCW");
  assert.equal(applyCorrections("عرض ليمتلس Wrestling"), "عرض Limitless Wrestling");
});

test("the two tag teams of the Limitless report are spelled right", () => {
  assert.equal(applyCorrections("فريق MSP (داففني ديفيل وايلد أغرو)"), "فريق MSP (دافني ديفيل وأيدن أغرو)");
  assert.equal(applyCorrections("(بي آر جي أوكس آدامز)"), "(بي آر جي وأوكس آدامز)");
  assert.equal(applyCorrections("لايلا وايلد"), "لايلا وايلد");
});

test("without the source, a name is never swapped for another wrestler's name", () => {
  const body = "هزم فريق (سام وايدن براون) فريق آخر. هزمت لايلا وايلد منافستها.";
  const edit = { field: "body" as const, find: "سام وايدن براون", replace: "سام وايلد براون", reason: "" };
  assert.equal(applyProofEdits({ title: "عنوان", body, tags: [] }, [edit]).article.body, body);
  assert.equal(editBorrowsAName("كيندال غري", "كيندال غراي", "فازت كيندال غراي على كيندال غري"), false); // a full approved name
  assert.equal(editBorrowsAName("خصخها آرون", "خصمها آرون", body), false); // an ordinary typo
  assert.equal(editBorrowsAName("ساي دايلي", "سكاي دايلي", body), false); // a typo in a name nobody else here has
});
