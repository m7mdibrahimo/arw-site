// INCIDENTS #1880: the SmackDown 25 December review was refused for a name in a paragraph, taken as part of the heading.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mainWrestlerMissing } from "../scripts/news-qa.ts";
import { htmlToPlainText, itemHeadings, reviewHeadings } from "../scripts/fightful-watcher.ts";

const names = { "Cody Rhodes": "كودي رودز", "Rey Mysterio": "ري ميستيريو" };
const html = `<h2 class="">Hated: 12 Too Many</h2><span>WWE</span>
<p>Tonight's show started with Cody Rhodes coming down to the ring. Rhodes put out a challenge. Corbin is feuding with Rhodes. A match with Rhodes was made for next week, so he cost Rhodes the match.</p>
<h2>Loved: Rey Mysterio&#8217;s Retirement Tour Is Every Show</h2><span>Getty Images</span>
<p>Rey Mysterio is retiring in 2027. Mysterio works every brand. There will never be another Rey Mysterio. Mysterio is on every date.</p>`;
const text = htmlToPlainText(html);

test("a review item's heading stops where the heading tag ends (#1880)", () => {
  assert.deepEqual(itemHeadings(html, text), ["Hated: 12 Too Many", "Loved: Rey Mysterio's Retirement Tour Is Every Show"]);
  const story = "نزال 12 مصارعا كان بلا فائدة، وجولة اعتزال ري ميستيريو كانت ممتعة.";
  assert.deepEqual(mainWrestlerMissing(story, text, names, undefined, itemHeadings(html, text)), []);
  // the subject of a heading is still required
  assert.deepEqual(mainWrestlerMissing("نزال 12 مصارعا كان بلا فائدة.", text, names, undefined, itemHeadings(html, text)), ["Rey Mysterio"]);
});

test("without heading tags the one-line text is still used (#1880)", () => {
  assert.deepEqual(itemHeadings("<p>x</p>", text), reviewHeadings(text));
});
