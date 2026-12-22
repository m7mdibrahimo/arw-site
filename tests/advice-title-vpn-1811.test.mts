import { test } from "node:test";
import assert from "node:assert/strict";
import { dropVpnAdvert, titleVagueTopic } from "../scripts/news-qa.ts";

test("«reveals the advice» without the advice is a vague headline (#1811)", () => {
  assert.ok(titleVagueTopic("كيلاني جوردان تكشف النصيحة التي تلقتها من جون سينا بعد بطولة جون سينا الكلاسيكية"));
  assert.ok(titleVagueTopic("جايد كارغيل تكشف عن تلقيها نصائح من سي ام بانك للتعامل مع الانتقادات"));
  assert.equal(titleVagueTopic("جون سينا ينصح كيلاني جوردان بأن تفخر بنزالها في افتتاح بطولته الكلاسيكية"), null);
  assert.equal(titleVagueTopic("إيلينا بلاك: سي ام بانك نصحني بعدم القلق من آراء الآخرين"), null);
  assert.equal(titleVagueTopic("سي ام بانك يتحدث عن تقديم النصائح لنجوم WWE الشباب"), null);
});

test("the source's VPN advert never reaches the story (#1811)", () => {
  const src = "Fans can watch the show commercial-free on Netflix by using NordVPN.com/Fightful.";
  const good = "تدافع كيندال غراي عن بطولة NXT للسيدات أمام المتحدية ثيا هيل.";
  const bad = good.replace(/\.$/, "، بينما تتوفر للمشاهدين فرصة متابعة العرض دون فواصل عبر Netflix باستخدام خدمة VPN.");
  assert.equal(dropVpnAdvert(bad, src), good);
  assert.equal(dropVpnAdvert(good + "\n\nيمكن للجماهير متابعة العرض دون فواصل عبر Netflix باستخدام خدمة NordVPN.", src), good);
  assert.equal(dropVpnAdvert(bad, "TNA signed a deal with a VPN company."), bad);
});
