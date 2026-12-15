import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle } from "../scripts/news-qa.ts";

const body = "مع اقتراب عام 2026 من نهايته كشفت تقارير صحفية عن قائمة الرابحين والخاسرين، وتصدرها كارميلو هايز بعد فوزه في عرض WWE RAW.";
test("a bare year after «هذا الأسبوع» at the end of a title is blocked", () => {
  assert.ok(checkArticle("أبرز الرابحين والخاسرين لهذا الأسبوع 2026", body).some((i) => i.code === "title_vague_topic"));
});
test("a real event year and a named headline pass", () => {
  assert.ok(!checkArticle("كارميلو هايز أبرز الرابحين وكيفن أوينز أبرز الخاسرين في المصارعة هذا الأسبوع", body).some((i) => i.code === "title_vague_topic"));
  assert.ok(!checkArticle("عرض WWE Survivor Series 2026: أبرز الرابحين والخاسرين", body).some((i) => i.code === "title_vague_topic"));
});
