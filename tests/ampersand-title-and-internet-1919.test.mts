// INCIDENTS #1919: «جي بي إل & Cole Show» for the programme "The JBL & Cole Show", and «على إنترنت».
import { test } from "node:test";
import assert from "node:assert/strict";
import { ampersandTitleInEnglish, applyCorrections } from "../scripts/news-qa.ts";

const NAMES = { JBL: "جي بي إل", "Michael Cole": "مايكل كول" };

test("a programme title joined by & stays whole in English", () => {
  const out = "برنامجا باسم The JBL & Cole Show، وهو ما منح رودز منصة مع جي بي إل";
  const draft = "برنامجا باسم جي بي إل & Cole Show، وهو ما منح رودز منصة مع جي بي إل";
  assert.equal(ampersandTitleInEnglish(draft, "their own series, The JBL & Cole Show, which gave", NAMES), out);
  assert.equal(ampersandTitleInEnglish(draft, "their own series, The JBL &amp; Cole Show, which gave", NAMES), out);
  assert.equal(ampersandTitleInEnglish(draft, "JBL and Cole had a show", NAMES), draft);
});

test("«على إنترنت» takes its article", () => {
  assert.equal(applyCorrections("أطلق برنامجا على إنترنت باسم"), "أطلق برنامجا على الإنترنت باسم");
  assert.equal(applyCorrections("عبر الإنترنت"), "عبر الإنترنت");
});
