// INCIDENTS #1933: «(البطلة)» after a woman's name, falls only where the source has them, intimidating is not horror, the report is named.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, dropUnsourcedFalls, intimidatingNotScary, reportNamed, twoOfThreeFalls, womanChampionMark } from "../scripts/news-qa.ts";
import { applyNamesGlossary } from "../scripts/fightful-watcher.ts";

test("the champion mark follows the woman, not the template", () => {
  assert.equal(womanChampionMark("حافظت ماغي لي (البطل) على لقبها", []), "حافظت ماغي لي (البطلة) على لقبها");
  assert.equal(womanChampionMark("نزال على اللقب: سيرينا ثورن (البطل) ضد بلير أونيك", ["سيرينا ثورن"]), "نزال على اللقب: سيرينا ثورن (البطلة) ضد بلير أونيك");
  for (const ok of ["نجح إيثان برايس (البطل) في الدفاع", "فازت توتي لين على جوش هولي (البطل)", "دافع فريق The Collab (لايني لاك وشازا ماكينزي) (البطل) عن لقبه"]) assert.equal(womanChampionMark(ok, ["ماغي لي"]), ok);
});

test("only the matches the source gives falls keep them", () => {
  const src = "Results for the show\n2/3 Falls Match: Crixus def. Star Black.\nGaleón Fantasma def. Atlantis";
  const body = "**المواجهة الأولى: نزال فرق من نوع 2 من 3 سقطات**\n\nهزم كريكسوس.\n\n**الحدث الرئيسي (Main Event): نزال فرق من نوع 2 من 3 سقطات**\n\nهزم غاليون.";
  const out = dropUnsourcedFalls(twoOfThreeFalls(body, src), src);
  assert.match(out, /الأولى: نزال فرق بنظام 2 من 3 سقطات\*\*/);
  assert.match(out, /\(Main Event\): نزال فرق\*\*/);
  assert.equal(dropUnsourcedFalls(body, "A def. B"), body); // the counts disagree: nothing is guessed
});

test("intimidating is awe, not horror", () => {
  const src = "a lot more intimidating walking in by yourself";
  assert.equal(intimidatingNotScary("كان سيكون الأمر مرعبا جدا لو دخلت بمفردك", src), "كان سيكون الأمر أكثر رهبة بكثير لو دخلت بمفردك");
  assert.equal(intimidatingNotScary("أكثر صعوبة ورعبا بكثير", src), "أكثر صعوبة ورهبة بكثير");
  assert.equal(intimidatingNotScary("كان مرعبا جدا", "It was scary and intimidating"), "كان مرعبا جدا");
});

test("a report the source names is named", () => {
  assert.equal(reportNamed("كشفت تقارير صحفية عن النزال", "According to Viper Reports, Penta"), "كشف تقرير من Viper Reports عن النزال");
  assert.equal(reportNamed("كشفت تقارير صحفية عن النزال", "Reports say"), "كشفت تقارير صحفية عن النزال");
});

test("names and phrases of the two reports", () => {
  assert.equal(applyNamesGlossary("فريق Infernales"), "فريق إنفرناليس");
  assert.equal(applyCorrections("كريس هندريكس وورديل كاين"), "كريس هندريكس وكورديل كاين");
  assert.equal(applyCorrections("برفقة زميلتيها"), "برفقة زميلاتها");
  assert.equal(applyCorrections("في مدينة مكسيكو، العاصمة الفيدرالية للمكسيك."), "في مدينة مكسيكو.");
});
