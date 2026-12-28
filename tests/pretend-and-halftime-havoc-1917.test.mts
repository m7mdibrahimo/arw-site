// INCIDENTS #1917: «فرضت عليهم تظاهرهم بالثراء», and the source's own typo «Havoc Havoc» for the show Halftime Havoc.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«فرضت عليهم تظاهرهم» becomes «فرضت عليهم التظاهر»", () => {
  assert.equal(applyCorrections("لكن القواعد فرضت عليهم تظاهرهم بالثراء أمام الجماهير"), "لكن القواعد فرضت عليهم التظاهر بالثراء أمام الجماهير");
  assert.equal(applyCorrections("انتقد الجمهور تظاهرهم بالثراء"), "انتقد الجمهور تظاهرهم بالثراء");
});

test("the show's name is Halftime Havoc", () => {
  assert.equal(applyCorrections("عرض Holiday Bash: Havoc Havoc يوم 28 ديسمبر"), "عرض Holiday Bash: Halftime Havoc يوم 28 ديسمبر");
  assert.equal(applyCorrections("عرض Halftime Havoc وعرض Halloween Havoc"), "عرض Halftime Havoc وعرض Halloween Havoc");
});
