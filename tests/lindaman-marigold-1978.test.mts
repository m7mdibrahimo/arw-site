// INCIDENTS #1978 — the GLEAT results were refused run after run: «ليندامان» (El Lindaman) read as a dual verb; its title said Stardom for Marigold.
import test from "node:test";
import assert from "node:assert/strict";
import { presentDualVerb, noteSourceNames, joshiPromotionFromSource, snapTagsToStoryNames } from "../scripts/news-qa";

test("a name of the source ending in «ان» is not a dual verb, glossary or not", () => {
  noteSourceNames("");
  assert.equal(presentDualVerb("هزم كوتارو سوزوكي وإل ليندامان كلا من تي هوك."), null); // glossary
  assert.ok(presentDualVerb("وصل المنتج ليبرتزمان إلى الحلبة."));
  noteSourceNames("Producer Goldberg met David Feldman and the Chairman.");
  assert.equal(presentDualVerb("وصل المنتج ليبرتزمان إلى الحلبة."), "ليبرتزمان"); // another name's letters do not excuse it
  noteSourceNames("Producer Libertzman arrived.");
  assert.equal(presentDualVerb("وصل المنتج ليبرتزمان إلى الحلبة."), null);
});
test("real dual verbs are still refused with a source at hand", () => {
  noteSourceNames("Kotaro Suzuki & El Lindaman def. Naomichi Marufuji & T-Hawk. Roman and Logan won.");
  for (const v of ["يخطفان", "يحضران", "سيلعبان", "تقتحمان"]) assert.equal(presentDualVerb(`بانك وكودي ${v} الأنظار.`), v);
  noteSourceNames("");
});
test("Marigold is not Stardom", () => {
  const src = "GLEAT Results: Kota Ibushi Appears, Marigold Wrestlers Featured";
  assert.equal(joshiPromotionFromSource("ظهور كوتا إيبوشي ونجمات Stardom", src), "ظهور كوتا إيبوشي ونجمات Marigold");
  assert.equal(joshiPromotionFromSource("نجمات Stardom", "Stardom and Marigold wrestlers"), "نجمات Stardom");
  assert.equal(joshiPromotionFromSource("نجمات Stardom", "A marvelous night"), "نجمات Stardom");
});
test("a tag half Arabic, half Latin is dropped", () => {
  assert.deepEqual(snapTagsToStoryNames(["GLEAT", "تakanori Ito", "كوتا إيبوشي"], "", "", {}), ["GLEAT", "كوتا إيبوشي"]);
});
