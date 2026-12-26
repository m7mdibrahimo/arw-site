// INCIDENTS #1892: «أحدث حلقة» the source never said, «أثاث مصغر» for miniature tables, ladders and chairs, «وسعيد جدا» without «أنا».
import { test } from "node:test";
import assert from "node:assert/strict";
import { latestEpisodeOnlyIfSaid, miniatureWeaponsNotFurniture, thrilledNeedsSpeaker } from "../scripts/news-qa.ts";

test("«أحدث حلقة» only when the source says so", () => {
  const ar = "توقع جي بي إل في أحدث حلقة من بودكاست Something To Wrestle أن الثنائي سينهون مسيرتهم.";
  assert.equal(latestEpisodeOnlyIfSaid(ar, 'he argued during an episode of "Something To Wrestle."'), ar.replace("أحدث حلقة", "حلقة"));
  assert.equal(latestEpisodeOnlyIfSaid(ar, "During the latest episode of Something To Wrestle"), ar);
  assert.equal(latestEpisodeOnlyIfSaid(ar, "Speaking on the November 28 edition of Wrestling Observer Radio"), ar);
  assert.equal(latestEpisodeOnlyIfSaid(ar, ""), ar);
});

test("miniature tables, ladders and chairs are not furniture", () => {
  assert.equal(miniatureWeaponsNotFurniture("اعتمد على أثاث مصغر", "complete with miniature tables, ladders and chairs"), "اعتمد على طاولات وسلالم وكراسي مصغرة");
  assert.equal(miniatureWeaponsNotFurniture("اشترى قطع أثاث صغيرة", "he bought small furniture"), "اشترى قطع أثاث صغيرة");
});

test("«I am so thrilled» keeps its speaker inside the quote", () => {
  const fixed = thrilledNeedsSpeaker("«شاهدنا أوميغا في أفضل حالاته، وسعيد جدا لأنهم قدموا النزال».");
  assert.equal(fixed, "«شاهدنا أوميغا في أفضل حالاته، وأنا سعيد جدا لأنهم قدموا النزال».");
  assert.equal(thrilledNeedsSpeaker(fixed), fixed);
  assert.equal(thrilledNeedsSpeaker("قال إنه متحمس، وسعيد جدا بالعودة."), "قال إنه متحمس، وسعيد جدا بالعودة.");
});
