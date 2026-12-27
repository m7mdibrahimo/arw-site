// INCIDENTS #1905: «FunciÃ³n» in a CMLL report, its winners written as finalists, and «أول اسم يختاره» for "happy to have".
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, happyToHaveNotFirstPick, tournamentWonNotFinal } from "../scripts/news-qa.ts";

test("letters broken into bytes are put back", () => {
  assert.equal(applyCorrections("أقيم عرض CMLL FunciÃ³n Especial de Navidad"), "أقيم عرض CMLL Función Especial de Navidad");
  assert.equal(applyCorrections("NiÃ±o وMÃ©xico وPenta El Ã‰dolo وItâ€™s"), "Niño وMéxico وPenta El Édolo وIt’s");
  for (const s of ["CMLL Función Especial", "Bárbaro Cavernario", "SÃO Paulo"]) assert.equal(applyCorrections(s), s);
});

test("the pair that won the tournament is not «في نهائي»", () => {
  const src = "CMLL Función Especial de Navidad Results (12/25/2026): Bárbaro Cavernario &amp; Troglodita Win Gran Alternativa 2026, More";
  const head = "نتائج عرض CMLL Función Especial de Navidad (25 ديسمبر 2026): ";
  const bad = head + "باربارو كافيرناريو وتروغلوديتا في نهائي Gran Alternativa 2026";
  const good = head + "فوز باربارو كافيرناريو وتروغلوديتا ببطولة Gran Alternativa 2026";
  assert.equal(tournamentWonNotFinal(bad, src), good);
  assert.equal(tournamentWonNotFinal(good, src), good);
  assert.equal(tournamentWonNotFinal(bad, "CMLL Results: Gran Alternativa 2026 Final, More"), bad);
});

test("happy to have someone is not the first pick", () => {
  const src = "he'd be happy to have someone like Gable compete in his promotion";
  assert.equal(happyToHaveNotFirstPick("لو كان ينظم عروضا لكان غيبل أول اسم يختاره: «", src), "لو كان ينظم عروضا لأسعده أن يكون غيبل ضمن نجومه: «");
  const s = "لكان غيبل أول اسم يختاره";
  assert.equal(happyToHaveNotFirstPick(s, "Gable would be my first pick, and I'd be happy to have him"), s);
});
