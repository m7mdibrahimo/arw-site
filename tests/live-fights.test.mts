import { test } from "node:test";
import assert from "node:assert/strict";
import { fightEvents, fightProgram, fightShows, etDate, espnRange, servers, applyManual, publicData, pageFile, arabicTitle, FIGHT_CHANNELS } from "../worker/src/live.ts";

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

test("realfight's six channels play inside the page from a day before the card, never earlier; nothing else is invented", () => {
  const evs = fightEvents(espn, "ufc");
  const early = fightShows(evs, {}, Date.parse("2026-12-11T21:00Z"))["ufc-335-2026-12-12"];
  assert.equal(early.links.length, 0);
  assert.deepEqual(early.srcs, []);
  const day = fightShows(evs, {}, Date.parse("2026-12-11T22:00Z"))["ufc-335-2026-12-12"];
  assert.deepEqual(day.links.map((l) => l.u), FIGHT_CHANNELS.map((c) => `https://www.sawlivenow.com/embed/${c}/`));
  assert.deepEqual(day.srcs, ["realfight"]);
  const sv = servers(applyManual({ [day.key]: day }, null)[day.key]);
  assert.equal(sv.length, 6);
  assert.ok(sv.every((v) => !v.x), "every server plays inside the page");
  assert.deepEqual(sv.map((v) => v.q), ["HD", "HD", "SD", "SD", "LQ", "LQ"]);
});

test("a live link 1max's fight page carries is added once; its copy of a channel isn't listed twice", () => {
  const evs = fightEvents(espn, "ufc");
  evs[0].links = [
    { url: "https://dailypudding.com/category/b.php?live=ch89_SD&meu=89-90", label: "Stream 89 SD", group: "", q: "SD", embed: false },
    { url: "https://www.sawlivenow.com/embed/ch91_HD/", label: "Stream 91 HD", group: "", q: "HD", embed: false },
  ];
  const s = fightShows(evs, {}, Date.parse("2026-12-12T22:30Z"))["ufc-335-2026-12-12"];
  const sv = servers(applyManual({ [s.key]: s }, null)[s.key]);
  assert.equal(sv.length, 7);
  assert.equal(new Set(sv.map((v) => v.u)).size, 7);
  assert.ok(sv.some((v) => v.u.includes("ch91_HD")));
});

test("a card keeps its page, picture and first-seen time from one minute to the next; /live/data lists it on time", () => {
  const evs = fightEvents(espn, "ufc");
  const t1 = Date.parse("2026-12-12T10:00Z");
  const first = fightShows(evs, {}, t1);
  const k = "ufc-335-2026-12-12";
  first[k].page = "done"; first[k].pageAt = t1; first[k].pageV = 5; first[k].img = "/content/images/live-ufc-335-12-12-2026.jpg";
  const next = fightShows(evs, first, t1 + 60_000)[k];
  assert.equal(next.page, "done");
  assert.equal(next.img, "/content/images/live-ufc-335-12-12-2026.jpg");
  assert.equal(next.firstAt, t1);
  assert.equal(next.links[0].at, first[k].links[0].at);
  const live = publicData(applyManual({ [k]: next }, null), Date.parse("2026-12-12T23:00Z")).shows.find((x: any) => x.k === "ufc-335-12-12-2026");
  assert.equal(live?.st, "live");
  assert.equal(live?.n, 6);
  assert.equal(publicData(applyManual({ [k]: next }, null), Date.parse("2026-12-13T05:01Z")).shows.find((x: any) => x.k === "ufc-335-12-12-2026")?.st, "ended");
});

test("a boxing card the owner adds by hand (no public schedule) gets realfight's channels; a wrestling one doesn't", () => {
  const start = Date.parse("2026-12-11T20:00Z");
  const eff = applyManual({}, { shows: {
    "boxing-2026-12-11": { def: { name: "Fury vs Joshua", fed: "BOXING", prog: "boxing", date: "2026-12-11", ar: "فيوري ضد جوشوا" }, start },
    "raw-2026-12-14": { def: { name: "WWE Raw", fed: "WWE", prog: "raw", date: "2026-12-14", ar: "الرو" }, start },
  } });
  assert.equal(servers(eff["boxing-2026-12-11"]).length, 6);
  assert.deepEqual(eff["boxing-2026-12-11"].srcs, ["realfight"]);
  assert.equal(servers(eff["raw-2026-12-14"]).length, 0);
});

test("the wrestling sources still never take a UFC post as a wrestling show", async () => {
  const { identify } = await import("../worker/src/live.ts");
  assert.equal(identify("UFC 335 Oliveira vs Lopes December 12th 2026"), null);
  assert.equal(identify("December 11th MMA Bxxing"), null);
});
