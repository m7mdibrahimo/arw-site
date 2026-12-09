# ads-frame — the site's ads, each in its own frame

Owner 2026-12-09: «اعمل اي حاجة المهم يدخلي فلوس». Ads came back (Adsterra), but in September one of them sent mobile visitors to a betting site on its own (INCIDENTS #48). An ad script in the page itself can move the page; an ad inside a frame on another address can't without a tap (Chrome, Safari and Firefox block it).

So every ad is `public/f.html` on **ads.arab-wrestling.com**, framed by the site:
- `f.html?t=b&k=<key>&w=300&h=250` a banner, `f.html?t=n&k=<key>&id=<slot>` a native ad (it tells the page its height).
- Only Adsterra's script address and a 32-letter key are accepted; `_headers` lets only arab-wrestling.com frame it; robots stay out.
- The site's side: `_data/ads.js` (slots and keys) and `assets/ads.js` (puts the frames in, never for «العضوية المميزة»).

Deploy (static files only, no Worker code runs: free): `npx wrangler deploy --config wrangler.ads.jsonc` from the repo root.
