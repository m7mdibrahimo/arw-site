// Content model of the site — the same folders, file names, field names and order as
// the old Decap panel had (retired 2026-09-28), so saved files stay byte-for-byte the same.
import { parse as parseYaml, stringify as stringifyYaml } from '../vendor/yaml/index.js';

export const FEDERATIONS = ['WWE', 'AEW', 'NJPW', 'TNA', 'ROH', 'MMA', 'INDIE'];

// Field order = config.yml order (the order Decap writes keys in).
export const COLLECTIONS = {
  shows: {
    label: 'العروض', singular: 'عرض', icon: 'show', color: '#7c6cf2', folder: 'content/shows', urlBase: '/shows/',
    order: ['show_type', 'federation', 'title', 'headline', 'card_title', 'program_name', 'library_federation', 'season_number', 'episode_number', 'maintenance', 'maintenance_note', 'description', 'event_date', 'date', 'duration', 'tags', 'image', 'servers', 'downloads_light', 'downloads_low', 'downloads_medium', 'downloads_high', 'body', 'layout'],
    defaults: { show_type: 'عرض', layout: 'post-layout.njk' },
    required: ['federation', 'title', 'duration', 'image'],
  },
  recaps: {
    label: 'الملخصات', singular: 'ملخص', icon: 'recap', color: '#f5a524', folder: 'content/recaps', urlBase: '/recaps/',
    order: ['federation', 'title', 'program_name', 'event_date', 'date', 'headline', 'description', 'tags', 'image', 'servers', 'body', 'layout'],
    defaults: { layout: 'post-layout.njk' },
    required: ['federation', 'title', 'headline', 'description', 'image'],
  },
  news: {
    label: 'الأخبار', singular: 'خبر', icon: 'news', color: '#14b8b3', folder: 'content/news', urlBase: '/news/',
    order: ['federation', 'title', 'date', 'tags', 'image', 'body', 'layout'],
    defaults: { layout: 'post-layout.njk' },
    required: ['federation', 'title', 'image'],
  },
  nostalgia: {
    label: 'حلقات النوستالجيا', singular: 'حلقة نوستالجيا', icon: 'nostalgia', color: '#38bdf8', folder: 'content/nostalgia', urlBase: '/nostalgia/',
    order: ['nostalgia_series', 'series_type', 'nostalgia_order', 'nostalgia_main', 'title', 'headline', 'tags', 'image', 'event_date', 'date', 'duration', 'servers', 'downloads_light', 'downloads_low', 'downloads_medium', 'downloads_high', 'body', 'layout'],
    defaults: { layout: 'post-layout.njk', tags: ['WWE', 'نوستالجيا'], nostalgia_order: 1 },
    required: ['nostalgia_series', 'title', 'image'],
  },
  nostalgia_series: {
    label: 'سلاسل النوستالجيا', singular: 'سلسلة', icon: 'folder', color: '#38bdf8', folder: 'content/nostalgia-series', urlBase: '/nostalgia/',
    order: ['title', 'series_type', 'federation', 'year', 'added_at', 'tags', 'image', 'description'],
    defaults: { series_type: 'shows', federation: 'WWE', tags: ['WWE', 'نوستالجيا'] },
    required: ['title', 'year', 'image'],
  },
};

// ── File names (same as the Decap «slug» settings) ─────────────────────────
export function slugify(text) {
  return String(text || '')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150);
}
const pad = (n) => String(n).padStart(2, '0');
export function newFileSlug(collection, data, now = new Date()) {
  const base = slugify(data.title) || 'بدون-عنوان';
  if (collection === 'nostalgia_series') return `${now.getFullYear()}-${base}`;
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `${stamp}-${base}`;
}

// ── Dates in the site's format ─────────────────────────────────────────────
// «2026-09-27T19:02:00.000+03:00», as the old panel writes them
export function isoLocal(d = new Date()) {
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const hh = pad(Math.floor(Math.abs(off) / 60)), mm = pad(Math.abs(off) % 60);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.000${sign}${hh}:${mm}`;
}
export function dateOnly(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function toDate(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  const d = new Date(String(v));
  return isNaN(d) ? null : d;
}

// ── Front matter ───────────────────────────────────────────────────────────
export function parseFile(raw) {
  const text = String(raw || '').replace(/^﻿/, '');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: text, keys: [], gap: true };
  // Dates stay strings (YAML 1.2), exactly as written — they are written back unchanged.
  const data = parseYaml(m[1]) || {};
  return { data, body: m[2].replace(/^\r?\n/, ''), keys: Object.keys(data), gap: /^\r?\n/.test(m[2]), eol: /\n$/.test(text) };
}

const EMPTY = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

export function serializeFile(collection, data, body, originalKeys = [], gap = true, eol = true) {
  const def = COLLECTIONS[collection];
  const out = {};
  // Keys the file already had keep their place (source_id, permalink, published_at, …).
  const keys = [...originalKeys];
  for (const k of def.order) if (k !== 'body' && !keys.includes(k)) keys.push(k);
  for (const k of Object.keys(data)) if (k !== 'body' && !keys.includes(k)) keys.push(k);
  for (const k of keys) {
    if (k === 'body') continue;
    const v = data[k];
    if (EMPTY(v) && !originalKeys.includes(k)) continue; // don't add empty optional fields
    if (v === undefined) continue;
    out[k] = v;
  }
  const yaml = stringifyYaml(out, { lineWidth: 0, minContentWidth: 0 }).trimEnd();
  const text = String(body || '').trim();
  return `---\n${yaml}\n---\n${text ? `${gap ? '\n' : ''}${text}${eol ? '\n' : ''}` : ''}`;
}

// ── Helpers for the forms ──────────────────────────────────────────────────
export function extractUrls(text) {
  const found = String(text || '').match(/https?:\/\/[^\s"'<>]+/g) || [];
  return [...new Set(found.map(u => u.replace(/[),.;]+$/, '')))];
}
export const linesToText = (arr) => arr.join('\n');
export const textToLines = (t) => String(t || '').split(/\n+/).map(s => s.trim()).filter(Boolean);

/** «عرض الرو 21.09.2026 مترجم» for the next episode: the last headline with the new date. */
export function nextHeadline(previousHeadline, eventDate) {
  if (!previousHeadline || !eventDate) return '';
  const d = toDate(eventDate);
  if (!d) return '';
  const dd = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  const replaced = previousHeadline.replace(/\d{1,2}[./-]\d{1,2}[./-]\d{4}/, dd);
  return replaced !== previousHeadline ? replaced : '';
}
/**
 * Keeps the episode code in a title or headline in step with the season/episode fields: four
 * episodes of Dark Side Of The Cage made from «حلقة جديدة بنفس البيانات» all kept «S02E01» in the
 * English title while their numbers said 2–5, and that title went out on every platform
 * (INCIDENTS #166). «S02E01» and «الموسم 2 الحلقة 1» follow the fields; anything else is untouched.
 */
export function syncEpisodeCode(text, season, episode) {
  const t = String(text || '');
  const ep = /^\d{1,3}$/.test(String(episode ?? '').trim()) ? Number(episode) : null;
  const se = /^\d{1,2}$/.test(String(season ?? '').trim()) ? Number(season) : null;
  if (ep === null) return t;
  return t
    .replace(/\bS(\d{1,2})E\d{1,3}\b/i, (_m, s) => `S${pad(se ?? Number(s))}E${pad(ep)}`)
    .replace(/(الحلقة\s+)\d{1,3}/, `$1${ep}`)
    .replace(/\b(Episode)\s+\d{1,3}\b/i, `$1 ${ep}`)
    .replace(/(الموسم\s+)\d{1,2}/, (m, a) => (se === null ? m : `${a}${se}`));
}
/**
 * Tags a template brought in that name the template's programme, once the item became another
 * programme. AAA Worlds Collide 2026 was filled from TripleMania and went live tagged «TripleMania»
 * and «ايه ايه ايه تربل مانيا» (INCIDENTS #192). A template tag stays when the new programme, title
 * or headline still contains it («AAA», «ايه ايه ايه»); tags typed by hand are never touched.
 */
export function dropStaleTemplateTags(tags, template, data) {
  const list = Array.isArray(tags) ? tags : [];
  const norm = (x) => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!template || !Array.isArray(template.tags)) return list;
  const from = norm(template.program), to = norm(data && data.program_name);
  const now = norm([data.program_name, data.title, data.headline].join(' '));
  // Another programme: every tag it brought along that the new show doesn't name goes.
  // The same programme («CMLL» → «CMLL»): only the tags naming the old show's own title do —
  // «Noche De Campeones» stayed on «CMLL Martes De Glamour» (INCIDENTS #261).
  const was = norm([template.title, template.headline].join(' '));
  const inherited = new Set(template.tags.map(norm).filter(t => from && from !== to ? true : t && was.includes(t)));
  if (!inherited.size) return list;
  return list.filter(t => !inherited.has(norm(t)) || now.includes(norm(t)));
}
/**
 * The next episode's name from the one before: «WWF Tough Enough S01E13» → «…S01E14»,
 * «… الموسم 1 الحلقة 13» → «… الحلقة 14», «Episode 3»/«Part 3»/«#3» → 4. «حلقة جديدة بنفس البيانات»
 * on a nostalgia episode used to leave both names empty: they carry no date to move forward (the owner).
 */
export function nextEpisodeTitle(text, n) {
  const t = String(text || '');
  if (!t || !Number.isFinite(n) || n < 1) return '';
  const out = t
    .replace(/\bS(\d{1,2})E\d{1,3}\b/i, (_m, se) => `S${se}E${pad(n)}`)
    .replace(/(الحلقة\s+)\d{1,3}/, `$1${n}`)
    .replace(/\b(Episode|Ep\.?|Part|Chapter)\s+\d{1,3}\b/i, (_m, w) => `${w} ${n}`)
    .replace(/(^|\s)#\d{1,3}\b/, `$1#${n}`);
  return out !== t ? out : '';
}
/** The episode number a program's show carries: its own field, else «الحلقة 1», «S03E24», «Episode 1» in its names. */
export function episodeNumberOf(d) {
  if (/^\d{1,3}$/.test(String(d?.episode_number ?? '').trim())) return Number(d.episode_number);
  const m = String(d?.headline || '').match(/الحلقة\s+(\d{1,3})/) || String(d?.title || '').match(/\bS\d{1,2}E(\d{1,3})\b|\bEpisode\s+(\d{1,3})\b/i);
  return m ? Number(m[1] || m[2]) : 0;
}
/**
 * «حلقة جديدة بنفس البيانات» on a program (owner 2026-12-19: «ينسخ كل حاجة زي العروض»). A weekly show's names follow the
 * new date; a program's carry an episode number instead («برنامج أشرطة توني ستورم - الحلقة 1 (الروتين اليومي) مترجمة»), so
 * both came out empty. They move to the next free episode of the same season here. `names` are the copied episode's own
 * («الروتين اليومي», «Mundanities»): kept for the owner to type over, and pointed at until they are. null = not a program.
 */
export function nextProgramEpisode(src, items = []) {
  const own = episodeNumberOf(src);
  if (!src || (src.show_type !== 'برنامج' && !own)) return null;
  const season = (d) => String(d.season_number || (String(d.title || '').match(/\bS(\d{1,2})E\d/i) || [])[1] || 1).replace(/^0+/, '');
  const same = (items || []).filter(d => d && d.collection === 'shows' && src.program_name && d.program_name === src.program_name && season(d) === season(src));
  const number = own ? Math.max(own, ...same.map(episodeNumberOf)) + 1 : 0;
  const move = (t) => (number && nextEpisodeTitle(t, number)) || String(t || '');
  const names = [(String(src.headline || '').match(/الحلقة\s+\d{1,3}\s*\(([^)\d]{2,})\)/) || [])[1], (String(src.title || '').match(/\bEpisode\s+\d{1,3}\s*:\s*(\D{2,})$/i) || [])[1]].filter(Boolean).map(x => x.trim());
  return { number, title: move(src.title), headline: move(src.headline), names };
}
/** The next free place in a nostalgia series: one after the highest episode already in it. */
export function nextNostalgiaOrder(items, series) {
  const orders = (items || []).filter(d => d && d.collection === 'nostalgia' && d.nostalgia_series === series).map(d => Number(d.nostalgia_order) || 0);
  return (orders.length ? Math.max(...orders) : 0) + 1;
}
export function descriptionFromHeadline(headline) {
  const h = String(headline || '').replace(/\s*\d{1,2}[./-]\d{1,2}[./-]\d{4}\s*/, ' ').replace(/\s+/g, ' ').trim();
  if (!h) return '';
  // «… مترجم» (عرض) and «… مترجمة» (حلقة) both: the word stays as written, once (Tough Enough episodes)
  const m = h.match(/\s*(مترجمة?)$/);
  // a program has no matches: the owner's own words for one
  const all = /^(?:برنامج|مسلسل)\s/.test(h) ? 'الأحداث والتفاصيل' : 'النزالات والأحداث';
  return m ? `${h.slice(0, m.index)} ${m[1]} بالكامل مع جميع ${all}.` : `${h} بالكامل مع جميع ${all}.`;
}
export function hostName(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } }

/** What a finished item still misses (shown as warnings, never blocking a save unless required). */
export function checklist(collection, data) {
  const def = COLLECTIONS[collection];
  const items = [];
  const has = (k) => !EMPTY(data[k]);
  const need = (k, label) => items.push({ ok: has(k), label, required: def.required.includes(k) });
  if (def.required.includes('federation') || 'federation' in (data || {})) need('federation', 'الاتحاد');
  need('title', collection === 'news' ? 'عنوان الخبر' : 'الاسم');
  if (collection !== 'news' && collection !== 'nostalgia_series') need('headline', 'العنوان العربي');
  need('image', 'صورة الغلاف');
  if (['shows', 'recaps', 'nostalgia'].includes(collection)) {
    items.push({ ok: Array.isArray(data.servers) && data.servers.some(s => s && s.url), label: 'سيرفر مشاهدة واحد على الأقل', required: false });
  }
  // A weekly show without its programme never links to its other episodes («املأ من آخر حلقة», the
  // series pages): TNA iMPACT 01.10.2026 went live without one (INCIDENTS #235). Every show has one now: the
  // «فعالية سنوية» option is gone, every show is listed the same way (INCIDENTS #332)
  if (collection === 'shows') need('program_name', 'اسم البرنامج');
  if (['shows', 'nostalgia'].includes(collection)) {
    need('duration', 'مدة العرض');
    items.push({ ok: ['downloads_multi', 'downloads_light', 'downloads_low', 'downloads_medium', 'downloads_high'].some(k => has(k)), label: 'روابط تحميل', required: false });
  }
  if (collection === 'news') items.push({ ok: String(data.body || '').trim().length > 40, label: 'نص الخبر', required: false });
  return items;
}
