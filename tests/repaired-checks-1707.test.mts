import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { retryWaitMinutes, checksVersion } from '../scripts/fightful-watcher';
import { mergeOutcomes } from '../scripts/merge-watcher-state';

const at = (iso: string) => Date.parse(iso);
const last = '2026-12-16T09:00:00Z';
const refused = (checks?: string) => ({ reason: 'المراجعة رفضته: اسم مثنى', retry: true, at: last, tries: 7, lastTry: last, checks });

test('INCIDENTS #1707: a story refused by checks repaired since is tried again soon, once', () => {
  assert.equal(retryWaitMinutes(refused('old'), false, at('2026-12-16T09:45:00Z'), 'new'), 0);
  assert.equal(retryWaitMinutes(refused('old'), false, at('2026-12-16T09:10:00Z'), 'new'), 35, 'never every run');
  assert.equal(retryWaitMinutes(refused(), false, at('2026-12-16T10:00:00Z'), 'new'), 0, 'a note from before this rule');
  assert.equal(retryWaitMinutes(refused('new'), false, at('2026-12-16T10:00:00Z'), 'new'), 300, 'the same checks: the full wait');
});

test('INCIDENTS #1707: a story not refused by the checks keeps its wait, and a short wait is never made longer', () => {
  assert.equal(retryWaitMinutes({ ...refused('old'), reason: 'المدقق مردّش' }, false, at('2026-12-16T10:00:00Z'), 'new'), 300);
  assert.equal(retryWaitMinutes({ ...refused('old'), tries: 1 }, false, at('2026-12-16T09:03:00Z'), 'new'), 7);
});

test('INCIDENTS #1707: a paid try records which checks judged it, and later notes and merges keep it', () => {
  assert.match(checksVersion(), /^[0-9a-f]{10}$/);
  const src = fs.readFileSync('scripts/fightful-watcher.ts', 'utf8');
  assert.match(src, /retryWaitMinutes\(outcomeOf\(postUrl\), isShowResultsArticle\(rawTitle, plainText\), Date\.now\(\), checksVersion\(\)\)/);
  assert.match(src, /const checks = spent \? checksVersion\(\) : before\?\.checks;/);
  const m = mergeOutcomes({ a: refused('new') }, { a: { ...refused('old'), at: '2026-12-16T08:00:00Z' } });
  assert.equal(m.a.checks, 'new');
});
