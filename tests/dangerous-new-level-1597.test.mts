import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyNamesGlossary } from '../scripts/fightful-watcher';
import { applyCorrections } from '../scripts/news-qa';

// «فريق Dangerous ذا نيو ليفل»: the glossary had only «New Level», so the team's full name kept «Dangerous»
// in Latin inside an Arabic story (AEW Collision Winter Is Coming card, INCIDENTS #1597).
test('the glossary translates the whole team name Dangerous New Level', () => {
  assert.equal(applyNamesGlossary('فريق Dangerous New Level'), 'فريق ذا دينجرس نيو ليفل');
  assert.equal(applyNamesGlossary('The Dangerous New Level'), 'ذا دينجرس نيو ليفل');
});

test('corrections repair a half-translated Dangerous New Level and stay idempotent', () => {
  assert.equal(applyCorrections('دفاع فريق Dangerous ذا نيو ليفل عن'), 'دفاع فريق ذا دينجرس نيو ليفل عن');
  assert.equal(applyCorrections('فريق ذا دينجرس نيو ليفل'), 'فريق ذا دينجرس نيو ليفل');
  assert.equal(applyCorrections('وبدا من رد فعلد أنه'), 'وبدا من رد فعله أنه');
});

test('no published story keeps Dangerous in Latin next to New Level', () => {
  const bad = fs.readdirSync('content/news').filter((f) => /Dangerous\s+(?:ذا\s+)?نيو/.test(fs.readFileSync(`content/news/${f}`, 'utf8')));
  assert.deepEqual(bad, []);
});

test('Matt Griffin has one spelling', () => {
  assert.equal(applyNamesGlossary('Matt Griffin'), 'مات جريفين');
});
