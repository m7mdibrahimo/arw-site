import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nicknameNotTitle } from "../scripts/news-qa.ts";

test("a new nickname is not a new title (#1859)", () => {
  const src = "Bayley is trying to establish a new nickname in WWE";
  const bad = "وتسعى بايلي لترسيخ لقب جديد لها في WWE";
  assert.equal(nicknameNotTitle(bad, src), "وتسعى بايلي لترسيخ اسم شهرة جديد لها في WWE");
  assert.equal(nicknameNotTitle("اختارت لقبا جديدا", src), "اختارت اسم شهرة جديدا");
  for (const s of ["", "Bayley wants a new title.", src + " There is a new WWE Women's Champion."]) assert.equal(nicknameNotTitle(bad, s), bad);
});

test("Marko Stunt's name (#1859)", () => {
  assert.equal(applyCorrections("بينما يلتقي ماركو ستاننت مع مايك جاكسون"), "بينما يلتقي ماركو ستانت مع مايك جاكسون");
  assert.equal(applyCorrections("ماركو ستنت"), "ماركو ستانت");
});
