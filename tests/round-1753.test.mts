import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, checkArticle, fixCountInEachMatch, fixExAsOpponent, restoreEnglishTitle, titleNamesMissingFromBody, wrestlerNotInSource } from "../scripts/news-qa.ts";
import { applyProofEdits } from "../scripts/editorial.ts";
import { applyNamesGlossary, sanitizeWrestlingTerms } from "../scripts/fightful-watcher.ts";

const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));

test("an English title with a name in it stays English without quotes, and a broken one comes back from the source (#1753)", () => {
  const name = "Ringleader: Vince McMahon and the Dark World of Wrestling";
  assert.ok(sanitizeWrestlingTerms(applyNamesGlossary(`تحمل عنوان ${name}، تصاعدت المخاوف`)).includes(name));
  assert.match(sanitizeWrestlingTerms("قال Vince McMahon إنه سعيد"), /فينس مكمان/);
  const broken = "تحمل عنوان Ringleader: فينس مكمان and the Dark World of Wrestling، تصاعدت";
  assert.equal(restoreEnglishTitle(broken, `a documentary titled ${name} on January 5`), `تحمل عنوان ${name}، تصاعدت`);
  assert.equal(restoreEnglishTitle(broken, "nothing here"), broken);
});

test("the ex is not an opponent, and 40 is in each match (#1753)", () => {
  assert.equal(fixExAsOpponent("دبره خصمها السابق", "a hit placed on her by her ex."), "دبره صديقها السابق");
  assert.equal(fixExAsOpponent("هزمت خصمها السابق", "She beat a former opponent."), "هزمت خصمها السابق");
  const src = "expanding both the men's and women's Royal Rumble matches from the traditional 30 participants to 40.";
  assert.equal(fixCountInEachMatch("ليصل إلى 40 مصارعا ومصارعة", src), "ليصل إلى 40 في كل نزال");
  assert.equal(fixCountInEachMatch("شارك 40 مصارعا ومصارعة", "40 wrestlers took part."), "شارك 40 مصارعا ومصارعة");
});

test("wording and duals that refused stories are repaired (#1753)", () => {
  assert.equal(applyCorrections("مستهدفة بمخطط تدبيره صديقها السابق، وهو"), "مستهدفة بمخطط يدبره صديقها السابق، وهو");
  assert.equal(applyCorrections("إلى مكان تواجدها"), "إلى مكان وجودها");
  for (const [bad, good] of [
    ["لكن الشراكة مع ديزني وشعبية جون سينا تمنحان الشركة دافعا قويا.", "لكن الشراكة مع ديزني وشعبية جون سينا تمنح الشركة دافعا قويا."],
    ["حيث كان الطرفان دائما يتبادلان الاحترام.", "حيث كان الاحترام متبادلا دائما بين الفرق."],
    ["إلى قيام الاتحاد بتسجيل حلقتين مزدوجتين في تلك الليلتين؛ فبمجرد", "إلى قيام الاتحاد بتسجيل عروض مزدوجة في كل ليلة؛ فبمجرد"],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => /^dual/.test(i.code)), []);
  }
});

test("«بطولة العالم» is no wrestler, and a team named by its members is in the text (#1753)", () => {
  const pad = "Busta Rhymes is linking up with Swerve Strickland for a limited edition shirt sold online this Friday. ".repeat(3);
  const story = "يدافع سويرف ستريكلاند عن بطولة العالم للفرق الثلاثية. وبطولة العالم للفرق على المحك.";
  assert.deepEqual(wrestlerNotInSource(story, pad + "They will defend the AEW Trios Titles.", names).filter(n => /Championship/.test(n)), []);
  assert.ok(wrestlerNotInSource(story, pad, names).some(n => /Championship/.test(n)));
  const title = "أليكس شيلي يتحدث عن فريق موتور سيتي ماشين جانز";
  assert.deepEqual(titleNamesMissingFromBody(title, "قال أليكس شيلي إن كريس سابين جاهز."), []);
  assert.deepEqual(titleNamesMissingFromBody(title, "قال أليكس شيلي إنه جاهز."), ["موتور سيتي ماشين جانز"]);
});

test("the copy editor can't break «حلقة … من العرض» (#1753)", () => {
  const body = "سجل اتحاد WWE حلقة 29 ديسمبر من عرض WWE NXT يوم 16 ديسمبر. وهذه آخر حلقة من العرض في عام 2026.";
  const edit = (find: string, replace: string) => ({ field: "body" as const, find, replace, reason: "" });
  const { article } = applyProofEdits({ title: "عنوان", body, tags: [] }, [
    edit("سجل اتحاد WWE حلقة 29 ديسمبر من عرض WWE NXT", "سجل اتحاد WWE عرض 29 ديسمبر من عرض WWE NXT"),
    edit("وهذه آخر حلقة من العرض", "وهذه آخر حلقة من عرض"),
  ] as any);
  assert.equal(article.body, body);
});
