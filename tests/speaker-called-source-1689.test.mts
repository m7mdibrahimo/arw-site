import test from 'node:test';
import assert from 'node:assert/strict';
import { speakerCalledSource, behindWrittenAsAhead } from '../scripts/news-qa.ts';

const src = 'Speaking during a Self Made Session, Self Made Pro addressed the idea. “They did note to me that he’s not as far along in the process as Kyle is in their eyes.”';

test('INCIDENTS #1689: a speaker the source names is never «المصدر»', () => {
  assert.match(speakerCalledSource('وخلال حلقة من برنامج Self Made Session، أوضح المصدر أن المسؤولين يرون نايت نجما.', src), /أوضح المصدر/);
  assert.match(speakerCalledSource('وأكد المصدر أن الاتحاد لا يزال يخطط.', src), /أكد المصدر/);
  assert.equal(speakerCalledSource('وأوضح Self Made Pro أن المسؤولين يرون نايت نجما.', src), '');
  assert.equal(speakerCalledSource('وأكد المصدر أن الخطة تغيرت.', 'A WWE source told us the plan changed.'), '');
  assert.equal(speakerCalledSource('أكد المصدرون ذلك.', src), '');
});

test('INCIDENTS #1689: "not as far along as Kyle" is never «مرحلة تسبق كايل»', () => {
  assert.match(behindWrittenAsAhead('يرى أنه لا يزال في مرحلة تطوير تسبق زميله كايل فليتشر.', src), /تسبق زميله/);
  assert.equal(behindWrittenAsAhead('لم يصل بعد إلى المرحلة التي وصل إليها كايل فليتشر.', src), '');
  assert.equal(behindWrittenAsAhead('في مرحلة تطوير تسبق زميله', 'He is ahead of Kyle.'), '');
});
