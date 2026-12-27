// INCIDENTS #1898: «وكسيلافاني جوردان» for Kelani Jordan, «(الليلة الثانية)» for Week Two, «نزال ثلاثي» for one against two.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fixFirstNameWithExtraLetters, oneOnTwoNotTripleThreat, weekNotNight } from "../scripts/news-qa.ts";
import { cancelHungDownloads } from "../worker/src/health";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8")) as Record<string, string>;
const known = Object.values(names);

test("letters slipped into a first name before the right surname", () => {
  const fix = (s: string) => fixFirstNameWithExtraLetters(s, ["كيلاني جوردان"], known);
  assert.equal(fix("جمع بايلي وبيكي لينش وكسيلافاني جوردان ضد الفريق"), "جمع بايلي وبيكي لينش وكيلاني جوردان ضد الفريق");
  for (const s of ["فازت وكيلاني جوردان معها", "فازت كيلاني جوردان", "تحدثت المصارعة جوردان عن النزال", "قال مايكل جوردان"]) assert.equal(fix(s), s);
  assert.equal(fixFirstNameWithExtraLetters("فاز ببطولة العالم", ["بطولة العالم"], known), "فاز ببطولة العالم");
});

test("a weekly event has weeks, not nights", () => {
  const src = "AAA Guerra de Titanes Week Two Results (12/26)";
  assert.equal(weekNotNight("نتائج عرض AAA Guerra de Titanes (الليلة الثانية): لا كاتالينا", src), "نتائج عرض AAA Guerra de Titanes (الأسبوع الثاني): لا كاتالينا");
  assert.equal(weekNotNight("نتائج العرض (الليلة الثانية)", "World Tag League Night 2 Results"), "نتائج العرض (الليلة الثانية)");
});

test("one against a team of two is a handicap match, a three-way stays", () => {
  const body = "**المواجهة الثانية: نزال ثلاثي**\n\nواجه سايكو كلاون إل كارنيكيرو وباجانو.\n";
  assert.match(oneOnTwoNotTripleThreat(body, "Psycho Clown vs. El Carnicero & Pagano ended in a no contest", names), /نزال غير متكافئ/);
  for (const src of ["Psycho Clown vs. El Carnicero vs. Pagano", "Triple Threat: Psycho Clown vs. El Carnicero & Pagano", "Daga & Psycho Clown vs. El Carnicero & Pagano"]) assert.equal(oneOnTwoNotTripleThreat(body, src, names), body);
});

const NOW = Date.parse("2026-12-27T04:10:00Z");
async function hung(step: string, startedAt: string, name = "Fightful News Auto Watcher") {
  const posts: string[] = [];
  const api = async (p: string, init?: RequestInit) => {
    if (init?.method === "POST") { posts.push(p); return new Response("{}", { status: 202 }); }
    return new Response(JSON.stringify({ jobs: [{ steps: [{ name: "Set up job", status: "completed" }, { name: step, status: "in_progress", started_at: startedAt }] }] }));
  };
  const out = await cancelHungDownloads([{ id: 7, name, status: "in_progress", run_started_at: "2026-12-27T03:50:26Z" }], api, NOW);
  return { out, posts };
}

test("a news bot stuck downloading the repository is cancelled so the waiting run starts", async () => {
  assert.deepEqual(await hung("Checkout repository", "2026-12-27T03:52:31Z"), { out: [7], posts: ["/actions/runs/7/cancel"] });
});

test("a normal download, another step or another workflow is left alone", async () => {
  assert.deepEqual((await hung("Checkout repository", "2026-12-27T04:06:00Z")).posts, []);
  assert.deepEqual((await hung("Run Fightful Watcher", "2026-12-27T03:52:31Z")).posts, []);
  assert.deepEqual((await hung("Checkout repository", "2026-12-27T03:52:31Z", "Generate Reel Video")).posts, []);
});
