import test from 'node:test';
import assert from 'node:assert/strict';
import { isHalfTranslatedNameTag } from '../scripts/fightful-watcher.ts';
import { applyCorrections } from '../scripts/news-qa.ts';

// «كودي Brennan» was a tag on two stories: Corey Brennan is the writer of the Fightful article (INCIDENTS #1800).
test('a half-translated person is not a tag', () => {
  for (const t of ['كودي Brennan', 'كوري Brennan', 'كylon King', 'جون Cena']) assert.equal(isHalfTranslatedNameTag(t), true, t);
});

test('topic tags with an English proper name stay', () => {
  for (const t of ['ملعب SoFi Stadium', 'بطولة Continental Classic', 'بطولة X Division', 'فريق Toxic Attraction', 'فيلم Hooters', 'تطبيق Bumble', 'منصة Letterboxd', 'اتحاد RevPro', 'نزال Royal Rumble', 'عروض WWE Live', 'بودكاست Talk Is Jericho', 'عرض WWE RAW', 'WWE', 'جون سينا', 'AEW Worlds End'])
    assert.equal(isHalfTranslatedNameTag(t), false, t);
});

test('the heavy words of the Worlds End injuries story are corrected', () => {
  assert.equal(applyCorrections('ولم يتوان ام جيه اف عن السفر إلى طوكيو'), 'ولم يتردد ام جيه اف في السفر إلى طوكيو');
  assert.equal(applyCorrections('لم يتوان سامي زين عن الرد'), 'لم يتردد سامي زين في الرد');
  assert.equal(applyCorrections('تعرض فليتشر لأضرار جسيمة خلال نزال السلالم'), 'تعرض فليتشر لضربات قوية خلال نزال السلالم');
});
