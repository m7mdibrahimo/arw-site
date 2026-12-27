import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { isStopped } = require('../lib/newest-show.cjs');

test('a program that stopped has an archive head, not «الأخير» (#1702)', () => {
  const p = (eventDate: string) => ({ newest: { eventDate } });
  const raw = p('2026-12-14'), g1 = p('2026-08-16'), tag = p('2026-11-20');
  const lib = [raw, g1, tag];
  assert.equal(isStopped(lib, g1), true);
  assert.equal(isStopped(lib, raw), false);
  assert.equal(isStopped(lib, tag), false);
  assert.equal(isStopped(lib, { newest: null }), false);
  const njk = fs.readFileSync('pages/library-program.njk', 'utf8');
  assert.equal(njk.split('(lp.prog.count < 4 or lp.prog.stopped or lp.prog.latest.url)').length - 1, 2);
});

test('a section is named by its program, not by one of its shows (#1702)', () => {
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  for (const [slug, name] of [['boxing', 'عرض الملاكمة'], ['revpro', 'عرض ريف برو'], ['aew-all-in', 'عرض اول ان'], ['طلبات-الاعضاء-المميزين', 'طلبات الأعضاء المميزين']]) assert.ok(cfg.includes(`"${slug}": "${name}"`), slug);
  const lib = fs.readFileSync('pages/library.njk', 'utf8');
  assert.match(lib, /عروض UFC والملاكمة مترجمة/);
  assert.match(lib, /وثائقيات المصارعة والقتال مترجمة/);
});

test('an internal note is no page of the site (#1702)', () => {
  assert.match(fs.readFileSync('.eleventyignore', 'utf8'), /^MIGRATE-TO-WORKERS-ASSETS\.md$/m);
});
