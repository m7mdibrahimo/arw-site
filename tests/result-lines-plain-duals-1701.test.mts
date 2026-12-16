import { test } from "node:test";
import assert from "node:assert/strict";
import { mainEventNotLastResult, fixPlainDuals, fixTimeDuals, fixPeopleDuals, applyCorrections, agoSpanNotInSource, checkArticle } from "../scripts/news-qa.ts";
import { htmlToResultLines, htmlToPlainText } from "../scripts/fightful-watcher.ts";

const names = { "Devious Cass": "ديفيوس كاس", "Atticus Cogar": "أتيكوس كوغار", "Nick Gage": "نيك غيج", "Vipress": "فايبرس", "Hechicero": "إيشيسيرو", "Volador Jr.": "فولادور جونيور" };
const gcw = `<p>Full results are below.</p><ul><li>Anakin Murphy, Devious Cass &amp; Mortar def. Don Freeze &amp; Jimmy Lloyd</li><li>GCW Ultraviolent Championship Deathmatch: Vipress (c) def. Dr. Redacted to retain the title.</li><li>GCW World Championship Deathmatch: Atticus Cogar (c) vs. Nick Gage ends in a no contest</li></ul><p>More results here.</p>`;
const report = (main: string) => `**المواجهة الأولى: نزال فرق**\nفاز ديفيوس كاس وفريقه.\n\n**المواجهة الثانية: نزال الموت**\n${main === "نيك غيج" ? "فازت فايبرس" : "واجه أتيكوس كوغار خصمه نيك غيج"}.\n\n**الحدث الرئيسي: نزال الموت**\nنزال ${main}.`;

test("a results list is read line by line, so a right report passes (GCW 12 Dec, INCIDENTS #1701)", () => {
  const lines = htmlToResultLines(gcw);
  assert.equal(lines.split("\n").length, 5);
  assert.equal(mainEventNotLastResult(report("نيك غيج"), lines, names), null);
  assert.equal(mainEventNotLastResult(report("فايبرس"), lines, names), "Atticus Cogar");
});

test("a one-line source proves nothing; play-by-play stays plain text", () => {
  assert.equal(mainEventNotLastResult(report("نيك غيج"), htmlToPlainText(gcw), names), null);
  const prose = "<p>Cody defeated Kevin last week.</p><p>They brawled.</p>";
  assert.equal(htmlToResultLines(prose), htmlToPlainText(prose));
  assert.equal(htmlToResultLines("<p>A def. B</p><p>C def. D</p>"), "A def. B\nC def. D");
});

test("duals with one plain rewording are fixed, not refused", () => {
  for (const [bad, good] of [
    ["**المواجهة الثالثة: نزال من جولتين من أصل ثلاث**", "**المواجهة الثالثة: نزال بنظام 2 من 3 سقطات**"],
    ["يذاع عبر منصتي ESPN Unlimited وDisney+ فجر الأربعاء", "يذاع عبر منصة ESPN Unlimited ومنصة Disney+ فجر الأربعاء"],
    ["كمذيعة حلبة في ليلتين بمدينة إل باسو", "كمذيعة حلبة على مدار أكثر من ليلة بمدينة إل باسو"],
    ["لم تطأ قدماها هذه الصالة", "لم تطأ قدمها هذه الصالة"],
    ["كمقدمة للنزالات في عرضين في مدينة إل باسو", "كمقدمة للنزالات في اثنين من العروض في مدينة إل باسو"],
  ]) {
    assert.equal(fixPlainDuals(bad), good);
    assert.equal(fixPlainDuals(good), good);
  }
  assert.equal(fixPlainDuals("في عرضين متتاليين"), "في عرضين متتاليين");
  assert.equal(fixTimeDuals("بعد عامين تقريبا، تلقى دورادو دعوة"), "بعد أربعة وعشرين شهرا تقريبا، تلقى دورادو دعوة");
  assert.equal(fixTimeDuals("خلال العامين الماضيين"), "خلال الأشهر الأربعة والعشرين الماضية");
  assert.equal(fixTimeDuals("المديرين العامين"), "المديرين العامين");
  assert.equal(fixPeopleDuals("جاي أوسو وتريك ويليامز يشاهدان"), "جاي أوسو وتريك ويليامز يشاهدون");
  const body = applyCorrections("لم تطأ قدماها الصالة. وبعد نحو عامين عادت في ليلتين بمدينة إل باسو.");
  assert.deepEqual(checkArticle("عودة شاول غيريرو", body).filter(i => /^dual/.test(i.code)), []);
});

test("«منذ عام 2004» is a date, not «a year ago»", () => {
  assert.deepEqual(agoSpanNotInSource("لم تزرها منذ عام 2004.", "She was there 22 years ago, two years after."), []);
  assert.deepEqual(agoSpanNotInSource("حدث ذلك منذ عام.", "two years ago"), ["منذ عام"]);
});

test("one team is «هزم فريق X فريق Y», with a singular verb (CMLL 15 Dec)", () => {
  assert.equal(applyCorrections("هزمن فريق تيسا بلانشارد وتاباتا كلا من كانديلا وفريق إنفرناليس (دارك سيلويتا وفالكيريا)."), "هزم فريق تيسا بلانشارد وتاباتا كلا من كانديلا وفريق إنفرناليس (دارك سيلويتا وفالكيريا).");
  assert.equal(applyCorrections("هزم فريق هيخوس ديل أوليمبو (أسترال وبيندولو) كلا من فريق أولا نيغرا (إسبانتو جونيور ورايدر)."), "هزم فريق هيخوس ديل أوليمبو (أسترال وبيندولو) فريق أولا نيغرا (إسبانتو جونيور ورايدر).");
  const two = "هزم فريق أ (س وص) كلا من فريق ب (ع) وفريق ج (ل).";
  assert.equal(applyCorrections(two), two);
});
