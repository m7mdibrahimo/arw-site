// INCIDENTS #1737: the run reads the newest state, not the one of the moment it was asked for.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { latestState } from '../scripts/seo-new-shows';

test('#1737: a run that waited takes the other run\'s state before reading it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-'));
  const git = (cwd: string, ...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, stdio: 'pipe' });
  const save = (cwd: string, text: string) => { fs.writeFileSync(path.join(cwd, 'state.json'), text); git(cwd, 'add', '.'); git(cwd, 'commit', '-qm', text); };
  git(dir, 'init', '-q', '--bare', '-b', 'main', 'origin');
  git(dir, 'clone', '-q', 'origin', 'a'); const a = path.join(dir, 'a'); save(a, 'one'); git(a, 'push', '-q', 'origin', 'HEAD:main');
  git(dir, 'clone', '-q', '--depth', '1', `file://${path.join(dir, 'origin')}`, 'b'); const b = path.join(dir, 'b');
  save(a, 'two'); git(a, 'push', '-q', 'origin', 'HEAD:main', 'HEAD:site');
  git(b, 'config', 'remote.origin.fetch', '+refs/heads/*:refs/remotes/origin/*'); // as the checkout step leaves it
  const was = process.env.GITHUB_ACTIONS;
  try {
    process.env.GITHUB_ACTIONS = 'true';
    assert.equal(latestState((args) => { git(b, ...args); }), true);
    assert.equal(fs.readFileSync(path.join(b, 'state.json'), 'utf8'), 'two');
    assert.ok(!git(b, 'branch', '-r').toString().includes('origin/site'), 'the built site is not downloaded');
    assert.equal(latestState(() => { throw new Error('offline'); }), false); // the notices still go out
    delete process.env.GITHUB_ACTIONS;
    assert.equal(latestState(() => { throw new Error('never on a desk'); }), false);
  } finally { if (was === undefined) delete process.env.GITHUB_ACTIONS; else process.env.GITHUB_ACTIONS = was; }
  const src = fs.readFileSync('scripts/seo-new-shows.ts', 'utf8');
  assert.ok(src.indexOf('  latestState();') > 0 && src.indexOf('  latestState();') < src.indexOf('state = JSON.parse(fs.readFileSync(STATE'));
});
