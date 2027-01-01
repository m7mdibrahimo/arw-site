import test from "node:test";
import assert from "node:assert/strict";
import { extractWrestlingIncArticle } from "../scripts/wrestlinginc-watcher.ts";
import { countResultLines } from "../scripts/fightful-watcher.ts";
import { applyCorrections } from "../scripts/news-qa.ts";
import { judgePrompt, reviewPrompt } from "../scripts/second-look.ts";

// AEW Dynamite New Year's Smash, 1 January 2027, as Wrestling Inc's page stood when the report was written (INCIDENTS #2037)
const entry = (body: string, title = "") => `<li class="live-entry le-1" id="update-1"><div class="live-section">${title ? `<h3 class="live-title">${title}</h3>` : ""}<div class="columns-holder ">${body}</div></div></li>`;
const page = (status: string, entries: string[]) => `<article class="news-post"><h1>AEW Dynamite</h1>
<p>Welcome to Wrestling Inc.'s live coverage of "AEW Dynamite New Year's Smash," coming to you live from the Gateway Center Arena in Atlanta, Georgia!</p>
<p>Megan Bayne will be challenging Queen Aminata for the TBS Championship, Aminata making her seventh defense of the title.</p>
<p>In the main event, Konosuke Takeshita will be challenging MJF for the AEW World Championship. Takeshita beat Nick Wayne and Wardlow in a three-way.</p>
<div class="news-article"><section class="live-blog liveblog-container ${status}"><ul class="live-updates-list">${entries.join("\n")}</ul></section></div></article>`;
const fletcher = [
  entry(`<p>The match bell rings and now the feeling-out process starts. ${"Allin maintains control of the arm. ".repeat(20)}</p>`, "Darby Allin (C) vs. Kyle Fletcher - AEW TNT Championship"),
  entry("<p>He makes the cover.</p><p><strong>Kyle Fletcher def. Darby Allin via Pinfall to become AEW TNT Champion</strong></p>"),
];
const promo = entry("<p>Renee Paquette is backstage with Allin after his title loss.</p>");
const dragunov = [entry("<p>The match begins, they tie up.</p>", "Ilja Dragunov (C) vs. Brody King - AEW National Championship"), entry("<p>King wins that exchange to send Dragunov out of the ring.</p>")];
const finish = entry("<p><strong>Ilja Dragunov def. Brody King via Pinfall to retain the AEW National Championship</strong></p>");

test("while the show is on air, matches to come and the one under way are not handed to the writer", () => {
  const out = extractWrestlingIncArticle(page("active", [...fletcher, promo, ...dragunov]))!;
  assert.match(out, /Gateway Center Arena/);
  assert.match(out, /Kyle Fletcher def\. Darby Allin/);
  assert.match(out, /Renee Paquette/);
  assert.doesNotMatch(out, /MJF|Takeshita|Bayne|Dragunov/);
  assert.equal(countResultLines(out.replace(/<[^>]+>/g, " ")), 1);
});

test("a match is handed on once its result is in, in either of the page's two wordings", () => {
  assert.match(extractWrestlingIncArticle(page("active", [...fletcher, ...dragunov, finish, promo]))!, /Dragunov def\. Brody King/);
  const winner = entry("<p><strong>Winner (and still): Ilja Dragunov</strong></p>");
  assert.match(extractWrestlingIncArticle(page("active", [...fletcher, ...dragunov, winner]))!, /and still\): Ilja Dragunov/);
  const contender = entry("<p><strong>Winner (and new Number One Contender for the AEW World Championship): Ilja Dragunov</strong></p>");
  assert.match(extractWrestlingIncArticle(page("active", [...fletcher, ...dragunov, contender]))!, /Number One Contender/);
});

test("a page that has ended is read in full", () => {
  const out = extractWrestlingIncArticle(page("ended", [...fletcher, ...dragunov, finish]))!;
  assert.match(out, /Takeshita beat Nick Wayne/);
  assert.match(out, /Dragunov def\. Brody King/);
});

test("«وفخوره بما قدمه» is corrected, «فخورهم» is left alone", () => {
  assert.equal(applyCorrections("سعيد بمسيرته وفخوره بما قدمه في AEW"), "سعيد بمسيرته وفخور بما قدمه في AEW");
  assert.equal(applyCorrections("فخورة بما قدمته"), "فخورة بما قدمته");
});

test("the second look is told not to swap a right sentence for a literal one", () => {
  const src = { title: "MJF", text: "while he was doing some of the company's biggest business" };
  assert.match(judgePrompt([{ field: "body", kind: "meaning", find: "يحقق", replace: "يقود" } as any], src), /ترجمة حرفية/);
  assert.match(reviewPrompt("عنوان", "متن", src, ""), /يحقق للشركة أرباحا هائلة/);
});
