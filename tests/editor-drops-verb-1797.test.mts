import { test } from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, editDropsTheVerb } from "../scripts/editorial.ts";
import { checkArticle } from "../scripts/news-qa.ts";

// INCIDENTS #1797
const BODY = "جاء بنهاية متوقعة، كما أنه فاز لأن الحكم لم ينتبه إلى ساقه الممتدة نحو الحبال، وليس لأنه كان الأفضل.";
const FIND = "فاز لأن الحكم لم ينتبه إلى ساقه الممتدة نحو الحبال، وليس لأنه كان الأفضل";

test("the copy editor can't drop the verb of a sentence as a repeat", () => {
  const edit = { field: "body", find: FIND, replace: FIND.replace("فاز ", ""), reason: "" } as any;
  for (const source of ["", "He won because the referee did not look at his long leg"])
    assert.equal(applyProofEdits({ title: "عنوان", body: BODY, tags: [] }, [edit], source).article.body, BODY);
  assert.equal(editDropsTheVerb("ينتبه", "ينظر", BODY), false);
});

test("a title's date that the source's address or headline gives is not an error", () => {
  const title = "عرض WWE SmackDown (18 ديسمبر 2026): ثلاثة أمور كرهناها وثلاثة أمور أحببناها";
  const has = (source?: string) => checkArticle(title, BODY, [], { source }).some(i => i.code === "title_date_not_in_body");
  assert.equal(has("https://www.wrestlinginc.com/1/wwe-smackdown-december-18-2026-hated-loved/"), false);
  assert.equal(has("WWE SmackDown 12/18/2026: 3 Things We Hated"), false);
  assert.equal(has("https://www.wrestlinginc.com/1/wwe-smackdown-december-1-2026-hated-loved/"), true);
  assert.equal(has(), true);
});
