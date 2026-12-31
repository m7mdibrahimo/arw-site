import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { boxingCards, boxers, familyName, boxingPicture, fightProgram, fightShows, fightRaw, mergeBoxing, namesWanted, withoutOwners, applyManual, servers, publicData, arabicTitle, pageFile, identify } from "../worker/src/live.ts";
import { liveNames, goodName } from "../scripts/live-names.ts";

// Owner 2026-12-31: «خلي دايما يكون في متابعة من موقع realfight». Its pages are behind a robot check the bot never goes
// around; the boxing cards it carries come from Bad Left Hook's weekly schedule (INCIDENTS #2007).
const h2 = (t: string) => `<h2 class="wp-block-heading"><strong>${t}</strong></h2>`, h3 = (a: string, b: string) => `<h3 class="wp-block-heading"><strong>${a} </strong>(${b})</h3>`;
const feed = (published: string, body: string) => `<feed><title>Bad Left Hook</title><entry><title>x</title><published>${published}</published><content type="html"><![CDATA[${body}]]></content></entry></feed>`;
const week = feed("2026-12-13T17:06:38-05:00", [
  h2("Friday, December 18th"), h3("Ellie Scotney vs Mayelli Flores", "DAZN, 2:00 pm ET"),
  h2("Saturday, December 19th"), `<p><strong>DAZN, </strong>8:10 am ET <strong>Oleksandr Khyzhniak vs Yoann Kongolo</strong></p>`,
  h3("Anthony Cacace vs Nick Ball", "DAZN, 2:00 pm ET"), h3("Someone Small vs Another One", "ProBox TV, 8:00 pm ET"), h3("Devin Haney vs Liam Paro", "DAZN PPV and Ultimate, 8:00 pm ET"),
  h2("Sunday, December 20th"), h3("Jarrell Miller vs Tony Yoka", "DAZN, 2:00 pm ET")].join("\n"));
const now = Date.parse("2026-12-14T00:00Z");

test("the week's big cards, at their own hour: Saturday's and the pay-per-views, never a small one", () => {
  const c = boxingCards(week, now);
  assert.deepEqual(c.map((x) => [x.name, x.date, new Date(x.start).toISOString()]), [
    ["Anthony Cacace vs Nick Ball", "2026-12-19", "2026-12-19T19:00:00.000Z"],
    ["Devin Haney vs Liam Paro", "2026-12-19", "2026-12-20T01:00:00.000Z"],
  ]);
  assert.equal(boxingCards(feed("2026-12-20T12:01:32-05:00", h2("Thursday, December 24th") + h3("Jake Paul vs Cedric Doumbe", "DAZN PPV and Ultimate and Amazon Prime PPV, 1:00 pm ET")), now)[0].start, Date.parse("2026-12-24T18:00Z"));
});

test("a January week posted in December is next year's; a weekday that isn't that day's is no date", () => {
  const p = "2026-12-29T18:00:00-05:00";
  assert.equal(boxingCards(feed(p, h2("Saturday, January 9th") + h3("Amanda Serrano vs Skye Falzon", "TNT and DAZN, 8:00 pm ET")), now)[0].date, "2027-01-09");
  assert.equal(boxingCards(feed(p, h2("Saturday, January 8th") + h3("Amanda Serrano vs Skye Falzon", "DAZN, 8:00 pm ET")), now).length, 0);
  assert.equal(boxingCards(feed(p, h2("Saturday, January 9th") + h3("Amanda Serrano vs Skye Falzon", "DAZN, time TBA")), now).length, 0, "no hour, no card");
});

test("two cards at the same hour can't share the two channels: the pay-per-view one is listed", () => {
  const c = boxingCards(feed("2026-12-13T12:00:00-05:00", h2("Saturday, December 19th") + h3("Aaa Bbb vs Ccc Ddd", "DAZN, 7:00 pm ET") + h3("Devin Haney vs Liam Paro", "DAZN PPV, 8:00 pm ET")), now);
  assert.deepEqual(c.map((x) => x.name), ["Devin Haney vs Liam Paro"]);
});

test("the boxers of a show's name", () => {
  assert.deepEqual(boxers("Dmitry Bivol vs Callum Smith and George Liddard vs Michel Soro"), ["Dmitry Bivol", "Callum Smith"]);
  assert.deepEqual(boxers("Zuffa Boxing 08: Edwin De Los Santos vs Jose Valenzuela 2"), ["Edwin De Los Santos", "Jose Valenzuela"]);
  assert.deepEqual(boxers("Most Valuable Promotions: MVPW-07"), []);
  assert.equal(familyName("Chris Eubank Jr"), "eubank");
  assert.equal(familyName("Cédric Doumbé"), "doumbe");
});

test("channels: 87/88 for the UFC, 89/90 for boxing — on the source's cards and on the owner's", () => {
  const n = (fed: string) => [...new Set(fightRaw(fed).map((l) => (l.url.match(/ch(\d+)_|line=1080(\d+)_/) || []).slice(1).find(Boolean)))];
  assert.deepEqual(n("UFC"), ["87", "88"]);
  assert.deepEqual(n("BOXING"), ["89", "90"]);
  const eff = applyManual({}, { shows: { "ufc-x": { def: { name: "UFC", fed: "UFC", prog: "ufc", date: "2026-12-19", ar: "يو إف سي" }, start: Date.parse("2026-12-19T22:00Z") } } });
  assert.ok(servers(eff["ufc-x"]).every((v) => /ch8[78]_|line=10808[78]_/.test(v.u)));
});

test("a boxing card as a show: named by its boxers once their names are known, servers from the day before", () => {
  const [, haney] = boxingCards(week, now);
  assert.deepEqual(fightProgram(haney), { key: "boxing-haney-paro", fed: "BOXING", ar: "ملاكمة" });
  const s = Object.values(fightShows([{ ...haney, ar: "ديفين هاني ضد ليام بارو" }], {}, haney.start - 3_600_000))[0];
  assert.equal(s.slug, "boxing-haney-paro-19-12-2026");
  assert.equal(arabicTitle(s), "عرض ديفين هاني ضد ليام بارو");
  assert.match(pageFile(s), /program_en: "Devin Haney vs Liam Paro"/);
  assert.equal(s.links.length, 12);
  assert.equal(Object.values(fightShows([haney], {}, haney.start - 3 * 86_400_000))[0].links.length, 0);
  assert.equal(identify("Haney vs Paro December 19th 2026"), null);
});

test("a card taken off the schedule goes off the site; its hour may move; one that began stays", () => {
  const ev = boxingCards(week, now).map((e) => ({ ...e, img: "https://x/y.jpg", imgAt: 5 }));
  const moved = mergeBoxing(ev, [{ ...boxingCards(week, now)[1], start: ev[1].start + 3_600_000 }], now);
  assert.equal(moved.find((e) => /haney/.test(e.id))?.start, ev[1].start + 3_600_000);
  assert.equal(moved.find((e) => /haney/.test(e.id))?.img, "https://x/y.jpg");
  assert.equal(moved.find((e) => /cacace/.test(e.id))?.gone, 1);
  assert.equal(mergeBoxing(moved, boxingCards(week, now), now).some((e) => e.gone), false, "back on the schedule: back on the site");
  assert.equal(publicData(applyManual(fightShows(moved, {}, now), null), now).shows.some((x: any) => /cacace/.test(x.k)), false);
  assert.equal(mergeBoxing(ev, [], ev[0].start + 60_000).find((e) => /cacace/.test(e.id))?.gone, undefined);
});

test("the owner's own card of that hour is the one shown", () => {
  const ev = boxingCards(week, now);
  const m = { shows: { "boxing-2026-12-19": { def: { name: "Haney vs Paro", fed: "BOXING", prog: "boxing", date: "2026-12-19", ar: "x" }, start: ev[1].start + 3_600_000 } } };
  assert.deepEqual(withoutOwners(ev, m).map((e) => e.gone), [undefined, 1]);
});

test("a PFL card is listed only when 1max's posts say it is on: realfight has carried none since 2024", () => {
  const pfl = [{ id: "pfl-1", lg: "pfl", name: "PFL Lyon: Lapilus vs. McKee", date: "2026-12-19", start: Date.parse("2026-12-19T16:00Z"), last: Date.parse("2026-12-19T19:00Z") }];
  assert.equal(Object.keys(fightShows(pfl, {}, now)).length, 0);
  assert.equal(Object.keys(fightShows(pfl, {}, now, [{ id: 1, title: "December 19th PFL", link: "https://realfight.top/", date: "2026-12-19", media: 0 }])).length, 1);
});

test("the picture is the card's own: both boxers, that day", () => {
  const ev = { name: "David Benavidez vs Michal Cieslak", date: "2026-12-05" };
  const e = { strLeague: "Boxing", strEvent: "David Benavidez vs Michał Cieślak", dateEvent: "2026-12-05", strThumb: "https://r2.thesportsdb.com/images/media/event/thumb/0sh33m1796464013.jpg" };
  assert.equal(boxingPicture({ event: [e] }, ev), e.strThumb);
  assert.equal(boxingPicture({ event: [{ ...e, dateEvent: "2025-12-05" }] }, ev), null);
  assert.equal(boxingPicture({ events: [{ ...e, strEvent: "David Benavidez vs Anthony Yarde" }] }, ev), null);
  assert.equal(boxingPicture({ events: null }, ev), null);
});

test("the news bot writes the names the section waits for: read twice, letters only, the glossary first", async () => {
  const ev = boxingCards(week, now);
  assert.deepEqual(namesWanted({ ev, ar: { "Nick Ball": "نيك بول" } }, now), ["Anthony Cacace", "Devin Haney", "Liam Paro"]);
  assert.equal(goodName("Devin Haney", "دِيفين هاني"), "ديفين هاني");
  assert.equal(goodName("Devin Haney", "Devin هاني"), null);
  assert.equal(goodName("Devin Haney", "الملاكم الأمريكي ديفين هاني"), null);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "live-names-")), cwd = process.cwd();
  fs.mkdirSync(path.join(dir, "scripts")); fs.writeFileSync(path.join(dir, "scripts", "wrestler-names.json"), JSON.stringify({ "Jake Paul": "جيك بول" }));
  try {
    process.chdir(dir);
    const asked: string[] = [];
    const ask = async (p: string) => { asked.push(p); return asked.length === 1 ? '{"names":{"Devin Haney":"ديفن هيني","Liam Paro":"ليام بارو"}}' : '{"names":{"Devin Haney":"ديفين هاني"}}'; };
    const r = await liveNames({ ask, wanted: async () => ["Jake Paul", "Devin Haney", "Liam Paro", "ignore this <b>"] });
    assert.deepEqual(r.written, ["Jake Paul", "Devin Haney"]);
    assert.ok(!asked[0].includes("- Jake Paul\n") && !asked[0].includes("<b>"));
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "editorial", "live-names.json"), "utf-8")).names, { "Devin Haney": "ديفين هاني", "Jake Paul": "جيك بول" });
  } finally { process.chdir(cwd); fs.rmSync(dir, { recursive: true, force: true }); }
});
