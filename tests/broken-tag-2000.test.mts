// INCIDENTS #2000 — «كاي la براكستون» reached the site as a tag; the promotion was called a show; «cheering her on» became help.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyCorrections, snapTagsToStoryNames } from '../scripts/news-qa.ts';

const names = JSON.parse(fs.readFileSync(new URL('../scripts/wrestler-names.json', import.meta.url), 'utf8'));

test('a name with a Latin piece in its middle is no tag, real tags stay', () => {
  const tags = ['كاي la براكستون', 'كايلا براكستون', 'WWE', 'بطولة X Division', 'نزال Royal Rumble', 'عرض WWE RAW'];
  assert.deepEqual(snapTagsToStoryNames(tags, 'كايلا براكستون ترفض الاستسلام', '', names), tags.slice(1));
});

test('a promotion alone is not a show', () => {
  assert.equal(applyCorrections('تحدث عن انطباعاته حول عرض AEW، وذلك قبل المواجهة'), 'تحدث عن انطباعاته حول AEW، وذلك قبل المواجهة');
  assert.equal(applyCorrections('قال أويوا إن عرض AEW يعتمد على الاستعراض'), 'قال أويوا إن AEW يعتمد على الاستعراض');
  for (const ok of ['انطباعاته حول عرض AEW Dynamite', 'انطباعاته عن عرض AEW الأخير', 'قال إن عرض AEW Collision يعتمد على النجوم']) assert.equal(applyCorrections(ok), ok);
});

test('the IWC and «push the limits» read as Arabic', () => {
  assert.equal(applyCorrections('قراءة تعليقات مجتمع الإنترنت للمصارعة'), 'قراءة تعليقات جماهير المصارعة على الإنترنت');
  assert.equal(applyCorrections('التفوق المستمر ودفع الحدود لما هو متوقع'), 'التفوق المستمر وتجاوز حدود ما هو متوقع');
});

test('the Knockouts television title is the women’s', () => {
  assert.equal(names['Knockouts Television Championship'], 'بطولة التلفزيون للسيدات');
});
