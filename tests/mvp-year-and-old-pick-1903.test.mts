// INCIDENTS #1903: «كأفضل مصارعة لعام 2026» for the MVP, one interview told twice 12 days apart, «فصل نفسه», «الوكلاء», «إيساها».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, backstageAgents, mvpIsWholeRoster, separatingIsDistance } from "../scripts/news-qa.ts";
import { findDuplicateCandidates } from "../scripts/editorial.ts";

test("the MVP of a year is the best of the whole roster, with or without the promotion after it", () => {
  const src = "When asked who he'd give his honorary MVP of 2026 award to, AEW president Tony Khan only had one name in mind.";
  assert.equal(mvpIsWholeRoster("توني خان يختار مرسيدس موني كأفضل مصارعة لعام 2026", src), "توني خان يختار مرسيدس موني الأفضل بين نجوم AEW لعام 2026");
  assert.equal(mvpIsWholeRoster("كأفضل مصارعة لعام 2026", "She won Women's Wrestler of the Year 2026 in AEW."), "كأفضل مصارعة لعام 2026");
});

test("a pick of the year told again 12 days later reaches the same-story check", () => {
  const now = Date.parse("2026-12-27T14:09:00Z");
  const old = (title: string, days: number) => ({ file: `${days}.md`, title, body: "نص", tags: ["توني خان", "مرسيدس موني", "AEW"], date: now - days * 86400_000 }) as any;
  const draft = { title: "توني خان يختار مرسيدس موني كأفضل مصارعة لعام 2026", body: "كلام جديد", tags: ["AEW", "توني خان", "مرسيدس موني"] };
  const news = [old("توني خان يختار مرسيدس موني الأفضل بين نجوم AEW لعام 2026", 12), old("توني خان يتحدث عن إصابة مرسيدس موني", 13), old("توني خان يختار مرسيدس موني الأفضل بين نجوم AEW", 40)];
  assert.deepEqual(findDuplicateCandidates(draft, news, now).map(n => n.file), ["12.md"]);
  assert.deepEqual(findDuplicateCandidates({ ...draft, title: "توني خان يهنئ مرسيدس موني" }, news, now), []);
});

test("separating himself is distance, not a firing; agents beside coaches produce matches", () => {
  const src = "Zilla Fatu Talks Separating Himself From The Bloodline";
  assert.equal(separatingIsDistance("زيلا فاتو يتحدث عن فصل نفسه عن فريق ذا بلودلاين", src), "زيلا فاتو يتحدث عن ابتعاده عن فريق ذا بلودلاين");
  assert.equal(separatingIsDistance("كيف يفصل نفسه عن المصارعة", src), "كيف يفصل نفسه عن المصارعة");
  assert.equal(backstageAgents("ما يكفي من المدربين والوكلاء", "We've got enough coaches, got enough agents."), "ما يكفي من المدربين ومنتجي النزالات");
  assert.equal(backstageAgents("المدربين والوكلاء", "His agent called."), "المدربين والوكلاء");
  assert.equal(applyCorrections("باسمه الحقيقي إيساها"), "باسمه الحقيقي آيزايا");
});
