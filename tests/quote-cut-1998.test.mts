// INCIDENTS #1998 — a "spelling fix" rewrote Lio Rush's quotation and lost half of it.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { applyProofEdits, spellingFixCutsQuote } from "../scripts/editorial";

const find = "عدد قليل جدا من الناس كان يعلم بما أمره، وكنت أسافر بين الولايات لأشارك في العروض وأوفر قوت يومي.";
const replace = "عدد قليل جدا من الناس كان يعلم بما أتم السفر بسببه، وكنت أشارك في العروض لأوفر قوت يومي.";
const reason = "تصحيح خطأ إملائي في «أمره» واستبدالها بصياغة فصحى أسهل تناسب الاقتباس حسب دليل الأسلوب";
const quote = `وقال ليو راش:\n\n> "كنت في لوس أنجلوس وبلا مأوى. ${find}"\n\nوتغيرت حياته.`;

test("a spelling fix may not cut a speaker's words", () => {
  assert.equal(spellingFixCutsQuote(find, replace, reason, quote), true);
  const { applied } = applyProofEdits({ title: "ليو راش عاش بلا مأوى", body: quote, tags: [] }, [{ field: "body", find, replace, reason }], "I was homeless.");
  assert.equal(applied.length, 0);
});

test("a real spelling fix in a quotation, and a rewrite outside one, still pass", () => {
  assert.equal(spellingFixCutsQuote(find, find.replace("أمره", "أمر به"), reason, quote), false);
  assert.equal(spellingFixCutsQuote(find, replace, reason, `وقال إن ${find}`), false);
  assert.equal(spellingFixCutsQuote(find, replace, "المصدر لم يذكر السفر بين الولايات", quote), false);
});

test("«يعلم بما أمره» is «بما أمر به»", () => {
  assert.equal(applyCorrections("كان يعلم بما أمره، وكنت"), "كان يعلم بما أمر به، وكنت");
  assert.equal(applyCorrections("يعلم بما أمره المدرب"), "يعلم بما أمره المدرب");
});
