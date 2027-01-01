import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repo = process.cwd();
const { applyCorrections, checkArticle, weekdayNotOnDate, showOnWrongWeekday, fixPeopleDuals } = await import('../scripts/news-qa');

test('INCIDENTS #1671: a date with no year is judged in the closest year', () => {
  const dec = new Date('2026-12-15T08:00:00Z');
  assert.equal(weekdayNotOnDate('يوم السبت 10 أبريل', undefined, dec), null); // WrestleMania 43, 2027
  assert.equal(weekdayNotOnDate('يوم الجمعة 10 أبريل', undefined, dec), 'الجمعة 10 أبريل'); // right for 2026, wrong here
  assert.equal(weekdayNotOnDate('يوم الاثنين 14 ديسمبر', undefined, dec), null);
  assert.equal(weekdayNotOnDate('يوم الثلاثاء 14 ديسمبر', undefined, dec), 'الثلاثاء 14 ديسمبر');
  assert.equal(weekdayNotOnDate('يوم الثلاثاء 29 ديسمبر', undefined, new Date('2027-01-03T08:00:00Z')), null); // last month
  assert.equal(showOnWrongWeekday('عرض WWE RAW يوم 4 يناير', undefined, dec), null);
});

test('duals about people are put right before the checks, and «تبادلا للضربات» is a noun', () => {
  assert.equal(applyCorrections('زيلا فاتو وكيلاني جوردان يفوزان ببطولة جون سينا الكلاسيكية'), 'زيلا فاتو وكيلاني جوردان يفوزون ببطولة جون سينا الكلاسيكية');
  assert.equal(fixPeopleDuals('ورفع سينا يديهما في ختام البث'), 'ورفع سينا أيديهم في ختام البث');
  assert.equal(fixPeopleDuals('التقى بطلا العالم للفرق بينتا وجيفون إيفانز'), 'التقى أبطال العالم للفرق بينتا وجيفون إيفانز');
  assert.equal(fixPeopleDuals('رفع يديه، وفي الميدان بطل العالم للفرق'), 'رفع يديه، وفي الميدان بطل العالم للفرق');
  const codes = (b: string) => checkArticle('كيفن أوينز يهزم شايلو هيل في عرض WWE RAW', `${b} وانتهى النزال بفوز كيفن أوينز على شايلو هيل في عرض WWE RAW أمام الجماهير.`, []).map(i => i.code);
  assert.ok(!codes('شهد النزال تبادلا للضربات القوية.').includes('dual_form'));
  assert.ok(!codes('شهد النزال تبادلا قويا للضربات.').includes('dual_form'));
  assert.ok(codes('كيفن أوينز وشايلو هيل تبادلا الضربات القوية.').includes('dual_form'));
});

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arw-1671-'));
for (const f of ['editorial', 'scripts']) { fs.mkdirSync(path.join(dir, f)); }
for (const f of ['editorial/corrections.json', 'editorial/style-guide.md', 'editorial/deceased.json', 'editorial/women-wrestlers.json', 'scripts/wrestler-names.json']) fs.copyFileSync(path.join(repo, f), path.join(dir, f));
process.chdir(dir);
process.env.GEMINI_API_KEYS = 'test-key';
const { processPost, alignTitleDateToSource } = await import('../scripts/fightful-watcher');

test('the UTC day in a results headline takes the day of the show at the source', () => {
  assert.equal(alignTitleDateToSource('نتائج عرض WWE RAW (15 ديسمبر 2026): فوز كودي رودز', 'https://x.com/a WWE John Cena Classic Results (12/14/2026): Cody Rhodes, More', ''), 'نتائج عرض WWE RAW (14 ديسمبر 2026): فوز كودي رودز');
});

test('a story refused for its wording is repaired by the copy editor once, not written again', async () => {
  fs.mkdirSync('content/news', { recursive: true });
  fs.mkdirSync('content/images', { recursive: true });
  fs.writeFileSync('content/images/wwe_perth_official.jpg', 'x');
  const at = new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 19);
  const post = { id: 333, date: at, date_gmt: at, modified_gmt: at, slug: 'bob-example-talks', link: 'https://www.fightful.com/wrestling/bob-example-talks/',
    title: { rendered: 'Bob Example Talks About A Match' }, content: { rendered: '<p>Bob Example talked about a match on a podcast this week and said he enjoyed it. He added that he hopes to do it again soon and thanked the fans for their support over the last months.</p><p>Bob Example said this is the best time of his career so far, that he works every day on getting better in the ring, and that he is waiting for a new chance in front of the fans soon.</p>' }, excerpt: { rendered: '' } };
  const story = JSON.stringify({ title: 'بوب إكزامبل يتحدث عن نزاله الأخير في برنامج صوتي', federation: 'WWE', tags: ['WWE'],
    body_markdown: 'تحدث المصارع بوب إكزامبل عن بطولتين في برنامج صوتي هذا الأسبوع، وقال إنه استمتع بالمواجهة كثيرا. وأضاف أنه يتمنى تكرار التجربة في أقرب وقت، وشكر الجماهير على دعمهم الكبير له طوال الفترة الماضية.\n\nوأوضح بوب إكزامبل أن هذه الفترة هي الأفضل في مسيرته حتى الآن، وأنه يعمل كل يوم على تطوير نفسه داخل الحلبة، وينتظر فرصة جديدة أمام الجماهير قريبا.' });
  const run = async () => {
    const real = globalThis.fetch, saved = { log: console.log, warn: console.warn, error: console.error }, lines: string[] = [], prompts: string[] = [];
    globalThis.fetch = (async (url: any, init: any) => {
      if (!String(url).includes('generativelanguage')) return new Response('', { status: 404 });
      const body = String(init?.body || ''); prompts.push(body);
      const text = body.includes('المدقق اللغوي ورئيس التحرير') ? '{"edits": []}' : story;
      return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
    }) as any;
    console.log = console.warn = console.error = (...a: any[]) => { lines.push(a.join(' ')); };
    try { await processPost(structuredClone(post) as any); } finally { globalThis.fetch = real; Object.assign(console, saved); }
    return { out: lines.join('\n'), prompts };
  };
  const first = await run();
  assert.match(first.out, /Refusing to publish post #333/);
  assert.equal(fs.readdirSync('editorial/drafts').length, 1);
  const second = await run(); // straight away: no waiting, no new writing
  assert.match(second.out, /going straight to the copy editor/);
  assert.doesNotMatch(second.out, /Calling Gemini for Arabic rewriting|next try in/);
  assert.match(second.prompts.find((p) => p.includes("المدقق اللغوي ورئيس التحرير"))!, /مشاكل رصدها الفحص الآلي[^]*بطولتين/);
  assert.equal(fs.readdirSync('editorial/drafts').length, 0, 'one repair only');
  const third = await run();
  assert.match(third.out, /next try in/);
});
