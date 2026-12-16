// INCIDENTS #1720: an address without its last slash is a permanent move, so Google keeps one address per page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { toPagesRedirects } = createRequire(import.meta.url)('../lib/redirects.cjs');

test('#1720: every section has its permanent slash rule, after the written moves', () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  fs.writeFileSync(path.join(site, 'index.html'), 'x');
  const out: string[] = toPagesRedirects(fs.readFileSync('_redirects', 'utf8'), site).trim().split('\n');
  for (const s of ['shows', 'news', 'library', 'library/federation', 'nostalgia', 'live', 'federation', 'tag']) {
    const at = out.indexOf(`/${s}/:page /${s}/:page/ 301`);
    assert.ok(at > 0, s);
    const lastMove = out.reduce((m, l, i) => (l.startsWith(`/${s}/`) && l.includes('*') ? i : m), -1);
    assert.ok(at > lastMove, `${s}: a written move must win`);
  }
  assert.ok(out.includes('/shows /shows/ 301'));
  assert.ok(!out.some((l) => l.startsWith('/en/')), 'the /en/ addresses are answered by site-worker/fast.js');
  assert.ok(out.filter((l) => /[*:]/.test(l.split(' ')[0])).length < 60, 'room in the 100 wildcard rules');
});
