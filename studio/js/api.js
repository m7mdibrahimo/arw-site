// Talks to the site's worker (login, saving to the repo, publishing status).
// On this computer (localhost) nothing reaches the live site: login and the dashboard
// talk to a local copy of the worker, and saving writes the files on disk through
// the local CMS server — the same way the old panel's local mode works.
import { COLLECTIONS } from './schema.js';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|.*\.local)$/.test(location.hostname);
export const IS_LOCAL = LOCAL;
const WORKER = LOCAL ? `http://${location.hostname === 'localhost' ? 'localhost' : location.hostname}:8787` : 'https://arw-site-bot.m7mdibrahimpc.workers.dev';
const LOCAL_FS = `http://${location.hostname}:8081/api/v1`;
const TOKEN_KEY = 'arw_studio_token';
const USER_KEY = 'arw_studio_user';

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}
export function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
}
export function saveSession({ token, user, remember }) {
  try {
    const store = remember ? localStorage : sessionStorage;
    (remember ? sessionStorage : localStorage).removeItem(TOKEN_KEY);
    store.setItem(TOKEN_KEY, token);
    if (user) store.setItem(USER_KEY, JSON.stringify(user));
  } catch {}
}
export function updateUser(user) {
  try { for (const s of [localStorage, sessionStorage]) if (s.getItem(TOKEN_KEY)) s.setItem(USER_KEY, JSON.stringify(user)); } catch {}
}
export function clearSession() {
  try { for (const s of [localStorage, sessionStorage]) { s.removeItem(TOKEN_KEY); s.removeItem(USER_KEY); } } catch {}
}

export class ApiError extends Error {
  constructor(message, status, data) { super(message); this.status = status; this.data = data; }
}

async function call(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  let res;
  // a page's data that doesn't come in 25 seconds: said so, with «تحديث», never a spinner for ever (owner 2026-10-15:
  // «صفحة الاعضاء … عمالة تلف علي الفاضي»); a save takes as long as it takes
  const ctl = method === 'GET' && typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), 25000) : 0;
  try {
    res = await fetch(`${WORKER}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctl ? ctl.signal : undefined });
  } catch (e) {
    if (ctl && ctl.signal.aborted) throw new ApiError('الخادم اتأخر في الرد. دوس «تحديث» وجرّب تاني.', 0);
    throw new ApiError(LOCAL ? 'الخادم المحلي للّوحة مش شغال.' : 'مفيش اتصال بالإنترنت أو الخادم مش بيرد.', 0);
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data.auth === false) {
    clearSession();
    window.dispatchEvent(new CustomEvent('studio:logout', { detail: data.error }));
  }
  if (!res.ok || data.success === false) throw new ApiError(data.error || `خطأ ${res.status}`, res.status, data);
  return data;
}

/** A picture sent as it is (not JSON): a room's background */
async function upload(path, blob) {
  let res;
  try { res = await fetch(`${WORKER}${path}`, { method: 'POST', headers: { 'Content-Type': blob.type, Authorization: `Bearer ${getToken()}` }, body: blob }); }
  catch (e) { throw new ApiError('مفيش اتصال بالإنترنت أو الخادم مش بيرد.', 0); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new ApiError(data.error || `خطأ ${res.status}`, res.status, data);
  return data;
}

/** One piece of a file going up to «سيرفر التفريغ» (worker/src/enc-upload.ts), with its progress as it goes */
function uploadPiece(path, blob, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${WORKER}${path}`);
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.setRequestHeader('Authorization', `Bearer ${getToken()}`);
    x.upload.onprogress = (e) => { if (onProgress && e.lengthComputable) onProgress(e.loaded); };
    x.onload = () => {
      let data = {};
      try { data = JSON.parse(x.responseText || '{}'); } catch {}
      if (x.status >= 200 && x.status < 300 && data.success !== false) resolve(data);
      else reject(new ApiError(data.error || `خطأ ${x.status}`, x.status, data));
    };
    x.onerror = () => reject(new ApiError('الاتصال اتقطع', 0));
    x.ontimeout = () => reject(new ApiError('الاتصال اتأخر', 0));
    x.timeout = 10 * 60_000;
    x.send(blob);
  });
}

/** Like call(), but hands back a «didn't work» answer (success:false) instead of throwing —
 *  the publishing tools show each platform's own result. Network/permission errors still throw. */
async function callResult(path, opts = {}) {
  try { return await call(path, opts); }
  catch (e) { if (e.data && (e.data.results || e.data.code) && e.status !== 401 && e.status !== 403) return e.data; throw e; }
}

/** The bell: what happened on the site in the last two days (worker: studioNotifications). */
export const notifications = () => call('/api/studio/notifications');

// ── Publishing tools (the old /admin/ pages, now in the panel) ──────────────
export const tools = {
  socialStatus: (urls) => call('/api/studio/tools/social', { method: 'POST', body: { urls } }),
  socialPause: () => call('/api/studio/social/pause'),
  serverSubsOnly: (on) => call('/api/studio/tools/server/subsonly', { method: 'POST', body: { on } }),
  setSocialPause: (paused) => call('/api/studio/social/pause', { method: 'POST', body: { paused } }),
  /** One platform per request (the worker's rule), so each gets its own result. */
  publish: (item, platform, force = false) => callResult('/api/social/manual-publish', { method: 'POST', body: {
    title: item.title, text: item.headline || item.description || '', url: `https://arab-wrestling.com${item.url}`, image: item.image, kind: item.kind, platforms: [platform], force } }),
  sources: () => call('/api/studio/tools/sources'),
  pause: (paused) => call('/api/watcher/toggle', { method: 'POST', body: { enabled: !paused } }),
  addNews: (urls) => call('/api/watcher/dispatch', { method: 'POST', body: { urls } }),
  checkAll: () => call('/api/watcher/dispatch', { method: 'POST', body: {} }),
  live: () => call('/api/studio/tools/live'),
  liveAct: (body) => call('/api/studio/tools/live', { method: 'POST', body }),
  pinned: () => call('/api/studio/tools/pinned'),
  savePinned: (items, sha) => call('/api/studio/tools/pinned', { method: 'POST', body: { items, sha } }),
  reels: () => call('/api/studio/tools/reels'),
  server: () => call('/api/studio/tools/server'),
  serverCmd: (body) => call('/api/studio/tools/server/cmd', { method: 'POST', body }),
  serverEn: (name) => call(`/api/studio/tools/server/en?name=${encodeURIComponent(name)}`),
  serverPower: (which, opts = {}) => call(`/api/studio/tools/server/${which === 'stop' ? 'stop' : 'start'}`, { method: 'POST', body: opts }),
  serverUpStart: (name, size) => call('/api/studio/tools/server/upload/start', { method: 'POST', body: { name, size } }),
  serverUpPart: (key, uploadId, n, blob, onProgress) => uploadPiece(`/api/studio/tools/server/upload/part?key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}&n=${n}`, blob, onProgress),
  serverUpDone: (key, uploadId, parts, lang) => call('/api/studio/tools/server/upload/done', { method: 'POST', body: { key, uploadId, parts, lang } }),
  serverUpAbort: (key, uploadId) => call('/api/studio/tools/server/upload/abort', { method: 'POST', body: { key, uploadId } }),
  serverVastKey: (key) => call('/api/studio/tools/server/vastkey', { method: 'POST', body: { key } }),
  serverHosts: (body) => body ? call('/api/studio/tools/server/hosts', { method: 'POST', body }) : call('/api/studio/tools/server/hosts'),
  reelCheck: (slug) => callResult(`/api/videos/check?slug=${encodeURIComponent(slug)}`),
  makeReel: (slug) => call('/api/videos/dispatch', { method: 'POST', body: { slug } }),
  deleteReel: (filename) => call('/api/videos/delete', { method: 'POST', body: { filename } }),
  publishReel: (video, platform, postUrl, title) => callResult('/api/videos/publish-social', { method: 'POST', body: { videoUrl: video.videoUrl, platforms: [platform], postUrl, title } }),
};

// ── Account ────────────────────────────────────────────────────────────────
export const api = {
  status: () => call('/api/studio/status', { auth: false }),
  setup: (b) => call('/api/studio/setup', { method: 'POST', body: b, auth: false }),
  login: (b) => call('/api/studio/login', { method: 'POST', body: b, auth: false }),
  me: () => call('/api/studio/me'),
  logout: () => call('/api/studio/logout', { method: 'POST', body: {} }),
  logoutAll: () => call('/api/studio/logout-all', { method: 'POST', body: {} }),
  sessions: () => call('/api/studio/sessions'),
  changePassword: (b) => call('/api/studio/password', { method: 'POST', body: b }),
  saveProfile: (b) => call('/api/studio/profile', { method: 'POST', body: b }),
  saveAvatar: (image) => call('/api/studio/avatar', { method: 'POST', body: { image } }),
  overview: (urls) => call('/api/studio/overview', { method: 'POST', body: { urls } }),
  analytics: () => call('/api/studio/analytics'),
  // every page's real views since the counter has records (INCIDENTS #457)
  pageViews: () => call('/api/studio/analytics/views'),
  connectAnalytics: (b) => call('/api/studio/analytics/config', { method: 'POST', body: b }),
  disconnectAnalytics: () => call('/api/studio/analytics/config', { method: 'DELETE' }),
  members: () => call('/api/studio/members'),
  createMember: (b) => call('/api/studio/members/create', { method: 'POST', body: b }),
  memberAction: (id, action, b = {}) => call(`/api/studio/members/${id}/${action}`, { method: 'POST', body: b }),
  audit: () => call('/api/studio/audit'),
  held: () => call('/api/studio/held'),
  heldAction: (action, item) => call(`/api/studio/held/${action}`, { method: 'POST', body: { url: item.url, title: item.title, image: item.image } }),
  // Visitors' comments (owner 2026-10-14): the list (newest first) and delete
  comments: () => call('/api/studio/comments'),
  commentAction: (action, ids) => call(`/api/studio/comments/${action}`, { method: 'POST', body: { ids } }),
  // the site's own reply, as «عرب راسلنج» with the blue badge
  commentReply: (id, text) => call('/api/studio/comments/reply', { method: 'POST', body: { id: Number(id), text } }),
  commentHeart: (id, on) => call('/api/studio/comments/heart', { method: 'POST', body: { id: Number(id), on: !!on } }),
  // the site's members (worker/src/members.ts)
  siteMembers: () => call('/api/studio/site-members'),
  siteMemberBan: (id, on) => call('/api/studio/members/ban', { method: 'POST', body: { id: Number(id), on: !!on } }),
  siteMember: (id) => call(`/api/studio/members/${Number(id)}`),
  siteOfficial: () => call('/api/studio/members/official'),
  siteMemberVerify: (id) => call('/api/studio/members/verify', { method: 'POST', body: { id: Number(id) } }),
  siteMemberEdit: (id, body) => call('/api/studio/members/edit', { method: 'POST', body: { id: Number(id), ...body } }),
  premium: () => call('/api/studio/premium'),
  premiumMedia: (key) => call(`/api/studio/premium/media?k=${encodeURIComponent(key)}`),
  premiumMediaSave: (key, servers, downloads) => call('/api/studio/premium/media', { method: 'POST', body: { k: key, servers, downloads } }),
  premiumFind: (q) => call('/api/studio/premium/find', { method: 'POST', body: { q } }),
  premiumGrant: (id, days, pay = null) => call('/api/studio/premium/grant', { method: 'POST', body: { id: Number(id), days: Number(days), pay } }),
  premiumDays: (payId, days) => call('/api/studio/premium/days', { method: 'POST', body: { payId: Number(payId), days: Number(days) } }),
  premiumKind: (payId, pay) => call('/api/studio/premium/kind', { method: 'POST', body: { payId: Number(payId), pay } }),
  premiumPoll: (body) => call('/api/studio/premium/poll', { method: 'POST', body }),
  premiumRequest: (body) => call('/api/studio/premium/request', { method: 'POST', body }),
  chat: () => call('/api/studio/chat'),
  chatRooms: () => call('/api/studio/chat/rooms'),
  chatBg: (room, blob) => upload(`/api/studio/chat/bg?room=${encodeURIComponent(room)}`, blob),
  chatRoomsSave: (rooms) => call('/api/studio/chat/rooms', { method: 'POST', body: { rooms } }),
  // «التوقعات» (worker/src/predict.ts)
  predict: () => call('/api/studio/predict'),
  predictSave: (ev) => call('/api/studio/predict/save', { method: 'POST', body: ev }),
  predictResult: (id, winners, finish) => call('/api/studio/predict/result', { method: 'POST', body: { id: Number(id), winners, finish: !!finish } }),
  predictDelete: (id) => call('/api/studio/predict/delete', { method: 'POST', body: { id: Number(id) } }),
  predictPrize: (id) => call('/api/studio/predict/prize', { method: 'POST', body: { id: Number(id) } }),
  predictPicks: (id) => call(`/api/studio/predict/picks?id=${Number(id)}`),
  chatRoom: (room) => call(`/api/studio/chat/room/${encodeURIComponent(room)}`),
  chatDelete: (room, id) => call('/api/studio/chat/delete', { method: 'POST', body: { room, id: Number(id) } }),
  chatClear: (room) => call('/api/studio/chat/clear', { method: 'POST', body: { room } }),
  chatMute: (uid, hours) => call('/api/studio/chat/mute', { method: 'POST', body: { uid: Number(uid), hours: Number(hours) } }),
  chatDismiss: (id) => call('/api/studio/chat/dismiss', { method: 'POST', body: { id: Number(id) } }),
  siteMemberBadge: (id, on, level) => call('/api/studio/members/badge', { method: 'POST', body: { id: Number(id), on: !!on, level: level === undefined ? (on ? 1 : 0) : Number(level) } }),
  siteOfficialSave: (body) => call('/api/studio/members/official', { method: 'POST', body }),
};

// ── Content ────────────────────────────────────────────────────────────────
async function localFs(action, params) {
  const res = await fetch(LOCAL_FS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, params: { branch: 'main', ...params } }) });
  if (!res.ok) throw new ApiError('الخادم المحلي للملفات مش شغال.', res.status);
  return res.json();
}

export const content = {
  async list(collection) {
    if (LOCAL) {
      const entries = await localFs('entriesByFolder', { folder: COLLECTIONS[collection].folder, extension: 'md', depth: 1 });
      return entries.map(e => ({ slug: e.file.path.split('/').pop().replace(/\.md$/, '') }));
    }
    return (await call(`/api/studio/list?collection=${collection}`)).files;
  },
  async get(collection, slug) {
    const path = `${COLLECTIONS[collection].folder}/${slug}.md`;
    if (LOCAL) {
      const e = await localFs('getEntry', { path });
      if (!e || typeof e.data !== 'string') throw new ApiError('الموضوع غير موجود', 404);
      return { content: e.data, sha: await sha1(e.data) };
    }
    return call(`/api/studio/entry?collection=${collection}&slug=${encodeURIComponent(slug)}`);
  },
  async save({ collection, slug, content: text, sha, create, images = [], force = false }) {
    const path = `${COLLECTIONS[collection].folder}/${slug}.md`;
    if (LOCAL) {
      if (!create && sha && !force) {
        const cur = await localFs('getEntry', { path }).catch(() => null);
        if (cur && typeof cur.data === 'string' && (await sha1(cur.data)) !== sha) {
          throw new ApiError('الموضوع اتعدّل من مكان تاني بعد ما فتحته.', 409, { conflict: true, current: { content: cur.data, sha: await sha1(cur.data) } });
        }
      }
      await localFs('persistEntry', {
        dataFiles: [{ slug, path, raw: text }],
        assets: images.map(i => ({ path: i.path, content: i.base64, encoding: 'base64' })), options: { collectionName: collection, status: 'published', commitMessage: `Studio ${slug}`, useWorkflow: false },
      });
      return { success: true, sha: await sha1(text) };
    }
    return call('/api/studio/save', { method: 'POST', body: { collection, slug, content: text, sha, create, images, force } });
  },
  async remove(collection, slug) {
    if (LOCAL) { await localFs('deleteFile', { path: `${COLLECTIONS[collection].folder}/${slug}.md`, options: { commitMessage: `Studio delete ${slug}` } }); return { success: true }; }
    return call('/api/studio/delete', { method: 'POST', body: { collection, slug, confirm: slug } });
  },
};

async function sha1(text) {
  const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ── Public site data (built with the site) ─────────────────────────────────
let cache = {};
export async function siteData(name, maxAgeMs = 60_000) {
  const hit = cache[name];
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.data;
  const res = await fetch(`/${name}?t=${Date.now()}`, { cache: 'no-store' });
  const data = res.ok ? await res.json() : [];
  cache[name] = { at: Date.now(), data };
  if (Array.isArray(data)) learnMinis(data);
  return data;
}
export function dropSiteCache() { cache = {}; }

// The lists' small pictures (INCIDENTS #362): each picture is shown in a 50–58px square, and the panel loaded the
// original (70–400 KB) for it. The build makes a 160px copy (~3–6 KB) of every picture the site's data lists
// («thumb»); it is learned here from those files, by picture and by page, so a row built from any source — the
// site's data, the held stories, the tools — shows the small one. A picture the build hasn't made one for yet (a save
// still being published) is shown as it is.
const MINI = new Map();
const miniKey = (u) => {
  let s = String(u || '');
  try { s = decodeURI(s); } catch {}
  return s.replace(/^https?:\/\/(?:www\.)?arab-wrestling\.com/i, '').replace(/[?#].*$/, '').normalize('NFC');
};
function learnMinis(list) {
  for (const i of list) {
    if (!i || !i.thumb) continue;
    if (i.image) MINI.set(miniKey(i.image), i.thumb);
    if (i.url) MINI.set(miniKey(i.url), i.thumb);
  }
}
/** The small copy of a list item's picture (an item, or a picture's address); the picture itself when there is none */
export function mini(x) {
  if (!x) return '';
  if (typeof x === 'object') return x.thumb || MINI.get(miniKey(x.image)) || (x.url && MINI.get(miniKey(x.url))) || x.image || '';
  return MINI.get(miniKey(x)) || x;
}

// Saved here but not built into the site yet — shown as «جاري النشر» until the build catches up.
const PENDING_KEY = 'arw_studio_pending';
export function pendingSaves() {
  try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]').filter(p => Date.now() - p.at < 30 * 60_000); } catch { return []; }
}
export function addPending(item) {
  try {
    const list = pendingSaves().filter(p => !(p.collection === item.collection && p.slug === item.slug));
    list.unshift({ ...item, at: Date.now() });
    localStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {}
}

/** «النشر السريع» (worker/src/fast-lane.ts): the just-saved pages the site already shows before its full build */
export async function fastLanePages() {
  if (LOCAL) return [];
  const r = await fetch(`${WORKER}/fast-lane/index?_=${Date.now()}`, { cache: 'no-store' });
  return r.ok ? ((await r.json()).pages || []) : [];
}

// ── «ظهر على الموقع ✓» ─────────────────────────────────────────────────────
// After a save the site rebuilds on its own; /build.json says which commits the live copy has.
const LIVE_KEY = 'arw_studio_live';
// (a day, not an hour: a save followed after an hour — the panel closed meanwhile, a slow build — was forgotten and its
// notification said «جاري الظهور على الموقع» for good, INCIDENTS #367)
function liveList() { try { return JSON.parse(localStorage.getItem(LIVE_KEY) || '[]').filter(x => Date.now() - x.at < 24 * 3600_000); } catch { return []; } }
function setLive(list) { try { localStorage.setItem(LIVE_KEY, JSON.stringify(list.slice(0, 20))); } catch {} }
let liveTimer = null;
export function trackLive({ commit, committedAt, title, removed = false, slug = '' }) {
  if (LOCAL || !commit) return;
  setLive([{ commit, committedAt: committedAt || Date.now(), title, removed, slug, at: Date.now() }, ...liveList()]);
  watchLive();
}
export function watchLive(onLive) {
  if (LOCAL || liveTimer) return;
  const tick = async () => {
    const list = liveList();
    if (!list.length) { liveTimer = null; return; }
    try {
      const b = await fetch(`${/(^|\.)arab-wrestling\.com$/.test(location.hostname) ? '' : 'https://arab-wrestling.com'}/build.json?_=${Date.now()}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null));
      if (b) {
        const has = (x) => (b.recent || []).includes(x.commit) || b.commit === x.commit || (b.commitTime && b.commitTime * 1000 > x.committedAt + 5000);
        const done = list.filter(has);
        if (done.length) {
          setLive(list.filter(x => !done.includes(x)));
          try {
            const slugs = new Set(done.map(d => d.slug));
            localStorage.setItem(PENDING_KEY, JSON.stringify(pendingSaves().filter(p => !slugs.has(p.slug))));
          } catch {}
          dropSiteCache();
          window.dispatchEvent(new CustomEvent('studio:live', { detail: done }));
        }
      }
    } catch {}
    liveTimer = setTimeout(tick, 12_000);
  };
  liveTimer = setTimeout(tick, 12_000);
}
