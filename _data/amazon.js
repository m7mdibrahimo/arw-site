// Amazon Egypt's associates program (owner 2026-12-09: «امازون مصر», then «كل الأشكال»). The site's tag, and the
// shelves of the store page (/store/) and of the row under the player: each item is an Amazon Egypt search, never a
// product's picture or price — Amazon allows those only from its own tools, and a price written here would go stale.
// assets/amazon.js keeps its own short row for under the player; tests/amazon.test.mts checks its searches are here.
// Shown only where ads show (never to «العضوية المميزة»), and to Egypt only: amazon.eg delivers inside Egypt.
const TAG = "arabwrestling-21";
const link = (q) => `https://www.amazon.eg/s?k=${encodeURIComponent(q)}&language=ar_AE&tag=${TAG}`;
const shelves = [
  { id: "games", name: "الألعاب", icon: "game", items: [
    { t: "لعبة المصارعة WWE 2K", q: "WWE 2K" },
    { t: "جهاز بلايستيشن 5", q: "PlayStation 5" },
    { t: "ذراع تحكم بلايستيشن", q: "DualSense controller" },
    { t: "ألعاب بلايستيشن 5", q: "PS5 games" },
  ] },
  { id: "fans", name: "منتجات المصارعة", icon: "belt", items: [
    { t: "مجسمات المصارعين", q: "WWE action figure" },
    { t: "أحزمة البطولة", q: "WWE championship belt" },
    { t: "قمصان المصارعة", q: "WWE t-shirt" },
    { t: "كتب المصارعة", q: "WWE book" },
  ] },
  { id: "screens", name: "الشاشات والبث", icon: "tv", items: [
    { t: "شاشات تلفزيون ذكية", q: "smart TV" },
    { t: "أجهزة البث للتلفزيون", q: "Android TV box" },
    { t: "سماعات رأس", q: "headphones" },
    { t: "راوتر واي فاي", q: "wifi router" },
  ] },
  { id: "fit", name: "اللياقة", icon: "fit", items: [
    { t: "بروتين واي", q: "whey protein" },
    { t: "دمبلز وأوزان", q: "dumbbells" },
    { t: "أحزمة المقاومة", q: "resistance bands" },
    { t: "كرياتين", q: "creatine" },
  ] },
];
for (const s of shelves) for (const i of s.items) i.url = link(i.q);
// the shelves' drawings (the same lines as assets/amazon.js)
const icons = {
  game: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><rect x="2" y="6" width="20" height="12" rx="6"/>',
  belt: '<path d="M2 10h4M18 10h4M2 14h4M18 14h4"/><circle cx="12" cy="12" r="5"/><path d="M12 9.5l.8 1.7 1.8.2-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.2z"/>',
  tv: '<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>',
  fit: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
};
module.exports = { tag: TAG, link, shelves, icons, note: "بصفتنا شريكًا في أمازون نربح من عمليات الشراء المؤهلة" };
