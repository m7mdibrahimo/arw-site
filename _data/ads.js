// The site's ads (owner 2026-10-15: none yet; «لما انزل في الموقع اعلانات … المشترك مش هيكون عنده اي اعلانات»).
//
// Every ad goes through here, so a member with «العضوية المميزة» never gets one, of any kind:
//   • scripts: an ad network's script address (AdSense, pop-under, push, in-page…). _includes/theme-init.njk loads each
//     one on every page, but only when window.arwShowAds() is true — never for a member with the membership.
//   • a spot for an ad inside a page: an element with class «arw-ad» (or the attribute data-arw-ad); it's hidden
//     for those members from the first paint, and the common networks' own elements are hidden for them too.
//   • a script written by hand anywhere else: wrap it in  if (window.arwShowAds && window.arwShowAds()) { … }
// A visitor and a free member see ads as everyone does; the membership's end brings them back, renewing takes them away.
module.exports = {
  // AdSense refused the site («محتوى منخفض القيمة»), so its script left again on 2026-12-09.
  // Ezoic: its four scripts (two privacy ones, the header script, analytics) ran here from 2026-12-09 (INCIDENTS #1581)
  // while the site waited in its Incubator. Ezoic refused the site («Status: not approved», both dashboards, seen
  // 2026-12-12), so they went out (owner 2026-12-12: «أيوه شيلها») — they slowed every page for nothing. If Ezoic
  // approves it later: put back, in this order and first in the list, cmp.gatekeeperconsent.com/min.js and
  // the.gatekeeperconsent.com/cmp.min.js (both data-cfasync="false", async false), www.ezojs.com/ezoic/sa.min.js,
  // ezoicanalytics.com/analytics.js (async false); set ezoic: true; and the ads.txt step in eleventy.config.js
  // (srv.adstxtmanager.com/19390/arab-wrestling.com, git history of 2026-12-09).
  scripts: [
    // Monetag back beside Adsterra, in places Adsterra has none (owner 2026-12-10: «زود اعلانات علي ال موجودة ولكن من
    // موقع مونتاج … في اماكن مختلفة … مش هتحط مكانه انت هتزود»). Its own scripts in our pages, like Ezoic's
    // (INCIDENTS #48 kept networks out; the owner chose this). Site 3614220, verified by the meta tag in theme-init.
    // Never for «العضوية المميزة»: theme-init loads this list only when window.arwShowAds() is true.
    //   • In-Page Push (zone 12458289): the small push-style box in a corner of the page
    //   • Vignette (zone 12464349): a full-screen ad between two pages, with its own close button
    { src: "https://nap5k.com/tag.min.js", attrs: { "data-zone": "12458289" } },
    { src: "https://n6wxm.com/vignette.min.js", attrs: { "data-zone": "12464349" } },
  ],
  ezoic: false,
  // The ad spots in a page (owner 2026-12-09: «اعمل اي حاجة المهم يدخلي فلوس … ولو عايز تحط كذا شركة اعلانات حط عادي»):
  // each is a frame on ads.arab-wrestling.com (ads-frame/README.md), so an ad can never move the visitor's page — the
  // September Adsterra ad that sent phones to a betting site (INCIDENTS #48) stays stuck in its box. assets/sx.js
  // puts the frames in, never for «العضوية المميزة». A spot: t "b" banner (w×h) or "n" native; mobile under 760px wide.
  frame: "https://ads.arab-wrestling.com",
  // (off for an hour on 2026-12-09 after the first day's numbers — all banners ≈ $0.01 of $0.71 — then back the same
  // day at the owner's word: «رجع البنرات كلها في الموقع كله زي ما كانت»)
  slots: {
    top: { desktop: { t: "b", k: "0836abe965fa39f9315540184f58b5a8", w: 728, h: 90 }, tablet: { t: "b", k: "4cad106df846729536a062dd62a53adf", w: 468, h: 60 }, mobile: { t: "b", k: "dda1cc4188deb500aa99df5341c8d852", w: 320, h: 50 } },
    // a strip between a page's sections, every third place (owner 2026-12-09: the 468×60, 160×300 and 160×600 units, «فعلهم»)
    strip: { desktop: { t: "b", k: "4cad106df846729536a062dd62a53adf", w: 468, h: 60 }, mobile: { t: "b", k: "dda1cc4188deb500aa99df5341c8d852", w: 320, h: 50 } },
    inline: { t: "b", k: "9ac40c2e2e5f5c809304a0eea96dbdff", w: 300, h: 250 },
    native: { t: "n", k: "f94fa42d357de8273771731d9656f234" },
    // the strip pinned to the bottom of a phone's screen (assets/sx.js anchor(); owner 2026-12-12, «أيوه اعملهم»)
    anchor: { t: "b", k: "dda1cc4188deb500aa99df5341c8d852", w: 320, h: 50 },
  },
  // after every 5th pop, a small «tired of ads? the membership has none» note at the bottom, at most once in 30 minutes
  // (owner 2026-12-12: «اقرفهم بالاعلانات لدرجة انهم يشتركو … بطريقة غير مباشرة»); assets/sx.js nudge()
  nudge: { every: 5, minutes: 30 },
  // the pop (owner 2026-12-09: «اعلانات بوب اب … فعل كله»): the first click of a visit opens Adsterra's link in a new
  // tab, then every `every`-th click and every press of a server, never two within `seconds` (owner, the same night:
  // every click was «اوفر», a wait of minutes felt like none; «في الموقع كله … بذكاء»). A plain link opened by
  // assets/sx.js, not the network's pop-under script: that one would run in the site's own pages (INCIDENTS #48). The
  // real pop-under runs on the waiting page (ads-frame/public/go.html).
  pop: {
    url: "https://budgetezy.org/4/dc317de864e6bf817f255e5166299150",
    // the pop's links; more than one take turns, one pop each. Adsterra's, then Monetag's direct link (owner 2026-12-10:
    // «اذا كان منبثق او بانرات وبنصاديق وشرايط … عايز نفس الكمية»; a browser lets one click open one tab only, so the two
    // networks share the clicks. Monetag's link paid a CPM like Adsterra's on 12-09: $0.32 vs $0.27)
    // Two turns of three to Monetag (owner 2026-12-12: «الاتنين موجودين وليهم اعلاناتهم … المهم اكسب فلوس وفلوس كتير»):
    // a click opens one tab only, so a turn is the only share there is; Monetag's link paid about twice as much a pop —
    // CPM $0.68 on 2,365 pops (12-09..12-12) against Adsterra's Smartlink $0.28 on 13,380 — so a pop is worth more there,
    // and Adsterra keeps every third pop plus all its banners, the social bar and the waiting page. Look again at both
    // dashboards in a few days: if Monetag's CPM falls under Adsterra's, turn back to one each.
    urls: ["https://uplcm.com/4/12458084", "https://budgetezy.org/4/dc317de864e6bf817f255e5166299150", "https://uplcm.com/4/12458084"],
    // …and where one network clearly earns more a turn, that country's pops all go to it (owner 2026-12-18: «نفّذ التوزيع»;
    // INCIDENTS #1772). Money per turn, both dashboards, 12-13..12-17 (Monetag had two turns of three, so its total is
    // halved): Adsterra in Egypt ($2.58 against $1.80), Morocco (.54/.24), Iraq (.19/.04), Jordan (.16/.08), Algeria
    // (.15/.09); Monetag in the Emirates (.80/.04), Oman (.20/.11), Bahrain (.08/.04). Anywhere else, or when the country
    // isn't known yet, they take turns as above. Per turn, not CPM: Monetag counts about half of the pops it's given.
    by: [
      { url: "https://budgetezy.org/4/dc317de864e6bf817f255e5166299150", cc: "EG MA IQ JO DZ" },
      { url: "https://uplcm.com/4/12458084", cc: "AE OM BH" },
    ],
    every: 1, seconds: 3, // every click, never two within 3 s, and never from a close button (assets/sx.js closeLike).
    // Google first (owner 2026-12-12: «لو في اي حاجة ممكن جوجل بسببها يخلي موقعي يضيع من خانات البحث … شيلها … وفي
    // نفس الوقت عايز اكسب»): tabs one after another on quick taps, and a close button that opens an ad, are what
    // Chrome's abusive-experience review names («misleading» elements), so the 3 s gap is back (it was 0 for an hour)
    // and the close buttons are out. One tab per click is the browser's rule anyway (tried: eight asked, one opened).
  }, // every click again (owner 2026-12-09: «انا عايز ال يدخلي فلوس وخلاص» — the pop is ~90% of the money); 5 s only so a
     // double tap opens one. If visitors fall at the week review, go back to every: 2
  // the players (owner: «حتي في المشغلات نفسها اعلانات بوب اب»): a server opens the pop (above), and every play or
  // server shows an ad for `wait` seconds first (assets/sx.js)
  player: { wait: 5, preroll: true },
  // (pageGate — an ad box over every page before it opens — ran for an hour on 2026-12-12 and went out the same day:
  // Google lowers pages a full-screen box covers when a visitor arrives from search, on phones above all — the
  // «intrusive interstitials» rule — and the owner put Google first: «لو في اي حاجة ممكن جوجل بسببها يخلي موقعي يضيع
  // من خانات البحث … شيلها». assets/sx.js pageGate() stays, asleep without this key. The box before a show's server
  // stays: it comes only on a press of play, not over the page as it opens.)
  // Back the same day in its Google-safe form (owner: «اقرفهم بالاعلانات لدرجة انهم يشتركو وفي نفس الوقت عايز الموقع
  // امن»): only between two pages of the site, never on a page reached from Google or another site, and «أكمل إلى
  // الصفحة» is there at once (wait 0 — no countdown); the button opens one pop. assets/sx.js pageGate().
  pageGate: { wait: 0 },
  // the social bar (owner: «في حاجة اسمها سوشيال بار فعلها»), in a frame pinned to the screen's corner (ads-frame/public/s.html)
  social: "8291ecddee8e87591bb64ca43b1dfd7a",
  // the side banners on a wide screen, beside the page in its empty margins: 160×600 when the screen is tall enough,
  // 160×300 when not; never over the page's own content (assets/sx.js looks under them first), never on a phone
  rails: { tall: { k: "13d4564c8e56567da9a2544db9524e8f", w: 160, h: 600 }, short: { k: "af856bdea528e8ca4d94c8d6146a1826", w: 160, h: 300 } },
  // the waiting page before a download link (owner: «روابط التحميل … صفحة شبه ادفلاي … بشكل تلقائي»): a free visitor's
  // download card opens it (pages/go.njk, assets/post-player.js); «العضوية المميزة» goes straight to the file
  // More ads at a download (owner 2026-12-12: «زود الاعلانات المنبثقة عند صفحة التحميل وعن التحميل كتير اوي … لان اغلب
  // الناس عندي بتحمل»): the card opens the waiting page in the same tab and one ad in a new one; the waiting page has two
  // steps — three since 12-13, «بدل ما هي 2 خليها 3» (10 s, «جهّز رابط التحميل», 5 s, «أكّد طلب الرابط», 5 s, the link), each press one ad; a tap anywhere else there opens one as on every
  // page. Four or more ads a download, each from a press of its own, none from a close button (Google first).
  go: "/go/",
};
