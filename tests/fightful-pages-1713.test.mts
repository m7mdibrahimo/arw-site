import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fetchFightfulPages, FIGHTFUL_PAGE_SIZE } from '../scripts/fightful-watcher.ts';
import { applyCorrections, fixPeopleDuals, mentionsDeath, presentDualVerb, wrestlerNotInSource } from '../scripts/news-qa.ts';

const answer = (body: string, status = 200) => new Response(body, { status });
const pageOf = (url: string) => Number(new URL(url).searchParams.get('page'));
const posts = (page: number) => JSON.stringify(Array.from({ length: FIGHTFUL_PAGE_SIZE }, (_, i) => ({ id: page * 1000 + i })));

test('INCIDENTS #1713: 60 posts are read in small pages, and an empty answer is tried again', async () => {
  const asked: number[] = [];
  const got = await fetchFightfulPages(60, (async (url: string) => {
    assert.ok(Number(new URL(url).searchParams.get('per_page')) <= 30);
    asked.push(pageOf(url));
    return answer(asked.length === 1 ? '' : posts(pageOf(url)));
  }) as any, 0);
  assert.equal(got.length, 60);
  assert.deepEqual(asked, [1, 1, 2, 3]);
});

test('INCIDENTS #1713: no first page is an error, a lost later page is not, and no post comes twice', async () => {
  await assert.rejects(fetchFightfulPages(60, (async () => answer('')) as any, 0), /empty answer/);
  const part = await fetchFightfulPages(60, (async (url: string) => (pageOf(url) === 1 ? answer(posts(1)) : answer('', 500))) as any, 0);
  assert.equal(part.length, FIGHTFUL_PAGE_SIZE);
  const same = await fetchFightfulPages(40, (async (url: string) => answer(pageOf(url) < 3 ? posts(1) : '[]')) as any, 0);
  assert.equal(same.length, FIGHTFUL_PAGE_SIZE);
});

test('INCIDENTS #1713: a run without the list counts as a failure, not as a check', () => {
  const src = fs.readFileSync(new URL('../scripts/fightful-watcher.ts', import.meta.url), 'utf-8');
  assert.match(src, /feedFailures >= 10\) process\.exitCode = 1/);
  assert.match(src, /feedFailures: state\.feedFailures \|\| 0/);
});

test('INCIDENTS #1713: «توفير» is not a death', () => {
  assert.equal(mentionsDeath('أراد سينا توفير فرصة لمواهب NXT بالتوفيق'), false);
  for (const t of ['توفي المصارع أمس', 'توفيت والدته', 'الراحل فينس مكمان', 'بعد وفاته']) assert.equal(mentionsDeath(t), true, t);
});

test('INCIDENTS #1713: a wrestler the source calls by the first name alone is not invented', () => {
  const names = JSON.parse(fs.readFileSync(new URL('../scripts/wrestler-names.json', import.meta.url), 'utf-8'));
  const pad = ' Stephanie McMahon spoke about her daughter training at the Performance Center and what happened next in the family.'.repeat(3);
  const story = 'تدربت أورورا مع شارلوت فلير في مركز الأداء.';
  assert.ok(!wrestlerNotInSource(story, 'She wrestled with Nattie, Charlotte got in there with her.' + pad, names).includes('Charlotte Flair'));
  assert.ok(wrestlerNotInSource(story, 'The show took place in Charlotte, North Carolina.' + pad, names).includes('Charlotte Flair'));
  assert.ok(wrestlerNotInSource(story, 'She wrestled with Nattie.' + pad, names).includes('Charlotte Flair'));
});

test('INCIDENTS #1713: «سيبقيان/سيستمران» become plural on their own', () => {
  assert.equal(fixPeopleDuals('مات وجيف هاردي سيبقيان مع الشركة وسيستمران فيها'), 'مات وجيف هاردي سيبقون مع الشركة وسيستمرون فيها');
  assert.equal(presentDualVerb(applyCorrections('أعلن الاتحاد أن مات وجيف هاردي سيبقيان مع الشركة.')), null);
  assert.equal(fixPeopleDuals('سيعود بيان الاتحاد في اليونان'), 'سيعود بيان الاتحاد في اليونان');
  assert.equal(applyCorrections('يبذلن جهودا مضنية'), 'يبذلن جهودا كبيرة');
});
