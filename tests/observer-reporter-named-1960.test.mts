// INCIDENTS #1960 — Bryan Alvarez hidden behind «تقارير صحفية», and «فترة حاملهم للقب» (Penta and Je'Von Evans story).
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, observerReporterNamed } from "../scripts/news-qa";

const SRC = "Speaking on Wrestling Observer Live, Bryan Alvarez revealed that WWE initially had a multi-person match planned.";
test("the one reporter of the source is named", () => {
  assert.equal(observerReporterNamed("وكشفت تقارير صحفية أن اتحاد WWE", SRC), "وكشف الصحفي برايان ألفاريز أن اتحاد WWE");
  assert.equal(observerReporterNamed("أفادت تقارير صحفية بأن العقد", "Dave Meltzer reported that the deal"), "أفاد الصحفي ديف ميلتزر بأن العقد");
});
test("two reporters, another outlet or a name already there: nothing changes", () => {
  const t = "كشفت تقارير صحفية أن اتحاد WWE";
  assert.equal(observerReporterNamed(t, `${SRC} Dave Meltzer said more.`), t);
  assert.equal(observerReporterNamed(t, `${SRC} PWInsider adds that`), t);
  assert.equal(observerReporterNamed(t, "Bryan Alvarez was a guest."), t);
  const named = `${t}، وقال برايان ألفاريز`;
  assert.equal(observerReporterNamed(named, SRC), named);
});
test("a reign is «فترة حملهم للقب»", () => {
  assert.equal(applyCorrections("لتنتهي فترة حاملهم للقب بعد سبعة أسابيع."), "لتنتهي فترة حملهم للقب بعد سبعة أسابيع.");
  assert.equal(applyCorrections("خسر حامل اللقب النزال."), "خسر حامل اللقب النزال.");
});
