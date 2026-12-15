/**
 * Stories a news bot still has to write, kept after they leave the source's feed. The feeds are short (Wrestling Inc: 20
 * stories, Ringside News: 15), so on a busy night a story waiting for Gemini's quota or for its next try slid off the end
 * and was lost with no trace, hours before its 24 hours were over (INCIDENTS #1673).
 */
export const WAITING_HOURS = 24;

export interface WaitingStory { title: string; link: string; guid: string; pubDate: string; thumbnail: string; categories?: string[] }
interface BotState { processedIds: number[]; waiting?: WaitingStory[] }

const fresh = (pubDate: string, now: number) => now - Date.parse(pubDate) <= WAITING_HOURS * 3600000; // false for no date

/** The feed (newest first) plus the unfinished stories that are no longer in it, in the order of their dates. */
export function withWaiting<T extends WaitingStory>(feed: T[], state: BotState, idOf: (guid: string) => number, now = Date.now()): (T | WaitingStory)[] {
  const inFeed = new Set(feed.map((i) => i.guid));
  const gone = (state.waiting || []).filter((w) => !inFeed.has(w.guid) && fresh(w.pubDate, now) && !state.processedIds.includes(idOf(w.guid)));
  if (!gone.length) return feed;
  return [...feed, ...gone].sort((a, b) => (Date.parse(b.pubDate) || 0) - (Date.parse(a.pubDate) || 0));
}

/** What the next run must remember: every fresh story not finished yet (without its text: the page is read again). */
export function waitingAfter(items: (WaitingStory & { contentHtml?: string })[], state: BotState, idOf: (guid: string) => number, now = Date.now()): WaitingStory[] {
  return items.filter((i) => fresh(i.pubDate, now) && !state.processedIds.includes(idOf(i.guid)))
    .map(({ contentHtml: _text, ...rest }) => rest);
}
