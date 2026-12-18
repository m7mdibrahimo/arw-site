import { test } from "node:test";
import assert from "node:assert/strict";
import { addressIsNotVenue, returnDateNotAnnounced, applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1774
test("a street address is not an arena", () => {
  assert.equal(addressIsNotVenue("الليلة من صالة One Civic Center Plaza في مدينة هارتفورد"), "الليلة من مدينة هارتفورد");
  for (const ok of ["من صالة Barclays Center في مدينة نيويورك", "في صالة 713 Music Hall في مدينة هيوستن"]) assert.equal(addressIsNotVenue(ok), ok);
});

test("a reported return date is not announced by the wrestler", () => {
  const t = "أوبا فيمي يحدد موعد عودة مرتقبة إلى WWE وخطط مواجهة رومان رينز في WrestleMania 43";
  assert.equal(returnDateNotAnnounced(t, "Oba Femi’s Current WWE Return Timeline Amid TV Absence"), "الموعد المتوقع لعودة أوبا فيمي إلى WWE وخطط مواجهة رومان رينز في WrestleMania 43");
  assert.equal(returnDateNotAnnounced(t, "Oba Femi Reveals WWE Return Date"), t);
  assert.equal(returnDateNotAnnounced(t, "Oba Femi Talks WrestleMania"), t);
});

test("«hang it up» is said to the fan", () => {
  assert.equal(applyCorrections("ردت قائلة إنها لن تفعل ذلك أبدا وإن عليها نسيان الأمر تماما."), "ردت قائلة إنها لن تفعل ذلك أبدا وطلبت نسيان الفكرة تماما.");
});
