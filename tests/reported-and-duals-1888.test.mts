// INCIDENTS #1888: reports told as a fact, and verbs left dual that refused the same stories in every try.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, fixPeopleDuals, presentDualVerb, reportedBackstage } from "../scripts/news-qa.ts";

const SRC = "Reports have placed Amore backstage at the WWE Performance Center recently, but he has yet to reappear onscreen.";

test("what the source gives as reports stays a report", () => {
  const out = reportedBackstage("مع إنزو أموري، الذي تواجد مؤخرا في كواليس مركز أداء WWE، موضحا", SRC);
  assert.ok(out.includes("الذي ذكرت تقارير أنه تواجد مؤخرا في كواليس"), out);
  assert.equal(reportedBackstage(out, SRC), out);
  const plain = "الذي تواجد مؤخرا في كواليس العرض";
  assert.equal(reportedBackstage(plain, "Amore was backstage at Raw."), plain);
});

test("«سيختتمان» and «يتبادلان» take the plural before the check", () => {
  for (const [s, want] of [["مات وجيف هاردي سيختتمان مسيرتهم في WWE", "سيختتمون"], ["راندي أورتن وزوجته كيم يتبادلان قبلة", "يتبادلون"]]) {
    const out = fixPeopleDuals(autoFix(s));
    assert.ok(out.includes(want), out);
    assert.equal(presentDualVerb(out), null);
  }
});

test("«أنهما غرما ماليا», «فت فينلي» and «اعتبر نفسه نجح»", () => {
  assert.ok(autoFix("فإنه يعتقد أنهما غرما ماليا، دون تحطيم").includes("أنهم دفعوا غرامة مالية"));
  const fix = (s: string) => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
  assert.equal(fix("وأن فت فينلي تدخل"), "وأن فيت فينلي تدخل");
  assert.equal(fix("لكنه اعتبر نفسه نجح في التأقلم"), "لكنه رأى أنه نجح في التأقلم");
});
