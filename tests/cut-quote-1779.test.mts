import { test } from "node:test";
import assert from "node:assert/strict";
import { nameTheProgramme, applyCorrections, dropRepeatedClause } from "../scripts/news-qa.ts";

// INCIDENTS #1779
test("a radio interview names its programme", () => {
  const src = "While speaking on Busted Open Radio, Kelani Jordan revealed she didn't find out until one minute before.";
  assert.equal(nameTheProgramme("كشفت كيلاني في مقابلة إذاعية أن الأمور كانت مختلفة.", src), "كشفت كيلاني في برنامج Busted Open Radio أن الأمور كانت مختلفة.");
});

test("literal wording is corrected", () => {
  assert.equal(applyCorrections("دون وجود عنوان للرسل."), "دون وجود عنوان للمرسل.");
  assert.equal(applyCorrections("أنا متفاجئ وفضولي لمعرفة السبب."), "أنا متفاجئ وأريد معرفة السبب.");
  assert.equal(applyCorrections("عام رائع بعد عامين وصفهما بالاستثنائيين."), "عام رائع بعد فترة وصفها بالاستثنائية.");
  assert.equal(applyCorrections("كايل فليتشر يعبر عن امتنانه للضغط في الحدث الرئيسي"), "كايل فليتشر يرحب بضغط الحدث الرئيسي");
});

test("a quote that says what the sentence before it told is not cut", () => {
  const s = 'أشار خان إلى أن AEW كان أول من أعلن عن موعد 10 أبريل. وقال خان: "كنا أول من أعلن عن موعد 10 أبريل، وأعتقد أن هناك حماسا كبيرا".';
  assert.equal(dropRepeatedClause(s), s);
  const g = s.replace('"كنا', "«كنا").replace('".', "».");
  assert.equal(dropRepeatedClause(g), g);
  assert.equal(dropRepeatedClause("فاز بعد تغلبه على دومينيك ميستيريو في عرض AAA الشهر الماضي، وهذا يأتي بعد تغلبه على دومينيك ميستيريو في عرض AAA الشهر الماضي حيث احتفل."), "فاز بعد تغلبه على دومينيك ميستيريو في عرض AAA الشهر الماضي، حيث احتفل.");
});
