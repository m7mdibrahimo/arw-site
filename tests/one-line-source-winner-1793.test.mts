import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections } from "../scripts/news-qa.ts";
import * as W from "../scripts/fightful-watcher.ts";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
// INCIDENTS #1793: WWE SmackDown 18 Dec, Ringside's page — its plain text is ONE line.
const CARD = "Tonight's WWE SmackDown, airing December 18, 2026, sees Trick Williams defend his title against Damian Priest. WWE United States Championship Match: Trick Williams (c) vs. Damian Priest. Singles Match: Chelsea Green vs. Blake Monroe. ";
const FIRST = "Monroe then hits a headbutt. Green then superkicks Monroe. Green then rolls Monroe up for the win. The winner of the Singles Match, Chelsea Green! After the match, Blake Monroe chops Chelsea Green down. We then go backstage. "
  + "Frazer then hits a Phoenix Splash for a near fall. GUNTHER then applies a sleeper hold, forcing the referee to call for the bell after Frazer passes out. The winner of the Singles Match, “The Ring General” GUNTHER! After the match, Axiom ambushes GUNTHER, but GUNTHER hits him with multiple Powerbombs. We then see Nick Aldis talking on the phone. He looks busy. ";
const MAIN = "The match starts off with both men locking up. Williams then unloads on Priest. Priest then gets a jackknife cover for the win. The winner and new WWE United States Champion, Damian Priest! After the match, an angered Williams hits Priest with the belt.";
const HEAD = "الحدث الرئيسي (Main Event): بطولة الولايات المتحدة";
const body = (winner: string, finish = "بعد تنفيذ حركة باوربومب وتثبيته") => [
  "**المواجهة الأولى: نزال فردي**", "فازت تشيلسي غرين على بليك مونرو.", "🏆 **الفائزة:** تشيلسي غرين",
  "**المواجهة الثانية: نزال فردي**", `فاز غونتر على ناثان فرايزر ${finish}.`, "🏆 **الفائز:** غونتر",
  `**${HEAD}**`, "دافع تريك ويليامز عن لقب بطولة الولايات المتحدة أمام داميان بريست.", `🏆 **الفائز:** ${winner}`,
].join("\n\n");

test("a one-line page: the winner of a match that hasn't started is refused", () => {
  assert.deepEqual(W.unbackedOrEmptyMatches(CARD + FIRST, body("تريك ويليامز"), names).unbacked, [HEAD]);
});

test("the loser written as the winner is refused; the announced winner passes", () => {
  assert.deepEqual(W.unbackedOrEmptyMatches(CARD + FIRST + MAIN, body("تريك ويليامز"), names).unbacked, [HEAD]);
  assert.deepEqual(W.unbackedOrEmptyMatches(CARD + FIRST + MAIN, body("داميان بريست"), names).unbacked, []);
});

test("a match ended by a sleeper hold isn't written as a pin", () => {
  assert.deepEqual(W.submissionWrittenAsPin(CARD + FIRST, body("داميان بريست"), names), ["المواجهة الثانية: نزال فردي"]);
  assert.deepEqual(W.submissionWrittenAsPin(CARD + FIRST, body("داميان بريست", "بحركة خنق أفقدته الوعي"), names), []);
});

test("an accent in the source («Black Ónix») is the glossary's name", () => {
  const src = `Black Ónix & Dreyko def. King Jaguar & Rencor.\nFuturo def. Max Star.`;
  const b = "**المواجهة الأولى: نزال فرق**\n\nهزم بلاك أونيكس ودرايكو كلا من كينغ جاغوار ورينكور.\n\n🏆 **الفائزون:** بلاك أونيكس ودرايكو";
  assert.deepEqual(W.unbackedOrEmptyMatches(src, b, names).unbacked, []);
});

test("PeoplesBank Arena and the ring shared at the John Cena Classic", () => {
  for (const [bad, good] of [
    ["من صالة بيبلز بنيك ألديس في هارتفورد", "من صالة PeoplesBank Arena في هارتفورد"],
    ["من مشاركة هيل القاعة مع أوينز في بطولة جون سينا", "من مشاركة هيل الحلبة مع أوينز في بطولة جون سينا"],
    ["بسبب إصابة في تمزق أربطة اليد", "بسبب تمزق في أربطة اليد"],
  ]) {
    assert.equal(applyCorrections(bad), good);
    assert.equal(applyCorrections(good), good);
  }
});
