// The owner's panel (/admin/): login, sessions, lockout and the write guards.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { handleStudio, hashPassword, verifyPassword, passwordProblem, entryPath, imagePathOk, studioAuthorized } from '../worker/src/studio';

function memoryKV() {
  const m = new Map<string, { v: string; exp?: number }>();
  return {
    async get(k: string, type?: string) {
      const e = m.get(k);
      if (!e || (e.exp && e.exp < Date.now())) return null;
      return type === 'json' ? JSON.parse(e.v) : e.v;
    },
    async put(k: string, v: string, o?: { expirationTtl?: number }) { m.set(k, { v, exp: o?.expirationTtl ? Date.now() + o.expirationTtl * 1000 : undefined }); },
    async delete(k: string) { m.delete(k); },
    _map: m,
  } as any;
}
const env = () => ({ GITHUB_OWNER: 'o', GITHUB_REPO: 'r', GITHUB_BRANCH: 'main', GITHUB_TOKEN: 'x', PUSH_KV: memoryKV() });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const call = async (e: any, route: string, init: { method?: string; body?: any; token?: string; ip?: string } = {}) => {
  const req = new Request(`https://w.dev/api/studio/${route}`, {
    method: init.method || (init.body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': init.ip || '1.1.1.1', ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const res = await handleStudio(req, e, `/api/studio/${route.split('?')[0]}`, json); // like url.pathname
  return { status: res!.status, data: await res!.json() as any, req };
};
// GitHub answers «has write access» only for the token 'good'
const realFetch = globalThis.fetch;
function mockGitHub() {
  globalThis.fetch = (async (input: any, init: any) => {
    const url = String(input instanceof Request ? input.url : input);
    const auth = (init?.headers?.Authorization) || (input instanceof Request ? input.headers.get('Authorization') : '');
    if (url.includes('/collaborators')) return new Response('[]', { status: auth === 'Bearer good-token-123456' ? 200 : 401 });
    return new Response('{}', { status: 404 });
  }) as any;
}

test('passwords are hashed with a salt and checked in constant time', async () => {
  const h = await hashPassword('Secret123');
  assert.notEqual(h.hash, 'Secret123');
  assert.equal(await verifyPassword('Secret123', h), true);
  assert.equal(await verifyPassword('secret123', h), false);
  const h2 = await hashPassword('Secret123');
  assert.notEqual(h.hash, h2.hash, 'a new salt every time');
  assert.ok(passwordProblem('short1'));
  assert.ok(passwordProblem('onlyletters'));
  assert.equal(passwordProblem('Wrestling2026'), null);
});

test('the account can only be created with a GitHub token that can write to the repo', async () => {
  mockGitHub();
  try {
    const e = env();
    assert.equal((await call(e, 'status')).data.configured, false);
    const bad = await call(e, 'setup', { body: { githubToken: 'nope', username: 'owner', email: 'o@x.com', password: 'Wrestling2026' } });
    assert.equal(bad.status, 403);
    const ok = await call(e, 'setup', { body: { githubToken: 'good-token-123456', username: 'Owner', email: 'O@X.com', password: 'Wrestling2026' } });
    assert.equal(ok.status, 200);
    assert.equal((await call(e, 'status')).data.configured, true);
    const stored = JSON.parse(e.PUSH_KV._map.get('studio:users').v)[0];
    assert.equal(stored.username, 'owner');
    assert.ok(!JSON.stringify(stored).includes('Wrestling2026'), 'the password itself is never stored');
  } finally { globalThis.fetch = realFetch; }
});

test('login works with the username or the e-mail, sessions end on logout, and wrong passwords never lock the owner out', async () => {
  mockGitHub();
  try {
    const e = env();
    await call(e, 'setup', { body: { githubToken: 'good-token-123456', username: 'owner', email: 'o@x.com', password: 'Wrestling2026' } });
    const byName = await call(e, 'login', { body: { login: 'OWNER', password: 'Wrestling2026', remember: true } });
    assert.equal(byName.status, 200);
    assert.ok(byName.data.token.startsWith('st_'));
    assert.ok(byName.data.expiresAt - Date.now() > 29 * 86400_000, 'remember me = 30 days');
    const byMail = await call(e, 'login', { body: { login: 'o@x.com', password: 'Wrestling2026' } });
    assert.ok(byMail.data.expiresAt - Date.now() < 13 * 3600_000, 'without remember me = 12 hours');
    assert.ok(![...e.PUSH_KV._map.keys()].some((k: string) => k.includes(byName.data.token)), 'KV keeps only a hash of the token');

    const me = await call(e, 'me', { token: byName.data.token });
    assert.equal(me.data.user.username, 'owner');
    assert.equal(await studioAuthorized(me.req, e), true);
    assert.equal((await call(e, 'me', { token: 'st_forged_token_value_0000000000' })).status, 401);

    await call(e, 'logout', { token: byName.data.token, body: {} });
    assert.equal((await call(e, 'me', { token: byName.data.token })).status, 401);
    assert.equal((await call(e, 'me', { token: byMail.data.token })).status, 200, 'other devices stay signed in');
    await call(e, 'logout-all', { token: byMail.data.token, body: {} });
    assert.equal((await call(e, 'me', { token: byMail.data.token })).status, 401);

    // Wrong passwords never lock the owner out (owner's choice): the right one still works after many misses
    for (let i = 0; i < 7; i++) assert.equal((await call(e, 'login', { ip: '9.9.9.9', body: { login: 'owner', password: 'wrong' } })).status, 401);
    assert.equal((await call(e, 'login', { ip: '9.9.9.9', body: { login: 'owner', password: 'Wrestling2026' } })).status, 200);
  } finally { globalThis.fetch = realFetch; }
});

test('logout-all ends a session opened in the same millisecond', async () => {
  mockGitHub();
  const realNow = Date.now, frozen = realNow();
  try {
    const e = env();
    Date.now = () => frozen;
    await call(e, 'setup', { body: { githubToken: 'good-token-123456', username: 'owner', email: 'o@x.com', password: 'Wrestling2026' } });
    const s = await call(e, 'login', { body: { login: 'owner', password: 'Wrestling2026' } });
    assert.equal((await call(e, 'me', { token: s.data.token })).status, 200);
    await call(e, 'logout-all', { token: s.data.token, body: {} });
    assert.equal((await call(e, 'me', { token: s.data.token })).status, 401);
  } finally { Date.now = realNow; globalThis.fetch = realFetch; }
});

test('writes stay inside the content folders', () => {
  assert.equal(entryPath('shows', '20260927104500-aew-all-out-2026'), 'content/shows/20260927104500-aew-all-out-2026.md');
  assert.equal(entryPath('nostalgia_series', '2026-باد-بلود-1997'), 'content/nostalgia-series/2026-باد-بلود-1997.md');
  assert.equal(entryPath('news', '../../worker/src/index'), null);
  assert.equal(entryPath('news', 'a/b'), null);
  assert.equal(entryPath('pages', 'x'), null);
  assert.equal(imagePathOk('content/images/ab12cd34ef.jpg'), true);
  assert.equal(imagePathOk('content/images/../x.jpg'), false);
  assert.equal(imagePathOk('assets/x.jpg'), false);
});

test('content routes refuse requests without a session', async () => {
  const e = env();
  for (const r of ['list?collection=news', 'entry?collection=news&slug=x', 'sessions']) assert.equal((await call(e, r)).status, 401);
  assert.equal((await call(e, 'save', { body: { collection: 'news', slug: 'x', content: '---\n---' } })).status, 401);
});

test('a save is one commit on top of the current head, retried when the bots moved main meanwhile', async () => {
  const { commitFiles } = await import('../worker/src/studio');
  const calls: string[] = [];
  let head = 'h1', refUpdates = 0;
  globalThis.fetch = (async (input: any, init: any = {}) => {
    const url = String(input), method = init.method || 'GET';
    calls.push(`${method} ${url.replace('https://api.github.com/repos/o/r', '')}`);
    const ok = (b: any) => new Response(JSON.stringify(b), { status: 200 });
    if (url.endsWith('/git/blobs') && method === 'POST') return ok({ sha: `blob${calls.length}` });
    if (url.endsWith('/git/ref/heads/main')) return ok({ object: { sha: head } });
    if (url.includes('/git/commits/') && method === 'GET') return ok({ tree: { sha: `tree-${head}` } });
    if (url.endsWith('/git/trees') && method === 'POST') return ok({ sha: 'newtree' });
    if (url.endsWith('/git/commits') && method === 'POST') return ok({ sha: `c-on-${JSON.parse(init.body).parents[0]}` });
    if (url.endsWith('/git/refs/heads/main') && method === 'PATCH') {
      refUpdates++;
      if (refUpdates === 1) { head = 'h2'; return new Response('{"message":"Update is not a fast forward"}', { status: 422 }); }
      return ok({});
    }
    return new Response('{}', { status: 404 });
  }) as any;
  try {
    const sha = await commitFiles(env() as any, [{ path: 'content/news/x.md', text: '---\ntitle: x\n---\n' }, { path: 'content/images/abcdef12.jpg', base64: 'AAAA' }], 'Create خبر');
    assert.equal(sha, 'c-on-h2', 'rebuilt on the new head after the 422');
    assert.equal(calls.filter(c => c.startsWith('POST /git/blobs')).length, 2, 'blobs uploaded once');
    assert.equal(refUpdates, 2);
    assert.ok(!calls.some(c => c.includes('force')), 'never a force push');
  } finally { globalThis.fetch = realFetch; }
});

test('the local-only setup switch can never be enabled from wrangler.toml', async () => {
  const fs = await import('node:fs');
  assert.ok(!fs.readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8').includes('STUDIO_DEV'));
});

test('the display name is saved and returned, and signing in still uses the username', async () => {
  mockGitHub();
  try {
    const e = env();
    await call(e, 'setup', { body: { githubToken: 'good-token-123456', username: 'owner', email: 'o@x.com', password: 'Wrestling2026' } });
    const s = await call(e, 'login', { body: { login: 'owner', password: 'Wrestling2026' } });
    const r = await call(e, 'profile', { token: s.data.token, body: { displayName: 'محمد' } });
    assert.equal(r.data.user.displayName, 'محمد');
    assert.equal((await call(e, 'me', { token: s.data.token })).data.user.displayName, 'محمد');
    assert.equal((await call(e, 'login', { body: { login: 'owner', password: 'Wrestling2026' } })).data.user.displayName, 'محمد');
  } finally { globalThis.fetch = realFetch; }
});

test('the account picture is saved, returned with the user, size-checked and removable', async () => {
  mockGitHub();
  try {
    const e = env();
    await call(e, 'setup', { body: { githubToken: 'good-token-123456', username: 'owner', email: 'o@x.com', password: 'Wrestling2026' } });
    const s = await call(e, 'login', { body: { login: 'owner', password: 'Wrestling2026' } });
    const img = 'data:image/jpeg;base64,' + 'A'.repeat(2000);
    assert.equal((await call(e, 'avatar', { token: s.data.token, body: { image: img } })).data.user.avatar, img);
    assert.equal((await call(e, 'me', { token: s.data.token })).data.user.avatar, img);
    assert.equal((await call(e, 'avatar', { token: s.data.token, body: { image: 'javascript:alert(1)' } })).status, 400);
    assert.equal((await call(e, 'avatar', { token: s.data.token, body: { image: 'data:image/jpeg;base64,' + 'A'.repeat(130000) } })).status, 400);
    assert.equal((await call(e, 'avatar', { token: s.data.token, body: { image: '' } })).data.user.avatar, '');
    assert.equal((await call(e, 'avatar', { body: { image: img } })).status, 401, 'needs a session');
  } finally { globalThis.fetch = realFetch; }
});


// ── Members & permissions ──────────────────────────────────────────────────
async function ownerAndMember(perms: string[]) {
  const e = env();
  await call(e, 'setup', { body: { githubToken: 'good-token-123456', username: 'owner', email: 'o@x.com', password: 'Wrestling2026' } });
  const owner = (await call(e, 'login', { body: { login: 'owner', password: 'Wrestling2026' } })).data.token;
  const created = await call(e, 'members/create', { token: owner, body: { username: 'editor', email: 'ed@x.com', displayName: 'أحمد', password: 'Temp12345', perms } });
  return { e, owner, created };
}

test('the owner adds a member who must replace the temporary password before doing anything', async () => {
  mockGitHub();
  try {
    const { e, created } = await ownerAndMember(['news.create']);
    assert.equal(created.status, 200);
    assert.deepEqual(created.data.member.perms, ['news.view', 'news.create'], 'creating implies viewing; unknown permissions dropped');
    const m = await call(e, 'login', { body: { login: 'editor', password: 'Temp12345' } });
    assert.equal(m.data.user.mustChange, true);
    assert.equal((await call(e, 'list?collection=news', { token: m.data.token })).status, 403, 'blocked until the password is changed');
    const changed = await call(e, 'password', { token: m.data.token, body: { current: 'Temp12345', next: 'MyOwn2026' } });
    assert.equal(changed.status, 200);
    assert.equal(changed.data.user.mustChange, false);
    assert.equal((await call(e, 'me', { token: m.data.token })).status, 401, 'the old session ends with the password change');
    assert.equal((await call(e, 'me', { token: changed.data.token })).status, 200);
  } finally { globalThis.fetch = realFetch; }
});

test('permissions are enforced on the server for every section and action', async () => {
  mockGitHub();
  try {
    const { e } = await ownerAndMember(['news.view', 'news.create']);
    const t0 = (await call(e, 'login', { body: { login: 'editor', password: 'Temp12345' } })).data.token;
    const t = (await call(e, 'password', { token: t0, body: { current: 'Temp12345', next: 'MyOwn2026' } })).data.token;
    assert.equal((await call(e, 'entry?collection=shows&slug=x', { token: t })).status, 403, 'no shows.view');
    assert.equal((await call(e, 'delete', { token: t, body: { collection: 'news', slug: 'x', confirm: 'x' } })).status, 403, 'no news.delete');
    assert.equal((await call(e, 'analytics', { token: t })).status, 403, 'no stats');
    assert.equal((await call(e, 'members', { token: t })).status, 403, 'members are owner-only');
    assert.equal((await call(e, 'members/create', { token: t, body: { username: 'x2', email: 'x2@x.com', password: 'Abcdefg12', perms: ['news.delete'] } })).status, 403, 'no self-promotion');
    assert.equal((await call(e, 'audit', { token: t })).status, 403);
    const req = new Request('https://w.dev/api/admin/x', { method: 'POST', headers: { Authorization: `Bearer ${t}` } });
    assert.equal(await studioAuthorized(req, e, 'tools'), false, 'no tools permission → old admin endpoints stay closed');
  } finally { globalThis.fetch = realFetch; }
});

test('the owner can disable, sign out, reset and delete a member — never the owner account', async () => {
  mockGitHub();
  try {
    const { e, owner, created } = await ownerAndMember(['news.view']);
    const id = created.data.member.id;
    const m = (await call(e, 'login', { body: { login: 'editor', password: 'Temp12345' } })).data.token;
    await call(e, `members/${id}/disable`, { token: owner, body: {} });
    assert.equal((await call(e, 'me', { token: m })).status, 401, 'disabled → signed out');
    assert.equal((await call(e, 'login', { body: { login: 'editor', password: 'Temp12345' } })).status, 401, 'disabled → cannot sign in');
    await call(e, `members/${id}/enable`, { token: owner, body: {} });
    await call(e, `members/${id}/password`, { token: owner, body: { password: 'NewTemp999' } });
    assert.equal((await call(e, 'login', { body: { login: 'editor', password: 'NewTemp999' } })).data.user.mustChange, true);
    const members = (await call(e, 'members', { token: owner })).data.members;
    assert.ok(!JSON.stringify(members).includes('hash'), 'password hashes never leave the server');
    assert.equal((await call(e, 'members/owner/delete', { token: owner, body: { confirm: 'owner' } })).status, 404, 'the owner id is not a member route');
    assert.equal((await call(e, `members/${id}/delete`, { token: owner, body: { confirm: 'wrong' } })).status, 400);
    assert.equal((await call(e, `members/${id}/delete`, { token: owner, body: { confirm: 'editor' } })).status, 200);
    assert.equal((await call(e, 'login', { body: { login: 'editor', password: 'NewTemp999' } })).status, 401);
    const log = (await call(e, 'audit', { token: owner })).data.entries.map((x: any) => x.action);
    assert.ok(log.includes('member.create') && log.includes('member.delete'));
  } finally { globalThis.fetch = realFetch; }
});

test('the single-owner account moves to the new system with its password and sessions', async () => {
  const e = env();
  const h = await hashPassword('Wrestling2026');
  await e.PUSH_KV.put('studio:account', JSON.stringify({ username: 'owner', email: 'o@x.com', ...h, createdAt: 1, updatedAt: 1 }));
  const r = await call(e, 'login', { body: { login: 'owner', password: 'Wrestling2026' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.role, 'owner');
});

test('the panel lives at /admin/: the old panel is gone and every one of its jobs lives in the new one', async () => {
  const fs = await import('node:fs');
  assert.ok(!fs.existsSync('admin'), 'no old panel files');
  assert.match(fs.readFileSync('pages/studio.njk', 'utf8'), /permalink: "\/admin\/index\.html"/);
  assert.match(fs.readFileSync('pages/studio.njk', 'utf8'), /src="\/admin\/\{\{ studioVersion \}\}\/js\/app\.js"/);
  const redirects = fs.readFileSync('_redirects', 'utf8');
  for (const [from, to] of [['/admin/publish.html', '/admin/#/tools/social'], ['/admin/watcher.html', '/admin/#/tools/sources'], ['/admin/pinned.html', '/admin/#/tools/pinned'], ['/admin/reels.html', '/admin/#/tools/reels'], ['/studio', '/admin/'], ['/studio/*', '/admin/']]) {
    assert.ok(redirects.includes(`${from} ${to} 301`), `${from} → ${to}`);
  }
  assert.ok(!/^\/admin\/?\*? \/studio/m.test(redirects), '/admin is the panel, never sent elsewhere');
  const app = fs.readFileSync('studio/js/app.js', 'utf8');
  for (const tool of ['social', 'sources', 'pinned', 'reels']) assert.match(app, new RegExp(`#/tools/${tool}`));
  const worker = fs.readFileSync('worker/src/index.ts', 'utf8');
  for (const route of ['/api/studio/tools/social', '/api/studio/tools/sources', '/api/studio/tools/pinned', '/api/studio/tools/reels']) assert.ok(worker.includes(route), route);
  assert.ok(!fs.readFileSync('eleventy.config.js', 'utf8').includes('addPassthroughCopy("admin/'));
});

test('every name the panel code uses is defined (a missing one crashed the editor in every section)', async () => {
  // INCIDENTS #109: «maySave is not defined» — the editor showed «حصلت مشكلة» for every show, recap and story.
  const { execSync } = await import('node:child_process');
  let out = '';
  try {
    execSync('node_modules/.bin/tsc --allowJs --checkJs --noEmit --target es2022 --module esnext --moduleResolution bundler --lib es2022,dom,dom.iterable --skipLibCheck studio/js/app.js', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e: any) { out = String(e.stdout || ''); }
  const undefinedNames = out.split('\n').filter(l => /^studio\/js\//.test(l) && /error TS(2304|2552)/.test(l));
  assert.deepEqual(undefinedNames, []);
});

test('the panel\'s pinned list shows each item as it is now, not the copy taken when it was pinned', async () => {
  // «AEW All Out Tailgate Brawl» kept «عرض اول اوت 26.09.2026 مترجم» in the panel days after its
  // headline was fixed, and saving the list wrote the old name back (INCIDENTS #120)
  const { freshPinnedItems } = await import('../worker/src/index');
  globalThis.fetch = (async (input: any) => {
    assert.match(String(input), /\/search-index\.json/);
    return new Response(JSON.stringify([
      { url: '/shows/aew-all-out-tailgate-brawl-2026/', title: 'AEW All Out Tailgate Brawl (2026)', headline: 'عرض اول اوت تيلغيت برول 26.09.2026 مترجم', description: 'عرض اول اوت تيلغيت برول مترجم بالكامل', image: '/img/new-800.jpeg', federation: 'AEW' },
      { url: '/news/%D8%AE%D8%A8%D8%B1/', title: 'عنوان الخبر الجديد', headline: '', image: '/img/n-800.jpeg', federation: 'WWE' },
    ]), { status: 200 });
  }) as any;
  try {
    const items = await freshPinnedItems({ SITE_ORIGIN: 'https://site.test' }, [
      { url: '/shows/aew-all-out-tailgate-brawl-2026/', title: 'عرض اول اوت 26.09.2026 مترجم', subtitle: 'AEW All Out (2026)', image: '/content/images/old.jpg', kind: 'show', badge: 'حصري ومترجم' },
      { url: '/news/خبر/', title: 'عنوان قديم', kind: 'news' },
      { url: '/shows/gone/', title: 'اتمسح', kind: 'show' },
    ]);
    assert.equal(items[0].title, 'عرض اول اوت تيلغيت برول 26.09.2026 مترجم');
    assert.equal(items[0].subtitle, 'AEW All Out Tailgate Brawl (2026)');
    assert.equal(items[0].badge, 'حصري ومترجم', 'the owner\'s own fields stay');
    assert.equal(items[1].title, 'عنوان الخبر الجديد', 'encoded and plain URLs match');
    assert.equal(items[2].title, 'اتمسح', 'an item not on the site keeps its copy');
  } finally { globalThis.fetch = realFetch; }
  // The panel reads the list through it
  const src = fs.readFileSync('worker/src/index.ts', 'utf8');
  assert.match(src, /items: await freshPinnedItems\(env, f \? JSON\.parse\(f\.content\) : \[\]\)/);
});

test('a pinned show renamed after pinning still shows its new English name, in the panel and on the site', async () => {
  // «AEW Dynamite 06.10.2026» renamed «AEW Dynamite Grand Slam France 06.10.2026» moved to a new address; the pinned
  // copy kept the old one (now a redirect page) so both the slider and the panel kept the old name (owner 2026-10-08)
  const { freshPinnedItems } = await import('../worker/src/index');
  globalThis.fetch = (async () => new Response(JSON.stringify([
    { url: '/shows/aew-dynamite-grand-slam-france-06-10-2026/', inputPath: './content/shows/20261007172320-aew-dynamite-06-10-2026.md', title: 'AEW Dynamite Grand Slam France 06.10.2026', headline: 'عرض ديناميت 06.10.2026 مترجم', federation: 'AEW' },
  ]), { status: 200 })) as any;
  try {
    const [item] = await freshPinnedItems({ SITE_ORIGIN: 'https://site.test' }, [{ url: '/shows/aew-dynamite-06-10-2026/', title: 'عرض ديناميت 06.10.2026 مترجم', subtitle: 'AEW Dynamite 06.10.2026', kind: 'show' }]);
    assert.equal(item.subtitle, 'AEW Dynamite Grand Slam France 06.10.2026');
    assert.equal(item.url, '/shows/aew-dynamite-grand-slam-france-06-10-2026/', 'saving the list writes the new address');
  } finally { globalThis.fetch = realFetch; }
  // the site's slider (freshPinned) matches the file name's slug the same way
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  assert.match(cfg, /byUrl\.get\(norm\(item\.url\)\) \|\| byFile\.get\(norm\(item\.url\)\)/);
});

test('the panel loads as one bundled file, its code cached by build folder', () => {
  // ~90 modules (own files + yaml + marked) loaded one import after another (owner 2026-10-08: «the panel must be light too»)
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  assert.match(cfg, /entryPoints: \["studio\/js\/app\.js"\],\s*outfile: `_site\/admin\/\$\{STUDIO_VERSION\}\/js\/app\.js`/);
  assert.doesNotMatch(cfg, /addPassthroughCopy\(\{ "studio\/js"/);
  const headers = fs.readFileSync('_headers', 'utf8');
  assert.match(headers, /\/admin\/:build\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headers, /\/admin\/\n\s+Cache-Control: no-cache/);
});

test('the panel\'s Arabic headings have room: no tight line-height or negative letter-spacing', () => {
  // «المثبت في الرئيسية» sat on the line under it and on «الرئيسية» above it: 48px Arabic at
  // line-height 1.15 with -.5px letter-spacing (INCIDENTS #121)
  const css = fs.readFileSync('studio/studio.css', 'utf8');
  const rule = (sel: string) => { const m = css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`)); assert.ok(m, sel); return m![1]; };
  for (const sel of ['h1, h2, h3', '.page-title h1', '.auth-top h1', '.editor-title h1', '.blk > b.b-sm']) {
    const body = rule(sel);
    const lh = Number((body.match(/line-height:\s*([\d.]+)/) || [])[1]);
    assert.ok(lh >= 1.4, `${sel} line-height ${lh}`);
    assert.ok(!/letter-spacing:\s*-/.test(body), `${sel} has negative letter-spacing`);
  }
  assert.ok(Number(rule('.page-title p').match(/margin-top:\s*(\d+)px/)![1]) >= 8);
  assert.ok(Number(rule('.page-title .back').match(/margin-bottom:\s*(\d+)px/)![1]) >= 14);
});

test('a new episode from the last one does not inherit that episode\'s description — it follows the new headline', () => {
  // PROGRESS Chapter 198 went live with «عرض بروجرس ذا اوديسي تور برمنجهام…» from the episode before (INCIDENTS #123)
  const src = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  const tpl = src.slice(src.indexOf('function applyTemplate('), src.indexOf('function updateFromDate('));
  assert.ok(!/'description'/.test(tpl.match(/for \(const k of \[([^\]]*)\]/)![1]), 'description is not copied');
  assert.match(tpl, /S\.data\.description = ''; S\.auto\.description = true;/);
  assert.match(src, /if \(S\.auto\.description && S\.data\.headline\) S\.data\.description = descriptionFromHeadline\(S\.data\.headline\);/);
  assert.match(src, /if \(k === 'headline' && S\.auto\.description\) \{ S\.data\.description = descriptionFromHeadline\(v\);/);
});

test('the worker type-checks — the same «tsc -p worker» the GitHub check runs', async () => {
  // INCIDENTS #131: a type error in freshPinnedItems passed every local test and failed «Publishing
  // regression checks» on four pushes in a row; each failure emailed the owner's phone.
  const { execSync } = await import('node:child_process');
  let out = '';
  try {
    execSync('node_modules/.bin/tsc -p worker/tsconfig.json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e: any) { out = String(e.stdout || e.message || 'tsc failed'); }
  assert.equal(out, '', out.split('\n').slice(0, 5).join('\n'));
});

test('the bell lists what happened on the site in the last 12 hours, and every panel action as one event', async () => {
  const { studioNotifications } = await import('../worker/src/index');
  const now = Date.now();
  const iso = (h: number) => new Date(now - h * 3600_000).toISOString();
  globalThis.fetch = (async (input: any) => {
    assert.match(String(input), /watcher-recent-content\.json/);
    return new Response(JSON.stringify([
      { url: '/news/new/', inputPath: './content/news/20260929-new.md', title: 'خبر جديد', kind: 'news', published_at: iso(1) },
      { url: '/shows/raw/', inputPath: './content/shows/20260929-raw.md', title: 'WWE RAW', headline: 'عرض الرو مترجم', kind: 'show', published_at: iso(3) },
      { url: '/news/old/', inputPath: './content/news/20260920-old.md', title: 'قديم', kind: 'news', published_at: iso(13) },
    ]), { status: 200 });
  }) as any;
  try {
    const r = await studioNotifications({ SITE_ORIGIN: 'https://site.test' } as any, false);
    assert.deepEqual(r.items.map((i: any) => [i.type, i.title, i.collection, i.slug]), [['site', 'خبر جديد', 'news', '20260929-new'], ['site', 'عرض الرو مترجم', 'shows', '20260929-raw']]);
  } finally { globalThis.fetch = realFetch; }
  // The panel side: the bell sits next to the theme button, every toast is kept, the route is signed-in only
  const app = fs.readFileSync('studio/js/app.js', 'utf8');
  assert.ok(app.indexOf('id="bell-btn"') > 0 && app.indexOf('id="bell-btn"') < app.indexOf('id="theme-btn"'));
  // Structured events, not toast copies (INCIDENTS #134): a save follows through to «ظهر على الموقع»
  const editor = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(editor, /notify\(\{ type: create \? 'create' : 'edit', collection: S\.collection, slug, title: [^}]*commit: r\.commit \}\)/);
  assert.match(editor, /notify\(\{ type: 'delete'/);
  const bell = fs.readFileSync('studio/js/notify.js', 'utf8');
  assert.match(bell, /export const WINDOW_MS = 12 \* 3600_000;/);
  assert.match(bell, /window\.addEventListener\('studio:live'[^\n]*markLive\(d\.commit\)/);
  assert.ok(!/studio:toast/.test(fs.readFileSync('studio/js/ui.js', 'utf8')), 'input hints no longer reach the bell');
  const worker = fs.readFileSync('worker/src/index.ts', 'utf8');
  assert.match(worker, /path === "\/api\/studio\/notifications"[\s\S]{0,200}studioUser\(request/);
});

test('the most-viewed pages list names every page in words', async () => {
  // «federation/wwe» showed as it is (the owner, 2026-09-29 — INCIDENTS #145)
  const src = fs.readFileSync('studio/js/views/analytics.js', 'utf8');
  const code = src.slice(src.indexOf('const SECTION_PAGES'), src.indexOf('const pct ='));
  const pageLabel = new Function(code.replace('export function pageLabel', 'function pageLabel') + '\nreturn pageLabel;')();
  assert.equal(pageLabel('/federation/wwe/'), 'صفحة اتحاد WWE');
  assert.equal(pageLabel('/federation/indie/2/'), 'صفحة الاتحادات المستقلة (صفحة 2)');
  assert.equal(pageLabel('/shows/3/'), 'صفحة كل العروض (صفحة 3)');
  assert.equal(pageLabel('/tag/%D8%A8%D8%A7%D9%83/'), 'وسم «باك»');
  assert.equal(pageLabel('/'), 'الصفحة الرئيسية');
  assert.equal(pageLabel('/search/'), 'صفحة البحث');
  // a show page not in the index is never named by its English address (the owner, 2026-10-09)
  assert.equal(pageLabel('/shows/aew-dynamite-06-10-2026/'), 'صفحة عرض قديمة');
});

test('a renamed show\'s old address is counted under its Arabic title, together with its new address', () => {
  // «aew dynamite 06 10 2026» showed in English after the show became «AEW Dynamite Grand Slam France» (owner 2026-10-09)
  const src = fs.readFileSync('studio/js/views/analytics.js', 'utf8');
  const code = src.slice(src.indexOf('const SECTION_PAGES'), src.indexOf('const topRows ='));
  const { pageFinder, mergeTopPages } = new Function(code.replace('export function pageLabel', 'function pageLabel') + '\nreturn { pageFinder, mergeTopPages };')();
  const find = pageFinder([{ url: '/shows/aew-dynamite-grand-slam-france-06-10-2026/', inputPath: './content/shows/20261007172320-aew-dynamite-06-10-2026.md', title: 'AEW Dynamite Grand Slam France 06.10.2026', headline: 'عرض ديناميت 06.10.2026 مترجم' }]);
  const rows = mergeTopPages([
    { path: '/', views: 2529 },
    { path: '/shows/aew-dynamite-06-10-2026/', views: 779 },
    { path: '/shows/aew-dynamite-grand-slam-france-06-10-2026/', views: 300 },
  ], find);
  assert.deepEqual(rows.map(r => [r.title, r.views]), [['الصفحة الرئيسية', 2529], ['عرض ديناميت 06.10.2026 مترجم', 1079]]);
  assert.equal(rows[1].path, '/shows/aew-dynamite-grand-slam-france-06-10-2026/');
});

test('the owner\'s word fixes in the panel are logged with the save and learned as permanent corrections', async () => {
  // INCIDENTS #148
  const { humanEdits } = await import('../worker/src/studio');
  const before = '---\ntitle: "غابي كيد يتحدث"\n---\nقال غابي كيد إن النزال كان صعبا.\n\nفقرة لم تتغير.';
  const after = '---\ntitle: "جيب كيد يتحدث"\n---\nقال جيب كيد إن النزال كان صعبا.\n\nفقرة لم تتغير.';
  assert.deepEqual(humanEdits(before, after), [{ find: 'غابي', replace: 'جيب' }, { find: 'غابي', replace: 'جيب' }]);
  // a rewritten paragraph is not a word fix
  assert.deepEqual(humanEdits('---\ntitle: "x"\n---\nجملة أولى طويلة عن العرض.', '---\ntitle: "x"\n---\nنص جديد تماما لا علاقة له بالقديم أبدا.'), []);
  // learning: one owner fix is enough
  const os = await import('node:os'); const path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arw-learn-'));
  const cwd = process.cwd();
  try {
    fs.mkdirSync(path.join(dir, 'editorial')); fs.mkdirSync(path.join(dir, 'scripts'));
    fs.writeFileSync(path.join(dir, 'editorial/corrections.json'), JSON.stringify({ corrections: [] }));
    fs.writeFileSync(path.join(dir, 'scripts/wrestler-names.json'), '{}');
    fs.writeFileSync(path.join(dir, 'editorial/proofread-log.jsonl'), '');
    fs.writeFileSync(path.join(dir, 'editorial/human-edits.jsonl'), JSON.stringify({ file: 'x', find: 'سيلينا لينتون', replace: 'سيرينا لينتون' }) + '\n');
    process.chdir(dir);
    const { learnCorrections } = await import('../scripts/learn-corrections');
    const learned = learnCorrections(3, false);
    assert.deepEqual(learned.map((l: any) => [l.wrong, l.right]), [['سيلينا لينتون', 'سيرينا لينتون']]);
    assert.equal(JSON.parse(fs.readFileSync('editorial/corrections.json', 'utf8')).corrections[0].right, 'سيرينا لينتون');
  } finally { process.chdir(cwd); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('an episode code in the titles follows the season and episode fields (INCIDENTS #166)', async () => {
  const { syncEpisodeCode } = await import('../studio/js/schema.js');
  assert.equal(syncEpisodeCode('Dark Side Of The Cage S02E01 08.09.2026', 2, '2'), 'Dark Side Of The Cage S02E02 08.09.2026');
  assert.equal(syncEpisodeCode('Dark Side Of The Cage S02E01 29.09.2026', '2', 5), 'Dark Side Of The Cage S02E05 29.09.2026');
  assert.equal(syncEpisodeCode('برنامج دارك سايد اوف ذا كيج الموسم 2 الحلقة 1 مترجمة', 3, 4), 'برنامج دارك سايد اوف ذا كيج الموسم 3 الحلقة 4 مترجمة');
  // a named episode, or no code, is left alone
  assert.equal(syncEpisodeCode('Dark Side Of The Cage S02E01', 2, 'The Final Chapter'), 'Dark Side Of The Cage S02E01');
  assert.equal(syncEpisodeCode('WWE RAW 28.09.2026', undefined, 3), 'WWE RAW 28.09.2026');
  const editor = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(editor, /k === 'episode_number' \|\| k === 'season_number'/);
  assert.match(editor, /syncEpisodeCode\(S\.data\[k\], S\.data\.season_number, S\.data\.episode_number\)/);
});

test('a show filled from another programme drops that programme\'s tags on save (INCIDENTS #192)', async () => {
  const { dropStaleTemplateTags } = await import('../studio/js/schema.js');
  const template = { program: 'AAA TripleMania', tags: ['AAA TripleMania', 'TripleMania', 'AAA', 'ايه ايه ايه تربل مانيا', 'ايه ايه ايه'] };
  const data = { program_name: 'AAA Worlds Collide', title: 'AAA Worlds Collide (2026)', headline: 'عرض ايه ايه ايه وورلدز كوليد 30.09.2026 مترجم' };
  assert.deepEqual(dropStaleTemplateTags([...template.tags, 'وورلدز كوليد'], template, data), ['AAA', 'ايه ايه ايه', 'وورلدز كوليد']);
  // the same programme keeps every tag
  assert.deepEqual(dropStaleTemplateTags(template.tags, template, { ...data, program_name: 'AAA TripleMania' }), template.tags);
  const src = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(src, /S\.data\.tags = dropStaleTemplateTags\(S\.data\.tags, S\.template, S\.data\)/);
});

test('a weekly show without its programme is flagged before saving (INCIDENTS #235)', async () => {
  const { checklist } = await import('../studio/js/schema.js');
  const row = (d: any) => checklist('shows', d).find((i: any) => i.label === 'اسم البرنامج');
  assert.equal(row({ title: 'TNA iMPACT 01.10.2026' })?.ok, false);
  assert.equal(row({ title: 'TNA iMPACT 01.10.2026', program_name: 'TNA iMPACT' })?.ok, true);
  // every show needs its programme now: the «فعالية سنوية» option is gone (INCIDENTS #332)
  assert.equal(row({ title: 'AAA Worlds Collide (2026)', is_annual: true })?.ok, false);
});

test('the tags field has a copy-all button and pasting a copied list adds every tag', () => {
  const src = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(src, /id="tags-copy"/);
  assert.match(src, /tags\.join\('، '\)/);
  assert.match(src, /input\.onpaste = /);
  assert.match(fs.readFileSync('studio/studio.css', 'utf8'), /\.tags-copy \{/);
});

test('a nostalgia episode copied from another takes the next free place and the next episode name', async () => {
  const { nextEpisodeTitle, nextNostalgiaOrder } = await import('../studio/js/schema.js');
  assert.equal(nextEpisodeTitle('WWF Tough Enough S01E13', 14), 'WWF Tough Enough S01E14');
  assert.equal(nextEpisodeTitle('دبليو دبليو اف تف انف الموسم 1 الحلقة 13', 14), 'دبليو دبليو اف تف انف الموسم 1 الحلقة 14');
  assert.equal(nextEpisodeTitle('Monday Night War Episode 3', 4), 'Monday Night War Episode 4');
  assert.equal(nextEpisodeTitle('WWF SummerSlam 1992', 5), '');
  const items = [1, 2, 3].map(n => ({ collection: 'nostalgia', nostalgia_series: 's', nostalgia_order: n })).concat([{ collection: 'nostalgia', nostalgia_series: 'other', nostalgia_order: 9 }]);
  assert.equal(nextNostalgiaOrder(items, 's'), 4, 'copying episode 1 after 3 exists makes 4, never a second 2');
  assert.equal(nextNostalgiaOrder(items, 'new'), 1);
  const src = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(src, /S\.data\.nostalgia_order = n;/);
  assert.match(src, /k === 'nostalgia_series' && !S\.slug && S\.collection === 'nostalgia'/);
});

test('an episode saved minutes ago can be copied: the editor reads it from its file', () => {
  const src = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(src, /const f = await content\.get\(collection, from\); src = \{ \.\.\.parseFile\(f\.content\)\.data, collection, slug: from \}/);
  assert.ok(!/canNext && !i\.pending/.test(fs.readFileSync('studio/js/views/list.js', 'utf8')));
});

test('a copied nostalgia episode keeps the date of the one it was copied from', () => {
  assert.match(fs.readFileSync('studio/js/views/editor.js', 'utf8'), /if \(src\.event_date\) S\.data\.event_date = String\(src\.event_date\)\.slice\(0, 10\);/);
});

test('«مترجمة» at the end of an episode name carries into its description once, and the next episode keeps it', async () => {
  const { descriptionFromHeadline, nextEpisodeTitle } = await import('../studio/js/schema.js');
  assert.equal(descriptionFromHeadline('دبليو دبليو اف تف انف الموسم 2 الحلقة 14 مترجمة'), 'دبليو دبليو اف تف انف الموسم 2 الحلقة 14 مترجمة بالكامل مع جميع النزالات والأحداث.');
  assert.equal(descriptionFromHeadline('عرض الرو 21.09.2026 مترجم'), 'عرض الرو مترجم بالكامل مع جميع النزالات والأحداث.');
  assert.equal(nextEpisodeTitle('دبليو دبليو اف تف انف الموسم 2 الحلقة 14 مترجمة', 15), 'دبليو دبليو اف تف انف الموسم 2 الحلقة 15 مترجمة');
});

test('a show copied from another show of the same programme drops the old show\'s name tag (INCIDENTS #261)', async () => {
  const { dropStaleTemplateTags } = await import('../studio/js/schema.js');
  const template = { program: 'CMLL', title: 'CMLL Noche De Campeones 25.09.2026', headline: 'عرض سي ام ال ال 25.09.2026 مترجم', tags: ['CMLL', 'Noche De Campeones', 'سي ام ال ال'] };
  const data = { program_name: 'CMLL', title: 'CMLL Martes De Glamour 29.09.2026', headline: 'عرض سي ام ال ال 29.09.2026 مترجم' };
  assert.deepEqual(dropStaleTemplateTags(template.tags, template, data), ['CMLL', 'سي ام ال ال']);
  // a weekly show keeps its own tags from one week to the next
  const raw = { program: 'WWE RAW', title: 'WWE RAW 28.09.2026', headline: 'عرض الرو 28.09.2026 مترجم', tags: ['WWE', 'WWE RAW', 'الرو', 'Becky Lynch'] };
  assert.deepEqual(dropStaleTemplateTags(raw.tags, raw, { program_name: 'WWE RAW', title: 'WWE RAW 05.10.2026', headline: 'عرض الرو 05.10.2026 مترجم' }), raw.tags);
});

test('nostalgia series are listed newest-added first: every series records when it was added (INCIDENTS #306)', () => {
  const dir = 'content/nostalgia-series/';
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.md'))) {
    assert.match(fs.readFileSync(dir + f, 'utf8'), /^added_at: \d{4}-\d{2}-\d{2}T/m, `${f} has no added_at`);
  }
  assert.match(fs.readFileSync('studio/js/views/editor.js', 'utf8'), /else S\.data\.added_at = isoLocal\(\)/);
  assert.match(fs.readFileSync('eleventy.config.js', 'utf8'), /return \(b\.createdAt \|\| 0\) - \(a\.createdAt \|\| 0\)/);
});

test('the panel lists its choices newest first: series by when they were added, show sections by their first episode', () => {
  // owner 2026-10-09: a new series or section sits at the top, not somewhere in alphabetical order
  assert.match(fs.readFileSync('pages/studio-data.njk', 'utf8'), /"added_at": \{\{ \(item\.data\.added_at or ""\) \| jsonify \| safe \}\}/);
  const editor = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(editor, /series: studioData\.filter\(d => d\.collection === 'nostalgia_series'\)\.sort\(\(a, b\) => \(Date\.parse\(b\.added_at\) \|\| 0\) - \(Date\.parse\(a\.added_at\) \|\| 0\)\)/);
  assert.match(editor, /programs: newestSections\(/);
  assert.match(editor, /lib: lib && Array\.isArray\(lib\.federations\) \? newestLibFeds\(lib, /);
  assert.doesNotMatch(editor, /map\(d => d\.program_name\)\)\]\.sort\(\)/);
  assert.match(fs.readFileSync('studio/js/views/list.js', 'utf8'), /date: d\.added_at \|\| d\.date/);
});

test('a fourth download quality, «خفيفة» 360p: in the panel and on the site, smallest first; no smart-paste box', async () => {
  // owner 2026-10-09: 360p added next to 480/720/1080; the «لصق ذكي» box removed from the panel
  const editor = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(editor, /\['downloads_light', 'خفيفة 360p'\], \['downloads_low', 'منخفضة 480p'\]/);
  assert.doesNotMatch(editor, /dl-paste|لصق ذكي/);
  assert.match(fs.readFileSync('studio/js/schema.js', 'utf8'), /'downloads_light', 'downloads_low', 'downloads_medium', 'downloads_high'/);
  assert.match(fs.readFileSync('pages/studio-data.njk', 'utf8'), /\{\{ \(item\.data\.downloads_light or ""\) \| string \| length \}\}, \{\{ \(item\.data\.downloads_low or ""\)/);
  const layout = fs.readFileSync('_includes/post-layout.njk', 'utf8');
  assert.match(layout, /groupDownloadsByQuality\(downloads_low, downloads_medium, downloads_high, downloads_light[,)]/);
  assert.ok(layout.indexOf('data-tier="light"') < layout.indexOf('data-tier="low"'), 'the light button comes first');
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  const start = cfg.indexOf('function detectQuality'), end = cfg.indexOf('function extractUrls');
  const detectQuality = new Function(cfg.slice(start, end) + '\nreturn detectQuality;')();
  assert.equal(detectQuality('https://host.com/raw-360p.mp4'), 'light');
  assert.equal(detectQuality('https://host.com/raw-480p.mp4'), 'low');
  assert.equal(detectQuality('https://host.com/file/1360588'), null, 'a 360 inside a longer number is not a quality');
});

test('switching light/dark is one cross-fade of the whole page, on the site and in the panel', () => {
  // owner 2026-10-09: easing each element's colours looked like a wave (a parent's colour reaches its children a frame
  // later, gradients jump) — the whole page now fades from a picture of the old theme into the new one at once
  const xp = fs.readFileSync('assets/experience.js', 'utf8');
  assert.match(xp, /var vt = document\.startViewTransition\(flip\);/);
  // no element eases on its own during the switch: 222 of them finished one by one after the fade (owner 2026-10-09)
  assert.match(xp, /root\.classList\.add\('theme-switching'\)/);
  assert.match(fs.readFileSync('assets/experience.css', 'utf8'), /html\.theme-switching \*::after \{ transition: none !important; \}/);
  assert.match(fs.readFileSync('studio/studio.css', 'utf8'), /html\.theme-switching \*::after \{ transition: none !important; \}/);
  assert.doesNotMatch(xp, /theme-anim|xp-theme-flash|clipPath: \['circle/);
  const css = fs.readFileSync('assets/experience.css', 'utf8');
  assert.match(css, /html\.theme-vt::view-transition-old\(root\) \{ animation: none; \}/);
  assert.doesNotMatch(css, /html\.theme-anim \*/);
  assert.match(fs.readFileSync('_includes/theme-init.njk', 'utf8'), /experience\.js\?v=20261016a/);
  const app = fs.readFileSync('studio/js/app.js', 'utf8');
  assert.match(app, /\$\('#theme-btn'\)\.onclick = \(\) => switchTheme\(/);
  assert.match(app, /const vt = document\.startViewTransition\(flip\);/);
  assert.match(app, /root\.classList\.add\('theme-switching'\)/);
  assert.match(fs.readFileSync('studio/studio.css', 'utf8'), /html\.theme-vt::view-transition-new\(root\)/);
});

test('«متعدد الجودات»: the panel has no such box any more; links old shows already have still show, at the top of every quality', () => {
  // owner 2026-10-09: a fifth box instead of pasting a multi-quality link under each quality; owner 2026-10-17: «شيل ده
  // خالص مش عايزه موجود لان مفيش حاجة كدا» — the box is gone, the 19 shows that have one (a StreamHG link) keep it
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  const a = cfg.indexOf('const KNOWN_HOST_NAMES'), b = cfg.indexOf('function groupDownloadsByQuality');
  const c = cfg.indexOf('  return groups;\n}\n', b) + '  return groups;\n}\n'.length;
  const group = new Function(cfg.slice(a, c) + '\nreturn groupDownloadsByQuality;')();
  const urls = (r: any) => Object.fromEntries(Object.entries(r).map(([k, v]: any) => [k, v.map((i: any) => (i.multi ? '*' : '') + i.url)]));
  assert.deepEqual(urls(group([], 'https://a.com/1', 'https://b.com/2\nhttps://m.com/x', 'https://c.com/3', '', 'https://m.com/x\nhttps://n.com/y')), {
    light: [], low: ['*https://m.com/x', '*https://n.com/y', 'https://a.com/1'],
    medium: ['*https://m.com/x', '*https://n.com/y', 'https://b.com/2'], high: ['*https://m.com/x', '*https://n.com/y', 'https://c.com/3'],
  });
  assert.deepEqual(urls(group([], '', '', '', 'https://d.com/360', 'https://m.com/x')).light, ['*https://m.com/x', 'https://d.com/360']);
  const layout = fs.readFileSync('_includes/post-layout.njk', 'utf8');
  assert.match(layout, /groupDownloadsByQuality\(downloads_low, downloads_medium, downloads_high, downloads_light, downloads_multi\)/);
  assert.match(layout, /\{% set dlMq = item\.multi or \(item\.url \| isMultiQuality\) %\}/);
  assert.doesNotMatch(fs.readFileSync('studio/js/views/editor.js', 'utf8'), /downloads_multi|متعدد الجودات/);
  assert.doesNotMatch(fs.readFileSync('studio/js/schema.js', 'utf8'), /'servers', 'downloads_multi'/);
  assert.doesNotMatch(fs.readFileSync('studio/studio.css', 'utf8'), /\.dl-multi/);
  assert.match(fs.readFileSync('pages/studio-data.njk', 'utf8'), /"downloads": \[\{\{ \(item\.data\.downloads_multi or ""\)/);
});

test('a save found live hours later keeps its own time in the bell', () => {
  // A 3 a.m. edit, the panel opened at 1 p.m.: it showed as a new «منذ 1 دقيقة» notification (owner 2026-10-11 — INCIDENTS #417)
  const src = fs.readFileSync('studio/js/notify.js', 'utf8');
  const code = src.slice(src.indexOf('export const FRESH_MS'), src.indexOf('function markLive'));
  const settleItem = new Function(code.replace(/export /g, '') + '\nreturn settleItem;')();
  const now = Date.parse('2026-10-11T10:05:00Z');
  const old = settleItem({ at: Date.parse('2026-10-11T00:18:00Z'), status: 'pending' }, now);
  assert.equal(old.status, 'live');
  assert.equal(old.at, Date.parse('2026-10-11T00:18:00Z'));
  const fresh = settleItem({ at: now - 3 * 60_000, status: 'pending' }, now);
  assert.equal(fresh.at, now, 'live while watching: counts as new');
  assert.match(fs.readFileSync('studio/js/app.js', 'utf8'), /studio:live[\s\S]{0,300}Date\.now\(\) - d\.committedAt < 30 \* 60_000\) toast/);
});

test('a nostalgia episode is its series\' federation, in the panel and on the site (owner 2026-10-17)', () => {
  // «المفروض اني ضايف سلسلة عروض ل aew ليه مكتوب … wwe» — episodes copied from a WWE series' episode kept «WWE»
  const ed = fs.readFileSync('studio/js/views/editor.js', 'utf8');
  assert.match(ed, /function followSeriesFed\(\)/);
  assert.match(ed, /if \(k === 'nostalgia_series'\) followSeriesFed\(\);/);
  assert.match(ed, /async function save\([^)]*\) \{[\s\S]{0,200}followSeriesFed\(\);/);
  assert.match(ed, /if \(seg\.dataset\.seg === 'federation' && S\.collection === 'nostalgia_series'\) swapFedTag\(b\.dataset\.v\);/);
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  assert.match(cfg, /fromFile: !!item\.data\.federation,/);
  assert.match(cfg, /if \(s\.federation && \(!item\.data\.federation \|\| \(s\.fromFile && item\.data\.federation !== s\.federation\)\)\)/);
  // every episode already on the site agrees with its series
  const fedOf = (txt: string) => (txt.match(/^federation:\s*(\S+)/m) || [])[1];
  const series = Object.fromEntries(fs.readdirSync('content/nostalgia-series').filter(f => f.endsWith('.md')).map(f => [f.slice(0, -3), fedOf(fs.readFileSync(`content/nostalgia-series/${f}`, 'utf8'))]));
  for (const f of fs.readdirSync('content/nostalgia').filter(f => f.endsWith('.md'))) {
    const t = fs.readFileSync(`content/nostalgia/${f}`, 'utf8');
    const ref = (t.match(/^nostalgia_series:\s*(.+)$/m) || [])[1]?.trim();
    if (ref && series[ref] && fedOf(t)) assert.equal(fedOf(t), series[ref], f);
  }
});

test('a save waiting to show on the site settles when the bell opens or the panel comes back, and never says «جاري» for good (owner 2026-10-18)', async () => {
  // «تم تحديث المثبت في الرئيسية … جاري الظهور على الموقع… منذ 3 ساعة» — «حل المشكلة دي من فضلك»
  const src = fs.readFileSync('studio/js/notify.js', 'utf8');
  assert.match(src, /if \(open\) \{ renderList\(\); load\(\); settlePending\(\); \}/);
  assert.match(src, /document\.addEventListener\('visibilitychange', \(\) => \{ if \(!document\.hidden\) settlePending\(\); \}\);/);
  assert.match(src, /n\.status === 'pending' && Date\.now\(\) - n\.at > STALE_MS\) \{ n\.status = 'done';/);
  // the live check itself (the same function the panel runs)
  const body = src.slice(src.indexOf('export function inBuild'), src.indexOf('async function settlePending'));
  const inBuild = new Function(`${body.replace('export ', '')}; return inBuild;`)();
  const at = Date.parse('2026-10-18T10:48:27Z');
  assert.equal(inBuild({ commit: 'zzz', commitTime: Date.parse('2026-10-18T13:09:54Z') / 1000, recent: ['zzz'] }, { commit: 'db946ab', at }), true);
  assert.equal(inBuild({ commit: 'zzz', recent: ['zzz', 'db946ab'] }, { commit: 'db946ab', at }), true);
  assert.equal(inBuild({ commit: 'old', commitTime: Date.parse('2026-10-18T09:00:00Z') / 1000, builtAt: '2026-10-18T09:05:00Z' }, { commit: 'db946ab', at }), false);
  assert.equal(inBuild({ commit: 'old', builtAt: '2026-10-18T11:00:00Z' }, { commit: 'db946ab', at }), true);
  // INCIDENTS #1485: a build of an older commit that merely finished a minute after the save is not this save
  assert.equal(inBuild({ commit: 'old', commitTime: at / 1000 - 30, recent: ['old'], builtAt: '2026-10-18T10:49:40Z' }, { commit: 'db946ab', at }), false);
  assert.match(fs.readFileSync('_headers', 'utf8'), /\/build\.json\n  Cache-Control: no-store\n  Access-Control-Allow-Origin: \*/);
});

test('«حلقة جديدة بنفس البيانات» on a program copies both names to the next episode, like a show (owner 2026-12-19)', async () => {
  const { nextProgramEpisode, descriptionFromHeadline, syncEpisodeCode } = await import('../studio/js/schema.js');
  const ep1 = { collection: 'shows', show_type: 'برنامج', program_name: 'The Toni Storm Tapes', title: 'The Toni Storm Tapes Episode 1: Mundanities', headline: 'برنامج أشرطة توني ستورم - الحلقة 1 (الروتين اليومي) مترجمة', season_number: 1, episode_number: '1' };
  const n = nextProgramEpisode(ep1, [ep1]);
  assert.equal(n.number, 2);
  assert.equal(n.title, 'The Toni Storm Tapes Episode 2: Mundanities');
  assert.equal(n.headline, 'برنامج أشرطة توني ستورم - الحلقة 2 (الروتين اليومي) مترجمة');
  assert.deepEqual(n.names, ['الروتين اليومي', 'Mundanities']);
  // episode 1 copied after 2 is there: 3, never a second 2 — another season's numbers don't count
  assert.equal(nextProgramEpisode(ep1, [ep1, { ...ep1, episode_number: '2' }, { ...ep1, season_number: 2, episode_number: '9' }]).number, 3);
  const lfg = nextProgramEpisode({ collection: 'shows', program_name: 'WWE LFG', title: 'WWE LFG S03E24 06.09.2026', headline: 'برنامج دبليو دبليو اي ال اف جي الموسم 3 الحلقة 24 مترجمة' }, []);
  assert.equal(lfg.title, 'WWE LFG S03E25 06.09.2026');
  // a weekly show still follows its date only
  assert.equal(nextProgramEpisode({ show_type: 'عرض', title: 'WWE RAW 14.12.2026', headline: 'عرض الرو 14.12.2026 مترجم' }, []), null);
  assert.equal(descriptionFromHeadline(n.headline), 'برنامج أشرطة توني ستورم - الحلقة 2 (الروتين اليومي) مترجمة بالكامل مع جميع الأحداث والتفاصيل.');
  assert.equal(syncEpisodeCode(n.title, 1, '4'), 'The Toni Storm Tapes Episode 4: Mundanities');
  const njk = fs.readFileSync('pages/studio-data.njk', 'utf8');
  for (const k of ['season_number', 'episode_number', 'card_title', 'library_federation']) assert.ok(njk.includes(`"${k}":`), k);
});
