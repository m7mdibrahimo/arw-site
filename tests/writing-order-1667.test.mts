import test from 'node:test';
import assert from 'node:assert/strict';
import { quotaIds, storyRank, writingOrder } from '../scripts/fightful-watcher';

const titles = ['Freelance Thunderbrawl Results (12/11)', 'Shotaro Ashino Leaving AJPW', 'WWE John Cena Classic Results (12/14/2026): Cody Rhodes, Zilla Fatu', "Zilla Fatu Wins Men's John Cena Classic Championship"];
const order = (note: any) => writingOrder(titles, t => t, t => t, note);

test('INCIDENTS #1667: with stories waiting for Gemini, the big ones are written first', () => {
  const starved = (l: string) => l === titles[1] ? { reason: 'خدمة الكتابة بالذكاء الاصطناعي مردتش، هيتحاول تاني', retry: true, at: '' } : undefined;
  assert.deepEqual(order(starved), [titles[2], titles[3], titles[1], titles[0]]);
});

test('INCIDENTS #1667: otherwise the order stays oldest first', () => {
  assert.deepEqual(order(() => undefined), titles);
});

test('INCIDENTS #1667: ranks', () => {
  assert.equal(storyRank('GCW Hometown Results'), 2);
  assert.equal(storyRank('WWE Star Returns On Raw'), 0);
  assert.equal(storyRank('AEW Dynamite Viewership Up'), 1);
});

test('the log says which limit ran out', () => {
  const body = '{"error":{"details":[{"violations":[{"quotaId":"PerDay-FreeTier","quotaDimensions":{"model":"m"},"quotaValue":"500"}]},{"retryDelay":"9613s"}]}}';
  assert.equal(quotaIds(body), 'PerDay-FreeTier=m=500 (retry in 9613s)');
});
