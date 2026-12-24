import { test } from "node:test";
import assert from "node:assert/strict";
import { bigShowNotLiveEvent } from "../scripts/news-qa.ts";

const raw = "Natalya Reacts To Seth Rollins & CM Punk Sharing Kiss During WWE Live Event";
const title = "ناتاليا تعلق على قبلة سي ام بانك لسيث رولينز في أحد عروض WWE Live";
const source = "During WWE's trip to Australia for several shows, one moment received a lot of attention. At Wrestlepalooza 2026, CM Punk was Seth Rollins' mystery partner.";
const body = "شهدت جولة WWE في أستراليا لقطة خطفت الأنظار في عرض Wrestlepalooza 2026.";

test("a big show named in the source is not «أحد عروض WWE Live» (#1862)", () => {
  const right = "ناتاليا تعلق على قبلة سي ام بانك لسيث رولينز في عرض Wrestlepalooza";
  assert.equal(bigShowNotLiveEvent(title, body, raw, source), right);
  assert.equal(bigShowNotLiveEvent(title, body, raw, raw + "\n" + source), right);
});

test("a real live event keeps its name (#1862)", () => {
  assert.equal(bigShowNotLiveEvent(title, body, raw, source + " It happened at a WWE live event in Perth."), title);
  assert.equal(bigShowNotLiveEvent(title, body, raw, "The two met in Perth before Wrestlepalooza."), title);
  assert.equal(bigShowNotLiveEvent(title, body, raw, source + " They also met at SummerSlam."), title);
  assert.equal(bigShowNotLiveEvent(title, body, "CM Punk Kisses Seth Rollins", source), title);
  assert.equal(bigShowNotLiveEvent(title, "شهدت جولة WWE لقطة خطفت الأنظار.", raw, source), title);
});
