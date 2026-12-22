import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, lostNotStripped, nameTheProgramme, titleVagueTopic } from "../scripts/news-qa.ts";

test("«يناقش توقيت …» headlines that hide the news are vague (#1820)", () => {
  assert.ok(titleVagueTopic("تقارير: ديف ميلتزر يناقش توقيت بدء عرض WWE WrestleMania 43 وAEW Revolution 2027"));
  assert.ok(titleVagueTopic("نيك خان يناقش نهج WWE في تسعير تذاكر المقاعد الأمامية والعلوية"));
  for (const ok of ["ديف ميلتزر يتوقع بدء عرض AEW Revolution 2027 في الساعة 8 مساء لتقليل المنافسة مع WrestleMania 43",
    "WWE يناقش تفكيك فريق ذا فيجن بعد وفاة برونسون ريد", "فايولنت جاي يناقش مع فينس روسو إمكانية عودته إلى عروض JCW"]) assert.equal(titleVagueTopic(ok), null);
});

test("a champion who dropped the title was not stripped of it (#1820)", () => {
  const src = "Brock Lesnar wasn’t just dropping the WWE Championship at WrestleMania 36.";
  assert.equal(lostNotStripped("لم تقتصر الخطط على تجريد بروك ليسنر من اللقب فقط", src), "لم تقتصر الخطط على خسارة بروك ليسنر اللقب فقط");
  const kept = "تجريد بروك ليسنر من اللقب";
  assert.equal(lostNotStripped(kept, src + " He was stripped of it later."), kept);
  assert.equal(lostNotStripped(kept, "WWE news."), kept);
});

test("«Speaking on <programme>,» names the programme (#1820)", () => {
  assert.equal(nameTheProgramme("وأوضح لندن في تصريحات صحفية أنه نادم.", "He knows. Speaking on Developmentally Speaking, London was asked."), "وأوضح لندن في برنامج Developmentally Speaking أنه نادم.");
  const kept = "وأوضح لندن في تصريحات صحفية أنه نادم.";
  assert.equal(nameTheProgramme(kept, "Speaking on Monday, London was asked."), kept);
});

test("«special attraction» and Murdoch corrections (#1820)", () => {
  assert.equal(applyCorrections("يواصل العمل كمرتكز جذب خاص"), "يواصل العمل في عروض مختارة فقط");
  assert.equal(applyCorrections("هجوم تريفور ميردوخ"), "هجوم تريفور ميردوك");
});
