import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wrestlerNotInSource } from '../scripts/news-qa.ts';

// «The Hardy Boys» in the source, «ذا هارديز» in the story: the same team, yet the story was refused 17 times (INCIDENTS #1798).
const names = JSON.parse(fs.readFileSync(new URL('../scripts/wrestler-names.json', import.meta.url), 'utf8'));
const pad = ' The contracts of several TNA Wrestling stars were set to expire at the end of 2026, with a recent report claiming that the promotion was looking to cut costs ahead of the new year, potentially by allowing some contracts to expire.';
const hardys = 'كما أكد ذا هارديز استمرارهم مع TNA.';
const usos = 'وظهر ذا أوسوز في العرض.';

test('a team under its other name is in the source', () => {
  for (const src of ['The Hardy Boys have also committed their future to the promotion.', 'The Hardy Boyz stay.', 'Matt and Jeff Hardy stay.', 'Matt Hardy & Jeff Hardy stay.'])
    assert.deepEqual(wrestlerNotInSource(hardys, src + pad, names), [], src);
  assert.deepEqual(wrestlerNotInSource(usos, 'Jimmy and Jey Uso appeared.' + pad, names), []);
});

test('a team the source never names is still refused', () => {
  assert.ok(wrestlerNotInSource(hardys, 'The Righteous have re-signed.' + pad, names).includes('The Hardys'));
  assert.ok(wrestlerNotInSource(hardys, 'Matt Hardy spoke at the Hardy Party.' + pad, names).includes('The Hardys'));
  assert.ok(wrestlerNotInSource(usos, 'Jey Uso appeared.' + pad, names).includes('The Usos'));
});
