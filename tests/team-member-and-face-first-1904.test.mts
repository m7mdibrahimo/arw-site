// INCIDENTS #1904: Jacob Fatu written for Talla Tonga inside the MFTs' brackets, and «وجها لوجه» for "face first".
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, faceFirstNotFaceToFace, teamListMemberFromSource } from "../scripts/news-qa.ts";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
const card = "WWE Tag Team Championship: The MFTs (Tama Tonga &amp; Talla Tonga) (c) defeated Fraxiom (Nathan Frazer & Axiom)\nSolo Sikoa & Jacob Fatu defeated Lucien Price & Bronco Nima of The 946";

test("a team's brackets carry the members the source names", () => {
  assert.equal(teamListMemberFromSource("نجح فريق إم إف تي (تاما تونغا وجاكوب فاتو) في الدفاع", card, names), "نجح فريق إم إف تي (تاما تونغا وتالا تونغا) في الدفاع");
  assert.equal(teamListMemberFromSource("إم إف تي (جاكوب فاتو وتاما تونغا)", card, names), "إم إف تي (تالا تونغا وتاما تونغا)");
  for (const s of ["إم إف تي (تاما تونغا وتالا تونغا)", "هزم سولو سيكوا وجاكوب فاتو", "عرض (26 ديسمبر)", "(سولو سيكوا وجاكوب فاتو)"]) assert.equal(teamListMemberFromSource(s, card, names), s);
});

test("face first is a fall on the face, not a meeting", () => {
  const src = "Corbin would move out of the way, resulting in Cody landing face first on the mat.";
  assert.equal(faceFirstNotFaceToFace("ليصطدم رودز بالأرض وجها لوجه.", src), "ليصطدم رودز بالأرض على وجهه.");
  assert.equal(faceFirstNotFaceToFace("وقف وجها لوجه أمام كوربين", src), "وقف وجها لوجه أمام كوربين");
  assert.equal(faceFirstNotFaceToFace("ليصطدم رودز بالأرض وجها لوجه.", "They met face to face."), "ليصطدم رودز بالأرض وجها لوجه.");
});

test("the broken phrases are corrected", () => {
  assert.equal(applyCorrections("لم تكن بهدف انتقادا."), "لم تكن بهدف الانتقاد.");
  assert.equal(applyCorrections("في صالة ويلكس-بار في ولاية بنسلفانيا"), "في مدينة ويلكس-باري في ولاية بنسلفانيا");
  assert.equal(applyCorrections("ضمن استمرار عداوتهم المستمرة"), "ضمن استمرار عداوتهم");
  assert.equal(applyCorrections("ويلكس-باري"), "ويلكس-باري");
});
