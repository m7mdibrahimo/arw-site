import { test } from "node:test";
import assert from "node:assert/strict";
import { droppedMatchResults, restoreWinnerLines, sentenceOffWinnerLine, sentenceForBareWinner, titleChangeByMark } from "../scripts/fightful-watcher.ts";
import { checkArticle } from "../scripts/news-qa.ts";

const SRC = `
Kevin Owens def. Gunther
WWE Tag Team Championship: The MFTs (Tama Tonga & Tala Tonga) (c) (with Haku) def. The Street Profits (Montez Ford & Angelo Dawkins) and The War Raiders (Erik & Ivar)
Shiloh Hill def. Kit Wilson
Charlotte Flair, Tatum Paxley & Giulia def. Fatal Influence (Jacy Jayne, Fallon Henley & Lainey Reid)
The Bloodline (Solo Sikoa & Jacob Fatu) def. The 946 (Bronco Nima & Lucien Price)
Street Fight: Danhausen def. Ricky Saints
WWE United States Championship: Damian Priest (c) def. Trick Williams
Steel Cage Match: Cody Rhodes def. Baron Corbin
`;
const BODY = `
أقيم عرض غير متلفز لاتحاد WWE يوم 30 ديسمبر في صالة كولومبوس سيفيك سنتر في مدينة كولومبوس بولاية جورجيا. وجاءت النتائج الكاملة للمواجهات كالتالي:

**المواجهة الأولى: نزال فردي**

فاز كيفن أوينز على غونتر.

🏆 الفائز: كيفن أوينز.

**المواجهة الثانية: نزال على بطولة WWE للفرق**

دافع فريق إم إف تي (تاما تونغا وتالا تونغا) (الأبطال) بصحبة هاكو عن لقبهم بنجاح بعد فوزهم على فريق ستريت بروفتس (مونتيز فورد وأنجيلو داوكينز) وفريق وار رايدرز (إريك وإيفار).

**المواجهة الثالثة: نزال فردي**

فاز شايلو هيل على كيت ويلسون.

🏆 **الفائز:** شايلو هيل

**المواجهة الرابعة: نزال فرق سداسي**

فاز الثلاثي شارلوت فلير وتايتوم باكسلي وجوليا على فريق فايتال إنفلوينس (جايسي جاين وفالون هينلي ولايني ريد).

🏆 **الفائزات:** الثلاثي شارلوت فلير وتايتوم باكسلي وجوليا

**المواجهة الخامسة: نزال فرق**

فاز فريق ذا بلودلاين (سولو سيكوا وجاكوب فاتو) على فريق ذا 946 (برونكو نيما ولوسيان برايس).

🏆 **الفائزون:** فريق ذا بلودلاين (سولو سيكوا وجاكوب فاتو)

**المواجهة السادسة: نزال شوارع**

فاز دانهاوزن على ريكي سينتس.

**المواجهة السابعة: نزال على بطولة الولايات المتحدة

🏆 الفائز: دافع داميان بريست (البطل) عن لقبه بنجاح بعد فوزه على تريك ويليامز.**

**المواجهة الثامنة: نزال فردي**

🏆 الفائز: دافع داميان بريست (البطل) عن لقبه بنجاح بعد فوزه على تريك ويليامز.

**الحدث الرئيسي: نزال قفص حديدي**

فاز كودي رودز على بارون كوربين.

🏆 **الفائز:** كودي رودز
`;

test("#2023: the Columbus report refused for its winner lines repairs itself", () => {
  const out = sentenceForBareWinner(SRC, restoreWinnerLines(SRC, titleChangeByMark(SRC, sentenceOffWinnerLine(BODY))));
  assert.match(out, /وإيفار\)\.\n\n🏆 \*\*الفائزون:\*\* تاما تونغا وتالا تونغا\n/, "«(with Haku)» is no winner");
  assert.match(out, /المتحدة\*\*\n\nدافع داميان بريست[^\n]*ويليامز\.\n\n🏆 \*\*الفائز:\*\* داميان بريست\n/);
  assert.match(out, /على ريكي سينتس\.\n\n🏆 \*\*الفائز:\*\* دانهاوزن\n/);
  assert.equal((out.match(/^\*\*(?:المواجهة|الحدث)/gm) || []).length, 8, "the match told twice is left once");
  assert.deepEqual(droppedMatchResults(SRC, out), []);
  assert.ok(!checkArticle("نتائج عرض WWE", out, []).some((i) => i.code === "match_without_text"));
});

test("#2023: a right report is left as it is", () => {
  const ok = "**المواجهة الأولى: نزال فردي**\n\nفاز شايلو هيل على كيت ويلسون.\n\n🏆 **الفائز:** شايلو هيل\n\n**المواجهة الثانية: نزال فردي**\n\n🏆 **الفائز:** كودي رودز\n";
  assert.equal(sentenceOffWinnerLine(ok), ok);
});
