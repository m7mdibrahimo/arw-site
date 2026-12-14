import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkArticle } from '../scripts/news-qa';

const codes = (body: string) => checkArticle('جون سينا يرشح أوبا فيمي ليكون النجم الأول في WWE مستقبلا', body).map((i) => i.code);

// INCIDENTS #1659: «على عكس عهده وعهدي رومان رينز وكودي رودز» reached the site in the John Cena / Oba Femi story.
test('construct dual of an era word before two names is blocked', () => {
  assert.ok(codes('على عكس عهده وعهدي رومان رينز وكودي رودز حيث كانت الأمور أوضح.').includes('dual_noun'));
  assert.ok(codes('في حقبتي ستيف أوستن وذا روك كانت المنافسة أشد.').includes('dual_noun'));
});

test('the singular form stays allowed', () => {
  assert.ok(!codes('على عكس عهده وعهد رومان رينز وكودي رودز حيث كانت الأمور أوضح.').includes('dual_noun'));
});
