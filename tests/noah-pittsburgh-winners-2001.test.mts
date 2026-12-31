// INCIDENTS #2001 — NOAH The New Year and the Pittsburgh live event were refused for missing winner lines; «ستيف استياك» became «ستاسياد».
import { test } from "node:test";
import assert from "node:assert/strict";
import { alignTitleDateToSource, droppedMatchResults, restoreWinnerLines, titleChangeByMark, winnerLinesNameOnly, winnerNameOnly } from "../scripts/fightful-watcher.ts";
import { dropHeadlineOnlyFeud } from "../scripts/news-qa.ts";
import { applyProofEdits, surnameRespelled } from "../scripts/editorial.ts";

const m = (h: string, t: string) => `**${h}**\n\n${t}\n\n`;
const winners = (b: string) => (b.match(/🏆[^\n]*/g) || []).map((l) => l.replace(/^🏆 \*\*|\*\*/g, ""));
const NOAH = `NOAH The Rumble: CHEN def. Alejandro and BUSHI and KENTA
G-REX Championship: Kaito Ishida def. Atsushi Kotoge (c)
GHC Tag Team Championship: Alpha Wolf & Dragon Bane def. Manabu Soya & Yuki Iino (c)
GHC Junior Heavyweight Championship: Daiki Odashima def. Kai Fujimura (c)`;
const PITT = `WWE Women's World Championship: Kelani Jordan def. Liv Morgan (c) by disqualification
Kelani Jordan & Becky Lynch def. Liv Morgan & Raquel Rodriguez
WWE Intercontinental Championship: Chad Gable (c) def. JD McDonagh and Ethan Page
Steel Cage Match: Royce Keys (with Jaida Parker) def. Seth Rollins`;

test("«انتزع X اللقب من Y» gives its winner line, and a winner line is the name alone", () => {
  const body = m("المواجهة الأولى: نزال Rumble", "فاز تشين بالنزال بعد تفوقه على كل من أليخاندرو، وبوشي، وكينتا.")
    + m("المواجهة الثانية: بطولة G-REX", "انتزع كايتو إشيدا اللقب من البطل أتسوشي كوتوغي.")
    + m("المواجهة الثالثة: بطولة GHC للفرق", "انتزع فريق ألفا ولف ودراغون بين اللقب من مانابو سويا ويوكي إيينو.")
    + m("المواجهة الرابعة: بطولة GHC للوزن الخفيف", "انتزع دايكي أوداشيما اللقب من البطل كاي فوجيمورا.");
  const out = restoreWinnerLines(NOAH, body);
  assert.deepEqual(winners(out), ["الفائز: تشين", "الفائز: كايتو إشيدا", "الفائزون: فريق ألفا ولف ودراغون بين", "الفائز: دايكي أوداشيما"]);
  assert.deepEqual(droppedMatchResults(NOAH, out), []);
  const wrong = m("المواجهة الأولى: بطولة G-REX", "انتزع أتسوشي كوتوغي اللقب من البطل كايتو إشيدا.");
  assert.equal(restoreWinnerLines(NOAH, wrong), wrong);
});

test("a woman who won twice, winners by first name, a man with a woman at ringside", () => {
  const tag = "اتحدت كيلاني جوردان وبيكي لينش لمواجهة ليف مورغان وراكيل رودريغيز وانتهت بفوز كيلاني وبيكي.";
  const body = m("المواجهة الأولى: بطولة العالم للسيدات", "فازت كيلاني جوردان على بطلة العالم للسيدات ليف مورغان بالاستبعاد.")
    + m("المواجهة الثانية", tag)
    + m("المواجهة الثالثة: بطولة القارات", "فاز بطل القارات تشاد غيبل على جي دي ماكدونا وإيثان بايج ليحافظ على لقبه.")
    + m("الحدث الرئيسي (Main Event): نزال قفص حديدي", "فاز رويس كيز (بصحبة جايدا باركر) على سيث رولينز داخل القفص.");
  assert.deepEqual(winners(restoreWinnerLines(PITT, body)), ["الفائزة: كيلاني جوردان", "الفائزات: كيلاني جوردان وبيكي لينش", "الفائز: تشاد غيبل", "الفائز: رويس كيز"]);
  const wrong = m("المواجهة الأولى", tag.replace("كيلاني وبيكي.", "ليف وراكيل."));
  assert.equal(restoreWinnerLines(PITT, wrong), wrong);
});

test("a winner's plain name is left as it is", () => {
  for (const ok of ["فريق إم إف تي (تاما تونغا وتالا تونغا)", "كيفن أوينز", "فريق شارلوت فلير وجوليا"]) assert.equal(winnerNameOnly(ok, ["كيفن أوينز"]), ok);
});

test("a return only the source's headline tells leaves ours; the show's day comes from the source", () => {
  const title = "نتائج عرض Pro Wrestling NOAH The New Year (31 ديسمبر 2026): تتويج بطل جديد للوزن الثقيل وعودة جاك موريس";
  assert.equal(dropHeadlineOnlyFeud(title, "فاز كايتو كيومييا على البطل تيتسويا نايتو.", NOAH), title.replace(" وعودة جاك موريس", ""));
  assert.equal(dropHeadlineOnlyFeud(title, "فاز كايتو كيومييا على البطل تيتسويا نايتو.", `${NOAH} Jack Morris returned.`), title);
  assert.match(alignTitleDateToSource("نتائج عرض WWE Holiday Live Tour في بيتسبرغ (31 ديسمبر 2026): نزالات الألقاب", "WWE Holiday Live Tour Results From Pittsburgh, PA (12/30)", "أقيم عرض WWE Live يوم 30 ديسمبر.", "2026-12-31T17:07:21"), /\(30 ديسمبر 2026\)/);
});

test("a respelled surname takes the glossary's form, or its real last letter, all through the story", () => {
  const src = "Steve Stasiak took to Twitter. Stasiak said Flair was in a great mood.";
  const story = { title: "ريك فلير يدعي إقلاعه عن الكحول", body: "وذلك بحسب ما كشفه ستيف استياك عن موقف حدث مؤخرا.\n\nأوضح استياك أنه كان يرافق فلير.", tags: ["ريك فلير"] };
  const edit = { field: "body" as const, find: "ستيف استياك", replace: "ستيف ستاسياد", reason: "كتابة الاسم بالصيغة المعتمدة (Steve Stasiak -> ستيف ستاسياد)" };
  const { article, applied } = applyProofEdits(story, [edit], src);
  assert.equal(applied.length, 1);
  assert.equal(article.body, "وذلك بحسب ما كشفه ستيف ستاسياك عن موقف حدث مؤخرا.\n\nأوضح ستاسياك أنه كان يرافق فلير.");
  // no glossary entry: the last letter alone is put right
  assert.equal(surnameRespelled("بول استياك", "بول ستاسياد", "Paul Stasiak", "Paul Stasiak said")?.replace, "بول ستاسياك");
  assert.equal(surnameRespelled("جون مارتن", "جون مارتين", "John Martin", "John Martin said")?.replace, "جون مارتين");
  assert.equal(surnameRespelled("فاز كيفن", "فاز كيفين", "خطأ إملائي", src), null);
});

// INCIDENTS #2002 — the same two reports, once out
test("the champion's mark on the loser means the title changed hands", () => {
  const src = "GHC200 Championship: Ulka Sasaki def. Tetsuya Endo (c)\nGHC Junior Heavyweight Championship: Daiki Odashima def. Kai Fujimura (c)\nWWE United States Championship: Damian Priest (c) def. Trick Williams";
  const h = "المواجهة الأولى: بطولة";
  assert.equal(titleChangeByMark(src, m(h, "دافع أولكا ساساكي عن لقبه بنجاح ضد تيتسويا إندو.")), m(h, "فاز أولكا ساساكي باللقب على حساب تيتسويا إندو."));
  assert.equal(titleChangeByMark(src, m(h, "احتفظ دايكي أوداشيما بلقبه بعد فوزه على كاي فوجيمورا.")), m(h, "فاز دايكي أوداشيما باللقب على حساب كاي فوجيمورا."));
  assert.equal(titleChangeByMark(src, m(h, "انتزع داميان بريست اللقب من تريك ويليامز.")), m(h, "احتفظ داميان بريست باللقب على حساب تريك ويليامز."));
  for (const ok of ["دافع داميان بريست عن لقبه بنجاح ضد تريك ويليامز.", "انتزع أولكا ساساكي اللقب من تيتسويا إندو.", "فاز أولكا ساساكي على تيتسويا إندو."]) assert.equal(titleChangeByMark(src, m(h, ok)), m(h, ok));
});

test("the writer's own winner line loses the companion", () => {
  assert.equal(winnerLinesNameOnly("🏆 **الفائزة:** رويس كيز (برفقته جايدا باركر)"), "🏆 **الفائز:** رويس كيز");
  for (const ok of ["🏆 **الفائز:** جوش هولي (البطل الجديد)", "🏆 **الفائزون:** فريق ذا 946 (كارميلو هايز وكروز مونتانا)"]) assert.equal(winnerLinesNameOnly(ok), ok);
  assert.equal(winnerLinesNameOnly("🏆 **الفائزة:** كيلاني جوردان"), "🏆 **الفائزة:** كيلاني جوردان");
});

test("a champion beaten by disqualification keeps the title", () => {
  const h = "المواجهة الأولى: بطولة WWE بلا منازع";
  assert.equal(titleChangeByMark("Undisputed WWE Championship: Cody Rhodes def. Sami Zayn (c) via DQ", m(h, "دافع بطل WWE بلا منازع كودي رودز عن لقبه ضد سامي زين، وانتهى النزال بفوز كودي رودز بالاستبعاد.")),
    m(h, "فاز كودي رودز على سامي زين، وانتهى النزال بفوز كودي رودز بالاستبعاد."));
});
