import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const E = createRequire(import.meta.url)("../lib/english-results.cjs");
const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const names = E.namesFrom(read("editorial/show-card-names.json"), read("scripts/wrestler-names.json"));
const sides = (l: string) => E.parseLine(l, names)?.sides;

test("an English result line gives who faced whom and never who won (INCIDENTS #1853)", () => {
  assert.deepEqual(sides("AEW National Championship: Andrade El Ídolo (c) def. PAC (w/ Marina Shafir) to retain the title.").length, 2);
  assert.equal(E.parseLine("Three-Way Match: Persephone def. Lluvia & Olympia.", names).sides.length, 3);
  assert.equal(sides("Darby Allin def. Bear Bronson. Cedric Alexander accidentally tripped Bear, leading to the finish.").length, 2);
  assert.equal(sides("HOG Tag Team Championship Match: The Hardys (Matt & Jeff Hardy) (c) def. Angel Jacquez & Idris Jackson and KC Navarro & Ricky Sosa to retain the titles").length, 3);
  assert.deepEqual(sides("World Tag League B Block: Dangerous Tekkers (Zack Sabre Jr. & Taichi) (1-1, 2 points) def. United Empire (Great-O-Khan & HENARE) (0-2, 0 points)")[0].includes("زاك سيبر جونيور"), true);
  assert.equal(sides("TNA Knockouts TV Championship: M by Elegance (c) def. Jada Stone").length, 2);
  assert.equal(E.parseLine("Kevin Owens speaks to the crowd.", names), null);
  const unknown = new Set<string>();
  assert.equal(E.parseLine("Nobody Knownhere def. Jon Moxley", names, unknown).sides, undefined);
  assert.deepEqual([...unknown], ["Nobody Knownhere"]);
  assert.equal(E.labelOf("AAA World Cruiserweight Championship Number One Contenders Match"), "نزال لتحديد المنافس الأول على بطولة AAA للكروزرويت");
});

const line = (a: string, b: string) => `<p>${a} def. ${b}.</p>`;
test("a card needs 70% of the report's lines, and is in alphabetical order without the winner (INCIDENTS #1853)", () => {
  const html = line("Jon Moxley", "Darby Allin") + line("Will Ospreay", "Kyle Fletcher") + line("Kyle Fletcher", "Will Ospreay") + line("Persephone", "Thekla");
  const { card } = E.cardFromPost({ link: "https://x/", html }, names);
  assert.equal(card.matches.length, 3, "a rematch is shown once");
  for (const m of card.matches) assert.deepEqual(m.sides, [...m.sides].sort((a: string, b: string) => a.localeCompare(b, "ar")));
  assert.ok(E.cardFromPost({ link: "https://x/", html: html + line("Aaaa Bbbb", "Cccc Dddd") + line("Eeee Ffff", "Gggg Hhhh") + line("Iiii Jjjj", "Kkkk Llll") }, names).error);
});

test("only the one results post of the show's own evening is read (INCIDENTS #1853)", () => {
  const now = Date.parse("2026-12-24T12:00:00Z"), post = (title: string, date: string) => ({ title, date, link: title });
  const show = { program_name: "MLW Fusion", title: "MLW Fusion 19.12.2026", event_date: "2026-12-19", file: "mlw-fusion-19-12-2026.md" };
  const right = post("MLW Fusion Results (12/17)", "2026-12-22T10:00:00");
  assert.equal(E.reportFor(show, [right, post("MLW Fusion Results (12/10)", "2026-12-15T10:00:00"), post("MLW Fusion Preview (12/17)", "2026-12-17T10:00:00"), post("NWA Powerrr Results (12/19)", "2026-12-23T10:00:00")], [], now), right);
  assert.equal(E.reportFor(show, [right, post("MLW Fusion Results (12/19)", "2026-12-20T10:00:00")], [], now), null, "two reports: neither");
  assert.equal(E.reportFor(show, [post("MLW Fusion Results (12/17)", "2026-12-24T09:00:00")], [], now), null, "still being written");
  const dyn = { program_name: "AEW Dynamite", title: "AEW Dynamite", event_date: "2026-12-02", file: "a.md" }, col = { ...dyn, program_name: "AEW Collision" };
  const joint = post("AEW Dynamite Results (12/2/2026)", "2026-12-03T04:00:00");
  assert.equal(E.reportFor(dyn, [joint], [dyn], now), joint);
  assert.equal(E.reportFor(dyn, [joint], [dyn, col], now), null, "one report for both shows");
  for (const p of ["CMLL Martes De Glamour", "TNA Xplosion", "WWE LFG", "UFC", "AEW Worlds End"]) assert.equal(E.programFor({ program_name: p, title: p, file: "" }), null, p);
  assert.equal(E.programFor({ program_name: "NJPW", title: "NJPW Countdown", file: "" }), null);
});

test("an AI's spelling is taken only when it is a plain Arabic name (INCIDENTS #1853)", () => {
  assert.deepEqual(E.goodNames(["Rain Conway", "Boar", "Puf", "Abu"], { "Rain Conway": "رين كونواي", Boar: "Boar", Puf: "بوف الفائز بالنزال", Abu: "البطل" }), { "Rain Conway": "رين كونواي" });
  assert.equal(E.looksLikeName("Jacy Jayne due to Fatal Influence interfering"), false);
  for (const ar of Object.values(read("editorial/show-card-names.json")) as string[]) assert.match(ar, /^[\u0621-\u064A ()]+$/, ar);
});

test("WWE Main Event is read from its own date on the month's page (INCIDENTS #1856)", () => {
  const show = { program_name: "WWE Main Event", title: "WWE Main Event 17.12.2026", event_date: "2026-12-17", file: "x.md" };
  assert.equal(E.monthlyPage(show), "https://www.smarkoutmoment.com/2026/12/wwe-main-event-results-december-2026.html");
  assert.equal(E.monthlyPage({ ...show, program_name: "WWE RAW" }), null);
  const page = '<h3 style="x">WWE MAIN EVENT RESULTS: DECEMBER 9, 2026</h3><ul><li>Giulia defeated Candice LeRae by pinfall after a face stomp.</li></ul>'
    + '<h3>WWE MAIN EVENT #742 RESULTS: DECEMBER 17, 2026</h3><ul><li>Big Cass defeated Saquon Shugars.</li><li>Los Americanos (Bravo Americano &amp; Rayo Americano) defeated LWO (Joaquin Wilde &amp; Cruz Del Toro).</li><li>Tama Tonga defeated Axiom by pinfall.&nbsp;</li></ul>'
    + '<h3>WWE MAIN EVENT #743 RESULTS: DECEMBER 23, 2026</h3><ul><li>TBD</li></ul>';
  const { card } = E.cardFromPost({ link: "https://x/", html: E.episodeOf(show, page) }, names);
  assert.equal(card.matches.length, 3);
  assert.ok(!JSON.stringify(card).includes("جوليا"), "another episode's match");
  assert.equal(E.episodeOf({ ...show, event_date: "2026-12-23" }, page), null, "not filled in yet");
  assert.equal(E.episodeOf({ ...show, event_date: "2026-12-30" }, page), null);
});
