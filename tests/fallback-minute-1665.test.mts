import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// The bot keeps its state in the working folder: a throwaway one, so the repo's own files are never touched.
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), 'arw-1665-')));
process.env.GEMINI_API_KEYS = 'test-key';
process.env.GEMINI_MODEL = 'main-model';
process.env.GEMINI_FALLBACK_MODELS = 'fallback-model';
const { queryGemini, retryDelaySeconds } = await import('../scripts/fightful-watcher');

const DAILY = '{"error":{"details":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}}';
const MINUTE = '{"error":{"details":[{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel-FreeTier"},{"retryDelay":"34s"}]}}';

async function run(fallback: () => Response) {
  const realFetch = globalThis.fetch, realTimeout = globalThis.setTimeout;
  const waits: number[] = []; let calls = 0;
  globalThis.fetch = (async (url: any) => {
    if (String(url).includes('main-model')) return new Response(DAILY, { status: 429 });
    calls++; return fallback();
  }) as any;
  globalThis.setTimeout = ((fn: any, ms: number) => { waits.push(ms); return realTimeout(fn, 0); }) as any;
  try { return { text: await queryGemini('x'), waits, calls }; }
  finally { globalThis.fetch = realFetch; globalThis.setTimeout = realTimeout; }
}

test('INCIDENTS #1665: the wait Google asks for is read from the answer, within limits', () => {
  assert.equal(retryDelaySeconds(MINUTE), 35);
  assert.equal(retryDelaySeconds('Please retry in 12.4s.'), 14);
  assert.equal(retryDelaySeconds('"retryDelay": "900s"'), 60);
  assert.equal(retryDelaySeconds(''), 30);
});

test('INCIDENTS #1665: a fallback over its per-minute limit is waited for, and the story is written', async () => {
  let n = 0;
  const r = await run(() => n++ ? Response.json({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }) : new Response(MINUTE, { status: 429 }));
  assert.equal(r.text, 'ok');
  assert.deepEqual(r.waits, [35000]);
});

test('INCIDENTS #1665: the waiting is bounded, and a limit for the day is never waited for', async () => {
  const stuck = await run(() => new Response(MINUTE, { status: 429 }));
  assert.equal(stuck.text, null);
  assert.equal(stuck.waits.length, 7, 'eight waits in a run, one used above');
  const day = await run(() => new Response(DAILY, { status: 429 }));
  assert.equal(day.text, null);
  assert.deepEqual([day.calls, day.waits.length], [1, 0]);
});
