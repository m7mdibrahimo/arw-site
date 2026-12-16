import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, autoFix, fixPlainDuals } from '../scripts/news-qa.ts';

test('INCIDENTS #1710: «Both of them» about two women never goes out as «كتاهم»', () => {
  assert.equal(fixPlainDuals('وردت قائلة: "كلتاهما"، مما يعني'), 'وردت قائلة: "كل منهن"، مما يعني');
  for (const w of ['كتاهما', 'كتاهم', 'كلتاهم', 'كلتاهما']) {
    const out = applyCorrections(autoFix(`وردت فاكير على المقطع قائلة: "${w}"، وتحدثت بعدها.`));
    assert.ok(out.includes('"كل منهن"'), out);
  }
});

test('INCIDENTS #1710: the I AM ALS organisation and Rebel\'s real name', () => {
  assert.equal(applyCorrections('انضمت إلى منظمة آي أم أيه إل إس كسفيرة'), 'انضمت إلى منظمة I AM ALS كسفيرة');
  assert.equal(applyCorrections('المصارعة ريبل، المعروفة باسم تانيا بروكس، عن'), 'المصارعة ريبل، واسمها الحقيقي تانيا بروكس، عن');
});

test('INCIDENTS #1710: «حلقة خاصة حملت عنوان» is a special show', () => {
  assert.equal(applyCorrections('نظم حلقة خاصة حملت عنوان Rebel Heart'), 'نظم عرضا خاصا بعنوان Rebel Heart');
  assert.equal(applyCorrections('ظهرت في حلقة خاصة تحمل اسم Rebel Heart'), 'ظهرت في عرض خاص بعنوان Rebel Heart');
});
