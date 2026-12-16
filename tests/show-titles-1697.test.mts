import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { showSeoText } = require('../lib/show-seo.cjs');
const { isNewestUrl } = require('../lib/newest-show.cjs');
const head = (o: Record<string, unknown>) => showSeoText({ day: 'x', isLatest: true, ...o });

test('«الأخير» goes to weekly shows still on, not to stopped ones (#1697)', () => {
  const p = (url: string, d: string) => ({ newest: { url, eventDate: d, timestamp: Date.parse(d) + 86400000 } });
  const lib = [p('/raw/', '2026-12-14'), p('/stardom/', '2026-08-23'), p('/cmll/', '2026-11-25')];
  assert.equal(isNewestUrl(lib, '/raw/'), true);
  assert.equal(isNewestUrl(lib, '/cmll/'), true);
  assert.equal(isNewestUrl(lib, '/stardom/'), false);
});

test('a numbered show, an episode and a single match never read «الأخير» (#1697)', () => {
  for (const [headline, title, programName, eventDate] of [
    ['عرض يو اف سي 335 مترجم', 'UFC 335: Oliveira vs. Lopes', 'UFC', '2026-12-12'],
    ['برنامج دبليو دبليو اي ال اف جي الموسم 3 الحلقة 24 مترجمة', 'WWE LFG S03E24 06.09.2026', 'WWE LFG', '2026-09-06'],
    ['عرض بروجريس شابتر 200 فينديتا 4 29.11.2026 مترجم', 'PROGRESS Chapter 200 Vendetta 4 29.11.2026', 'PROGRESS Wrestling', '2026-11-29'],
    ['مباراة سامي زين ضد كودي رودز 19.10.2026 في عرض الرو دارك ماتش', 'WWE RAW Sami Zayn vs Cody Rhodes Dark Match 19.10.2026', 'WWE Live', '2026-10-19'],
  ]) assert.doesNotMatch(head({ headline, title, programName, eventDate }).title, /الأخير/, headline);
  assert.match(head({ headline: 'عرض سماك داون 11.12.2026 مترجم', title: 'WWE Smackdown 11.12.2026', programName: 'WWE Smackdown', eventDate: '2026-12-11' }).title, /^عرض سماك داون الأخير 11\.12\.2026/);
});

test('yearly events, older TNA and MLW pages and a commentary event are named in full (#1697)', () => {
  assert.equal(head({ headline: 'عرض تي ان ايه لوك داون 2026 مترجم', title: 'TNA Lockdown (2026)', programName: 'TNA Lockdown', eventDate: '2026-08-23' }).title, 'عرض تي ان ايه لوك داون 2026 كامل مترجم 23.08.2026 — TNA Lockdown');
  assert.match(head({ headline: 'عرض تي ان ايه 13.08.2026 مترجم', title: 'TNA 13.08.2026', programName: 'TNA iMPACT', eventDate: '2026-08-13', isLatest: false }).title, /^عرض تي ان ايه امباكت 13\.08\.2026/);
  assert.match(head({ headline: 'عرض ام ال دبليو 22.08.2026 مترجم', title: 'MLW Fusion 22.08.2026', programName: 'MLW Fusion', eventDate: '2026-08-22', isLatest: false }).title, /^عرض ام ال دبليو فيوجن 22\.08\.2026/);
  assert.match(head({ headline: 'عرض الرو بطولة جون سينا كلاسيك 14.12.2026 (تعليق عربي)', title: 'WWE RAW John Cena Classic (2026) تعليق عربي', programName: 'WWE RAW (تعليق للعربي)', eventDate: '2026-12-14', commentary: true }).title, /^عرض جون سينا كلاسيك 2026 كامل بالتعليق العربي 14\.12\.2026 — WWE RAW John Cena Classic$/);
});

test('a show has one date in its headline and its data (#1697)', () => {
  const off: string[] = [];
  for (const f of fs.readdirSync('content/shows').filter((x) => x.endsWith('.md'))) {
    const s = fs.readFileSync('content/shows/' + f, 'utf8');
    const day = (/^event_date:\s*["']?(\d{4}-\d\d-\d\d)/m.exec(s) || [])[1];
    const h = /(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/.exec((/^headline:.*$/m.exec(s) || [''])[0]);
    if (day && h && f < '20261216' && `${h[3]}-${h[2].padStart(2, '0')}-${h[1].padStart(2, '0')}` !== day) off.push(f);
  }
  assert.deepEqual(off, []);
});

test('the visible H1 says «الأخير» only where the Google title does (#1698)', () => {
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  assert.match(cfg, /h1Latest: \/الأخير\/\.test\(seo\.title\)/);
  assert.doesNotMatch(cfg, /h1Latest = \(library/);
});
