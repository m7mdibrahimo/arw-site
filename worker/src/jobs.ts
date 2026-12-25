// Work done behind the visitor's back (INCIDENTS #1868), on the Cloudflare queue «arw-jobs»: a mail to a member, and a
// Fawaterk notice about an invoice. The request puts it in the queue and answers at once; the queue then runs it, and
// tries again later when Resend or Fawaterk doesn't answer, instead of losing it as before.
// Cost: 3 operations a job, 1,000,000 a month in the 5-dollar plan. Page views never go through here (they'd use it up).
export type MailJob = { t: "mail"; id: string; to: string; subject: string; html: string };
export type InvoiceJob = { t: "invoice"; invoice: string; method?: string; reference?: string };
export type Job = MailJob | InvoiceJob;
/** «done», «none» (nothing to do), «retry» (the other side didn't answer) or «drop» (it will never be accepted) */
export type Outcome = "done" | "none" | "retry" | "drop";
export interface JobsEnv { JOBS?: Queue<Job>; PUSH_KV: KVNamespace }

export const FAILED_KEY = "jobs:failed";
/** Tries after the first one: keep in step with max_retries in wrangler.toml */
export const MAX_RETRIES = 8;
const WAITS = [15, 60, 300, 900, 3600, 3600, 3 * 3600, 6 * 3600];
export const waitFor = (attempts: number) => WAITS[Math.min(Math.max(attempts, 1), WAITS.length) - 1];

/** Into the queue; false when there's none or it refused (the caller then does the work itself) */
export async function enqueue(env: { JOBS?: Queue<Job> }, job: Job): Promise<boolean> {
  if (!env.JOBS) return false;
  try { await env.JOBS.send(job); return true; } catch (e: any) { console.log(`[jobs] ${job.t} not queued: ${e?.message || e}`); return false; }
}

export async function runJobs(batch: { messages: readonly { body: Job; attempts: number; ack(): void; retry(o?: { delaySeconds?: number }): void }[] }, env: JobsEnv, run: { mail: (j: MailJob) => Promise<Outcome>; invoice: (j: InvoiceJob) => Promise<Outcome> }, now = Date.now()): Promise<void> {
  for (const m of batch.messages) {
    let out: Outcome = "retry";
    try { out = m.body?.t === "mail" ? await run.mail(m.body) : m.body?.t === "invoice" ? await run.invoice(m.body) : "drop"; }
    catch (e: any) { console.log(`[jobs] ${m.body?.t}: ${e?.message || e}`); }
    if (out === "retry" && m.attempts <= MAX_RETRIES) { m.retry({ delaySeconds: waitFor(m.attempts) }); continue; }
    if (out === "retry" || out === "drop") {
      // never who it was for: only that one was lost, for the watchdog (worker/src/health.ts)
      console.log(`[jobs] ${m.body?.t} given up after ${m.attempts} tries`);
      await env.PUSH_KV.put(FAILED_KEY, JSON.stringify({ at: now, kind: m.body?.t === "invoice" ? "invoice" : "mail" }), { expirationTtl: 86_400 }).catch(() => {});
    }
    m.ack();
  }
}

/** The /health problem: a job lost in the last day */
export function jobProblems(failed: { at: number; kind: string } | null, now: number): { key: string; code: string; title: string; detail: string }[] {
  if (!failed || now - failed.at > 86_400_000) return [];
  return [{ key: "jobs", code: "jobs_failed", title: failed.kind === "invoice" ? "إشعار دفع ماتأكدش بعد كل المحاولات" : "إيميل لعضو ماوصلش بعد كل المحاولات", detail: "الطابور جرّب كذا مرة ووقف. راجع خدمة الإيميل أو بوابة الدفع." }];
}
