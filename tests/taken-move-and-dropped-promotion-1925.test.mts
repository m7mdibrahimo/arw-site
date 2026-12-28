// INCIDENTS #1925: Foley's dream opponents refused over «نجمة WWE ريا ريبلي»; MJF «performed» the brainbuster he took; an invented «مرتين».
import { test } from "node:test";
import assert from "node:assert/strict";
import { dropUnsupportedPromotion, moveTakenNotPerformed, noInventedTwice, promotionLabelNotInSource, withIsAccompanied } from "../scripts/news-qa.ts";

const names = { "Rhea Ripley": "ريا ريبلي", "Darby Allin": "داربي ألين" };
const foley = `${"Foley spoke at a Comic-Con about the opponents he would have liked to meet in his prime, and he took his time to answer. ".repeat(3)}Or maybe an intergender match with Rhea Ripley. One of those four.`;

test("an unsupported promotion is dropped, not refused", () => {
  const out = dropUnsupportedPromotion("أو نزال مختلط ضد نجمة WWE ريا ريبلي.", foley, names);
  assert.equal(out, "أو نزال مختلط ضد المصارعة ريا ريبلي.");
  assert.deepEqual(promotionLabelNotInSource(out, foley, names), []);
  assert.equal(dropUnsupportedPromotion(out, foley, names), out);
  const backed = foley.replace("with Rhea Ripley", "with WWE star Rhea Ripley");
  assert.equal(dropUnsupportedPromotion("ضد نجمة WWE ريا ريبلي", backed, names), "ضد نجمة WWE ريا ريبلي");
});

test("a move he took is not one he performed", () => {
  const src = "Nash ripped into MJF for taking a dangerous brainbuster off a ladder. He questioned performing a Tombstone Piledriver onto a ladder.";
  const out = moveTakenNotPerformed("بسبب تنفيذه حركة برين باستر خطيرة", src);
  assert.equal(out, "بسبب تلقيه حركة برين باستر خطيرة");
  assert.equal(moveTakenNotPerformed(out, src), out);
  const both = "He was fined for taking a brainbuster after hitting a brainbuster.";
  assert.equal(moveTakenNotPerformed("بسبب تنفيذه حركة برين باستر", both), "بسبب تنفيذه حركة برين باستر");
});

test("«w/» is company, not help", () => {
  assert.equal(withIsAccompanied("خاض رويس كيز (بمساعدة جايدا باركر) نزالا", "Royce Keys (w/ Jaida Parker) def. Seth Rollins"), "خاض رويس كيز (برفقة جايدا باركر) نزالا");
  assert.equal(withIsAccompanied("فاز (بمساعدة جايدا باركر)", "won with help from Jaida Parker"), "فاز (بمساعدة جايدا باركر)");
});

test("a second time the source never told", () => {
  const ar = "زيادة العدد إلى 40 مصارعا مرتين في تاريخه، أبرزها نسخة عام 2011 التي فاز بها";
  assert.equal(noInventedTwice(ar, "WWE previously experimented with the 40-man Royal Rumble in 2011."), "زيادة العدد إلى 40 مصارعا في نسخة عام 2011 التي فاز بها");
  assert.equal(noInventedTwice(ar, "WWE has done it twice, most notably in 2011."), ar);
});
