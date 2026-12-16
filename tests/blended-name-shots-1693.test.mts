import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, fixBlendedSurnames, ccoNotOperations, shotsTakenWrittenAsGiven, earlierStatementAsClosing } from '../scripts/news-qa.ts';

const people = ['جوش بيشوب', 'دونوفان ديجاك', 'جو كوفي', 'أندرو إيفريت', 'بريك سافاج'];

test('INCIDENTS #1693: two surnames melted into one go back to the right name', () => {
  assert.equal(fixBlendedSurnames('فوز جوش بيجاك في الحدث الرئيسي', people), 'فوز جوش بيشوب في الحدث الرئيسي');
  assert.equal(fixBlendedSurnames('فاز جوش بيشوب على دونوفان ديجاك', people), 'فاز جوش بيشوب على دونوفان ديجاك');
  assert.equal(fixBlendedSurnames('شارك جوش بريجز وجوش بارنيت', people), 'شارك جوش بريجز وجوش بارنيت');
});

test('INCIDENTS #1693: CCO is not the operations chief', () => {
  assert.equal(ccoNotOperations('المدير التنفيذي للعمليات في WWE', 'WWE CCO Paul "Triple H" Levesque'), 'المسؤول الإبداعي الأول في WWE');
  assert.equal(ccoNotOperations('المدير التنفيذي للعمليات في WWE', 'the former COO, now CCO'), 'المدير التنفيذي للعمليات في WWE');
});

test('INCIDENTS #1693: the one who takes the shots is not the one who gives them', () => {
  const gl = { 'Brick Savage': 'بريك سافاج' };
  const src = 'Chase Emery, and Andrew Everett Brick Savage takes kendo shots from Everett before slamming him multiple times.';
  assert.match(shotsTakenWrittenAsGiven('حيث وجه بريك سافاج ضربات بعصا الكيندو لإيفريت.', src, gl), /وجه بريك سافاج/);
  assert.equal(shotsTakenWrittenAsGiven('تلقى بريك سافاج ضربات بعصا الكيندو من إيفريت.', src, gl), '');
  assert.equal(shotsTakenWrittenAsGiven('وجه بريك سافاج ضربات لإيفريت.', 'Brick Savage hits Everett.', gl), '');
});

test('INCIDENTS #1693: an older statement is not the end of the interview; «حركة سلام» is a slam', () => {
  const src = '"The Game" had previously urged people to view WWE as fans.';
  assert.match(earlierStatementAsClosing('وختم حديثه بالتأكيد على أن المصارعة وسيلة ترفيه.', src), /ختم حديثه/);
  assert.equal(earlierStatementAsClosing('وكان قد دعا الجماهير في وقت سابق.', src), '');
  assert.equal(earlierStatementAsClosing('وختم حديثه بالشكر.', src + ' He concluded by thanking fans.'), '');
  assert.equal(applyCorrections('قبل أن ينفذ عليه حركة سلام عدة مرات'), 'قبل أن يطرحه أرضا عدة مرات');
  assert.equal(applyCorrections('ثم نفذ عليه حركة سلام'), 'ثم طرحه أرضا');
});
