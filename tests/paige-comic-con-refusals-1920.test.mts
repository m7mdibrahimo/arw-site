// INCIDENTS #1920: Paige's Comic Con stories — four refused on wordings the bot can repair, three published with wrong words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, checkArticle, sourceDatesShow, showOnWrongWeekday, adviceInTitle, titleVagueTopic, criedAndTagged } from "../scripts/news-qa.ts";

const fix = (s: string) => applyCorrections(autoFix(applyCorrections(s)));
const duals = (s: string) => checkArticle("خبر عن بايج", s).filter(i => /^dual_/.test(i.code)).map(i => i.excerpt);

test("two women's feminine duals become the women's plural", () => {
  const out = fix("انتزعت بايج البطولة من إيه جيه لي، قبل أن تتحالفا لاحقا وتفوزا على نيكي وبري بيلا في عرض WrestleMania 31.");
  assert.ok(out.includes("قبل أن يتحالفن لاحقا ويفزن على"), out);
  assert.deepEqual(duals(out), []);
  assert.equal(fix(out), out);
  const met = fix("وعلى الرغم من عمل بايج لاحقا في AEW، إلا أنهما لم تتواوجها معا داخل الحلبة، ويبقى العائق عمل بايج ومرسيدس في اتحادين متنافسين.");
  assert.ok(met.includes("إلا أنهن لم يتواجهن معا"), met);
  assert.ok(met.includes("في اتحادات متنافسة"), met);
  assert.deepEqual(duals(met), []);
});

test("companies keep the block", () => {
  assert.ok(duals(fix("تسعى الشركتان إلى أن تتعاونا في العام المقبل.")).length > 0);
});

test("a special the source dates itself is not an invented day", () => {
  const now = new Date("2026-12-28T00:00:00Z");
  const wrong = showOnWrongWeekday("وعادت بايج إلى عرض WWE NXT يوم 11 نوفمبر 2026 لتواجه كيلاني جوردان.", undefined, now);
  assert.ok(wrong);
  assert.ok(sourceDatesShow(wrong!, "Paige returned to NXT on November 11, 2026, to challenge Kelani Jordan."));
  assert.ok(!sourceDatesShow(wrong!, "Paige returned to NXT on November 10, 2026."));
  assert.ok(!sourceDatesShow(wrong!, "Paige returned to NXT. She spoke on November 11, 2026."));
  assert.ok(!sourceDatesShow(wrong!, "Paige returned to NXT on November 11, 2025."));
});

test("the headline gives the advice itself", () => {
  const body = "وأوضحت بايج: «ابق متواضعا وشغوفا»";
  for (const t of ["بايج تكشف عن نصيحة ذا روك المهنية التي قدمها لها", "بايج تكشف النصيحة المكونة من أربعة كلمات التي قدمها لها ذا روك شخصيا"]) {
    const out = adviceInTitle(t, body);
    assert.equal(out, "بايج تكشف نصيحة ذا روك لها: ابق متواضعا وشغوفا");
    assert.equal(titleVagueTopic(out), null);
    assert.equal(adviceInTitle(out, body), out);
    assert.equal(adviceInTitle(t, "من غير اقتباس"), t);
  }
  assert.ok(adviceInTitle("بايج تكشف عن نصيحة ذا روك المهنية التي قدمها لها", "«هو دواين جونسون. قال لي: ابق متواضعا وجائعا للمزيد».").endsWith(": ابق متواضعا وجائعا للمزيد"));
});

test("wrong words are repaired", () => {
  assert.equal(criedAndTagged("بكينا بدموعنا في ويمبلي", "I cried my eyes out"), "بكيت بشدة في ويمبلي");
  assert.equal(criedAndTagged("بكينا في ويمبلي", "we cried together"), "بكينا في ويمبلي");
  assert.equal(criedAndTagged("تحب اللعب إلى جانبها", "I'd love to tag with her"), "تحب التعاون معها");
  assert.equal(applyCorrections("كانت خائفة ومرعبة للغاية لدرجة"), "كانت خائفة بشدة لدرجة");
  assert.equal(applyCorrections("تعرضت لشبه شلل بسبب"), "تعرضت لإصابة كادت تسبب لي الشلل بسبب");
  assert.equal(applyCorrections("عندما استبعدها جانبا يوم الاثنين"), "عندما تحدث معها على انفراد يوم الاثنين");
  assert.equal(applyCorrections("ثم استبعدني تريبل إتش جانبا وسألني"), "ثم تحدث معي تريبل إتش على انفراد وسألني");
  assert.equal(applyCorrections("إلى جانب بايكسلي وبايلي"), "إلى جانب باكسلي وبايلي");
});
