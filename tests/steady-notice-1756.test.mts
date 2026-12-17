import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { steadyFetch } from "../scripts/search-console-report.ts";

test("#1756: a dropped connection is tried again, an answer never is", async () => {
  const was = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = (async () => { if (++calls < 3) throw new TypeError("fetch failed"); return new Response("ok"); }) as any;
    assert.equal(await (await steadyFetch("https://x.test/a", {}, 1000, [1, 1, 1])).text(), "ok");
    assert.equal(calls, 3);
    calls = 0;
    globalThis.fetch = (async () => { calls++; return new Response("no", { status: 403 }); }) as any;
    assert.equal((await steadyFetch("https://x.test/a", {}, 1000, [1])).status, 403);
    assert.equal(calls, 1);
    globalThis.fetch = (async () => { throw new TypeError("fetch failed"); }) as any;
    await assert.rejects(steadyFetch("https://x.test/a?key=1", {}, 1000, [1]), /fetch failed \(https:\/\/x\.test\/a\)/);
  } finally { globalThis.fetch = was; }
});

test("#1756: «might not be back until 2027» and «I'm out for a while»", () => {
  for (const [bad, good] of [
    ["وبين غيابها الحالي، مما يجعل عودتها غير مؤكدة حتى مطلع عام 2027.", "وبين غيابها الحالي، وقد لا تعود قبل عام 2027."],
    ["وبين غيابه الحالي، مما يجعل عودته غير مؤكدة حتى عام 2027.", "وبين غيابه الحالي، وقد لا يعود قبل عام 2027."],
    ['"لا، أنا خارج العرض لفترة من أجل التعافي"', '"لا، سأغيب لفترة من أجل التعافي"'],
  ]) { assert.equal(applyCorrections(bad), good); assert.equal(applyCorrections(good), good); }
});
