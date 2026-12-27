// INCIDENTS #1912: a host's Arabic name inside an English programme title, «مؤخرا» for 2024, a headline that hides the story it is about.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, hostInEnglishTitle, recentlyIsDated, titleVagueTopic } from "../scripts/news-qa.ts";

const NAMES = { "Cody Rhodes": "كودي رودز", "Seth Rollins": "سيث رولينز" };
const NOW = new Date("2026-12-27T21:00:00Z");

test("the host's name stays English inside the programme's English title", () => {
  const src = 'the "What Do You Wanna Talk About? with Cody Rhodes" podcast. Cody Rhodes recalled';
  assert.equal(hostInEnglishTitle('في برنامج "What Do You Wanna Talk About? with كودي رودز". وقال كودي رودز', src, NAMES), 'في برنامج "What Do You Wanna Talk About? with Cody Rhodes". وقال كودي رودز');
  const other = "في برنامج WWE Now with سيث رولينز";
  assert.equal(hostInEnglishTitle(other, src, NAMES), other);
});

test("«مؤخرا» gives way to the source's old date only", () => {
  const src = "The move inspired many. More recently, Je’Von Evans delivered it during the November 6, 2024, episode of WWE NXT.";
  assert.equal(recentlyIsDated("بينما نفذها مؤخرا جيفون إيفانز ضد ويس لي.", src, NOW), "بينما نفذها في نوفمبر 2024 جيفون إيفانز ضد ويس لي.");
  const b = "ونفذها مؤخرا جيفون إيفانز.";
  assert.equal(recentlyIsDated(b, src.replace("November 6, 2024", "November 6, 2026"), NOW), b);
  assert.equal(recentlyIsDated(b, `${src} He recently spoke to us.`, NOW), b);
  assert.equal(recentlyIsDated("ونفذها مؤخرا في عرض عام 2024.", src, NOW), "ونفذها مؤخرا في عرض عام 2024.");
});

test("a headline about «قصة مستمرة» must name the story", () => {
  assert.ok(titleVagueTopic("جيفون إيفانز يعبر عن ارتيابه من قصة مستمرة في WWE"));
  assert.equal(titleVagueTopic("جيفون إيفانز يشكك في صداقة سي ام بانك وسيث رولينز المفاجئة"), null);
  assert.equal(titleVagueTopic("تقارير: إيه جيه لي تغيب عن WWE حتى تقتنع بقصة مناسبة لعودتها"), null);
});

test("owing credit, winning a match, a match against a team", () => {
  assert.equal(applyCorrections("يدين أسطورة اتحاد WWE روب فان دام الفضل لكسر معصمه"), "يدين أسطورة اتحاد WWE روب فان دام بالفضل لكسر معصمه");
  assert.equal(applyCorrections('بنزال دموي توج فيه "الأمريكي الحالم" بالانتصار.'), 'بنزال دموي فاز فيه "الأمريكي الحالم".');
  assert.equal(applyCorrections("خاض نزالا مع فريق ذا 946"), "خاض نزالا ضد فريق ذا 946");
});
