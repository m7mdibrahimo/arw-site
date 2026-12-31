// INCIDENTS #1995 — the NJPW STRONG Women's title story was refused twice: a dual the repair only swapped for another
// dual, and a real successful defense read as a hidden title change.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, titleChangeWrittenAsDefense } from "../scripts/news-qa";

const dual = (t: string) => checkArticle("إحصائية مقلقة بشأن بطولة NJPW STRONG للسيدات", t, ["NJPW"]).filter(i => i.code === "dual_noun");

test("two of three matches are written without a dual", () => {
  for (const [bad, good] of [
    ["لم تشهد البطولة سوى ثلاث مواجهات فقط، انتهت اثنتان منها بتغيير حاملة اللقب.", "لم تشهد البطولة سوى ثلاث مواجهات فقط، انتهت معظمها بتغيير حاملة اللقب."],
    ["لم تشهد البطولة سوى ثلاث مواجهات فقط، انتهت مواجهتان منها بتغيير حاملة اللقب.", "لم تشهد البطولة سوى ثلاث مواجهات فقط، انتهت معظمها بتغيير حاملة اللقب."],
    ["لم تلعب سوى ثلاث مباريات على بطولة NJPW سترونج للسيدات، وانتهت مباراتان منها بتغيير البطلة.", "لم تلعب سوى ثلاث مباريات على بطولة NJPW سترونج للسيدات، وانتهت معظمها بتغيير البطلة."],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.deepEqual(dual(out), []);
    assert.equal(applyCorrections(out), out);
  }
});

test("another count, or another sentence, is not guessed", () => {
  for (const t of ["شهدت البطولة خمس مواجهات، انتهت مواجهتان منها بالتعادل.", "شهد العرض ثلاث مواجهات. وفي خمسة عروض أخرى انتهت مواجهتان منها بالتعادل."])
    assert.doesNotMatch(applyCorrections(t), /معظمها/);
});

test("a real successful defense beside an older title change passes; a hidden title change is still caught", () => {
  const story = "لم تدافع ويندسور عن لقبها سوى مرة واحدة فقط، وذلك أمام سايا إيدا في عرض STARDOM American Dream.";
  assert.equal(titleChangeWrittenAsDefense(story, "Windsor captured the championship from Syuri on March 8. Her only recorded successful title defense came against Saya Iida on April 17."), "");
  assert.ok(titleChangeWrittenAsDefense("دافعت ويندسور عن لقبها أمام سايا إيدا في العرض.", "Saya Iida captured the championship from Windsor."));
});
