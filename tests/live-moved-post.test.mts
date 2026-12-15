import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyManual, identify, mergeShows, picTag, postKeys, publicData } from '../worker/src/live.ts';

// INCIDENTS 2026-12-15: Worlds Collide's post came before NXT's and was read as that week's NXT; then the source corrected
// its date to the 16th. The section showed three shows for two, all with Worlds Collide's picture.
const now = Date.UTC(2026, 11, 15, 13), H = 3_600_000;
const nxtT = 'WWE NxT Live 12/15/26', wc15 = 'WWE AAA NXT Worlds Collide Doomsday Live 12/15/26', wc16 = 'Date Fix – WWE AAA NXT Worlds Collide Doomsday Live 12/16/26';
const post = (id: number, title: string, at: number, img: string, was?: string[]) => ({ src: '1max', id, url: `https://x/${id}`, title, mod: '', key: identify(title)!.key, date: identify(title)!.date, seenAt: now, start: { at, how: 'countdown' as const }, links: [], img, ...(was ? { was } : {}) });

test('Worlds Collide is a show of its own, never that week\'s NXT, and the source\'s note is no part of its name', () => {
  assert.deepEqual(postKeys([{ title: nxtT }, { title: wc15 }, { title: wc16 }]), ['nxt-2026-12-15', 'worlds-collide-2026-12-15', 'worlds-collide-2026-12-16']);
  assert.equal(identify(wc16)!.name, 'WWE AAA NXT Worlds Collide Doomsday');
  assert.equal(identify('AEW Worlds End 2026 Live 12/27/26')!.program.key, 'worlds-end');
  assert.equal(identify('November 27th 2026 – NJPW World Tag League 2026')!.name, 'NJPW World Tag League 2026');
});

test('a post corrected to another date takes its old show away; a post that only left the list does not', () => {
  const tue = Date.UTC(2026, 11, 16, 1), wed = tue + 24 * H;
  const first = mergeShows([post(1, wc15, tue, 'https://x/uploads/2026/12/wc.jpg')], {}, now);
  const old = first['worlds-collide-2026-12-15'];
  old.page = 'done'; old.img = '/content/images/a.jpg';
  const posts = [post(1, wc16, wed, 'https://x/uploads/2026/12/wc.jpg', ['worlds-collide-2026-12-15']), post(2, nxtT, tue, 'https://x/uploads/2026/12/nxt.jpg')];
  const next = mergeShows(posts, first, now);
  assert.equal(next['worlds-collide-2026-12-15'].moved, 1);
  const eff = applyManual(next, { shows: {} });
  assert.equal(eff['worlds-collide-2026-12-15'].hide, 1);
  for (const s of Object.values(eff)) s.img ||= '/content/images/b.jpg';
  assert.deepEqual(publicData(eff, now).shows.map((s: any) => s.k), ['nxt-15-12-2026', 'worlds-collide-16-12-2026']);
  const kept = mergeShows([], first, now);
  assert.equal(kept['worlds-collide-2026-12-15'].moved, undefined);
});

test('a show whose source picture changed gets its own picture, at a new address; the owner\'s stays', () => {
  const tue = Date.UTC(2026, 11, 16, 1), key = 'nxt-2026-12-15';
  const prev = mergeShows([post(2, nxtT, tue, 'https://x/uploads/2026/12/wc.jpg')], {}, now);
  Object.assign(prev[key], { page: 'done', img: '/content/images/live-nxt-15-12-2026.jpg', imgSrc: 'https://x/uploads/2026/12/wc.jpg' });
  const s = mergeShows([post(2, nxtT, tue, 'https://x/uploads/2026/12/nxt.jpg')], prev, now)[key];
  assert.notEqual(s.imgSrc, s.srcImg);
  assert.equal(applyManual({ [key]: s }, { shows: { [key]: { img: '/content/images/own.jpg' } } })[key].imgSrc, undefined);
  assert.notEqual(picTag('https://x/wc.jpg'), picTag('https://x/nxt.jpg'));
  const src = fs.readFileSync(new URL('../worker/src/live.ts', import.meta.url), 'utf8');
  assert.match(src, /s\.imgSrc !== s\.srcImg/);
  assert.match(src, /p\.was = \[/);
});
