import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyCorrections, checkArticle, fixSubjunctiveDuals, BLOCKING_QA_CODES, RETRYABLE_QA_CODES } from '../scripts/news-qa';

// INCIDENTS #409: «حركة مونس ault» and «في صعد القمة» reached the site.
test('known broken words are corrected automatically', () => {
  assert.match(applyCorrections('تفادى محاولة حركة مونس ault من ريد'), /مونسولت/);
  assert.match(applyCorrections('نجحت في صعد القمة وتبادل الضربات'), /في الصعود إلى القمة/);
});

test('broken_word is a publish-blocking code in the Fightful pipeline', () => {
  const src = fs.readFileSync('scripts/fightful-watcher.ts', 'utf8');
  assert.match(src, /BLOCKING_QA_CODES\.includes\(i\.code\)/);
  for (const c of ['broken_word', 'fem_plural_kn', 'glued_latin_arabic', 'detached_prefix', 'number_word_digits', 'mixed_script_word']) assert.ok(BLOCKING_QA_CODES.includes(c), c);
  const issues = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'تفادى محاولة حركة مونس ault من ريد ' + 'كلام '.repeat(80));
  assert.ok(issues.some(i => i.code === 'broken_word'));
});

test("detached_prefix blocks publishing and «ل الليلة» is corrected (INCIDENTS #410)", async () => {
  const { checkArticle, applyCorrections } = await import("../scripts/news-qa.ts");
  assert.ok(checkArticle("شاهد العرض الكامل من Lucha Libre AAA ل الليلة", "نص طويل بما يكفي ".repeat(20), []).some(i => i.code === "detached_prefix"));
  assert.equal(applyCorrections("شاهد Lucha Libre AAA ل الليلة"), "شاهد Lucha Libre AAA الليلة");
});

// INCIDENTS #411: «اقيمت» (no hamza) and «خمسة عشر دقيقة» (wrong number agreement).
test('hamza and number-agreement slips are corrected', () => {
  assert.equal(applyCorrections('الفعالية التي اقيمت في نيو أورليانز'), 'الفعالية التي أقيمت في نيو أورليانز');
  assert.match(applyCorrections('مواجهة مدتها خمسة عشر دقيقة'), /خمس عشرة دقيقة/);
});

// INCIDENTS #412: the Mane Event team name must survive, and «اسم AEW في» is not a film title.
test('team «ذا مين إيفنت» is not rewritten to WWE Main Event', () => {
  assert.equal(applyCorrections('تغلب فريق ذا مين إيفنت على خصومه'), 'تغلب فريق ذا مين إيفنت على خصومه');
  assert.match(applyCorrections('عرض مين إيفنت الليلة'), /WWE Main Event/);
  const body = 'أكد أنه كان يتوقع ذكر اسم AEW في ذلك الوقت وفريق ذا مين إيفنت فاز.';
  const codes = checkArticle('عنوان عربي كامل للخبر هنا', body, []).map(i => i.code);
  assert.ok(!codes.includes('mixed_caps_title') && !codes.includes('known_wrong'));
});

// INCIDENTS #412: The Vision was written both «ذا فيشن» and «ذا فيجن».
test('The Vision is always «ذا فيجن»', () => {
  assert.equal(applyCorrections('هجوم فريق ذا فيشن على ريد'), 'هجوم فريق ذا فيجن على ريد');
});

// INCIDENTS #413: «زميليه» is a dual form (and Gemini named the wrong podcast).
test('«زميليه» is corrected to the plural', () => {
  assert.equal(applyCorrections('إلى جانب زميليه لانس آرتشر'), 'إلى جانب زملائه لانس آرتشر');
  assert.equal(applyCorrections('انتقد لزميليه في الاتحاد'), 'انتقد لزملائه في الاتحاد');
});

// INCIDENTS #415: the English match name was repeated in Arabic letters right after it.
test('«Call Your Shot Gauntlet غاونتلي» loses the duplicate transliteration', () => {
  assert.equal(applyCorrections('بنزال Call Your Shot Gauntlet غاونتلي، ونزال'), 'بنزال Call Your Shot Gauntlet، ونزال');
});

// INCIDENTS #415: Mecha Wolf was written «ميشا وولف»; glossary now fixes the spelling.
test('glossary spells Mecha Wolf as «ميكا وولف»', async () => {
  const { readFileSync } = await import('node:fs');
  const names = JSON.parse(readFileSync(new URL('../scripts/wrestler-names.json', import.meta.url), 'utf8'));
  assert.equal(names['Mecha Wolf'], 'ميكا وولف');
});

// INCIDENTS #422: «يقدمكن» and «الحكمة جيسيكا كار» (referee) reached the site.
test('feminine-plural «يقدمكن» is blocked and referee «الحكمة» is corrected', () => {
  assert.equal(applyCorrections('هؤلاء المصارعات يقدمكن مستويات'), 'هؤلاء المصارعات يقدمن مستويات');
  assert.equal(applyCorrections('طردهما الحكمة جيسيكا كار'), 'طردهما الحكم جيسيكا كار');
  assert.ok(checkArticle('عنوان عربي كامل للخبر هنا', 'المصارعات يقدمكن مستويات ' + 'كلام '.repeat(80), []).some(i => i.code === 'fem_plural_kn'));
  assert.ok(BLOCKING_QA_CODES.includes('fem_plural_kn'));
});

// INCIDENTS #429: «لهكته» (typo for لهجته) and the filler «يسخر ساخرا».
test('«لهكته» and «يسخر ساخرا» are corrected', () => {
  assert.equal(applyCorrections('بسبب لهكته الفرنسية'), 'بسبب لهجته الفرنسية');
  assert.equal(applyCorrections('جون سينا يوضح ويسخر ساخرا'), 'جون سينا يوضح ويسخر');
});

// INCIDENTS #430: «دان hausen» (Danhausen split) blocked/leaked, and «قدما عندما» wrongly flagged as a dual verb.
test('Danhausen split is corrected and «قدما عندما» is not a dual form', () => {
  assert.equal(applyCorrections('انتهى نزال دان hausen ضد غونتر'), 'انتهى نزال دانهاوزن ضد غونتر');
  const body = 'دفع المنافسة قدما عندما كانت العروض هادئة. ' + 'كلام '.repeat(80);
  assert.ok(!checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', body).some((i) => i.code === 'dual_form'));
  assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'AEW قدما دعما رائعا ' + 'كلام '.repeat(80)).some((i) => i.code === 'dual_form'));
});

// INCIDENTS #431: «مواجهة فرق مختلطة ثمانية» (literal eight-person mixed tag).
test('«مواجهة فرق مختلطة ثمانية» is corrected', () => {
  assert.equal(applyCorrections('شهد العرض مواجهة فرق مختلطة ثمانية بين فريقين'), 'شهد العرض نزال فرق مختلط ثماني الأفراد بين فريقين');
});

test("winner_contradiction: prose winner differs from the «الفائز» line", async () => {
  const { checkArticle } = await import("../scripts/news-qa.ts");
  const bad = "مقدمة\n\n**المواجهة الأولى: نزال فردي**\n\nتواجه ريكي سوسا وإدي إدواردز قبل أن يحسم سوسا النتيجة لصالحه.\n\n🏆 **الفائز:** إدي إدواردز";
  const ok = bad.replace("يحسم سوسا", "يحسم إدواردز");
  assert.ok(checkArticle("عنوان تجريبي طويل بما يكفي للفحص هنا", bad).some((i) => i.code === "winner_contradiction"));
  assert.ok(!checkArticle("عنوان تجريبي طويل بما يكفي للفحص هنا", ok).some((i) => i.code === "winner_contradiction"));
});

test('INCIDENTS #438: mixed-script words and noun duals are blocked', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(codes('ودفاع يOH عن بطولة IWGP للوزن الخفيف.').includes('mixed_script_word'));
  assert.ok(codes('أنبوند كو (يوتو آيس وديكي نagai).').includes('mixed_script_word'));
  assert.ok(!codes('عرض AEW وCollision وبـWWE والـNXT وبAEW.').includes('mixed_script_word'));
  assert.ok(codes('إضافة نزالين للفرق إلى العرض.').includes('dual_noun'));
  assert.ok(codes('وستشهد مواجهتين على اللقب.').includes('dual_noun'));
  assert.ok(!codes('إضافة نزالات جديدة للفرق إلى العرض.').includes('dual_noun'));
  // Jevon Evans, 12 December: «بحزامي بطولة» / «حزامين على كتفي» passed the dual check.
  assert.ok(codes('يريد مغادرة العرض بحزامي بطولة.').includes('dual_noun'));
  assert.ok(codes('وأحمل حزامين على كتفي.').includes('dual_noun'));
  assert.ok(codes('تعليق الحزامين فوق الحلبة.').includes('dual_noun'));
  assert.ok(!codes('وضع حزامه على المحك وحزام Triple B.').includes('dual_noun'));
});

// INCIDENTS #439: «ايه جيه ستايلز» (AJ without the hamza) reached five stories.
test('INCIDENTS #439: AJ names always get the hamza', () => {
  assert.match(applyCorrections('نجل المصارع ايه جيه ستايلز'), /إيه جيه ستايلز/);
  assert.match(applyCorrections('بين تراي ميجيل وايه جيه ستايلز'), /وإيه جيه ستايلز/);
});

// INCIDENTS #440: «سوير» for Sawyer, «syX» glued into Arabic, «الأخوين/الطاولتين» (dual) reached a story.
test('INCIDENTS #440: Sawyer spelling, syX and more dual nouns', () => {
  assert.match(applyCorrections('منح فريق سيكس المكون من سوير وصامويل شو'), /ساير وصامويل/);
  assert.match(applyCorrections('سوير ريك يفوز'), /سوير ريك/);
  assert.match(applyCorrections('ويساعد فريق syX على الفوز'), /فريق سيكس/);
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(codes('لمهاجمة الأخوين مات وجيف هاردي.').includes('dual_noun'));
  assert.ok(codes('عبر الطاولتين المخصصتين.').includes('dual_noun'));
  assert.ok(!codes('عبر الطاولات المخصصة لهم.').includes('dual_noun'));
});

// INCIDENTS #442: «سايرز» (Sawyer as a plural) and dual verbs «عرفا / كشفا» reached the site.
test('INCIDENTS #442: «سايرز» is corrected and dual verbs are blocked', () => {
  assert.match(applyCorrections('سبق له العمل مع سايرز وشو'), /ساير وشو/);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(codes('الذين عرفا سابقا باسم آخر').includes('dual_form'));
  assert.ok(codes('حيث كشفا عن نفسيهما في العرض').includes('dual_form'));
  assert.ok(codes('صعوبة التنفس وفقدان صوته دفعاه للعودة إلى الطوارئ').includes('dual_form'));
  assert.ok(codes('إنجازاتهم الكبيرة التي حققاها في مختلف أنحاء العالم').includes('dual_form'));
  assert.ok(codes('اتحاد WWE ومونتيز فورد يمتلكان موقفا دفاعيا قويا').includes('dual_form'));
  assert.ok(codes('عرضا AEW Dynamite وCollision يحققان متوسط مشاهدة جيدا').includes('dual_form'));
  assert.ok(codes('قدم الثنائي نزالا قويا واستغل كليكما الوقت').includes('dual_form'));
  assert.ok(!codes('وصل الخبر الساعة الثانية ظهرا بالتوقيت المحلي').includes('dual_form'));
});

// Round 2026-10-12: «Juggalo Championship Wrestling» is a promotion name, not a title.
test('english_title_name does not flag «Championship Wrestling» promotion names', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(!codes('حيث تصارع لصالح اتحادات مثل Juggalo Championship Wrestling وغيرها').includes('english_title_name'));
  assert.ok(codes('وفاز ببطولة World Heavyweight Championship أمس').includes('english_title_name'));
  assert.ok(!codes('يمتلك حصة في اتحاد Bare Knuckle Fighting Championships ويخوض نزالا').includes('english_title_name'));
});

// INCIDENTS #445: a scrubbed source left «من منصة *تقارير صحفية*» in the story.
test('a scrubbed source name never stays as «منصة *تقارير صحفية*»', () => {
  const out = applyCorrections('كشفت تقارير صحفية حديثة من منصة *تقارير صحفية* أن النجم وقع، وقال موقع تقارير صحفية كذلك');
  assert.doesNotMatch(out, /(?:منصة|موقع|شبكة)\s+\*?تقارير صحفية/);
  assert.match(out, /حديثة أن النجم وقع/);
});

// INCIDENTS #448: «بيته الشعري» for a rap line, «ويظهر رسالة» with a feminine subject.
test('corrections fix rap-line wording and verb agreement', () => {
  const out = applyCorrections('بسبب بيته الشعري المسيء، وتنطفئ الأضواء ويظهر رسالة مصورة');
  assert.match(out, /مقطعه الغنائي المسيء/);
  assert.match(out, /وتظهر رسالة مصورة/);
});

// INCIDENTS #456: «أنفقت أكثر من أحد عشر 1000 دولار» — a number word glued to digits.
test('number word followed by digits blocks publishing', () => {
  const body = 'أنفقت أكثر من أحد عشر 1000 دولار على الأحذية. ' + 'كلام '.repeat(80);
  assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', body).some(i => i.code === 'number_word_digits'));
  assert.ok(!checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'دفع 2400 دولار وفاز في 3 نزالات ' + 'كلام '.repeat(80)).some(i => i.code === 'number_word_digits'));
});

// INCIDENTS #461: «شingo تاكاغي» and a story that named El Hijo del Vikingo for what the source says about El Hijo de Fishman.
test('mixed_script_word and name_not_in_source block publishing', async () => {
  const { wrestlerNotInSource, checkArticle } = await import('../scripts/news-qa.ts');
  const src = fs.readFileSync('scripts/fightful-watcher.ts', 'utf8');
  assert.match(src, /name_not_in_source/);
  assert.match(src, /RETRYABLE_QA_CODES\.includes\(i\.code\)/);
  assert.ok(RETRYABLE_QA_CODES.includes('mixed_script_word') && RETRYABLE_QA_CODES.includes('name_not_in_source'));
  assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'بدأ العرض بنزال فاز فيه شingo تاكاغي ودايكي ' + 'كلام '.repeat(80)).some(i => i.code === 'mixed_script_word'));
  const gl = { 'El Hijo del Vikingo': 'إل هيخو ديل فيكينجو' };
  const source = 'El Hijo de Fishman has reached a financial restitution agreement with the family of late referee Gerardo Pineda. '.repeat(3);
  assert.deepEqual(wrestlerNotInSource('تجنب إل هيخو ديل فيكينجو الاتهامات. وافق إل هيخو ديل فيكينجو على الدفع.', source, gl), ['El Hijo del Vikingo']);
  assert.deepEqual(wrestlerNotInSource('تجنب إل هيخو ديل فيكينجو الاتهامات. وافق إل هيخو ديل فيكينجو على الدفع.', source + ' Vikingo', gl), []);
});

test('dual forms the first list missed are caught, «تدخلا» (a noun) is not (INCIDENTS #463)', async () => {
  const { checkArticle } = await import('../scripts/news-qa.ts');
  const codes = (body: string) => checkArticle('عنوان واضح لخبر عن المصارعة', body).filter(i => i.code === 'dual_form').length;
  for (const bad of ['عاد الثنائي ليقحما نفسيهما في المنافسة', 'يتساءل الجميع هل سيرتديان ملابس متشابهة', 'خاضا تلك المواجهة في يوليو', 'وبعد مواجهتهما الثنائية في العرض', 'وأعلنتا أنهما ستواجهان خصما', 'كلاهما يريد اللقب'])
    assert.ok(codes(bad + ' ' + 'كلمات كثيرة '.repeat(30)) > 0, bad);
  assert.equal(codes('شهد النزال تدخلا لاحقا من شينسوكي ناكامورا ' + 'كلمات كثيرة '.repeat(30)), 0);
});

test('a glossary wrestler named once whose name is nowhere in the source is blocked (INCIDENTS #463)', async () => {
  const { wrestlerNotInSource } = await import('../scripts/news-qa.ts');
  const gl = { 'Yoshiki Inamura': 'يوشيكي إينامورا', 'Yuki Iino': 'يوكي إيينو', 'Manabu Soya': 'مانابو سويا' };
  const source = 'GHC Tag Team Championship Three-Way Tag Team Match: Manabu Soya & Yuki Iino (c) vs. T.M.D.K. '.repeat(4);
  assert.deepEqual(wrestlerNotInSource('ضد حامل اللقب فريق يوشيكي إينامورا ومانابو سويا', source, gl), ['Yoshiki Inamura']);
  assert.deepEqual(wrestlerNotInSource('ضد حامل اللقب فريق يوكي إيينو ومانابو سويا', source, gl), []);
});

test('a glossary name sharing only a first name with the source is blocked, title included (INCIDENTS #927)', async () => {
  const { wrestlerNotInSource } = await import('../scripts/news-qa.ts');
  const gl = { 'George Iceman': 'جورج آيسمان', 'George Barrios': 'جورج باريوس' };
  const source = 'Former WWE Co-President George Barrios appeared on My World With Jeff Jarrett to discuss the Saudi Arabia deal. '.repeat(3);
  assert.deepEqual(wrestlerNotInSource('جورج آيسمان يكشف كواليس صفقة WWE\nتحدث باريوس عن الرحلة.', source, gl), ['George Iceman']);
  assert.deepEqual(wrestlerNotInSource('جورج باريوس يكشف كواليس صفقة WWE\nتحدث باريوس عن الرحلة.', source, gl), []);
  const watcher = fs.readFileSync('scripts/fightful-watcher.ts', 'utf8');
  assert.match(watcher, /wrestlerNotInSource\(`\$\{draft\.title\}\\n\$\{draft\.body\}`/);
  assert.doesNotMatch(fs.readFileSync('editorial/style-guide.md', 'utf8'), /«جورج آيسمان يجذب/);
});

test('dual pronouns «-هما» become plural; agreeing words are left alone; no published story keeps one (INCIDENTS #463)', async () => {
  const { dualPronounsToPlural, loadNews } = await import('../scripts/news-qa.ts');
  assert.equal(dualPronounsToPlural('علاقتهما وبينهما ومنهما وعليهما ولديهما'), 'علاقتهم وبينهم ومنهم وعليهم ولديهم');
  for (const keep of ['مهما كانت النتيجة', 'وهما يتنافسان', 'لأنهما', 'أنهما مرتبطان', 'كلاهما', 'لقبيهما', 'متهما إياه'])
    assert.equal(dualPronounsToPlural(keep), keep);
  const left = loadNews().filter(n => dualPronounsToPlural(n.body) !== n.body).map(n => n.file);
  assert.deepEqual(left, []);
});

test('«ال الليلة» never comes out of tonightInTitle and «ثمنية» is corrected (INCIDENTS #466)', async () => {
  const { tonightInTitle, applyCorrections } = await import('../scripts/news-qa');
  const us = new Date('2026-10-12T20:00:00-04:00').getTime();
  assert.equal(tonightInTitle('بينتا يفتتح عرض WWE RAW ال 12 أكتوبر وفقا للتقارير', us), 'بينتا يفتتح عرض WWE RAW الليلة وفقا للتقارير');
  assert.equal(tonightInTitle('الكشف عن عرض WWE RAW يوم 12 أكتوبر', us), 'الكشف عن عرض WWE RAW الليلة');
  assert.equal(tonightInTitle('دعوة جديدة في عرض WWE RAW ل 12 أكتوبر', us), 'دعوة جديدة في عرض WWE RAW الليلة');
  assert.equal(tonightInTitle('دعوة جديدة في عرض WWE RAW لـ 12 أكتوبر', us), 'دعوة جديدة في عرض WWE RAW الليلة');
  assert.ok(!/ثمنية/.test(applyCorrections('رقم مئة وثمنية وثلاثين رطلا')));
});

test('a week/month date is not turned into «الليلة» (INCIDENTS #467)', async () => {
  const { tonightInTitle } = await import('../scripts/news-qa');
  const us = Date.parse('2026-10-12T23:00:00Z');
  assert.equal(tonightInTitle('أبرز الفائزين والخاسرين لهذا الأسبوع 12 أكتوبر 2026', us), 'أبرز الفائزين والخاسرين لهذا الأسبوع 12 أكتوبر 2026');
  assert.equal(tonightInTitle('الكشف عن خطط عرض WWE RAW يوم 12 أكتوبر', us), 'الكشف عن خطط عرض WWE RAW الليلة');
});

// INCIDENTS #469: «بطولة جون سينا الكلاسيكية لن يكون/لن يقام» (verb did not agree with the feminine noun)
test('feminine «بطولة … الكلاسيكية» takes a feminine verb', () => {
  assert.equal(applyCorrections('بطولة جون سينا الكلاسيكية لن يكون جزءا من العرض'), 'بطولة جون سينا الكلاسيكية لن تكون جزءا من العرض');
  assert.equal(applyCorrections('بطولة سينا الكلاسيكية لن يقام في العرض'), 'بطولة سينا الكلاسيكية لن تقام في العرض');
});

test('a quote marker in the middle of a sentence moves to its own line; «يوتوتا» is corrected; no story keeps either (INCIDENTS #470)', async () => {
  const { autoFix, applyCorrections, loadNews } = await import('../scripts/news-qa.ts');
  assert.equal(autoFix('وقال بيشوف في هذا الصدد: > نعم، أعتقد ذلك.'), 'وقال بيشوف في هذا الصدد:\n\n> نعم، أعتقد ذلك.');
  assert.equal(autoFix('> اقتباس عادي'), '> اقتباس عادي');
  assert.ok(!/يوتوتا/.test(applyCorrections('يوتوتا تسوجي')));
  const left = loadNews().filter(n => /^[^>\n][^\n]*?[:：،][ \t]+>[ \t]+\S/m.test(n.body) || /يوتوتا/.test(n.body)).map(n => n.file);
  assert.deepEqual(left, []);
});

test('India Sioux is always «إنديا سيوكس», in the rules, the glossary and every story (INCIDENTS #472)', async () => {
  const { applyCorrections, loadNews } = await import('../scripts/news-qa.ts');
  assert.equal(applyCorrections('تحدثت إنديا سيو وإنديا سيوك وإنديا سيوكس'), 'تحدثت إنديا سيوكس وإنديا سيوكس وإنديا سيوكس');
  const names = JSON.parse(fs.readFileSync('scripts/wrestler-names.json', 'utf8'));
  assert.equal(names['India Sioux'], 'إنديا سيوكس');
  const bad = loadNews().filter(n => /إنديا\s+سيو(?![ء-ي])|سيوك(?![ء-ي])(?!\s+هيون)/.test(n.title + n.body)).map(n => n.file);
  assert.deepEqual(bad, []);
});

// INCIDENTS #482: «وادي ميتال» (Lady Metal with a glued waw) and «فيغو» (Fuego) in a CMLL results story.
test('corrections fix Lady Metal and Fuego spellings', () => {
  const out = applyCorrections('أستوريث وادي ميتال وديابيليتا روخا وفولكانو وفيغو');
  assert.match(out, /وليدي ميتال/);
  assert.match(out, /وفويغو/);
});

test('corrections fix verb agreement and a misspelt word (INCIDENTS #493)', () => {
  const out = applyCorrections('كشف التقارير أن السبب، بعد أمضائه خمس سنوات، في نزال استعراضي تقام يوم 17');
  assert.match(out, /كشفت تقارير أن/);
  assert.match(out, /قضائه/);
  assert.match(out, /نزال استعراضي يقام/);
});

test('INCIDENTS #499: prefixed number word before digits, dropped alef after ال, touchdown dual', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(codes('يعتمد على ردود فعل لعشرين 1000 متفرج في الصالة.').includes('number_word_digits'));
  assert.ok(!codes('يعتمد على ردود فعل لعشرين ألف متفرج في الصالة.').includes('number_word_digits'));
  assert.ok(codes('الصدق والقتناع بما يقوله المصارع أساس النجاح.').includes('dropped_alef'));
  assert.ok(!codes('الصدق والاقتناع بما يقوله المصارع أساس النجاح.').includes('dropped_alef'));
  assert.ok(codes('احتفاله بتسجيل تاتشداونين خلال المواجهة.').includes('dual_noun'));
  assert.ok(BLOCKING_QA_CODES.includes('dropped_alef'));
});

// INCIDENTS #521: «كللا من» (doubled lam) reached the Rashmore story.
test('«كللا» is corrected to «كلا»', () => {
  assert.equal(applyCorrections('واختار رينز كللا من هالك هوجان'), 'واختار رينز كلا من هالك هوجان');
});

test('corrections fix ضآلة, مشيرا إلى and performing arts (INCIDENTS #525)', () => {
  const out = applyCorrections('رغم ضئالة حجمه، مشير إلى زميله، في مجالات الفنون الأدبية');
  assert.match(out, /ضآلة/);
  assert.match(out, /مشيرا إلى/);
  assert.match(out, /الفنون الأدائية/);
});

test('dual: past/present dual verbs and «ليلتين» are caught (INCIDENTS #540)', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' ' + 'كلام '.repeat(80)).map((i) => i.code);
  assert.ok(codes('كوفي وأوستن كريد ظهرا للمرة الأولى في AEW.').includes('dual_form'));
  assert.ok(codes('حيث تحالفا مع سويرف ستريكلاند.').includes('dual_form'));
  assert.ok(codes('الثنائي يتأهلان إلى النهائي.').includes('dual_form'));
  assert.ok(codes('على مدى ليلتين في ملعب أليجيانت.').includes('dual_noun'));
  assert.ok(!codes('يبدأ العرض الساعة 2 ظهرا في لاس فيغاس.').includes('dual_form'));
  assert.ok(!codes('ظهر كوفي للمرة الأولى في AEW وتحالف مع سويرف.').includes('dual_form'));
});

test('dual: «تنافسا قويا» / «تحالفا جديدا» are nouns, not dual verbs', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' ' + 'كلام '.repeat(80)).map((i) => i.code);
  assert.ok(!codes('شهد النزال تنافسا قويا وتحالفا جديدا بين الفريقين.').includes('dual_form'));
  assert.ok(codes('الاثنان تنافسا على اللقب.').includes('dual_form'));
});

// INCIDENTS #541: «نظم اتحادا ريف برو ودرام غيت» (dual noun) and «درام غيت» / «تواجهم» reached the site.
test('dual «اتحادا X وY» is blocked; «درام غيت» and «تواجهم» are corrected (INCIDENTS #541)', () => {
  const body = 'كلام '.repeat(80);
  assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'نظم اتحادا ريف برو ودراغون غيت تحية ' + body).some(i => i.code === 'dual_form'));
  assert.ok(!checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'شكل اتحادا قويا ' + body).some(i => i.code === 'dual_form'));
  assert.ok(!checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'ليس اتحادا حقيقيا وأن الجميع هناك سيئون ' + body).some(i => i.code === 'dual_form'));
  assert.equal(applyCorrections('نظم اتحاد درام غيت'), 'نظم اتحاد Dragon Gate');
  assert.match(applyCorrections('خلال فترة تواجهم في الجامعة'), /تواجدهم/);
});

test('«WWE العالمية للفرق للسيدات» becomes «WWE للفرق للسيدات» (INCIDENTS #550)', () => {
  assert.equal(applyCorrections('بطلات WWE العالمية للفرق للسيدات'), 'بطلات WWE للفرق للسيدات');
  assert.match(applyCorrections('بطولة AEW العالمية للفرق للسيدات'), /AEW العالمية للفرق للسيدات/);
});

// INCIDENTS #551: feminine duals «النجمتان / المصارعتين / البطلتان» and «ترتبطان / تستعدان» passed the checker in ~70 stories.
test('feminine noun duals and «ترتبطان» are blocked (INCIDENTS #551)', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' ' + 'كلام '.repeat(80)).map((i) => i.code);
  assert.ok(codes('قدمت النجمتان عرضا قويا.').includes('dual_noun'));
  assert.ok(codes('بين المصارعتين ندية كبيرة.').includes('dual_noun'));
  assert.ok(codes('عائلاتهم ترتبطان بروابط قديمة.').includes('dual_form'));
  assert.ok(!codes('قدمت النجمات عرضا قويا وترتبط العائلات بروابط قديمة.').some((c) => c === 'dual_noun' || c === 'dual_form'));
});

// INCIDENTS #553: «جايك دويل», «AEW العالمية للقارات», «تسببت نزال» reached the Moxley and Copeland stories.
test('corrections fix Doyle spelling, AEW Continental title and نزال agreement (INCIDENTS #553)', () => {
  assert.equal(applyCorrections('نجح جايك دويل في التثبيت'), 'نجح جيك دويل في التثبيت');
  assert.equal(applyCorrections('بطولة AEW العالمية للقارات'), 'بطولة AEW القارية');
  assert.equal(applyCorrections('حيث تسببت نزال الطاولات في كسر'), 'حيث تسبب نزال الطاولات في كسر');
});

test('dual date phrase «يومي 13 و14» and «تسجيلين» are blocked and corrected (INCIDENTS #637)', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(codes('أقام الاتحاد تسجيلين متتاليين.').includes('dual_noun'));
  assert.ok(codes('العروض يومي 13 و14 أكتوبر.').includes('dual_noun'));
  assert.ok(!codes('حديث يومي عن المصارعة.').includes('dual_noun'));
  assert.match(applyCorrections('العروض يومي 13 و14 أكتوبر'), /العروض في 13 و14 أكتوبر/);
  assert.match(applyCorrections('قاعة مشاهير تروس/ثيز'), /جورج تراغوس\/ثيز/);
  assert.match(applyCorrections('قاعة مشاهير جورج تروس ولوي ثيز'), /جورج تراغوس ولوي ثيز/);
});

// INCIDENTS #641: «لحلقتين» (dual behind a ل prefix), «بWWE» and «هذا الجمعة» reached the site.
test('INCIDENTS #641: prefixed duals and one-letter prefixes glued to Latin are blocked', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(codes('أقام الاتحاد تسجيلا لحلقتين متتاليتين.').includes('dual_noun'));
  assert.ok(codes('وفاز بلقبين في ليلة واحدة.').includes('dual_noun'));
  assert.ok(!codes('أقام الاتحاد تسجيلا لحلقات متتالية.').includes('dual_noun'));
  assert.ok(codes('قراري في قمة مسيرتي بWWE كان صعبا.').includes('glued_latin_arabic'));
  assert.ok(!codes('قراري في قمة مسيرتي في WWE كان صعبا.').includes('glued_latin_arabic'));
  assert.ok(!codes('تنافس بين AEW وWWE وTNA في السوق.').includes('glued_latin_arabic'), '«وWWE» (و العطف) سليمة');
  assert.match(applyCorrections('نزال هذا الجمعة'), /هذه الجمعة/);
});

// INCIDENTS #650: «ما أحببناها» (الموصولة مذكر) in a "three things we loved" review.
test('INCIDENTS #650: «ما أحببناه / ما كرهناه» agreement is corrected', () => {
  assert.equal(applyCorrections('**ما أحببناها**'), '**ما أحببناه**');
  assert.equal(applyCorrections('**ما كرهناها**'), '**ما كرهناه**');
  assert.equal(applyCorrections('ثلاثة أمور أحببناها'), 'ثلاثة أمور أحببناها');
});

// INCIDENTS #651: «ستانكس», «فرق سداسي وثمانية», «الاتحادات والتعليقات» and «Will OSDAY» reached the site.
test('INCIDENTS #651: corrections fix Stacks, eight-man tag and الاتهامات; English fixes Ospreay', async () => {
  assert.equal(applyCorrections('كان ستانكس يشارك'), 'كان ستاكس يشارك');
  assert.equal(applyCorrections('في نزال فرق سداسي وثمانية إلى جانب'), 'في نزال فرق من ثمانية مصارعين إلى جانب');
  assert.equal(applyCorrections('على الاتحادات والتعليقات التي'), 'على الاتهامات والتعليقات التي');
  const { fixEnglishNames } = await import('../scripts/english-edition.ts');
  assert.equal(fixEnglishNames('defends against Will OSDAY'), 'defends against Will Ospreay');
});

// INCIDENTS #656: «واغنر/فاغنر» in one story, «تتوسط دعوى», «نيل لوكاس», «بطل AEW العالمية».
test('INCIDENTS #656: corrections fix Wagner, lawsuit phrase, Noel Lucas and champion gender', () => {
  assert.equal(applyCorrections('إل هيخو دي الدكتور واغنر جونيور'), 'إل هيخو دي الدكتور فاغنر جونيور');
  assert.equal(applyCorrections('فريق واجنر برذرز'), 'فريق فاغنر برذرز');
  assert.equal(applyCorrections('الواقعة التي تتوسط دعوى قضائية'), 'الواقعة التي تدور حولها دعوى قضائية');
  assert.equal(applyCorrections('الحارس نيل لوكاس'), 'الحارس نويل لوكاس');
  assert.equal(applyCorrections('كوني بطل AEW العالمية مسؤولية'), 'كوني بطل AEW العالمي مسؤولية');
  assert.equal(applyCorrections('بطل AEW العالمية للفرق'), 'بطل AEW العالمية للفرق');
});

test('INCIDENTS #660: «الدرجتين» is a dual noun and is blocked', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(codes('أصيبت بحروق من الدرجتين الثانية والثالثة.').includes('dual_noun'));
  assert.ok(!codes('أصيبت بحروق من الدرجة الثانية والثالثة.').includes('dual_noun'));
});

// INCIDENTS #671: «بطولة WWE للإخفاء والسيطرة للسيدات» (Women's Intercontinental), «أول أندرسون», «ودويلي», «سسترز».
test('Women\'s Intercontinental, Ole Anderson, Doyle and Sisters of Sin spellings are corrected', () => {
  assert.match(applyCorrections('دافعت بطلة WWE للإخفاء والسيطرة للسيدات راكيل رودريغيز'), /للقارات للسيدات/);
  assert.match(applyCorrections('بتولي أول أندرسون مهام الحجز'), /أولي أندرسون/);
  assert.match(applyCorrections('وسبق لواردلو ودويلي أن تعاونا'), /ودويل /);
  assert.match(applyCorrections('فريق سسترز أوف سين'), /سيسترز أوف سين/);
});

// INCIDENTS #680: «ترقب جماهيريدائم» (two words run together) was published.
test('glued_arabic_words blocks two Arabic words run together', () => {
  assert.ok(BLOCKING_QA_CODES.includes('glued_arabic_words'));
  const issues = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'وسط ترقب جماهيريدائم ' + 'كلام '.repeat(80));
  assert.ok(issues.some(i => i.code === 'glued_arabic_words'));
  const ok = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'وسط ترقب جماهيري دائم ' + 'كلام '.repeat(80));
  assert.ok(!ok.some(i => i.code === 'glued_arabic_words'));
});

// INCIDENTS #687: «تبرانس ساوث ورايتسلينغ» — Wrestling spelled in Arabic letters inside a promotion name.
test('arabic_wrestling_name blocks Wrestling written in Arabic letters', () => {
  assert.ok(BLOCKING_QA_CODES.includes('arabic_wrestling_name'));
  const t = 'عنوان تجريبي طويل بما يكفي للفحص هنا';
  assert.ok(checkArticle(t, 'شارك في اتحادات مثل تبرانس ساوث ورايتسلينغ ' + 'كلام '.repeat(80)).some(i => i.code === 'arabic_wrestling_name'));
  assert.ok(checkArticle(t, 'في اتحاد برو ريسلينغ إيف ' + 'كلام '.repeat(80)).some(i => i.code === 'arabic_wrestling_name'));
  assert.ok(!checkArticle(t, 'في اتحاد Pro Wrestling EVE ' + 'كلام '.repeat(80)).some(i => i.code === 'arabic_wrestling_name'));
  assert.match(applyCorrections('في اتحاد برو ريسلينغ إيف'), /Pro Wrestling EVE/);
});

test("fightful rewrite prompt keeps the 'recently is not last' fidelity rule", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../scripts/fightful-watcher.ts", import.meta.url), "utf8");
  assert.match(src, /لا تحوّل «مؤخرا\/حديثا» \(recently\) إلى «آخر\/أول»/);
});

test("rewriteWithGemini rules keep headlines clean and translate «core» as trunk muscles (INCIDENTS #707)", () => {
  const src = fs.readFileSync("scripts/fightful-watcher.ts", "utf-8");
  assert.ok(src.includes("العنوان نظيف ومحترم") && src.includes("عضلات الجذع"));
});

test("preposition glued to an opening quote is blocked (ب\"الصدمة\")", () => {
  const t = 'عنوان تجريبي طويل بما يكفي للفحص هنا';
  assert.ok(checkArticle(t, 'كان سيشعر ب"الصدمة" ' + 'كلام '.repeat(80)).some(i => i.code === 'glued_prefix_quote'));
  assert.ok(BLOCKING_QA_CODES.includes('glued_prefix_quote'));
  assert.ok(!checkArticle(t, 'كان سيشعر بالصدمة وقال "الصدمة" ' + 'كلام '.repeat(80)).some(i => i.code === 'glued_prefix_quote'));
});

test('corrections write the Wagner Brothers team name in Arabic (INCIDENTS #727)', () => {
  assert.match(applyCorrections('نزالا آخر بين فريق Wagner Brothers وفريق بيرثرايت'), /بين فريق الإخوة فاغنر وفريق/);
  assert.match(applyCorrections('ضد Wagner Brothers'), /ضد فريق الإخوة فاغنر/);
});

// INCIDENTS #740: «العداوة المستمرة بينهمامستمرة بينهم» (a dual pronoun glued to the next word) went live in the Naraku story
test('glued_arabic_words blocks a dual pronoun glued to the next word', () => {
  const issues = checkArticle('عنوان', 'في ظل العداوة المستمرة بينهمامستمرة بينهم في عرض WWE NXT.');
  assert.ok(issues.some(i => i.code === 'glued_arabic_words'));
  assert.ok(!checkArticle('عنوان', 'في ظل العداوة المستمرة بينهما في عرض WWE NXT.').some(i => i.code === 'glued_arabic_words'));
});

// INCIDENTS #755: «صعودهما» / «منهما» (dual pronoun) reached a story.
test('INCIDENTS #755: dual «هما» pronouns on prepositions are blocked', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(codes('وعند صعودهما الطائرة تفاجأ الطاقم').includes('dual_form'));
  assert.ok(codes('فمر بالقرب منهما وسأله').includes('dual_form'));
  assert.ok(!codes('وعند صعودهم الطائرة تفاجأ الطاقم').includes('dual_form'));
});

// INCIDENTS #760: «انضما» / «اشتهرا» (dual verbs) reached the site in the New Level contracts story.
test('INCIDENTS #760: «انضما» and «اشتهرا» are blocked as dual verbs', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(codes('وكان كريد وكينغستون قد انضما إلى AEW في العرض').includes('dual_form'));
  assert.ok(codes('حيث اشتهرا سابقا باسم آخر').includes('dual_form'));
  assert.ok(!codes('انضموا إلى AEW في العرض').includes('dual_form'));
});

// INCIDENTS #761: «تمكن ديفيس ودويل من الفوز على ذا يانغ باكس» then «الفائز: ذا يانغ باكس»
test('winner line contradicting the sentence above it is blocked, and no published story has it', () => {
  const bad = 'تمكن مارك ديفيس وجيك دويل من الفوز على فريق ذا يانغ باكس.\n\n🏆 **الفائز:** ذا يانغ باكس\n';
  assert.ok(checkArticle('عنوان', bad).some((i) => i.code === 'winner_mismatch'));
  const ok = 'تمكن فريق ذا يانغ باكس من الفوز على مارك ديفيس وجيك دويل.\n\n🏆 **الفائز:** ذا يانغ باكس\n';
  assert.ok(!checkArticle('عنوان', ok).some((i) => i.code === 'winner_mismatch'));
  assert.ok(BLOCKING_QA_CODES.includes('winner_mismatch') && RETRYABLE_QA_CODES.includes('winner_mismatch'));
  const bads: string[] = [];
  for (const f of fs.readdirSync('content/news')) {
    const t = fs.readFileSync(`content/news/${f}`, 'utf8');
    if (!t.includes('🏆')) continue;
    if (checkArticle('', t.replace(/^---[\s\S]*?\n---\n/, '')).some((i) => i.code === 'winner_mismatch')) bads.push(f);
  }
  assert.deepEqual(bads, []);
});

// INCIDENTS #770: «مارفيل» next to «مارفل» in the same story.
test('«مارفيل» is corrected to «مارفل»', () => {
  assert.equal(applyCorrections('شخصيات مارفيل الخارقة'), 'شخصيات مارفل الخارقة');
});

// INCIDENTS #771: typos Gemini wrote in three stories.
test('typos «احترافاريته» «مشوافه» «مستلها» are corrected', () => {
  assert.equal(applyCorrections('احترافاريته العالية'), 'احترافيته العالية');
  assert.equal(applyCorrections('خلال مشوافه'), 'خلال مشواره');
  assert.equal(applyCorrections('مستلها رؤيته'), 'مستمدا رؤيته');
});

// INCIDENTS #775: the old replacement repeated «مسيرته» twice in one sentence.
test('«بعد تحويل مسارها بالكامل» is corrected without repeating «مسيرته»', () => {
  const out = applyCorrections('فترة مميزة في مسيرته بعد تحويل مسارها بالكامل');
  assert.equal(out, 'فترة مميزة في مسيرته بعد تحول كبير في مسيرته');
  assert.ok(!out.includes('تغيير مسيرته بالكامل'));
});

// INCIDENTS #776: hamza missing in «الإمارات», «أدلى بالدور», «لتماثل», «كما ما زال».
test('INCIDENTS #776 wording fixes are corrected', () => {
  assert.equal(applyCorrections('في أبوظبي بالامارات'), 'في أبوظبي بالإمارات');
  assert.equal(applyCorrections('الذي أدلى بالدور سابقا'), 'الذي أدى الدور سابقا');
  assert.equal(applyCorrections('عاد لتماثل الشفاء'), 'عاد ليتماثل للشفاء');
  assert.equal(applyCorrections('كما ما زال النجم'), 'كما لا يزال النجم');
});

test('Elly Finch is never written as «إيه جيه لي فينش»', () => {
  assert.equal(applyCorrections('إيه جيه لي فينش'), 'إيلي فينش');
});

// INCIDENTS #779: «flying arm drag» was translated to a meaningless phrase.
test('«حركة رمزية هوائية» is corrected to the move name', () => {
  assert.equal(applyCorrections('لحركة رمزية هوائية أثناء التدريبات'), 'لحركة فلاينج آرم دراج أثناء التدريبات');
});

// INCIDENTS #790: «أعلن توني خان رسمي عن» — «رسميا» without its alif (450 stories were damaged by an auto-learned rule).
test('adverb_without_alef blocks «رسمي» used as an adverb', () => {
  assert.ok(BLOCKING_QA_CODES.includes('adverb_without_alef'));
  const pad = ' كلام'.repeat(80);
  for (const bad of ['أعلن توني خان رسمي عن مواجهة جديدة', 'وقع المصارع عقدا رسمي مع الاتحاد', 'تقدم اتحاد WWE بطلب رسمي']) {
    const hit = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', bad + pad).some(i => i.code === 'adverb_without_alef');
    assert.equal(hit, !bad.includes('بطلب'), bad);
  }
  const ok = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'أعلن توني خان رسميا عن مواجهة، وصدر بيان رسمي عن الاتحاد، وإعلان رسمي عن الموعد' + pad);
  assert.ok(!ok.some(i => i.code === 'adverb_without_alef'));
});

// INCIDENTS #791: «منطكيا» and «صوره جديدة» slipped into two stories.
test('spelling slips «منطكيا» and «صوره جديدة» are corrected', () => {
  assert.equal(applyCorrections('يبدو الأمر منطكيا جدا'), 'يبدو الأمر منطقيا جدا');
  assert.equal(applyCorrections('نشرت صوره جديدة اليوم'), 'نشرت صورة جديدة اليوم');
});

// INCIDENTS #796: dual verbs «اشتكيا» / «لم يكونا» and the glued typo «تواجدعما» reached the site (Hardy Boyz story).
test('INCIDENTS #796: «اشتكيا / يكونا» are blocked as dual verbs and «تواجدعما» is corrected', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(codes('مات وجيف اشتكيا سرا من المعاملة').includes('dual_form'));
  assert.ok(codes('فريق لم يكونا سعداء بالتعامل').includes('dual_form'));
  assert.ok(!codes('مات وجيف اشتكوا سرا ولم يكونوا سعداء').includes('dual_form'));
  assert.match(applyCorrections('خلال فترة تواجدعما في الاتحاد'), /تواجدهم/);
});

// INCIDENTS #799: grammar slips reached stories (missing «في», «أخير» for «أخيرا», masculine «اللدود» for a woman, plural verb «لم يكونوا يسمح»).
test('INCIDENTS #799: grammar slips are corrected automatically', () => {
  assert.equal(applyCorrections('في عرض أقيم صالة FLEX'), 'في عرض أقيم في صالة FLEX');
  assert.equal(applyCorrections('لتسوية خلافاتهم أخير في الحلبة'), 'لتسوية خلافاتهم أخيرا في الحلبة');
  assert.equal(applyCorrections('ضد منافستها اللدود بليك'), 'ضد منافستها اللدودة بليك');
  assert.equal(applyCorrections('لم يكونوا يسمح لهم بالدخول'), 'لم يكن يسمح لهم بالدخول');
});

// INCIDENTS #803: «ميتشين وبي فاب تعلقان على تتويجهم» — a present-tense dual verb in a title slipped past dual_form.
test('present-tense dual verbs like «تعلقان / تتحدثان / تعبران» are blocked', () => {
  const body = 'نص طويل بما يكفي للفحص '.repeat(20);
  for (const w of ['تعلقان', 'تتحدثان', 'تعبران', 'يعلقان', 'تشكران', 'تحتفلان']) {
    assert.ok(checkArticle(`ميتشين وبي فاب ${w} على الفوز بلقب الفرق`, body, []).some(i => i.code === 'dual_form'), w);
  }
});

test('a stray ta marbuta after «ي» («احترافيتة») is a blocking broken_word', async () => {
  const { checkArticle } = await import('../scripts/news-qa.ts');
  const body = 'تحدث المصارع عن خلافه، مؤكدا أنه يحافظ على احترافيتة داخل الحلبة لتقديم عروض مميزة للجماهير في كل مرة يدخل فيها الحلبة ويواجه خصومه بشكل مباشر أمام الجميع.';
  assert.ok(checkArticle('عنوان واضح عن الخبر', body).some((i: any) => i.code === 'broken_word'));
  assert.ok(!checkArticle('عنوان واضح عن الخبر', body.replace('احترافيتة', 'احترافيته')).some((i: any) => /يتة/.test(i.message || '')));
});

test('«مميتة» is a real word, not a broken «…يتة» (INCIDENTS #817)', async () => {
  const { checkArticle } = await import('../scripts/news-qa.ts');
  const body = 'اطمأن المصارع على حالته بعد الفحوصات الطبية، حيث أخبره الطبيب أن حالته غير مميتة وأن نتائج فحوصاته جيدة للغاية، مؤكدا له سلامة قلبه وقدرته على العودة قريبا إلى الحلبة.';
  assert.ok(!checkArticle('عنوان واضح عن الخبر', body).some((i: any) => i.code === 'broken_word'));
});

// INCIDENTS #815: duals that slipped through — «ابنيه»، «شقيقيه»، «اتحادا WWE وAEW»، «لقبي بطولة»، «مواجهتي بطولة».
test('INCIDENTS #815: dual nouns with pronouns, before Latin names, and in construct state are blocked', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' ' + 'كلام '.repeat(80)).map((i) => i.code);
  assert.ok(codes('بدأ غان رحلته بمرافقة ابنيه أوستن وكولتن.').includes('dual_noun'));
  assert.ok(codes('سوبيرانو جونيور وشقيقيه أنخيل دي أورو.').includes('dual_noun'));
  assert.ok(codes('يستعد اتحادا WWE وAEW لخوض مواجهة.').includes('dual_noun'));
  assert.ok(codes('أعلنت UFC عن مواجهتي بطولة ضمن العرض.').includes('dual_noun'));
  assert.ok(codes('لتوحيد لقبي بطولة NXT وبطولة السرعة.').includes('dual_noun'));
  assert.ok(!codes('يستعد كل من اتحاد WWE واتحاد AEW لخوض مواجهة، وتحدث عن أبنائه واتحادات أخرى.').includes('dual_noun'));
});

// INCIDENTS #815: «ذا أكلايمد / ذا أكليمد» → one spelling, «ذا أكليميد».
test('INCIDENTS #815: The Acclaimed has one Arabic spelling', () => {
  for (const w of ['ذا أكلايمد', 'ذا أكليمد']) assert.ok(applyCorrections(`فريق ${w} في AEW`).includes('ذا أكليميد'), w);
});

test('one_of_two: «أحدهم … والآخر» عن اتنين بيتمنع (INCIDENTS #816)', () => {
  const t = 'عنوان تجريبي طويل بما يكفي للفحص هنا';
  const pad = ' كلام'.repeat(80);
  assert.ok(checkArticle(t, 'كان عنده عقدين مع الاتحاد، أحدهم كمصارع والآخر للعمل خلف الكواليس.' + pad).some((i) => i.code === 'one_of_two'));
  assert.ok(!checkArticle(t, 'كان عنده عقدين مع الاتحاد، واحد كمصارع وواحد للعمل خلف الكواليس.' + pad).some((i) => i.code === 'one_of_two'));
});

// INCIDENTS #819: «ومرافقتها كايل ayla Kassidy» — a name broken into Arabic + lowercase Latin reached the site.
test('INCIDENTS #819: a lowercase Latin fragment inside an Arabic name is blocked', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(BLOCKING_QA_CODES.includes('lowercase_latin_fragment'));
  assert.ok(codes('يدافع البطل ومرافقتها كايل ayla Kassidy ضد جيك.').includes('lowercase_latin_fragment'));
  assert.ok(!codes('يدافع البطل ومرافقته كايلا كاسيدي ضد جيك.').includes('lowercase_latin_fragment'));
  assert.ok(!codes('واجه البطل Kayla Kassidy في النزال.').includes('lowercase_latin_fragment'));
});

// INCIDENTS #820: «Los بيروس ديل مال» — Spanish article in English glued to an Arabic name.
test('spanish_article_mixed blocks Los/La/El before an Arabic name', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(BLOCKING_QA_CODES.includes('spanish_article_mixed'));
  assert.ok(codes('دافع فريق Los بيروس ديل مال عن اللقب.').includes('spanish_article_mixed'));
  assert.ok(!codes('دافع فريق لوس بيروس ديل مال عن اللقب ضد La Parka.').includes('spanish_article_mixed'));
});

test('orphan_in_favor: «لصالح ضد» blocks, «لصالحه ضد» does not', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(BLOCKING_QA_CODES.includes('orphan_in_favor'));
  assert.ok(codes('تمكن نيون من حسم النزال الخاطف لصالح ضد منافسه فوجاز.').includes('orphan_in_favor'));
  assert.ok(!codes('نجح في حسم الانتصار لصالحه ضد كيو تي مارشال.').includes('orphan_in_favor'));
});

// INCIDENTS #824: «رحلة خارجية مع WWE» (on excursion) read like a trip abroad in the Ulka Sasaki story.
test('«رحلة خارجية مع» is corrected to «فترة إعارة مع»', () => {
  assert.equal(applyCorrections('كان في رحلة خارجية مع WWE'), 'كان في فترة إعارة مع WWE');
});

test('corrections write Luis Mante as «لويس مانتي», not «إل مانتي» (INCIDENTS #826)', () => {
  assert.match(applyCorrections('توج إل مانتي ببطولة GHC الوطنية'), /توج لويس مانتي ببطولة/);
});

// INCIDENTS #828: «باع مزاد علني» (the auction sold) came from a literal «sold at auction».
test('«باع مزاد علني» is corrected to «بيع في مزاد علني»', () => {
  assert.equal(applyCorrections('باع مزاد علني الحزام'), 'بيع في مزاد علني الحزام');
});

// INCIDENTS #829: «الخاص براندي سافج» (brandy) and «عقدا قياسيا» for a record deal.
test('corrections fix «براندي سافج» and «عقدا قياسيا» (INCIDENTS #829)', () => {
  assert.equal(applyCorrections('الحزام الخاص براندي سافج'), 'الحزام الخاص بالمصارع راندي سافج');
  assert.equal(applyCorrections('رفضت عقدا قياسيا من WWE'), 'رفضت عقد تسجيل موسيقي من WWE');
});

// INCIDENTS #831: «وبضديك» (Bandido) and «للنافس» reached the site.
test('garbled Bandido / منافسة / Ben are corrected automatically (INCIDENTS #831)', () => {
  assert.match(applyCorrections('بيدج وبضديك'), /وبانديدو/);
  assert.match(applyCorrections('في عرض All Out للنافس على اللقب'), /للمنافسة على/);
  assert.match(applyCorrections('ووداعهم لبن. وأوضح'), /لبنجامين/);
});

// INCIDENTS #832: a headline ended on the cut word «وأنا لا أعل».
test('title_cut_word blocks a headline cut mid-word and passes a whole one', () => {
  const body = 'وجهت المصارعة مارينا شافير رسالة قوية إلى مرسيدس موني. '.repeat(20);
  const cut = checkArticle('مارينا شافير لمرسيدس موني: تحتاجين لاستعراض هيمنتك وأنا لا أعل', body);
  assert.ok(cut.some(i => i.code === 'title_cut_word'));
  const ok = checkArticle('مارينا شافير توجه رسالة قوية إلى مرسيدس موني بعد عرض AEW Collision', body);
  assert.ok(!ok.some(i => i.code === 'title_cut_word'));
  // a complete short word the body never uses is not a cut quote («إنه شخص سيء», «عن قرب»)
  assert.ok(!checkArticle('درو ماكنتاير يتحدث عن خلافه مع سي ام بانك في WWE: إنه شخص سيء', body).some(i => i.code === 'title_cut_word'));
  assert.ok(!checkArticle('مات هاردي: لن أنسى أبدا مشاهدة هذا النزال الكلاسيكي في عرض WWE عن قرب', body).some(i => i.code === 'title_cut_word'));
  assert.ok(BLOCKING_QA_CODES.includes('title_cut_word') && RETRYABLE_QA_CODES.includes('title_cut_word'));
});

// INCIDENTS #840: the scrubbed source name left «تقارير صحفية» twice in a sentence; an English headline lost its acronym («Wsw»).
test("scrubbed source name garbage is blocked and no published story has it (INCIDENTS #840)", async () => {
  const { checkArticle, BLOCKING_QA_CODES } = await import("../scripts/news-qa");
  assert.ok(BLOCKING_QA_CODES.includes("scrubbed_source_garbage"));
  const body = "تدخل الصحفي البارز تقارير صحفية مطلعة من تقارير صحفية و*تقارير صحفية* ليفند هذه الشائعة تماما. ".repeat(3);
  assert.ok(checkArticle("نفى شائعات استبعاد إيليا دراغونوف عن شاشات WWE", body, []).some(i => i.code === "scrubbed_source_garbage"));
  assert.ok(!checkArticle("نفى شائعات استبعاد إيليا دراغونوف عن شاشات WWE", "قال ري بيغاسوس خلال حواره مع لويس بوليدو إنه سعيد جدا بالفوز. ".repeat(4), []).some(i => i.code === "scrubbed_source_garbage"));
  assert.ok(checkArticle("عنوان عربي كامل للخبر هنا", "قال ري بيغاسوس خلال حواره مع لويس بوليدو من تقارير صحفية إنه سعيد جدا بالفوز. ".repeat(4), []).some(i => i.code === "scrubbed_source_garbage"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /تقارير\s+صحفية(?:\s+مطلعة)?\s+من\s+تقارير\s+صحفية/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("an acronym Title-Cased in an English headline is restored from the body (INCIDENTS #840)", async () => {
  const { restoreTitleAcronyms } = await import("../scripts/english-edition.ts");
  assert.equal(restoreTitleAcronyms("Buddy Matthews Misses Wsw Tour", "The WSW Megamania tour"), "Buddy Matthews Misses WSW Tour");
  assert.equal(restoreTitleAcronyms("Chad Gable Wins Raw Match", "On WWE RAW tonight"), "Chad Gable Wins Raw Match");
  assert.equal(restoreTitleAcronyms("Big Show Returns", "The Big Show returned"), "Big Show Returns");
});

test("«يذكر أن» followed by a verb before the subject is blocked (INCIDENTS #841)", () => {
  assert.ok(BLOCKING_QA_CODES.includes("verb_after_yudhkar"));
  const body = "يذكر أن توجت باكسلي وبليس ببطولة WWE للسيدات للفرق في وقت سابق من الشهر الجاري. ".repeat(4);
  assert.ok(checkArticle("باكسلي تتحدث عن مرشدتها في WWE", body, []).some(i => i.code === "verb_after_yudhkar"));
  assert.ok(!checkArticle("باكسلي تتحدث عن مرشدتها في WWE", body.replace(/توجت باكسلي وبليس/g, "باكسلي توجت مع بليس"), []).some(i => i.code === "verb_after_yudhkar"));
});

// INCIDENTS #849: second-person dual «بكما / منكما» and the dual vocative «يا طفلي الرائعين» reached a published story.
test('INCIDENTS #849: second-person dual pronouns are blocked', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(codes('وكتبت: "مرحبا بكما في العالم يا طفلي الرائعين"').includes('dual_form'));
  assert.ok(codes('تعلمت الكثير منكما معا اليوم').includes('dual_form'));
  assert.ok(!codes('وكتبت: "مرحبا بكم في العالم يا صغاري الرائعين"').includes('dual_form'));
});

// INCIDENTS #850: a feminine dual adjective («المواسم الأخيرتين») and a headline date the story never gives («WWE Royal Rumble (26 أكتوبر)»).
test('INCIDENTS #850: feminine dual adjectives and unbacked headline dates are blocked', () => {
  const pad = ' كلام'.repeat(80);
  const codes = (t: string, b: string) => checkArticle(t, b + pad).map((i) => i.code);
  assert.ok(codes('عنوان تجريبي طويل بما يكفي للفحص هنا', 'تضمن العرض المواسم الأخيرتين من الدور ربع النهائي').includes('dual_form'));
  assert.ok(!codes('عنوان تجريبي طويل بما يكفي للفحص هنا', 'تضمن العرض ختام الدور ربع النهائي').includes('dual_form'));
  assert.ok(codes('إيليا دراغونوف يتحدث عن تجاهل بروك ليسنر لهجماته (26 أكتوبر)', 'تحدث المصارع عن نزال سابق').includes('title_date_not_in_body'));
  assert.ok(!codes('نتائج عرض GCW Drive-In (25 أكتوبر 2026) فوز كافرون', 'أقام اتحاد GCW العرض يوم 25 أكتوبر في صالة').includes('title_date_not_in_body'));
  assert.ok(BLOCKING_QA_CODES.includes('title_date_not_in_body'));
});

test('a two-letter cut word blocks the story, while the real short words pass (INCIDENTS #868)', () => {
  // «وأنا متحمس جدا لر إلى أين ستصل الأمور» — «لمعرفة» came out as «لر» (live story, 27-10)
  const cut = checkArticle('سبيدبول مايك بيلي عن إيليا دراغونوف', 'قال إنه متحمس جدا لر إلى أين ستصل الأمور في الأشهر القادمة، وإن النزال كان جيدا.');
  assert.ok(cut.some(i => i.code === 'truncated_word'));
  assert.ok(BLOCKING_QA_CODES.includes('truncated_word'));
  // the short words Arabic really has with ل/ب/ك/ف in front are not touched
  const body = 'قال إنه لم يكن يتوقع ذلك، وله في المصارعة تاريخ طويل، وفي كل مرة كان يبكي بعد الخسارة، وبهذا الفوز عاد إلى القمة.';
  assert.ok(!checkArticle('مصارع يتحدث عن مسيرته', body).some(i => i.code === 'truncated_word'));
});

test('«السعى» with ى is caught and fixed, «السعي» is fine (INCIDENTS #868)', () => {
  const bad = checkArticle('سامي زين ينتقد العقلية', 'أوضح زين أن هذه العقلية قد تخلق شعورا بالتعاسة، متذكرا كيف كان مدربو NXT يكررون ضرورة السعى ليكون المصارع هو النجم التالي.');
  assert.ok(bad.some(i => i.code === 'alif_maqsura_ya' || i.code === 'known_wrong'));
  const good = checkArticle('سامي زين ينتقد العقلية', 'أوضح زين أن هذه العقلية قد تخلق شعورا بالتعاسة، متذكرا كيف كان مدربو NXT يكررون ضرورة السعي ليكون المصارع هو النجم التالي.');
  assert.ok(!good.some(i => i.code === 'alif_maqsura_ya' || i.code === 'known_wrong'));
});

test('«أغنيتين باهظتي الثمن» is a dual, «جيب كيد» for WWE ID is Gabe Sapolsky, «غضاضة» is simplified, and «the Demand» keeps its capital (INCIDENTS #883)', async () => {
  const dual = checkArticle('أورانج كاسيدي: أمتلك أغنيتين باهظتي الثمن', 'كشف كاسيدي أنه يمتلك أغنيتين باهظتي الثمن ولا يفضل أي أغنية على الأخرى.');
  assert.ok(dual.some(i => i.code === 'dual_noun'));
  assert.ok(!checkArticle('أورانج كاسيدي: أغاني دخولي باهظة الثمن', 'كشف كاسيدي أن أغاني دخوله باهظة الثمن ولا يفضل أي أغنية على الأخرى.').some(i => i.code === 'dual_noun'));
  const gabe = checkArticle('مونيكا مونرو تتحدث عن انضمامها', 'انتقلت إجراءات انضمامها بعد ذلك إلى جيب كيد، المسؤول عن برنامج WWE ID.');
  assert.ok(gabe.some(i => i.code === 'wrong_gabe'));
  assert.ok(BLOCKING_QA_CODES.includes('wrong_gabe'));
  assert.ok(!checkArticle('جيب كيد يواجه كلارك كونورز', 'يواجه جيب كيد كلارك كونورز في عرض AEW Dynamite.').some(i => i.code === 'wrong_gabe'));
  assert.equal(applyCorrections('النجوم الكبار لا يجدون غضاضة في الخسارة'), 'النجوم الكبار لا يمانعون في الخسارة');
  const { restoreTitleTheNames } = await import("../scripts/english-edition.ts");
  assert.equal(restoreTitleTheNames('Bishop Kaun Details How the Demand Got Started', 'discussed the formation of The Demand, the AEW faction'), 'Bishop Kaun Details How The Demand Got Started');
  assert.equal(restoreTitleTheNames('Star Returns After the Show Ends', 'He returned after the show ended.'), 'Star Returns After the Show Ends');
  // INCIDENTS #1162: the word before «The» in the story is an acronym or a name
  assert.equal(restoreTitleTheNames('GCW the Crossroads Results: Atticus Cogar Wins', 'Game Changer Wrestling held its GCW The Crossroads event on November 7'), 'GCW The Crossroads Results: Atticus Cogar Wins');
  assert.equal(restoreTitleTheNames('Shiloh Hill, Zilla Fatu and the Dropouts Win Main Event', 'the team of Shiloh Hill, The Dropouts (Jackson Goonrey and Tyran Tuckey)'), 'Shiloh Hill, Zilla Fatu and The Dropouts Win Main Event');
  assert.equal(restoreTitleTheNames('Star Wins the Title', 'He won. The title is his. Then the title went home.'), 'Star Wins the Title');
  assert.equal(restoreTitleTheNames('Penta Opens Up About WWE Money in the Bank Win', 'after WWE Money In The Bank 2026 he won'), 'Penta Opens Up About WWE Money in the Bank Win');
});

// INCIDENTS #898: «رسميا» without its alif after an English promotion name — «أعلن اتحاد WWE رسمي عن»,
// «أعلن اتحاد CMLL (CMLL المكسيكي) رسمي عن», «WWE تروج رسمي لمشاركة» — slipped past the check in 192 stories.
test('adverb_without_alef also catches «رسمي» after an English name or a bracket', () => {
  const pad = ' كلام'.repeat(80);
  for (const bad of ['أعلن اتحاد WWE رسمي عن نزال جديد', 'أعلن اتحاد CMLL (CMLL المكسيكي) رسمي عن جدول النزالات', 'WWE تروج رسمي لمشاركة ذا روك', 'NJPW تحدد رسمي مواعيد عرضي Wrestle Kingdom', 'أعلن اتحاد هاوس أوف غلوري (HOG) رسمي عن مواجهة']) {
    assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', bad + pad).some(i => i.code === 'adverb_without_alef'), bad);
  }
  const ok = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'أعلن اتحاد WWE رسميا عن نزال، وصدر بيان رسمي عن AEW، وحساب WWE الرسمي على إكس' + pad);
  assert.ok(!ok.some(i => i.code === 'adverb_without_alef'));
});

test('no published story writes «رسمي» as an adverb (INCIDENTS #898)', async () => {
  const fs = await import('node:fs');
  const bad: string[] = [];
  for (const f of fs.readdirSync('content/news').filter(f => f.endsWith('.md'))) {
    const t = fs.readFileSync(`content/news/${f}`, 'utf8');
    const body = t.replace(/^---\n[\s\S]*?\n---\n/, '');
    const title = (t.match(/^title:\s*(.*)$/m) || [])[1] || 'عنوان';
    // Both adverb_without_alef rules need the bare word; the full check over every story took 104 seconds.
    if (!/رسمي(?![\u0621-\u064A])/.test(`${title}\n${body}`)) continue;
    if (checkArticle(title.replace(/^["']|["']$/g, ''), body).some(i => i.code === 'adverb_without_alef')) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

test('اسم الاتحاد بحروف صغيرة (Njpw/Wwe/Aew) بيتصلح لحروف كبيرة من غير ما يلمس أسماء زي Rohan (#1015)', () => {
  assert.match(applyCorrections('المقرر لعرض Njpw Power Struggle'), /NJPW Power Struggle/);
  assert.match(applyCorrections('نجم Wwe و Aew'), /WWE و AEW/);
  assert.equal(applyCorrections('Rohan and Tnaa'), 'Rohan and Tnaa');
});

test('corrections fix the clumsy literal "could have ended in tragedy" phrase (INCIDENTS #1016)', () => {
  const out = applyCorrections('جعلته يدرك مدى خطورة الموقف ونحو أي مصير كارثي كادت الأمور أن تؤول إليه');
  assert.ok(out.includes('وكيف كادت الأمور أن تنتهي بمأساة'));
  assert.ok(!out.includes('ونحو أي مصير'));
});

test('INCIDENTS #1017: a 3+ word phrase repeated back to back is blocked', () => {
  const pad = Array.from({ length: 40 }, (_, i) => ` كلمة${'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ'[i % 28]}${'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ'[(i * 7) % 28]}ا`).join('');
  const bad = 'قال إن تلك كانت الحقبة الذهبية، وتلك كانت الحقبة الذهبية.' + pad;
  const ok = 'قال إن تلك كانت الحقبة الذهبية، ثم عادت الأمور.' + pad;
  assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', bad).some((i) => i.code === 'repeated_phrase'));
  assert.ok(!checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', ok).some((i) => i.code === 'repeated_phrase'));
});

test('corrections fix «بنفس القحدة» (INCIDENTS #1020)', () => {
  assert.equal(applyCorrections('لم ينخفض التقييم بنفس القحدة'), 'لم ينخفض التقييم بنفس الحدة');
});

test('corrections fix «عصر الأتيود» and «قمة الهرم الغذائي» (INCIDENTS #1022)', () => {
  assert.equal(applyCorrections('تقارن الفوضى بعصر الأتيود'), 'تقارن الفوضى بعصر الأتيتيود');
  assert.equal(applyCorrections('يتربع على قمة الهرم الغذائي في الاتحاد'), 'يتربع على قمة السلسلة الغذائية في الاتحاد');
});

test('corrections fix «بلاكهارت» (INCIDENTS #1024)', () => {
  assert.equal(applyCorrections('أبدت بلاكهارت حماسها'), 'أبدت بلاك هارت حماسها');
});

test('corrections unify the John Cena Classic name in Arabic (INCIDENTS #1026)', () => {
  assert.equal(applyCorrections('بطولة جون سينا Classic'), 'بطولة جون سينا الكلاسيكية');
  assert.equal(applyCorrections('بطولة جون سينا كلاسيك'), 'بطولة جون سينا الكلاسيكية');
});

test('corrections fix «الب قائلا», «الشارين», «يتعافي», «نزال التثبيت الأخير» (INCIDENTS #1027)', () => {
  assert.equal(applyCorrections('دعاه إلى الب قائلا'), 'دعاه إلى البار قائلا');
  assert.equal(applyCorrections('ليس من الشارين'), 'ليس من الشاربين');
  assert.equal(applyCorrections('فلير يتعافي حاليا'), 'فلير يتعافى حاليا');
  assert.equal(applyCorrections('نزال التثبيت الأخير'), 'نزال الرجل الأخير الصامد');
  assert.equal(applyCorrections('مواجهة ريويس كيز'), 'مواجهة رويس كيز');
});

test('corrections fix «تتشارلي», «خططير», «تجعلني شعرت» (INCIDENTS #1047)', () => {
  assert.equal(applyCorrections('هزيمة تتشارلي ديمبسي'), 'هزيمة تشارلي ديمبسي');
  assert.equal(applyCorrections('ضمن خططير'), 'ضمن خططي');
  assert.equal(applyCorrections('تجعلني شعرت وكأنني أستطيع'), 'تجعلني أشعر وكأنني أستطيع');
});

test('corrections fix «روبارتس», «انساني» (INCIDENTS #1049)', () => {
  assert.equal(applyCorrections('كشف روبارتس عن حالته'), 'كشف روبرتس عن حالته');
  assert.equal(applyCorrections('موقف انساني'), 'موقف إنساني');
});

test('corrections unify Brooks Jensen spelling (INCIDENTS #1050)', () => {
  assert.equal(applyCorrections('ضد بروكس جنسن'), 'ضد بروكس جينسن');
  assert.equal(applyCorrections('هروب بروكس جينسين'), 'هروب بروكس جينسن');
});

test('corrections fix garbled dark-match / WWE I.D. / indestructible phrases (INCIDENTS #1051)', () => {
  assert.equal(applyCorrections('سبق له خوض نزال غير مذاع ونزال آخر'), 'سبق له خوض نزالات غير مذاعة');
  assert.equal(applyCorrections('ضمن صفقته مع برنامج تطوير WWE'), 'ضمن صفقته مع برنامج WWE I.D.');
  assert.equal(applyCorrections('فلير وظيفته الدائمة البقاء'), 'فلير لا يقهر');
});

test('corrections fix «ريف بريطانيا» (RevPro) (INCIDENTS #1052)', () => {
  assert.equal(applyCorrections('وفازت ببطولة ريف بريطانيا للسيدات بلا منازع'), 'وفازت ببطولة RevPro البريطانية للسيدات بلا منازع');
});

test('corrections fix Tragos spelling and alumni section (INCIDENTS #1053)', () => {
  assert.equal(applyCorrections('حفل غيورغ تراغوس ولوي ثيز'), 'حفل جورج تراغوس ولوي ثيز');
  assert.equal(applyCorrections('انتقل إلى قسم نجوم الكبار السابقين'), 'انتقل إلى قسم المصارعين السابقين');
});

test('INCIDENTS #1054: cut word «القم» and missing waw between ROH names are corrected', () => {
  assert.match(applyCorrections('تصدر القم مقطع توجيه'), /تصدر القائمة مقطع/);
  assert.match(applyCorrections('(توني نيزي آريا ديفاري)'), /توني نيزي وآريا ديفاري/);
});

test('INCIDENTS #1055: Lance Russell spelling', () => {
  assert.equal(applyCorrections('جائزة لانس رسيل'), 'جائزة لانس راسل');
});

// INCIDENTS #1058: Gemini wrote «ال Hall of Famer» / «ال G1» (the article split from the English name).
test('«ال » before an English name gets its tatweel', () => {
  assert.equal(applyCorrections('أشاد ال Hall of Famer ميك فولي'), 'أشاد الـHall of Famer ميك فولي');
  assert.equal(applyCorrections('بعد ختام ال G1 المثير'), 'بعد ختام الـG1 المثير');
  assert.equal(applyCorrections('الذكرى ال 14'), 'الذكرى الـ14');
  assert.equal(applyCorrections('أشاد الـHall of Famer'), 'أشاد الـHall of Famer');
});

// INCIDENTS #1059: Villano was written «فييانو» instead of «فيلانو».
test('Villano is spelled فيلانو automatically', () => {
  assert.equal(applyCorrections('فاز فييانو الثالث جونيور على أتلانتيس'), 'فاز فيلانو الثالث جونيور على أتلانتيس');
  for (const f of fs.readdirSync('content/news')) {
    const body = fs.readFileSync('content/news/' + f, 'utf8').split('\n').filter(l => !l.startsWith('permalink:')).join('\n');
    assert.ok(!body.includes('فييانو'), f);
  }
});

// INCIDENTS #1060: «واسرار» without hamza.
test('«واسرار» gets its hamza', () => {
  assert.equal(applyCorrections('وفهمه لتفاصيل الكواليس واسرار الحلبة'), 'وفهمه لتفاصيل الكواليس وأسرار الحلبة');
  for (const f of fs.readdirSync('content/news')) {
    assert.ok(!fs.readFileSync('content/news/' + f, 'utf8').includes('واسرار'), f);
  }
});

// INCIDENTS #1061: «الععرض»، «المعليقين»، «للوزن الثقيل للوزن الثقيل» and «قضاء وقتا» reached the site.
const filler = Array.from({ length: 80 }, (_, n) => 'كلمة' + 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ'[n % 28] + 'ء'.repeat(0) + String.fromCharCode(0x0621 + (n % 26)) + String.fromCharCode(0x0621 + ((n * 7) % 26))).join(' ');
test('doubled-letter typos are corrected and a repeated two-word «ال» phrase is flagged (INCIDENTS #1061)', () => {
  assert.equal(applyCorrections('يشهد الععرض مواجهة'), 'يشهد العرض مواجهة');
  assert.equal(applyCorrections('طاولة المعليقين'), 'طاولة المعلقين');
  const issues = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'على بطولة Triple Crown للوزن الثقيل للوزن الثقيل واعتبرت ذلك تجربة ' + filler);
  assert.ok(issues.some(i => i.code === 'repeated_phrase'));
  const names = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'واجه بيشوب داير بيشوب داير في العرض ' + filler);
  assert.ok(!names.some(i => i.code === 'repeated_phrase'));
});

// INCIDENTS #1086: «جايسون سينيشن», «ببطولة WWE القارية» and «استغناء من عقده» reached the Jason Sensation and Ethan Page stories.
test('corrections fix Jason Sensation, WWE Intercontinental title and release-from-contract (INCIDENTS #1086)', () => {
  assert.equal(applyCorrections('قال جايسون سينيشن إن'), 'قال جيسون سينسيشن إن');
  assert.equal(applyCorrections('فاز ببطولة WWE القارية'), 'فاز ببطولة القارات');
  assert.equal(applyCorrections('بمجرد حصوله على استغناء من عقده مع WWE'), 'بمجرد تحرره من عقده مع WWE');
});

// INCIDENTS #1087: «تعلن رسمي توسيع»، «تأكد رسمي إقامة»، «أعلن رسمي أن» — a verb right before «رسمي» always needs «رسميا».
test('verb + «رسمي» is corrected and blocked whatever word follows', () => {
  assert.equal(applyCorrections('تأكد رسمي إقامة العرض'), 'تأكد رسميا إقامة العرض');
  assert.equal(applyCorrections('وأعلن رسمي أن اللقاء تأجل'), 'وأعلن رسميا أن اللقاء تأجل');
  assert.equal(applyCorrections('تأكد رسميا إقامة العرض'), 'تأكد رسميا إقامة العرض');
  const pad = ' كلام'.repeat(80);
  for (const bad of ['تعلن رسمي توسيع جولتها', 'أصبح رسمي أول بطل', 'يعلن WWE رسمي عودته']) {
    assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', bad + pad).some(i => i.code === 'adverb_without_alef'), bad);
  }
  const ok = checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'أكد مصدر رسمي أن العرض سيقام، وكشف الحساب الرسمي عن اللقاء' + pad);
  assert.ok(!ok.some(i => i.code === 'adverb_without_alef'));
});

// INCIDENTS #1089: «وهو حلا محلهم فريق أوسي أوبن» and «قبل أن يوقعا عقودا» (dual verbs) reached the Gabe Kidd story.
test('dual verbs «حلا محل / يوقعا عقودا» are blocked (INCIDENTS #1089)', () => {
  const pad = ' كلام'.repeat(80);
  for (const bad of ['كوفلين وهو حلا محلهم في البطولة', 'قبل أن يوقعا عقودا مع الاتحاد']) {
    assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', bad + pad).some(i => i.code === 'dual_form'), bad);
  }
});

// INCIDENTS #1090: «سيبدأ عرض عروض AEW» and «بطولة Bare Knuckle Fighting Championships» / «بطولة WWE Intercontinental» reached stories.
test('«عرض عروض» is corrected and blocked; promotions are not «بطولة» (INCIDENTS #1090)', () => {
  const pad = ' كلام'.repeat(80);
  assert.equal(applyCorrections('سيبدأ عرض عروض AEW Dynamite'), 'سيبدأ بث عروض AEW Dynamite');
  assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', 'لعرض عروض Fusion كل خميس' + pad).some(i => i.code === 'doubled_show_word'));
  assert.equal(applyCorrections('حصة في بطولة Bare Knuckle Fighting Championships'), 'حصة في اتحاد Bare Knuckle Fighting Championships');
  assert.equal(applyCorrections('الفوز ببطولة WWE Intercontinental'), 'الفوز ببطولة القارات');
});

test('Arabic name glued to English possessive is blocked; «الكعبرة» is simplified (INCIDENTS #1091)', () => {
  const pad = ' كلام'.repeat(80);
  assert.ok(checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', "في عرض جوش بارنيت's Bloodsport X" + pad).some(i => i.code === 'arabic_possessive_s'));
  assert.ok(!checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', "في عرض Josh Barnett's Bloodsport X" + pad).some(i => i.code === 'arabic_possessive_s'));
  assert.equal(applyCorrections('كسر في عظمة الكعبرة'), 'كسر في عظمة الساعد');
});

test('unbalanced quotes and «يذكر أن» + verb-first are blocked (INCIDENTS #1092)', () => {
  const pad = ' كلام كافي لتمرير فحص الطول '.repeat(12);
  const t = 'عنوان تجريبي طويل بما يكفي للفحص هنا';
  assert.ok(checkArticle(t, 'قال: "شكرا لكم. أنا مجرد مصارع «بسيط».' + pad).some(i => i.code === 'unbalanced_quotes'));
  assert.ok(checkArticle(t, '> «مستحيل. مستحيل.» لسبب واحد."' + pad).some(i => i.code === 'unbalanced_quotes'));
  assert.ok(!checkArticle(t, 'قال: «شكرا لكم» وكتب "نعم" أيضا.' + pad).some(i => i.code === 'unbalanced_quotes'));
  assert.ok(checkArticle(t, 'يذكر أن أصبح إيكاروس وترافيس مصارعين أحرارا.' + pad).some(i => i.code === 'verb_after_yudhkar'));
  assert.ok(!checkArticle(t, 'يذكر أن إيكاروس أصبح مصارعا حرا.' + pad).some(i => i.code === 'verb_after_yudhkar'));
});

test('«نزال فرق بث» (broken phrase) is corrected (INCIDENTS #1096)', () => {
  assert.equal(applyCorrections('شارك في نزال فرق بث في عرض TNA'), 'شارك في نزال فرق أذيع في عرض TNA');
});

test('«فينس وداش» is corrected to «فينسنت وداتش» (INCIDENTS #1097)', () => {
  assert.equal(applyCorrections('حاول فينس وداش تتويجها'), 'حاول فينسنت وداتش تتويجها');
});

test('«داريا راي» is corrected to the glossary spelling «داريا ري» (INCIDENTS #1098)', () => {
  assert.equal(applyCorrections('أول نزال لداريا راي'), 'أول نزال لداريا ري'.replace('لداريا','لداريا'));
});

// INCIDENTS #1099
test('«ينوي انطلاق» and «لاحظت هدسون ملاحظة» are corrected', () => {
  assert.match(applyCorrections('كان الاتحاد ينوي انطلاق البطولة'), /ينوي بدء البطولة/);
  assert.match(applyCorrections('ثم لاحظت هدسون ملاحظة بجانبها'), /لاحظت هدسون ورقة/);
});

// INCIDENTS #1100: «حركة صدمة البدن» (body slam) and «بطل NXT للقسم الشمالي» reached the site.
test('body slam and North American are corrected (INCIDENTS #1100)', () => {
  assert.match(applyCorrections('نفذت حركة صدمة البدن على ليون'), /رمية بودي سلام/);
  assert.match(applyCorrections('بطل NXT للقسم الشمالي السابق'), /بطل NXT لأمريكا الشمالية/);
});

test('«النزال الافتتاحي، يشهد العرض النزال الافتتاحي لـ…» repetition is corrected (INCIDENTS #1102)', () => {
  assert.equal(applyCorrections('في النزال الافتتاحي، يشهد العرض النزال الافتتاحي لمصارع الهواة شيون'), 'في النزال الافتتاحي، يخوض مصارع الهواة شيون');
});

test('«ابنها البغيض» / «مجهوما» / «أنه شعور بالقلق» / «مكالمة التسريحة» are corrected (INCIDENTS #1104)', () => {
  assert.equal(applyCorrections('بعد تعرض ابنها البغيض لإساءة'), 'بعد تعرض ابنها لإساءة');
  assert.equal(applyCorrections('نشر حسابا مجهوما تعليقات'), 'نشر حسابا مجهولا تعليقات');
  assert.equal(applyCorrections('مشيرا إلى أنه شعور بالقلق'), 'مشيرا إلى أنه شعر بالقلق');
  assert.equal(applyCorrections('تلقى مكالمة التسريحة'), 'تلقى مكالمة التسريح');
});

test('«ابدى» / «المرسعة» / «في ربكة» are corrected (INCIDENTS #1105)', () => {
  assert.equal(applyCorrections('ابدى الأسطورة صدمته'), 'أبدى الأسطورة صدمته');
  assert.equal(applyCorrections('تسبب في ربكة للخطط المرسعة'), 'تسبب في ارتباك للخطط المرسومة');
});

test('«ري هيخو ديل فيكينغو» (wrong wrestler) becomes «ري هوروس» (INCIDENTS #1105)', () => {
  assert.equal(applyCorrections('عودة ري هيخو ديل فيكينغو إلى TNA'), 'عودة ري هوروس إلى TNA');
});

// INCIDENTS #1106: «يستعد اتحاد NJPW انطلاق بطولة» (missing ل)
test('«يستعد … انطلاق» gets its ل (INCIDENTS #1106)', () => {
  assert.match(applyCorrections('يستعد اتحاد NJPW انطلاق بطولة وورلد تاج ليج'), /يستعد اتحاد NJPW لانطلاق بطولة/);
  assert.doesNotMatch(applyCorrections('بعد انطلاق البطولة يستعد الجميع'), /لانطلاق/);
});

test('correction fixes «تم تحذير بطل العالم» calque (Cookie Monster story)', () => {
  assert.equal(applyCorrections('حيث تم تحذير بطل العالم 17 مرة'), 'حيث وجه الحساب تحذيرا لبطل العالم 17 مرة');
});

// INCIDENTS #1110: «الفوز بالثلاثة» (pinfall) and «بيدج» for Ethan Page («بايج») in the Chad Gable story.
test('«الفوز بالثلاثة» and «بيدج» after إيثان بايج block', () => {
  const pad = ' كلام عادي كثير '.repeat(40);
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + pad).map((i) => i.code);
  assert.ok(BLOCKING_QA_CODES.includes('inconsistent_name'));
  assert.ok(codes('نفذ الحركة ليحقق الفوز بالثلاثة ويغادر.').includes('broken_word'));
  assert.ok(!codes('نفذ الحركة ليحقق الفوز بالتثبيت ويغادر.').includes('broken_word'));
  assert.ok(codes('خسر أمام إيثان بايج، بينما تمكن بيدج من النجاة.').includes('inconsistent_name'));
  assert.ok(!codes('خسر أمام إيثان بايج، ثم ظهر آدم بيدج.').includes('inconsistent_name'));
});

// INCIDENTS #1110: «تمكن بايج» → «تمكن بيدج» (Adam Page) must not touch a story about Ethan Page.
test('«تمكن بايج» stays when the story is about إيثان بايج', () => {
  assert.equal(applyCorrections('خسر أمام إيثان بايج، بينما تمكن بايج من النجاة.'), 'خسر أمام إيثان بايج، بينما تمكن بايج من النجاة.');
  assert.equal(applyCorrections('بينما تمكن بايج من النجاة.'), 'بينما تمكن بيدج من النجاة.');
});

test('corrections fix «ومختتما» and «مصارعات المحترفين» (INCIDENTS #1112)', () => {
  assert.equal(applyCorrections('الإغلاق، ومختتما بالقول إن العمل مستمر'), 'الإغلاق، واختتم بالقول إن العمل مستمر');
  assert.match(applyCorrections('استهدف مصارعات المحترفين'), /المصارعات المحترفات/);
});

test('corrections fix «جايسون جوردان» and «بلاكوول» (INCIDENTS #1114)', () => {
  assert.equal(applyCorrections('مع جايسون جوردان في بلاكوول'), 'مع جيسون جوردان في بلاكبول');
});

test('corrections fix «عداوة ضد X الانتهاء بالفوز» (INCIDENTS #1115)', () => {
  assert.equal(
    applyCorrections('أن تخوض تيفاني ستراتون عداوة ضد تشيلسي غرين الانتهاء بالفوز عليها وانتزاع البطولة'),
    'أن تخوض تيفاني ستراتون عداوة ضد تشيلسي غرين تنتهي بفوزها عليها وانتزاع البطولة',
  );
});

test('corrections fix «قفزت عدد» and «بصفته فريقا» (INCIDENTS #1115)', () => {
  assert.equal(applyCorrections('قفزت عدد المشاهدين'), 'قفز عدد المشاهدين');
  assert.equal(applyCorrections('نزاله المفضل بصفته فريقا مع زميله'), 'نزاله المفضل ضمن فريق مع زميله');
});

test('corrections fix «ميتشين ولايني لاك» to Lainey Reid (INCIDENTS #1116)', () => {
  assert.equal(applyCorrections('تشابكت ميتشين ولايني لاك'), 'تشابكت ميتشين ولايني ريد');
});

test('corrections fix the stale Punk-vs-Owens result put as tonight\'s result (INCIDENTS #1118)', () => {
  assert.equal(
    applyCorrections('بين سي ام بانك وكيفن أوينز، حيث تمكن سي ام بانك من هزيمة أوينز في مسقط رأسه في أغسطس ليحتفظ بلقبه.'),
    'بين سي ام بانك وكيفن أوينز، وانتهى بفوز كيفن أوينز. وكان سي ام بانك قد هزم أوينز في مسقط رأسه في أغسطس وحافظ على لقبه.',
  );
});

// INCIDENTS #1164: «بون سيكورز فيلبيس أرينا» (Wellness), «مادي سين ماكسويل» and «البشر ليسوا أتقياء» for «not perfect».
test('corrections fix Wellness Arena, Madisyn Maxxwell and «not perfect» (INCIDENTS #1164)', () => {
  const out = applyCorrections('من صالة بون سيكورز فيلبيس أرينا، وتغلبت على مادي سين ماكسويل، مؤكدة أن البشر ليسوا أتقياء ولسنا أتقياء');
  assert.match(out, /بون سيكورز ويلنس أرينا/);
  assert.match(out, /ماديسون ماكسويل/);
  assert.match(out, /البشر ليسوا معصومين من الخطأ/);
  assert.doesNotMatch(out, /أتقياء|فيلبيس|مادي سين/);
  const names = JSON.parse(fs.readFileSync('scripts/wrestler-names.json', 'utf8'));
  assert.equal(names['Bon Secours Wellness Arena'], 'بون سيكورز ويلنس أرينا');
  assert.equal(names['Madisyn Maxxwell'], 'ماديسون ماكسويل');
});

// INCIDENTS #1167: «Ric Flair Set For First Wrestling Appearance Since Scary Fall» was headlined
// «ريك فلير يظهر علنا لأول مرة منذ سقوطه الخطير» — an appearance two weeks away written as done.
test('a scheduled appearance is never headlined as already done', async () => {
  const { upcomingTitleAsDone } = await import('../scripts/news-qa');
  const src = 'Ric Flair Set For First Wrestling Appearance Since Scary Fall & Hospitalization';
  assert.equal(upcomingTitleAsDone('ريك فلير يظهر علنا لأول مرة منذ سقوطه الخطير ونقله إلى المستشفى', src), 'يظهر');
  assert.equal(upcomingTitleAsDone('ريك فلير ظهر في ديترويت', src), 'ظهر');
  assert.equal(upcomingTitleAsDone('ريك فلير يستعد لأول ظهور علني منذ سقوطه الخطير ونقله إلى المستشفى', src), '');
  assert.equal(upcomingTitleAsDone('ريك فلير سيظهر علنا لأول مرة منذ سقوطه الخطير', src), '');
  // A present verb before a named show reads as coming, and a source that is not about a coming event is left alone
  assert.equal(upcomingTitleAsDone('ميكي جيمز تظهر في عرض TNA Bound for Glory', 'Mickie James To Appear At TNA Bound For Glory'), '');
  assert.equal(upcomingTitleAsDone('ريك فلير يظهر علنا لأول مرة منذ سقوطه', 'Ric Flair Appears In Public For First Time Since Fall'), '');
});

test('a prose paragraph with no full stop before the next one gets one (Hyperactive story, INCIDENTS #1216)', async () => {
  const { autoFix } = await import('../scripts/news-qa.ts');
  const t = 'وأشارت إلى أن هذا يفسر توجه أفضل المصارعين في العالم إلى اليابان للتعلم واكتساب الخبرات\n\nمن جانبها، أوضحت سافاير ريد أن العيش مختلف.';
  assert.ok(autoFix(t).includes('واكتساب الخبرات.\n\nمن جانبها'));
  // a heading or a short label line is left alone
  assert.ok(autoFix('**المواجهة الأولى**\n\nفاز كودي رودز على درو ماكنتاير بعد نزال قوي جدا.').includes('**المواجهة الأولى**\n\n'));
  assert.ok(autoFix('نتائج العرض\n\nفاز كودي رودز على درو ماكنتاير بعد نزال قوي جدا.').startsWith('نتائج العرض\n\n'));
});

// INCIDENTS #1287: «خاض مونتانا نزال بلا قوانين», «أدى إلى تفاجئ العاملين», «زيا/شيا بروكسايد», and a headline
// «قرب انتهاء عقد نجمة أخرى في اتحاد TNA» that never named Xia Brookside.
test("INCIDENTS #1287: object case after «خاض», «تفاجؤ», Xia Brookside spelling and «نجمة أخرى» headlines", () => {
  assert.equal(applyCorrections("خاض مونتانا نزال بلا قوانين ضد ديون لينوكس"), "خاض مونتانا نزالا بلا قوانين ضد ديون لينوكس");
  assert.equal(applyCorrections("سيخوض نزال ضد كودي رودس"), "سيخوض نزالا ضد كودي رودس");
  assert.equal(applyCorrections("خاض أول نزال ضد رومان رينز"), "خاض أول نزال ضد رومان رينز");
  assert.equal(applyCorrections("خاض الرباعي نزال طاولات"), "خاض الرباعي نزال طاولات");
  assert.equal(applyCorrections("أدى إلى تفاجئ العاملين"), "أدى إلى تفاجؤ العاملين");
  assert.equal(applyCorrections("قد تفاجئ الجماهير"), "قد تفاجئ الجماهير");
  assert.equal(applyCorrections("تتحدى زيا بروكسايد وشيا بروكسايد"), "تتحدى كسيا بروكسايد وكسيا بروكسايد");
  const body = "يواجه اتحاد TNA قرارات جديدة بشأن عقود بعض نجومه قبل نهاية عام 2026، وتعد كسيا بروكسايد أحدث الأسماء. ".repeat(4);
  assert.ok(checkArticle("قرب انتهاء عقد نجمة أخرى في اتحاد TNA وسط تحديات جديدة", body, []).some(i => i.code === "unnamed_person_title"));
  assert.ok(!checkArticle("قرب انتهاء عقد كسيا بروكسايد مع اتحاد TNA والاتحاد يقدم لها عرضا جديدا", body, []).some(i => i.code === "unnamed_person_title"));
  assert.ok(!checkArticle("فينس روسو يحدد شروط الانضمام إلى شركة مصارعة أخرى", body, []).some(i => i.code === "unnamed_person_title"));
});

// INCIDENTS #1289: «باكساي» (glossary: باكوساي), «حزام البطول», «وسقط بجارجانو بحركة Stunner», «اللاتي استجوبن قراره».
test("INCIDENTS #1289: Bakusai spelling, «البطول», «أسقط X بحركة» and «استجوبن»", () => {
  assert.equal(applyCorrections("هاجم فريق وار رايدرز فريق باكساي"), "هاجم فريق وار رايدرز فريق باكوساي");
  assert.equal(applyCorrections("يريد حزام البطول لنفسه"), "يريد حزام البطولة لنفسه");
  assert.equal(applyCorrections("حزام البطولة"), "حزام البطولة");
  assert.equal(applyCorrections("لكن أوينز رد وسقط بجارجانو بحركة Stunner"), "لكن أوينز رد وأسقط جارجانو بحركة Stunner");
  assert.equal(applyCorrections("سقط بقوة على الأرض"), "سقط بقوة على الأرض");
  assert.equal(applyCorrections("اللاتي استجوبن قراره"), "اللاتي سألن عن قراره");
});

test("a past dual verb before «معا» is blocked: «أن عملا معا» (Lashley/Lio Rush story, INCIDENTS #1306)", () => {
  const pad = " وأضاف المصارع أنه سعيد بما حققه خلال مسيرته الطويلة في عالم المصارعة الحرة.".repeat(4);
  const codes = (b: string) => checkArticle("عنوان تجريبي طويل بما يكفي للفحص هنا", b + pad).map((i) => i.code);
  assert.ok(codes("وسبق للاشلي وراش أن عملا معا لفترة طويلة.").includes("dual_form"));
  assert.ok(codes("حيث سافرا معا إلى جزيرة في فلوريدا.").includes("dual_form"));
  assert.ok(!codes("وسبق أن عمل لاشلي وراش معا لفترة طويلة.").includes("dual_form"));
});

// INCIDENTS #1359: «مسيرتهم تقاطعتا … دون أن يتواها» (Mr. Kennedy story) reached the site.
test('INCIDENTS #1359: «تقاطعتا» is blocked and «يتواها/يتواجها» are corrected', () => {
  const codes = (b: string) => checkArticle('عنوان تجريبي طويل بما يكفي للفحص هنا', b + ' كلام'.repeat(80)).map((i) => i.code);
  assert.ok(codes('بعد أن تقاطعتا في نزال رباعي سابق').includes('dual_form'));
  assert.ok(codes('مسيرتهما تقاطعا لفترة قصيرة').includes('dual_form'));
  assert.match(applyCorrections('دون أن يتواها بشكل كامل'), /يتواجهوا/);
  assert.match(fixSubjunctiveDuals('دون أن يتواجها داخل الحلبة'), /يتواجهوا/);
});

test('corrections fix «بسبب أسباب» and «ادعى تعرض» (INCIDENTS #1368)', () => {
  assert.equal(applyCorrections('لعدم حصولها على التصريح بسبب أسباب مرضية'), 'لعدم حصولها على التصريح لأسباب مرضية');
  assert.equal(applyCorrections('الإصابات التي ادعى تعرض لها'), 'الإصابات التي ادعى أنه تعرض لها');
  assert.equal(applyCorrections('ادعى تعرضه لارتجاج'), 'ادعى تعرضه لارتجاج');
});

// INCIDENTS #1378: «مضكدة», «نزال طاولة», «النجمات الحاليين» and a headline opening with «إخبار …».
test('corrections fix مؤكدة, نزال طاولات, الحاليات (INCIDENTS #1378)', () => {
  const out = applyCorrections('مضكدة أن النجمات الحاليين فزن في نزال طاولة');
  assert.match(out, /مؤكدة/);
  assert.match(out, /النجمات الحاليات/);
  assert.match(out, /نزال طاولات/);
});

test('a headline opening with a passive verbal noun («إخبار X بأن…») is blocked (INCIDENTS #1378)', () => {
  const body = 'كلام '.repeat(90);
  const codes = (t: string) => checkArticle(t, body).map((i) => i.code);
  assert.ok(codes('إخبار زوي سيرانو قبل أربعة عشر يوما من عرض WrestleMania 42 بأن WWE تملك خططا لعودتها').includes('title_verbal_noun_passive'));
  assert.ok(!codes('زوي سيرانو: WWE أخبرتني قبل أربعة عشر يوما من WrestleMania 42 بوجود خطط لعودتي').includes('title_verbal_noun_passive'));
  assert.ok(BLOCKING_QA_CODES.includes('title_verbal_noun_passive'));
});

// INCIDENTS #1382: CRPS as «الألم الناحي الممرض المعقد», «بطولة WWE للسيدات للولايات المتحدة», «تواجه بطلة العرض راكيل».
test('corrections fix CRPS, Women\'s US title and «بطلة العرض» for a champion (INCIDENTS #1382)', () => {
  const out = applyCorrections('تعاني من متلازمة الألم الناحي الممرض المعقد، وفازت ببطولة WWE للسيدات للولايات المتحدة، قبل أن تواجه بطلة العرض راكيل رودريغيز، وباستهداف بطل العرض توني دي أنجيلو');
  assert.match(out, /الألم الناحي المركب/);
  assert.match(out, /ببطولة الولايات المتحدة للسيدات/);
  assert.match(out, /تواجه حاملة اللقب راكيل/);
  assert.match(out, /باستهداف حامل اللقب توني/);
});

// round 2026-11-19: «steel steps» became «الدرج الإسمنتي» in the EVOLVE results.
test('corrections turn concrete steps into steel steps, not concrete floors', () => {
  const out = applyCorrections('خسر بعد أن استخدم الدرج الإسمنتي، ثم ضربه في السلالم الاسمنتية وارتطم بالأرضية الإسمنتية');
  assert.match(out, /الدرج الحديدي/);
  assert.match(out, /السلالم الحديدية/);
  assert.match(out, /بالأرضية الإسمنتية/);
});

test('scrubbed reporter: leftover surname and the outlet twice in one sentence are cleaned and blocked (INCIDENTS #1445)', async () => {
  const { sanitizeWrestlingTerms } = await import('../scripts/fightful-watcher');
  const raw = "أكد شون روس الساب خلال بث مباشر للأسئلة والأجوبة عبر Fightful أن إدارة WWE لا تحمل أوبا فيمي المسؤولية.";
  const out = sanitizeWrestlingTerms(raw);
  assert.ok(!/الساب/.test(out), out);
  assert.equal((out.match(/تقارير\s+صحفية/g) || []).length, 1, out);
  assert.ok(/أكدت تقارير صحفية/.test(out), out);
  const bad = "أكد تقارير صحفية الساب خلال بث مباشر للأسئلة والأجوبة عبر تقارير صحفية أن إدارة WWE لا تحمل أوبا فيمي المسؤولية. ".repeat(3);
  assert.ok(checkArticle("الكشف عن موقف أوبا فيمي خلف الكواليس", bad, []).some(i => i.code === "scrubbed_source_garbage"));
});

test('AAA names, «تنظمن» and present-tense «يذكر أن يعرف» (INCIDENTS #1470)', () => {
  const pad = ' كلام كافي لتمرير فحص الطول '.repeat(12);
  const t = 'عنوان تجريبي طويل بما يكفي للفحص هنا';
  assert.equal(applyCorrections('جيل كيم وأليشا إدواردز تنظمن مزادا خيريا'), 'جيل كيم وأليشا إدواردز ينظمن مزادا خيريا');
  assert.equal(applyCorrections('أمام إل ميسياس وموتش وولف'), 'أمام إل مسياس وميكا وولف');
  assert.equal(applyCorrections('هجوم من إل تيكسانو جونيور'), 'هجوم من تيكسانو جونيور');
  assert.equal(applyCorrections('هي تتضمن وتكمن وتزامن'), 'هي تتضمن وتكمن وتزامن');
  assert.ok(checkArticle(t, 'يذكر أن يعرف تيكسانو وإنفيرنا باسم فريق واحد.' + pad).some(i => i.code === 'verb_after_yudhkar'));
  assert.ok(!checkArticle(t, 'ويعرف تيكسانو وإنفيرنا معا باسم فريق واحد.' + pad).some(i => i.code === 'verb_after_yudhkar'));
});

test('title_unquoted_chant blocks «هتاف ما» when the body quotes the chant (INCIDENTS #1536)', () => {
  const body = 'أكد ستيف أوستن أن الجماهير هي المسؤولة عن نجاح هتاف "ما؟" الشهير وتحوله إلى ظاهرة جماهيرية مستمرة منذ أكثر من عشرين عاما داخل الحلبات.';
  assert.ok(checkArticle('ستون كولد ستيف أوستن ينسب الفضل للجماهير في نجاح هتاف ما', body).some(i => i.code === 'title_unquoted_chant'));
  assert.ok(!checkArticle('ستيف أوستن ينسب الفضل للجماهير في نجاح هتاف "What?" الشهير', body).some(i => i.code === 'title_unquoted_chant'));
  assert.ok(BLOCKING_QA_CODES.includes('title_unquoted_chant') && RETRYABLE_QA_CODES.includes('title_unquoted_chant'));
});

test('the «نزال … المثير» correction keeps «المثير للجدل» (controversial) intact', () => {
  const s = 'افتتحت العرض بالحديث عن نزال البطولة المثير للجدل الأسبوع الماضي، ثم تحدثت عن نزال السلالم الحماسي.';
  const out = applyCorrections(s);
  assert.ok(out.includes('نزال البطولة المثير للجدل'));
  assert.ok(!out.includes('نزال السلالم الحماسي'));
});

// INCIDENTS #1586: Jim Ross called «مذيع الحلبة» (he is a commentator) and «الموهبة السعودي».
test('corrections fix Jim Ross role and «الموهبة» agreement (INCIDENTS #1586)', () => {
  assert.equal(applyCorrections('لتكريم مذيع الحلبة المخضرم جيم روس'), 'لتكريم المعلق المخضرم جيم روس');
  assert.equal(applyCorrections('ليخوض الموهبة السعودي فهد التويجري'), 'ليخوض الموهبة السعودية فهد التويجري');
});

test('corrections fix Eli Drake, a doubled «كبير وكبير» and «اعجاب» (INCIDENTS #1602)', () => {
  const out = applyCorrections('كان يعرف باسم إيه جيه لي درايك وحظيت بدعم كبير وكبير لكن اعجابه ازداد، وتزداد أكثر وأكثر');
  assert.match(out, /إيلاي دريك/);
  assert.doesNotMatch(out, /إيه جيه لي/);
  assert.match(out, /بدعم كبير لكن/);
  assert.match(out, /لكن إعجابه/);
  assert.match(out, /أكثر وأكثر/);
  const names = JSON.parse(fs.readFileSync('scripts/wrestler-names.json', 'utf8'));
  assert.equal(names['Eli Drake'], 'إيلاي دريك');
});
