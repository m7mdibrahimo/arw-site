import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const { checkArticle, BLOCKING_QA_CODES } = await import('../scripts/news-qa');
const { findSameShowResults } = await import('../scripts/fightful-watcher');

test('INCIDENTS #1672: the editor talking about the text is never published', () => {
  const codes = (b: string) => checkArticle('نتائج عرض WWE RAW', b, []).map(i => i.code);
  assert.ok(codes('المواجهة لم تذكر نتائجها تفصيليا في النص المتاح، وتصحيح الخطأ الإملائي: «فازت شارلوت فلير».').includes('editor_note'));
  assert.ok(!codes('فازت شارلوت فلير على إيزي دايم، وقال المصدر إن العرض كان قويا.').includes('editor_note'));
  assert.ok(BLOCKING_QA_CODES.includes('editor_note'));
});

test('a special named with and without its weekly show is one show', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arw-1672-'));
  fs.writeFileSync(path.join(dir, '20261215010000-x.md'), `---\ntitle: "x"\ndate: ${new Date().toISOString()}\nsource_title: "WWE Raw John Cena Classic Results 12/14/26 W/ Live Updates"\n---\n`);
  assert.ok(findSameShowResults('WWE John Cena Classic Results (12/14/2026): Cody Rhodes, More', 30, dir).isDuplicate);
  assert.ok(!findSameShowResults('WWE Raw Results (12/14): Stephanie Vaquer vs. Bayley', 30, dir).isDuplicate);
  assert.ok(!findSameShowResults('WWE John Cena Classic Results (12/13/2026)', 30, dir).isDuplicate);
});
