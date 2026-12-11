import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dqWinAsTitleChange, applyCorrections } from '../scripts/news-qa';
import { sanitizeWrestlingTerms } from '../scripts/fightful-watcher';

// ETU 6 Dec 2026 (INCIDENTS #1619): «Alec Price def. Ikuro Kwon (c) via disqualification» went live as
// «… بالاستبعاد ليحقق اللقب» under «وتتويج بطل جديد»; «Tim Dynamite» became «تيم عرض AEW Dynamite».
const src = 'ETU Key To The East Championship: Alec Price def. Ikuro Kwon (c) via disqualification';

test('a DQ win over the champion written as a title change is caught', () => {
  assert.ok(dqWinAsTitleChange('عنوان\nفاز أليك برايس على حامل اللقب إيكورو كوون بالاستبعاد ليحقق اللقب.', src));
  assert.ok(dqWinAsTitleChange('نتائج عرض ETU: مواجهات الألقاب.. وتتويج بطل جديد\nنص', src));
  assert.equal(dqWinAsTitleChange('عنوان\nفاز أليك برايس على حامل اللقب إيكورو كوون بالاستبعاد.', src), null);
  // a real title change in the source is not touched
  assert.equal(dqWinAsTitleChange('عنوان\nتتويج بطل جديد', 'X def. Y (c) to win the title'), null);
});

test('Tim Dynamite stays a wrestler', () => {
  assert.equal(sanitizeWrestlingTerms('بيرسي ريان وتيم ديناميت'), 'بيرسي ريان وتيم داينامايت');
  assert.equal(applyCorrections('بيرسي ريان وتيم داينامايت'), 'بيرسي ريان وتيم داينامايت');
  assert.equal(sanitizeWrestlingTerms('في عرض ديناميت'), 'في عرض AEW Dynamite');
  assert.equal(applyCorrections('الفائزة: جناي كاي'), 'الفائزة: جاناي كاي');
});
