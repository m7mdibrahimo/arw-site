import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { retryWaitMinutes } from '../scripts/fightful-watcher';
import { parseProofEdits } from '../scripts/editorial';
import { mergeOutcomes } from '../scripts/merge-watcher-state';

const at = (iso: string) => Date.parse(iso);
const note = (tries: number, lastTry: string) => ({ reason: 'x', retry: true, at: lastTry, tries, lastTry });

test('INCIDENTS #1663: a story Gemini was already used on waits longer before every new try', () => {
  const last = '2026-12-14T12:00:00Z';
  assert.equal(retryWaitMinutes(undefined), 0, 'a new story is written at once');
  assert.equal(retryWaitMinutes(note(1, last), false, at('2026-12-14T12:03:00Z')), 7);
  assert.equal(retryWaitMinutes(note(1, last), false, at('2026-12-14T12:10:00Z')), 0);
  assert.equal(retryWaitMinutes(note(4, last), false, at('2026-12-14T12:30:00Z')), 60);
  assert.equal(retryWaitMinutes(note(40, last), false, at('2026-12-14T13:00:00Z')), 300);
  assert.equal(retryWaitMinutes(note(40, last), true, at('2026-12-14T12:20:00Z')), 0, 'a live results report: 20 minutes at most');
});

test('INCIDENTS #1663: a new quota day opens every waiting story', () => {
  assert.equal(retryWaitMinutes(note(6, '2026-12-15T07:55:00Z'), false, at('2026-12-15T08:01:00Z')), 0);
});

test('INCIDENTS #1663: over a whole day a stuck story costs a few tries, not hundreds', () => {
  let n: any, tries = 0;
  for (let t = at('2026-12-14T08:01:00Z'); t < at('2026-12-15T08:00:00Z'); t += 180000) {
    if (retryWaitMinutes(n, false, t)) continue;
    tries++; n = note(tries, new Date(t).toISOString());
  }
  assert.ok(tries <= 10, String(tries));
});

test('INCIDENTS #1663: Fightful records a story judged not important, so it is never written again', () => {
  const src = fs.readFileSync('scripts/fightful-watcher.ts', 'utf8');
  assert.match(src, /lastPostFinal = true;\n\s+noteOutcome\(postUrl, "خبر مش مهم كفاية/);
  assert.match(src, /else if \(lastPostIsFinal\(\)[^\n]+\{[\s\S]{0,400}?state\.processedIds\.push\(postId\);/);
});

test("INCIDENTS #1663: the copy editor's bare list, or an answer cut short, is still a review", () => {
  const e = '{"field":"body","find":"a {x}","replace":"b","reason":"r"}';
  assert.equal(parseProofEdits(`{"edits":[${e}]}`)!.length, 1);
  assert.equal(parseProofEdits(`[${e}]`)!.length, 1);
  assert.equal(parseProofEdits('{"edits":[]}')!.length, 0);
  assert.equal(parseProofEdits(`{"edits":[${e},{"field":"title","find":"c","replace":"d"},{"field":"body","find":"مقطو`)!.length, 2);
  assert.equal(parseProofEdits('{"edits":[{"field":"body","find":"مقطو'), null);
  assert.equal(parseProofEdits('sorry'), null);
});

test('INCIDENTS #1663: two bots saving together keep the newer note and the higher count', () => {
  const m = mergeOutcomes(
    { a: { reason: 'new', retry: true, at: '2026-12-14T12:05:00Z', tries: 3, lastTry: '2026-12-14T12:05:00Z' }, b: { reason: 'b', retry: false, at: '2026-12-14T10:00:00Z' } },
    { a: { reason: 'old', retry: true, at: '2026-12-14T12:00:00Z', tries: 2, lastTry: '2026-12-14T12:00:00Z' }, c: { reason: 'c', retry: false, at: '2026-12-14T13:00:00Z' } });
  assert.deepEqual(Object.keys(m), ['c', 'a', 'b']);
  assert.equal(m.a.reason, 'new'); assert.equal(m.a.tries, 3);
});
