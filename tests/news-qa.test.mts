import test from "node:test";
import assert from "node:assert/strict";
import { checkArticle, applyCorrections, autoFix, BLOCKING_QA_CODES, fixNearGlossaryNames } from "../scripts/news-qa.ts";

test("a long number spelled in words in the TITLE is blocked (INCIDENTS #520: «ألف وثلاثمائة وستة عشر يوما»)", () => {
  const issues = checkArticle("رومان رينز يكشف صعوبة تصديق نهاية فترة احتفاظه بلقبه لمدة ألف وثلاثمائة وستة عشر يوما", "نص الخبر هنا.");
  assert.ok(issues.some((i) => i.code === "spelled_number" && i.field === "title"));
  assert.ok(!checkArticle("رومان رينز يحتفظ بلقبه لمدة 1316 يوما", "نص.").some((i) => i.code === "spelled_number"));
});

test("a sentence ending on «وقال.» and the duals «الاثنتين» / «ليلتا» are blocked (INCIDENTS #535)", () => {
  const body = "تحدث رويس كيز عن انضمام هايز، مشيرا إلى أن هايز يمتلك جانبا عدوانيا لم يره الجمهور بعد، وقال.\n\nنص آخر طويل بما يكفي.";
  assert.ok(checkArticle("رويس كيز يتحدث عن هايز", body).some((i) => i.code === "dangling_speech"));
  assert.ok(!checkArticle("رويس كيز يتحدث عن هايز", "وقال كيز إن الفريق قوي جدا.").some((i) => i.code === "dangling_speech"));
  // a colon before a blockquote is a normal way to introduce a quote, not a lost quote
  assert.ok(!checkArticle("رويس كيز يتحدث عن هايز", "وفي مقابلة، سئل رينز عن المخرج، حيث قال:\n\n> لا أعرف حقا.\n\nنص آخر.").some((i) => i.code === "dangling_speech"));
  assert.ok(checkArticle("رويس كيز يتحدث عن هايز", "وفي مقابلة، سئل رينز عن المخرج، حيث قال:\n\nنص آخر طويل.").some((i) => i.code === "dangling_speech"));
  assert.ok(checkArticle("عنوان", "المواجهة بين الاثنتين مهمة.").some((i) => i.code === "dual_noun"));
  assert.ok(checkArticle("عنوان", "ليلتا العرض كانتا ممتازتين.").some((i) => i.code === "dual_noun"));
  assert.ok(!checkArticle("عنوان", "في يوم الاثنين أقيم العرض.").some((i) => i.code === "dual_noun"));
  assert.ok(checkArticle("عنوان", "بينما كان طفلان يقفان بجانبها وتواصل والد الطفلين معها.").some((i) => i.code === "dual_noun"));
  assert.ok(checkArticle("عنوان", "اثنان من الأطفال يقفون بجانبها وتواصل والد الأطفال معها.").every((i) => i.code !== "dual_noun"));
});

test("dual verbs «يعرفان / الاثنان» and a bold heading line opening the story are blocked (INCIDENTS #558)", () => {
  const t = "جيفون إيفانز يتحدث عن علاقته بجاكوب فاتو";
  assert.ok(checkArticle(t, "بدأ الاثنان مسيرتهم في الاتحادات المستقلة ويعرفان حجم التعب المطلوب للوصول إلى القمة.").some((i) => i.code === "dual_form"));
  assert.ok(!checkArticle(t, "بدأ كل منهم مسيرته في الاتحادات المستقلة ويعرف حجم التعب المطلوب للوصول إلى القمة.").some((i) => i.code === "dual_form"));
  assert.ok(checkArticle(t, "**المواجهة الأولى: نزال فرق للسيدات**\n\nأعلن اتحاد AEW عن نزال جديد.").some((i) => i.code === "stray_heading"));
  assert.ok(!checkArticle(t, "أعلن اتحاد AEW عن نزال جديد في **عرض كبير** قريبا.").some((i) => i.code === "stray_heading"));
});

test("the names glossary has no dual-form champion titles (INCIDENTS #559)", async () => {
  const fs = await import("node:fs");
  const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8")) as Record<string, string>;
  const dual = Object.entries(names).filter(([, v]) => /(?:بطلتا|بطلا|العالميتان|العالميان)(?![ء-ي])/.test(String(v)));
  assert.deepEqual(dual, []);
});

test("a tatweel before an ARABIC name is removed and blocked (INCIDENTS #564)", async () => {
  const { autoFix } = await import("../scripts/news-qa.ts");
  assert.equal(autoFix("إعلان ضخم لـبيكي لينش ورد بـتايتشي"), "إعلان ضخم لبيكي لينش ورد بتايتشي");
  const t = "ساتوشي كوجيما مطالب بتحقيق شرط الوزن لمواجهة يوه في عرض NJPW الخاص بـتايتشي";
  assert.ok(checkArticle(t, "نص الخبر هنا طويل بما يكفي.").some((i) => i.code === "tatweel_before_arabic" && i.field === "title"));
  assert.ok(!checkArticle(t.replace("بـتايتشي", "بتايتشي"), "نص الخبر هنا.").some((i) => i.code === "tatweel_before_arabic"));
});

test("a tatweel followed by a space before an Arabic name is fixed and blocked", async () => {
  const { autoFix } = await import("../scripts/news-qa.ts");
  assert.equal(autoFix("أطاحت بها وبـ إيجنت زيرو"), "أطاحت بها وبإيجنت زيرو");
  assert.ok(checkArticle("عنوان", "نص الخبر وبـ إيجنت زيرو طويل بما يكفي.").some((i) => i.code === "tatweel_before_arabic"));
  assert.ok(!checkArticle("عنوان", "نص الخبر لـ ذا روك طويل بما يكفي.").some((i) => i.code === "tatweel_before_arabic"));
});

test("no published Arabic story has a tatweel before an Arabic letter (INCIDENTS #564)", async () => {
  const fs = await import("node:fs");
  const dir = new URL("../content/news/", import.meta.url);
  const bad = fs.readdirSync(dir).filter((f) => f.endsWith(".md") && /\u0640(?=[\u0621-\u064A])/.test(fs.readFileSync(new URL(f, dir), "utf8").replace(/^permalink:.*$/m, "")));
  assert.deepEqual(bad, []);
});

test("dual_form: «تزوجا» is blocked, but the name «بي جي فازا» (PJ Vasa) is not a dual verb (INCIDENTS #570)", () => {
  const codes = (b: string) => checkArticle("عنوان واضح للاختبار", b, []).map((i) => i.code);
  assert.ok(codes("تمت خطبة الثنائي ثم تزوجا رسميا في جامايكا خلال يونيو 2026 وسط حضور كبير من الأصدقاء والعائلة.").includes("dual_form"));
  assert.ok(!codes("وطلب بي جي فازا منها أن تجرب ذلك معه في الأسبوع القادم بعد انتهاء النزال الرئيسي في العرض.").includes("dual_form"));
});

test("«ى» for «ي» in nisba words and a dropped show name are blocked (INCIDENTS #594)", () => {
  const codes = (b: string) => checkArticle("عنوان واضح للاختبار", b, []).map((i) => i.code);
  assert.ok(codes("سيناقش الثنائى مسيرتهم العالمية وماضي ومستقبل المصارعة مع تلقي أسئلة الجماهير المتابعة.").includes("alif_maqsura_ya"));
  assert.ok(codes("عن نزالهم التاريخى السابق في الاتحاد وكواليس تروى لأول مرة للجمهور المتابع.").includes("alif_maqsura_ya"));
  assert.ok(!codes("سيناقش الثنائي مسيرتهم العالمية وأعلى مستوى وصلوا إليه في الاتحاد.").includes("alif_maqsura_ya"));
  assert.ok(codes("أوضحت كيتلين خلال استضافتها في برنامج أن المخطط الأصلي كان يقضي بخروجها مبكرا من النزال.").includes("dropped_show_name"));
  assert.ok(!codes("أوضحت كيتلين خلال استضافتها في برنامج Insight مع كريس فان فليت أن المخطط الأصلي كان خروجها مبكرا.").includes("dropped_show_name"));
});

test("a wrestler teaming with himself is blocked (INCIDENTS #602: «فليتشر … سيتعاون مع كايل فليتشر»)", () => {
  const bad = "ويستعد فليتشر لخوض تحد جديد في عرض WrestleDream، حيث سيتعاون مع كايل فليتشر لمواجهة فريق ذا يانغ باكس.";
  assert.ok(checkArticle("عنوان واضح للخبر هنا", bad).some((i) => i.code === "self_partner"));
  const ok = "ويستعد فليتشر لخوض تحد جديد في عرض WrestleDream، حيث سيتعاون مع مارك ديفيس لمواجهة فريق ذا يانغ باكس.";
  assert.ok(!checkArticle("عنوان واضح للخبر هنا", ok).some((i) => i.code === "self_partner"));
  assert.ok(!checkArticle("عنوان واضح للخبر هنا", "يتعاون كوفي كينغستون مع أوستن كريد في الحلبة.").some((i) => i.code === "self_partner"));
});

test("«الحدف» is corrected to «الهدف» (INCIDENTS #602)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa.ts");
  assert.equal(applyCorrections("لتحقيق هذا الحدف"), "لتحقيق هذا الهدف");
});

test("a relative with the same surname is not a self-partner (INCIDENTS #602)", () => {
  assert.ok(!checkArticle("عنوان واضح للخبر هنا", "ويدافع نيك نيميث عن لقبه، قبل أن يتحد مع شقيقه رايان نيميث في النزال القادم.").some((i) => i.code === "self_partner"));
});

test("an English quote left untranslated in the Arabic story blocks publishing (INCIDENTS #614: John Cena's blockquote)", async () => {
  const { BLOCKING_QA_CODES } = await import("../scripts/news-qa.ts");
  const body = "تحدث سينا عن اعتزاله.\n\n> When I retired from WWE, everybody's like, 'Man, you're doing it on your own terms.' I want to do it forever.\n\nنص آخر.";
  assert.ok(checkArticle("جون سينا يتحدث عن اعتزاله", body).some((i) => i.code === "english_quote"));
  assert.ok(BLOCKING_QA_CODES.includes("english_quote"));
});

test("«العدواة» and the broken «ريكي سكر وصا» are corrected (INCIDENTS #622)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa.ts");
  assert.equal(applyCorrections("العدواة المشتعلة"), "العداوة المشتعلة");
  assert.equal(applyCorrections("ريكي سكر وصا وإلياس"), "ريكي سوسا وإلياس");
});

test("a draw / no-contest is never a «🏆 الفائز» line (INCIDENTS #635: «الفائز: انتهى النزال بالتعادل»)", async () => {
  const { noWinnerLines } = await import("../scripts/news-qa.ts");
  const bad = "**الحدث الرئيسي**\n\nنزال.\n\n🏆 **الفائز:** انتهى النزال بالتعادل لانتهاء الوقت\n\n🏆 **الفائز:** لا يوجد (تعادل بالعد خارج الحلبة)\n\n🏆 **الفائز:** ديونا بورازو\n";
  assert.ok(checkArticle("نتائج عرض ROH TV", bad + "x".repeat(300)).some((i) => i.code === "draw_as_winner"));
  const fixed = noWinnerLines(bad);
  assert.match(fixed, /🤝 \*\*النتيجة:\*\* انتهى النزال بالتعادل لانتهاء الوقت/);
  assert.match(fixed, /🤝 \*\*النتيجة:\*\* تعادل بالعد خارج الحلبة/);
  assert.match(fixed, /🏆 \*\*الفائز:\*\* ديونا بورازو/);
  assert.ok(!checkArticle("نتائج عرض ROH TV", fixed + "x".repeat(300)).some((i) => i.code === "draw_as_winner"));
  const { readdirSync, readFileSync } = await import("node:fs");
  const left = readdirSync("content/news").filter((f) => f.endsWith(".md") && noWinnerLines(readFileSync(`content/news/${f}`, "utf-8")) !== readFileSync(`content/news/${f}`, "utf-8"));
  assert.deepEqual(left, []);
});

test("«المصارعيم» and «حمل للقلب» are corrected (INCIDENTS #635)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa.ts");
  assert.equal(applyCorrections("أكثر المصارعيم على فترتي حمل للقلب"), "أكثر المصارعين على فترتي حمل اللقب");
});

test("a finished match told in the present tense («تواجه ار تروث وداميان بريست») is blocked in results, not in previews (INCIDENTS #645)", () => {
  const result = "نتائج عرض.\n\n**المواجهة الثالثة: نزال فردي**\n\nتواجه ار تروث وداميان بريست في نزال فردي، وانتهى النزال بتوقف المواجهة.\n\n🏆 **الفائز:** داميان بريست";
  assert.ok(checkArticle("نتائج عرض WWE SmackDown", result).some((i) => i.code === "result_present_tense"));
  const fixed = result.replace("تواجه ار تروث وداميان بريست", "واجه ار تروث داميان بريست");
  assert.ok(!checkArticle("نتائج عرض WWE SmackDown", fixed).some((i) => i.code === "result_present_tense"));
  const preview = "يعلن الاتحاد عن العرض القادم.\n\nتواجه ار تروث وداميان بريست في نزال فردي في العرض القادم.";
  assert.ok(!checkArticle("نزال قادم", preview).some((i) => i.code === "result_present_tense"));
});

test("«الركلة القاضية / الركلة المباشرة» for a Punt Kick is blocked, «ركلة البانت» passes (INCIDENTS #646)", () => {
  const t = "كودي رودز يوجه ركلة البانت إلى بارون كوربين";
  assert.ok(checkArticle("كودي رودز يسحق بارون كوربين بالركلة القاضية", "نص طويل بما يكفي للخبر.").some((i) => i.code === "punt_kick_wording"));
  assert.ok(checkArticle(t, "وجه كودي رودز ضربة قاضية باستخدام الركلة المباشرة إلى بارون كوربين.").some((i) => i.code === "punt_kick_wording"));
  assert.ok(checkArticle(t, "أطاح كودي رودز بخصمه بركلة البانت القاضية في ختام العرض.").some((i) => i.code === "punt_kick_wording"));
  assert.ok(!checkArticle(t, "أنهى كودي رودز العرض بتوجيه ركلة البانت إلى بارون كوربين.").some((i) => i.code === "punt_kick_wording"));
});

test("«Lighting Match» (source typo) becomes «Lightning Match» (INCIDENTS #648)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa.ts");
  assert.equal(applyCorrections("**المواجهة الثانية: نزال سريع (Lighting Match)**"), "**المواجهة الثانية: نزال سريع (Lightning Match)**");
  assert.equal(applyCorrections("Lightning Match"), "Lightning Match");
});

test("«نزال فردي» above a «الفائز: فريق …» line is blocked (INCIDENTS #672)", () => {
  const bad = "نتائج عرض.\n\n**المواجهة الرابعة: نزال فردي**\n\nحقق فريق موتور سيتي ماشين غانز الفوز على فريق إف تي آر.\n\n🏆 **الفائز:** فريق موتور سيتي ماشين غانز";
  assert.ok(checkArticle("نتائج عرض AEW WrestleDream", bad).some((i) => i.code === "singles_label_team_winner"));
  assert.ok(!checkArticle("نتائج عرض AEW WrestleDream", bad.replace("نزال فردي", "نزال فرق")).some((i) => i.code === "singles_label_team_winner"));
  assert.ok(!checkArticle("نتائج عرض AEW WrestleDream", bad.replace("فريق موتور", "إدي إدواردز").replace("**الفائز:** فريق", "**الفائز:**")).some((i) => i.code === "singles_label_team_winner"));
});

// INCIDENTS #673: «بفوز فريقي ديث رايدرز وذا دوجز» (dual construct of «فريق») reached the site.
test('«فريقي X وY» is a blocked dual noun', () => {
  const body = 'وانتهى النزال بفوز فريقي ديث رايدرز وذا دوجز في عرض AEW. '.repeat(8);
  assert.ok(checkArticle('عنوان عربي كامل للخبر هنا', body, []).some(i => i.code === 'dual_noun'));
});

test("«نزال فرق سداسي» with four winners is blocked (INCIDENTS #689)", () => {
  const bad = "نتائج عرض.\n\n**الحدث الرئيسي (Main Event): نزال فرق سداسي**\n\nفاز الفريق الأول.\n\n🏆 **الفائز:** كيفن أوينز وتوني دي أنجيلو وشايلو هيل وكيندال غراي";
  assert.ok(checkArticle("نتائج عرض WWE NXT Live", bad).some((i) => i.code === "team_size_label"));
  assert.ok(!checkArticle("نتائج عرض WWE NXT Live", bad.replace("سداسي", "ثماني")).some((i) => i.code === "team_size_label"));
  assert.ok(!checkArticle("نتائج عرض WWE NXT Live", bad.replace("وكيندال غراي", "").replace("وشايلو هيل", "")).some((i) => i.code === "team_size_label"));
});

test("«نزال فرق سداسي» with four indie winners under «الفائزون» is blocked (INCIDENTS #938)", () => {
  const bad = "نتائج عرض.\n\n**المواجهة الرابعة: نزال فرق سداسي**\n\nفاز فريق كريستون كريد وهازاردوس وجوني تاب ومارك أندروز على فريق مات غاتلين.\n\n🏆 **الفائزون:** كريستون كريد وهازاردوس وجوني تاب ومارك أندروز";
  assert.ok(checkArticle("نتائج عرض ATTACK! Goosebumps 11", bad).some((i) => i.code === "team_size_label"));
  assert.ok(!checkArticle("نتائج عرض ATTACK! Goosebumps 11", bad.replace("سداسي", "ثماني")).some((i) => i.code === "team_size_label"));
  assert.ok(!checkArticle("نتائج عرض ATTACK! Goosebumps 11", bad.replace(" ومارك أندروز", "").replace(" ومارك أندروز", "")).some((i) => i.code === "team_size_label"));
});

test("Becky/ATTACK/Maclin wording fixes are applied to every story (INCIDENTS #938)", () => {
  assert.equal(applyCorrections("نجح البطل درو باركر في الدفاع عن لقبه بنجاح ضد كريس برونسون"), "نجح البطل درو باركر في الدفاع عن لقبه ضد كريس برونسون");
  assert.equal(applyCorrections("حركة مانهادل سلام"), "حركة مانهاندل سلام");
  assert.equal(applyCorrections("في صالة لوكو كلاب بمدينة برستل"), "في صالة لوكو كلوب بمدينة بريستول");
  assert.equal(applyCorrections("كان النزال رسالة حب لطفولتهم"), "كان النزال تحية لطفولتهم");
  assert.equal(applyCorrections("يتابعون ظهروه التلفزيوني"), "يتابعون ظهوره التلفزيوني");
});

test("Austin/Flair/Stone wording fixes are applied to every story (INCIDENTS #940)", () => {
  assert.equal(applyCorrections("موسمه الأول في سباقات الطرق الوعيرة"), "موسمه الأول في سباقات الطرق الوعرة");
  assert.equal(applyCorrections("نقله إلى مستشفى تاما جنرال هوسبيتال"), "نقله إلى مستشفى تامبا جنرال هوسبيتال");
  assert.equal(applyCorrections("الفترة الأهم والأكثر مكافأة في مشواره"), "الفترة الأهم والأكثر إرضاء في مشواره");
  assert.equal(applyCorrections("كانت الأكثر متعة ومكافأة"), "كانت الأكثر متعة وإرضاء");
  assert.equal(applyCorrections("المصارع تاما تونغا"), "المصارع تاما تونغا");
});

test("a stray «وة» fragment («هانك وة تانك») is blocked as a broken word (INCIDENTS #725)", () => {
  assert.ok(checkArticle("عنوان", "نزال بين فريق ذا كريد برذرز وفريق هانك وة تانك في ربع النهائي.").some((i) => i.code === "broken_word"));
  assert.ok(!checkArticle("عنوان", "نزال بين فريق ذا كريد برذرز وفريق هانك وتانك في ربع النهائي.").some((i) => i.code === "broken_word"));
});

// INCIDENTS #777: «2 عرض متتاليين» (a dual in disguise) and a sportsbook advert («odds courtesy of MyBookie») reached the site.
test('masked duals (2 عرض / متتاليين) and betting-site adverts are blocked', async () => {
  const { checkArticle, BLOCKING_QA_CODES } = await import('../scripts/news-qa');
  const a = checkArticle('عنوان', 'سيشهد ذلك اليوم إقامة 2 عرض متتاليين في الصالة.').map(i => i.code);
  assert.ok(a.includes('dual_noun'));
  assert.ok(!checkArticle('عنوان', 'يقام العرض يوم 2 نوفمبر القادم في بروكلين.').some(i => i.code === 'dual_noun'));
  const b = checkArticle('جدول نزالات UFC 333 برعاية MyBookie', 'الاحتمالات من MyBookie.').map(i => i.code);
  assert.ok(b.includes('betting_promo') && BLOCKING_QA_CODES.includes('betting_promo'));
});

test("a raw «المواجهة …:» result line left at the end of a story is blocked (INCIDENTS #826)", () => {
  const body = "توج لويس مانتي بلقب بطولة GHC الوطنية بعد فوزه.\n\nالمواجهة الثانية: نزال على بطولة GHC الوطنية\nلويس مانتي يهزم ناوميتشي ماروفوجي";
  assert.ok(checkArticle("لويس مانتي يتوج ببطولة GHC", body).some((i) => i.code === "stray_result_block"));
  assert.ok(!checkArticle("لويس مانتي يتوج ببطولة GHC", "**المواجهة الأولى: نزال فرق**\n\nفاز فريق أ.").some((i) => i.code === "stray_result_block"));
});

// INCIDENTS #836: an image caption in English («In 2019, Kofi defeated …») stayed as its own line in an Arabic story.
test('a whole English caption line inside an Arabic story is blocked', () => {
  const body = 'تحدث كوفي كينغستون عن فترته في WWE.\n\nIn 2019, Kofi defeated Bryan Danielson at WrestleMania 35 to become WWE Champion\n\nوأضاف أنها كانت حلم طفولة.';
  assert.ok(checkArticle('عنوان', body).some((i) => i.code === 'english_caption_line'));
  assert.ok(!checkArticle('عنوان', 'تحدث كوفي كينغستون عن فترته في WWE.\n\n> "I really believed it was my time to win the title that night"\n\nوأضاف أنها حلم.').some((i) => i.code === 'english_caption_line'));
  assert.ok(!checkArticle('عنوان', 'عرض AEW Dynamite الليلة\n\nWWE Raw').some((i) => i.code === 'english_caption_line'));
});

test("dual adjective «مقيدتين» is blocked as a dual form (INCIDENTS #853)", () => {
  assert.ok(checkArticle("عنوان", "بعد أن كانت يداه مقيدتين مع شركته السابقة عاد للتألق.").some((i) => i.code === "dual_noun"));
  assert.ok(!checkArticle("عنوان", "بعد أن كان مقيدا مع شركته السابقة عاد للتألق.").some((i) => i.code === "dual_noun"));
});

test("the story must not talk about «the source» (INCIDENTS #854: «بلا نتيجة محددة في المصدر»)", () => {
  const t = "نتائج عرض تجريبي كامل";
  assert.ok(checkArticle(t, "انتهى النزال بلا نتيجة محددة في المصدر.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "source_meta"));
  assert.ok(checkArticle(t, "خاض الفريق مواجهة، ولم يذكر المصدر نتيجة النزال.").some((i) => i.code === "source_meta"));
  assert.ok(!checkArticle(t, "ولم يتم الإعلان عن نتيجة النزال. وقال مصدر مطلع إن الصفقة قريبة.").some((i) => i.code === "source_meta"));
});

test("a lone letter from a split name («إ جي كليري») is blocking and retryable, and the correction fixes it (INCIDENTS #855)", async () => {
  const { BLOCKING_QA_CODES, RETRYABLE_QA_CODES, applyCorrections } = await import("../scripts/news-qa.ts");
  assert.ok(BLOCKING_QA_CODES.includes("truncated_word") && RETRYABLE_QA_CODES.includes("truncated_word"));
  assert.ok(checkArticle("عنوان تجريبي", "هزم أوستن لوك البطل إ جي كليري بالاستبعاد.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "truncated_word"));
  assert.equal(applyCorrections("هزم أوستن لوك البطل إ جي كليري"), "هزم أوستن لوك البطل إل جيه كليري");
});

test("«ديقاز» and «إكسبرودير» are corrected automatically (INCIDENTS #857)", async () => {
  const { applyCorrections } = await import("../scripts/news-qa.ts");
  assert.equal(applyCorrections("بطلة WWE للديقاز السابقة"), "بطلة WWE للديفاز السابقة");
  assert.equal(applyCorrections("ونفذ حركة إكسبرودير"), "ونفذ حركة إكسبلودر");
});

test("dual verb «يتحديان» and dual noun «كمالكين» are blocked (INCIDENTS #858)", () => {
  assert.ok(checkArticle("بينتا وجيفون إيفانز يتحديان على بطولة WWE للفرق", "نص خبر طويل بما يكفي ليمر الفحص الأساسي بدون مشاكل أخرى.").some((i) => i.code === "dual_form"));
  assert.ok(checkArticle("عنوان", "انضم مارشال كمالكين جزئيين جدد للنادي مع شريكه في العمل.").some((i) => i.code === "dual_form"));
  assert.ok(!checkArticle("بينتا وجيفون إيفانز ضد ذا فيجن على بطولة WWE للفرق", "نص خبر طويل بما يكفي ليمر الفحص الأساسي بدون مشاكل أخرى.").some((i) => i.code === "dual_form"));
});

test("applyCorrections fixes the doubled «عرضا جديدا من عرض» opener", () => {
  assert.equal(applyCorrections("بث اتحاد NWA عرضا جديدا من عرض NWA Powerrr يوم 24 أكتوبر"), "بث اتحاد NWA عرض NWA Powerrr يوم 24 أكتوبر");
});

test("dual verbs «ليهزما / ويتوجا» and «تخلي + اسم بضمير» are blocked (INCIDENTS #862)", async () => {
  const { BLOCKING_QA_CODES } = await import("../scripts/news-qa.ts");
  const t = "سامي زين يتحدث عن عرض WWE Elimination Chamber 2023";
  assert.ok(BLOCKING_QA_CODES.includes("tarakki_without_an"));
  assert.ok(checkArticle(t, "حيث تحالف مع كيفن أوينز ليهزما فريق ذا أوسوز ويتوجا ببطولة WWE للفرق.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "dual_form"));
  assert.ok(!checkArticle(t, "حيث تحالف مع كيفن أوينز وهزم فريق ذا أوسوز وتوج معه ببطولة WWE للفرق.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "dual_form"));
  assert.ok(checkArticle(t, "وذلك قبل تخلي قناعه الذي اشتهر به.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "tarakki_without_an"));
  // «التخلي عن» و«التخلي تماما عن» و«التخلي وإلغاء» عربي سليم
  for (const ok of ["وذلك قبل التخلي عن قناعه.", "قرر التخلي تماما عن دوره.", "وجاء قرار التخلي وإلغاء اللقب."])
    assert.ok(!checkArticle(t, ok + "\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "tarakki_without_an"), ok);
});

test("لقب المصارع «رامبيج» بين علامتين مش اسم عرض (INCIDENTS #862)", () => {
  const t = "الإفراج عن راجا جاكسون";
  assert.ok(!checkArticle(t, "نجل الأسطورة كوينتون «رامبيج» جاكسون خرج من السجن بعد قضاء فترة العقوبة كاملة.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "known_wrong" || i.code === "transliterated_show"));
  assert.ok(checkArticle(t, "شاهد عرض رامبيج الليلة على القناة.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "transliterated_show"));
  assert.equal(applyCorrections("نجم UFC السابق كوينتون «رامبيج» جاكسون"), "نجم UFC السابق كوينتون «رامبيج» جاكسون");
  assert.equal(applyCorrections("شاهد عرض رامبيج الليلة"), "شاهد عرض AEW Rampage الليلة");
});

test("«تقارير صحفية» never becomes the interviewer, and the glossary knows Jimmy House (INCIDENTS #869)", async () => {
  const { applyNamesGlossary } = await import("../scripts/fightful-watcher.ts");
  const t = "داستن رودس: جيمي هاوس سيكون إضافة رائعة لغرفة ملابس AEW";
  const bad = "وجاء هذا التفاعل بعد مقابلة صحفية أجراها تقارير صحفية مطلعة مع الموهبة السابقة في برنامج WWE I.D.";
  assert.ok(checkArticle(t, bad).some((i) => i.code === "scrubbed_reporter_interviewer"));
  const ok = "وجاء هذا التفاعل بعد تقرير صحفي عن الموهبة السابقة في برنامج WWE I.D.";
  assert.ok(!checkArticle(t, bad.replace("مقابلة صحفية أجراها تقارير صحفية مطلعة مع", "تقرير صحفي عن")).some((i) => i.code === "scrubbed_reporter_interviewer"));
  assert.ok(!applyCorrections(bad).includes("تقارير صحفية"));
  assert.equal(applyCorrections(bad), ok);
  // the English name left in the Arabic text is transliterated like every other wrestler
  assert.equal(applyNamesGlossary("أبدى رودس حماسه لانضمام House إلى اتحاد AEW"), "أبدى رودس حماسه لانضمام هاوس إلى اتحاد AEW");
  // …while the stable and the show names keep their own glossary entries
  assert.equal(applyNamesGlossary("فاز فريق House of Torture في الحدث الرئيسي"), "فاز فريق هاوس أوف تورتشر في الحدث الرئيسي");
});

test("«للمشجعين/بحضور مشجعين» جمع سليم مش مثنى — المثنى «مشجعان» بس (جولة مراقبة ٢٧-١٠)", () => {
  const t = "كودي رودز يتحدث عن المصارعة";
  const body = "أكد كودي رودز أن المصارعة مميزة بالنسبة للمشجعين، وأن الحضور الجماهيري كان كبيرا.\n\nنص آخر طويل بما يكفي.";
  assert.ok(!checkArticle(t, body).some((i) => i.code === "dual_noun"));
  assert.ok(!checkArticle(t, "حضر مشجعين كثيرون إلى الصالة لمشاهدة العرض.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "dual_noun"));
  assert.ok(checkArticle(t, "حضر مشجعان اثنان فقط إلى الصالة.\n\nنص آخر طويل بما يكفي.").some((i) => i.code === "dual_noun"));
});

test("«كبث» تتصلح لـ«بث»، واسم Steven Borden مش «أبناء الأسطورة ستينج» (INCIDENTS #872)", () => {
  assert.equal(applyCorrections("وفي كبث مسجل لعرض Barclays Center"), "وفي بث مسجل لعرض Barclays Center");
  assert.equal(applyCorrections("رغم تدخل داربي ألين وأبناء الأسطورة ستينج لإنقاذ الموقف"), "رغم تدخل داربي ألين وستيفن بوردن لإنقاذ الموقف");
  // «أبناء الأسطورة ستينج» عن الابنَين الاتنين عربي سليم ومش بيتلمس
  assert.equal(applyCorrections("تعرف الجمهور على أبناء الأسطورة ستينج خلال النزال"), "تعرف الجمهور على أبناء الأسطورة ستينج خلال النزال");
});

test("«بايج بوم إيه جي» بتتصلح، ومفيش حروف أجنبية في أي خبر (INCIDENTS #872)", async () => {
  assert.equal(applyCorrections("وتحالفوا مع بايج بوم إيه جي وكيو تي مارشال"), "وتحالفوا مع بيج بوم إيه جي وكيو تي مارشال");
  const fs = await import("node:fs");
  const foreign = /[\u0370-\u03FF\u0400-\u058F\u0590-\u05FF\u0900-\u0DFF\u0E00-\u0E7F\u1000-\u109F\u10A0-\u10FF\u1200-\u137F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/;
  const bad: string[] = [];
  for (const dir of ["content/news", "content/news-en"]) {
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
      if (foreign.test(fs.readFileSync(`${dir}/${f}`, "utf8"))) bad.push(`${dir}/${f}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("عنوان «مرور عام» ونص بيقول عامين/24 شهرا بيتمنع (INCIDENTS #874)", () => {
  const title = "كريس باي يتذكر إصابته التي غيرت مجرى حياته بعد مرور عام";
  const body = "تذكر المصارع كريس باي مرور 24 شهرا على إصابته القوية في الرقبة، مؤكدا أن العامين الماضيين كانا الأصعب في مسيرته.\n\nنص آخر طويل بما يكفي لاجتياز حد الطول.";
  assert.ok(checkArticle(title, body).some((i) => i.code === "title_period_mismatch"));
  // العنوان والنص متفقين على عامين: مفيش مشكلة
  assert.ok(!checkArticle("كريس باي يتذكر إصابته بعد عامين", body).some((i) => i.code === "title_period_mismatch"));
  // «العام الثاني» في جملة مالهاش علاقة بذكرى الإصابة مش سبب للرفض
  const other = "وقع كريس باي عقدا جديدا يمتد إلى العام الثاني من مسيرته مع الاتحاد، وقال إنه سعيد.\n\nنص آخر طويل بما يكفي لاجتياز حد الطول.";
  assert.ok(!checkArticle(title, other).some((i) => i.code === "title_period_mismatch"));
});

test("«قبل أن تنصرف انتباه الجماهير» is blocked — «انتباه» is masculine (INCIDENTS #895)", () => {
  const codes = (b: string) => checkArticle("لوغان بول يوضح سبب رفضه الرد على الجدل", b, []).map((i) => i.code);
  assert.ok(codes("موضحا أن موجات الأخبار السلبية تستمر 36 ساعة فقط قبل أن تنصرف انتباه الجماهير إلى أمر آخر.").includes("attention_verb"));
  assert.ok(!codes("موضحا أن موجات الأخبار السلبية تستمر 36 ساعة فقط قبل أن ينصرف انتباه الجماهير إلى أمر آخر.").includes("attention_verb"));
  assert.equal(applyCorrections("قبل أن تنصرف انتباه الجماهير إلى أمر آخر"), "قبل أن ينصرف انتباه الجماهير إلى أمر آخر");
});

test("a headline that names the wrestler after «نجم WWE» is not vague (live 2026-10-28)", () => {
  const body = "نص الخبر الطويل هنا بما يكفي لتجاوز الحد الأدنى لطول النص المطلوب في الفحص التلقائي للأخبار المنشورة على الموقع.";
  // the real names are in the headline: nothing to block
  assert.ok(!checkArticle("نجم WWE السابق جيمس إلسورث يؤكد انفتاحه على العودة بعد غياب ثماني سنوات", body).some((i) => i.code === "vague_title_subject"));
  assert.ok(!checkArticle("بطلة WWE NXT كيلاني جوردان تواجه صعوبة في جانب واحد من تدريبات المصارعة", body).some((i) => i.code === "vague_title_subject"));
  // the stand-in with a verb straight after the promotion is still vague (INCIDENTS #904)
  assert.ok(checkArticle("نجم TNA يجذب اهتمام أطراف خارجية مع اقتراب نهاية عقده", body).some((i) => i.code === "vague_title_subject"));
  assert.ok(checkArticle("أسطورة WWE يعلن اعتزاله المصارعة نهائيا", body).some((i) => i.code === "vague_title_subject"));
  assert.ok(checkArticle("بطل WWE السابق يريد العودة إلى الحلبة", body).some((i) => i.code === "vague_title_subject"));
});

test("a headline that says a match type was set must name it (INCIDENTS #922)", async () => {
  const { checkArticle, BLOCKING_QA_CODES, RETRYABLE_QA_CODES } = await import("../scripts/news-qa.ts");
  const body = "اشتعلت العداوة بين تافيون هايتس ومايلز بورن خلال عرض WWE NXT الأخير، واستقرت العجلة على نزال Weapons Wild الذي يسمح باستخدام الأسلحة داخل الحلبة.";
  const has = (t: string) => checkArticle(t, body, []).some((i: any) => i.code === "hidden_stipulation_title");
  assert.ok(has("تافيون هايتس ومايلز بورن يحددان نوع مواجهتهم في عرض WWE NXT Halloween Havoc"));
  assert.ok(has("الكشف عن شرط النزال بين هايتس وبورن"));
  assert.ok(!has("نزال Weapons Wild بين تافيون هايتس ومايلز بورن في عرض WWE NXT Halloween Havoc"));
  assert.ok(BLOCKING_QA_CODES.includes("hidden_stipulation_title") && RETRYABLE_QA_CODES.includes("hidden_stipulation_title"));
});

test("an announced or advertised match must be named in the headline (INCIDENTS #930)", async () => {
  const { checkArticle, BLOCKING_QA_CODES, RETRYABLE_QA_CODES, applyCorrections } = await import("../scripts/news-qa.ts");
  const body = "ظهرت إعلانات محلية تجمع بين غونتر وفين بالور على المواد الترويجية عند أحد مداخل ملعب الرياض سيزون، ورغم عدم صدور إعلان رسمي حتى الآن من إدارة WWE فإن النزال قريب.";
  const has = (t: string) => checkArticle(t, body, []).some((i: any) => i.code === "hidden_match_title");
  assert.ok(has("إشارة محتملة لمواجهة جديدة أخرى في عرض WWE Crown Jewel 2026"));
  assert.ok(has("الإعلان عن نزال جديد في عرض AEW Grand Slam France"));
  assert.ok(!has("إعلانات محلية تشير إلى نزال غونتر ضد فين بالور في عرض WWE Crown Jewel 2026"));
  assert.ok(!has("إيه جيه ستايلز يكشف عن الشرط الوحيد الذي قد يعيده من الاعتزال لخوض مواجهة جديدة"));
  assert.ok(BLOCKING_QA_CODES.includes("hidden_match_title") && RETRYABLE_QA_CODES.includes("hidden_match_title"));
  assert.equal(applyCorrections("رغم عدم صدور إعلان رسمى ترك اتحاد WWE NXT في موقف صعب"), "رغم عدم صدور إعلان رسمي ترك عرض WWE NXT في موقف صعب");
});

// Round 2026-10-28: «مصارعو AEW يعتقدون أن NJPW بطولة سهلة» — the source said NJPW is an easy *in* and the headline
// turned a federation into a championship. The check blocks it and the writer retries with a correct headline.
test("a federation is not a championship in a headline (round 2026-10-28)", async () => {
  const { checkArticle, BLOCKING_QA_CODES, RETRYABLE_QA_CODES } = await import("../scripts/news-qa.ts");
  const body = "أعرب كالوم نيومان عن استيائه من مصارعي AEW الذين يعتبرون الوصول إلى NJPW سهلا، وأكد أن التدريبات في الدوجو لا تقارن بحضور نزال واحد في عرض كبير قبل يوم واحد فقط من المواجهة.";
  const has = (t: string) => checkArticle(t, body, []).some((i: any) => i.code === "federation_as_championship");
  assert.ok(has("كالوم نيومان: مصارعو AEW يعتقدون أن NJPW بطولة سهلة والأمر ليس كذلك"));
  assert.ok(has("مصارعو AEW يعتقدون أن AEW بطولة سهلة"));
  assert.ok(!has("كالوم نيومان: مصارعو AEW يعتقدون أن الوصول إلى NJPW سهل والأمر ليس كذلك"));
  // a real championship keeps its promotion: «بطولة AEW العالمية» is fine
  assert.ok(!has("سي ام بانك يدافع عن بطولة AEW العالمية في عرض AEW Dynamite"));
  assert.ok(BLOCKING_QA_CODES.includes("federation_as_championship") && RETRYABLE_QA_CODES.includes("federation_as_championship"));
});

test("a name half in Arabic, half in English and a letter typed three times are fixed and blocked (INCIDENTS #935)", () => {
  const body = "واسترجع كاسيدي ترددداته في البداية، موضحا أن مارك Briscoe هو من دفعه للتسجيل في النزال.";
  const codes = checkArticle("أورانج كاسيدي يقدم نصيحة للمشاركين في نزال AEW Blood and Guts", body).map((i) => i.code);
  assert.ok(codes.includes("half_english_name"));
  assert.ok(codes.includes("tripled_letter"));
  assert.ok(BLOCKING_QA_CODES.includes("half_english_name") && BLOCKING_QA_CODES.includes("tripled_letter"));
  const fixed = autoFix(body);
  assert.ok(fixed.includes("تردداته") && fixed.includes("مارك بريسكو") && !fixed.includes("Briscoe"));
  assert.equal(autoFix("ومارك بريسكو"), "ومارك بريسكو");
  assert.equal(autoFix("التمهيد لللعودة المرتقبة"), "التمهيد للعودة المرتقبة");
  // real words with three in a row stay: «ووودز» (و + وودز), «شتتت» (a verb), laughter
  for (const ok of ["كوفي ووودز", "شتتت انتباهه", "ههههه"]) assert.equal(autoFix(ok), ok);
  assert.ok(!checkArticle("عنوان خبر عن المصارعة الحرة", "حدثت في جامعة يوتا فالي في سبتمبر الماضي.").some((i) => i.code === "missing_hamza"));
});

test("no published story has a half-English glossary name or a tripled letter (INCIDENTS #935)", async () => {
  const fs = await import("node:fs");
  const bad = fs.readdirSync("content/news").filter((f) => f.endsWith(".md")).filter((f) => {
    const t = fs.readFileSync(`content/news/${f}`, "utf-8");
    return autoFix(t.replace(/^---[\s\S]*?---/, "")).includes("بريسكو") && /مارك Briscoe/.test(t) || /(?:ددد|للل)/.test(t);
  });
  assert.deepEqual(bad, []);
});

test("the duals «يساعدان» / «ضيفين» / «وهما» are blocked, the plural rewrite passes (INCIDENTS #942)", () => {
  const body = "نص خبر طويل بما يكفي ليمر الفحص الأساسي بدون مشاكل أخرى في المتن.";
  assert.ok(checkArticle("بابا شانغو وذا بوغيمان يساعدان دانهاوزن في إصلاح مات كاردونا", body).some((i) => i.code === "dual_form"));
  assert.ok(checkArticle("دانهاوزن يستضيف عرض الهالوين", "وشهد العرض حضور ضيفين مميزين من تاريخ WWE، وهما بابا شانغو وذا بوغيمان.\n\n" + body).some((i) => i.code === "dual_form"));
  assert.ok(BLOCKING_QA_CODES.includes("dual_form"));
  const ok = checkArticle("دانهاوزن يستعين ببابا شانغو وذا بوغيمان لعلاج مات كاردونا في عرض الهالوين", "وشهد العرض ظهور بابا شانغو وذا بوغيمان، من أبرز الشخصيات المرعبة في تاريخ WWE، وهم يحاولون المساعدة.\n\n" + body);
  assert.ok(!ok.some((i) => i.code === "dual_form"));
});

test("broken_word: English common noun spelled in Arabic letters (INCIDENTS #944)", () => {
  const t = "بيشوب كاون يتحدث عن سعيه نحو بطولة ROH العالمية";
  assert.ok(checkArticle(t, "يرى أن اللحظة قد حانت ليظهر إمكانياته ويخلق سلالته ودونسته الخاصة داخل اتحاد ROH.").some((i) => i.code === "broken_word"));
  assert.ok(!checkArticle(t, "يرى أن اللحظة قد حانت ليظهر إمكانياته ويصنع سلالته الخاصة داخل اتحاد ROH.").some((i) => i.code === "broken_word"));
  assert.ok(!checkArticle(t, "فاز شون ليغاسي ودوريان فان دوكس بالنزال.").some((i) => i.code === "broken_word"));
});

test("applyCorrections keeps text that is already right (لعودة→للعودة must not write لللعودة, INCIDENTS #944)", () => {
  assert.equal(applyCorrections("يستعد للعودة المرتقبة إلى الحلبة"), "يستعد للعودة المرتقبة إلى الحلبة");
  assert.equal(applyCorrections("يستعد لعودة المرتقبة إلى الحلبة"), "يستعد للعودة المرتقبة إلى الحلبة");
});

test("«س تكون», «عرضي AEW Dynamite وAEW Collision», «حلقتي مسلسل» are blocked and «مشاهدين عرض / كلا منهم / لفتترته» corrected (INCIDENTS #945)", () => {
  const t = "مات هاردي يتحدث عن آدم كوبلاند";
  assert.ok(checkArticle(t, 'وقال هاردي: "س تكون طريقة رائعة لتكريمه عند الاعتزال".').some((i) => i.code === "detached_prefix"));
  assert.ok(!checkArticle(t, 'وقال هاردي: "ستكون طريقة رائعة لتكريمه عند الاعتزال".').some((i) => i.code === "detached_prefix"));
  assert.ok(checkArticle(t, "يشارك سينا في عرضي WWE RAW وWWE NXT الأسبوع القادم.").some((i) => i.code === "dual_noun"));
  assert.ok(checkArticle(t, "ظهرت سابقا في حلقتي مسلسل Visionquest.").some((i) => i.code === "dual_noun"));
  assert.ok(!checkArticle(t, "يشارك سينا في عرض WWE RAW وعرض WWE NXT الأسبوع القادم.").some((i) => i.code === "dual_noun"));
  assert.equal(applyCorrections("انخفاض عدد مشاهدين عرض WWE SmackDown"), "انخفاض عدد مشاهدي عرض WWE SmackDown");
  assert.equal(applyCorrections("يجمع بين عرضي AEW Dynamite وAEW Collision"), "يجمع بين عرض AEW Dynamite وAEW Collision");
  assert.equal(applyCorrections("أكد أن كلا منهم يسلك طريقا مختلفا"), "أكد أن كل واحد منهم يسلك طريقا مختلفا");
  assert.equal(applyCorrections("سيكونون منتقدين لفتترته كبطل"), "سيكونون منتقدين لفترته كبطل");
  assert.equal(applyCorrections("كان يشرب الكحولات"), "كان يشرب الكحول");
  assert.equal(applyCorrections("بلغ عدد المشاهدين مليون"), "بلغ عدد المشاهدين مليون");
});

test("a preposition before a past verb is blocked and «اختلاقات / نفت ذلك قاطعة» corrected (INCIDENTS #946)", () => {
  const t = "بليك مونرو تنتقد نيك ألديس";
  assert.ok(checkArticle(t, "وبعد أسابيع قليلة، هزمت مونرو جوليا مجددا في حظيت المواجهة الثانية بإشادة واسعة.").some((i) => i.code === "broken_word"));
  assert.ok(!checkArticle(t, "وبعد أسابيع قليلة، هزمت مونرو جوليا مجددا في نزال شوارع حظي بإشادة واسعة.").some((i) => i.code === "broken_word"));
  assert.ok(!checkArticle(t, "وأوضح غرايسون أنه أصيب أثناء لف الأسلاك الشائكة حول ركبته ليضرب بها خصمه.").some((i) => i.code === "truncated_word"));
  assert.equal(applyCorrections("نفت ذلك قاطعة: لا يحدث. وحل أي اختلاقات بينهم."), "نفت ذلك بشكل قاطع: لا يحدث. وحل أي اختلافات بينهم.");
});

test("«لطالما … لفترة طويلة» loses the repeated «لفترة طويلة» (INCIDENTS #947)", () => {
  assert.equal(applyCorrections("لطالما حاولت النساء لفترة طويلة تعويض نقص التقنية."), "لطالما حاولت النساء تعويض نقص التقنية.");
  assert.equal(applyCorrections("غاب لفترة طويلة عن الحلبة."), "غاب لفترة طويلة عن الحلبة.");
});

// Round 2026-10-29: «اتحاد WNBA» (a basketball league) and «انتقل كايل فليتشر للحديث عن نفسه وتحدى» (INCIDENTS #954)
test('a non-wrestling league is «دوري», and «turned to himself and challenged» is just «تحدى» (round 2026-10-29)', () => {
  assert.equal(applyCorrections('قرر اتحاد WNBA إقامة المباراة'), 'قرر دوري WNBA إقامة المباراة');
  assert.equal(applyCorrections('انتقل كايل فليتشر للحديث عن نفسه وتحدى ويل أوسبراي'), 'تحدى ويل أوسبراي');
});

// Round 2026-10-29 03:15 UTC: «توجت كوين أميناتا ببطولة AEW TBS الجديدة», «ركلة ركبة جارية», «قوين أميناتا»/«جوش أكسندر» (INCIDENTS #956)
test("«crowned with the NEW championship» is blocked; «new champion» passes (INCIDENTS #956)", () => {
  const bad = checkArticle("كوين أميناتا تفوز ببطولة TBS", "توجت كوين أميناتا ببطولة AEW TBS الجديدة بعد فوزها على بيرسيفوني.");
  assert.ok(bad.some((i) => i.code === "crowned_new_belt"));
  assert.ok(BLOCKING_QA_CODES.includes("crowned_new_belt"));
  assert.ok(!checkArticle("كوين أميناتا تفوز ببطولة TBS", "توجت كوين أميناتا بطلة جديدة لبطولة AEW TBS بعد فوزها على بيرسيفوني.").some((i) => i.code === "crowned_new_belt"));
});

test("«running knee strike» is «ضربة ركبة مندفعة» (INCIDENTS #956)", () => {
  assert.equal(applyCorrections("سددت ضربة برأسها تلتها ركلة ركبة جارية لتثبت منافستها"), "سددت ضربة برأسها تلتها ضربة ركبة مندفعة لتثبت منافستها");
});

test("a source name spelled one letter off takes the glossary spelling, other names stay (INCIDENTS #956)", () => {
  assert.equal(fixNearGlossaryNames("انتزعت قوين أميناتا اللقب، واحتفظ داربي ألين بلقبه أمام جوش أكسندر", ["كوين أميناتا", "جوش ألكسندر"]),
    "انتزعت كوين أميناتا اللقب، واحتفظ داربي ألين بلقبه أمام جوش ألكسندر");
  // a different wrestler with the same family name is not «fixed»
  assert.equal(fixNearGlossaryNames("فاز جيمي يوسو", ["جاي يوسو"]), "فاز جيمي يوسو");
  assert.equal(fixNearGlossaryNames("فاز جيف هاردي", ["مات هاردي"]), "فاز جيف هاردي");
  // Long vowels written another way take the glossary spelling (INCIDENTS #1146)
  assert.equal(fixNearGlossaryNames("دافعت كيلاني جوردان عن لقبها ضد لايلا ديجز.", ["ليلى ديجز"]), "دافعت كيلاني جوردان عن لقبها ضد ليلى ديجز.");
  assert.equal(fixNearGlossaryNames("فاز جيمي يوسو", ["جاي يوسو"]), "فاز جيمي يوسو");
});

// Round 2026-10-29 05:15 UTC: «قصة النزال الموت» and «غير ترابطية» in the AEW Dynamite review (INCIDENTS #958)
test("«النزال الموت» and «غير ترابطية» are corrected (INCIDENTS #958)", () => {
  assert.equal(applyCorrections("استمرار الإثارة في قصة النزال الموت بين الطرفين"), "استمرار الإثارة في قصة نزال الموت بين الطرفين");
  assert.equal(applyCorrections("القصة بدت متسرعة وغير ترابطية مقارنة بنزال الرجال"), "القصة بدت متسرعة وغير مترابطة مقارنة بنزال الرجال");
});

// Round 2026-10-29 06:15 UTC: «ميتشين وبي فاب تتحدثن» (2nd person) and «ستريت بروفيتس» (INCIDENTS #959)
test("third-person feminine plural verbs and Street Profits are corrected (INCIDENTS #959)", () => {
  assert.equal(applyCorrections("ميتشين وبي فاب تتحدثن عن الفوز بأول ألقابهن"), "ميتشين وبي فاب يتحدثن عن الفوز بأول ألقابهن");
  assert.equal(applyCorrections("مع فريق ذا ستريت بروفيتس"), "مع فريق ذا ستريت بروفتس");
});

test("«بعرض عرض AEW Redemption» (a doubled 3-letter «عرض») is blocked, «استعرض عرض» is not (INCIDENTS #965)", () => {
  assert.ok(checkArticle("عنوان", "في مواجهة بدون قوانين بعرض عرض AEW Redemption.").some((i) => i.code === "repeated_word" || i.code === "doubled_show_word"));
  assert.ok(checkArticle("عنوان", "قدم عرض عرض AEW Dynamite مواجهة قوية.").some((i) => i.code === "repeated_word" || i.code === "doubled_show_word"));
  assert.ok(!checkArticle("عنوان", "بينما استعرض عرض TNA iMPACT باقة من أبرز لقطاته.").some((i) => i.code === "repeated_word" || i.code === "doubled_show_word"));
});

test("team members written twice, «النتيجة صالحه», a lone «ك» before a quote and the duals «يعيدان»/«بدلتين مطابقتين» (round 2026-10-30)", () => {
  assert.equal(autoFix("نجح فريق ذا جادجمنت داي (جي دي ماكدونا ودومينيك ميستيريو) المكون من جي دي ماكدونا ودومينيك ميستيريو في الفوز."),
    "نجح فريق ذا جادجمنت داي (جي دي ماكدونا ودومينيك ميستيريو) في الفوز.");
  assert.match(autoFix("وتمكن من حسم النتيجة صالحه بعد تنفيذ حركة تسونامي."), /حسم النتيجة لصالحه/);
  assert.match(autoFix("يفضل الفصل بين دوره ك \"الحكيم\" أمام الكاميرات وحياته."), /دوره كالحكيم أمام/);
  assert.match(autoFix("وأتبعها بحركة بدت ك \"سبيناروني\" صغيرة."), /بدت كسبيناروني صغيرة/);
  assert.ok(checkArticle("ذا ميز وماريس يعيدان تمثيل مشهد شهير", "نص.").some((i) => i.code === "dual_form"));
  assert.ok(checkArticle("ذا ميز يعيد تمثيل مشهد", "ارتدى الثنائي بدلتين مطابقتين للفيلم.").some((i) => i.code === "dual_noun"));
  assert.ok(checkArticle("عنوان", "يتضمن العرض ست مواجهات، منها اثنتان على الألقاب.").some((i) => i.code === "dual_noun"));
  assert.ok(checkArticle("عنوان", "يشعر بآلام وإرهاق شديدين في جسده.").some((i) => i.code === "dual_noun"));
  assert.equal(applyCorrections("فاز فريق لوس أمريكانو على خصومه، وفريق لوس أمريكانوس كمان"), "فاز فريق لوس أمريكانوس على خصومه، وفريق لوس أمريكانوس كمان");
  assert.equal(applyCorrections("ببقاء AEW على قناتي TBS وTNT وعبر قناتي *ESPN* و*ESPN2*، وقال: قناتي على يوتيوب"), "ببقاء AEW على قنوات TBS وTNT وعبر قنوات *ESPN* و*ESPN2*، وقال: قناتي على يوتيوب");
  assert.equal(applyCorrections("فاز بحركة براين باستر"), "فاز بحركة برين باستر");
});

test("dual_form: «تجتمعان» / «تحالفتا» (Syuri-Asuka story, round 2026-11-02) are blocked", () => {
  const t = "شوري وأسوكا تجتمعان من جديد";
  assert.ok(checkArticle(t, "اجتمعت المصارعة شوري مع أسوكا مؤخرا. وكانت الاثنتان قد تحالفتا مع هيكارو شيدا في عرض سابق أمام فريق قوي جدا.").some((i) => i.code === "dual_form" || i.code === "dual_noun"));
  assert.ok(checkArticle("شوري وأسوكا تجتمعان من جديد", "نص عادي طويل بما يكفي لكي يمر الفحص دون مشاكل أخرى في الاختبار.").some((i) => i.code === "dual_form"));
});

test("dual_form: «يتحولان» (AJ Lee / CM Punk title, round 2026-11-02 06:00) is blocked", () => {
  assert.ok(checkArticle("إيه جيه لي وسي ام بانك يتحولان إلى شخصيات في الهالوين", "نص عادي طويل بما يكفي لكي يمر الفحص دون مشاكل أخرى في الاختبار.").some((i) => i.code === "dual_form"));
});

test("dual_form: «تحالفا في / تمكنا من / ظهرا كفريق» (Page/Cass story, round 2026-11-02 07:00) is blocked, first-person «أننا تمكنا من» is not", () => {
  const filler = "نص عادي طويل بما يكفي لكي يمر الفحص دون مشاكل أخرى في الاختبار.";
  for (const bad of ["بيج كاس وإيثان بايج قد تحالفا في عرض الرو", "حيث تمكنا من تحقيق الفوز", "وإيثان بايج ظهرا كفريق في الربيع"]) {
    assert.ok(checkArticle("خبر عادي عن المصارعة", `${bad}. ${filler}`).some((i) => i.code === "dual_form"), bad);
  }
  assert.ok(!checkArticle("خبر عادي عن المصارعة", `قال: أتمنى لو أننا تمكنا من الاحتفاظ بالتصميم. ${filler}`).some((i) => i.code === "dual_form"));
});

test("invisible characters are stripped by autoFix and an empty «()» is blocked (Jake Paul story, 2026-11-02)", () => {
  assert.equal(autoFix("قال \u2060\u200Bجيك"), "قال جيك");
  assert.ok(checkArticle("عنوان", "قال سيدريك كان يتحدى في الماضي (\u2060) بعد ذلك.").some((i) => i.code === "invisible_char"));
  assert.ok(checkArticle("عنوان", "قال سيدريك كان يتحدى في الماضي () بعد ذلك.").some((i) => i.code === "empty_parens"));
  assert.ok(!checkArticle("عنوان", "قال سيدريك (أوكرانيا) بعد ذلك.").some((i) => i.code === "empty_parens"));
  assert.ok(BLOCKING_QA_CODES.includes("invisible_char") && BLOCKING_QA_CODES.includes("empty_parens"));
});

test("«كواليس العرض» twice in one sentence is blocked (INCIDENTS #1030: «…مقابلة مع تريك ويليامز في كواليس العرض الذي أكد»)", () => {
  const bad = "في كواليس العرض، أجرى بايرون ساكستون مقابلة مع تريك ويليامز في كواليس العرض الذي أكد أن خسارته ليست النهاية.";
  const ok = "في كواليس العرض، أجرى بايرون ساكستون مقابلة مع تريك ويليامز، وأكد ويليامز أن خسارته ليست النهاية.";
  assert.ok(checkArticle("عنوان", bad).some((i) => i.code === "repeated_backstage"));
  assert.ok(!checkArticle("عنوان", ok).some((i) => i.code === "repeated_backstage"));
  assert.ok(BLOCKING_QA_CODES.includes("repeated_backstage"));
});

test("«تحتزام» (تحت الحزام ملزوقة) is blocked (INCIDENTS #1031)", () => {
  const bad = "حاول المصارع الاعتداء على يوه، لكن الأخير تصدى له ووجه له ضربة تحتزام ثم نزع قناعه ليكشف هويته.";
  const ok = "حاول المصارع الاعتداء على يوه، لكن الأخير تصدى له ووجه له ضربة تحت الحزام ثم نزع قناعه ليكشف هويته.";
  assert.ok(checkArticle("عنوان", bad).some((i) => i.code === "broken_word"));
  assert.ok(!checkArticle("عنوان", ok).some((i) => i.code === "broken_word"));
});

test("construct duals before Latin names / «ال…» are blocked: «نزالي Blood & Guts», «مركزي الظهير» (round 2026-11-05)", () => {
  const bad1 = checkArticle("اتحاد AEW يقيم نزالي Blood & Guts في عرض AEW Dynamite", "نص.");
  assert.ok(bad1.some((i) => i.code === "dual_noun"));
  const bad2 = checkArticle("عنوان", "الذي يلعب في مركزي الظهير والمستقبل.");
  assert.ok(bad2.some((i) => i.code === "dual_noun"));
  assert.ok(!checkArticle("اتحاد AEW يقيم نزال Blood & Guts مرتين في عرض AEW Dynamite", "يلعب في مركز المدافع ومركز مستقبل الكرة.").some((i) => i.code === "dual_noun"));
});

test("«شبكتي TBS وHBO Max» (dual network) is blocked (round 2026-11-05)", () => {
  assert.ok(checkArticle("عنوان", "تم بث العرض عبر شبكتي TBS وHBO Max.").some((i) => i.code === "dual_noun"));
  assert.ok(!checkArticle("عنوان", "تم بث العرض عبر شبكة TBS ومنصة HBO Max.").some((i) => i.code === "dual_noun"));
});

test('«نزال فردي» فوقه فقرة «نزال ثلاثي» بيتمنع (INCIDENTS #1113)', () => {
  const bad = 'مقدمة العرض.\n\n**المواجهة الثانية: نزال فردي**\n\nأقيم نزال ثلاثي جمع بين جامبو وجامبو مارتينيز وبريو كيلر.\n\n🏆 **الفائز:** جامبو';
  assert.ok(checkArticle('نتائج عرض MLW Fusion', bad).some((i) => i.code === 'singles_label_multi_body'));
  assert.ok(!checkArticle('نتائج عرض MLW Fusion', bad.replace('نزال فردي', 'نزال ثلاثي')).some((i) => i.code === 'singles_label_multi_body'));
});

test("DDP's surname written «بايج» (Paige) is blocked, «بيج» passes (INCIDENTS #1122)", () => {
  const bad = checkArticle("دايموند دالاس بيج يدعو كودي", "قال دايموند دالاس بيج كلاما. أوضح بايج أن كودي رائع.");
  assert.ok(bad.some((i) => i.code === "ddp_surname"));
  const good = checkArticle("دايموند دالاس بيج يدعو كودي", "قال دايموند دالاس بيج كلاما. أوضح بيج أن كودي رائع.");
  assert.ok(!good.some((i) => i.code === "ddp_surname"));
});

// INCIDENTS #1132: «🤝 **النتيجة:** بلا نتيجة بسبب الاستبعاد» for a DQ win (CMLL Viernes Espectacular 6/11), and the dual
// forms «تختاران»، «حافظتا على»، «قطعتين معدنيتين»، «بطلي فرق» went live.
test("a DQ win written as «no result» and the new dual forms block publishing (#1132)", async () => {
  const { checkArticle: check, BLOCKING_QA_CODES: codes } = await import("../scripts/news-qa.ts");
  const pad = "\n" + "نص عادي عن النزال. ".repeat(30);
  assert.ok(codes.includes("dq_as_no_result"));
  assert.ok(check("نتائج عرض CMLL", "🤝 **النتيجة:** بلا نتيجة بسبب الاستبعاد" + pad).some((i: any) => i.code === "dq_as_no_result"));
  assert.ok(!check("نتائج عرض CMLL", "🏆 **الفائز:** فيراس ديل رينغ (بالاستبعاد)" + pad).some((i: any) => i.code === "dq_as_no_result"));
  assert.ok(!check("نتائج عرض CMLL", "🤝 **النتيجة:** بلا نتيجة بسبب التدخل" + pad).some((i: any) => i.code === "dq_as_no_result"));
  for (const bad of ["أنيتا فون وسافاير ريد تختاران مواجهة بايلي", "عندما حافظتا على حزام الفرق", "إضافة إلى قطعتين معدنيتين", "وبطلي فرق WWE NXT فريق فانيتي بروجيكت"]) {
    assert.ok(check("خبر", bad + pad).some((i: any) => i.code === "dual_form"), bad);
  }
  assert.ok(!check("خبر", "حافظ الثنائي على حزام الفرق واختار مواجهة بايلي" + pad).some((i: any) => i.code === "dual_form"));
});

test("«Go to Answer» in an English headline becomes «Go-To Answer» (#1132)", async () => {
  const { fixEnglishNames } = await import("../scripts/english-edition.ts");
  assert.equal(fixEnglishNames("Swerve Strickland Says PAC Was His Go to Answer"), "Swerve Strickland Says PAC Was His Go-To Answer");
});

test("a team-size heading that contradicts its paragraph is blocked (INCIDENTS #1136)", () => {
  const bad = "نتائج العرض كالتالي:\n\n**المواجهة الثانية: نزال فرق سداسي (Riot of Violence)**\n\nتغلب فريق سيشن موث مارتينا ونايلا روز ونايت شيد ولانا أوستن على فريق ريو وأليكسيس فالكون وسكاي سميتسون ومولي سبارتان في نزال فرق عشاري.\n\n🏆 **الفائز:** فريق سيشن موث مارتينا ونايلا روز\n";
  assert.ok(checkArticle("نتائج عرض Pro Wrestling EVE 157", bad).some((i) => i.code === "team_size_label"));
  assert.ok(!checkArticle("نتائج عرض Pro Wrestling EVE 157", bad.replace("فرق سداسي (", "فرق عشاري (")).some((i) => i.code === "team_size_label"));
  assert.ok(BLOCKING_QA_CODES.includes("team_size_label"));
});

test("a woman's win with a masculine purpose verb is blocked (INCIDENTS #1136)", () => {
  const bad = "تغير هذا المسار في عرض WWE RAW يوم 27 يوليو، عندما هزمت سول روكا ليفوز ببطولة القارات للسيدات. وتحدثت راكيل رودريغيز عن أهمية هذه اللحظة في مسيرتها الطويلة مع الشركة.";
  assert.ok(checkArticle("راكيل رودريغيز تتحدث عن لقبها", bad).some((i) => i.code === "fem_win_masc_purpose"));
  assert.ok(!checkArticle("راكيل رودريغيز تتحدث عن لقبها", bad.replace("ليفوز", "لتفوز")).some((i) => i.code === "fem_win_masc_purpose"));
  assert.ok(!checkArticle("نتائج", "تغلب فريق هاي هاي ميت على فريق هايبر أكتيف ليحصد اللقب في نهاية النزال الكبير.").some((i) => i.code === "fem_win_masc_purpose"));
  assert.ok(BLOCKING_QA_CODES.includes("fem_win_masc_purpose"));
});

test("a claim the source never makes is caught: candidate, vacant title, cancelled bookings (INCIDENTS #1138)", async () => {
  const { claimNotInSource } = await import("../scripts/news-qa.ts");
  const pad = " Kelley has been with WWE since 2016, though there was a hiatus from 2020 to 2022. She became a familiar face on RAW and SmackDown over the years and hosts backstage segments every week.";
  const kelley = "Maya Jama is leaving as the host of Love Island UK. With Jama out, WWE interviewer and personality Cathy Kelley is looking to tag in." + pad;
  assert.deepEqual(claimNotInSource("من جهتها، برزت كاثي كيلي كمرشحة بارزة لخلافة جاما في تقديم البرنامج.", kelley), ["مرشح بارز / candidate"]);
  assert.deepEqual(claimNotInSource("أبدت كاثي كيلي رغبتها في تقديم البرنامج.", kelley), []);
  assert.deepEqual(claimNotInSource("كيلي من أبرز المرشحين للمهمة.", kelley + " She is among the odds-on favorites."), []);
  const jada = "Jada Stone was hospitalized following a car wreck. Stone shared the update on her Instagram stories, saying she is okay. She posted photos of herself in the hospital and the smashed up car." + pad;
  assert.deepEqual(claimNotInSource("وبسبب الحادث، قامت ستون بإبلاغ الاتحادات المنظمة بإلغاء ارتباطاتها القادمة.", jada), ["إلغاء ارتباطات / cancelled bookings"]);
  assert.deepEqual(claimNotInSource("Stone has notified promoters regarding the cancellation of her upcoming bookings.", jada, "en"), ["إلغاء ارتباطات / cancelled bookings"]);
  assert.deepEqual(claimNotInSource("ألغت ستون ارتباطاتها القادمة.", jada + " She has pulled out of upcoming dates."), []);
  const green = "Stratton got the championship after Green had already gone through Liv Morgan to win the Women's Crown Jewel Championship." + pad;
  assert.deepEqual(claimNotInSource("Green had defeated Liv Morgan to win the vacant title.", green, "en"), ["لقب شاغر / vacant"]);
  assert.deepEqual(claimNotInSource("فازت باللقب الشاغر.", green), ["لقب شاغر / vacant"]);
  assert.deepEqual(claimNotInSource("فازت باللقب الشاغر.", green + " The title was vacated last week."), []);
  // too little source text proves nothing
  assert.deepEqual(claimNotInSource("فازت باللقب الشاغر.", "short"), []);
});

test("dual demonstratives and «إنهما/لأنهما» block publishing (INCIDENTS #1141)", () => {
  for (const body of ["قال: «كان هذان الرجلان إشبينين في حفل زفافي، إنهما بمثابة عائلتي».", "يعود الفضل للمخرج والمنتج لأنهما سمحا لنا بالتصوير.", "لا يشاركها في حصد هذين اللقبين سوى ستيفاني."]) {
    assert.ok(checkArticle("بيج إي يتحدث عن أصدقائه", body).some((i) => i.code === "dual_form"), body);
  }
  assert.ok(!checkArticle("بيج إي يتحدث عن أصدقائه", "قال إنهم بمثابة عائلته، وهؤلاء النجوم أصدقاؤه.").some((i) => i.code === "dual_form"));
});

test("«أنهما/بأنهما» and «العملاقين» block publishing; «انمت/مستلقة/الغيت» are corrected (INCIDENTS #1263)", () => {
  for (const body of ["أخبرها اثنان من الأطباء في غرفة العمليات بأنهما من معجبيها.", "أعلنت الإدارة عن مواجهة بين العملاقين أوسكار ولانس آرتشر.", "مشيرا إلى أنهما بنيا علاقة مهنية قوية."]) {
    assert.ok(checkArticle("تشيلسي غرين تتحدث عن جراحتها", body).some((i) => i.code === "dual_form" && BLOCKING_QA_CODES.includes(i.code)), body);
  }
  assert.ok(!checkArticle("تشيلسي غرين تتحدث عن جراحتها", "أخبرها بعض الأطباء بأنهم من معجبيها، وقالت إنها بخير.").some((i) => i.code === "dual_form"));
  assert.equal(applyCorrections("ردت على الاعتقاد بأنها انمت إلى المنصة"), "ردت على الاعتقاد بأنها انضمت إلى المنصة");
  assert.equal(applyCorrections("كانت مستلقة على طاولة العمليات"), "كانت مستلقية على طاولة العمليات");
  assert.equal(applyCorrections("وكانت الحلقة قد الغيت من العرض"), "وكانت الحلقة قد ألغيت من العرض");
  assert.equal(applyCorrections("عزف على الغيتار"), "عزف على الغيتار");
  assert.equal(applyCorrections("أشخاص مقربين بهذه العمق في حياته"), "أشخاص مقربين بهذا العمق في حياته");
});

test("a venue named «Pop's Nightclub» is not English wrestling jargon, but «pop» alone still is (INCIDENTS #1143)", () => {
  const jargon = (b: string) => checkArticle("نتائج عرض GCW الأخير في ولاية إيلينوي", b, []).some((i) => i.code === "english_jargon");
  assert.ok(!jargon("أقام اتحاد GCW عرضه في صالة Pop's Nightclub & Concert Venue بمدينة ساوجيت."));
  assert.ok(!jargon("أقيم العرض في صالة Pop’s Nightclub بمدينة ساوجيت."));
  assert.ok(jargon("حصل المصارع على pop كبير من الجمهور."));
});

test("«push» written as money words is caught when the source has no money (INCIDENTS #1217)", async () => {
  const { claimNotInSource } = await import("../scripts/news-qa.ts");
  const pad = " Meltzer pointed out that while WWE had initially been ambivalent over talents that decided not to travel to past Saudi shows, that had changed over the last few years and the babyface goes over in dark matches.";
  const src = "And then it got where if you say no to going, well you can say no, but we're going to have to readjust your push." + pad;
  assert.deepEqual(claimNotInSource("قد تغيرت لتشمل تعديل الدفعات أو خسارة الألقاب قبل العروض.", src), ["دفعات مالية / payments"]);
  assert.deepEqual(claimNotInSource("وحصل العديد من النجوم الشباب على دفعات قوية.", src), ["دفعات مالية / payments"]);
  assert.deepEqual(claimNotInSource("قد تغيرت لتشمل تراجع مكانة المصارع في القصص.", src), []);
  // «دفعات تصعيد المواهب» = batches of call-ups, not money
  assert.deepEqual(claimNotInSource("تم تصعيده للعروض الرئيسية ضمن دفعات تصعيد المواهب.", src), []);
  // money in the source: the money word stands
  assert.deepEqual(claimNotInSource("وتم خصم من راتب المصارع بعد رفضه السفر.", src + " His pay was docked."), []);
  assert.deepEqual(claimNotInSource("It could lead to adjusted pushes.", src, "en"), []);
});

test("Hardys story: reaction duals block, «صرف الحقيبة» and «ثنائي يخطب» fix themselves (INCIDENTS #1219)", async () => {
  const { checkArticle, applyCorrections } = await import("../scripts/news-qa.ts");
  const dual = (b: string) => checkArticle("مات هاردي وجيف هاردي في الرحلة البحرية يتحدثون عن الموقف", b).some((i: any) => i.code === "dual_form");
  assert.equal(dual("تابع مات وجيف الموقف بحماس كبير وصفقا بحرارة للثنائي."), true);
  assert.equal(dual("طلب يد صديقته أمام عيني مات وجيف مباشرة."), true);
  assert.equal(dual("رأيت الحادث أمام عيني مباشرة."), false);
  assert.equal(dual("تابع مات وجيف الموقف بحماس كبير وصفقوا بحرارة للثنائي."), false);
  assert.equal(applyCorrections("ثنائي يخطب أمام ذا هارديز"), "شاب يخطب صديقته أمام ذا هارديز");
  assert.equal(applyCorrections("عندما صرفت حقيبة Money in the Bank"), "عندما استخدمت حقيبة Money in the Bank");
  assert.equal(applyCorrections("بعد صرف الحقيبة أمام البطل"), "بعد استخدام الحقيبة أمام البطل");
  assert.equal(applyCorrections("ثم صرف الحقيبة أمام البطل"), "ثم استخدم الحقيبة أمام البطل");
  assert.equal(applyCorrections("عضو فريق ذا جادجمنت داي (The Judgment Day) تحدث"), "عضو فريق ذا جادجمنت داي تحدث");
});

test('INCIDENTS #1221: a sentence opening with «ومقره في» is blocked; motion graphics and Lingerie are corrected', () => {
  const issuesOf = (body: string) => checkArticle('اتحاد Power Slap يوجه إنذارا قانونيا إلى منافس جديد', body).map((i) => i.code);
  assert.ok(issuesOf('تعتمد المنافسة على الصفع في Power Slap. ومقره في مدينة لاس فيغاس بولاية نيفادا، ويستعد الاتحاد للإعلان.').includes('dangling_headquarters'));
  assert.ok(!issuesOf('وتستعد الشركة، التي يقع مقرها في مدينة لاس فيغاس بولاية نيفادا، للإعلان عن الأمر.').includes('dangling_headquarters'));
  assert.ok(BLOCKING_QA_CODES.includes('dangling_headquarters'));
  assert.equal(applyCorrections('منصب منتج مشارك للرسوم المتحركة'), 'منصب منتج مشارك للغرافيك المتحرك');
  assert.equal(applyCorrections('شركة Lingere Fighting Championships'), 'شركة Lingerie Fighting Championships');
});

test('INCIDENTS #1300: «وسط ترقب جماهيري كبير» and «تقام هذه الفعالية ضمن التمهيد…» filler are dropped; facts stay', () => {
  assert.equal(
    autoFix('تضم البطاقة نزالا ثلاثيا بين كوين أميناتا وبيرسيفوني ومايا وورلد. وتقام هذه الفعالية ضمن التمهيد لعروض AEW المرتقبة وسط ترقب جماهيري كبير.'),
    'تضم البطاقة نزالا ثلاثيا بين كوين أميناتا وبيرسيفوني ومايا وورلد.',
  );
  assert.equal(autoFix('سيدافع رينز عن لقبه أمام نايت، وسط ترقب جماهيري واسع لما ستسفر عنه المنافسات القادمة.'), 'سيدافع رينز عن لقبه أمام نايت.');
  const fact = 'ستنطلق المنظمة عام 2027 وسط ترقب جماهيري هائل ودعم استثماري ضخم يصل إلى ستين مليون دولار.';
  assert.equal(autoFix(fact), fact);
  const fact2 = 'تواجه مينا شيراكاوا كوين أميناتا، وسط ترقب جماهيري كبير لمواكبة تعليق مرسيدس موني التي ستتواجد على طاولة المعلقين.';
  assert.equal(autoFix(fact2), fact2);
});

test('INCIDENTS #1300: a «وسط ترقب جماهيري» tail with a relative clause keeps its fact', () => {
  const s = 'ستنطلق الفعاليات الثامنة مساء، وسط ترقب جماهيري كبير لهذه المواجهة القوية التي تبث مباشرة وبالمجان عبر منصة يوتيوب.';
  assert.equal(autoFix(s), s);
});

test('INCIDENTS #1387: a closing «وتواصل المنصة مراقبة أداء…» sentence is dropped; a sentence with a number stays', () => {
  assert.equal(
    autoFix('سجل العرض انخفاضا سنويا بنسبة 14.3% في المشاهدات العالمية. وتواصل المنصة مراقبة أداء عروض WWE بالتزامن مع توسع انتشارها الدولي.'),
    'سجل العرض انخفاضا سنويا بنسبة 14.3% في المشاهدات العالمية.',
  );
  const fact = 'وتواصل WWE متابعة أداء العرض بعد تسجيل 2,400,000 مشاهدة.';
  assert.equal(autoFix(fact), fact);
});

test('INCIDENTS #1387: «جابي فورزا» is corrected to the glossary spelling «غابي فورزا»', () => {
  assert.equal(applyCorrections('واجهت جابي فورزا البطلة'), 'واجهت غابي فورزا البطلة');
});

// INCIDENTS #1431: «ومع … وستشهد …» — a broken sentence with no main clause
test("a «ومع …» clause followed by «وس…» is caught (INCIDENTS #1431)", () => {
  const bad = checkArticle("عنوان", "ومع تأكيد المواعيد القضائية الجديدة لثمانية أسابيع ديسمبر وستشهد القضايا مزيدا من التطورات.", []);
  assert.ok(bad.some(i => i.code === "waw_after_ma_clause"));
  const ok = checkArticle("عنوان", "ومع توجه كل من بيكي لينش وستيفاني فوكون إلى العرض، تزداد الإثارة. ومع تحديد مواعيد جديدة، ستشهد القضية تطورات.", []);
  assert.ok(!ok.some(i => i.code === "waw_after_ma_clause"));
});

test("source's own coverage written as ours, «حجزين» and «الإجار» are caught (AEW Collision preview / Willie Mack 21/11)", () => {
  const promo = checkArticle("موعد انطلاق عرض AEW Collision الليلة", "يقام العرض الليلة.\n\nتتوفر تغطية حية للعرض عبر موقعنا بالتزامن مع انطلاقه، يعقبها بث مباشر عبر قناة اليوتيوب الخاصة بنا.");
  assert.ok(promo.some((i) => i.code === "source_self_promo"));
  assert.ok(BLOCKING_QA_CODES.includes("source_self_promo"));
  assert.ok(!checkArticle("موعد انطلاق عرض AEW Collision الليلة", "يقام العرض الليلة عبر شبكة TNT ومنصة Max.").some((i) => i.code === "source_self_promo"));
  assert.ok(checkArticle("ويلي ماك يتحدث عن عقده", "طلب تأمين حجزين له في الشهر.").some((i) => i.code === "dual_noun"));
  assert.equal(applyCorrections("لدفع أجر الإجار"), "لدفع الإيجار");
});

test("a doubled list «و» before a glossary name is fixed, «ووكر/وودز» stay (INCIDENTS #1548)", () => {
  assert.equal(autoFix("ثلاثي المكون من جوش ألكسندر ووهيتشيسيرو وروكي روميرو."), "ثلاثي المكون من جوش ألكسندر وهيتشيسيرو وروكي روميرو.");
  assert.equal(autoFix("فريق (المكون من وواردلو، ترينت بيريتا)."), "فريق (المكون من واردلو، ترينت بيريتا).");
  assert.ok(autoFix("فاز ووكر ستيوارت على خصمه.").includes("ووكر ستيوارت"));
  assert.ok(autoFix("حافلة بلونها الأصفر ووجود رمز.").includes("ووجود"));
});

test("a dual with a glued pronoun («انتصاريه»، «خسراه») is blocked (INCIDENTS #1548)", () => {
  assert.ok(checkArticle("عنوان خبر نيك واين", "استغل نيك واين انتصاريه على كريس جيريكو.").some((i) => i.code === "dual_form"));
  assert.ok(checkArticle("عنوان خبر الفريق", "سعيا لاستعادة اللقب الذي خسراه سابقا.").some((i) => i.code === "dual_form"));
  assert.ok(!checkArticle("عنوان خبر نيك واين", "استغل نيك واين فوزه مرتين على كريس جيريكو.").some((i) => i.code === "dual_form"));
});

test("a results intro naming a main event that isn't the last match is blocked (INCIDENTS #1548)", () => {
  const body = (intro: string) => `${intro}\n\n**المواجهة الأولى: نزال فردي**\n\nتغلب جاي وايت على هانغمان آدم بيدج.\n\n🏆 **الفائز:** جاي وايت\n\n**المواجهة الثانية: نزال فردي**\n\nانتصر كايل فليتشر على أندرادي إل إيدولو.\n\n🏆 **الفائز:** كايل فليتشر`;
  assert.ok(checkArticle("نتائج عرض AEW Dynamite", body("أقيم العرض أمس. وتصدر النزال الرئيسي مواجهة جمعت بين بانديدو وهانغمان آدم بيدج.")).some((i) => i.code === "intro_main_event_not_last"));
  assert.ok(!checkArticle("نتائج عرض AEW Dynamite", body("أقيم العرض أمس. واختتم العرض بالنزال الرئيسي بين كايل فليتشر وأندرادي إل إيدولو.")).some((i) => i.code === "intro_main_event_not_last"));
});

test("glued_result_names: a results line with the winner and loser glued together is blocked (INCIDENTS #1614)", () => {
  const codes = (b: string) => checkArticle("نتائج عرض Bodyzoi Pressure", b).map((i) => i.code);
  assert.ok(codes("**المواجهة الثانية: نزال فردي**\n\nهزمت ريو بولين.\n\n🏆 **الفائزة:** ريو").includes("glued_result_names"));
  assert.ok(codes("هزم ليدز لويس داز بلاك.").includes("glued_result_names"));
  for (const ok of ["فازت ريو على بولين.", "هزم باجانو خصمه ميردر كلاون.", "هزمت جوليا منافستها بليك مونرو.", "هزم غاريت بوردن نظيره كيران غراي.", "هزم فريق VCC كلا من سيان نونان وجاي."])
    assert.ok(!codes(ok).includes("glued_result_names"), ok);
  assert.ok(BLOCKING_QA_CODES.includes("glued_result_names"));
});

test("«ارتفع عدد مشاهدي وتقييمات العرض» while the rating fell is blocked (INCIDENTS #1628)", () => {
  const bad = "ارتفع عدد مشاهدي وتقييمات عرض WWE NXT في البث الذي أقيم يوم الثلاثاء. وحقق العرض تقييم 0.09، منخفضا عن تقييم 0.11.";
  assert.ok(checkArticle("ارتفاع عدد مشاهدي NXT", bad).some((i) => i.code === "viewership_direction_mixed"));
  assert.ok(BLOCKING_QA_CODES.includes("viewership_direction_mixed"));
  const good = "ارتفع عدد مشاهدي عرض WWE NXT في البث الذي أقيم يوم الثلاثاء. وحقق العرض تقييم 0.09، منخفضا عن تقييم 0.11.";
  assert.ok(!checkArticle("ارتفاع عدد مشاهدي NXT", good).some((i) => i.code === "viewership_direction_mixed"));
  assert.ok(!checkArticle("عنوان", "ارتفع عدد مشاهدي وتقييمات العرض، مرتفعا عن الأسبوع الماضي.").some((i) => i.code === "viewership_direction_mixed"));
});

test("«🏆 الفائز: لم يحدد (بسبب الإصابة)» written by the copy editor is a result line (INCIDENTS #1734)", async () => {
  const { noWinnerLines } = await import("../scripts/news-qa.ts");
  const bad = "نزال.\n\n🏆 **الفائز:** لم يحدد (بسبب الإصابة)\n";
  assert.ok(checkArticle("نتائج عرض WWE EVOLVE", bad + "x".repeat(300)).some((i) => i.code === "draw_as_winner"));
  assert.match(noWinnerLines(bad), /🤝 \*\*النتيجة:\*\* لم تحدد النتيجة \(بسبب الإصابة\)/);
  const { readFileSync } = await import("node:fs");
  assert.match(readFileSync("scripts/fightful-watcher.ts", "utf-8"), /body: noWinnerLines\(draft\.body\) \};\n  const blocking = checkArticle/);
});
