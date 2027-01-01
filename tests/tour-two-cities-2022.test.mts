import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { differentTourCities, findSameShowResults, showResultsKey, tourCity } from "../scripts/fightful-watcher";
import { sameShowResultsAcrossRuns } from "../scripts/cross-run-dedupe";

const PITT = "WWE Holiday Live Tour Results From Pittsburgh, PA (12/30)";
const COL = "WWE Holiday Live Tour Results From Columbus, GA (12/30)";

test("#2022: one tour in two cities on one night is two shows", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "news-"));
  fs.writeFileSync(path.join(dir, "20261231200721-x.md"), `---\ntitle: "x"\ndate: ${new Date(Date.now() - 3600_000).toISOString()}\nsource_title: "${PITT}"\n---\nbody\n`);
  assert.equal(findSameShowResults(COL, 30, dir).isDuplicate, false);
  assert.equal(findSameShowResults(PITT, 30, dir).isDuplicate, true);
  assert.equal(findSameShowResults("WWE Holiday Live Tour Results (12/30)", 30, dir).isDuplicate, true, "no city named: still one report");
  const rep = (file: string, sourceTitle: string) => ({ file, sourceTitle, date: Date.now() });
  assert.equal(sameShowResultsAcrossRuns([rep("a", COL)], [rep("b", PITT)], showResultsKey, differentTourCities).length, 0);
  assert.equal(sameShowResultsAcrossRuns([rep("a", PITT)], [rep("b", PITT)], showResultsKey, differentTourCities).length, 1);
});

test("#2022: only a touring show's city counts", () => {
  assert.equal(tourCity("WWE Live Results From Auckland, NZ (12/17)"), "auckland");
  assert.equal(tourCity("TNA iMPACT Spoiler Results From El Paso, Texas on December 18, 2026"), "");
  assert.equal(tourCity("AAA Live Results (12/26): La Parka, Kiana James, Mr Iguana In Action"), "");
});
