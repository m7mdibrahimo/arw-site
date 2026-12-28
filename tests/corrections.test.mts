import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// INCIDENTS #566: «موجو بروكس» / «سيكوند موسمه» (English «second» transliterated) reached a story.
test("Mojo Brookzz is in the glossary and the transliterated «second» is corrected", () => {
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Mojo Brookzz"], "موجو بروكز");
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "موجو بروكس" && c.right === "موجو بروكز"));
  assert.ok(corrections.some(c => c.wrong === "سيكوند موسمه الأخير"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /موجو بروكس|سيكوند موسم/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #581: «كايتلين» vs «كيتلين» (Kaitlyn) and a doubled «لـ لعرض» reached stories.
test("Kaitlyn spelling and the doubled «لـ» are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Kaitlyn"], "كيتلين");
  assert.equal(applyCorrections("عودة كايتلين استعدادا لـ لعرض Destination X"), "عودة كيتلين استعدادا لعرض Destination X");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /كايتلين|لـ لعرض/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad.filter(f => f.startsWith("2026101")), []);
});

test("Street Fight movie → Street Fighter in Arabic and English (INCIDENTS #589)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بطولة فيلم Street Fight الجديد"), "بطولة فيلم Street Fighter الجديد");
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("the new Street Fight movie"), "the new Street Fighter movie");
  assert.equal(fixEnglishNames("Street Fighter movie"), "Street Fighter movie");
});

test("the faction is «The 946» in English after a preposition (INCIDENTS #598)", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("rivalry between 946 and The Bloodline"), "rivalry between The 946 and The Bloodline");
  assert.equal(fixEnglishNames("Carmelo Hayes join 946"), "Carmelo Hayes join The 946");
  assert.equal(fixEnglishNames("with The 946 now"), "with The 946 now");
  const bad = fs.readdirSync("content/news-en").filter(f => /\b(joining|join|joined|joins|between|with|of|and|by|from|against) 946\b/i.test(fs.readFileSync(`content/news-en/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #599: «اربعة» (hamza dropped) and «الجمعة الخامس عشر من أكتوبر» (a Friday that is a Thursday) reached the Street Fighter story.
test("number words get their hamza and spelled-out dates are weekday-checked", async () => {
  const { applyCorrections, weekdayNotOnDate } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بلغ اربعة وثلاثين بالمئة"), "بلغ أربعة وثلاثين بالمئة");
  assert.equal(weekdayNotOnDate("يوم الجمعة الخامس عشر من أكتوبر", 2026), "الجمعة الخامس عشر من أكتوبر");
  assert.equal(weekdayNotOnDate("يوم الجمعة السادس عشر من أكتوبر", 2026), null);
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?<![ء-ي])ا(?:ربعة|ربعين)(?![ء-ي])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #609: Trump was called «الرئيس السابق» (he is the sitting president) in the Jim Cornette story.
test("Trump is never «the former president» in Arabic stories (INCIDENTS #609)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("انتقادات للرئيس السابق دونالد ترامب"), "انتقادات للرئيس دونالد ترامب");
  assert.equal(applyCorrections("قال الرئيس السابق دونالد ترامب"), "قال الرئيس دونالد ترامب");
  const guide = fs.readFileSync("editorial/style-guide.md", "utf-8");
  assert.ok(guide.includes("الرئيس الحالي لأمريكا"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /الرئيس (الأمريكي )?السابق (دونالد )?ترامب/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #568: «فقرة كوميدية غير موفق فيها» — the adjective must agree with its feminine noun.
test("«غير موفق فيها» is corrected and no story keeps it", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "غير موفق فيها" && c.right === "غير موفقة"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && fs.readFileSync(`content/news/${f}`, "utf-8").includes("غير موفق فيها"));
  assert.deepEqual(bad, []);
});

// INCIDENTS #627: a single dropped hamza («الاصابة»، «اساسيا») slipped past hamza_dropped (needs 3), and «lives inside his own head» became «داخل عقده».
test("single dropped hamzas and the «head» mistranslation are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("تلك الاصابة جزءا اساسيا من الاصابات"), "تلك الإصابة جزءا أساسيا من الإصابات");
  assert.equal(applyCorrections("يعيش داخل عقده الخاص دون"), "يعيش داخل رأسه دون");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?<![ء-ي])[وفبلك]?(?:ال)?(?:اصابة|اصابات|اساسي|اساسيا|اساسية)(?![ء-ي])|يعيش داخل عقده/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #629: «أديائها» (extra letter) reached the Drew McIntyre feet story.
test("«أداء» typo «أدياء» is corrected and absent from published stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("توقف عن أديائها سابقا"), "توقف عن أدائها سابقا");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /أدياء/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #631: «براد غيلمور» was split into «غيل مور» in the Jericho DeLorean story.
test("«غيلمور» is never split into «غيل مور»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ليذكر غيل مور أن"), "ليذكر غيلمور أن");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /غيل مور/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #640: «إحدى عروض عرض WWE RAW» (wrong gender + doubled «عرض») reached the Naomi story.
test("«إحدى عروض عرض» is corrected and absent from published stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("خلال إحدى عروض عرض WWE RAW في أغسطس"), "خلال أحد عروض WWE RAW في أغسطس");
  assert.equal(applyCorrections("في إحدى عروض Collision"), "في أحد عروض Collision");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /إحدى\s+عروض|عروض\s+عرض/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #643: «تريبل إتش عرض الاستمرار في دفع أجري» — «عرض» (offered) reads as the show.
test("«عرض الاستمرار» (offered to keep) is corrected to «اقترح الاستمرار»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("تريبل إتش عرض الاستمرار في دفع أجري"), "تريبل إتش اقترح الاستمرار في دفع أجري");
  assert.ok(fs.readFileSync("editorial/style-guide.md", "utf-8").includes("«عرض» فعلا ممنوعة في العنوان"));
});

test("Nikkito Lyons → Nikkita Lyons in English stories", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("Nikkito Lyons retained the title"), "Nikkita Lyons retained the title");
});

test("«Twitter» becomes «X» in English stories, except inside a quote", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("Cage posted a video on Twitter today."), "Cage posted a video on X today.");
  assert.equal(fixEnglishNames("Hayes Blacks Out Twitter Profile Picture"), "Hayes Blacks Out X Profile Picture");
  assert.equal(fixEnglishNames('He said "stay off Twitter" today.'), 'He said "stay off Twitter" today.');
  assert.equal(fixEnglishNames("> \"Don't be on Twitter.\""), "> \"Don't be on Twitter.\"");
  for (const f of fs.readdirSync("content/news-en").filter((x) => x.endsWith(".md"))) {
    const head = fs.readFileSync(`content/news-en/${f}`, "utf-8").split("\n").slice(0, 20).filter((l) => /^(title|description):|^  - /.test(l)).join("\n");
    assert.ok(!/\bTwitter\b/.test(head), `Twitter in the head of ${f}`);
  }
});

// INCIDENTS #652: «Close Up with Renee Paquette مع رينيه باكيت» (name twice) and «نافيا الواقعة بالقول» (meaningless).
test("duplicated program+host name and the meaningless «نافيا الواقعة» are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("في برنامج Close Up with Renee Paquette مع رينيه باكيت، تحدث"), "في برنامج Close Up مع رينيه باكيت، تحدث");
  assert.equal(applyCorrections("كتب سينتس عبر منصة إكس نافيا الواقعة بالقول إنه لم يتعمد"), "كتب سينتس عبر منصة إكس إنه لم يتعمد");
});

// INCIDENTS #662: «تتراوح بين منتصف الثلاثين مليون دولار» (literal «mid-$30 million range») reached the Street Fighter story.
test("«تتراوح بين منتصف الثلاثين مليون» is corrected and gone from stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("إيرادات تتراوح بين منتصف الثلاثين مليون دولار"), "إيرادات في حدود 35 مليون دولار");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /منتصف الثلاثين مليون/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #663: «اسماء المصارعين» (title) and a whole paragraph without hamzas («امريكا»، «اثارة»، «ابرزها») reached stories.
test("dropped hamzas are corrected and counted by the hamza_dropped check", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("اسماء المصارعين في امريكا"), "أسماء المصارعين في أمريكا");
  const issues = checkArticle("بيلي في جولة ناجحة", "شهدت الجولة اثارة كبرى، ابرزها تتويج فاكير، اضافة إلى مواجهات ضد اسماء بارزة في امريكا الجنوبية.");
  assert.ok(issues.some((i: any) => i.code === "hamza_dropped"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?<![ء-ي])(?:اسماء|امريكا|ابرزها|اسقاطها)(?![ء-ي])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|source_url|image|slug):.*$/gm, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #663: the English edition said «WrestleMania 23 is set for Saudi Arabia» (it is 43, in 2027).
test("English fixes turn WrestleMania 23 in Saudi Arabia into 43", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition");
  assert.equal(fixEnglishNames("While WrestleMania 23 is set for Saudi Arabia, nothing is planned."), "While WrestleMania 43 is set for Saudi Arabia, nothing is planned.");
  assert.equal(fixEnglishNames("He won at WrestleMania 23 in Detroit."), "He won at WrestleMania 23 in Detroit.");
});

test("corrections keep team names in English", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "فريق بيتر توجيذر" && c.right === "فريق Better Together"));
});

test("«بييج» (ياء زيادة في Page/Paige) بتتصلح لـ«بيج»", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "بييج" && c.right === "بيج"));
});

test("«وحقيقه» typo is corrected and gone from stories (INCIDENTS #667)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("تفوق ياسودا وحقيقه الفوز"), "تفوق ياسودا وحقق الفوز");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /وحقيقه/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #675: «داينائل غارسيا» / «أبيض نيجرو» / «مسرع إيقاع» reached stories.
test("Daniel Garcia, Abismo Negro and metronome are corrected (INCIDENTS #675)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("داينائل غارسيا"), "دانيال غارسيا");
  assert.equal(applyCorrections("خصمه أبيض نيجرو"), "خصمه أبيسمو نيجرو");
  assert.equal(applyCorrections("أبيسمو نيغرو"), "أبيسمو نيجرو");
  assert.equal(applyCorrections("ومسرع إيقاع"), "وجهاز ضبط الإيقاع");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /داينائل|أبيض نيجرو|مسرع إيقاع/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #676: Niño Hamburguesa was written 5 different ways and «بايج» for Page.
test("Niño Hamburguesa has one spelling and Page is «بيدج» (INCIDENTS #676)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Niño Hamburguesa"], "نينيو هامبورغيسا");
  assert.equal(applyCorrections("نينو هامبورغويسا ونينيو هامبورغسا"), "نينيو هامبورغيسا ونينيو هامبورغيسا");
  assert.equal(applyCorrections("تمكن بايج وكينج"), "تمكن بيدج وكينج");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /نين[يو]{1,2} هامبورغ(?:سا|ويسا|يزا)/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #679: «بطولة العالم للثلاثي», «برودي كيغ», «بايج وستريكلاند» and an announced AAA card written with «def.».
test("Trios title wording, Brody King and Hangman Page are corrected (INCIDENTS #679)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ويحصد بطولة العالم للثلاثي"), "ويحصد بطولة العالم للفرق الثلاثية");
  assert.equal(applyCorrections("حركة من برودي كيغ"), "حركة من برودي كينج");
  assert.equal(applyCorrections("بين بايج وستريكلاند"), "بين بيدج وستريكلاند");
  assert.equal(applyCorrections("بعد أن باتت مصارعة في السوق"), "بعد أن أصبحت مصارعة حرة");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.ok(!Object.values(glossary).includes("بطولة العالم للثلاثي"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /بطولة العالم للثلاثي|برودي كيغ/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

test("English: an announced card must not be written as «def.» results (INCIDENTS #679)", async () => {
  const { checkEnglish } = await import("../scripts/english-edition.ts");
  const body = "Lucha Libre AAA revealed the full match card for the upcoming event during the October 17 episode of AAA on Fox. The show is scheduled for October 24.\n\nPerros Del Mal def. La Parka, Mr. Iguana, & Nino Hamburguesa\nEl Grande Americano def. Dominik Mysterio\n\nMarisela Pena will be inducted into the AAA Hall of Fame as part of the night.";
  const input = { sourceText: "AAA announced the card: Perros del Mal defends against La Parka. The show is set for Oct 24.", sourceUrl: "https://www.fightful.com/x", arabicTitle: "x", arabicBody: "x" } as any;
  assert.ok(checkEnglish({ title: "Full Lineup Announced for AAA Heroes Inmortales", body, tags: [] } as any, input).some(x => x.includes("def.")));
  assert.ok(!checkEnglish({ title: "Full Lineup Announced for AAA Heroes Inmortales", body: body.replace(/ def\. /g, " vs. "), tags: [] } as any, input).some(x => x.includes("def.")));
});

// INCIDENTS #684: «لم يتعافى بعد» (the verb after «لم» must lose its last letter).
test("defective verbs after «لم» are jussive and no published story keeps the wrong form", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لم يتعافى بعد بالكامل"), "لم يتعاف بعد بالكامل");
  assert.equal(applyCorrections("لكنه لم يأتي"), "لكنه لم يأت");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لم (?:يتعافى|يبقى|يأتي|يلقى|يسعى|ينسى|يرضى|يخشى|يعطي|يمضي|يبدو|يستطيع)(?![ء-ي])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #686: «تتويجا ناججا» (typo) in the NXT Live results and «لاسي إيوانف» + «لتلك الدور» in a CJ Perry story.
test("typos «ناججا» «إيوانف» «لتلك الدور» are corrected and gone from stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("دفاعا ناججا عن اللقب"), "دفاعا ناجحا عن اللقب");
  assert.equal(applyCorrections("دخلت لاسي إيوانف في قصة"), "دخلت لاسي إيفانز في قصة");
  assert.equal(applyCorrections("الخيار الأنسب لتلك الدور"), "الخيار الأنسب لذلك الدور");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ناجج|إيوانف|لتلك الدور/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|source_url|image|slug):.*$/gm, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #688: «متهم إياه» (a hal, must be accusative).
test("«متهم إياه» becomes «متهما إياه»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بالغش، متهم إياه بأنه فاز"), "بالغش، متهما إياه بأنه فاز");
});

// INCIDENTS #690: PRODUCE Volume 5 results — «1 Called Manders توماس شاير» (no «و») and a stray «وخالدة» in the headline/body.
test("names joined with «&» get «و» and the PRODUCE results story is clean (INCIDENTS #690)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("فريق Cowboy Way المكون من 1 Called Manders توماس شاير"), "فريق Cowboy Way المكون من 1 Called Manders وتوماس شاير");
  const f = fs.readdirSync("content/news").find(n => n.startsWith("20261018191951-"));
  if (!f) return; // deleted after 30 days (INCIDENTS #1481)
  const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "");
  assert.ok(!/وخالدة|Manders توماس/.test(text));
});

// INCIDENTS #690: the Arabic Ciampa story said «القارية» (source: AEW TNT Championship) and the Dreamer story named
// Scott D'Amore as the man he agreed the exit with (source: Carlos Silva).
test("Ciampa TNT title and Dreamer's exit agreement match the sources (INCIDENTS #690)", () => {
  const read = (p: string) => { const f = fs.readdirSync("content/news").find(n => n.startsWith(p)); return f ? fs.readFileSync(`content/news/${f}`, "utf-8") : null; };
  if (read("20261018203000-") === null || read("20261018195538-") === null) return; // deleted after 30 days (INCIDENTS #1481)
  assert.ok(!/AEW القارية/.test(read("20261018203000-")) && /بطولة TNT/.test(read("20261018203000-")));
  assert.ok(/كارلوس سيلفا/.test(read("20261018195538-")) && !/اتفاق ودي مع سكوت دي أمور/.test(read("20261018195538-")));
});

// INCIDENTS #691: Hornswoggle was written three ways («هورن سواغل» / «هورنسوغل» / «هورنسواغل»).
test("Hornswoggle has one spelling in the glossary, corrections and stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Hornswoggle"], "هورنسواغل");
  assert.equal(applyCorrections("تقيأ عليه هورن سواغل ثم هورنسوغل"), "تقيأ عليه هورنسواغل ثم هورنسواغل");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /هورن سواغل|هورنسوغل/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #692: «برودي كينغ» (with ghain) was in 21 stories; the glossary spelling is «برودي كينج».
test("Brody King is always spelled with jeem (INCIDENTS #692)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ضد برودي كينغ"), "ضد برودي كينج");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /برودي كينغ/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

test("Gillberg is spelled غيلبيرج in the glossary and every story (INCIDENTS #694)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("قال غيلبيرغ"), "قال غيلبيرج");
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
  assert.equal(names["Gillberg"], "غيلبيرج");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /غيلبيرغ/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

test("Gallus is spelled جالوس everywhere, never غالوس (INCIDENTS #695)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("فريق غالوس"), "فريق جالوس");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /غالوس/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

test("General Manager is «المدير العام», never «مدير العرض» (INCIDENTS #696)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أعلن مدير العرض آدم بيرس"), "أعلن المدير العام آدم بيرس");
  assert.equal(applyCorrections("اضطر مدير العرض العام آدم"), "اضطر المدير العام آدم");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /مدير العرض/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #697: «للدعم والدعم المعنوي» (same word around «و») and «طرد بري» reached stories.
test("a definite word repeated around «و» is blocked and «طرد بري» is corrected", async () => {
  const { checkArticle, applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وصل طرد بري إلى المكتب"), "وصل طرد بريدي إلى المكتب");
  const issues = checkArticle("عنوان واضح للتجربة", "شكرت المصارعة والدتها للدعم والدعم المعنوي طوال مشوارها.");
  assert.ok(issues.some(i => i.code === "repeated_word_waw"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?<![ء-ي])(?:لل|ال|بال|كال)(?!كثير|نهائي|قمصان)([ء-ي]{3,})\s+وال\1(?![ء-ي])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^---[\s\S]*?\n---/, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #699: Gemini wrote Fuerza Poblana as «فويرسا دوبلانا».
test("Fuerza Poblana is corrected and in the glossary", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("فاز فريق فويرسا دوبلانا"), "فاز فريق فويرزا بوبلانا");
  assert.ok(JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"))["Fuerza Poblana"]);
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && fs.readFileSync(`content/news/${f}`, "utf-8").includes("فويرسا دوبلانا"));
  assert.deepEqual(bad, []);
});

test("English edition: «Entrances Themes» becomes «Entrance Themes» (INCIDENTS #700)", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("Joe Hendry Reveals Favorite WWE Entrances Themes From Past & Present"), "Joe Hendry Reveals Favorite WWE Entrance Themes From Past & Present");
  assert.equal(fixEnglishNames("Entrances Music"), "Entrance Music");
});

test("bikini is «بيكيني», never «بيسيني» (INCIDENTS #703)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("صور ببيسيني أسود"), "صور ببيكيني أسود");
  assert.equal(applyCorrections("استغللت رحلتها"), "استغلت رحلتها");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /بيسيني/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #704: «التي سمعاها» (dual verb) slipped past dual_form; «ايريكا» lost its hamza.
test("dual verbs with object pronoun are blocked and «ايريكا» is corrected (INCIDENTS #704)", async () => {
  const { checkArticle, applyCorrections } = await import("../scripts/news-qa");
  const issues = checkArticle("عنوان واضح للتجربة", "تحدثت نيكي وبري عن أغرب العبارات التي سمعاها طوال مسيرتهن في الفندق.");
  assert.ok(issues.some(i => i.code === "dual_form"));
  assert.equal(applyCorrections("مواجهتها ضد ايريكا ديما"), "مواجهتها ضد إيريكا ديما");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ايريكا|سمعاها/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #705: «يذكر أن خاض الثنائي» (verb before subject) and a clipped «قم النصوص» reached stories.
test("the broken Drew McIntyre phrasings are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("يذكر أن خاض الثنائي صراعا"), "يذكر أن الثنائي خاض صراعا");
  assert.equal(applyCorrections("لكنه يرفض قم النصوص الحرفية"), "لكنه يرفض التقيد بالنصوص الحرفية");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /يذكر أن خاض الثنائي|يرفض قم النصوص/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #706: «Bad Blood العام الماضي» (the event was 2024) and «القفص الحديدي» for Hell in a Cell.
test("the Bad Blood «last year» phrasing is corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("داخل القفص الحديدي في عرض WWE Bad Blood العام الماضي"), "داخل قفص Hell in a Cell في عرض WWE Bad Blood 2024");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /Bad Blood العام الماضي/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«لم يشتري» and «منطقة الجذر» are corrected and gone from stories (INCIDENTS #707)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لم يشتري اتحاد AEW"), "لم يشتر اتحاد AEW");
  assert.equal(applyCorrections("تمارين منطقة الجذر"), "تمارين عضلات الجذع");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لم يشتري|منطقة الجذر/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

test("«رفع المصارعات» is corrected and «كانا» is a blocked dual form (INCIDENTS #708)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("صعوبة في رفع المصارعات"), "صعوبة في رفع الخصوم");
  const { checkArticle } = await import("../scripts/news-qa");
  const issues = checkArticle("عنوان", "قال إنهم كانا في قمة اللطف مع الجميع.");
  assert.ok(JSON.stringify(issues).includes("dual_form"));
});

// INCIDENTS #709: «وددون» / «لهالان» / «زملائه» after «خان» reached stories.
test("typos from the 19-10 stories are corrected and gone from the content", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بموافقة وددون إذن"), "بموافقة ودون إذن");
  assert.equal(applyCorrections("لهالان في نقل"), "لهوجان في نقل");
  assert.equal(applyCorrections("خان سيث رولينز زملائه في الفريق"), "خان سيث رولينز زملاءه في الفريق");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /وددون|لهالان|خان سيث رولينز زملائه/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #710: «الانفساخ» / «ولطرف الآخر» / «ممثلتين» / «يطمئنان» / «صديقين» reached Eva Marie and CMLL stories.
test("Eva Marie / CMLL slips are corrected and dual forms blocked (INCIDENTS #710)", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أدت إلى الانفساخ ولها ولطرف الآخر"), "أدت إلى الانفصال ولها وللطرف الآخر");
  const body = "كانت شوتزي وماشا ممثلتين لاتحاد MLW، وهم أصدقاء مقربين يطمئنان على بعضهم وبقاء صديقين";
  const codes = (checkArticle("عنوان واضح عن مصارعة", body) as any[]).map(i => i.code);
  assert.ok(codes.includes("dual_noun"));
  assert.ok(codes.includes("dual_form"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /الانفساخ|ولطرف الآخر/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«لا تعلى عليها» تتصحح لـ«لا مثيل لها» (INCIDENTS #711)", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "لا تعلى عليها" && c.right === "لا مثيل لها"));
});

test("«طاقم المخاطرين» تتصحح لـ«طاقم المشاهد الخطرة» (INCIDENTS #712)", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "طاقم المخاطرين" && c.right === "طاقم المشاهد الخطرة"));
});

test("«مايك بايلي» تتصحح لـ«مايك بيلي» وتتشال من الأخبار (INCIDENTS #714)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("قال سبيدبول مايك بايلي"), "قال سبيدبول مايك بيلي");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /مايك بايلي/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("fanbase «لا تقدر» (appreciate) isn't left ambiguous in any story", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "قاعدة جماهيرية لا تقدر"));
  for (const f of fs.readdirSync("content/news")) {
    if (!f.endsWith(".md")) continue;
    assert.ok(!fs.readFileSync(`content/news/${f}`, "utf-8").includes("قاعدة جماهيرية لا تقدر"), f);
  }
});

// INCIDENTS #716: «دعوى قضائية رفعه حارس أمن» (مونتيز فورد) — «دعوى» مؤنثة.
test("feminine «دعوى قضائية» takes «رفعها» (INCIDENTS #716)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وسط دعوى قضائية رفعه حارس أمن"), "وسط دعوى قضائية رفعها حارس أمن");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /دعوى قضائية رفعه(?![\u0627-\u064a])/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("style guide: «بعضهم البعض» agrees with the wrestlers' gender, never the dual (INCIDENTS #717)", () => {
  assert.ok(fs.readFileSync("editorial/style-guide.md", "utf-8").includes("«بعضهم البعض» بتتطابق مع النوع والعدد"));
});

// INCIDENTS #722: «جاي أوسو» vs the glossary's «جي أوسو» (Jey Uso) split across stories.
test("Jey Uso is always «جي أوسو» in story bodies and titles", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("عودة جاي أوسو و جاي اوسو"), "عودة جي أوسو و جي أوسو");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /جاي\s*[أا]وسو/.test(fs.readFileSync(`content/news/${f}`, "utf-8").split("\n").filter(l => !/^(permalink:|  - |source_)/.test(l)).join("\n")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #726: odd/misspelled words that reached stories must be corrected automatically.
test("هدات / التورناي / وما هيرام are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("الأمور هدات لاحقا"), "الأمور هدأت لاحقا");
  assert.equal(applyCorrections("ويشهد التورناي مشاركة"), "ويشهد البطولة مشاركة");
  assert.equal(applyCorrections("داني غارسي وما هيرام غارسي"), "داني غارسي وهيرام غارسي");
});

// INCIDENTS #728: «مكتب الطبي الشرعي» (missing باء) reached three Buck stories.
test("«الطبيب الشرعي» spelling is corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أكد مكتب الطبي الشرعي في مقاطعة كوك"), "أكد مكتب الطبيب الشرعي في مقاطعة كوك");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /الطبي الشرعي/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #729: «مكفول إيجابي» (meaningless word) reached a Jarrett story.
test("«مكفول إيجابي» is corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("دون أي مكفول إيجابي"), "دون أي مكسب إيجابي");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /مكفول إيجابي/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #730: «لم يراها» (wrong jussive) and two odd phrases reached stories.
test("jussive «لم يرها» and odd phrases are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لم يراها الجمهور"), "لم يرها الجمهور");
  assert.equal(applyCorrections("سأبرحه ضربا"), "سأضربه ضربا مبرحا");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لم (ي|ت)را(ها|هم|نا)\b/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #731: «وان كل التفاصيل» (dropped hamza after و) and «بطولة AEW الوطنية» inside an ACW results story.
test("«وان كل» is corrected and a story about ACW can't name AEW titles", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("كان رائعا وان كل التفاصيل جاءت ممتازة"), "كان رائعا وأن كل التفاصيل جاءت ممتازة");
  assert.equal(applyCorrections("المصارع وان مان غانغ"), "المصارع وان مان غانغ");
  const body = "أقام الاتحاد العرض. ".repeat(20) + "دافع البطل عن بطولة AEW الوطنية بنجاح.";
  assert.ok(checkArticle("نتائج عرض ACW Mischief Night 2", body).some((i: any) => i.code === "federation_mismatch"));
  assert.ok(!checkArticle("نتائج عرض AEW Dynamite", body).some((i: any) => i.code === "federation_mismatch"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && / وان (?:كل|هذا|هذه|ذلك|الجميع)/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #732: «قرارا متخذ» (missing alef) in the Dragunov story.
test("«قرارا متخذ» is corrected and gone from stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لم يكن قرارا متخذ قبل أشهر"), "لم يكن قرارا متخذا قبل أشهر");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /قرارا متخذ(?!ا)/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #735: split word «لت سيهل» and doubled «كواليس ما جرى خلف الكواليس».
test("split «لتسهيل» and doubled «كواليس» are corrected and gone from stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("قاد الجهود لت سيهل الأمر"), "قاد الجهود لتسهيل الأمر");
  assert.equal(applyCorrections("مشاهدة كواليس ما جرى خلف الكواليس"), "مشاهدة ما جرى خلف الكواليس");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لت سيهل|كواليس ما جرى خلف الكواليس/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #739: Syko Stu was «سايكو كلو» in the body (title «سايكو ستو») and «Rampage» Jackson became «عرض AEW Rampage».
test("Syko Stu and Quinton «Rampage» Jackson are corrected (INCIDENTS #739)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Syko Stu"], "سايكو ستو");
  assert.equal(applyCorrections("تحدث سايكو كلو عن كوينتون عرض AEW Rampage جاكسون"), "تحدث سايكو ستو عن كوينتون «رامبيج» جاكسون");
});

// INCIDENTS #741: «El Hijo del Dr. Wagner Jr.» became «دي در. فاغنر» and Romeo Moreno «روميرو».
test("«دي در. فاغنر» and «روميرو مورينو» are corrected and gone from stories (INCIDENTS #741)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("غاليون وإل هيخو دي در. فاغنر جونيور"), "غاليون وإل هيخو دي دكتور فاغنر جونيور");
  assert.equal(applyCorrections("مع روميرو مورينو"), "مع روميو مورينو");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /دي در\.? فاغنر|روميرو مورينو/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #743: Dion Lennox was «دينو لينوكس» in the NXT 20 October review.
test("«دينو لينوكس» is corrected and gone from stories (INCIDENTS #743)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("كروز مونتانا ودينو لينوكس"), "كروز مونتانا وديون لينوكس");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /دينو لينوكس/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #747: El Hijo del Dr. Wagner Jr. was written half English («El Hijo de دكتور فاغنر جونيور.») and with odd spellings.
test("El Hijo del Dr. Wagner Jr. has one Arabic spelling and is gone from stories (INCIDENTS #747)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ضد El Hijo de دكتور فاغنر جونيور. ضد La Parka"), "ضد إل هيخو دي دكتور فاغنر جونيور ضد La Parka");
  assert.equal(applyCorrections("ضد إيل خيتو دي الدكتور فاغنر جونيور"), "ضد إل هيخو دي دكتور فاغنر جونيور");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /El Hijo de دكتور|إل خيجو دي دكتور|إيل خيتو دي/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("corrections: dual verb «عملا فيه معا» and «تواجه معهم» are fixed (INCIDENTS #749)", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "أول يوم عملا فيه معا" && c.right === "أول يوم عملوا فيه معا"));
  assert.ok(corrections.some(c => c.wrong === "الذين تواجه معهم" && c.right === "الذين واجههم"));
});

test("«الثنائي سيتحالفون» is corrected to a singular verb (INCIDENTS #752)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("يذكر أن الثنائي سيتحالفون معا"), "يذكر أن الثنائي سيتحالف معا");
});

test("«هناك فرق كبيرا» and dual «تبادلا قمصان» are corrected (INCIDENTS #753)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أن هناك فرق كبيرا بين"), "أن هناك فرقا كبيرا بين");
  assert.equal(applyCorrections("كيف تبادلا قمصان الأندية"), "كيف تبادل معه قمصان الأندية");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /هناك فرق كبيرا|تبادلا قمصان/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("corrections fix feminine participle with masculine subject, «مشابها الأمر» and «يستخدموني»", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "مشيرة مازحا" && c.right === "مشيرا مازحا"));
  assert.ok(corrections.some(c => c.wrong === "مشابها الأمر" && c.right === "مشبها الأمر"));
  assert.ok(corrections.some(c => c.wrong === "كان دائما يستخدموني" && c.right === "كان دائما يستخدمني"));
});

test("«باتت ملاحظة للفرق» is corrected and gone from the news (INCIDENTS #756)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("الجماهير باتت ملاحظة للفرق في مظهره"), "الجماهير باتت تلاحظ الفرق في مظهره");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && fs.readFileSync(`content/news/${f}`, "utf-8").includes("باتت ملاحظة للفرق"));
  assert.deepEqual(bad, []);
});

test("«ص» alone and «أنها لست» are corrected, blocked and gone from the news (INCIDENTS #757)", async () => {
  const { applyCorrections, checkArticle, BLOCKING_QA_CODES } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("الذي نشر فيه ص من منشأة طبية"), "الذي نشر فيه صورة من منشأة طبية");
  assert.equal(applyCorrections("مؤكدة أنها لست متأكدة من استمرارها"), "مؤكدة أنها ليست متأكدة من استمرارها");
  assert.ok(BLOCKING_QA_CODES.includes("broken_word"));
  const body = "نشر ص من منشأة طبية. ".repeat(12);
  assert.ok(checkArticle("عنوان", body).some(i => i.code === "broken_word"));
  assert.ok(checkArticle("عنوان", "قالت إنها لست راضية عن النتيجة. ".repeat(12)).some(i => i.code === "broken_word"));
  assert.ok(!checkArticle("عنوان", "استثناء آدم بيدج، لست متأكدا من ذلك. ".repeat(12)).some(i => i.code === "broken_word"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /فيه ص من|أنها لست/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«وضح» becomes «أوضح» and Jey Uso keeps his name in English (INCIDENTS #758)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وضح المصارع داميان بريست أسباب هجومه"), "أوضح المصارع داميان بريست أسباب هجومه");
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("took chops from Jey Dragunov on SmackDown"), "took chops from Jey Uso on SmackDown");
  assert.equal(fixEnglishNames("Swerve Strickland defeated Tome Filip."), "Swerve Strickland defeated Tom Filip.");
});

test("«نزالهم» for two wrestlers becomes «النزال» (INCIDENTS #759)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("إلى إيقاف نزالهم في العرض"), "إلى إيقاف النزال في العرض");
});

test("«سلسلة النزالات الخمسة» becomes «سلسلة من خمسة نزالات» (INCIDENTS #765)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("استكمال سلسلة النزالات الخمسة بين"), "استكمال سلسلة من خمسة نزالات بين");
});

test("«كين ديكسون» becomes «كيل ديكسون» (INCIDENTS #766)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("فاز كين ديكسون على آرون رورك"), "فاز كيل ديكسون على آرون رورك");
  assert.deepEqual(fs.readdirSync("content/news").filter(f => f.endsWith(".md") && fs.readFileSync(`content/news/${f}`, "utf-8").includes("كين ديكسون")), []);
});

test("«ضربة البنط» becomes «ركلة البانت» (INCIDENTS #768)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("استخدم ضربة البنط في النزال"), "استخدم ركلة البانت في النزال");
});

// INCIDENTS #772: «ضربة استبدال الحقيبة» (cash in) and «هددت بالاعتزال من» (threatened to quit) reached stories.
test("cash-in and quit wording is corrected (INCIDENTS #772)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("سينتظر اللحظة لتنفيذ ضربة استبدال الحقيبة واستهداف اللقب"), "سينتظر اللحظة لاستخدام الحقيبة واستهداف اللقب");
  assert.equal(applyCorrections("روزي هددت بالاعتزال من WWE"), "روزي هددت بترك WWE");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ضربة استبدال الحقيبة|هددت بالاعتزال من/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #774: «لا اعتزال» (should be «لاعتزال») and «امر بي» (MVP) reached stories.
test("لا اعتزال and MVP spelling are corrected (INCIDENTS #774)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("خططا محتملة لا اعتزال المصارع"), "خططا محتملة لاعتزال المصارع");
  assert.equal(applyCorrections("لاشلي وبنجامين وامر بي"), "لاشلي وبنجامين وام في بي");
});

test("style guide tells Gemini how to write dark match", () => {
  const guide = fs.readFileSync("editorial/style-guide.md", "utf-8");
  assert.ok(guide.includes("dark match ← «نزال غير مذاع»"));
});

// INCIDENTS #782: «أفقرت» (choked out) and a verbless opening sentence in a results story.
test("choke wording is corrected and guide covers it (INCIDENTS #782)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("نفذت باسلر حركة إخضاع أفقرت بها البطلة"), "نفذت باسلر حركة خنق أسقطت بها البطلة");
  assert.ok(fs.readFileSync("editorial/style-guide.md", "utf-8").includes("choked out ← «خنق»"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /أفقرت بها/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #783: the verbless opener «عرض اتحاد X أحدث عرض من…» came back in an ROH TV results story.
test("verbless results opening is blocked (INCIDENTS #783)", async () => {
  const { checkArticle, BLOCKING_QA_CODES } = await import("../scripts/news-qa");
  const body = "عرض اتحاد رينغ أوف هونر أحدث عرض من ROH TV يوم 22 أكتوبر، وبثت الفعاليات عبر منصة أونر كلوب.\n\nهزم بيشوب كاون خصمه أورو.";
  assert.ok(checkArticle("نتائج عرض ROH TV", body).some(i => i.code === "verbless_opening"));
  assert.ok(BLOCKING_QA_CODES.includes("verbless_opening"));
  assert.ok(!checkArticle("نتائج عرض ROH TV", "قدم اتحاد رينغ أوف هونر أحدث حلقة من ROH TV يوم 22 أكتوبر.\n\nهزم بيشوب كاون خصمه أورو.").some(i => i.code === "verbless_opening"));
});

test("Avery Styles / Joe Alonzo / Kiera Hogan spellings follow the glossary (INCIDENTS #784)", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  for (const [w, r] of [["أيفري ستايلز", "إيفري ستايلز"], ["لم يكن ألونزو", "لم يكن ألونسو"], ["جو ألونزو", "جو ألونسو"], ["كيرا هودجان", "كيرا هوجان"], ["وألقى شين تايلور كلمة", "ألقى شين تايلور كلمة"]]) {
    assert.ok(corrections.some(c => c.wrong === w && c.right === r), w);
  }
  for (const f of fs.readdirSync("content/news")) {
    const t = fs.readFileSync(`content/news/${f}`, "utf-8");
    assert.ok(!/أيفري ستايلز|جو ألونزو|لم يكن ألونزو|كيرا هودجان/.test(t), f);
  }
});

// INCIDENTS #787: a tag like «MLP عرض MLP Northern Rising» (the show named twice with «عرض» between) must not come back.
test("no story tag repeats a Latin name around «عرض»", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const bad: string[] = [];
  for (const f of readdirSync("content/news").filter((n) => n.endsWith(".md"))) {
    for (const m of readFileSync(`content/news/${f}`, "utf8").matchAll(/^  - (\S+) عرض \1\b.*$/gm)) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});

// INCIDENTS #788: «بزواجه رسمي» and «أدافهم» typos must be corrected and never come back.
test("typos بزواجه رسمي / أدافهم are corrected everywhere (INCIDENTS #788)", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  for (const [w, r] of [["بزواجه رسمي", "بزواجه رسميا"], ["أدافهم", "أهدافهم"]]) {
    assert.ok(corrections.some(c => c.wrong === w && c.right === r), w);
  }
  for (const f of fs.readdirSync("content/news")) {
    const t = fs.readFileSync(`content/news/${f}`, "utf-8");
    assert.ok(!/بزواجه رسمي |أدافهم/.test(t), f);
  }
});

// INCIDENTS #789: the auto-learned rule «رسميا»→«رسمي» turned every «أعلن رسميا» into «أعلن رسمي».
test("«رسميا» is never rewritten, and the learner refuses words the site uses everywhere", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const { usesInPublishedNews } = await import("../scripts/learn-corrections");
  assert.equal(applyCorrections("أعلن الاتحاد رسميا عن النزال واحتفل بزواجه رسميا"), "أعلن الاتحاد رسميا عن النزال واحتفل بزواجه رسميا");
  assert.ok(usesInPublishedNews("رسميا") >= 10);
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string }[];
  assert.ok(!corrections.some(c => c.wrong === "رسميا"));
  const ospreay = "content/news/ويل-أوسبري-يرحب-بالظهور-المشترك-مع-زوجته-أليكس-ويندسور-على-شاشات-المصارعة.md";
  if (fs.existsSync(ospreay)) assert.ok(!fs.readFileSync(ospreay, "utf-8").includes("تمت رسمي في")); // deleted after 30 days (INCIDENTS #1481)
});

// INCIDENTS #792: «OTM» became «أوني كيم ووسيط كرم» and «فوتوغرافيات» (with a wrong number) reached stories.
test("OTM stays English and «فوتوغرافيات» becomes «صور» (INCIDENTS #792)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["OTM"], "OTM");
  assert.equal(applyCorrections("رويس كيز وفريق أوني كيم ووسيط كرم"), "رويس كيز وثنائي OTM وكارميلو هايز");
  assert.equal(applyCorrections("أربعة فوتوغرافيات توثق الإصابات"), "أربع صور توثق الإصابات");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /وسيط كرم|فوتوغرافيات/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("corrections: «بايج» لآدم بيدج و«احتفالات عرض مسيرة» بتتصلح (INCIDENTS #793)", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "لكن بايج رفض" && c.right === "لكن بيدج رفض"));
  assert.ok(corrections.some(c => c.wrong === "احتفالات عرض مسيرة" && c.right === "احتفالات بمسيرة"));
});

test("«fallen in view of» becomes «fallen in love with» (INCIDENTS #794)", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("she has fallen in view of watching young athletes grow"), "she has fallen in love with watching young athletes grow");
});

test("«شاينا باسلر» بتتصلح لـ«شينا باسلر» وكل الأخبار بالاسم الصح (INCIDENTS #795)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أكدت شاينا باسلر أن الأبواب مفتوحة"), "أكدت شينا باسلر أن الأبواب مفتوحة");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && fs.readFileSync(`content/news/${f}`, "utf-8").includes("شاينا باسلر"));
  assert.deepEqual(bad, []);
});

test("«شون ليجاسي» بتتصلح و«free agent» لمذيعة مش بتتحول لـ«مصارعة» (INCIDENTS #797)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ثنائي شون ليجاسي ودوريان"), "ثنائي شون ليغاسي ودوريان");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /شون ليجاسي|سامانثا إيرفين تستعد لتصبح مصارعة/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
  assert.match(fs.readFileSync("editorial/style-guide.md", "utf-8"), /free agent.*مش مصارع/);
});

test("شعار شانتل مونرو بيتصلح ومفيش خبر فيه «اقتراب انعكاس المثالية» (INCIDENTS #798)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.ok(!applyCorrections("ووجهت رسالة تؤكد فيها اقتراب انعكاس المثالية نحوهم").includes("اقتراب انعكاس"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && fs.readFileSync(`content/news/${f}`, "utf-8").includes("اقتراب انعكاس المثالية"));
  assert.deepEqual(bad, []);
});

test("Gargano is جارجانو, Michin is ميتشين, Ricky Saints is ريكي سينتس everywhere (INCIDENTS #800)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("جوني غارغانو وجوني غارجانو"), "جوني جارجانو وجوني جارجانو");
  assert.equal(applyCorrections("ضد ميشين وبي فاب"), "ضد ميتشين وبي فاب");
  assert.equal(applyCorrections("ريكي سانتس"), "ريكي سينتس");
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
  assert.equal(names["Ricky Saints"], "ريكي سينتس");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /غارجانو|غارغانو|(?<![؀-ۿ])ميشين(?![؀-ۿ])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

test("«ميجان باين» و«البطولة» بشكلهم الصح في كل الأخبار (INCIDENTS #802)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ميغان باين تفوز بالبطوله"), "ميجان باين تفوز بالبطولة");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ميغان باين|البطوله|سانتس/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|social_\w+):.*$/mg, "")));
  assert.deepEqual(bad, []);
});

test("«لسماع اسم البطلة» و«صورة متحركة تعبر عن الخجل» بيتصلحوا (INCIDENTS #804)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("للاستعداد لسماع لقب البطلة الجديدة"), "للاستعداد لسماع اسم البطلة الجديدة");
  assert.equal(applyCorrections("مع صورة متحركة لخجول"), "مع صورة متحركة تعبر عن الخجل");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لسماع لقب البطلة|صورة متحركة لخجول/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«ليفيسك» و«فعل الاثنين معا» بيتصلحوا (INCIDENTS #805)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بول 'تريبل إتش' ليفيك"), "بول «تريبل إتش» ليفيسك");
  assert.equal(applyCorrections("لم أجرب فعلهم معا"), "لم أجرب فعل الاثنين معا");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ليفيك|فعلهم معا/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«هامس» بدل «هايز» بتتصلح (INCIDENTS #806)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أوضح هامس أنه شعر بالامتنان"), "أوضح هايز أنه شعر بالامتنان");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(^|[\s«"'،.])هامس([\s»"'،.]|$)/m.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #807: the odd form «خصمتها» (her opponent) was in 30 stories; «منافستها» is simpler.
test("«خصمتها» is corrected to «منافستها» (INCIDENTS #807)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ضد خصمتها وبخصمتها"), "ضد منافستها وبمنافستها");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /خصمتها/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #808: football score wording «بهدف لصفر» for a wrestling series.
test("«التأخر بهدف لصفر» is corrected (INCIDENTS #808)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("إن التأخر بهدف لصفر ليس بداية"), "إن التأخر بنتيجة 1-0 ليس بداية");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /بهدف لصفر/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #811: «لججون», «للقسم X» and «تصريحات أدلى بها تقارير» in the Slater / MVP stories.
test("broken Slater/MVP phrases are corrected (INCIDENTS #811)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("الأخير لججون سينا"), "الأخير لجون سينا");
  assert.equal(applyCorrections("على بطولة TNA للقسم X وكبطل للقسم X"), "على بطولة TNA X Division وكبطل X Division");
  assert.equal(applyCorrections("بعد تصريحات أدلى بها تقارير صحفية"), "بعد تقارير صحفية");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لججون|للقسم X/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #812: glued dual verbs («يقدمانته») and an unclosed " quote block reached stories.
test("glued dual verbs and unclosed straight quotes are blocked, and no story keeps them", async () => {
  const { checkArticle } = await import("../scripts/news-qa");
  const title = "عنوان تجريبي طويل بما يكفي للفحص هنا";
  const pad = " كلام عادي".repeat(80);
  assert.ok(checkArticle(title, "أعجب المسؤولون بما يقدمانه" + pad).some(i => i.code === "dual_form"));
  assert.ok(checkArticle(title, "ثم انتقدا مجريات النزال" + pad).some(i => i.code === "dual_form"));
  assert.ok(checkArticle(title, '> "بعض الناس يرثون الممتلكات والبعض يتمسك بالذكريات.\n\n' + pad).some(i => i.code === "unclosed_straight_quote"));
  assert.ok(!checkArticle(title, '> "بعض الناس يرثون الممتلكات."\n\n' + pad).some(i => i.code === "unclosed_straight_quote"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /يقدمانها|يخوضانه|وانتقدا|يخططان لها/.test(fs.readFileSync(`content/news/${f}`, "utf-8").split("\n").filter(l => !l.startsWith("permalink:")).join("\n")));
  assert.deepEqual(bad, []);
});

test("no story says «بعد رحيل استمر … سنوات» (a departure is not a duration, INCIDENTS #813)", () => {
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /بعد رحيل استمر/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
  assert.ok(JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections.some((c: any) => c.regex && c.wrong === "بعد رحيل استمر"));
});

test("literal translations «على خط النهاية» / «لموازنة الكفتين» are corrected (INCIDENTS #822)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const body = applyCorrections("ستكون البطولة على خط النهاية. تدخلت لموازنة الكفتين.");
  assert.ok(body.includes("على المحك") && body.includes("لتعادل القوى بين الطرفين"), body);
  assert.ok(!body.includes("على خط النهاية") && !body.includes("لموازنة الكفتين"));
});

// INCIDENTS #827: «وتمنوا لها الشفاء» بعد «الاتحاد» و«ليتعرض لإصابة» وصلوا لأخبار.
test("plural verb after الاتحاد and broken «ليتعرض لإصابة» are corrected (INCIDENTS #827)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أعلن الاتحاد غيابها وتمنوا لها الشفاء العاجل"), "أعلن الاتحاد غيابها وتمنى لها الشفاء العاجل");
  assert.equal(applyCorrections("ليسقط خارج الحلبة ليتعرض لإصابة في ركبته"), "ليسقط خارج الحلبة فأصيب في ركبته");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /وتمنوا (لها|له) الشفاء|ليتعرض لإصابة/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #830: «ذا كوت» (The Cut) و«غوريلا مونصون» وصلوا لأخبار.
test("The Cut / Gorilla Monsoon spellings are corrected (INCIDENTS #830)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("باسم ذا كوت وضد غوريلا مونصون"), "باسم ذا كات وضد غوريلا مونسون");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ذا كوت|غوريلا مونصون/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #833: a stable was called a show — «قبل انطلاقة عرض The Brood».
test("a stable named after «عرض» becomes «فريق» (INCIDENTS #833)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("قبل انطلاقة عرض The Brood الشهير"), "قبل انطلاقة فريق The Brood الشهير");
  assert.equal(applyCorrections("عرض WWE RAW القادم"), "عرض WWE RAW القادم");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /عرض The (Brood|Bloodline|Judgment Day|Nexus|Shield)/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #834: Sting is «ستينج» in the glossary; «ستينغ/ستينغر» reached 22 stories.
test("Sting is spelled ستينج, never ستينغ (INCIDENTS #834)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("والده الأسطورة ستينغ وحركة ستينغر سبلاش"), "والده الأسطورة ستينج وحركة ستينجر سبلاش");
  assert.equal(applyCorrections("تويت كاستينغ"), "تويت كاستينغ");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?<![؀-ۿ])ستينغ(?![؀-ۿ])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("an English headline with a dangling ampersand is blocked (INCIDENTS #836)", async () => {
  const { checkEnglish } = await import("../scripts/english-edition.ts");
  const body = "Drew McIntyre talked about his Hell in a Cell match with CM Punk during an appearance on a podcast this week. ".repeat(3);
  const input = { sourceText: body, sourceUrl: "https://example.com/a" } as any;
  assert.ok(checkEnglish({ title: "Drew McIntyre Believes WWE's Best Hell in a Cell Match Comes Down to His & One Other", body, tags: [] } as any, input).some(x => x.includes("ampersand")));
  assert.ok(!checkEnglish({ title: "Tag Team Champions Dolph Ziggler & Robert Roode Return", body, tags: [] } as any, input).some(x => x.includes("ampersand")));
});

// INCIDENTS #837: «دفته» (typo for «دفعته») reached a Jonathan Gresham story.
test("«دفته» is corrected to «دفعته» (INCIDENTS #837)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ضغوطات دفته لذلك الموقف"), "ضغوطات دفعته لذلك الموقف");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?<![؀-ۿ])دفته(?![؀-ۿ])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #838: «أنه وجهت له دعوة» (broken sentence) reached an Ethan Page story.
test("«أنه وجهت له دعوة» is corrected to «أنه تلقى دعوة» (INCIDENTS #838)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ليوضح لها بايج أنه وجهت له دعوة لإنشاء محتوى"), "ليوضح لها بايج أنه تلقى دعوة لإنشاء محتوى");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "").includes("أنه وجهت له دعوة"));
  assert.deepEqual(bad, []);
});

test("Alexa Bliss is spelled «بليس» (INCIDENTS #843)", () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "أليكسا بلس" && c.right === "أليكسا بليس"));
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
  assert.equal(names["Alexa Bliss"], "أليكسا بليس");
});

test("«يككد» is corrected to «يؤكد» and no story has it (INCIDENTS #844)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لم يككد طبيعة الإصابة"), "لم يؤكد طبيعة الإصابة");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(^|[^؀-ۿ])يككد([^؀-ۿ]|$)/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #845: «نيك بيلا», «فيكتوريا أرلن» and the English «shoulder tee» reached stories.
test("Nikki Bella / Victoria Arlen spellings and «shoulder tee» are corrected everywhere", async () => {
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "نيك بيلا" && c.right === "نيكي بيلا"));
  assert.ok(corrections.some(c => c.wrong === "فيكتوريا أرلن" && c.right === "فيكتوريا أرلين"));
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("missing 20% of the bone on her shoulder tee"), "missing 20% of the bone on her shoulder socket");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /نيك بيلا|فيكتوريا أرلن|ببعضهن من مقعده/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
  const badEn = fs.readdirSync("content/news-en").filter(f => f.endsWith(".md") && /shoulder tee/.test(fs.readFileSync(`content/news-en/${f}`, "utf-8")));
  assert.deepEqual(badEn, []);
});

test("«الموهبين» is corrected to «الموهوبين» and no story has it (INCIDENTS #846)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("برنامج الموهبين"), "برنامج الموهوبين");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(^|[^؀-ۿ])الموهبين([^؀-ۿ]|$)/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("dual verb «منحاها» is blocked and «استفادتها» corrected; no story has them (INCIDENTS #847)", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("الدروس التي استفادتها"), "الدروس التي تعلمتها");
  const issues = checkArticle("عنوان تجريبي طويل بما يكفي للفحص هنا", "العمل معها منحاها خبرة كبيرة. " + "كلام عادي مفهوم. ".repeat(60));
  assert.ok(issues.some((i: any) => i.code === "dual_form"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(^|[^؀-ۿ])(استفادتها|منحاها)([^؀-ۿ]|$)/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«إيلسوورث» is unified to «إلسورث» and the glossary has Ellsworth (INCIDENTS #848)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("جيمس إيلسوورث"), "جيمس إلسورث");
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
  assert.equal(names["James Ellsworth"], "جيمس إلسورث");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /إيلسوورث/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #853: «العظم المحجاج» / «وأسن سنكون» reached stories.
test("«المحجاج» and «وأسن» are corrected and gone from the stories", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("كسر العظم المحجاج"), "كسر عظمة محيط العين");
  assert.equal(applyCorrections("وأسن سنكون معا"), "وأننا سنكون معا");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /المحجاج|وأسن /.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #869: «مقابلة أجراها تقارير صحفية مطلعة» (a report conducting an interview) and the show name
// «موني إن ذا بانك» in 259 Arabic stories + the broken «حضوره الفعاليات».
test("show names stay English and a report cannot conduct an interview (INCIDENTS #869)", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("في عرض موني إن ذا بانك 2026"), "في عرض Money in the Bank 2026");
  assert.equal(applyCorrections("بعد مقابلة صحفية أجراها تقارير صحفية مطلعة مع الموهبة"), "بعد تقرير صحفي عن الموهبة");
  assert.equal(applyCorrections("تحدث عن حضوره الفعاليات وأجوائها"), "تحدث عن حضوره فعاليات وأجوائها");
  const issues = checkArticle("خبر عادي", "وجاء هذا التفاعل بعد مقابلة أجراها تقارير صحفية مطلعة مع الموهبة.", []);
  assert.ok(issues.some((i) => i.code === "broken_attribution"), JSON.stringify(issues));
  // the corrected sentence is clean
  const ok = checkArticle("خبر عادي", "وجاء هذا التفاعل بعد مقابلة أجراها شون روس ساب من Fightful مع الموهبة.", []);
  assert.ok(!ok.some((i) => i.code === "broken_attribution"), JSON.stringify(ok));
  // the transliterated show name is gone from every published story (title, body and tags alike)
  const bad = fs.readdirSync("content/news").filter((f) => /موني إن ذا بانك|ريسل\s*مانيا|سمر\s*سلام|رويال\s+رامبل/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|source_url|image|social_spoiler_note):.*$/gm, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #874: the glossary spellings reached stories wrong («جوردين غريس»، «نيك غيج»، «لوك جاكوبس»، «ذا سيكس»، «دا بوب»).
test("glossary spellings of Jordynne Grace, Nick Gage, Luke Jacobs, SYX and The Pope are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("عودة جوردين غريس إلى كمال الأجسام"), "عودة جوردين جريس إلى كمال الأجسام");
  assert.equal(applyCorrections("تحدث نيك غيج عن النزال"), "تحدث نيك جيج عن النزال");
  assert.equal(applyCorrections("فاز لوك جاكوبس على مارك كوفي"), "فاز لوك جيكوبز على مارك كوفي");
  assert.equal(applyCorrections("ضد فريق ذا سيكس في الحدث الرئيسي"), "ضد فريق SYX في الحدث الرئيسي");
  assert.equal(applyCorrections("وفاز دا بوب على بيغ سترونغ ميمز"), "وفاز ذا بوب على بيغ سترونغ ميمز");
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/gm, "");
    if (/جوردين غريس|نيك غيج|لوك جاكوبس|ذا سيكس|(?<![ء-ي])دا بوب/.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// Stu Grayson was written «ستيو غرايسون» in three stories while the other fourteen say «ستو غرايسون» (round 2026-10-27).
test("Stu Grayson is «ستو غرايسون» and the misspelling is corrected everywhere", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Stu Grayson"], "ستو غرايسون");
  assert.equal(applyCorrections("تحدث ستيو غرايسون عن الإصابة"), "تحدث ستو غرايسون عن الإصابة");
  // the right spelling is left alone
  assert.equal(applyCorrections("تحدث ستو غرايسون عن الإصابة"), "تحدث ستو غرايسون عن الإصابة");
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    // a pinned permalink keeps the old address on purpose
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|source_url|image):.*$/gm, "");
    if (/ستيو غرايسون/.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// INCIDENTS #883: the federation was written in Arabic letters («اتحاد رينغ أوف هونر») although the style guide says
// federations stay English, «Gabe» of the WWE ID program was given Gabe Kidd's surname, and «being pushed in ROH»
// became «الحصول على دفعات» (payments).
test("ROH, Gabe Sapolsky and «push» are corrected instead of published", async () => {
  const { applyCorrections, checkArticle, BLOCKING_QA_CODES } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("انضم إلى اتحاد رينغ أوف هونر في 2021"), "انضم إلى اتحاد ROH في 2021");
  assert.equal(applyCorrections("قدم اتحاد رينغ أوف هونر (ROH) عرضا"), "قدم اتحاد ROH عرضا");
  assert.equal(applyCorrections("انتقلت الإجراءات إلى جيب كيد، المسؤول عن برنامج WWE ID"), "انتقلت الإجراءات إلى جيب سابولسكي، المسؤول عن برنامج WWE ID");
  assert.equal(applyCorrections("يفضل الحصول على دفعات في عروض ROH"), "يفضل الحصول على دور أكبر في عروض ROH");
  assert.equal(applyCorrections("عندما عرض النتائج على مكمان، ذكره بأسئلته السابقة"), "عندما عرض النتائج على مكمان، أعاد إلى ذهنه أسئلته السابقة");
  // the QA codes block the same mistakes when the corrections list is not loaded
  for (const code of ["federation_arabic_name", "wrong_gabe", "push_as_payments"]) assert.ok(BLOCKING_QA_CODES.includes(code), code);
  const issues = checkArticle("تحدث بيشوب كاون", "قال إنه يفضل الحصول على دفعات في عروض ROH، وذكر أن جيب كيد هو المسؤول عن برنامج WWE ID.", []);
  assert.ok(issues.some((i: { code: string }) => i.code === "push_as_payments"));
  assert.ok(issues.some((i: { code: string }) => i.code === "wrong_gabe"));
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|source_url|image):.*$/gm, "");
    if (/رينغ أوف هونر|رينج أوف هونر|جيب كيد، المسؤول عن برنامج WWE ID|الحصول على دفعات في عروض/.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// INCIDENTS #898: the glossary mapped Dragon Gate / RevPro / Stardom to Arabic letters, so the bot published
// «دراغون غيت» / «ريف برو» / «ستاردوم» in 44 stories, and a «نتائج نزاعات» typo sat in the social notes.
test("federation names stay in Latin letters and «نتائج نزاعات» is corrected", async () => {
  const { applyCorrections, checkArticle, BLOCKING_QA_CODES } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  for (const n of ["Dragon Gate", "RevPro", "Stardom", "Self Made Pro", "Tokyo Joshi Pro-Wrestling", "Jersey Championship Wrestling"]) assert.equal(glossary[n], n, n);
  assert.equal(glossary["Major League Wrestling"], "MLW");
  assert.equal(glossary["Game Changer Wrestling"], "GCW");
  assert.equal(glossary["Over The Top Wrestling"], "OTT");
  assert.equal(applyCorrections("في عرض دراغون غيت مع ريف برو وستاردوم"), "في عرض Dragon Gate مع RevPro وStardom");
  assert.equal(applyCorrections("نتائج نزاعات العرض"), "نتائج نزالات العرض");
  assert.equal(applyCorrections("وقال دويكيكد عبر برنامج اتحاد بيوند"), "وقال Dropkickd عبر برنامج Beyond");
  assert.ok(BLOCKING_QA_CODES.includes("federation_arabic_name"));
  const issues = checkArticle("خبر", "شارك في عرض ريف برو ثم ظهر في ستاردوم.", []);
  assert.ok(issues.some((i: { code: string }) => i.code === "federation_arabic_name"));
  // and no published story keeps the Arabic spelling of a federation
  const bad: string[] = [];
  for (const dir of ["content/news", "content/news-en", "content/shows", "content/nostalgia"]) {
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
      const text = fs.readFileSync(`${dir}/${f}`, "utf-8").replace(/^permalink:.*$/gm, "")
        // the spoiler note is the classifier's own reasoning for the social bot, never on the page (INCIDENTS #973)
        .replace(/^social_spoiler_note:.*$/gm, "");
      if (/دراغون غيت|ريف برو|ستاردوم|ميجر ليج ريسلينج|جيم تشينجر ريسلينج|سيلف ميد برو|نتائج نزاعات/.test(text)) bad.push(`${dir}/${f}`);
    }
  }
  assert.deepEqual(bad, []);
});

// INCIDENTS #900: «مهرجان» رجعت للموقع 27 مرة في أخبار المصارعة لأن الـautoFix كان بيمسك الكلمة
// لوحدها بس، فـ«لمهرجانها» و«مهرجان Heatwave» عدّوا. القاعدة دلوقتي: «عرض» دايمًا، وممنوعة بالـQA.
test("«مهرجان» للعروض بيتصلح لـ«عرض» وممنوع في الأخبار (INCIDENTS #900)", async () => {
  const { applyCorrections, checkArticle, BLOCKING_QA_CODES, RETRYABLE_QA_CODES } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("احتفل لمهرجانها الكبير"), "احتفل لعرضها الكبير");
  assert.equal(applyCorrections("خلال مهرجان Heatwave"), "خلال عرض Heatwave");
  assert.equal(applyCorrections("في المهرجان All In"), "في العرض All In");
  assert.equal(applyCorrections("منصة دويكيكد"), "منصة Dropkickd");
  // الأفلام مش عروض مصارعة: «المهرجانات السينمائية» تفضل زي ما هي
  assert.equal(applyCorrections("حقق نجاحا في المهرجانات السينمائية"), "حقق نجاحا في المهرجانات السينمائية");
  for (const code of ["banned_word_festival"]) {
    assert.ok(BLOCKING_QA_CODES.includes(code), code);
    assert.ok(RETRYABLE_QA_CODES.includes(code), code);
  }
  const issues = checkArticle("عنوان واضح عن العرض", "أقيمت المواجهة في مهرجان Heatwave وسط جماهير كبيرة. ".repeat(8));
  assert.ok(issues.some((i: { code: string }) => i.code === "banned_word_festival"));
  // ولا خبر منشور فيه «مهرجان» بمعنى عرض (سطور الـpermalink/slug مش نص ظاهر)
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|slug|source_url|image):.*$/gm, "");
    if (/(?:ب|ل|ال|بال|لل|كال)?مهرجان(?:ها|ه|هم|ي|نا)?(?![ء-ي])/.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// INCIDENTS #906: «started working for the WWF in 1987» اتكتبت «بدأ مسيرته في عالم المصارعة عام 1987»،
// وبروس بريتشارد بدأ فعلا في المصارعة وعمره 10 سنوات عام 1973. القاعدة: سنة المسيرة لازم تكون من
// جملة في المصدر عن بداية المسيرة، وإلا السنة بتتشال قبل النشر.
test("a career-start year the source never gives is dropped (INCIDENTS #906)", async () => {
  const { careerStartNotInSource } = await import("../scripts/news-qa");
  const prichard = "Prichard began his professional wrestling career at just 10 years old, starting by selling posters for Paul Boesch's Houston Wrestling in 1973. He started working for the then-WWFW in 1987, occasionally as an announcer, before creating his Brother Love gimmick.";
  assert.equal(
    careerStartNotInSource("بدأ بريتشارد مسيرته الطويلة في عالم المصارعة عام 1987، واشتهر بشخصية Brother Love.", prichard),
    "بدأ بريتشارد مسيرته الطويلة في عالم المصارعة، واشتهر بشخصية Brother Love.");
  // مصدر بيقول بداية المسيرة نصاً: السنة تفضل
  const aja = "Aja Kong began her career in 1986 and won titles everywhere.";
  assert.equal(careerStartNotInSource("كونغ التي بدأت مسيرتها عام 1986 وحققت ألقابا كثيرة.", aja), "كونغ التي بدأت مسيرتها عام 1986 وحققت ألقابا كثيرة.");
  // والخبر المنشور نفسه مبقاش فيه السنة الغلط
  const prichardFile = "content/news/20261028023753-تطورات-مهمة-حول-مستقبل-بروس-بريتشارد-في-wwe.md";
  if (fs.existsSync(prichardFile)) { // deleted after 30 days (INCIDENTS #1481, #1567)
    const story = fs.readFileSync(prichardFile, "utf-8");
    assert.doesNotMatch(story, /بدأ[^.]{0,40}مسيرته[^.]{0,40}عام\s+1987/);
    assert.match(story, /التحق باتحاد WWF عام 1987/);
  }
  // والقاعدة موجودة في الدليل اللي بيتقرا لجيميناي وفي برومبت المدقق
  const guide = fs.readFileSync("editorial/style-guide.md", "utf-8");
  assert.match(guide, /started working for the WWF in 1987/);
  const { proofreadPrompt } = await import("../scripts/editorial.ts");
  const prompt = proofreadPrompt({ title: "عنوان", body: "متن", tags: [] } as any, "t", "s", "", []);
  assert.match(prompt, /started working for the WWF in 1987/);
});

// INCIDENTS #909: «كتّاب» (بشدّة/تشكيل) وصل للخبر ووصل الـQA غص نهاية الكلمة «كت».
// القاعدة: الكلمة المكتملة «كتاب»، والتشكيل ممنوع، والتصحيح التلقائي بيطبقها قبل النشر.
test("the shadda'd writer word «كتّاب» is corrected to «كتاب» (INCIDENTS #909)", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ويقال إن كتّاب عرض WWE NXT يخضعون لإشرافه"), "ويقال إن كتاب عرض WWE NXT يخضعون لإشرافه");
  const issues = checkArticle("تطورات مهمة حول مستقبل بروس بريتشارد في WWE", "ويقال إن كتّاب عرض WWE NXT يخضعون لإشرافه أيضا.");
  assert.ok(issues.some((i: { code: string }) => i.code === "truncated_word"));
  const corrections = JSON.parse(fs.readFileSync("editorial/corrections.json", "utf-8")).corrections as { wrong: string; right: string }[];
  assert.ok(corrections.some(c => c.wrong === "كتّاب" && c.right === "كتاب"));
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/gm, "");
    if (text.includes("كتّاب")) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// Round 2026-10-28: a story said «عاد إلى الأحداث» (returned to events), «نزال سلح بسلاح» (Weapons
// Wild read word by word), «أوريان كونورز» and «تشارلي دمبسي» — four spellings/phrasings that reached
// the site twice. They are correction rules now, so the same words can never be published again.
test("return to the ring, Weapons Wild and two name spellings are corrected (round 2026-10-28)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("عاد تشانينج لورينزو إلى الأحداث من جديد"), "عاد تشانينج لورينزو إلى الحلبة من جديد");
  assert.equal(applyCorrections("عاد إلى الأحداث بعد غياب طويل"), "عاد إلى الحلبة بعد غياب طويل");
  assert.equal(applyCorrections("يتواجهان في نزال سلح بسلاح"), "يتواجهون في نزال أسلحة مفتوحة");
  assert.equal(applyCorrections("أوريان كونورز وتشارلي دمبسي"), "أوريا كونورز وتشارلي ديمبسي");
  assert.equal(applyCorrections("فريق برايت رايت المكون من ليكسيس كينغ"), "فريق بيرثرايت المكون من ليكسيس كينغ");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Charlie Dempsey"], "تشارلي ديمبسي");
  assert.equal(glossary["Uriah Connors"], "أوريا كونورز");
  assert.equal(glossary["Shiloh Hill"], "شايلو هيل");
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/gm, "");
    if (/عاد إلى الأحداث|إلى الأحداث من جديد|نزال سلح بسلاح|أوريان كونورز|تشارلي دمبسي|برايت رايت/.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// The copy editor must look for these mistakes itself (the rules above only catch the exact wording).
test("the proofreading prompt names the new mistakes to look for (round 2026-10-28)", async () => {
  const { proofreadPrompt } = await import("../scripts/editorial");
  const prompt = proofreadPrompt({ title: "عنوان", body: "متن", tags: [] } as any, "t", "s", "", []);
  assert.match(prompt, /«عاد إلى الحلبة» مش «عاد إلى الأحداث»/);
  assert.match(prompt, /Weapons Wild Match ← «نزال أسلحة مفتوحة»/);
  assert.match(prompt, /اسم مصارع مختلط عربي وإنجليزي/);
  const guide = fs.readFileSync("editorial/style-guide.md", "utf-8");
  assert.match(guide, /«شيلوه Hill»/);
});

// Round 2026-10-28: «حضور مسؤولي وارنر براذرز عرض AEW Dynamite» — the headline lost «في» before the show's
// name and read broken. The check blocks the shape; the style guide and the writer prompt carry the rule.
test("a title that drops the preposition before a show name is blocked (round 2026-10-28)", async () => {
  const { titleMissingPreposition } = await import("../scripts/news-qa");
  assert.equal(
    titleMissingPreposition("توني خان يكشف عن اجتماعه مع فريق سكاي دانس وحضور مسؤولي وارنر براذرز عرض AEW Dynamite الليلة"),
    "وحضور مسؤولي وارنر براذرز عرض");
  for (const ok of [
    "توني خان يكشف عن اجتماعه مع فريق سكاي دانس وحضور مسؤولي وارنر براذرز في عرض AEW Dynamite الليلة",
    "حضور جماهيري كبير في عرض الرو الليلة",
    "حضور عرض الرو الليلة",
    "حضور أسطوري لسي ام بانك وكودي رودز وراندي أورتن وشراسة الألقاب تشعل عرض Smackdown المقبل",
    "توني خان يؤكد حضور مسؤولي WBD لعرض AEW Dynamite ويكرر حماسه",
  ]) assert.equal(titleMissingPreposition(ok), null, ok);
  // the story this round fixed keeps the same URL and a complete headline
  const tonyFile = "content/news/20261028051051-توني-خان-يكشف-عن-اجتماعه-مع-فريق-سكاي-دانس-وحضور-مسؤولي-وارنر-براذرز-عرض-aew-dynamite-الليلة.md";
  if (fs.existsSync(tonyFile)) { // deleted after 30 days (INCIDENTS #1481, #1567)
    const story = fs.readFileSync(tonyFile, "utf-8");
    assert.match(story, /title: "[^"]*وحضور مسؤولي وارنر براذرز في عرض AEW Dynamite الليلة"/);
    assert.match(story, /permalink: "\/news\/توني-خان-يكشف-عن-اجتماعه-مع-فريق-سكاي-دانس-وحضور-مسؤولي-وارنر-براذرز-عرض-aew-dynamite-الليلة\/index\.html"/);
  }
});

// «illness-related» was written «أسباب صحية ومرضية» (Vaquer story, round 2026-10-28): two words for one meaning.
test("«أسباب صحية ومرضية» is corrected to «أسباب مرضية» (round 2026-10-28)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("غياب فاكير يعود لأسباب صحية ومرضية"), "غياب فاكير يعود لأسباب مرضية");
  const bad = fs.readdirSync("content/news").filter((f) => f.endsWith(".md") && /صحية ومرضية/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// A blockquote that is only a fragment — «> "out indefinitely."» — is not a quoted statement (round 2026-10-28).
test("an English blockquote of a fragment is blocked (round 2026-10-28)", async () => {
  const { checkEnglish } = await import("../scripts/english-edition.ts");
  const input = { sourceText: "x".repeat(900), sourceUrl: "https://example.com/a" } as any;
  const body = "New reports have emerged regarding the absence of Stephanie Vaquer from WWE programming and what follows. ".repeat(2) + "\n\n> \"out indefinitely.\"\n";
  assert.ok(checkEnglish({ title: "Stephanie Vaquer Out Indefinitely", body, tags: [] } as any, input).some((x: string) => x.includes("fragment")));
  const full = "New reports have emerged regarding the absence of Stephanie Vaquer from WWE programming and what follows. ".repeat(2) + "\n\n> \"I just got back from Los Angeles, I had a great visit out there with the Skydance team.\"\n";
  assert.ok(!checkEnglish({ title: "Stephanie Vaquer Out Indefinitely", body: full, tags: [] } as any, input).some((x: string) => x.includes("fragment")));
});

// Round 2026-10-28: «حلقة خاصة من عرض» reached three older published stories even after the writer-prompt,
// style-guide and correction rules were added — the phrase-level rule only matched the «عرض» template, so the
// real-world shapes («… على حلقة خاصة من WWE SmackDown») stayed. The correction is a phrase rule, and the
// content scan now guards the forbidden wording everywhere it can still appear.
test("«حلقة خاصة من عرض» is corrected and never survives in published stories (round 2026-10-28)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("خاضت المصارعة حلقة خاصة من عرض WWE SmackDown"), "خاضت المصارعة عرض خاص من WWE SmackDown");
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/gm, "");
    if (/حلقة خاصة/.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// Round 2026-10-28: the Mexican National Heavyweight Championship lost its «الوطنية» in an Arabic story — «بطولة المكسيك
// للوزن الثقيل» is the CMLL World title's short form, not this one. The team's pequeños (Pequeño Volador Jr., Kaligua,
// Galaxy, Pequeño Sky Team) were missing from the glossary too, so every story spelled them differently.
test("the Mexican National title keeps «الوطنية», and the CMLL pequeños are in the glossary (round 2026-10-28)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["CMLL Mexican National Heavyweight Championship"], "بطولة المكسيك الوطنية للوزن الثقيل");
  assert.equal(glossary["Pequeño Volador Jr."], "بيكينيو فولادور جونيور");
  assert.equal(glossary["Kaligua"], "كاليجوا");
  assert.equal(glossary["Galaxy"], "غالاكسي");
  assert.equal(applyCorrections("انتزع إسفينخي لقب بطولة المكسيك للوزن الثقيل"), "انتزع إسفينخي لقب بطولة المكسيك الوطنية للوزن الثقيل");
  // the full name is not rewritten into itself
  assert.equal(applyCorrections("لقب بطولة المكسيك الوطنية للوزن الثقيل"), "لقب بطولة المكسيك الوطنية للوزن الثقيل");
  const bad = fs.readdirSync("content/news").filter((f) => f.endsWith(".md") && /بطولة المكسيك للوزن الثقيل/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/gm, "")));
  assert.deepEqual(bad, []);
});

// Round 2026-10-28: «NJPW Power Struggle» was transliterated «باور ستراجل» in nine published stories — a show name is
// part of the English media brand and transliterating it loses the search entirely. A deterministic correction now
// rewrites it on every article, and the published archive is scanned so it cannot come back.
test("show names stay English: «باور ستراجل» is corrected everywhere (round 2026-10-28)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("في عرض NJPW باور ستراجل يوم 3 نوفمبر"), "في عرض NJPW Power Struggle يوم 3 نوفمبر");
  // idempotent: the approved English form is left alone
  assert.equal(applyCorrections("عرض NJPW Power Struggle يوم 3 نوفمبر"), "عرض NJPW Power Struggle يوم 3 نوفمبر");
  // the cause: the names glossary itself carried the transliteration, and it is sent to Gemini with every story
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Power Struggle"], "Power Struggle");
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter((x) => x.endsWith(".md"))) {
    const text = fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/gm, "");
    if (/باور ستراجل/.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// INCIDENTS #936: «نزالتها» (not a word), «ركلات خارقة» for superkicks, «لا تمنع تجنب» (double negative that flips the
// meaning) in Arabic stories, and «mutting» for «muting» in an English one.
test("«نزالتها», «ركلات خارقة», «لا تمنع تجنب» are corrected and English misspellings block the edition (INCIDENTS #936)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وعقب نزالتها ضد بيكي لينش"), "وعقب نزالها ضد بيكي لينش");
  assert.equal(applyCorrections("وتعرضت لركلات خارقة في وجهي"), "وتعرضت لركلات سوبر كيك في وجهي");
  assert.equal(applyCorrections("محاولاته لا تمنع تجنب المساءلة"), "محاولاته لا تعفي من المساءلة");
  const { checkEnglish, EN_MISSPELLED } = await import("../scripts/english-edition.ts");
  const input = { sourceText: "Netflix censored Liv Morgan on the RAW replay. ".repeat(20), sourceUrl: "https://www.ringsidenews.com/x", arabicTitle: "x", arabicBody: "x" } as any;
  const body = "Netflix has been editing WWE replays recently, and Liv Morgan became the latest wrestler to face this treatment during the October 26 episode of WWE RAW, with mutting sound during another incident.";
  assert.ok(checkEnglish({ title: "Netflix Censors Liv Morgan During WWE RAW Replay", body, tags: [] } as any, input).includes("misspelled word"));
  assert.ok(!checkEnglish({ title: "Netflix Censors Liv Morgan During WWE RAW Replay", body: body.replace("mutting sound", "muting the sound"), tags: [] } as any, input).includes("misspelled word"));
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news").filter(f => f.endsWith(".md"))) {
    if (/نزالتها|نزالتهم|ركلات خارقة|ركلة خارقة|لا [تي]منع تجنب/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/gm, ""))) bad.push(f);
  }
  for (const f of fs.readdirSync("content/news-en").filter(f => f.endsWith(".md"))) {
    if (EN_MISSPELLED.test(fs.readFileSync(`content/news-en/${f}`, "utf-8").replace(/^(slug|source_url|permalink):.*$/gm, ""))) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

// INCIDENTS #952: literal translations in the Cena, Fletcher, Toni Storm and Asuka stories
test('teases are «تلميحات», and the guide names the literal phrases to avoid', async () => {
  const { applyCorrections } = await import('../scripts/news-qa');
  assert.equal(applyCorrections('من خلال هذه الأدوار التشويقية حتى تعود'), 'من خلال هذه التلميحات التشويقية حتى تعود');
  const guide = fs.readFileSync("editorial/style-guide.md", "utf-8");
  for (const s of ["«مصارع احتياطي لم يكن من المقرر أن يشارك»", "«انتقل للحديث عن نفسه»", "«حي كيتا»"]) assert.ok(guide.includes(s), s);
});

// INCIDENTS #992: «أحدث عرض من بودكاسته» (Booker T story) slipped past «أحدث عرض من بودكاست» because the pronoun is joined to the word;
// and «bumps» became «ضربات» in the Jack Perry story
test('a podcast has episodes even with a pronoun joined, and bumps are «سقطات» in the guide', async () => {
  const { applyCorrections } = await import('../scripts/news-qa');
  assert.equal(applyCorrections('وأوضح خلال أحدث عرض من بودكاسته قائلا'), 'وأوضح خلال أحدث حلقة من بودكاسته قائلا');
  assert.equal(applyCorrections('في عرض من بودكاستها'), 'في حلقة من بودكاستها');
  assert.equal(applyCorrections('في عرض من البودكاست'), 'في حلقة من البودكاست');
  const guide = fs.readFileSync("editorial/style-guide.md", "utf-8");
  assert.ok(guide.includes("«سقطة / سقطات»"));
});

// INCIDENTS #994: «لاري دو كيد» (Laredo Kid) and «عرض تلفزيونية» slipped into the AAA results and NXT Halloween Havoc stories
test('Laredo Kid is spelled one way and a TV episode is «حلقة»', async () => {
  const { applyCorrections } = await import('../scripts/news-qa');
  assert.equal(applyCorrections('ضد تاكوما ولاري دو كيد.'), 'ضد تاكوما ولاريدو كيد.');
  assert.equal(applyCorrections('يشبه عرض تلفزيونية طويلة'), 'يشبه حلقة تلفزيونية طويلة');
});

test('نيوزلندا ← نيوزيلندا (INCIDENTS #996)', async () => {
  const { applyCorrections } = await import('../scripts/news-qa');
  assert.equal(applyCorrections('لقاء صحفي في نيوزلندا.'), 'لقاء صحفي في نيوزيلندا.');
});

// INCIDENTS #997: bare «هوغان» next to «هوجان», «بطولتنا» in third person, present-tense verb in a past sentence
test("Hogan spelling and the 997 phrase fixes are applied (INCIDENTS #997)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("زوجة هوغان"), "زوجة هوجان");
  assert.equal(applyCorrections("تركت ذلك وتعتنق الديانة المسيحية منذ عشرين عاما"), "تركت ذلك واعتنقت المسيحية منذ عشرين عاما");
  assert.equal(applyCorrections("بالاحترام الذي تستحقه بطولتنا"), "بالاحترام الذي تستحقه بطولته");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /هوغان/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|source_url|slug):.*$/gm, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #998: «يلمح لاستهدف» (missing preposition, verb instead of noun) in a headline
test("«يلمح لاستهدف» becomes «يلمح إلى استهداف»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("رويس كيز يلمح لاستهدف فريق"), "رويس كيز يلمح إلى استهداف فريق");
});

// INCIDENTS #1006: «لانه» without the hamza
test("«لانه» becomes «لأنه» and «لانهيار» is left alone (INCIDENTS #1006)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("حافظ على مسيرته لانه كان قادرا"), "حافظ على مسيرته لأنه كان قادرا");
  assert.equal(applyCorrections("تعرض لانهيار في الرئة"), "تعرض لانهيار في الرئة");
});

// INCIDENTS #1007: «توموكو» for Tohoku, «ملهم وفي الوقت نفسه»
test("Tohoku and «ملهما» fixes are applied (INCIDENTS #1007)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بطل توموكو للوزن"), "بطل توهوكو للوزن");
  assert.equal(applyCorrections("كان ملهم وفي الوقت نفسه مرهقا"), "كان مصدر إلهام وفي الوقت نفسه مرهقا");
});

// INCIDENTS #1008: «ويجدر الإشارة», «أثار خسارة»
test("verb gender fixes for «تجدر الإشارة» and «أثارت خسارة» (INCIDENTS #1008)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ويجدر الإشارة إلى أن"), "وتجدر الإشارة إلى أن");
  assert.equal(applyCorrections("أثار خسارة سي ام بانك تفاعلا"), "أثارت خسارة سي ام بانك تفاعلا");
});

// INCIDENTS #1009: first-person verb left in a third-person headline, and a name missing its last word.
test("«وألجأ» and the short Lei Ying Lee name are corrected (INCIDENTS #1009)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("صديق مقرب وألجأ إليه دائما لطلب النصيحة"), "صديق مقرب ويلجأ إليه دائما لطلب النصيحة");
  assert.equal(applyCorrections("لي يينغ لا تزال مرتبطة بعقد"), "لي يينغ لي لا تزال مرتبطة بعقد");
});

test("Rihanna is not written «بريانا» (INCIDENTS #1013)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("يلتقون بريانا في لقاء مفاجئ"), "يلتقون ريانا في لقاء مفاجئ");
});

// INCIDENTS #1021: «لاستزفازه» / «صفوره» / «تكون تحالف» reached three Big Cass / Royce Keys stories.
test("letter-swap typos from the Nov 2 Big Cass / Royce Keys stories are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لاستزفازه"), "لاستفزازه");
  assert.equal(applyCorrections("ما يعلق بذهنه منذ صفوره"), "ما يعلق بذهنه منذ صغره");
  assert.equal(applyCorrections("تكون تحالف مؤخرا مع إيثان"), "كون تحالفا مؤخرا مع إيثان");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لاستزفازه|منذ صفوره|تكون تحالف/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1033: «وارتلي جاكسون» (missing ه) in NJPW results.
test("«وارتلي جاكسون» is corrected to «وهارتلي جاكسون» (INCIDENTS #1033)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ريوهي أويوا وارتلي جاكسون"), "ريوهي أويوا وهارتلي جاكسون");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /وارتلي/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1035: «روب إكس» / «ياسدا» / «يوجيرو تاكا» (cut) reached NJPW stories.
test("Robbie X, Yasuda and Yujiro Takahashi are spelled the glossary way (INCIDENTS #1035)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("فوز روب إكس وماساتورا ياسدا على يوجيرو تاكا"), "فوز روبي إكس وماساتورا ياسودا على يوجيرو تاكاهاشي");
  assert.equal(applyCorrections("يوجيرو تاكاهاشي"), "يوجيرو تاكاهاشي");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /روب إكس|ياسدا|يوجيرو تاكا(?![؀-ۿ])/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1038: «رويس getKeys» / «رويس كيس» / «حاول غازلها» / «ويبقى مالم يعلم» reached stories.
test("code identifiers inside Arabic text are blocked and the #1038 mistakes are corrected", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("قبل مواجهة رويس getKeys أمام سولو"), "قبل مواجهة رويس كيز أمام سولو");
  assert.equal(applyCorrections("حاول غازلها مرارا"), "حاول مغازلتها مرارا");
  assert.equal(applyCorrections("ويبقى مالم يعلم ما إذا"), "ويبقى من غير المعروف ما إذا");
  assert.ok(checkArticle("عنوان", "قبل مواجهة رويس getKeys أمام سولو سيكوا في عرض RAW").some(i => i.code === "code_identifier_in_text"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /getKeys|رويس كيس|حاول غازلها|مالم يعلم/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^(permalink|image):.*$/gm, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1038: one transient GitHub 5xx while reading the state file made the reel-state save fail and lose results.
test("save-reel-state retries transient GitHub errors instead of failing", () => {
  const src = fs.readFileSync("scripts/save-reel-state.ts", "utf-8");
  assert.match(src, /transient\(response\.status\)/);
  assert.match(src, /transient\(result\.status\)/);
});

// INCIDENTS #1039: «الانتقادات والانكشافات» (odd word) in a John Cena Classic story.
test("«الانكشافات» is corrected to «الانتقادات» (INCIDENTS #1039)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("قوبلت بالانتقادات والانكشافات"), "قوبلت بالانتقادات والانتقادات");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /الانكشافات/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("«ضربة رلوبة» and «فساد العرض» are corrected (INCIDENTS #1040)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ووجه ضربة رلوبة قاضية"), "ووجه ضربة هيلوفا كيك قاضية");
  assert.equal(applyCorrections("يتسبب في فساد العرض بأكمله"), "يتسبب في إفساد العرض بأكمله");
});

test("«أسفك دماء» and «العصوبة» are corrected (INCIDENTS #1041)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لا أحد أسفك دماء الفريق"), "لا أحد سفك دماء الفريق");
  assert.equal(applyCorrections("وبقية أفراد العصوبة"), "وبقية أفراد العصابة");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /أسفك|العصوبة/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("«تيخانا بامب» and «أدواته التشجيعية» are corrected (INCIDENTS #1043)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بتنفيذ حركة تيخانا بامب على سينا"), "بتنفيذ حركة تيهانا بومب على سينا");
  assert.equal(applyCorrections("وتشتري أدواته التشجيعية"), "وتشتري منتجاته");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /تيخانا بامب|أدواته التشجيعية/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("«تسوجي ويوتا تسوجي» is corrected to «يوتو آيس» (INCIDENTS #1044)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("انتقد كلا من تسوجي ويوتا تسوجي"), "انتقد كلا من تسوجي ويوتو آيس");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /كلا من تسوجي ويوتا تسوجي/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("«الثنائي التقى الثنائي» is corrected (INCIDENTS #1045)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("يذكر أن الثنائي التقى الثنائي في ثلاث مواجهات"), "يذكر أن الثنائي التقى في ثلاث مواجهات");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /الثنائي التقى الثنائي/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1063
test("round 1063 corrections apply", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("على طريقتة الخاصة"), "على طريقته الخاصة");
  assert.equal(applyCorrections("مع ترينت أسبورن"), "مع ترينت أوسبورن");
});

// INCIDENTS #1064
test("round 1064 corrections apply", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("رغم الهتافات رغم حديثه كشخصية محبوبة"), "رغم الهتافات أثناء حديثه كشخصية محبوبة");
});

// INCIDENTS #1065
test("round 1065 corrections apply", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ولا تمتالك الكثير"), "ولا تمتلك الكثير");
  assert.equal(applyCorrections("ستة تسجلات قائمة"), "ستة تسجيلات قائمة");
  assert.equal(applyCorrections("في كارديف بويلز"), "في كارديف في ويلز");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /تمتالك|تسجلات|كارديف بويلز/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("same 3-word phrase twice in a sentence is blocked (INCIDENTS #1065)", async () => {
  const { checkArticle } = await import("../scripts/news-qa");
  const body = "نقل إلى الطوارئ بعد شعوره بضيق شديد في التنفس بعد شعوره بضيق التنفس بسبب انهيار الرئة أثناء النزال في العرض الأخير مع شقيقه والفريق كله. ".repeat(2);
  const r = checkArticle("عنوان واضح للخبر هنا", body);
  assert.ok(JSON.stringify(r).includes("repeated_phrase"));
});

// INCIDENTS #1066
test("round 1066 corrections apply", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وقد أنعيت أو لعنت بذكاء"), "وقد حظيت أو ابتليت بذكاء");
  assert.equal(applyCorrections("أصبحت تايا مصارعة في سوق الأحرار رسميا"), "أصبحت تايا مصارعة بلا عقد رسميا");
  assert.equal(applyCorrections("تايا تصبح مصارعة بعد رفض"), "تايا تصبح مصارعة بلا عقد بعد رفض");
});

// INCIDENTS #1067
test("round 1067 corrections apply", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("في فيديو عبر منصة كيميو"), "في فيديو عبر منصة كاميو");
  assert.equal(applyCorrections("شخص أعلن للتو عن ميوله أمام عائلته"), "شخص أعلن للتو عن مثليته أمام عائلته");
  assert.equal(applyCorrections("لشخص أعلن ميوله"), "لشخص أعلن مثليته");
});

test("INCIDENTS #1068: «أريد لكم ذلك الوجه» → «أريد أن ألكم ذلك الوجه»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وكل ما في الأمر أنني أريد لكم ذلك الوجه"), "وكل ما في الأمر أنني أريد أن ألكم ذلك الوجه");
});

test("INCIDENTS #1069: a period compared with itself is blocked", async () => {
  const { checkArticle, BLOCKING_QA_CODES } = await import("../scripts/news-qa");
  assert.ok(BLOCKING_QA_CODES.includes("period_vs_itself"));
  const bad = "علق مارك شابيرو على نتائج الربع الثالث من عام 2026 يوم الأربعاء. وأوضح أن تراجع إيرادات WWE بنسبة 1% مقارنة بالربع الثالث من عام 2026 يعود إلى انخفاض مبيعات العرض الكبير في الصيف الماضي كما قالت الشركة. ".repeat(1);
  assert.ok(checkArticle("عنوان واضح للخبر هنا", bad).some(i => i.code === "period_vs_itself"));
  const good = bad.replace("مقارنة بالربع الثالث من عام 2026", "مقارنة بالربع الثالث من العام الماضي");
  assert.ok(!checkArticle("عنوان واضح للخبر هنا", good).some(i => i.code === "period_vs_itself"));
});

test("INCIDENTS #1071: «مصاربو/مصاربي» → «مصارعو/مصارعي»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("مصاربو الاتحادات المستقلة يبدون آراءهم"), "مصارعو الاتحادات المستقلة يبدون آراءهم");
  assert.equal(applyCorrections("آراء مصاربي الاتحادات"), "آراء مصارعي الاتحادات");
});

// INCIDENTS #1073: «تكساس للموت» / «السول روكا» reached stories.
test("Texas Death stays English and «السول» loses its extra «ال»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("نزال تكساس للموت ونزال تكساس ديث"), "نزال Texas Death ونزال Texas Death");
  assert.equal(applyCorrections("ظهرت السول روكا"), "ظهرت سول روكا");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /تكساس (للموت|ديث)|السول روكا/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1074: dropped letters in verbs («دافت», «لتقى») and «اللاعب المحتفظ».
test("dropped-letter verbs and «اللاعب المحتفظ» are corrected", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("دافت البطلة عن لقبها"), "دافعت البطلة عن لقبها");
  assert.equal(applyCorrections("لتقى الثنائي"), "التقى الثنائي");
  assert.equal(applyCorrections("الفائز واللاعب المحتفظ باللقب"), "الفائز والمصارع المحتفظ باللقب");
});

test("INCIDENTS #1074: Dax Harwood and Blood & Guts spellings", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("على داكس هارود"), "على داكس هاروود");
  assert.equal(applyCorrections("نزال مينز بلود أند غاتس"), "نزال Blood & Guts للرجال");
});

// INCIDENTS #1075: Okada/Fletcher/Wardlow/Knight written as «كاوس وكاتسويوري شيباتا».
test("INCIDENTS #1075: Don Callis Family opponents are not «كاوس وكاتسويوري شيباتا»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ضد كاوس وكاتسويوري شيباتا وآخرين"), "ضد كازوتشيكا أوكادا وكايل فليتشر وواردلو وكيفن نايت وآخرين");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /كاوس وكاتسويوري شيباتا/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1076: dual forms («موقعتين», «شريكتين», «عودا») inside a quote.
test("INCIDENTS #1076: dual forms in quotes become plural", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("لم نكن موقعتين ولم نكن شريكتين، عودا مرة أخرى"), "لم نكن موقعات ولم نكن شريكات، عودوا مرة أخرى");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /لم نكن (موقعتين|شريكتين)|عودا مرة أخرى/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1093: Liv Morgan is the Women's World Champion, not «بطلة WWE للسيدات».
test("Liv Morgan's title keeps «العالمية» (INCIDENTS #1093)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("مواجهة بطلة WWE للسيدات ليف مورغان"), "مواجهة بطلة العالم للسيدات ليف مورغان"); // «العالمية» form dropped by the style guide (INCIDENTS #1687, #1799)
});

// INCIDENTS #1107: «Mone's» / «make Mone cry» (accent dropped from the surname alone) and «مجالات بث عروض اللياقة».
test("Moné keeps its accent also as a surname alone, and the stray «بث» is corrected (INCIDENTS #1107)", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("criticizing Mone's status"), "criticizing Moné's status");
  assert.equal(fixEnglishNames("make Mone cry"), "make Moné cry");
  assert.equal(fixEnglishNames("Mercedes Mone and Moné"), "Mercedes Moné and Moné");
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("من مجالات بث عروض اللياقة البدنية والتشجيع"), "من مجالات اللياقة البدنية والتشجيع");
  const bad = fs.readdirSync("content/news-en").filter(f => /\bMone(?![\wé])/.test(fs.readFileSync(`content/news-en/${f}`, "utf-8").replace(/^---\n[\s\S]*?\n---\n/, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1108: «صالة قاعة إيه إن بي» (glossary gives «قاعة X», Gemini added «صالة» before it).
test("«صالة قاعة» is collapsed to «قاعة» and no story keeps it (INCIDENTS #1108)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("مباشر من صالة قاعة إيه إن بي بالرياض"), "مباشر من قاعة إيه إن بي بالرياض");
  const bad = fs.readdirSync("content/news").filter(f => fs.readFileSync(`content/news/${f}`, "utf-8").includes("صالة قاعة"));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1120: «وحصولهم لبطولة NXT» (حصل لـ بدل حصل على / فاز ب) في خبر جوليوس كريد.
test("«حصولهم لبطولة» is corrected and no story keeps it (INCIDENTS #1120)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وحصولهم لبطولة NXT للفرق"), "وفوزهم ببطولة NXT للفرق");
  const bad = fs.readdirSync("content/news").filter(f => /حصول(هم|ه|ها) لبطولة/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«موضعا» becomes «موضحا» and no published story keeps it (INCIDENTS #1126)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("موضعا أن والديه عايشا أحداثا"), "موضحا أن والديه عايشا أحداثا");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?<![ء-ي])موضعا(?![ء-ي])/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«أوستان ثيوري» becomes «أوستن ثيوري» and no published story keeps it (INCIDENTS #1128)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("أوستان ثيوري يفوز"), "أوستن ثيوري يفوز");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /أوستان/.test(fs.readFileSync(`content/news/${f}`, "utf-8").split("\n").slice(0, 6).join("\n")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1145: ACTION Wrestling results spelled Fayetteville «فاينتفيل», Bus Barn «باس بارن», Kelsey Raegan «ريجان» (another story «ريغان»).
test("ACTION Wrestling venue, town and names have one spelling", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Kelsey Raegan"], "كيلسي ريغان");
  assert.equal(glossary["Ravenna Vein"], "رافينا فين");
  assert.equal(applyCorrections("في صالة لاين كريك بروينغ باس بارن بمدينة فاينتفيل مع كيلسي ريجان ورافينا فيين"), "في صالة لاين كريك بروينغ باص بارن بمدينة فاييتفيل مع كيلسي ريغان ورافينا فين");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /فاينتفيل|باس بارن|كيلسي ريجان|رافينا فيين/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1148: CMLL Domingo Familiar results wrote Bárbaro Cavernario «ببارو كافيرناريو»; other CMLL stories had «بربارو» and Brillante Jr. as «بريلانتي».
test("CMLL names Bárbaro Cavernario and Brillante Jr. have one spelling", async () => {
  const { applyCorrections, fixNearGlossaryNames } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Bárbaro Cavernario"], "باربارو كافيرناريو");
  assert.equal(glossary["Brillante Jr."], "بريانتي جونيور");
  assert.equal(applyCorrections("فاز أفيرنو وببارو كافيرناريو وبربارو كافيرناريو على بريلانتي جونيور"), "فاز أفيرنو وباربارو كافيرناريو وباربارو كافيرناريو على بريانتي جونيور");
  // a new misspelling of the same name is pulled back to the glossary before publishing
  assert.equal(fixNearGlossaryNames("حقق أفيرنو و ببارو كافيرناريو الفوز", ["باربارو كافيرناريو"]), "حقق أفيرنو و باربارو كافيرناريو الفوز");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ببارو كافيرناريو|بربارو كافيرناريو|بريلانتي جونيور/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1160: «روزماري تتولى مهاما» — a broken plural (مفاعل/مفاعيل) never takes the tanween alif.
test("broken plurals that don't take tanween lose the alif «مهاما→مهام»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("روزماري تتولى مهاما خلف الكواليس"), "روزماري تتولى مهام خلف الكواليس");
  assert.equal(applyCorrections("حقق مكاسبا كبيرة ونتائجا رائعة"), "حقق مكاسب كبيرة ونتائج رائعة");
  assert.equal(applyCorrections("قدم مهام جديدة"), "قدم مهام جديدة");
  const re = /(?<![ء-ي])(?:مهاما|رسائلا|مسائلا|مشاكلا|معاركا|مكاسبا|مناصبا|مواقعا|أماكنا|مواهبا|مشاريعا|تفاصيلا|مواعيدا|جوائزا|مراكزا|مقاعدا|مواسما|نتائجا)(?![ء-ي])/;
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && re.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1172: Sting's sons' opponents Timur The Great / Oday Al-Saleh became «تيمور الغري» / «عضد الصالح»,
// and the Grapsody podcast was transliterated «غرافسودي» while every other story keeps it in English.
test("Timur The Great, Oday Al-Saleh and Grapsody are spelled right", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8")) as Record<string, string>;
  assert.equal(glossary["Timur The Great"], "تيمور العظيم");
  assert.equal(glossary["Oday Al-Saleh"], "عدي الصالح");
  assert.equal(applyCorrections("فريق The 8th Day المكون من تيمور الغري وعضد الصالح"), "فريق The 8th Day المكون من تيمور العظيم وعدي الصالح");
  assert.equal(applyCorrections("خلال مشاركته في بودكاست غرافسودي"), "خلال مشاركته في بودكاست Grapsody");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /تيمور الغري|عضد الصالح|غرافسودي/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1174: «إسقاط الستار», «جو بيرو» (Joe Burrow), «منتجات ومنسوجات» and «المقيمين طويلي الأجل» reached the site;
// the English American Express story ended on «… explained the goal behind the product.» with no quote after it.
test("round 1174 wording is corrected and the English lead-in check catches a missing quote", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("بعد إسقاط الستار عليها"), "بعد إسدال الستار عليها");
  assert.equal(applyCorrections("كارل أنطوني تاونز وجو بيرو"), "كارل أنطوني تاونز وجو بورو");
  assert.equal(applyCorrections("على منتجات ومنسوجات المصارعة"), "على منتجات ومقتنيات المصارعة");
  assert.equal(applyCorrections("بدلا من المقيمين طويلي الأجل"), "بدلا من المقيمين منذ سنوات طويلة");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /إسقاط الستار|جو بيرو|منتجات ومنسوجات|طويلي الأجل/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
  const { checkEnglish } = await import("../scripts/english-edition");
  const src = "Fanatics announced a partnership with American Express. ".repeat(6);
  const input: any = { sourceText: src, sourceUrl: "https://www.ringsidenews.com/x/", sourceTitle: "x", arabicTitle: "x", arabicBody: "x" };
  const body = "Fanatics sent word on November 9, 2026, announcing a new partnership with American Express to launch a line of credit cards that feature more than 500 athletes across WWE, the NFL, NBA, and UFC.\n\n";
  assert.ok(checkEnglish({ title: "WWE Superstars to Be Featured on Credit Cards", body: body + "Fanatics Financial Services President Greg Lisiewski explained the goal behind the product." } as any, input).includes("ends on a lead-in with no quote after it"));
  assert.ok(!checkEnglish({ title: "WWE Superstars to Be Featured on Credit Cards", body: body + "Lisiewski explained that the card rewards fans in new ways." } as any, input).includes("ends on a lead-in with no quote after it"));
});

// INCIDENTS #1186: «نزال رجل أخير صامد», «كمحبوبة لجماهير», «في غضون شهر أغسطس الماضي» reached stories.
test("Last Man Standing, «للجماهير» and «في شهر <month>» are corrected (INCIDENTS #1186)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("فوز في نزال رجل أخير صامد ضمن العرض"), "فوز في نزال الرجل الأخير الصامد ضمن العرض");
  assert.equal(applyCorrections("مسيرتها كمحبوبة لجماهير لم تنجح"), "مسيرتها كمحبوبة للجماهير لم تنجح");
  assert.equal(applyCorrections("جراحة في غضون شهر أغسطس الماضي"), "جراحة في شهر أغسطس الماضي");
  assert.equal(applyCorrections("يعود في غضون أسبوعين"), "يعود في غضون أربعة عشر يوما"); // «في غضون» stays; the dual becomes 14 days (#1207)
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /رجل أخير صامد|محبوبة? لجماهير|في غضون شهر (?:يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1188: «العمل جاري», «أفلام جيمس بوند ... التي تابعته», «تحويل شخصيتها إلى المكروهة» and an empty
// closing sentence («تحتفل الأسماء البارزة بمناسبات خاصة وشهدت الأحداث تفاصيل متنوعة») reached stories.
test("«العمل مستمر», «التي تابعتها», «تحويلها إلى شخصية شريرة» and the filler block (INCIDENTS #1188)", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وأكد أن العمل جاري لإيجاد استثمارات"), "وأكد أن العمل مستمر لإيجاد استثمارات");
  assert.equal(applyCorrections("أفلام جيمس بوند الشهيرة التي تابعته مرارا"), "أفلام جيمس بوند الشهيرة التي تابعتها مرارا");
  assert.equal(applyCorrections("ضمن خطط الاتحاد لتحويل شخصيتها إلى المكروهة مجددا"), "ضمن خطط الاتحاد لتحويلها إلى شخصية شريرة مجددا");
  assert.equal(applyCorrections("حدث جاري في الحلبة"), "حدث جاري في الحلبة");
  const body = "على صعيد آخر، يتقابل كودي رودز مع الجماهير هذا الأسبوع، بينما تحتفل الأسماء البارزة بمناسبات خاصة وشهدت الأحداث تفاصيل متنوعة عبر عروض المصارعة. " + "كلام عادي في الخبر ".repeat(30);
  assert.ok(checkArticle("عنوان عربي كامل للخبر هنا", body, []).some(i => i.code === "vague_filler"));
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /(?:العمل|التخطيط) جاري|التي تابعته مرارا|تحويل شخصيت(?:ها|ه) إلى (?:المكروه|الشرير)|بمناسبات خاصة/.test(fs.readFileSync(`content/news/${f}`, "utf-8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

// INCIDENTS #1190: «خدمة البث التابعة لشركة باراماونت+» and «خيارات أفضل بكثير ... خيارا أفضل بكثير» reached stories.
test("«منصة باراماونت+» and the same «… بكثير» twice in one sentence (INCIDENTS #1190)", async () => {
  const { applyCorrections, checkArticle } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("دمج HBO Max مع خدمة البث التابعة لشركة باراماونت+ قريبا"), "دمج HBO Max مع خدمة البث التابعة لمنصة باراماونت+ قريبا");
  assert.equal(applyCorrections("استحواذ شركة باراماونت على الشركة"), "استحواذ شركة باراماونت على الشركة");
  const filler = " كلام عادي في الخبر".repeat(30);
  const bad = "وأكد أن هناك خيارات أفضل بكثير لمسيرته، مشددا على أن العودة كانت خيارا أفضل بكثير." + filler;
  assert.ok(checkArticle("عنوان عربي كامل للخبر هنا", bad, []).some(i => i.code === "repeated_phrase" && /بكثير/.test(i.excerpt || "")));
  const ok = "وأكد أن أمامه خيارات أفضل بكثير لمسيرته. وكانت حالته أفضل بكثير من العام الماضي." + filler;
  assert.ok(!checkArticle("عنوان عربي كامل للخبر هنا", ok, []).some(i => i.code === "repeated_phrase" && /بكثير/.test(i.excerpt || "")));
  const stories = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /شركة باراماونت\+/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(stories, []);
});

// INCIDENTS #1195: «main event» came out as «قائمة نزال الأحداث الرئيسية» in the Bully Ray story.
test("main event is «النزالات الرئيسية / النزال الرئيسي», never «نزال الأحداث الرئيسية» (INCIDENTS #1195)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("وساعدوه على الوصول إلى قائمة نزال الأحداث الرئيسية في عروض المصارعة."), "وساعدوه على الوصول إلى النزالات الرئيسية في عروض المصارعة.");
  assert.equal(applyCorrections("خاض نزال الأحداث الرئيسية في العرض."), "خاض النزال الرئيسي في العرض.");
});

test("a faction named «… Family» keeps its article in English (INCIDENTS #1242)", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("after Fletcher turned on Ospreay and aligned with Don Callis Family."), "after Fletcher turned on Ospreay and aligned with the Don Callis Family.");
  assert.equal(fixEnglishNames("he aligned with The Don Callis Family"), "he aligned with The Don Callis Family");
});

test("«ساك بلاك» → «جاك بلاك», «مواجهة … ضده مع» loses «ضده», and «Ya'll» is «Y'all» (INCIDENTS #1243)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa.ts");
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(applyCorrections("رفقة كيفن هارت وساك بلاك وكارين جيلان"), "رفقة كيفن هارت وجاك بلاك وكارين جيلان");
  assert.equal(applyCorrections("يرى كايل فليتشر أن مواجهة مرتقبة ضده مع إيليا دراغونوف أمر حتمي"), "يرى كايل فليتشر أن مواجهة مرتقبة مع إيليا دراغونوف أمر حتمي");
  assert.equal(applyCorrections("تمهيدا لإقامة مواجهة ضخمة ومرتقبة ضده أمام أوبا فيمي."), "تمهيدا لإقامة مواجهة ضخمة ومرتقبة مع أوبا فيمي.");
  // «ضده» away from a match noun stays
  assert.equal(applyCorrections("وقف ضده مع زملائه"), "وقف ضده مع زملائه");
  assert.equal(fixEnglishNames("Still Alive and Ima Keep Double Stomping Ya'll"), "Still Alive and Ima Keep Double Stomping Y'all");
  assert.equal(fixEnglishNames("keep stomping ya’ll"), "keep stomping y’all");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /ساك بلاك/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«build» is «التمهيد», never «البناء الكافي»; «all-timer classic» and «remains with AEW for many years» fixed (INCIDENTS #1323)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa.ts");
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(applyCorrections("- غياب البناء الكافي عن نزال فرق السيدات، حيث تأثر"), "- ضعف التمهيد قبل نزال فرق السيدات، حيث تأثر");
  assert.equal(applyCorrections("بسبب البناء الدرامي للقصة"), "بسبب البناء الدرامي للقصة");
  assert.equal(fixEnglishNames("the main event provided an all-timer classic performance"), "the main event provided an all-time classic performance");
  assert.equal(fixEnglishNames("confirming that she remains with AEW for many years."), "confirming that she will remain with AEW for many years.");
  assert.equal(fixEnglishNames("he remains with WWE for years now"), "he remains with WWE for years now");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /البناء الكافي/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("Star Wars terms: Jedi is «الجيداي», Force choke is «الخنق بالقوة», McGregor is «ماكغريغور» (INCIDENTS #1357)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("تعرضها للخنق بقوة الجدي"), "تعرضها للخنق بقوة الجيداي");
  assert.equal(applyCorrections("على يد معلم الجدي"), "على يد معلم الجيداي");
  assert.equal(applyCorrections("الطابع الجدي للقصة"), "الطابع الجدي للقصة");
  assert.equal(applyCorrections("وتؤكد أن خنق القوة سيجعل حياتها مكتملة"), "وتؤكد أن الخنق بالقوة سيجعل حياتها مكتملة");
  assert.equal(applyCorrections("الممثل ايوان مكريغور"), "الممثل ايوان ماكغريغور");
});

test("«cut a promo» is «قدم عرضا كلاميا», never «قطع عرضا كلاميا» (INCIDENTS #1365)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("حين قطع عرضا كلاميا وهو صغير"), "حين قدم عرضا كلاميا وهو صغير");
  assert.equal(applyCorrections("قطعت عرضا كلاميا"), "قدمت عرضا كلاميا");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /قطعت? عرضا كلاميا|المصارعة ستشهد انطلاق عرض/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("«مسارحهن» → «مسيراتهن» and «1 كولد ماندرز» → «1 Called Manders» (INCIDENTS #1374)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("ودعم مسارحهن الفردية"), "ودعم مسيراتهن الفردية");
  assert.equal(applyCorrections("فريق ذا كاوبوي واي (1 كولد ماندرز وتوماس شاير)"), "فريق ذا كاوبوي واي (1 Called Manders وتوماس شاير)");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /مسارحهن|1 كولد ماندرز/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});

test("INCIDENTS #1377: «التكساس ديث» → «Texas Death»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("انتقادات حادة لنزال التكساس ديث في العرض"), "انتقادات حادة لنزال Texas Death في العرض");
});

// INCIDENTS #1490: PAC's real name spelled «بنيامين» instead of «بنجامين ساتيرلي».
test("PAC's real name is «بنجامين ساتيرلي»", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("للراحل بنيامين باك ساتيرلي"), "للراحل بنجامين باك ساتيرلي");
  assert.equal(applyCorrections("بنيامين ساتيرلي"), "بنجامين ساتيرلي");
  const bad = fs.readdirSync("content/news").filter(f => f.endsWith(".md") && /بنيامين (?:باك )?ساتيرلي/.test(fs.readFileSync(`content/news/${f}`, "utf-8")));
  assert.deepEqual(bad, []);
});
