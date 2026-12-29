// INCIDENTS #1958 — the second look said the same thing twice in a sentence; «ومئة 1000 مشاهد»; «ذا تشيرمان» taken for a dual verb.
import test from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, editRepeatsWords } from "../scripts/editorial";
import { withoutRepetition } from "../scripts/second-look";
import { applyCorrections, presentDualVerb, spelledAgesToDigits } from "../scripts/news-qa";

const body = "تحدث كوتشمان خلال برنامجه عن غياب المساءلة الإدارية، مبينا أن بعض العاملين يشعرون بأن الأمور تدار بأسلوب متراخ يسمح للبعض بالغياب، مستشهدا بتصريحات درو ماكنتاير الأخيرة.";
const find = "مبينا أن بعض العاملين يشعرون بأن الأمور تدار بأسلوب متراخ يسمح للبعض بالغياب";
const twice = "منتقدا غياب المساءلة ومشيرا إلى أن الأمور تدار بأسلوب متراخ يسمح للبعض بفعل ما يريدون";
const once = "ومشيرا إلى أن الأمور تدار بأسلوب متراخ يسمح للبعض بفعل ما يريدون";

test("an edit never makes a sentence say the same thing twice", () => {
  assert.equal(editRepeatsWords(find, twice, body), true);
  assert.equal(editRepeatsWords(find, once, body), false);
  const e = { field: "body", find, replace: twice, reason: "" } as any;
  assert.equal(applyProofEdits({ title: "", body, tags: [] }, [e], "source", true).applied.length, 0);
  // a name or a title may come twice, and what was repeated before is not the edit's doing
  assert.equal(editRepeatsWords("وهزمه", "وهزم راندي أورتن", "واجه كودي رودز النجم راندي أورتن وهزمه في النهاية."), false);
  assert.equal(editRepeatsWords("كبير", "عظيم", "غياب المساءلة أمر كبير لأن غياب المساءلة خطر."), false);
  assert.equal(editRepeatsWords("ببيكنكي وردي", "ببيكيني وردي", "ظهرت ببيكنكي وردي ثم ظهرت ببيكيني وردي آخر."), false);
  // another sentence may use the same words
  assert.equal(editRepeatsWords("ذلك", "غياب المساءلة", "انتقد كوتشمان غياب المساءلة. وقال إن ذلك خطر."), false);
});
test("the correction is asked for again without the repetition, and judged again", async () => {
  const e = { field: "body", kind: "meaning", find, replace: twice, reason: "" } as any;
  const asked: string[] = [];
  const ask = (text: string, ok: string) => async (p: string) => { asked.push(p); return /"verdicts"/.test(p) ? JSON.stringify({ verdicts: [{ id: 0, ok }] }) : JSON.stringify({ fixed: [{ id: 0, text }] }); };
  const src = { title: "t", text: "s" };
  assert.equal((await withoutRepetition([e], { title: "", body }, src, ask(once, "yes")))[0].replace, once);
  assert.equal(asked.length, 2);
  assert.equal((await withoutRepetition([e], { title: "", body }, src, ask(once, "no")))[0].replace, twice);
  assert.equal((await withoutRepetition([e], { title: "", body }, src, ask(twice, "yes")))[0].replace, twice);
  const fine = { ...e, replace: once };
  assert.deepEqual(await withoutRepetition([fine], { title: "", body }, src, async () => { throw new Error("not asked"); }), [fine]);
});
test("millions written in words become one number", () => {
  assert.equal(spelledAgesToDigits("مسجلا مليونين ومئة ألف مشاهد."), "مسجلا 2.1 مليون مشاهد.");
  assert.equal(spelledAgesToDigits("مسجلا مليونين ومئة 1000 مشاهد."), "مسجلا 2.1 مليون مشاهد.");
  assert.equal(spelledAgesToDigits("سجل مليونا وثمانمئة ألف مشاهد وحل"), "سجل 1.8 مليون مشاهد وحل");
  assert.equal(spelledAgesToDigits("مليونين ومئتي ألف مشاهد عالميا"), "2.2 مليون مشاهد عالميا");
  assert.equal(spelledAgesToDigits("بثلاثة ملايين وخمسمائة ألف دولار"), "بـ3.5 مليون دولار");
  assert.equal(spelledAgesToDigits("حضر ثمانمئة ألف مشاهد"), "حضر 800 ألف مشاهد");
  assert.equal(spelledAgesToDigits("حضر مئتي ألف مشاهد"), "حضر 200 ألف مشاهد");
  assert.equal(spelledAgesToDigits("بمليوني مشاهدة"), "بـ2 مليون مشاهدة");
});
test("«ذا تشيرمان» is a ring name; a dual verb is still found", () => {
  assert.equal(presentDualVerb("فترة المصارع بشخصية ذا تشيرمان في اتحاد AEW"), null);
  assert.equal(presentDualVerb("النجوم يخطفان الأنظار"), "يخطفان");
});
test("private complaints are secret, «شكاوى خاصة بـ» stays", () => {
  assert.equal(applyCorrections("ثقافة الكواليس تثير شكاوى خاصة"), "ثقافة الكواليس تثير شكاوى سرية");
  assert.equal(applyCorrections("تثير شكاوى خاصة بالرواتب"), "تثير شكاوى خاصة بالرواتب");
  assert.equal(applyCorrections("شخصية تايم ديلينجر"), "شخصية تاي ديلينجر");
});
