import { test } from "node:test";
import assert from "node:assert/strict";
import { voicemailNotInSource, applyCorrections } from "../scripts/news-qa.ts";

const story = "تضمن التسجيل أيضا رسالة صوتية تعود إلى 12 يوليو 2025 حذرت فيها توني ستورم توني خان.";

test("a recording is not a «رسالة صوتية» (#1872)", () => {
  assert.equal(voicemailNotInSource(story, "A recording dated July 12, 2025, featured Storm warning Tony Khan."), "تضمن التسجيل أيضا تسجيلات صوتية تعود إلى 12 يوليو 2025 حذرت فيها توني ستورم توني خان.");
  assert.equal(voicemailNotInSource(story, "The tape ended with a voicemail to Tony Khan."), story);
  assert.equal(voicemailNotInSource(story, "She sent a message to Tony Khan."), story);
});

test("battle royal and a show's «شاشة عرض» (#1872)", () => {
  assert.equal(applyCorrections("إقامة نزال معركة ملكية تذكاري في عرض All In"), "إقامة نزال باتل رويال تذكاري في عرض All In");
  assert.equal(applyCorrections("جنازة عبر شاشة عرض AEW Dynamite"), "جنازة في عرض AEW Dynamite");
  assert.equal(applyCorrections("ظهر على شاشة عرض كبيرة"), "ظهر على شاشة عرض كبيرة");
});
