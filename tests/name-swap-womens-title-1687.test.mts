import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyCorrections, splitGluedTags, womensTitleFromSource, wrestlerNotInSource } from '../scripts/news-qa.ts';

const gl = { 'El Grande Americano': 'إل غراندي أمريكانو', 'La Parka': 'لا باركا', 'Myles Borne': 'مايلز بورن' };
const src = 'Kevin Owens was halfway across the world in Australia when he discovered WWE had put him in a Triple Threat match against Myles Borne and AAA Latin American Champion La Parka. He thought the matchup was just as random as anyone else did when they saw it.';

test('INCIDENTS #1687: "Latin American Champion" does not clear «إل غراندي أمريكانو»', () => {
  assert.deepEqual(wrestlerNotInSource('نزال ثلاثي ضد مايلز بورن وبطل أمريكا اللاتينية إل غراندي أمريكانو.', src, gl), ['El Grande Americano']);
  assert.deepEqual(wrestlerNotInSource('نزال ثلاثي ضد مايلز بورن ولا باركا.', src, gl), []);
  assert.deepEqual(wrestlerNotInSource('نزال ضد إل غراندي أمريكانو.', src + ' El Grande Americano watched.', gl), []);
});

test("INCIDENTS #1687: the two women's titles keep their own names", () => {
  const bad = 'المنافسة على بطولة WWE العالمية للسيدات';
  assert.equal(womensTitleFromSource(bad, "back into WWE Women's World Championship contention; the former Women's Champion"), 'المنافسة على بطولة العالم للسيدات');
  assert.equal(womensTitleFromSource(bad, 'cashed in on WWE Women’s Champion Chelsea Green'), 'المنافسة على بطولة WWE للسيدات');
  assert.equal(womensTitleFromSource(bad, 'no title here'), bad);
});

test('INCIDENTS #1687: two tags glued with «|» are two tags', () => {
  assert.deepEqual(splitGluedTags(['WWE', 'كروز مونتانا | فريق ذا 946', 'WWE']), ['WWE', 'كروز مونتانا', 'فريق ذا 946']);
  const watcher = fs.readFileSync('scripts/fightful-watcher.ts', 'utf8');
  assert.match(watcher, /splitGluedTags\(rewritten\.tags\)/);
  assert.match(watcher, /womensTitleFromSource\(t,/);
});

test('INCIDENTS #1687: wordings', () => {
  assert.equal(applyCorrections('حيث واجه جون سينا ميكروفونيا قبل'), 'حيث واجه جون سينا بالكلام على الميكروفون قبل');
  assert.equal(applyCorrections('من خلال مشاهدة تصاميم الغرافيك'), 'من خلال مشاهدة الصور الدعائية');
});
