import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { promptFor } from "../scripts/show-cards.ts";
const { storyFor, checkCard, marksIn, cardFor } = createRequire(import.meta.url)("../lib/show-cards.cjs");
const { showAbout } = createRequire(import.meta.url)("../lib/show-about.cjs");

const body = `أقيم عرض TNA iMPACT! يوم 17 ديسمبر 2026 في صالة وينسبورت إيفنت سنتر في كالغاري، وبث عبر قناة AMC.

---
**المواجهة الأولى: بطولة TNA للتلفزيون للسيدات**

فازت إيلينا بلاك على البطلة إم باي إليغانس لتنتزع منها اللقب.

🏆 **الفائزة:** إيلينا بلاك

---
أعلن ستيف ماكلين مواجهة موس في العرض القادم.

---
**الحدث الرئيسي (Main Event): بطولة TNA العالمية**

دافع البطل ليون سلاتر عن لقبه بنجاح بعد فوزه على ريتش سوان.

🏆 **الفائز:** ليون سلاتر`;
const good = { place: "صالة وينسبورت إيفنت سنتر في كالغاري", matches: [
  { label: "بطولة TNA للتلفزيون للسيدات", main: false, sides: ["إيلينا بلاك", "إم باي إليغانس"] },
  { label: "بطولة TNA العالمية", main: true, sides: ["ليون سلاتر", "ريتش سوان"] }] };

test("a card keeps the matches and gives no winner away (#1784)", () => {
  const { card } = checkCard(good, body);
  assert.equal(card.place, good.place);
  assert.deepEqual(card.matches.map((m: any) => m.label), ["بطولة TNA للتلفزيون للسيدات", "بطولة TNA العالمية"]);
  // alphabetical, whichever side the story named first
  const other = checkCard({ ...good, matches: good.matches.map((m) => ({ ...m, sides: [...m.sides].reverse() })) }, body).card;
  assert.deepEqual(card.matches, other.matches);
  assert.equal(checkCard({ ...good, matches: [{ ...good.matches[0], label: "بطولة TNA للتلفزيون للسيدات وفوز إيلينا بلاك" }, good.matches[1]] }, body).card.matches[0].label, "");
});

test("a card with a name, a match or a result the story doesn't have is refused (#1784)", () => {
  const swap = (m: any) => ({ ...good, matches: [m, good.matches[1]] });
  assert.match(checkCard(swap({ label: "", sides: ["إيلينا بلاك", "جوردين غريس"] }), body).error, /not in the story/);
  assert.match(checkCard(swap({ label: "", sides: ["ستيف ماكلين", "موس"] }), body).error, /no result line/);
  assert.match(checkCard(swap({ label: "", sides: ["إيلينا بلاك بالاستبعاد", "إم باي إليغانس"] }), body).error, /side/);
  // announced for the next show, no result of its own: left out, the evening's own two stay
  assert.equal(checkCard({ ...good, matches: [...good.matches, { label: "", sides: ["ستيف ماكلين", "موس"] }] }, body).card.matches.length, 2);
  assert.ok(checkCard({ matches: [good.matches[0]] }, body).error);
  assert.ok(checkCard(null, body).error);
});

test("a comma beside a name, a ringside name and a team spelled «المكون من» (#1784)", () => {
  const b = "فازت بايج على بليك مونرو، وشهد النزال تدخلا.\n\n🏆 **الفائزة:** بايج\n\nهزم توجي ماكابي فريق ذا 946 المكون من هايز ومونتانا بمرافقة جايدا.\n\n🏆 **الفائز:** توجي ماكابي";
  const { card } = checkCard({ matches: [{ sides: ["بايج", "بليك مونرو"] }, { sides: ["توجي ماكابي", "فريق ذا 946 المكون من هايز ومونتانا بمرافقة جايدا"] }] }, b);
  assert.deepEqual(card.matches.map((m: any) => m.sides), [["بايج", "بليك مونرو"], ["توجي ماكابي", "فريق ذا 946 (هايز ومونتانا)"]]);
});

test("a qualifier that sets two names against eight is left out: it tells who went through (#1784)", () => {
  const b = body + "\n\nتأهل موس ورينو من نزال ضم أحمد وبدر وجابر ودانيال وهاني.\n\n🏆 **الفائزون:** موس ورينو";
  const { card } = checkCard({ ...good, matches: [...good.matches, { label: "", sides: ["موس ورينو", "أحمد وبدر وجابر ودانيال وهاني"] }] }, b);
  assert.equal(card.matches.length, 2);
});

test("a show gets its own evening's story (#1784)", () => {
  const show = { program_name: "WWE NXT (تعليق عربي)", event_date: "2026-11-20" };
  const s = (title: string) => ({ title, body });
  assert.equal(storyFor(show, [s("نتائج عرض WWE NXT Live (20 نوفمبر 2026): فوز"), s("نتائج تسجيلات عرض WWE NXT (20 نوفمبر 2026)"), s("نتائج عرض WWE NXT (17 نوفمبر 2026)")]), null);
  assert.ok(storyFor(show, [s("نتائج عرض WWE NXT (20 نوفمبر 2026): فوز")]));
  assert.equal(storyFor({ program_name: "WWE RAW", event_date: "2026-09-14" }, [s("نتائج عرض RevPro Raw Deal (14 سبتمبر 2026)")]), null);
});

test("every stored card is clean, and the page shows the main event first (#1784)", () => {
  const dir = "editorial/show-cards";
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const c = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
    if (!c.matches) continue;
    assert.doesNotMatch(JSON.stringify(c.matches) + c.place, /فوز|الفائز|هزم|يحتفظ|تتويج|🏆/, f);
    for (const m of c.matches) assert.ok(m.sides.length > 1, f);
  }
  const about = showAbout({ name: "عرض تي ان ايه امباكت", day: "17 ديسمبر 2026", eventDate: "2026-12-17", card: { place: "صالة وينسبورت", matches: [] } });
  assert.ok(about.paragraphs.includes("أُقيم العرض في صالة وينسبورت."));
  assert.equal(marksIn(body).length, 2);
  assert.match(promptFor("نتائج", body), /دون أي إشارة إلى الفائز/);
});

test("one odd line does not cost the evening its whole card (INCIDENTS #1851)", () => {
  // the real result lines that refused 35 shows
  const b = "* أوستن ثيوري ضد أوتيس\n* 🏆 الفائز: أوتيس بعدم الأهلية (DQ).\nداكس وكاش (إف تي آر) ضد شيلي وسابين\n🏆 **الفائز:** إف تي آر\nدريلا مولوني ودايكي ناغاي (أنباوند) ضد تورو يانو\n🏆 الفائزون: فريق Unbound Co.\nداميان بيناس ضد أندري بوليايف\n🏆 الفائز: داميان بينا\nجيسون هوتش ضد تراي ميجيل\n🏆 انتهت المواجهة بدون فائز (No Contest).\nسيث ضد خصمه\n🏆 الفائز: سيث";
  const pairs = [["أوستن ثيوري", "أوتيس"], ["إف تي آر (داكس وكاش)", "شيلي وسابين"], ["أنباوند (دريلا مولوني ودايكي ناغاي)", "تورو يانو"], ["داميان بيناس", "أندري بوليايف"], ["جيسون هوتش", "تراي ميجيل"]];
  const { card } = checkCard({ matches: [...pairs.map((sides) => ({ sides })), { sides: ["سيث"] }] }, b);
  assert.equal(card.matches.length, 5);
  assert.doesNotMatch(JSON.stringify(card), /الأهلية|فائز/);
  // but half a card is no card
  assert.match(checkCard({ matches: [{ sides: pairs[0] }, { sides: pairs[1] }, { sides: ["غريب", "أغرب"] }] }, b).error, /not in the story: غريب \(2 of 6\)/);
});

test("a card written from an outside report belongs to its own show only (INCIDENTS #1851)", () => {
  const dir = path.join(process.cwd(), "editorial", "show-cards");
  const read = (f: string) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const files = fs.readdirSync(dir), key = (m: any) => [...m.sides].sort().join("|");
  const outside = files.filter((f) => read(f).source);
  assert.ok(outside.length > 100);
  for (const f of outside) {
    const c = read(f);
    assert.match(c.source, /^https:\/\//, f);
    assert.ok(c.matches.length > 1, f);
    assert.equal(new Set(c.matches.map(key)).size, c.matches.length, f + ": a match twice");
    for (const m of c.matches) {
      assert.deepEqual(m.sides, [...m.sides].sort((a: string, b: string) => a.localeCompare(b, "ar")), f + ": winner-first order");
      assert.doesNotMatch(m.sides.join(" ") + m.label, /[A-Za-z]{3,} def|\(c\)|نقاط|البطلة?(\s|$)/, f);
    }
  }
  // one evening split over several pages: no match on two of them
  const parts = (re: RegExp) => files.filter((f) => re.test(f) && read(f).matches && !/تعليق/.test(f)).flatMap((f) => read(f).matches.map(key));
  for (const re of [/ufc-330/, /ufc-331/, /ufc-332/, /ufc-333/, /aew-(dynamite|collision)-14-10-2026/, /aew-(dynamite|collision)-23-09-2026/, /aew-all-out/, /aew-wrestledream/, /aew-full-gear/, /aew-worlds-end/]) {
    const all = parts(re);
    assert.equal(new Set(all).size, all.length, String(re));
  }
});

test("a final between two who already wrestled that evening is not shown: it tells who won the semi-finals (INCIDENTS #1851)", () => {
  const dir = path.join(process.cwd(), "editorial", "show-cards");
  const has = (slug: string, a: string, b: string) => cardFor(slug).matches.some((m: any) => m.sides.join(" ").includes(a) && m.sides.join(" ").includes(b));
  assert.equal(has("20261220143851-aew-worlds-end-2026", "موكسلي", "وايت"), true);
  assert.equal(has("20261220143851-aew-worlds-end-2026", "موكسلي", "هانغمان"), false);
  assert.equal(has("stardom-5-star-gp-final-23-08-2026", "رينا", "ستارلايت"), false);
  for (const f of fs.readdirSync(dir)) { const c = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); if (c.matches) assert.ok(cardFor(f.slice(0, -5))?.matches.length > 1, f); }
});
