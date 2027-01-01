import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, checkArticle, sameFirstNameRestored, somewhatReluctant, wrestlerNotInSource } from "../scripts/news-qa.ts";
import { federationIsIndie } from "../scripts/fightful-watcher.ts";
import { snapTagsToStoryNames } from "../scripts/news-qa.ts";

const dual = (body: string) => checkArticle("نتائج عرض NOAH The New Year", body).some(i => i.code === "dual_noun");

test("«كيد ليكوس 2 فريق …» is a numbered name, not two teams (NOAH results, INCIDENTS #2026)", () => {
  assert.equal(dual("هزم لويس مانتي، كيد ليكوس 1 وكيد ليكوس 2 فريق مانابو سويا، يوكي إيينو وهيرويا ناميكي."), false);
  assert.equal(dual("هزم فريق لويس مانتي وكيد ليكوس #1 وكيد ليكوس #2 فريق مانابو سويا."), false);
});

test("a real «2 عرض» is still refused", () => {
  assert.equal(dual("يقيم الاتحاد 2 عرض في اليابان."), true);
  assert.equal(dual("يقام العرض يوم 1 يناير، ويشهد العرض 2 نزال على الألقاب."), true);
  assert.equal(dual("فاز كيد ليكوس على منافسه، ثم خاض 2 نزال."), true);
});

test("«somewhat reluctantly» is «بشيء من التردد» (Tamyra Mensah Stock)", () => {
  const text = "مشيرة إلى أنها تعتزل بكثير من التردد.";
  assert.equal(somewhatReluctant(text, "So yes, I retire somewhat reluctantly…"), "مشيرة إلى أنها تعتزل بشيء من التردد.");
  assert.equal(somewhatReluctant(text, "I retire very reluctantly."), text);
  assert.equal(applyCorrections("أكدت تاميرا ميناس ستوك"), "أكدت تاميرا منساه ستوك");
});

test("Yuya Aoki has his own name, and Yuya Uemura in his place is still refused (Otani anniversary show, INCIDENTS #2027)", () => {
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
  const src = "Shinjiro Otani 35th Anniversary Show results from Korakuen Hall, with 777 people in attendance to celebrate the career of Otani, who was paralyzed in April 2022.\nDark Match: Tatsuya Hanami, Yumehito Imanari & Yuya Aoki def. Ryuma Sekimo, Takumi Saito & Yutaka Sakuragi";
  assert.deepEqual(wrestlerNotInSource(`هزم تاتسويا هانامي ويوميهيتو إيماناري و${names["Yuya Aoki"]} فريق ريوما سيكيمو.`, src, names), []);
  assert.deepEqual(wrestlerNotInSource("هزم تاتسويا هانامي ويويا أويمورا فريق ريوما سيكيمو.", src, names), ["Yuya Uemura"]);
  const wrong = "هزم تاتسويا هانامي ويويا أويمورا فريق ريوما سيكيمو.";
  assert.equal(sameFirstNameRestored(wrong, wrong, src, names), "هزم تاتسويا هانامي ويويا أوكي فريق ريوما سيكيمو.");
  // two people with that first name in the source, or the right one already in the story: no guess
  assert.equal(sameFirstNameRestored(wrong, wrong, `${src}\nYuya Tanaka def. Takumi Baba`, names), wrong);
  assert.equal(sameFirstNameRestored(wrong, `${wrong} يويا أوكي`, src, names), wrong);
  assert.equal(applyCorrections("انتزع يوشيكي إينامورا وتشن البطولة."), "انتزع يوشيكي إينامورا وتشين البطولة.");
});

test("a stand-alone show is INDIE, and a tag loses the sentence's «و» (Otani anniversary show, INCIDENTS #2028)", () => {
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
  const title = "Shinjiro Otani 35th Anniversary Show Results (1/1/27): Sareee, CIMA & Hartley Jackson In Action";
  assert.deepEqual(federationIsIndie("NJPW", ["NJPW", "سيما"], `${title}\nA celebration of Shinjiro Otani.`), { federation: "INDIE", tags: ["سيما"] });
  assert.equal(federationIsIndie("NJPW", ["NJPW"], "NJPW Road To Results (1/1/27)\nShow.").federation, "NJPW");
  assert.equal(federationIsIndie("NJPW", ["NJPW"], "Hiroshi Tanahashi talks retirement\nHe spoke.").federation, "NJPW");
  assert.deepEqual(snapTagsToStoryNames(["وسيما", "ويل أوسبراي", "واردلو"], "عنوان", "فاز سيما.", names), ["سيما", "ويل أوسبراي", "واردلو"]);
  assert.equal(applyCorrections("هزم تاتسوهانامي ويوميهيتو"), "هزم تاتسويا هانامي ويوميهيتو");
});
