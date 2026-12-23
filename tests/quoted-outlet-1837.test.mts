import { test } from "node:test";
import assert from "node:assert/strict";
import { nameTheProgramme } from "../scripts/news-qa.ts";

const body = "أكدت فلير في مقابلة صحفية أنها ترغب في الاستمرار بمنافسات الفردي.";
const right = "أكدت فلير في مقابلة مع Notsam Wrestling أنها ترغب في الاستمرار بمنافسات الفردي.";

test("an outlet written in quotes is named (#1837)", () => {
  assert.equal(nameTheProgramme(body, '"I wanna stay," Flair stated during an interview with "Notsam Wrestling," but clarified more.'), right);
  assert.equal(nameTheProgramme(body, 'She said it. If you use any quotes from this article, please credit "Notsam Wrestling," and provide a h/t to Wrestling Inc. for the transcription.'), right);
  assert.equal(nameTheProgramme(right, 'please credit "Notsam Wrestling," and provide a h/t'), right);
});

test("a nickname, a wrestling show or two outlets are never taken for one (#1837)", () => {
  assert.equal(nameTheProgramme(body, 'She said it in an interview with "Stone Cold" Steve Austin.'), body);
  assert.equal(nameTheProgramme(body, 'She said it in an interview on "WWE Raw," and left.'), body);
  assert.equal(nameTheProgramme(body, 'An interview with "Notsam Wrestling," then an interview with "Cheap Heat," followed.'), body);
});

test("the same outlet in two spellings, or with a full stop inside the quotes, is one name (#1837)", () => {
  const src = 'He spoke in an interview with "INSIGHT with Chris Van Vliet." Later: please credit "Insight with Chris Van Vliet" with a h/t.';
  assert.equal(nameTheProgramme("كشف تريبل إتش في تصريحات صحفية أنه كان مرشحا للفوز.", src), "كشف تريبل إتش في مقابلة مع Insight with Chris Van Vliet أنه كان مرشحا للفوز.");
});

test("a credited name starting with a digit or a small letter, before «إن» too (#1837)", () => {
  assert.equal(nameTheProgramme("وقال رودز في مقابلة صحفية إنه نادم.", 'please credit "7PM in Brooklyn with Carmelo Anthony," and provide a h/t'), "وقال رودز في مقابلة مع 7PM in Brooklyn with Carmelo Anthony إنه نادم.");
  assert.equal(nameTheProgramme("وفي تصريحات صحفية، وصف فاتو اللحظة.", 'please credit "notsam Wrestling" and provide a h/t'), "وفي مقابلة مع Notsam Wrestling، وصف فاتو اللحظة.");
});
