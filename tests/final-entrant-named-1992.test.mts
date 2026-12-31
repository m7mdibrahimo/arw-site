// INCIDENTS #1992: "Final Entrant Revealed for WWE Women's Intercontinental Championship Ladder Match" went out as «الكشف عن المشاركة الأخيرة في…»:
// it reads as somebody's last match, and the name (Kelani Jordan) was only in the text.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { finalEntrantNamed } from "../scripts/news-qa";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
const flat: Record<string, string> = Object.fromEntries(Object.entries(names.names || names).filter(([, v]) => typeof v === "string")) as Record<string, string>;
const title = "الكشف عن المشاركة الأخيرة في نزال السلالم على بطولة القارات للسيدات في WWE";

test("the title names the last entrant", () => {
  assert.equal(finalEntrantNamed(title, "أعلن آدم بيرس رسميا عن انضمام كيلاني جوردان لتكون المشاركة الأخيرة في نزال السلالم.\n\nنص", flat),
    "كيلاني جوردان تكمل قائمة المشاركات في نزال السلالم على بطولة القارات للسيدات في WWE");
  assert.equal(finalEntrantNamed("الإعلان عن المشارك الأخير في بطولة جون سينا الكلاسيكية", "أعلن جون سينا عن اختيار كيفن أوينز للبطولة.", flat),
    "كيفن أوينز يكمل قائمة المشاركين في بطولة جون سينا الكلاسيكية");
});

test("anything unclear stays as it is", () => {
  assert.equal(finalEntrantNamed(title, "أعلن آدم بيرس عن المشاركة الأخيرة في النزال.", flat), title);
  assert.equal(finalEntrantNamed(title, "أعلن بيرس عن انضمام كيلاني جوردان، وعن اختيار سول روكا أيضا.", flat), title);
  const other = "كيلاني جوردان تتحدث عن المشاركة الأخيرة في بطولة NXT";
  assert.equal(finalEntrantNamed(other, "انضمام كيلاني جوردان", flat), other);
});

test("the news bot runs it", () => {
  assert.match(fs.readFileSync("scripts/fightful-watcher.ts", "utf8"), /rewritten\.title = finalEntrantNamed\(/);
});
