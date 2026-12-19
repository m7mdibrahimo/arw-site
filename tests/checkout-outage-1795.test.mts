import test from 'node:test';
import assert from 'node:assert/strict';
import { dropGithubOutages } from '../worker/src/health';

const job = (failedStep: string) => ({ conclusion: 'failure', steps: [{ name: 'Set up job', conclusion: failedStep === 'Set up job' ? 'failure' : 'success' }, { name: failedStep, conclusion: 'failure' }, { name: 'Commit the report', conclusion: 'success' }] });

async function run(jobs: any[], attempt: number, rerunOk = true) {
  const posts: string[] = [];
  const api = async (p: string, init?: RequestInit) => {
    if (init?.method === 'POST') { posts.push(p); return new Response('{}', { status: rerunOk ? 201 : 403 }); }
    return new Response(JSON.stringify({ total_count: jobs.length, jobs }));
  };
  const kept = await dropGithubOutages([{ id: 7, attempt }], api);
  return { kept: kept.length, posts };
}

test('a run that could not fetch the repository is started again, not reported (INCIDENTS #1795)', async () => {
  for (const step of ['Checkout repository', 'Checkout', 'Run actions/checkout@v4', 'Set up job'])
    assert.deepEqual(await run([{ conclusion: 'success', steps: [] }, job(step)], 1), { kept: 0, posts: ['/actions/runs/7/rerun-failed-jobs'] }, step);
});

test('a failure of our own step, a third attempt or a refused re-run is still reported', async () => {
  assert.deepEqual(await run([job('Build the report')], 1), { kept: 1, posts: [] });
  assert.deepEqual(await run([job('Checkout repository'), job('Build the report')], 1), { kept: 1, posts: [] });
  assert.deepEqual(await run([job('Checkout repository')], 3), { kept: 1, posts: [] });
  assert.equal((await run([job('Checkout repository')], 1, false)).kept, 1);
});
