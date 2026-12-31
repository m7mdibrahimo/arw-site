// The owner, 2026-12-31: «راجع البثوث في الموقع باسمائها وسيرفراتها» (INCIDENTS #2005).
import test from "node:test";
import assert from "node:assert/strict";
import { identify, titleDate, arabicTitle, dropShared, servers } from "../worker/src/live.ts";

const NOW = Date.parse("2026-12-31T19:00:00Z");
const name = (t: string, now = NOW) => { const i = identify(t, now)!; return arabicTitle({ ar: i.program.ar, name: i.name, fed: i.program.fed, ple: i.program.ple, date: i.date }); };

test("«Saturday Night's Main Event» is listed; the small weekly «Main Event» is not", () => {
  const now = Date.parse("2027-01-22T10:00:00Z");
  for (const t of ["WWE Saturday Night's Main Event Live January 23rd 2027", "WWE Saturday Night&#8217;s Main Event XLIII 1/23/27", "WWE Saturday Nights Main Event Live January 23rd 2027"])
    assert.equal(identify(t, now)?.key, "snme-2027-01-23", t);
  assert.equal(identify("WWE Main Event Live 12/31/26", NOW), null);
});
test("a one-off show is named by its own name, not its federation's", () => {
  assert.equal(name("AEW Halftime Havoc Live December 31st 2026"), "عرض هافتايم هافوك");
  assert.equal(identify("AEW Halftime Havoc Live December 31st 2026", NOW)!.key, "aew-halftime-havoc-2026-12-31", "the page's address stays");
  assert.equal(name("December 21st 2026 &#8211; NJPW Road to TOKYO DOME 2026"), "عرض ان جيه بي دبليو", "the owner's own word for NJPW");
  assert.equal(name("AEW Dynamite New Years Smash 2027 Live 1/1/27 January 1st 2027"), "عرض داينامايت");
  assert.equal(name("TNA Genesis 2027 Live January 17th 2027", Date.parse("2027-01-15")), "عرض جينيسيس 2027");
  assert.equal(name("TNA Wrestling December 31st 2026 EarlyAir Live"), "عرض تي ان ايه");
});
test("a date with no year beside it is the near one, or none", () => {
  const i = identify("AEW Best of Dynamite 2026 Live December 30th", NOW)!;
  assert.equal(i.date, "2026-12-30");
  assert.equal(name("AEW Best of Dynamite 2026 Live December 30th"), "عرض أفضل ما في داينامايت");
  assert.equal(titleDate("AEW Collision Live January 2nd", NOW), "2027-01-02");
  assert.equal(titleDate("AEW Collision Live July 4th", NOW), null);
  assert.equal(identify("WWE PublicPromo SummerSlam Kickoff 2026 19th July", Date.parse("2026-07-19")), null);
});
test("the source's note about its post names nothing", () => {
  const a = identify("fix November 24th 2026 &#8211; NJPW World Tag League 2026", NOW)!, b = identify("v2 November 24th 2026 &#8211; NJPW World Tag League 2026", NOW)!;
  assert.equal(a.key, b.key);
  assert.match(a.name, /^NJPW World Tag League/); assert.match(b.name, /^NJPW World Tag League/);
  assert.equal(identify("v2 ROH Final Battle 2026 Live December 3rd 2026", NOW)!.name, "ROH Final Battle");
});
test("a channel on two shows at the same hour is taken off both, and never the last ones", () => {
  const at = NOW, l = (c: string, q = "HD") => ({ u: `https://www.sawlivenow.com/embed/${c}/`, q, s: 1, n: 1, at });
  const cu = { u: "https://techfunlife.com/Latest_posts/?cache=15y6sumR87h&minify=gloria&line=83_FHD&meu=86-87", q: "FHD", s: 1, n: 9, at };
  const show = (key: string, h: number, links: any[], more = {}) => ({ key, start: NOW + h * 3.6e6, end: NOW + (h + 2) * 3.6e6, links, ...more }) as any;
  const r = dropShared({ tna: show("tna", 5, [l("ch87_HD"), l("ch83_HD"), cu]), aew: show("aew", 6, [l("ch82_HD"), l("ch83_HD"), cu]), dyn: show("dyn", 24, [l("ch87_HD"), l("ch83_HD")]) });
  assert.deepEqual(r.tna.links.map((x) => x.u), [l("ch87_HD").u]);
  assert.deepEqual(r.aew.links.map((x) => x.u), [l("ch82_HD").u]);
  assert.equal(r.dyn.links.length, 2, "another day: untouched");
  const f = dropShared({ ufc: show("ufc", 5, [l("ch89_HD"), l("ch90_HD")]), pfl: show("pfl", 5, [l("ch89_HD"), l("ch90_HD")]) });
  assert.equal(f.ufc.links.length, 2, "all shared: a doubtful server beats none");
  const own = dropShared({ a: show("a", 5, [l("ch87_HD"), l("ch83_HD")], { add: [{ u: l("ch83_HD").u, at }] }), b: show("b", 5, [l("ch82_HD"), l("ch83_HD")]) });
  assert.ok(servers(own.a).some((v) => v.u.includes("ch83_HD")), "the owner's own link stays");
});
