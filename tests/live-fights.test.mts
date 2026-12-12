import { test } from "node:test";
import assert from "node:assert/strict";
import { fightEvents, fightProgram, fightShows, etDate, espnRange, servers, applyManual, publicData, pageFile, arabicTitle, FIGHT_CHANNELS, fightPostDate, fightImage, withFightImages, titleStart } from "../worker/src/live.ts";

// Owner 2026-12-11: realfight.top (1max's site for fights) — UFC and other fight cards in «بث مباشر», with its servers,
// «الاحترافية والدقة». Its pages are behind a robot check the bot never goes around: the times come from ESPN's
// schedule (each bout's own start), the servers are realfight's own channels ch89/ch90.

const espn = {
  events: [{
    id: "600061401", name: "UFC 335: Oliveira vs. Lopes", date: "2026-12-12T22:00Z",
    competitions: [
      { date: "2026-12-12T22:00Z" }, { date: "2026-12-12T22:00Z" }, { date: "2026-12-13T00:00Z" }, { date: "2026-12-13T02:00Z" }, { date: "2026-12-13T02:00Z" },
    ],
  }, {
    id: "600061402", name: "UFC Fight Night: Adesanya vs Kopylov", date: "2026-12-05T15:00Z",
    competitions: [{ date: "2026-12-05T14:50Z" }, { date: "2026-12-05T18:00Z" }],
  }, { id: "", name: "broken" }],
};

test("a card starts with its first bout and ends three hours after its last block, dated in New York", () => {
  const [a, b] = fightEvents(espn, "ufc");
  assert.equal(fightEvents(espn, "ufc").length, 2);
  assert.equal(a.start, Date.parse("2026-12-12T22:00Z"));
  assert.equal(a.last, Date.parse("2026-12-13T02:00Z"));
  assert.equal(a.date, "2026-12-12");                     // 02:00Z on the 13th is still the 12th in New York
  assert.equal(b.start, Date.parse("2026-12-05T14:50Z"));
  assert.equal(etDate(Date.parse("2026-12-13T04:59Z")), "2026-12-12");
  assert.match(espnRange(Date.parse("2026-12-11T00:00Z")), /^20261210-20261219$/);
});

test("names: «عرض يو إف سي 335», «عرض يو إف سي فايت نايت», «عرض بي إف إل»; the English line is ESPN's own", () => {
  assert.deepEqual(fightProgram({ lg: "ufc", name: "UFC 335: Oliveira vs. Lopes" }), { key: "ufc-335", fed: "UFC", ar: "يو إف سي 335" });
  assert.deepEqual(fightProgram({ lg: "ufc", name: "UFC Fight Night: Adesanya vs Kopylov" }), { key: "ufc-fight-night", fed: "UFC", ar: "يو إف سي فايت نايت" });
  assert.deepEqual(fightProgram({ lg: "pfl", name: "PFL Lyon: Lapilus vs. McKee" }), { key: "pfl", fed: "PFL", ar: "بي إف إل" });
  const now = Date.parse("2026-12-12T12:00Z");
  const s = fightShows(fightEvents(espn, "ufc"), {}, now)["ufc-335-2026-12-12"];
  assert.equal(s.slug, "ufc-335-12-12-2026");
  assert.equal(arabicTitle(s), "عرض يو إف سي 335");
  assert.equal(s.name, "UFC 335: Oliveira vs. Lopes");
  assert.match(pageFile(s), /title: "بث مباشر عرض يو إف سي 335"/);
  assert.match(pageFile(s), /federation: "UFC"/);
});

test("all twelve of realfight's servers from a day before the card: six that play here, then its six CatchUp after them", () => {
  const evs = fightEvents(espn, "ufc");
  const early = fightShows(evs, {}, Date.parse("2026-12-11T21:00Z"))["ufc-335-2026-12-12"];
  assert.equal(early.links.length, 0);
  assert.deepEqual(early.srcs, []);
  const day = fightShows(evs, {}, Date.parse("2026-12-11T22:00Z"))["ufc-335-2026-12-12"];
  assert.deepEqual(day.links.slice(0, 6).map((l) => l.u), FIGHT_CHANNELS.map((c) => `https://www.sawlivenow.com/embed/${c}/`));
  assert.deepEqual(day.srcs, ["realfight"]);
  const sv = servers(applyManual({ [day.key]: day }, null)[day.key]);
  assert.equal(sv.length, 12);
  assert.ok(sv.slice(0, 6).every((v) => !v.x), "the six that play here come first");
  assert.ok(sv.slice(6).every((v) => v.x && v.u.startsWith("https://visualnewshub.com/realism.php?")), "then realfight's CatchUp, opening on its own page");
  assert.deepEqual(sv.map((v) => v.q), ["HD", "HD", "SD", "SD", "LQ", "LQ", "HD", "HD", "SD", "SD", "LQ", "LQ"]);
  // each CatchUp sits where its channel sits: «CatchUp 89 HD» after the in-page order of «ch89_HD»
  assert.deepEqual(sv.slice(6).map((v) => new URL(v.u).searchParams.get("line")), sv.slice(0, 6).map((v) => "1080" + v.u.match(/ch(\d+_[A-Z]+)/)![1]));
});

test("a live link 1max's fight page carries is added once; its copy of a channel isn't listed twice", () => {
  const evs = fightEvents(espn, "ufc");
  evs[0].links = [
    { url: "https://dailypudding.com/category/b.php?live=ch89_SD&meu=89-90", label: "Stream 89 SD", group: "", q: "SD", embed: false },
    { url: "https://www.sawlivenow.com/embed/ch91_HD/", label: "Stream 91 HD", group: "", q: "HD", embed: false },
  ];
  const s = fightShows(evs, {}, Date.parse("2026-12-12T22:30Z"))["ufc-335-2026-12-12"];
  const sv = servers(applyManual({ [s.key]: s }, null)[s.key]);
  assert.equal(sv.length, 13);
  assert.equal(new Set(sv.map((v) => v.u)).size, 13);
  assert.ok(sv.some((v) => v.u.includes("ch91_HD")));
});

test("a card keeps its page, picture and first-seen time from one minute to the next; /live/data lists it on time", () => {
  const evs = fightEvents(espn, "ufc");
  const t1 = Date.parse("2026-12-12T10:00Z");
  const first = fightShows(evs, {}, t1);
  const k = "ufc-335-2026-12-12";
  first[k].page = "done"; first[k].pageAt = t1; first[k].pageV = 7; first[k].img = "/content/images/live-ufc-335-12-12-2026.jpg";
  const next = fightShows(evs, first, t1 + 60_000)[k];
  assert.equal(next.page, "done");
  assert.equal(next.img, "/content/images/live-ufc-335-12-12-2026.jpg");
  assert.equal(next.firstAt, t1);
  assert.equal(next.links[0].at, first[k].links[0].at);
  // live from the main card (the last block), not the first prelim (owner 2026-12-12)
  const pre = publicData(applyManual({ [k]: next }, null), Date.parse("2026-12-12T23:00Z")).shows.find((x: any) => x.k === "ufc-335-12-12-2026");
  assert.equal(pre?.st, "soon");
  const live = publicData(applyManual({ [k]: next }, null), Date.parse("2026-12-13T02:30Z")).shows.find((x: any) => x.k === "ufc-335-12-12-2026");
  assert.equal(live?.st, "live");
  assert.equal(live?.n, 12);
  assert.equal(publicData(applyManual({ [k]: next }, null), Date.parse("2026-12-13T05:01Z")).shows.find((x: any) => x.k === "ufc-335-12-12-2026")?.st, "ended");
});

test("a boxing card the owner adds by hand (no public schedule) gets realfight's channels; a wrestling one doesn't", () => {
  const start = Date.parse("2026-12-11T20:00Z");
  const eff = applyManual({}, { shows: {
    "boxing-2026-12-11": { def: { name: "Fury vs Joshua", fed: "BOXING", prog: "boxing", date: "2026-12-11", ar: "فيوري ضد جوشوا" }, start },
    "raw-2026-12-14": { def: { name: "WWE Raw", fed: "WWE", prog: "raw", date: "2026-12-14", ar: "الرو" }, start },
  } });
  assert.equal(servers(eff["boxing-2026-12-11"]).length, 12);
  assert.deepEqual(eff["boxing-2026-12-11"].srcs, ["realfight"]);
  assert.equal(servers(eff["raw-2026-12-14"]).length, 0);
});

test("the wrestling sources still never take a UFC post as a wrestling show", async () => {
  const { identify } = await import("../worker/src/live.ts");
  assert.equal(identify("UFC 335 Oliveira vs Lopes December 12th 2026"), null);
  assert.equal(identify("December 11th MMA Bxxing"), null);
});

test("a card's picture is 1max's post's for it, matched by the card's name in realfight's address — never a guess", () => {
  assert.equal(fightPostDate("December 11th MMA Bxxing", "2026-12-11T05:46:01"), "2026-12-11");
  assert.equal(fightPostDate("January 2nd MMA", "2026-12-31T20:00:00"), "2027-01-02");
  const posts = [
    { id: 1, title: "December 11th MMA Bxxing", link: "https://realfight.top/tyson-fury-vs-anthony-joshua-december-11th-2026/", date: "2026-12-11", media: 9, img: "https://1max.top/wp-content/uploads/2026/12/ddddd.jpg" },
    { id: 2, title: "December 12th MMA U@C", link: "https://realfight.top/", date: "2026-12-12", media: 8, img: "https://1max.top/wp-content/uploads/2026/12/u335.jpg" },
  ];
  assert.equal(fightImage({ name: "Tyson Fury vs Anthony Joshua", date: "2026-12-11", prog: "boxing" }, posts, 1), posts[0].img);
  assert.equal(fightImage({ name: "Tyson Fury vs Anthony Joshua", date: "2026-12-12", prog: "boxing" }, posts, 1), null, "another day: no");
  assert.equal(fightImage({ name: "UFC 335: Oliveira vs. Lopes", date: "2026-12-12", prog: "ufc-335" }, posts, 1), posts[1].img, "the front page, the one card of the day");
  assert.equal(fightImage({ name: "UFC 335: Oliveira vs. Lopes", date: "2026-12-12", prog: "ufc-335" }, posts, 2), null, "two cards that day: no guess");
  const eff = applyManual({}, { shows: { "boxing-2026-12-11": { def: { name: "Tyson Fury vs Anthony Joshua", fed: "BOXING", prog: "boxing", date: "2026-12-11", ar: "x" }, start: Date.parse("2026-12-11T20:00Z") } } });
  assert.equal(withFightImages(eff, { posts })["boxing-2026-12-11"].srcImg, posts[0].img);
});

test("a start written in the post's title wins: «6AM EarlyAir … 12/11/26» is 6 AM Eastern that day", () => {
  assert.equal(titleStart("6AM EarlyAir WWE Smackdown Live Australia Adfree 12/11/26", "2026-12-11")?.at, Date.parse("2026-12-11T11:00Z"));
  assert.equal(titleStart("6PM ET EarlyStart – WWE Raw Live Adfree 11/23/26", "2026-11-23")?.at, Date.parse("2026-11-23T23:00Z"));
  assert.equal(titleStart("WWE Raw Live Adfree 12/7/26", "2026-12-07"), null);
  assert.equal(titleStart("WWE Survivor Series WarGames 2026 PPV Live 11/28/26", "2026-11-28"), null);
});

test("the owner's order from the panel comes first on /live/data; the rest after it by time", async () => {
  const { publicData, orderOf } = await import("../worker/src/live.ts");
  const t0 = Date.parse("2026-12-11T12:00Z");
  const mk = (key: string, h: number) => ({ key, slug: key, date: "2026-12-11", fed: "WWE", prog: "raw", ar: "رو", name: key, start: t0 + h * 3600e3, how: "text", end: t0 + (h + 3) * 3600e3, srcImg: null, img: "/x.jpg", srcs: [], links: [], firstAt: 0 });
  const shows: any = { a: mk("a", 1), b: mk("b", 2), c: mk("c", 3) };
  assert.deepEqual(publicData(shows, t0).shows.map((s: any) => s.k), ["a", "b", "c"]);
  const d = publicData(shows, t0, false, {}, ["c", "a"]).shows;
  assert.deepEqual(d.map((s: any) => s.k), ["c", "a", "b"]);
  assert.deepEqual(d.map((s: any) => s.o || 0), [1, 2, 0]);
  assert.equal(orderOf({ order: ["x"] }, "y"), 0);
});

test("nothing goes out without its picture: a show waits off /live/data and gets no page until it has one, or two hours before it starts", async () => {
  const { publicData, NO_PIC_GRACE } = await import("../worker/src/live.ts");
  const t0 = Date.parse("2026-12-12T12:00Z");
  const mk = (key: string, h: number, img: string | null, manual?: 1) => ({ key, slug: key, date: "2026-12-12", fed: "UFC", prog: "ufc-335", ar: "x", name: key, start: t0 + h * 3600e3, how: "countdown", end: t0 + (h + 7) * 3600e3, srcImg: null, img, srcs: [], links: [], firstAt: 0, ...(manual ? { manual } : {}) });
  const shows: any = { a: mk("a", 10, null), b: mk("b", 10, "/b.jpg"), c: mk("c", 1, null), d: mk("d", 10, null, 1) };
  assert.equal(NO_PIC_GRACE, 2 * 3600e3);
  assert.deepEqual(publicData(shows, t0).shows.map((s: any) => s.k).sort(), ["b", "c", "d"]);
});
