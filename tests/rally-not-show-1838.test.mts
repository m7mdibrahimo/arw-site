import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nameTheProgramme, rallyIsNotTheShow, leftWithNotRetained } from "../scripts/news-qa.ts";
import { reviewPrompt } from "../scripts/second-look.ts";

test("«Speaking on Coach and Bro,» names the programme (#1838)", () => {
  const src = "Jonathan Coachman got backlash. Speaking on Coach and Bro, Russo addressed it.";
  assert.equal(nameTheProgramme("أكد روسو خلال حديثه أن الجمهور لا يهتم.", src), "أكد روسو خلال حديثه في برنامج Coach and Bro أن الجمهور لا يهتم.");
  assert.equal(nameTheProgramme("أوضح روسو في تصريحاته أن المزاح إهانة.", src), "أوضح روسو في برنامج Coach and Bro أن المزاح إهانة.");
});

test("two wrestlers he spoke about, or wrestling shows, are never a programme (#1838)", () => {
  const body = "أكد روسو خلال حديثه أن الجمهور لا يهتم.";
  assert.equal(nameTheProgramme(body, "He was asked. Speaking on Punk and Rollins, Russo said it was bad. Punk lost."), body);
  assert.equal(nameTheProgramme(body, "He was asked. Speaking on Raw and Smackdown, Russo said it was bad."), body);
});

test("a promotional rally is not the show itself (#1838)", () => {
  const bad = "أثار الحماس خلال فعالية عرض AEW Revolution الذي أقيم يوم 21 ديسمبر.";
  assert.equal(rallyIsNotTheShow(bad, "During AEW's December 21 Revolution rally, the crowd erupted."), "أثار الحماس خلال الفعالية الترويجية لعرض AEW Revolution التي أقيمت يوم 21 ديسمبر.");
  assert.equal(rallyIsNotTheShow(bad, "At AEW Revolution on December 21, the crowd erupted."), bad);
});

test("words said later on a programme were not said at the rally, and the coming show was not held (#1972)", () => {
  const src = "AEW held its Revolution Rally in front of SoFi Stadium, where the pay-per-view will take place on April 10th. Omega was asked about that during his appearance on Wrestling Observer Radio.";
  const bad = "وجاءت هذه التصريحات خلال فعالية الترويج لعرض AEW Revolution 2027 الذي أقيم أمام ملعب SoFi Stadium.";
  assert.equal(rallyIsNotTheShow(bad, src), "وجاءت هذه التصريحات بعد الفعالية الترويجية لعرض AEW Revolution 2027 التي أقيمت أمام ملعب SoFi Stadium.");
  assert.equal(rallyIsNotTheShow(bad, "At the Revolution rally, Danielson told the crowd he may wrestle."), "وجاءت هذه التصريحات خلال الفعالية الترويجية لعرض AEW Revolution 2027 التي أقيمت أمام ملعب SoFi Stadium.");
  const ok = "وحضر دانيلسون الفعالية الترويجية لعرض AEW Revolution 2027، ولمح إلى المصارعة في العرض.";
  assert.equal(rallyIsNotTheShow(ok, src), ok);
  assert.match(reviewPrompt("عنوان", "متن", { title: "t", text: "x" }, ""), /عرض لسه جاي اتكتب إنه «أقيم»/);
});

test("leaving with a title is not retaining it unless the source says so (#1838)", () => {
  const bad = "خرج من العرض محتفظا ببطولة AEW العالمية.";
  assert.equal(leftWithNotRetained(bad, "MJF walked out of Worlds End with the AEW World Championship."), "خرج من العرض وهو يحمل بطولة AEW العالمية.");
  assert.equal(leftWithNotRetained(bad, "MJF retained and walked out of Worlds End with the AEW World Championship."), bad);
});

test("the «العرض مذكر» correction never turns a rally into the show (#1838)", () => {
  for (const ok of ["خلال الفعالية الترويجية لعرض AEW Revolution التي أقيمت يوم 21 ديسمبر.", "خلال فعالية عرض AEW Revolution التي أقيمت يوم 21 ديسمبر."]) assert.equal(applyCorrections(ok), ok);
  assert.equal(applyCorrections("في عرض AEW Dynamite التي أقيمت أمس."), "في عرض AEW Dynamite الذي أقيم أمس.");
});
