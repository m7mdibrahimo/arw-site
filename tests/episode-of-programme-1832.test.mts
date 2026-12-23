import { test } from "node:test";
import assert from "node:assert/strict";
import { nameTheProgramme } from "../scripts/news-qa.ts";

test("«خلال حديثه» names the programme when the source says «During an episode of X» (#1832)", () => {
  const src = "He is out. During an episode of Marking Out with MVP and Dwayne Swayze, MVP was asked what would happen.";
  assert.equal(nameTheProgramme("أوضح ام في بي خلال حديثه أن الشركة تغيرت.", src), "أوضح ام في بي خلال حديثه في برنامج Marking Out أن الشركة تغيرت.");
  assert.equal(nameTheProgramme("وقال في تصريحات صحفية، إنه بخير.", src), "وقال في برنامج Marking Out، إنه بخير.");
  for (const [body, s] of [
    ["أوضح خلال حديثه أن النزال قريب.", "During the latest episode of WWE Raw, Punk spoke. He left."],
    ["أوضح خلال حديثه أن النزال قريب.", "During an episode of Monday Night Raw, Punk spoke."],
    ["أوضح خلال حديثه في بودكاست Marking Out أن النزال قريب.", src],
    ["أوضح خلال حديثه مع الجماهير أن النزال قريب.", src],
  ]) assert.equal(nameTheProgramme(body, s), body);
});
