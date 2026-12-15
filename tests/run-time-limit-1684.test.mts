import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RUN_MINUTES, runTimeUp } from '../scripts/waiting-stories.ts';
import { applyCorrections, fixTimeDuals, mvpIsWholeRoster } from '../scripts/news-qa.ts';

test('INCIDENTS #1684: a news bot run stops taking stories long before GitHub cuts it off and its work is lost', () => {
  assert.equal(runTimeUp(60), false);
  assert.equal(runTimeUp(RUN_MINUTES * 60), true);
  for (const bot of ['fightful', 'ringsidenews', 'wrestlinginc']) {
    const limit = Number(fs.readFileSync(`.github/workflows/${bot}-watcher.yml`, 'utf-8').match(/timeout-minutes: (\d+)/)![1]);
    assert.ok(limit >= RUN_MINUTES + 10, `${bot}: ${limit}`);
    const code = fs.readFileSync(`scripts/${bot}-watcher.ts`, 'utf-8');
    assert.match(code, /runTimeUp\(\)\) \{[\s\S]{0,300}break;[\s\S]{0,1600}await processPost\(/);
  }
});

test('INCIDENTS #1684: the MVP is the best of the whole roster, not the best woman', () => {
  const src = "Tony Khan Names Mercedes Moné as AEW's MVP of 2026. Jon Moxley was the runner-up.";
  assert.equal(mvpIsWholeRoster('توني خان يختار مرسيدس موني كأفضل مصارعة في AEW لعام 2026', src), 'توني خان يختار مرسيدس موني الأفضل بين نجوم AEW لعام 2026');
  assert.equal(mvpIsWholeRoster('كأفضل مصارعة في AEW', 'She is the best woman in AEW, says MVP'), 'كأفضل مصارعة في AEW');
});

test('INCIDENTS #1684: the Holiday Bowl is a football game, «a couple of days ago» is not 48 hours', () => {
  assert.equal(applyCorrections('نزال AEW في عرض Holiday Bowl'), 'نزال AEW في مباراة Holiday Bowl');
  assert.equal(applyCorrections('لبطولة The Onion Holiday Bowl'), 'لمباراة The Onion Holiday Bowl');
  assert.equal(applyCorrections('عرض استراحة مباراة Holiday Bowl'), 'عرض استراحة مباراة Holiday Bowl');
  assert.equal(applyCorrections('عندما كان العرضان يبثان في نفس الوقت'), 'عندما كانت العروض تبث في نفس الوقت');
  assert.equal(fixTimeDuals('خضع لجراحة قبل يومين. من جانبه'), 'خضع لجراحة قبل أيام قليلة. من جانبه');
  assert.equal(fixTimeDuals('قبل يومين فقط من العرض'), 'قبل ثماني وأربعين ساعة فقط من العرض');
});
