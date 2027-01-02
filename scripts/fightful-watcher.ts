import fs from "fs";
import { writeEnglishEdition, catchUpEnglishEditions, jointEnglishRules, saveJointEnglishEdition, dedupeEnglishEditions, syncEnglishFromArabic, pruneDuplicateOrphanEnglish } from "./english-edition";
import path from "path";
import crypto from "crypto";
import { execFileSync } from "child_process";
import sharp from "sharp";
import matter from "gray-matter";
import { saveDraft, loadDraft, dropDraft } from "./story-drafts";
import { runTimeUp, RUN_MINUTES } from "./waiting-stories";
import { repairTanweenFa } from "../lib/tanween-fa.cjs";
import { dropFanExcitement, handicapNotSingles, oneSurnameSpelling, twoLossesPlain, ownBeltsInTitle, retainedMeansDefeated, sameFirstNameRestored, somewhatReluctant, newcomerNamed, backstageReportTitle, halfArabicEnglishName, oneScrewjobFinish, splitGluedResult, shouldNotIsForbidding, deadPoolIsGuessing, heatIsCrowdHate, rockFestivalIsNotAShow, casualIsNotReckless, firstBallotIsFirstNomination, noteSourceNames, joshiPromotionFromSource, multipleIsNotFew, nationalTvNotBigScreen, humblingIsNotModest, twoPeopleNotTeams, fixIwgpWorldTitle, teamInitialsWhole, viewingGuideTitle, weeklyNxtNotTour, sappNamed, observerReporterNamed, digestLinesOwner, sourceGivesDay, tapedNotHeld, womenWinnersPronouns, underTwoWeeksNotFewWeeks, queenNotDaughter, longestReignIsRecord, titleChangeSaid, yearsToComeNotSoon, plankNotStick, runSheetIsPlanned, scheduleListDropped, unlikelyNotUnsure, dropUnsourcedFalls, womanChampionMark, intimidatingNotScary, reportNamed, workEthicNotMorals, dropHeadlineOnlyFeud, ministryIsReligious, dropGoneTweets, dropUnsupportedPromotion, moveTakenNotPerformed, withIsAccompanied, noInventedTwice, interviewOutletNamed, costHerMatch, sourceDatesShow, adviceInTitle, criedAndTagged, ampersandTitleInEnglish, callsAreCommentary, veteranNotFighter, safetyNotWisdom, hostInEnglishTitle, recentlyIsDated, headlinePercentInBody, experienceNotSaid, likeListFromSource, looseQuotesToSource, philBrooksIsPunk, tournamentWonNotFinal, happyToHaveNotFirstPick, championNotInSource, teamListMemberFromSource, faceFirstNotFaceToFace, separatingIsDistance, backstageAgents, womenPluralForms, notGoingToDoAndBuildTo, cuteIsMockery, sidesNotTotal, fixFirstNameWithExtraLetters, weekNotNight, oneOnTwoNotTripleThreat, soonerThanThought, latestEpisodeOnlyIfSaid, miniatureWeaponsNotFurniture, thrilledNeedsSpeaker, dropRepeatedArabicQuote, believesNotConfirms, globalHeroNotChampion, reportedBackstage, teasedByHimselfNotReports, voicemailNotInSource, diedInstantlyNotInSource, returnSoonNotInSource, texasDeathNamed, revealerInTitle, finalEntrantNamed, bigShowNotLiveEvent, fullNameForLee, fixTeamListFirstName, nicknameNotTitle, triosNotTripleThreat, reviewCrewNamed, heldAfterPublish, healthReasonNotInSource, observerRadioNotReport, gorillaNotControlRoom, rallyIsNotTheShow, leftWithNotRetained, ageDecadeFromSource, stillScheduled, notOneOfThem, fixNotLastShowOfYear, twoOfThreeFalls, keepSeemsSplit, keepNearlyYears, chopIsNotKnockout, mournsNotComments, fixMetEachOther, fixInventedMoreThan, nameCreditedOutlet, lostNotStripped, videoNotPhoto, fixWinnerSurnameFromGlossary, hardcoreIsNotBloody, championCalledRival, liveEventCardOnTv, namePWInsider, fixMyReasonInQuote, dropInlineWinner, dropVpnAdvert, demoteMainEventWhileOn, fixInventedEntrantCount, fixMostOfYearAsWhole, fixArenaColiseo, fixTournamentAsNewTitle, fixDroppedSurnames, weekdayNotInSource, nameTheProgramme, dropPromotionAfterName, careerChangeNotInSource, addressIsNotVenue, returnDateNotAnnounced, fixOfferedHelp, restoreEnglishTitle, fixExAsOpponent, fixCountInEachMatch, mentionsDeath, dropUnsourcedNoComment, dropUnsourcedMainEvent, fixMultiTimeAsFormer, fixJustOverAWeek, fixPreviousRatingDay, fixSpanAlreadyPassed, fixWeekendAsWeekly, fixGuessedNiece, fixWrongWorldChampion, dropDanglingSpeaker, fixTwoNamesSingularVerb, tapingResultsTitle, inventedMatchGloss, independentNotInSource, challengerSwapped, closedWrittenAsOpened, conditionLeftVague, fixBlendedSurnames, ccoNotOperations, shotsTakenWrittenAsGiven, earlierStatementAsClosing, womensTitleFromSource, worldTagTitleFromSource, splitGluedTags, currentWorkPromotion, nextMonthIsThisMonth, quoteSpeakerMissing, speakerCalledSource, behindWrittenAsAhead, stableSwappedFromEnglish, confusableSwappedFromEnglish, fixDecadeFromEnglish, tonyKhanTweetMisattributed, BLOCKING_QA_CODES, RETRYABLE_QA_CODES, resultsTitleOutcome, liveEventInResults, fixTitleSubjectGender, numberWordsInTitle, applyCorrections, decodeHtmlEntities, autoFix, criticismNotComments, megalomaniacNotControlFreak, oneOfTheBestInQuote, outletPraiseNotHisWords, spelledAgesToDigits, spelledMoneyToDigits, checkArticle, noWinnerLines, NO_WINNER_VALUE, isHeadlineTag, isJunkTag, loadNews, tonightInTitle, dropTimezoneFromTitle, shelvedNotCancelled, forumIsAVenue, mvpIsWholeRoster, walkedAwayNotQuit, vinceIsRusso, cleanSpoilerNote, ageNotInSource, agoSpanNotInSource, careerStartNotInSource, claimNotInSource, promotionLabelNotInSource, showEventFromBrandLabel, titleSegmentAsMatch, titleCauseNotInSource, quotedTitleNotInSource, upcomingTitleAsDone, wrestlerNotInSource, mainWrestlerMissing, fixNearGlossaryNames, fixSwappedSurnames, threeWayAsCount, snapTagsToStoryNames, fixShortenedFirstNames, fixEnforcerAsReferee, fixJoinedListedNames, fixLetterDigitHandles, timeLimitWinAsDraw, podcastNameTranslated, fixYouWereQuote, fixElijahAsIlya, fixUnsourcedSurgerySuccess, fixEventCalledMovie, fixDivasChampion, fixFormerTntChampion, keepHeadlineDoubt, fixWelterweightAsLightweight, seriesTitleTranslated, demoteUnplayedMainEvent, fixEasternTimeAsLocal, fixGroupStageAsTournamentEnd, mainEventNotLastResult, champDqLossAsDefense, dqWinAsTitleChange, weaponsMatchNotInSource, shortSourceAllowsShortBody, dropRepeatedEnglishQuote, tweetDateAsShowDate, titleChangeWrittenAsDefense, endProseParagraphs, type NewsFile } from "./news-qa";
import {
  editorialGuideForPrompt, proofreadPrompt, parseProofEdits, applyProofEdits, repairWording, findDuplicateCandidates,
  duplicatePrompt, parseDuplicateAnswer, newSubject, newMedicalOutcome, sameDeathStory, isKnownDuplicate, recordDuplicate, logProofEdits,
  type ArticleDraft, type ProofEdit,
  SOURCE_LETTERS,
} from "./editorial";

// Load environment variables if .env exists
if (fs.existsSync(".env")) {
  try {
    // @ts-ignore
    if (typeof process.loadEnvFile === "function") {
      process.loadEnvFile(".env");
    }
  } catch (e) {}
}

const API_KEYS = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || "")
  .split(",")
  .map(k => k.trim())
  .filter(Boolean);

const STATE_FILE = path.join(process.cwd(), "watcher-state.json");
const IMAGES_DIR = path.join(process.cwd(), "content", "images");
const NEWS_DIR = path.join(process.cwd(), "content", "news");

// Ensure target directories exist
if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });
if (!fs.existsSync(NEWS_DIR)) fs.mkdirSync(NEWS_DIR, { recursive: true });

// ── Load wrestler name glossary (2000+ names from all federations) ──────────
// File: scripts/wrestler-names.json — edit this file to add/fix any name.
// Sorted by English name length descending so longer names match first.
const NAMES_GLOSSARY_PATH = path.join(process.cwd(), "scripts", "wrestler-names.json");
let WRESTLER_NAMES_MAP: Record<string, string> = {};
try {
  const raw = fs.readFileSync(NAMES_GLOSSARY_PATH, "utf-8");
  WRESTLER_NAMES_MAP = JSON.parse(raw);
  console.log(`[Names] ✅ Loaded ${Object.keys(WRESTLER_NAMES_MAP).length} name entries from wrestler-names.json`);
} catch (e) {
  console.warn("[Names] ⚠️ Could not load wrestler-names.json — falling back to built-in list:", e);
}

// Site Publishing Policy:
// If false (default), all news articles are published to the website archive/news section,
// while social media platforms remain 100% clean and spoiler-free via server.ts.
// If true, single-match micro stubs are also skipped from the site.
const SKIP_SINGLE_MATCH_ON_SITE = process.env.SKIP_SINGLE_MATCH_ON_SITE === "true";

interface WatcherState {
  enabled?: boolean;
  processedIds: number[];
  lastChecked: string;
  apiCallsToday?: number;
  apiCallDate?: string;
  /** Runs in a row that got no stories list from Fightful (INCIDENTS #1713). */
  feedFailures?: number;
  /** Source corrections of published stories already followed, by post id (INCIDENTS #1741). */
  sourceFixes?: Record<string, { headline: string; tries: number; at: number }>;
}

/**
 * Why a source story did or didn't become an article — shown next to it in the panel's «مصادر
 * الأخبار» (the owner asked for a reason next to every «اتخطى»). Bookkeeping only: keyed by the
 * source link, newest 400 kept. `retry` = the bot will try it again on its own.
 */
/** `tries`/`lastTry`: how many times Gemini was used on it without a story going out, and when last; `checks`: which checks judged that try. */
export interface OutcomeNote { reason: string; retry: boolean; at: string; tries?: number; lastTry?: string; checks?: string }
export const CHECK_FILES = ["scripts/news-qa.ts", "scripts/wrestler-names.json", "editorial/corrections.json"];
let checksHash: string | undefined;
/** Changes whenever a check or an automatic repair in news-qa.ts does. */
export function checksVersion(): string {
  if (checksHash === undefined) {
    try {
      // the glossary and the fixed corrections repair refusals too: Aerostar's story still waited six hours after its names went in (INCIDENTS #1766)
      const hash = crypto.createHash("sha1");
      for (const file of CHECK_FILES) hash.update(fs.readFileSync(path.join(process.cwd(), file)));
      checksHash = hash.digest("hex").slice(0, 10);
    } catch { checksHash = ""; }
  }
  return checksHash;
}
const OUTCOMES_FILE = path.join(process.cwd(), "watcher-outcomes.json");
export function noteOutcome(link: string, reason: string, retry = false, spent = false): void {
  if (!link) return;
  try {
    const all: Record<string, OutcomeNote> = fs.existsSync(OUTCOMES_FILE) ? JSON.parse(fs.readFileSync(OUTCOMES_FILE, "utf-8")) : {};
    const key = link.replace(/\/+$/, "");
    const before = all[key];
    const now = new Date().toISOString();
    const tries = (before?.tries || 0) + (spent ? 1 : 0);
    const lastTry = spent ? now : before?.lastTry;
    const checks = spent ? checksVersion() : before?.checks;
    all[key] = { reason, retry, at: now, ...(tries ? { tries, lastTry } : {}), ...(tries && checks ? { checks } : {}) };
    const kept = Object.entries(all).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).slice(0, 400);
    fs.writeFileSync(OUTCOMES_FILE, JSON.stringify(Object.fromEntries(kept), null, 1) + "\n", "utf-8");
  } catch { /* informational only */ }
}

/**
 * A story that used Gemini and still didn't go out (refused by a check, no copy editor…) waits longer before each new
 * try. Every run used to write the same stuck stories again from zero, every 3 minutes for 24 hours: the day's quota of
 * the four keys was gone by midnight UTC and no news at all went up until it reset at 08:00 (INCIDENTS #1663). A new
 * quota day (midnight in Los Angeles) opens every story again; a results report is live, so it never waits over 20 min.
 * A story refused by checks that were repaired since waits 45 minutes at most: two title-match stories sat for hours on
 * refusals the bot could already fix by itself (INCIDENTS #1707). The next refusal records the new checks: full wait again.
 */
const RETRY_WAIT_MINUTES = [10, 20, 45, 90, 180, 360];
const quotaDay = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
export function retryWaitMinutes(note: OutcomeNote | undefined, isResults = false, now = Date.now(), checks = ""): number {
  const last = Date.parse(note?.lastTry || "");
  if (!note?.tries || Number.isNaN(last) || quotaDay(last) !== quotaDay(now)) return 0;
  const step = RETRY_WAIT_MINUTES[Math.min(note.tries, RETRY_WAIT_MINUTES.length) - 1];
  const repaired = !!checks && note.reason.startsWith(REFUSED) && note.checks !== checks;
  const wait = Math.min(step, isResults ? 20 : repaired ? 45 : step);
  return Math.max(0, Math.ceil(wait - (now - last) / 60000));
}
function outcomeOf(link: string): OutcomeNote | undefined {
  try { return JSON.parse(fs.readFileSync(OUTCOMES_FILE, "utf-8"))[link.replace(/\/+$/, "")]; } catch { return undefined; }
}

/** 0 = a big show's results, a title change, a return, a death, a release…; 1 = other news; 2 = a small show's results. */
export function storyRank(title: string): number {
  const big = /\b(WWE|NXT|Raw|SmackDown|WrestleMania|SummerSlam|Royal Rumble|Survivor Series|AEW|Dynamite|Collision|TNA|UFC)\b/i.test(title);
  if (/\bresults\b/i.test(title)) return big ? 0 : 2;
  if (/\b(wins?|won|captures?|crowned|new)\b.*\b(championships?|champions?|titles?)\b/i.test(title)) return 0;
  if (/\b(dies|died|dead|death|passes away|passed away|released|retires|retirement)\b/i.test(title)) return 0;
  if (big && /\b(returns?|debuts?|signs?|injury|injured)\b/i.test(title)) return 0;
  return 1;
}

/**
 * The order the bots write in: oldest first. But when stories are already waiting because Gemini had no quota, what is
 * left of it goes to the biggest first: on 2026-12-15 the day's last requests went to a small independent show's results
 * while Zilla Fatu's John Cena Classic win and the show's own results waited until morning (INCIDENTS #1667).
 */
const REFUSED = "المراجعة رفضته:";
// a date is judged against the source further down, never by rewriting its sentence
const REPAIRABLE_CODES = BLOCKING_QA_CODES.filter((c) => !["show_wrong_day", "title_date_not_in_body", "body_too_short"].includes(c));
const NO_GEMINI = "خدمة الكتابة بالذكاء الاصطناعي مردتش، هيتحاول تاني";
export function writingOrder<T>(oldestFirst: T[], title: (x: T) => string, link: (x: T) => string, note = outcomeOf): T[] {
  const starved = oldestFirst.some((x) => { const n = note(link(x) || ""); return n?.retry && n.reason === NO_GEMINI; });
  return starved ? [...oldestFirst].sort((a, b) => storyRank(title(a) || "") - storyRank(title(b) || "")) : oldestFirst;
}

/** The panel's «إيقاف سحب الأخبار» switch (watcher-state.json → enabled), shared by all three news bots. */
export function newsBotsPaused(): boolean {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8")).enabled === false; } catch { return false; }
}

function loadState(): WatcherState {
  const today = new Date().toISOString().slice(0, 10);
  if (fs.existsSync(STATE_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
      const isNewDay = data.apiCallDate !== today;
      return {
        enabled: data.enabled !== false,
        processedIds: Array.isArray(data.processedIds) ? data.processedIds : [],
        lastChecked: data.lastChecked || new Date().toISOString(),
        apiCallsToday: isNewDay ? 0 : (Number(data.apiCallsToday) || 0),
        apiCallDate: today,
        feedFailures: Number(data.feedFailures) || 0,
        sourceFixes: data.sourceFixes || {},
      };
    } catch (e) {
      console.error("[Watcher] Error reading state file, starting fresh:", e);
    }
  }
  return { enabled: true, processedIds: [], lastChecked: new Date().toISOString(), apiCallsToday: 0, apiCallDate: today };
}

function saveState(state: WatcherState) {
  try {
    // Keep only last 1000 IDs to avoid endless file growth
    if (state.processedIds.length > 1000) {
      state.processedIds = state.processedIds.slice(-1000);
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify({
      enabled: state.enabled !== false,
      processedIds: state.processedIds,
      lastChecked: state.lastChecked,
      apiCallsToday: state.apiCallsToday || 0,
      apiCallDate: state.apiCallDate || new Date().toISOString().slice(0, 10),
      feedFailures: state.feedFailures || 0, // always written: merge-watcher-state.ts keeps the remote value of a missing key
      sourceFixes: Object.fromEntries(Object.entries(state.sourceFixes || {}).slice(-50)),
    }, null, 2), "utf-8");
  } catch (e) {
    console.error("[Watcher] Error saving state file:", e);
  }
}

// Generate random safe filename
function generateRandomImageName(ext = "jpg"): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${result}.${ext}`;
}

// Clean image URL by stripping tracking parameters (UTM, Facebook, Google query params)
function cleanImageUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const paramsToDelete = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"];
    paramsToDelete.forEach(p => u.searchParams.delete(p));
    return u.toString();
  } catch (e) {
    return rawUrl;
  }
}

// Download and optimize image using Sharp
// The story's cover stays JPEG (Instagram takes JPEG only, and it is the picture shared everywhere); the pictures from
// the source's text are WebP — only ever shown on the page (INCIDENTS #362: the pictures' 10 GB store)
type ImageOut = { format: "jpeg" | "webp"; width: number; quality: number };
const COVER_IMAGE: ImageOut = { format: "jpeg", width: 1280, quality: 72 }; // inside 1280×720, mozjpeg 72: the same to the eye as 82 (INCIDENTS #372)
const GALLERY_IMAGE: ImageOut = { format: "webp", width: 1280, quality: 78 };
async function downloadAndOptimizeImage(imageUrl: string, out: ImageOut = COVER_IMAGE): Promise<string | null> {
  try {
    const sanitizedUrl = cleanImageUrl(imageUrl);
    console.log(`[Watcher] Downloading image: ${sanitizedUrl}`);
    const res = await fetch(sanitizedUrl, {
      signal: AbortSignal.timeout(15000),
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      },
    });

    if (!res.ok) {
      console.error(`[Watcher] Failed to download image (status ${res.status}): ${imageUrl}`);
      return null;
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const randomName = generateRandomImageName(out.format === "webp" ? "webp" : "jpg");
    const targetPath = path.join(IMAGES_DIR, randomName);

    // Compress with Sharp: auto-orient, max width, flatten transparency to white background; mozjpeg at 82 (85 before:
    // ~15% smaller, the same to the eye) or WebP
    const img = sharp(buffer)
      .rotate()
      .resize({ width: out.width, height: 720, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" });
    await (out.format === "webp" ? img.webp({ quality: out.quality, effort: 5 }) : img.jpeg({ quality: out.quality, mozjpeg: true })).toFile(targetPath);

    console.log(`[Watcher] Saved optimized image to /content/images/${randomName}`);
    return `/content/images/${randomName}`;
  } catch (e: any) {
    console.error(`[Watcher] Error processing image:`, e.message || e);
    return null;
  }
}

// Extract YouTube video ID from HTML or text
function extractYouTubeVideoId(content: string): string | null {
  if (!content) return null;
  const match = content.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  return match ? match[1] : null;
}

// Get the highest resolution available thumbnail for a YouTube video (like get-youtube-thumbnail.com)
async function getYouTubeThumbnailUrl(videoId: string): Promise<string | null> {
  const qualities = ["maxresdefault", "sddefault", "hqdefault", "0"];
  for (const q of qualities) {
    const url = `https://img.youtube.com/vi/${videoId}/${q}.jpg`;
    try {
      const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
      if (res.ok && res.status === 200) {
        const len = Number(res.headers.get("content-length") || 0);
        if (len === 0 || len > 2000) {
          return url;
        }
      }
    } catch (e) {}
  }
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

// Extract media embed clean links (YouTube, Twitter/X, Instagram) from raw HTML
export const MAX_SOCIAL_EMBEDS = 4;

export function extractEmbeds(html: string): string[] {
  const links: string[] = [];
  const seenUrls = new Set<string>();

  // 1. YouTube links (videos, shorts, embeds) -> clean URL: https://www.youtube.com/watch?v=ID
  const ytRegex = /https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/gi;
  let ytMatch: RegExpExecArray | null;
  while ((ytMatch = ytRegex.exec(html)) !== null) {
    const videoId = ytMatch[1];
    const cleanUrl = `https://www.youtube.com/watch?v=${videoId}`;
    if (!seenUrls.has(cleanUrl)) {
      seenUrls.add(cleanUrl);
      links.push(cleanUrl);
    }
  }

  // 2. Twitter / X links -> clean URL: https://x.com/USER/status/ID
  const twRegex = /https?:\/\/(?:twitter\.com|x\.com)\/([a-zA-Z0-9_]+)\/status\/([0-9]+)/gi;
  let twMatch: RegExpExecArray | null;
  while ((twMatch = twRegex.exec(html)) !== null) {
    const user = twMatch[1];
    const tweetId = twMatch[2];
    const cleanUrl = `https://x.com/${user}/status/${tweetId}`;
    // A tweet is its ID: «wwenxt» and «WWENXT» are one account, and the same tweet was embedded twice
    const key = `x:${tweetId}`;
    if (!seenUrls.has(key)) {
      seenUrls.add(key);
      links.push(cleanUrl);
    }
  }

  // 3. Instagram links -> clean URL: https://www.instagram.com/p/ID/
  const igRegex = /https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel|reels|tv)\/([a-zA-Z0-9_-]+)/gi;
  let igMatch: RegExpExecArray | null;
  while ((igMatch = igRegex.exec(html)) !== null) {
    const igId = igMatch[1];
    const cleanUrl = `https://www.instagram.com/p/${igId}/`;
    if (!seenUrls.has(cleanUrl)) {
      seenUrls.add(cleanUrl);
      links.push(cleanUrl);
    }
  }

  // 4. TikTok links -> clean URL: https://www.tiktok.com/@USER/video/ID
  const ttRegex = /https?:\/\/(?:www\.)?tiktok\.com\/@([a-zA-Z0-9_.-]+)\/video\/([0-9]+)/gi;
  let ttMatch: RegExpExecArray | null;
  while ((ttMatch = ttRegex.exec(html)) !== null) {
    const ttUser = ttMatch[1];
    const ttId = ttMatch[2];
    const cleanUrl = `https://www.tiktok.com/@${ttUser}/video/${ttId}`;
    if (!seenUrls.has(cleanUrl)) {
      seenUrls.add(cleanUrl);
      links.push(cleanUrl);
    }
  }

  // 5. Facebook posts, videos and reels (INCIDENTS #359): the embed frame carries the post's address encoded
  //    («facebook.com/plugins/post.php?href=…»), the SDK's «fb-post» its data-href. Only a post — never a page or
  //    profile link from the article's text.
  const fbPost = /^https?:\/\/(?:www\.|m\.)?facebook\.com\/(?:[^\/\s"'<>?]+\/(?:posts|videos)\/[A-Za-z0-9.]+|reel\/\d+|watch\/?\?v=\d+|share\/[prv]\/[A-Za-z0-9]+|permalink\.php\?story_fbid=\d+&id=\d+)/i;
  const fbCandidates: string[] = [];
  for (const m of html.matchAll(/facebook\.com\/plugins\/(?:post|video)\.php\?[^"'\s>]*?href=([^&"'\s>]+)/gi)) {
    try { fbCandidates.push(decodeURIComponent(m[1].replace(/&amp;/g, "&"))); } catch {}
  }
  for (const m of html.matchAll(/class=["'][^"']*\bfb-(?:post|video)\b[^"']*["'][^>]*data-href=["']([^"']+)["']|data-href=["']([^"']+)["'][^>]*class=["'][^"']*\bfb-(?:post|video)\b/gi)) fbCandidates.push((m[1] || m[2]).replace(/&amp;/g, "&"));
  for (const m of html.matchAll(/https?:\/\/(?:www\.|m\.)?facebook\.com\/[^"'\s<>]+/gi)) fbCandidates.push(m[0].replace(/&amp;/g, "&"));
  for (const raw of fbCandidates) {
    const m = raw.match(fbPost);
    if (!m) continue;
    const cleanUrl = m[0].replace(/^https?:\/\/(?:www\.|m\.)?/i, "https://www.");
    const key = `fb:${cleanUrl.toLowerCase()}`;
    if (!seenUrls.has(key)) {
      seenUrls.add(key);
      links.push(cleanUrl);
    }
  }

  return links;
}

/** The pictures in a source article's own text — not its main picture (the story's cover), and not a logo, avatar,
 *  ad, icon, emoji or a video's thumbnail — at most `max`, the largest version of each. The owner wants them in the story
 *  (INCIDENTS #359): Ringside News and Wrestling Inc often carry two or three. */
export const MAX_BODY_IMAGES = 4;
export function extractBodyImages(html: string, featuredUrl = "", max = MAX_BODY_IMAGES): string[] {
  const keyOf = (u: string) => String(u || "").replace(/[?#].*$/, "").replace(/-\d{2,4}x\d{2,4}(?=\.\w+$)/, "").replace(/-scaled(?=\.\w+$)/, "").replace(/^https?:\/\/(?:www\.)?/i, "").toLowerCase();
  const seen = new Set<string>(featuredUrl ? [keyOf(featuredUrl)] : []);
  const out: string[] = [];
  // never a picture inside an embedded post (a tweet's or Instagram's own preview)
  const text = String(html || "").replace(/<blockquote\b[^>]*class="[^"]*(?:twitter-tweet|instagram-media|tiktok-embed)[^"]*"[\s\S]*?<\/blockquote>/gi, "");
  for (const tag of text.match(/<img\b[^>]*>/gi) || []) {
    const attr = (n: string) => (tag.match(new RegExp(`\\s${n}\\s*=\\s*["']([^"']*)["']`, "i")) || [])[1] || "";
    const largest = (set: string) => set.split(",").map((c) => c.trim().split(/\s+/)).map(([u, w]) => ({ u, w: parseInt(w) || 0 })).sort((a, b) => b.w - a.w)[0]?.u || "";
    let url = largest(attr("data-srcset") || attr("srcset")) || attr("data-src") || attr("data-lazy-src") || attr("src");
    url = url.replace(/&amp;/g, "&").trim();
    if (!/^https?:\/\//i.test(url)) continue;
    const w = parseInt(attr("width")) || 0, h = parseInt(attr("height")) || 0;
    if ((w && w < 250) || (h && h < 150)) continue;
    if (/\.(?:svg|gif)(?:[?#]|$)/i.test(url)) continue;
    // (the address and class only: an alt text says «iconic», a WordPress address has «uploads/»)
    if (/(?:avatar|gravatar|emoji|logo|(?<![a-z])icons?(?![a-z])|sprite|pixel|spacer|1x1|placeholder|doubleclick|googlesyndication|(?<![a-z])ads?(?![a-z])|ytimg\.com|wp-smiley|(?<![a-z])author)/i.test(url + " " + attr("class"))) continue;
    const key = keyOf(url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(url);
    if (out.length >= max) break;
  }
  return out;
}

// Clean HTML to text for AI prompt
export function htmlToPlainText(html: string): string {
  return retainedMeansDefeated(html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<figure[\s\S]*?<\/figure>/gi, "")
    .replace(/<blockquote class="twitter-tweet"[\s\S]*?<\/blockquote>/gi, "")
    .replace(/<blockquote class="instagram-media"[\s\S]*?<\/blockquote>/gi, "")
    .replace(/<blockquote class="tiktok-embed"[\s\S]*?<\/blockquote>/gi, "")
    .replace(/<div class="stream-item[\s\S]*?<\/div>/gi, "")
    // a paragraph that only points to another story («Elsewhere in another interview, Paul Wight spoke about… You can read
    // more about that here.») is the site's own link, not the news: Gemini put it as the story's last sentence (INCIDENTS #1239);
    // «Elsewhere in the interview, Page criticized the John Cena Classic. Check out his full comments by clicking here.»
    // got the main story's «fix wrestling in 5-10 years» pinned on it (INCIDENTS #1281)
    .replace(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*?(?:read more about (?:that|this|it) here|you can read more (?:about )?(?:that|this|it)?|click here to read|by (?:<a\b[^>]*>\s*)?clicking here|check out (?:his|her|their|the) full (?:comments|interview))(?:(?!<\/p>)[\s\S])*<\/p>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8211;/g, "-")
    .replace(/&#8212;/g, "—")
    // «&#8220;…&#8221;» left as entities hid that a paragraph was a quote: the English edition copied ESPN's quoted
    // words as its own prose and failed «copied from the source» on every try (INCIDENTS #953)
    .replace(/&#822[01];|&[lr]dquo;/g, '"')
    .replace(/&#0?39;|&[lr]squo;/g, "'")
    .replace(/&#8230;|&hellip;/g, "…")
    .replace(/\s+/g, " ")
    .trim());
}

/**
 * A results LIST with one result per line, for the checks that read the source line by line: htmlToPlainText joins the whole
 * page into one line (INCIDENTS #1701). A page that is not a list (play-by-play, fewer than two «def.» lines) comes back as
 * the plain text, as before.
 */
export function htmlToResultLines(html: string): string {
  const lines = htmlToPlainText(String(html || "").replace(/<\/(?:p|li|h[1-6]|div|tr)>|<br\s*\/?>/gi, "$& \u2424 "))
    .split("\u2424").map(l => l.trim()).filter(Boolean);
  return lines.filter(l => /\bdef\./i.test(l)).length >= 2 ? lines.join("\n") : lines.join(" ");
}

interface RewrittenArticle {
  title: string;
  federation: string;
  tags: string[];
  body_markdown: string;
  // the English edition, written first in the same request (INCIDENTS #356)
  en_title?: string;
  en_body?: string;
  en_tags?: string[];
}

// Remove all Arabic diacritics / tashkeel (fat-ha, damma, kasra, tanween, sukun, shadda, dagger alif, tatweel)
function removeTashkeel(text: string): string {
  if (!text) return "";
  // «عامفا/تمامفا/موضحفا» — the model's «ًا» written as «فا» is repaired here too (lib/tanween-fa.cjs)
  return repairTanweenFa(text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0640/g, ""));
}

/**
 * Applies the full wrestler-names.json glossary to any text.
 * Replaces English names/terms with their correct Arabic translations.
 * Works on titles, article body, tags — everything.
 * 
 * This is the permanent solution: add any name to wrestler-names.json
 * and it automatically applies everywhere without touching the code.
 */
// Only companies, channels and brands stay English behind «و». An all-caps key is NOT a company by itself:
// «وانضم إيه جيه فرانسيس وTJP» kept «TJP» in Latin although the glossary has «تي جيه بي», and every
// person written in capitals (MJF, MVP, RVD, KENTA, PENTA, ODB…) did the same (KC Navarro story, INCIDENTS #1340).
const KEEP_ENGLISH_AFTER_WAW = /^(?:EVOLVE|CNN|MTV|UPN|ABC|WWF|AXS TV|MXM TV|PFL MENA|UFC APEX|WWE NXT|TUF|PPV|BOSJ|DWCS|.*\b(?:Wrestling|Bros|Discovery|Paramount|Speed|Glory|Limitless|Championship)\b.*)$/;
const NAME_START = "(?:(?<!\\p{L})|(?<=(?<!\\p{L})[وفبلك]ـ?))";
export function applyNamesGlossary(text: string): string {
  if (!text || typeof text !== "string") return text;
  if (Object.keys(WRESTLER_NAMES_MAP).length === 0) return text;

  let result = text;

  // Apply each name replacement (longest first, already sorted in JSON)
  for (const [english, arabic] of Object.entries(WRESTLER_NAMES_MAP)) {
    if (!english || !arabic || english === arabic) continue;
    // A key with no letter is a number, never a name: «128» → «وان توينتي إيت» turned «نمو 128%» in the
    // Collision viewership story into «نمو وان توينتي إيت%» (INCIDENTS #1288).
    if (!/\p{L}/u.test(english)) continue;
    // Skip federation abbreviations AND show names — they MUST stay in English
    const KEEP_ENGLISH = /^(WWE|AEW|TNA|ROH|NJPW|MLW|AAA|CMLL|GCW|MLP|UFC|NXT|RAW|SmackDown|iMPACT|Dynamite|Collision|Rampage|PPV|WrestleMania|SummerSlam|Survivor Series|Royal Rumble|Hell in a Cell|Elimination Chamber|Money in the Bank|Night of Champions|Clash at the Castle|TripleMania|All Out|All In|Full Gear|Double or Nothing|Revolution|Forbidden Door|WrestleDream|Grand Slam|Worlds Collide|Payback|Backlash|NXT TakeOver|War Games|Battleground|Vengeance Day|Stand and Deliver|Northern Rising|Mayhem|Fusion|Rebellion)$/i;
    if (KEEP_ENGLISH.test(english.trim())) continue;
    // Also skip if the Arabic value starts with Arabic transliteration of federation name 
    // (دبليو دبليو إي, إيه إي دبليو, etc.) — sanitizeWrestlingTerms handles these separately
    if (/دبليو دبليو إي|إيه إي دبليو|تي إن إيه|آر أو إتش|(?<![\u0600-\u06FF])راو(?![\u0600-\u06FF])|سماك داون|داينامايت|كوليجن|رامباج|إمباكت/.test(arabic)) continue;

    try {
      // Escape special regex characters in the English name
      const escaped = english.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // \b treats only [A-Za-z0-9_] as "word" characters, so it silently fails
      // to anchor next to accented letters (Moné, Sadè, Ídolo...) — a lookaround
      // against \p{L} (any Unicode letter) covers those correctly.
      // A name written straight after «و/ف/ب/ل/ك» («هارلي كاميرون وShotzi») sat behind a letter, so the lookbehind refused
      // it and the Latin stayed in the Arabic story while the same name without the «و» was translated (BRCW results, INCIDENTS #1226).
      const pattern = new RegExp(`${NAME_START}${escaped}(?!\\p{L})`, "giu");
      // A name inside an English phrase is part of a show/event name and stays English:
      // «TNT Extreme Effy's Big Gay Brunch» became «TNT Extreme إيفي's بيغ (…) Gay Brunch»
      // (INCIDENTS #90). Skip it when both neighbours are Latin words.
      result = result.replace(pattern, (m: string, offset: number, whole: string) => {
        const before = whole.slice(Math.max(0, offset - 2), offset);
        const after = whole.slice(offset + m.length, offset + m.length + 3);
        // Behind «و» only people are translated: «عروض GCW وEVOLVE» and «وWarner Bros. Discovery» are companies and stay English (INCIDENTS #1226)
        if (/[\u0600-\u06FF]$/.test(before) && KEEP_ENGLISH_AFTER_WAW.test(english.trim())) return m;
        if (/[A-Za-z]\s$|[A-Za-z]$/.test(before) && /^(?:['’]s\b|\s+[A-Za-z])/.test(after)) return m;
        // «Sareee-ISM» is her show, not her: a name joined to a capital by a hyphen stays English (INCIDENTS #1932)
        if (/^-[A-Z]/.test(whole.slice(offset + m.length, offset + m.length + 2))) return m;
        // «Joey Janela's Spring Break» became «جوي جانيلا's Spring Break»: a possessive before a capital is a show's name (INCIDENTS #1669)
        if (/^['’]s\s+[A-Z]/.test(whole.slice(offset + m.length, offset + m.length + 6))) return m;
        // A name followed by a lower-case English connector and another English word opens an English event or match
        // name: «نزال Anarchy in the Arena» became «نزال أناركي in the Arena» (Marina Shafir story, INCIDENTS #1265).
        // «House Of Glory» with a capital «Of» became «هاوس Of Glory» (INCIDENTS #1730)
        if (/^\s+(?:[Ii]n|[Oo]f|[Aa]t|[Oo]n|[Ff]or|[Ff]rom|[Tt]o|[Tt]he)\s+(?:[Tt]he\s+)?[A-Z]/.test(whole.slice(offset + m.length, offset + m.length + 24))) return m;
        // «Ringleader: Vince McMahon and the Dark World of Wrestling» became «Ringleader: فينس مكمان and the Dark World…»: English
        // before the colon and after the name is one English title (INCIDENTS #1674)
        if (/[A-Za-z]:\s$/.test(whole.slice(Math.max(0, offset - 3), offset)) && /^\s+[A-Za-z]/.test(after)) return m;
        // …and when an English word other than a federation code or «vs/and» leads into it: «Being The
        // Elite» became «Being ذا إيليت», «The Extreme Life of Matt Hardy» «…of مات هاردي» (INCIDENTS #234)
        const lead = whole.slice(Math.max(0, offset - 24), offset).match(/([A-Za-z]+)\s+$/)?.[1] || "";
        if (lead && !/^(?:WWE|AEW|TNA|ROH|NJPW|MLW|AAA|CMLL|GCW|MLP|UFC|NXT|vs|and|or|with|w)$/i.test(lead)) return m;
        // «with» after another English word is a podcast/show title: «One of a Kind with RVD» became
        // «One of a Kind with آر في دي», «Marking Out with ام في بي» (INCIDENTS #969)
        if (/^(?:with|w)$/i.test(lead) && /[A-Za-z]+\s+(?:with|w)\s+$/i.test(whole.slice(Math.max(0, offset - 40), offset))) return m;
        return arabic;
      });
    } catch (e) {
      // Skip if regex fails (unusual characters)
    }
  }

  return restoreEnglishTitleNames(result);
}

// Gemini itself writes the glossary's Arabic for a name inside an English podcast/show title:
// «بودكاست One of a Kind with آر في دي», «My World with جيف جاريت» (INCIDENTS #969). The title is
// English, so the name in it goes back to the glossary's English (only when one English key has it).
let ARABIC_TO_ENGLISH: Map<string, string> | null = null;
export function restoreEnglishTitleNames(text: string): string {
  if (!text || typeof text !== "string") return text;
  const quoted = /«(?:[A-Za-z][\w'’.-]*\s+)+[\u0600-\u06FF][\u0600-\u06FF ]*»/.test(text);
  if (!quoted && !/[A-Za-z]\s+with\s+[\u0600-\u06FF]/i.test(text)) return text;
  if (!ARABIC_TO_ENGLISH) {
    const keys = new Map<string, string[]>();
    for (const [english, arabic] of Object.entries(WRESTLER_NAMES_MAP)) {
      if (!english || !arabic || english === arabic || !/[\u0600-\u06FF]/.test(arabic)) continue;
      keys.set(arabic, [...(keys.get(arabic) || []), english]);
    }
    ARABIC_TO_ENGLISH = new Map([...keys].filter(([, e]) => e.length === 1).map(([a, e]) => [a, e[0]]));
  }
  // A quoted English title that ends in a name: Hendry's song «Fire Logan Paul» was written «Fire لوغان بول»
  // (INCIDENTS #1363) — the whole quote is English, so the name goes back to English too.
  if (quoted) text = text.replace(/«((?:[A-Za-z][\w'’.-]*\s+)+)([\u0600-\u06FF][\u0600-\u06FF ]*[\u0600-\u06FF])»/g, (m, lead: string, tail: string) => {
    const english = ARABIC_TO_ENGLISH!.get(tail.trim());
    return english ? `«${lead}${english}»` : m;
  });
  return text.replace(/([A-Za-z]+\s+with\s+)([\u0600-\u06FF][\u0600-\u06FF ]*[\u0600-\u06FF])/gi, (m, lead: string, tail: string) => {
    const words = tail.split(" ");
    // the longest glossary name at the start of what follows «with»
    for (let n = Math.min(words.length, 4); n > 0; n--) {
      const name = words.slice(0, n).join(" ");
      const punct = name.match(/[\u060C\u061B\u061F]$/)?.[0] || "";
      const english = ARABIC_TO_ENGLISH!.get(punct ? name.slice(0, -1) : name);
      if (english) return lead + english + punct + (n < words.length ? " " + words.slice(n).join(" ") : "");
    }
    return m;
  });
}

// Same glossary and matching rules as applyNamesGlossary, but returns which
// Arabic names were actually recognized in the text instead of substituting
// them — used to compare a candidate headline against already-published
// Arabic tags/titles without needing a language-agnostic name matcher.
const FEDERATION_OR_SHOW_NAME = /^(WWE|AEW|TNA|ROH|NJPW|MLW|AAA|CMLL|GCW|MLP|UFC|NXT|RAW|SmackDown|iMPACT|Dynamite|Collision|Rampage|PPV|WrestleMania|SummerSlam|Survivor Series|Royal Rumble|Hell in a Cell|Elimination Chamber|Money in the Bank|Night of Champions|Clash at the Castle|TripleMania|All Out|All In|Full Gear|Double or Nothing|Revolution|Forbidden Door|WrestleDream|Grand Slam|Worlds Collide|Payback|Backlash|NXT TakeOver|War Games|Battleground|Vengeance Day|Stand and Deliver|Northern Rising|Mayhem|Fusion|Rebellion)$/i;

export function findKnownArabicNames(text: string): string[] {
  if (!text || typeof text !== "string") return [];
  const found = new Set<string>();
  for (const [english, arabic] of Object.entries(WRESTLER_NAMES_MAP)) {
    if (!english || !arabic || english === arabic) continue;
    // Federation/show names appear in nearly every article — they identify a
    // topic, not a specific story, so they'd swamp any duplicate-detection use.
    if (FEDERATION_OR_SHOW_NAME.test(english.trim())) continue;
    try {
      const escaped = english.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`${NAME_START}${escaped}(?!\\p{L})`, "iu").test(text)) found.add(arabic);
    } catch (e) {}
  }
  return [...found];
}

// applyNamesGlossary (above) only fixes a name the AI left in English — it can't
// fix a name the AI DID translate, just to a plausible-but-wrong Arabic spelling
// (e.g. "Thunder Rosa" -> "ثندر روزا" instead of the glossary's own "ثاندر روزا").
// Ambiguous English names have several equally-plausible phonetic transliterations,
// so the model picks a different one from run to run unless told which is correct.
// Scanning the RAW ENGLISH source for every glossary name that actually appears in
// THIS article and feeding those exact pairs into the prompt gives the model the
// canonical spelling before it ever generates the Arabic — permanent, and scales to
// all 2000+ names without hand-listing exceptions in the prompt one at a time.
export function buildNamesGlossaryHint(sourceText: string): string {
  if (!sourceText || typeof sourceText !== "string") return "";
  // Sources write «D’Angelo» with a curly apostrophe; the glossary has «D'Angelo» (INCIDENTS #209)
  sourceText = sourceText.replace(/[\u2018\u2019\u02BC]/g, "'");
  const matches: string[] = [];
  for (const [english] of Object.entries(WRESTLER_NAMES_MAP)) {
    if (!english || english === WRESTLER_NAMES_MAP[english]) continue;
    if (FEDERATION_OR_SHOW_NAME.test(english.trim())) continue;
    try {
      const escaped = english.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, "iu").test(sourceText)) matches.push(english);
    } catch (e) {}
  }
  // A short name that is itself a whole-word substring of a longer matched name
  // (e.g. "Rush" inside "Lio Rush") must be dropped, not just also listed — telling
  // the model "Rush = روش" right next to "Lio Rush = ليو راش" is self-contradicting
  // guidance for the very same word, and can reproduce the exact bug this hint
  // exists to prevent (e.g. splicing the two into "ليو روش").
  const names = matches.filter(name =>
    !matches.some(other => other !== name && other.length > name.length &&
      new RegExp(`(?<!\\p{L})${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "iu").test(other)));
  // «Aerostar and Dinamico» were in no list, so the model wrote two AAA names it knew, El Hijo del Vikingo and
  // El Grande Americano, and the story was refused seven times (INCIDENTS #1766).
  const unlisted = "\nأي اسم مصارع في المصدر غير موجود في قائمة الأسماء المعتمدة: اكتبه بالحروف العربية كما ينطق. ممنوع منعا باتا استبداله باسم مصارع آخر تعرفه من نفس الاتحاد أو ذكر أي مصارع لم يذكره المصدر.\n";
  if (!names.length) return unlisted;
  const pairs = names.map(n => `${n} = ${WRESTLER_NAMES_MAP[n]}`);
  return `\nأسماء معتمدة يجب كتابتها بالضبط بهذا الشكل حيثما وردت (ممنوع أي تعريب صوتي بديل مهما بدا معقولاً):\n${pairs.join("\n")}\n${unlisted}`;
}

// Convert any occurrence of 'حلقة' to 'عرض', enforce English promotion/show names, scrub third-party branding, and strip all tashkeel
export function sanitizeWrestlingTerms(text: string): string {
  if (!text) return text;
  // Protect all URLs so handles, paths and links are never corrupted into Arabic
  const safeUrls: string[] = [];
  // Gemini sometimes leaves a paragraph break as «</p><p>» inside the Arabic text (INCIDENTS #751)
  const textShielded = text.replace(/<\/p>\s*<p>/gi, "\n\n").replace(/https?:\/\/[^\s"'<>]+/gi, (url) => {
    safeUrls.push(url);
    return `__ARW_SAFE_URL_${safeUrls.length - 1}__`;
  })
  // …and a quoted English title with a colon («Ringleader: Vince McMahon and the Dark World of Wrestling»): the names in it
  // are part of the title; half of it came out in Arabic and the story was refused every time (INCIDENTS #1674)
    .replace(/(?<=[«"“‘'])[A-Z][\w &’'.,-]{0,40}: [A-Z][\w &’'.,-]{0,60} (?:and|of|the|in|to) [\w &’'.,-]{0,60}\w(?=[»"”’'])|(?<=[ء-ي] )[A-Z][\w’'-]*(?: [\w’'-]+){0,4}: [A-Z][\w &’'-]{0,40} (?:and|of|in) the [A-Z][\w &’'-]{0,40}\w(?=[\s،.؛)]|$)/g, (title) => {
      safeUrls.push(title);
      return `__ARW_SAFE_URL_${safeUrls.length - 1}__`;
    });

  // Letters only: the whole \u0600-\u06FF block also holds the Arabic comma «،», so
  // «اتحاد دبليو دبليو إف، قبل» never matched and stayed transliterated (INCIDENTS #1209).
  const arBoundL = "(?<![\\u0621-\\u064A\\u066E-\\u06D3])";
  const arBoundR = "(?![\\u0621-\\u064A\\u066E-\\u06D3])";
  const arWord = (pattern: string, flags = "g") => new RegExp(arBoundL + "(?:" + pattern + ")" + arBoundR, flags);

  // Gemini occasionally transliterates a word using Persian letterforms (ک ی گ چ پ ژ)
  // instead of standard Arabic (ك ي) — a real observed case: "تگ کلاسیک" instead of
  // "تاغ كلاسيك" for "Tag Classic", sometimes inconsistently within the same article
  // (the title correct, the body/tags in Persian script). These render as a jarring
  // foreign-script intrusion to an Arabic reader. Persian ک/ی map 1:1 to Arabic ك/ي;
  // گ has no Arabic letter, so map it to غ (the closest phonetic value already used
  // for the same hard-g sound elsewhere in this file's glossary, e.g. "تاغ" for "Tag").
  const persianNormalized = textShielded
    .replace(/ک/g, "ك")
    .replace(/ی/g, "ي")
    .replace(/گ/g, "غ")
    .replace(/چ/g, "تش")
    .replace(/پ/g, "ب")
    .replace(/ژ/g, "ج")
    .replace(/ڤ/g, "ف");

  const cleaned = persianNormalized
    // 1. Enforce English names for Promotions (no Arabic transliterations)
    .replace(arWord("(?:اتحاد\\s+)?(?:دبليو\\s*دبليو\\s*[إا]ي)"), "WWE")
    // WWF (the promotion's own name before its 2002 rename to WWE) comes up in
    // historical articles about that era and was never covered by this list —
    // it kept getting phonetically transliterated ("دبليو دبليو إف") instead of
    // staying in English like every other federation name here.
    .replace(arWord("(?:اتحاد\\s+)?(?:دبليو\\s*دبليو\\s*[إا]ف)"), "WWF")
    .replace(arWord("(?:اتحاد\\s+)?(?:[إا]يه\\s*[إا]ي\\s*دبليو)"), "AEW")
    .replace(arWord("(?:اتحاد\\s+)?(?:تي\\s*[إا]ن\\s*[إا]يه)"), "TNA")
    .replace(arWord("(?:اتحاد\\s+)?(?:[آا]ر\\s*[أا]وه\\s*[إا]تش)"), "ROH")
    .replace(arWord("(?:اتحاد\\s+)?(?:[إا]م\\s*[إا]ل\\s*دبليو)"), "MLW")
    .replace(arWord("(?:اتحاد\\s+)?(?:نيو\\s*جابان(?:\\s*برو\\s*ريسل(?:ينغ|نج))?)"), "NJPW")

    // 2. Enforce English names for Shows (no Arabic transliterations)
    .replace(arWord("(?:عرض\\s+)?(?:الرو|الراو)"), "عرض WWE RAW")
    .replace(arWord("(?:عرض\\s+)?(?:سماك\\s*داون|سماكداون)"), "عرض WWE SmackDown")
    .replace(arWord("(?:عرض\\s+)?(?:[إا]ن\\s*[إا]كس\\s*تي)"), "عرض WWE NXT")
    // Dynamite Kid is a wrestler, not the show: «AEW Dynamite كيد» went live (INCIDENTS #198)
    .replace(arWord("(?:ديناميت|داينمايت|داينامايت)\\s+كيد"), "داينامايت كيد")
    // Tim Dynamite is a wrestler too: «وتيم عرض AEW Dynamite» went live (ETU 6/12)
    .replace(new RegExp("تيم\\s+(?:ديناميت|داينمايت|داينامايت|دايناميت)" + arBoundR, "g"), "تيم داينامايت")
    .replace(new RegExp("(?<!تيم\\s+)" + arBoundL + "(?:عرض\\s+)?(?:ديناميت|داينمايت)" + arBoundR, "g"), "عرض AEW Dynamite")
    .replace(arWord("(?:عرض\\s+)?(?:كوليجن|كوليزن|كوليجين)"), "عرض AEW Collision")
    // Quinton «Rampage» Jackson is a nickname, not the show: «كوينتون «AEW Rampage» جاكسون» went live (INCIDENTS #739, #744)
    .replace(new RegExp("(?<!كوين(?:تون|تن)\\s*[«\"“‘']?\\s*)" + arBoundL + "(?:عرض\\s+)?(?:رامبيج|رامباج)(?!\\s*[»\"”’']?\\s*جاكسون)" + arBoundR, "g"), "عرض AEW Rampage")
    .replace(arWord("(?:عرض\\s+)?(?:[إا]مباكت)"), "عرض TNA iMPACT")
    .replace(/(?:Road\s+to|Road\s+To)\s+ديستركشن/gi, "Road To Destruction")
    .replace(/ديستركشن\s+in\s+Kobe/gi, "Destruction in Kobe")
    .replace(arWord("ديستركشن"), "Destruction")
    .replace(arWord("يستذكر"), "يتذكر")
    .replace(arWord("تستذكر"), "تتذكر")
    .replace(arWord("استذكار"), "تذكر")
    .replace(/(يتذكر|تتذكر)\s+لقائه(?![\\u0600-\\u06FF])/g, "$1 لقاءه")
    .replace(arWord("بإشهر"), "بإشهار")
    // "تگ" (Persian-script "Tag") loses its alef even after ک→ك normalization above
    // (گ has no Arabic letter and was mapped to غ, giving "تغ" — still missing the ا).
    .replace(arWord("تغ(?=\\s|$)"), "تاغ")

    // Fix double occurrences created by replacement (e.g. "عرض عرض" or "WWE WWE")
    // Only the whole word «عرض» (with a ب/و/ف/ل in front: «بعرض عرض AEW Redemption») —
    // «استعرض عرض TNA iMPACT» is a verb then the show and stays as written.
    .replace(/(?<![\u0621-\u064A])([وفبل]?)عرض(?:\s+عرض)+(?![\u0621-\u064A])/g, "$1عرض")
    .replace(/WWE\s+WWE/g, "WWE")
    .replace(/AEW\s+AEW/g, "AEW")
    .replace(/TNA\s+TNA/g, "TNA")

    // A team name given the "The X" treatment (per the team-name prompt rule
    // allowing e.g. "فريق The Demand") sometimes only gets its own name
    // transliterated to Arabic while the English article is left glued in
    // front of it — "فريق The نيو ليفل" instead of either "فريق The New Level"
    // (fully English) or "فريق نيو ليفل" (fully Arabic). Neither is readable;
    // dropping the orphaned "The" leaves the fully-Arabic form, which is how
    // these team names are written everywhere else on the site.
    .replace(/\bThe\s+(?=[؀-ۿ])/g, "")

    // Protect "Live" — always stays in English in show names (WWE NXT Live, WWE Live, etc.)
    // Note: \b word boundaries don't work between ASCII (NXT) and Arabic (الحي), so no \b here.
    // "المباشر"/"الحي" can appear with a trailing feminine ة (المباشرة/الحية) when the AI
    // makes the adjective agree with a feminine/plural noun like "عروض" — matching only the
    // masculine form left that ة orphaned after the substitution (produced "AEW Liveة" live).
    // The optional (?:ة)? consumes it as part of the match instead.
    .replace(/WWE\s+NXT\s+الحي(?:ة)?/g, "WWE NXT Live")
    .replace(/WWE\s+NXT\s+المباشر(?:ة)?/g, "WWE NXT Live")
    .replace(/NXT\s+الحي(?:ة)?/g, "NXT Live")
    .replace(/NXT\s+المباشر(?:ة)?/g, "NXT Live")
    .replace(/WWE\s+RAW\s+الحي(?:ة)?/g, "WWE RAW Live")
    .replace(/WWE\s+RAW\s+المباشر(?:ة)?/g, "WWE RAW Live")
    .replace(/WWE\s+الحي(?:ة)?/g, "WWE Live")
    .replace(/WWE\s+المباشر(?:ة)?(?!\s+على)/g, "WWE Live")
    .replace(/AEW\s+الحي(?:ة)?/g, "AEW Live")
    .replace(/AEW\s+المباشر(?:ة)?/g, "AEW Live")
    .replace(/TNA\s+الحي(?:ة)?/g, "TNA Live")
    .replace(/TNA\s+المباشر(?:ة)?/g, "TNA Live")
    .replace(/ROH\s+الحي(?:ة)?/g, "ROH Live")
    .replace(/ROH\s+المباشر(?:ة)?/g, "ROH Live")

    // 3. Strict show terminology (strictly replace 'حلقة' and 'مهرجان' with 'عرض' / 'عروض')
    .replace(arWord("مهرجانات"), "عروض")
    .replace(arWord("المهرجانات"), "العروض")
    .replace(arWord("بالمهرجانات"), "بالعروض")
    .replace(arWord("للمهرجانات"), "للعروض")
    .replace(arWord("مهرجان"), "عرض")
    .replace(arWord("المهرجان"), "العرض")
    .replace(arWord("بالمهرجان"), "بالعرض")
    .replace(arWord("للمهرجان"), "للعرض")
    // …and the forms with an attached pronoun, which the boundary-anchored rules above skip («لمهرجانها المرتقب»
    // reached the live site 27 times; جولة المراقبة 2026-10-27)
    .replace(arWord("مهرجانها"), "عرضها")
    .replace(arWord("مهرجانه"), "عرضه")
    .replace(arWord("مهرجانهم"), "عرضهم")
    .replace(arWord("مهرجاننا"), "عرضنا")
    // «حلقة عرض» is left to the next rule — «عرض $1» would make it «عرض عرض».
    .replace(new RegExp(arBoundL + "حلقة\\s+(NXT|RAW|SmackDown|Dynamite|Collision|IMPACT|WWE|AEW|TNA|ROH)\\b", "gi"), "عرض $1")
    .replace(/حلقات\s+عروض/g, "عروض")
    .replace(/حلقة\s+عرض/g, "عرض")
    .replace(arWord("(?:في|خلال|من|بـ?|عبر)\\s+حلقة\\s+([^\\s]+)"), "في عرض $1")
    .replace(arWord("حلقة\\s+(اليوم|الليلة|أمس|الأسبوع)"), "عرض $1")
    .replace(arWord("آخر\\s+حلقة"), "آخر عرض")
    .replace(arWord("أحدث\\s+حلقة"), "أحدث عرض")
    .replace(arWord("الحلقة\\s+(القادمة|الماضية|الأخيرة|الافتتاحية|الخاصة)"), "العرض $1")
    .replace(arWord("حلقات\\s+المصارعة"), "عروض المصارعة")
    .replace(arWord("حلقة\\s+(جديدة|تلفزيونية|استثنائية)"), "عرض $1")
    .replace(arWord("حلقات"), "عروض")
    .replace(arWord("الحلقات"), "العروض")
    .replace(arWord("حلقة\\s+"), "عرض ")
    // Only the whole word «عرض» (with a ب/و/ف/ل in front: «بعرض عرض AEW Redemption») —
    // «استعرض عرض TNA iMPACT» is a verb then the show and stays as written.
    .replace(/(?<![\u0621-\u064A])([وفبل]?)عرض(?:\s+عرض)+(?![\u0621-\u064A])/g, "$1عرض")

    // Doubled quote marks «««…»»» left when a quote is wrapped twice (INCIDENTS #1429)
    .replace(/««([^«»]*(?:«[^«»]*»[^«»]*)*)»»/g, "«$1»")

    // 4. Total Scrub of Fightful & foreign journalist branding to keep all news 100% clean and neutral
    // He is the other side of a feud, not a report — «يرد بعنف على تقارير صحفية مطلعة» (INCIDENTS #1429)
    .replace(/(?<![\u0621-\u064A])(على|ضد|يهاجم|هاجم|ينتقد|انتقد|يرد على|رد على)\s+(?:الصحفي\s+)?(?:Sean\s*Ross\s*Sapp|شون\s*روس\s*ساب)/gi, "$1 صحفي")
    .replace(/Sean\s*Ross\s*Sapp/gi, "تقارير صحفية مطلعة")
    .replace(/Sean\s*Ross/gi, "تقارير صحفية")
    .replace(arWord("شون\\s*روس\\s*ساب"), "تقارير صحفية مطلعة")
    .replace(arWord("شون\\s*روس"), "تقارير صحفية")
    .replace(/Fightful\s*Select/gi, "تقارير صحفية")
    // The name was scrubbed but the job word before it stayed — «مع الصحفي تقارير صحفية مطلعة» (INCIDENTS #498)
    .replace(/(?:الصحفي|الصحفية|المراسل|المراسلة|الكاتب|المحلل)\s+(تقارير\s+صحفية)/g, "$1")
    .replace(/موقع\s*\*?Fightful\*?/gi, "تقارير صحفية")
    .replace(/شبكة\s*\*?Fightful\*?/gi, "تقارير صحفية")
    .replace(/منصة\s*\*?Fightful\*?/gi, "تقارير صحفية")
    .replace(/تقرير\s*\*?Fightful\*?/gi, "تقارير صحفية")
    .replace(arWord("فايت\\s*فول"), "التقارير الصحفية")
    .replace(arWord("فايتفول"), "التقارير الصحفية")
    .replace(/\*?Fightful\*?/gi, "التقارير الصحفية")
    // The surname survived the scrub and the outlet came back twice in one sentence —
    // «أكد تقارير صحفية الساب خلال بث مباشر عبر تقارير صحفية أن…» (INCIDENTS #1445)
    .replace(/تقارير\s+صحفية(?:\s+مطلعة)?\s+(?:ال)?سا+ب(?![\u0621-\u064A])/g, "تقارير صحفية مطلعة")
    .replace(/(تقارير\s+صحفية[^.!؟\n]*?)\s+(?:عبر|من\s+خلال|على)\s+(?:ال)?تقارير\s+(?:ال)?صحفية(?:\s+مطلعة)?/g, "$1")
    .replace(/(?<![\u0621-\u064A])(و?)(أكد|كشف|ذكر|أوضح|أشار|نقل|أفاد)\s+((?:ال)?تقارير\s+(?:ال)?صحفية)/g, "$1$2ت $3")

    // 4.1 Strict purge of "مصادرنا الخاصة" / "مصادرنا" claim (as instructed by user)
    .replace(/(?:و\s*)?(?:أفادت|افادت|أكدت|اكدت|كشفت|أوضحت|اوضحت|ذكرت|علمت)\s+(?:مصادرنا\s+الخاص[ةه]|مصادرنا)(?:\s+(?:في|لدى|لموقع)?\s*(?:موقع\s+)?عرب\s*راسلنج)?\s+(?:بأن|بان|أن|ان)?\s*/gi, "كشفت تقارير صحفية أن ")
    .replace(/(?:مصادرنا\s+الخاص[ةه]|مصادرنا)/gi, "التقارير الصحفية")
    .replace(/(?:في|لدى|لموقع)\s+موقع\s+عرب\s*راسلنج/gi, "")

    // 5. Enforce Arabic names for Wrestlers (convert English wrestler names, abbreviations and acronyms to standard Arabic)
    // 5.1 Initials & Acronyms
    .replace(/\bAJ\s*Lee\b/gi, "إيه جيه لي")
    .replace(/AJ\s*Lee/gi, "إيه جيه لي")
    .replace(arWord("(?:اي|إي|أى|أي|ايه|إيه)\\s*لي"), "إيه جيه لي")
    .replace(arWord("(?:اي|إي|أى|أي|ايه|إيه)\\s*(?:جاي|جي|جيه)\\s*لي"), "إيه جيه لي")
    .replace(/\bAJ\s*Styles\b/gi, "إيه جيه ستايلز")
    .replace(/AJ\s*Styles/gi, "إيه جيه ستايلز")
    .replace(arWord("(?:اي|إي|أى|أي|ايه|إيه)\\s*ستايلز"), "إيه جيه ستايلز")
    .replace(arWord("(?:اي|إي|أى|أي|ايه|إيه)\\s*(?:جاي|جي|جيه)\\s*ستايلز"), "إيه جيه ستايلز")
    .replace(/\bCJ\s*Perry\b/gi, "سي جيه بيري")
    .replace(arWord("سي\\s*(?:جاي|جي|جيه)\\s*بيري"), "سي جيه بيري")
    .replace(/\bJD\s*McDonagh\b/gi, "جيه دي ماكدونا")
    .replace(arWord("(?:جاي|جي|جيه)\\s*دي\\s*ماكدونا"), "جيه دي ماكدونا")
    .replace(/\bR-Truth\b/gi, "ار تروث")
    .replace(arWord("[آا]?ر\\s*[-ـ]?\\s*تروث"), "ار تروث")
    .replace(/\bCM\s*Punk\b/gi, "سي ام بانك")
    .replace(arWord("سي\\s*[إا]?م\\s*ب[ان]ك"), "سي ام بانك")
    .replace(/\bLA\s*Knight\b/gi, "ال ايه نايت")
    .replace(arWord("[إا]?ل\\s*[إا]?يه\\s*نايت"), "ال ايه نايت")
    .replace(/\bMJF\b/g, "ام جيه اف")
    .replace(arWord("[إا]?م\\s*(?:جاي|جي|جيه)\\s*[إا]?ف"), "ام جيه اف")
    .replace(/\bFTR\b/g, "اف تي ار")
    .replace(arWord("[إا]?ف\\s*تي\\s*[آا]?ر"), "اف تي ار")
    .replace(/\bMVP\b/g, "ام في بي")
    .replace(arWord("[إا]?م\\s*في\\s*بي"), "ام في بي")
    .replace(/\bRVD\b/g, "ار في دي")
    .replace(arWord("[آا]?ر\\s*في\\s*دي"), "ار في دي")
    .replace(/\bJBL\b/g, "جيه بي إل")
    .replace(arWord("(?:جاي|جي|جيه)\\s*بي\\s*[إا]?ل"), "جيه بي إل")
    .replace(/\bPCO\b/g, "بي سي أو")
    .replace(arWord("بي\\s*سي\\s*[أاو]و?"), "بي سي أو")

    // 5.2 Women's Division & Terminology
    .replace(arWord("قسم\\s+النساء"), "قسم السيدات")
    .replace(arWord("مصارعة\\s+النساء"), "مصارعة السيدات")
    .replace(arWord("بطولة\\s+النساء"), "بطولة السيدات")
    .replace(arWord("روستر\\s+النساء"), "قسم السيدات")
    .replace(arWord("فئة\\s+النساء"), "قسم السيدات")
    .replace(arWord("المصارعة\\s+النسائية"), "مصارعة السيدات")
    .replace(arWord("قسم\\s+المصارعة\\s+النسائية"), "قسم السيدات")
    .replace(arWord("المصارعات\\s+النساء"), "مصارعات قسم السيدات")
    .replace(arWord("مصارعات\\s+النساء"), "مصارعات قسم السيدات")

    // 5.2.1 Roster & Free Agency terminology
    .replace(/\bFree\s+Agent\b/gi, "مصارع حر")
    .replace(/\bFree\s+Agents\b/gi, "مصارعون أحرار")
    .replace(/\bfrom\s+Free\s+Agency\b/gi, "من كونه مصارعاً حراً")
    .replace(/\bFree\s+Agency\b/gi, "المصارعة الحرة بدون عقد")
    .replace(/\bRoster\b/gi, "القائمة")
    .replace(arWord("الوكالة\\s+الحرة"), "المصارع الحر")
    .replace(arWord("روستر"), "قائمة")

    // 5.3 Active & Legendary Wrestlers (English to Arabic + Arabic Auto-Correction)
    .replace(/\bSeth\s+"?Freakin"?\s+Rollins\b/gi, "سيث رولينز")
    .replace(/\bSeth\s*Rollins\b/gi, "سيث رولينز")
    .replace(arWord("ستيف\\s+رولين?ز"), "سيث رولينز")
    .replace(arWord("سيث\\s+رولنز"), "سيث رولينز")
    .replace(/\bDean\s*Malenko\b/gi, "دين مالينكو")
    .replace(/\bOrange\s*Cassidy\b/gi, "أورانج كاسيدي")
    .replace(arWord("اورانج\\s+كاسيدي"), "أورانج كاسيدي")
    .replace(/\bJay\s*Lethal\b/gi, "جاي ليثال")
    .replace(arWord("جاي\\s+ليثل"), "جاي ليثال")
    .replace(/\bAndrade\s+(?:El\s+Idolo)?\b/gi, "أندرادي إل إيدولو")
    .replace(/\bAndrade\b/gi, "أندرادي")
    .replace(arWord("(?:انقرادي|أنقرادي)\\s*(?:ال|إل)?\\s*(?:إيدولو|ايدولو)?"), "أندرادي إل إيدولو")
    .replace(arWord("(?:انقرادي|أنقرادي)"), "أندرادي")
    .replace(/\bEl\s*Grande\s*Americano\b/gi, "إل غراندي أمريكانو")
    .replace(arWord("(?:ال[أإا]?مرك?نو\\s*الكبير|ال[أإا]?مريكانو\\s*الكبير|الجراندي\\s*امريكانو|إل\\s*جراندي\\s*أمريكانو|الغراندي\\s*امريكانو)"), "إل غراندي أمريكانو")
    .replace(/\bEl\s*Idolo\b/gi, "إل إيدولو")
    .replace(/\bEl\s*Phantasmo\b/gi, "إل فانتازمو")
    .replace(/\bEl\s*Desperado\b/gi, "إل ديسبيرادو")
    .replace(/\bEl\s*Hijo\s*del\s*Vikingo\b/gi, "إل هيخو ديل فيكينغو")
    .replace(/\bEl\s*Cuatrero\b/gi, "إل كواتريرو")
    .replace(/\bEl\s*Fiscal\b/gi, "إل فيسكال")
    .replace(/\bMistico\b/gi, "ميستيكو")
    .replace(/\bPentag[oó]n(?:\s*Jr\.?)?\b/gi, "بينتاغون جونيور")
    .replace(/\bPenta(?:\s*El\s*Zero\s*M)?\b/gi, "بينتا")
    .replace(/\bRey\s*Fenix\b/gi, "ري فينيكس")
    .replace(/\bRob\s*Van\s*Dam\b/gi, "روب فان دام")
    .replace(/\bRey\s*Mysterio\b/gi, "ري ميستيريو")
    .replace(arWord("ري\\s+مستريو"), "ري ميستيريو")
    .replace(arWord("راي\\s+ميستيريو"), "ري ميستيريو")
    .replace(arWord("راي\\s+مستريو"), "ري ميستيريو")
    .replace(/\bDominik\s*Mysterio\b/gi, "دومينيك ميستيريو")
    .replace(arWord("دومينيك\\s+مستريو"), "دومينيك ميستيريو")
    .replace(/\bLiv\s*Morgan\b/gi, "ليف مورغان")
    .replace(arWord("ليف\\s+مورجان"), "ليف مورغان")
    .replace(/\bBrian\s*Cage\b/gi, "برايان كيج")
    .replace(/\bTessa\s*Blanchard\b/gi, "تيسا بلانشارد")
    .replace(/\bStephanie\s*Vaquer\b/gi, "ستيفاني فاكير")
    .replace(arWord("ستيفاني\\s+بايكر"), "ستيفاني فاكير")
    .replace(arWord("ماني\\s+إن\\s+دي\\s+زي"), "موني إن ذا بانك")
    .replace(arWord("ماني\\s+إن\\s+دي"), "موني إن ذا بانك")
    .replace(arWord("موني\\s+إن\\s+دي\\s+بانك"), "موني إن ذا بانك")
    .replace(arWord("موني\\s+ان\\s+دي\\s+بانك"), "موني إن ذا بانك")
    .replace(arWord("ماني\\s+إن\\s+دي\\s+بانك"), "موني إن ذا بانك")
    .replace(arWord("ماني\\s+ان\\s+دي\\s+بانك"), "موني إن ذا بانك")
    .replace(arWord("موني\\s+إن\\s+دي"), "موني إن ذا بانك")
    .replace(arWord("ماني\\s+إن\\s+ذا\\s+بانك"), "موني إن ذا بانك")
    .replace(arWord("موني\\s+ان\\s+ذا\\s+بانك"), "موني إن ذا بانك")
    .replace(arWord("ماني\\s+ان\\s+ذا\\s+بانك"), "موني إن ذا بانك")
    .replace(/\bMITB\b/g, "موني إن ذا بانك")
    .replace(/\bMoney\s+In\s+The\s+Bank\b/gi, "موني إن ذا بانك")
    .replace(/\bTorn\s*Meniscus\b/gi, "تمزق في الغضروف الهلالي")
    .replace(/\bMeniscus\b/gi, "الغضروف الهلالي")
    .replace(/\bDaniel\s*Garcia\b/gi, "دانيال غارسيا")
    .replace(/\bWill\s*Ospreay\b/gi, "ويل أوسبري")
    .replace(arWord("ويل\\s+اوسبري"), "ويل أوسبري")
    .replace(/\bKenny\s*Omega\b/gi, "كيني أوميغا")
    .replace(arWord("كيني\\s+اوميغا"), "كيني أوميغا")
    .replace(/\bCody\s*Rhodes\b/gi, "كودي رودز")
    .replace(/\bRoman\s*Reigns\b/gi, "رومان رينز")
    .replace(/\bJohn\s*Cena\b/gi, "جون سينا")
    .replace(/\bDrew\s*McIntyre\b/gi, "درو ماكنتاير")
    .replace(arWord("درو\\s+ماكنتير"), "درو ماكنتاير")
    .replace(/\bGunther\b/gi, "غونتر")
    .replace(arWord("جونثر"), "غونتر")
    .replace(/\bRandy\s*Orton\b/gi, "راندي اورتون")
    .replace(/\bDamian\s*Priest\b/gi, "داميان بريست")
    .replace(/\bSami\s*Zayn\b/gi, "سامي زين")
    .replace(/\bKevin\s*Owens\b/gi, "كيفين أوينز")
    .replace(arWord("كيفن\\s+اوينز"), "كيفين أوينز")
    .replace(/\bBecky\s*Lynch\b/gi, "بيكي لينش")
    .replace(/\bRhea\s*Ripley\b/gi, "ريا ريبلي")
    .replace(/\bCharlotte\s*Flair\b/gi, "شارلوت فلير")
    .replace(/\bMercedes\s*Mon[eé]\b/gi, "مرسيدس موني")
    .replace(arWord("مرسيدس\\s+مونيه"), "مرسيدس موني")
    .replace(/\bKazuchika\s*Okada\b/gi, "كازوتشيكا اوكادا")
    .replace(/\bBryan\s*Danielson\b/gi, "برايان دانيلسون")
    .replace(/\bHangman\s*(?:Adam\s*)?Page\b/gi, "هانغمان بيج")
    .replace(/\bSwerve\s*Strickland\b/gi, "سويرف ستريكلاند")
    .replace(/\bSwerve\b/gi, "سويرف")
    .replace(/(?<![\u0600-\u06FF])(?:و)?(?:سويرف|سوير|سوري|سوورف)\s*(?:ستريكلاند|ستركلند|ستريكلند|ستريكلاند)(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وسويرف ستريكلاند" : "سويرف ستريكلاند")
    .replace(/(?<![\u0600-\u06FF])(?:و)?سويرف\s+ستركلند(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وسويرف ستريكلاند" : "سويرف ستريكلاند")
    .replace(/(?<![\u0600-\u06FF])(?:و)?سوير\s+ستريكلاند(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وسويرف ستريكلاند" : "سويرف ستريكلاند")
    .replace(/(?<![\u0600-\u06FF])(?:و)?سوير\s+ستركلند(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وسويرف ستريكلاند" : "سويرف ستريكلاند")
    .replace(/(?<![\u0600-\u06FF])(?:و)?سوري\s+ستركلند(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وسويرف ستريكلاند" : "سويرف ستريكلاند")
    .replace(/(?<![\u0600-\u06FF])(?:و)?سوري\s+ستريكلاند(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وسويرف ستريكلاند" : "سويرف ستريكلاند")
    .replace(/(?<![\u0600-\u06FF])(?:و)?ستركلند(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وستريكلاند" : "ستريكلاند")
    .replace(/(?<![\u0600-\u06FF])(?:و)?سوير\s+(?=(?:أثينا|جاك|موكسلي|كوفي|أوسبري|أوميغا|هانغمان|دانيلسون|كوبلاند|خان|في|ضد|أمام|يحقق|يسجل|يتحدث|يكشف|يؤكد|يدافع|يخوض|يفوز))/g, (m) => m.startsWith("و") ? "وسويرف " : "سويرف ")
    .replace(/\bDark\s*Silueta\b/gi, "دارك سيلويتا")
    .replace(arWord("(?:اركت|أركت|دارك)\\s*(?:سيليوتا|سيلويتا)"), "دارك سيلويتا")
    .replace(/\bDarby\s*Allin\b/gi, "داربي ألين")
    .replace(arWord("داربي\\s+الين"), "داربي ألين")
    .replace(/\bMatt\s*Riddle\b/gi, "مات ريدل")
    .replace(/\bOmos\b/gi, "اوموس")
    .replace(/\bDanhausen\b/gi, "دانهاوسن")
    .replace(/\bBlake\s*Monroe\b/gi, "بليك مونرو")
    .replace(/\bGiulia\b/gi, "جوليا")
    .replace(/\bTrick\s*Williams\b/gi, "تريك ويليامز")
    .replace(/\bLil\s*Yachty\b/gi, "ليل ياتي")
    .replace(arWord("(?:ليلت|ليل)\\s*(?:ياشتي|ياشتى|ياختي|ياتشي|ياكيتي)"), "ليل ياتي")
    .replace(arWord("ياشتي"), "ياتي")
    .replace(arWord("ليلت\\s+ياتي"), "ليل ياتي")
    .replace(arWord("(?:سبيشل\\s*بول\\s*هيمن|سبيشال\\s*بول\\s*هيمن|بول\\s*هيمن)"), "بول هيمان")
    .replace(/\bLogan\s*Paul\b/gi, "لوغان بول")
    .replace(/(?<![\u0600-\u06FF])(?:لغان|لوجن|لوجان)\s*بول(?![\u0600-\u06FF])/g, "لوغان بول")
    .replace(/(?<![\u0600-\u06FF])لغان\s*بول(?![\u0600-\u06FF])/g, "لوغان بول")
    .replace(/\bGrayson\s*Waller\b/gi, "غرايسون والر")
    .replace(/\bBaron\s*Corbin\b/gi, "بارون كوربين")
    .replace(/\bSolo\s*Sikoa\b/gi, "سولو سيكوا")
    .replace(/\bJacob\s*Fatu\b/gi, "جاكوب فاتو")
    .replace(/\bZilla\s*Fatu\b/gi, "زيلا فاتو")
    .replace(/\bTama\s*Tonga\b/gi, "تاما تونغا")
    .replace(/\bTanga\s*Loa\b/gi, "تانغا لوا")
    .replace(/\bHikuleo\b/gi, "هيكوليو")
    .replace(/\bJey\s*Uso\b/gi, "جاي أوسو")
    .replace(arWord("جاي\\s+اوسو"), "جاي أوسو")
    .replace(/\bJimmy\s*Uso\b/gi, "جيمي أوسو")
    .replace(arWord("جيمي\\s+اوسو"), "جيمي أوسو")
    .replace(/\bFinn\s*B[aá]lor\b/gi, "فين بالور")
    .replace(/\bBron\s*Breakker\b/gi, "برون بريكر")
    .replace(/\bBraun\s*Strowman\b/gi, "برون سترومان")
    .replace(/\bRoxanne\s*Perez\b/gi, "روكسان بيريز")
    .replace(/\bTiffany\s*Stratton\b/gi, "تيفاني ستراتون")
    .replace(/\bJade\s*Cargill\b/gi, "جايد كارجيل")
    .replace(/\bBianca\s*Belair\b/gi, "بيانكا بيلير")
    .replace(/\bIyo\s*Sky\b/gi, "إيو سكاي")
    .replace(arWord("ايو\\s+سكاي"), "إيو سكاي")
    .replace(/\bKairi\s*Sane\b/gi, "كايري سين")
    .replace(/\bAsuka\b/gi, "أسكا")
    .replace(arWord("اسكا"), "أسكا")
    .replace(/\bBrock\s*Lesnar\b/gi, "بروك ليسنر")
    .replace(arWord("بروك\\s+لازنر"), "بروك ليسنر")
    .replace(/\b(?:The\s*)?Undertaker\b/gi, "أندرتيكر")
    .replace(arWord("اندرتيكر"), "أندرتيكر")
    .replace(/\bTriple\s*H\b/gi, "تريبل إتش")
    .replace(arWord("تربل\\s+اتش"), "تريبل إتش")
    .replace(/\bShawn\s*Michaels\b/gi, "شون مايكلز")
    .replace(/\b(?:Stone\s*Cold\s*)?Steve\s*Austin\b/gi, "ستيف أوستن")
    .replace(/\bThe\s*Rock\b/gi, "ذا روك")
    .replace(/\bDwayne\s*Johnson\b/gi, "دواين جونسون")
    .replace(/\bHulk\s*Hogan\b/gi, "هولك هوغان")
    .replace(/\bBret\s*Hart\b/gi, "بريت هارت")
    .replace(/\bMick\s*Foley\b/gi, "ميك فولي")
    .replace(/\bVince\s*McMahon\b/gi, "فينس مكمان")
    .replace(/\bShane\s*McMahon\b/gi, "شين مكمان")
    .replace(/\bStephanie\s*McMahon\b/gi, "ستيفاني مكمان")
    .replace(/\bTony\s*Khan\b/gi, "توني خان")
    .replace(/\bNick\s*Khan\b/gi, "نيك خان")
    .replace(/\bPaul\s*Heyman\b/gi, "بول هيمان")
    .replace(/\bShinsuke\s*Nakamura\b/gi, "شينسكي ناكامورا")
    .replace(/\bSheamus\b/gi, "شيموس")
    .replace(/\bCesaro\b/gi, "سيزارو")
    .replace(/\bChad\s*Gable\b/gi, "تشاد غيبل")
    .replace(/\bOtis\b/gi, "أوتيس")
    .replace(/\bSantos\s*Escobar\b/gi, "سانتوس إسكوبار")
    .replace(/\bDragon\s*Lee\b/gi, "دراغون لي")
    .replace(/\bBobby\s*Lashley\b/gi, "بوبي لاشلي")
    .replace(/\bShelton\s*Benjamin\b/gi, "شيلتون بنجامين")
    .replace(/\bCedric\s*Alexander\b/gi, "سيدريك ألكسندر")
    .replace(/\bMustafa\s*Ali\b/gi, "مصطفى علي")
    .replace(/\bKeith\s*Lee\b/gi, "كيث لي")
    .replace(/\bSamoa\s*Joe\b/gi, "ساموا جو")
    .replace(/\bWardlow\b/gi, "واردلو")
    .replace(/\bPowerhouse\s*Hobbs\b/gi, "باورهاوس هوبز")
    .replace(/\bHook\b/g, "هوك")
    .replace(/\bRicky\s*Starks\b/gi, "ريكي ستاركس")
    .replace(/\bJay\s*White\b/gi, "جاي وايت")
    .replace(/\bBritt\s*Baker\b/gi, "بريت بيكر")
    .replace(/\bJamie\s*Hayter\b/gi, "جيمي هايتر")
    .replace(/\bKris\s*Statlander\b/gi, "كريس ستاتلاندر")
    .replace(/\bWillow\s*Nightingale\b/gi, "ويلو نايتينغيل")
    .replace(/\bToni\s*Storm\b/gi, "توني ستورم")
    .replace(/\bMariah\s*May\b/gi, "ماريا ماي")
    .replace(/\bSaraya\b/gi, "سارايا")
    .replace(/\bPaige\b/gi, "بايج")
    .replace(arWord("(?:بايد|بيد)"), "بايج")
    .replace(/(?<!هانغمان\s|إيثان\s|آدم\s)(?<![\u0600-\u06FF])(?:بيج|بيدج)(?![\u0600-\u06FF])/g, "بايج")
    // Rush/Lio Rush — الأمريكي ليو راش، المكسيكي روش
    // نحمي "Lio Rush / ليو راش" بـ placeholder أولاً عشان replace Rush لا يأثر عليهم
    .replace(/\bLio\s*Rush\b/gi, "__LIO_RUSH__")
    .replace(arWord("ليو\\s*راش"), "__LIO_RUSH__")
    .replace(arWord("ليو\\s*روش"), "__LIO_RUSH__")   // autocorrect للغلط
    .replace(/\bRush\b/gi, "روش")                    // Rush المكسيكي → روش
    .replace(arWord("راش"), "روش")                   // راش → روش
    .replace(/__LIO_RUSH__/g, "ليو راش")             // استرجاع ليو راش الصح
    .replace(/\bThunder\s*Rosa\b/gi, "ثاندر روزا")
    .replace(/\bBayley\b/gi, "بايلي")
    .replace(/\bNaomi\b/gi, "ناومي")
    .replace(/\bNia\s*Jax\b/gi, "نيا جاكس")
    .replace(/\bChelsea\s*Green\b/gi, "تشيلسي غرين")
    .replace(/\bPiper\s*Niven\b/gi, "بايبر نيفين")
    .replace(/\bLyra\s*Valkyria\b/gi, "لايرا فالكيريا")
    .replace(/\bZoey\s*Stark\b/gi, "زوي ستارك")
    .replace(/\bShayna\s*Baszler\b/gi, "شاينا بازلر")
    .replace(/\bSonya\s*Deville\b/gi, "سونيا ديفيل")
    .replace(/\b(?:Natalya|Nattie|Natty)\b/gi, "ناتاليا")
    .replace(/\bRaquel\s*Rodriguez\b/gi, "راكيل رودريغيز")
    .replace(/\bDakota\s*Kai\b/gi, "داكوتا كاي")
    .replace(/\bCandice\s*LeRae\b/gi, "كانديس ليراي")
    .replace(/\bIndi\s*Hartwell\b/gi, "إندي هارتويل")
    .replace(/\bMichin\b/gi, "ميتشين")
    .replace(/\bEthan\s*Page\b/gi, "إيثان بيج")
    .replace(/\bWes\s*Lee\b/gi, "ويس لي")
    .replace(/\bJe'?Von\s*Evans\b/gi, "جيفون إيفانز")
    .replace(/\bOba\s*Femi\b/gi, "أوبا فيمي")
    .replace(/\bNathan\s*Frazer\b/gi, "ناثان فريزر")
    .replace(/\bAxiom\b/gi, "أكسيوم")
    .replace(/\bMoose\b/gi, "موس")
    .replace(/\bNic\s*Nemeth\b/gi, "نيك نيميث")
    .replace(/\bJosh\s*Alexander\b/gi, "جوش ألكسندر")
    .replace(/\bSteve\s*Maclin\b/gi, "ستيف ماكلين")
    .replace(/\bEddie\s*Edwards\b/gi, "إدي إدواردز")
    .replace(/\bJoe\s*Hendry\b/gi, "جو هندري")
    .replace(/\bFrankie\s*Kazarian\b/gi, "فرانكي كازاريان")
    .replace(/\bMatt\s*Cardona\b/gi, "مات كاردونا")
    .replace(/\bJordynne\s*Grace\b/gi, "جوردين غريس")
    .replace(/\bMasha\s*Slamovich\b/gi, "ماشا سلاموفيتش")
    .replace(/\bAsh\s*By\s*Elegance\b/gi, "آش باي إليغانس")
    .replace(/\bGisele\s*Shaw\b/gi, "جيزيل شو")
    .replace(/\bJon\s*Moxley\b/gi, "جون موكسلي")
    .replace(/\bChris\s*Jericho\b/gi, "كريس جيريكو")
    .replace(/\bAdam\s*Copeland\b/gi, "آدم كوبلاند")
    .replace(arWord("(?:[أإا]دم|ادم)\\s*(?:كوبلاند|كوبلند)"), "آدم كوبلاند")
    .replace(arWord("كوبلند"), "كوبلاند")
    .replace(/\bAdam\s*Cole\b/gi, "آدم كول")
    .replace(/\bClaudio\s*Castagnoli\b/gi, "كلاوديو كاستاليولي")
    .replace(/\bMalakai\s*Black\b/gi, "مالاكاي بلاك")
    .replace(/\bBuddy\s*Matthews\b/gi, "بادي ماثيوز")
    .replace(/\bBrody\s*King\b/gi, "برودي كينغ")
    .replace(/\bBandido\b/gi, "بانديدو")
    .replace(/\bRicochet\b/gi, "ريكوشيه")
    .replace(/\bRohit\s*Raju\b/gi, "روهيت راجو")
    .replace(/\bTony\s*Schiavone\b/gi, "توني شيفاني")
    .replace(/(?<![\u0600-\u06FF])(?:و)?(?:توني\s*)?(?:كيفاني|سكيافوني|شيافوني)(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وتوني شيفاني" : (m.includes("توني") ? "توني شيفاني" : "شيفاني"))
    .replace(/\bDeonna\s*Purrazzo\b/gi, "ديونا بورازو")
    .replace(/(?<![\u0600-\u06FF])(?:و)?(?:ديونا\s*)?(?:بوراكزو|بوراتزو)(?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وديونا بورازو" : (m.includes("ديونا") ? "ديونا بورازو" : "بورازو"))
    .replace(/\bSteven\s*Borden\b/gi, "ستيفن بوردن")
    .replace(/\bGarrett\s*Borden\b/gi, "غاريت بوردن")
    .replace(/\bSting\b/gi, "ستينغ")
    .replace(/\bKenny\s*Omega\b/gi, "كيني أوميغا")
    .replace(/(?<![\u0600-\u06FF])(?:و)?كيني\s*أ?وميد[اى](?![\u0600-\u06FF])/g, (m) => m.startsWith("و") ? "وكيني أوميغا" : "كيني أوميغا")
    .replace(arWord("أوميدا"), "أوميغا")
    .replace(arWord("اوميدا"), "أوميغا")
    .replace(/\bGiulia'?s?\b/gi, "جوليا")
    .replace(arWord("جيليا"), "جوليا")
    .replace(arWord("جولياس"), "جوليا")
    .replace(/\b(?:Speedball\s+)?Mike\s+Bailey\b/gi, "سبيدبول مايك بيلي")
    .replace(arWord("سبيدبال"), "سبيدبول")
    .replace(arWord("مايك\\s+بايلي"), "مايك بيلي")
    .replace(/\bBaron\s*Corbin\b/gi, "بارون كوربين")
    .replace(arWord("بارون\\s+كوربن"), "بارون كوربين")
    .replace(/\bTyler,\s*The\s*Creator\b/gi, "تايلر ذا كرييتور")
    .replace(/\bTyler\s+The\s+Creator\b/gi, "تايلر ذا كرييتور")
    .replace(arWord("مباراة\\s+السلال"), "نزال السلالم")
    .replace(arWord("مواجهة\\s+السلال"), "نزال السلالم")
    .replace(arWord("مباراة\\s+السلم"), "نزال السلالم")
    .replace(arWord("فيلم\\s+حركة\\s+حي"), "أفلام الأكشن")
    .replace(arWord("أفلام\\s+حركة\\s+حية"), "أفلام الأكشن")
    .replace(arWord("المرتفقات"), "المحطات")
    .replace(/---\s*لا\s*تنسى\s*الفاصل[^\n-]*---/gi, "---")
    .replace(/لا\s*تنسى\s*الفاصل\s*بين\s*الأسطر/gi, "")

    // 6. Simplify archaic words and dual forms into modern, reader-friendly Arabic
    .replace(arWord("(?:نجلا|نجلي|ابنا|ابني)\\s+الأسطورة"), "أبناء الأسطورة")
    .replace(arWord("(?:نجلا|نجلي|ابنا|ابني)\\s+ستينغ"), "أبناء ستينغ")
    .replace(arWord("(?:نجلا|نجلي)"), "أبناء")
    .replace(arWord("ابنا\\s+(ال[^\\s]+|[A-Z][a-z]+|ستينغ)"), "أبناء $1")
    .replace(arWord("ابني\\s+(ال[^\\s]+|[A-Z][a-z]+|ستينغ)"), "أبناء $1")

    // 7. Mandatory federation prefix for show names (e.g. MLP Northern Rising).
    // Real bug: the old version only matched an optional "عرض" prefix directly
    // before "Northern Rising", never consuming an existing "MLP" — so on text
    // that was ALREADY correctly "عرض MLP Northern Rising", it left the existing
    // "MLP" untouched and prepended another full "عرض MLP", and running the
    // function again on its own output kept compounding that indefinitely
    // (observed live: 4 "عرض MLP" copies stacked in front of one "Northern
    // Rising"). The optional "عرض/عروض/مهرجان" AND optional "MLP" must both be
    // part of the SAME match so any existing prefix is consumed and replaced
    // wholesale, not left in place for a later pass to duplicate.
    // A leading \b before the Arabic alternation doesn't work as intended —
    // JS's default \w class doesn't include Arabic letters, so \b behaves
    // unpredictably right before/after Arabic text (this silently broke the
    // optional-عرض match entirely, which was the second half of this bug).
    // Anchoring \b right before "Northern" (plain ASCII) instead is reliable.
    .replace(/(?:(?:عرض|عروض|مهرجان)\s+)?(?:MLP\s+)?\bNorthern\s+Rising\b/gi, "عرض MLP Northern Rising")

    // 8. Enforce Arabic names for Tag Teams & Factions (teams and factions must be strictly in Arabic)
    .replace(/\bThe\s*Wagner\s+Brothers\b/gi, "الإخوة فاغنر")
    .replace(/\bTheWagner\s+Brothers\b/gi, "الإخوة فاغنر")
    .replace(/\bWagner\s+Brothers\b/gi, "الإخوة فاغنر")
    .replace(/\bDr\.?\s*Wagner\s+Jr\.?\b/gi, "دكتور فاغنر جونيور")
    .replace(/\bWar\s+Raiders\b/gi, "وار رايدرز")
    .replace(/\bThe\s+Judgment\s+Day\b/gi, "ذا جادجمنت داي")
    .replace(/\bJudgment\s+Day\b/gi, "ذا جادجمنت داي")
    .replace(/\bThe\s+Bloodline\b/gi, "ذا بلودلاين")
    .replace(/\bBloodline\b/gi, "ذا بلودلاين")
    .replace(/\bThe\s+New\s+Day\b/gi, "ذا نيو داي")
    .replace(/\bNew\s+Day\b/gi, "ذا نيو داي")
    .replace(/\bThe\s+Wyatt\s+Sicks\b/gi, "عائلة وايت 6")
    .replace(/\bWyatt\s+Sicks\b/gi, "عائلة وايت 6")
    .replace(/\bDamage\s+CTRL\b/gi, "داميج كترول")
    .replace(/\bImperium\b/gi, "إمبريوم")
    .replace(/\bThe\s+Lethal\s+Twist\b/gi, "ليثال تويست")
    .replace(/\bLethal\s+Twist\b/gi, "ليثال تويست")
    .replace(/\bThe\s+Outrunners\b/gi, "ذا أوت رانرز")
    .replace(/\bOutrunners\b/gi, "ذا أوت رانرز")
    .replace(/\bBang\s+Bang\s+Gang\b/gi, "بانغ بانغ غانغ")
    .replace(/\bThe\s+Conglomeration\b/gi, "كونغلوميريشن")
    .replace(/\bThe\s+Demand\b/gi, "ذا ديماند")
    .replace(arWord("ذا\\s*د[ي]+ماند"), "ذا ديماند")
    .replace(/\bNew\s+Level\b/gi, "نيو ليفل")
    .replace(arWord("نيوليف(?:ل)?"), "نيو ليفل")
    .replace(/\bBlackpool\s+Combat\s+Club\b/gi, "بلاكبول كومبات كلوب")
    .replace(/\bDeath\s+Triangle\b/gi, "ديث ترايانغل")
    .replace(/\bHouse\s+of\s+Black\b/gi, "هاوس أوف بلاك")
    .replace(/\bGrizzled\s+Young\s+Veterans\b/gi, "غريزلد يونغ فيترانز")
    .replace(/\bMotor\s+City\s+Machine\s+Guns\b/gi, "موتور سيتي ماشين غانز")
    .replace(/\bPerros\s+Del\s+Mal\b/gi, "بيروس ديل مال")

    // Preserve promotion names in English as requested
    .replace(/\bRising\s+Stars\s+of\s+Women['’]?s\s+Wrestling\b/gi, "Rising Stars of Women’s Wrestling")
    .replace(/\bRising\s+Stars\s+of\s*بطولة\s+السيدات\s+Wrestling\b/gi, "Rising Stars of Women’s Wrestling")

    // 9. Enforce Arabic for Championship Titles without duplicating federation acronym inside the title
    // «Mexican National Heavyweight» is not «World Heavyweight»: its Arabic name keeps «الوطنية» (the story called it
    // «بطولة المكسيك للوزن الثقيل», which is the short form of another title; INCIDENTS #925).
    .replace(/\b(?:CMLL\s+)?Mexican\s+National\s+Heavyweight\s+(?:Championship|Titles|Title|Champion)\b/gi, "بطولة المكسيك الوطنية للوزن الثقيل")
    .replace(/\b(?:AAA|WWE|AEW|TNA|ROH|NJPW|MLW)?\s*World\s+Heavyweight\s+(?:Championship|Titles|Title|Champion)\b/gi, "بطولة العالم للوزن الثقيل")
    .replace(/\b(?:AAA|WWE|AEW|TNA|ROH|NJPW|MLW)?\s*Intercontinental\s+(?:Championship|Titles|Title|Champion)\b/gi, "بطولة القارات")
    .replace(/\b(?:AAA|WWE|AEW|TNA|ROH|NJPW|MLW)?\s*United\s+States\s+(?:Championship|Titles|Title|Champion)\b/gi, "بطولة الولايات المتحدة")
    .replace(/\b(?:AAA|WWE|AEW|TNA|ROH|NJPW|MLW)?\s*Women['’]?s\s+World\s+(?:Championship|Titles|Title|Champion)\b/gi, "بطولة العالم للسيدات")
    .replace(/\b(?:AAA|WWE|AEW|TNA|ROH|NJPW|MLW)?\s*Women['’]?s\s+(?:Championship|Titles|Title|Champion)\b/gi, "بطولة السيدات")
    .replace(/\b(?:AAA|WWE|AEW|TNA|ROH|NJPW|MLW)?\s*World\s+Tag\s+Team\s+(?:Championship|Titles|Title|Champions?)\b/gi, "بطولة العالم للزوجي")
    .replace(/بطولة\s+بطولة/g, "بطولة")

    // 10. Wrestling-specific terminology fixes (sport-accurate Arabic)
    // مباريات is football/soccer terminology — in wrestling it's always نزالات/مباريات
    .replace(arWord("مبارياتهم"), "نزالاتهم")
    .replace(arWord("مباريات\\s+المصارعة"), "نزالات المصارعة")
    .replace(arWord("مباريات\\s+([A-Z]+)"), "نزالات $1")
    .replace(arWord("مباريات\\s+الـ"), "نزالات الـ")
    .replace(arWord("مباريات\\s+Worlds\\s+Collide"), "نزالات Worlds Collide")
    .replace(arWord("مباريات\\s+WrestleMania"), "نزالات WrestleMania")
    .replace(arWord("([^ال])مباريات"), "$1نزالات")
    .replace(arWord("^مباريات"), "نزالات")
    .replace(arWord("المباريات"), "النزالات")
    .replace(arWord("مباراة\\s+(المصارعة|النزال|الحسم|الختامية|الافتتاحية|التالية|القادمة|الكبرى|الرئيسية)"), "نزال $1")
    // Gender agreement: "أذاع اتحاد" → "قدّم اتحاد" (أذاع is masculine fine, but "أذاعت" with feminine subject is wrong for اتحاد)
    .replace(/أذاع\s+اتحاد/g, "قدّم اتحاد")
    .replace(/أذاع\s+([A-Z]+)\s+عرضاً\s+جديدة/g, "قدّم $1 عرضاً جديداً")
    .replace(/عرض\s+جديدة/g, "عرضاً جديداً")
    // Fix: مباراة ≠ wrestling match; use نزال
    .replace(arWord("مباراة\\s+(ثمانية|ثماني|عشرة|عشري|ستة|ستي|الرئيسية|الكبرى|نارية|حاسمة|مميزة|مثيرة|ملحمية)"), "نزال $1")

    // General safety net: Gemini occasionally glues a bare Arabic feminine/agreement
    // marker (ة) directly onto an English word it was told to keep untranslated, with
    // no space — a real observed case: "عروض AEW Liveة بأنها حميمة" (should just be
    // "AEW Live"). A Latin word never legitimately ends in a bare attached ة in
    // standard Arabic orthography, so it's always safe to drop when glued like this.
    .replace(/([A-Za-z])ة(?=\s|$|[.,!؟،:;)\]])/g, "$1");

  // Always restore protected URLs so URLs and social handles remain 100% clean and uncorrupted
  const restored = cleaned.replace(/__ARW_SAFE_URL_(\d+)__/g, (_, idx) => safeUrls[Number(idx)] || "");

  // Always strip all tashkeel / diacritics completely across all articles, titles, and tags
  return sanitizeAIWatermarks(removeTashkeel(restored));
}

/**
 * Strips invisible Unicode characters, AI watermarking artifacts, zero-width spaces,
 * bidirectional overrides, and exotic whitespace from text.
 */
export function sanitizeAIWatermarks(text: string): string {
  if (!text || typeof text !== "string") return "";
  return text
    // 1. Remove invisible zero-width chars, soft hyphens, byte-order marks, and bidi override tags
    .replace(/[\u200B-\u200D\uFEFF\u200E\u200F\u202A-\u202E\u2060-\u206F\u00AD]/g, "")
    // 2. Normalize exotic unicode whitespace (non-breaking spaces, thin spaces, ideographic space) to standard space
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    // 3. Normalize curly / smart quotes to standard clean quotes
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    // 4. Remove non-Arabic / non-Latin scripts that AI occasionally halluccinates
    //    (Bengali, Devanagari, Tamil, Telugu, Gujarati, Kannada, Malayalam, Thai, CJK, etc.)
    //    Keep: Arabic (0600-06FF), Latin (0020-024F), numbers, punctuation, emojis
    .replace(/[\u0980-\u09FF]/g, "")   // Bengali / Assamese
    .replace(/[\u0900-\u097F]/g, "")   // Devanagari (Hindi)
    .replace(/[\u0B80-\u0BFF]/g, "")   // Tamil
    .replace(/[\u0C00-\u0C7F]/g, "")   // Telugu
    .replace(/[\u0A80-\u0AFF]/g, "")   // Gujarati
    .replace(/[\u0C80-\u0CFF]/g, "")   // Kannada
    .replace(/[\u0D00-\u0D7F]/g, "")   // Malayalam
    .replace(/[\u0E00-\u0E7F]/g, "")   // Thai
    .replace(/[\u4E00-\u9FFF]/g, "")   // CJK (Chinese/Japanese/Korean)
    .replace(/[\u3040-\u30FF]/g, "")   // Hiragana / Katakana
    .replace(/[\uAC00-\uD7AF]/g, "")   // Korean Hangul
    .replace(/[\u0400-\u04FF]/g, "")   // Cyrillic (Russian)
    .replace(/[\u0370-\u03FF]/g, "")   // Greek
    .replace(/[\u0590-\u05FF]/g, "")   // Hebrew
    // 5. Clean up "---" separators that AI added garbage chars to (e.g. "---ক্ষার")
    .replace(/^---[\s\S]{0,30}$/gm, "---")
    // 6. Remove typical AI-generated robotic fillers
    //    «ختاما / في الختام» are filler only where a sentence opens: «تستحق ختاما رائعا» lost its noun and went out as «تستحق رائعا» (INCIDENTS #1897)
    .replace(/(^|[\n.!؟:»"][^\S\n]*)(و?)(?:في[^\S\n]+الختام|ختاماً|ختاما)(?![ء-ي\u064B-\u0652])[^\S\n]*[:،,]?[^\S\n]*/g, "$1$2")
    .replace(/(?:في\s+نهاية\s+المطاف|من\s+الجدير\s+بالذكر\s+أن|جدير\s+بالذكر\s+أن|تجدر\s+الإشارة\s+إلى\s+أن|تجدر\s+الإشارة\s+بان|تجدر\s+الاشارة\s+الى\s+ان)\s*[:،,]?\s*/gi, "")
    // 7. Clean up multiple horizontal spaces (except newlines)
    .replace(/[^\S\r\n]+/g, " ")
    // 8. Clean up excessive blank lines (max 2 newlines)
    .replace(/(\r\n|\r|\n){3,}/g, "\n\n")
    .trim();
}

/**
 * Deterministic English-to-Arabic title translator for wrestling headlines.
 * Uses a fixed dictionary — zero AI, zero hallucinations, 100% consistent.
 * Covers wrestler names, action verbs, wrestling terms, and structural words.
 * Federations and show names are always preserved in English.
 *
 * Returns the translated title, or null if translation confidence is too low
 * (i.e. too many untranslated English words remain after processing).
 */
export function translateTitleDeterministic(englishTitle: string): string | null {
  if (!englishTitle || typeof englishTitle !== "string") return null;

  // ── Protected zones: federation/show names stay in English ──────────────
  const PROTECTED_PATTERNS = [
    /\bWWE(?:\s+(?:RAW|SmackDown|NXT|Main\s+Event|Saturday\s+Night['']s\s+Main\s+Event|Superstars))?\b/gi,
    /\bAEW(?:\s+(?:Dynamite|Collision|Rampage|Elevation|Dark|All\s+In|All\s+Out|Double\s+or\s+Nothing|Revolution|Dynasty|Full\s+Gear|WrestleDream|Forbidden\s+Door|Grand\s+Slam))?\b/gi,
    /\bTNA(?:\s+iMPACT)?\b/gi,
    /\bROH(?:\s+TV)?\b/gi,
    /\bNJPW(?:\s+(?:Destruction(?:\s+in\s+\w+)?|Dominion|King\s+of\s+Pro\s+Wrestling|Road\s+to\s+Destruction|Road\s+to\s+[A-Za-z\s]+|G1\s+Climax))?\b/gi,
    /\bMLW\b/gi,
    /\bAAA(?:\s+(?:On\s+FOX|TripleMania|Triplemania))?\b/gi,
    /\bCMLL\b/gi,
    /\bGCW\b/gi,
    /\bMLP(?:\s+Northern\s+Rising)?\b/gi,
    /\bUFC(?:\s+\d+)?\b/gi,
    /\bWrestleMania(?:\s+\d+)?\b/gi,
    /\bRoyal\s+Rumble\b/gi,
    /\bSummerSlam\b/gi,
    /\bSurvivor\s+Series\b/gi,
    /\bMoney\s+In\s+The\s+Bank\b/gi,
    /\bElimination\s+Chamber\b/gi,
    /\bPayback\b/gi,
    /\bBacklash\b/gi,
    /\bNight\s+of\s+Champions\b/gi,
    /\bClash\s+(?:at|of)\s+the\s+Castle\b/gi,
    /\bTripleMania\s*\d*\b/gi,
    /\bAll\s+Out\b/gi,
    /\bAll\s+In\b/gi,
    /\bDouble\s+or\s+Nothing\b/gi,
    /\bFull\s+Gear\b/gi,
    /\bWrestleDream\b/gi,
    /\bForbidden\s+Door\b/gi,
    /\bGrand\s+Slam\b/gi,
    /\bWorlds\s+Collide\b/gi,
    /\bNXT\s+(?:TakeOver|Stand\s+and\s+Deliver|War\s+Games|Vengeance\s+Day|Battleground)?\b/gi,
    /\bRoad\s+to\s+Destruction\b/gi,
    /\bDestruction\s+in\s+\w+\b/gi,
    /\bDestruction\b/gi,
    /\bRoad\s+to\s+King\s+of\s+Pro\s+Wrestling\b/gi,
    /\bTailgate\s+Brawl\b/gi,
    // "Live" always stays in English — WWE NXT Live, WWE Live, etc.
    /\bLive\s+(?:Results?|Event|Show|Coverage|Report|Updates?)\b/gi,
    /\bLive\b/gi,
  ];

  const protectedTokens: string[] = [];
  let shielded = englishTitle;
  for (const pat of PROTECTED_PATTERNS) {
    shielded = shielded.replace(pat, (match) => {
      protectedTokens.push(match);
      return `__PT_${protectedTokens.length - 1}__`;
    });
  }

  // ── Wrestler / personality name dictionary (English → Arabic) ────────────
  const NAMES: [RegExp, string][] = [
    [/\bSeth\s+"?Freakin"?\s+Rollins\b/gi, "سيث رولينز"],
    [/\bSeth\s*Rollins\b/gi, "سيث رولينز"],
    [/\bCody\s*Rhodes\b/gi, "كودي رودز"],
    [/\bRoman\s*Reigns\b/gi, "رومان رينز"],
    [/\bJohn\s*Cena\b/gi, "جون سينا"],
    [/\bDrew\s*McIntyre\b/gi, "درو ماكنتاير"],
    [/\bGunther\b/gi, "غونتر"],
    [/\bRandy\s*Orton\b/gi, "راندي اورتون"],
    [/\bDamian\s*Priest\b/gi, "داميان بريست"],
    [/\bSami\s*Zayn\b/gi, "سامي زين"],
    [/\bKevin\s*Owens\b/gi, "كيفين أوينز"],
    [/\bBecky\s*Lynch\b/gi, "بيكي لينش"],
    [/\bRhea\s*Ripley\b/gi, "ريا ريبلي"],
    [/\bCharlotte\s*Flair\b/gi, "شارلوت فلير"],
    [/\bMercedes\s*Mon[eé]\b/gi, "مرسيدس موني"],
    [/\bPaige\b/gi, "بايج"],
    [/\bSaraya\b/gi, "سارايا"],
    [/\bBayley\b/gi, "بايلي"],
    [/\bNaomi\b/gi, "ناومي"],
    [/\bNia\s*Jax\b/gi, "نيا جاكس"],
    [/\bChelsea\s*Green\b/gi, "تشيلسي غرين"],
    [/\bPiper\s*Niven\b/gi, "بايبر نيفين"],
    [/\bLyra\s*Valkyria\b/gi, "لايرا فالكيريا"],
    [/\bZoey\s*Stark\b/gi, "زوي ستارك"],
    [/\bShayna\s*Baszler\b/gi, "شاينا بازلر"],
    [/\bTiffany\s*Stratton\b/gi, "تيفاني ستراتون"],
    [/\bJade\s*Cargill\b/gi, "جايد كارجيل"],
    [/\bBianca\s*Belair\b/gi, "بيانكا بيلير"],
    [/\bIyo\s*Sky\b/gi, "إيو سكاي"],
    [/\bKairi\s*Sane\b/gi, "كايري سين"],
    [/\bAsuka\b/gi, "أسكا"],
    [/\bRoxanne\s*Perez\b/gi, "روكسان بيريز"],
    [/\bLiv\s*Morgan\b/gi, "ليف مورغان"],
    [/\bSonya\s*Deville\b/gi, "سونيا ديفيل"],
    [/\b(?:Natalya|Nattie|Natty)\b/gi, "ناتاليا"],
    [/\bRaquel\s*Rodriguez\b/gi, "راكيل رودريغيز"],
    [/\bDakota\s*Kai\b/gi, "داكوتا كاي"],
    [/\bCandice\s*LeRae\b/gi, "كانديس ليراي"],
    [/\bJordynne\s*Grace\b/gi, "جوردين غريس"],
    [/\bToni\s*Storm\b/gi, "توني ستورم"],
    [/\bMariah\s*May\b/gi, "ماريا ماي"],
    [/\bThunder\s*Rosa\b/gi, "ثاندر روزا"],
    [/\bDeonna\s*Purrazzo\b/gi, "ديونا بورازو"],
    [/\bMasha\s*Slamovich\b/gi, "ماشا سلاموفيتش"],
    [/\bGisele\s*Shaw\b/gi, "جيزيل شو"],
    [/\bAsh\s*By\s*Elegance\b/gi, "آش باي إليغانس"],
    [/\bStephanie\s*Vaquer\b/gi, "ستيفاني فاكير"],
    [/\bMaria\s*Kanellis\b/gi, "ماريا كانيليس"],
    [/\bAJ\s*Lee\b/gi, "إيه جيه لي"],
    [/\bAJ\s*Styles\b/gi, "إيه جيه ستايلز"],
    [/\bCJ\s*Perry\b/gi, "سي جيه بيري"],
    [/\bCM\s*Punk\b/gi, "سي ام بانك"],
    [/\bR-Truth\b/gi, "ار تروث"],
    [/\bLA\s*Knight\b/gi, "ال ايه نايت"],
    [/\bMJF\b/g, "ام جيه اف"],
    [/\bMVP\b/g, "ام في بي"],
    [/\bRVD\b/g, "ار في دي"],
    [/\bJBL\b/g, "جيه بي إل"],
    [/\bPCO\b/g, "بي سي أو"],
    [/\bJD\s*McDonagh\b/gi, "جيه دي ماكدونا"],
    [/\bBrock\s*Lesnar\b/gi, "بروك ليسنر"],
    [/\b(?:The\s*)?Undertaker\b/gi, "أندرتيكر"],
    [/\bTriple\s*H\b/gi, "تريبل إتش"],
    [/\bShawn\s*Michaels\b/gi, "شون مايكلز"],
    [/\b(?:Stone\s*Cold\s*)?Steve\s*Austin\b/gi, "ستيف أوستن"],
    [/\bThe\s*Rock\b/gi, "ذا روك"],
    [/\bDwayne\s*Johnson\b/gi, "دواين جونسون"],
    [/\bHulk\s*Hogan\b/gi, "هولك هوغان"],
    [/\bVince\s*McMahon\b/gi, "فينس مكمان"],
    [/\bShane\s*McMahon\b/gi, "شين مكمان"],
    [/\bStephanie\s*McMahon\b/gi, "ستيفاني مكمان"],
    [/\bPaul\s*Heyman\b/gi, "بول هيمان"],
    [/\bTony\s*Khan\b/gi, "توني خان"],
    [/\bNick\s*Khan\b/gi, "نيك خان"],
    [/\bTriple\s*H\b/gi, "تريبل إتش"],
    [/\bShinsuke\s*Nakamura\b/gi, "شينسكي ناكامورا"],
    [/\bSheamus\b/gi, "شيموس"],
    [/\bCesaro\b/gi, "سيزارو"],
    [/\bChad\s*Gable\b/gi, "تشاد غيبل"],
    [/\bOtis\b/gi, "أوتيس"],
    [/\bSantos\s*Escobar\b/gi, "سانتوس إسكوبار"],
    [/\bBobby\s*Lashley\b/gi, "بوبي لاشلي"],
    [/\bShelton\s*Benjamin\b/gi, "شيلتون بنجامين"],
    [/\bMustafa\s*Ali\b/gi, "مصطفى علي"],
    [/\bKeith\s*Lee\b/gi, "كيث لي"],
    [/\bSamoa\s*Joe\b/gi, "ساموا جو"],
    [/\bSolo\s*Sikoa\b/gi, "سولو سيكوا"],
    [/\bJacob\s*Fatu\b/gi, "جاكوب فاتو"],
    [/\bZilla\s*Fatu\b/gi, "زيلا فاتو"],
    [/\bTama\s*Tonga\b/gi, "تاما تونغا"],
    [/\bTanga\s*Loa\b/gi, "تانغا لوا"],
    [/\bJey\s*Uso\b/gi, "جاي أوسو"],
    [/\bJimmy\s*Uso\b/gi, "جيمي أوسو"],
    [/\bFinn\s*B[aá]lor\b/gi, "فين بالور"],
    [/\bBron\s*Breakker\b/gi, "برون بريكر"],
    [/\bBraun\s*Strowman\b/gi, "برون سترومان"],
    [/\bGrayson\s*Waller\b/gi, "غرايسون والر"],
    [/\bBaron\s*Corbin\b/gi, "بارون كوربين"],
    [/\bDominique\s*Mysterio\b/gi, "دومينيك ميستيريو"],
    [/\bDominik\s*Mysterio\b/gi, "دومينيك ميستيريو"],
    [/\bRey\s*Mysterio\b/gi, "ري ميستيريو"],
    [/\bDragon\s*Lee\b/gi, "دراغون لي"],
    [/\bWes\s*Lee\b/gi, "ويس لي"],
    [/\bJe'?Von\s*Evans\b/gi, "جيفون إيفانز"],
    [/\bOba\s*Femi\b/gi, "أوبا فيمي"],
    [/\bNathan\s*Frazer\b/gi, "ناثان فريزر"],
    [/\bAxiom\b/gi, "أكسيوم"],
    [/\bTrick\s*Williams\b/gi, "تريك ويليامز"],
    [/\bBron\s*Breakker\b/gi, "برون بريكر"],
    [/\bEthan\s*Page\b/gi, "إيثان بيج"],
    [/\bGiulia\b/gi, "جوليا"],
    [/\bRicochet\b/gi, "ريكوشيه"],
    [/\bWill\s*Ospreay\b/gi, "ويل أوسبري"],
    [/\bKenny\s*Omega\b/gi, "كيني أوميغا"],
    [/\bJon\s*Moxley\b/gi, "جون موكسلي"],
    [/\bChris\s*Jericho\b/gi, "كريس جيريكو"],
    [/\bAdam\s*Copeland\b/gi, "آدم كوبلاند"],
    [/\bAdam\s*Cole\b/gi, "آدم كول"],
    [/\bSwerve\s*Strickland\b/gi, "سويرف ستريكلاند"],
    [/\bHangman\s*(?:Adam\s*)?Page\b/gi, "هانغمان بيج"],
    [/\bDarby\s*Allin\b/gi, "داربي ألين"],
    [/\bAndrade(?:\s+El\s+Idolo)?\b/gi, "أندرادي"],
    [/\bEl\s*Grande\s*Americano\b/gi, "إل غراندي أمريكانو"],
    [/\bOrange\s*Cassidy\b/gi, "أورانج كاسيدي"],
    [/\bBritt\s*Baker\b/gi, "بريت بيكر"],
    [/\bJamie\s*Hayter\b/gi, "جيمي هايتر"],
    [/\bWillow\s*Nightingale\b/gi, "ويلو نايتينغيل"],
    [/\bKris\s*Statlander\b/gi, "كريس ستاتلاندر"],
    [/\bToni\s*Storm\b/gi, "توني ستورم"],
    [/\bBryan\s*Danielson\b/gi, "برايان دانيلسون"],
    [/\bMalakai\s*Black\b/gi, "مالاكاي بلاك"],
    [/\bDaniel\s*Garcia\b/gi, "دانيال غارسيا"],
    [/\bJay\s*White\b/gi, "جاي وايت"],
    [/\bJay\s*Lethal\b/gi, "جاي ليثال"],
    [/\bRicky\s*Starks\b/gi, "ريكي ستاركس"],
    [/\bHook\b/g, "هوك"],
    [/\bWardlow\b/gi, "واردلو"],
    [/\bPowerhouse\s*Hobbs\b/gi, "باورهاوس هوبز"],
    [/\bKazuchika\s*Okada\b/gi, "كازوتشيكا اوكادا"],
    [/\bJack\s*Perry\b/gi, "جاك بيري"],
    [/\bMatt\s*Riddle\b/gi, "مات ريدل"],
    [/\bOmos\b/gi, "اوموس"],
    [/\bDanhausen\b/gi, "دانهاوسن"],
    [/\bMoose\b/gi, "موس"],
    [/\bNic\s*Nemeth\b/gi, "نيك نيميث"],
    [/\bJoe\s*Hendry\b/gi, "جو هندري"],
    [/\bEddie\s*Edwards\b/gi, "إدي إدواردز"],
    [/\bFrankie\s*Kazarian\b/gi, "فرانكي كازاريان"],
    [/\bSteve\s*Maclin\b/gi, "ستيف ماكلين"],
    [/\bLoganPaul\b/gi, "لوغان بول"],
    [/\bLogan\s*Paul\b/gi, "لوغان بول"],
    [/\bMatt\s*Cardona\b/gi, "مات كاردونا"],
    [/\bSpeed[b]all\s*Mike\s*Bailey\b/gi, "سبيدبول مايك بيلي"],
    [/\bSpeedball\s*Mike\s*Bailey\b/gi, "سبيدبول مايك بيلي"],
    [/\bMike\s*Bailey\b/gi, "مايك بيلي"],
    [/\bTony\s*Schiavone\b/gi, "توني شيفاني"],
    [/\bLil\s*Yachty\b/gi, "ليل ياتي"],
    [/\bSting\b/gi, "ستينغ"],
    [/\bSteve[n]?\s*Borden\b/gi, "ستيفن بوردن"],
    [/\bDean\s*Malenko\b/gi, "دين مالينكو"],
    [/\bRob\s*Van\s*Dam\b/gi, "روب فان دام"],
    [/\bMichin\b/gi, "ميتشين"],
    [/\bIndi\s*Hartwell\b/gi, "إندي هارتويل"],
    [/\bDark\s*Silueta\b/gi, "دارك سيلويتا"],
    [/\bBlake\s*Monroe\b/gi, "بليك مونرو"],
    [/\bGiulia\b/gi, "جوليا"],
    [/\bEl\s*Hijo\s*del\s*Vikingo\b/gi, "إل هيخو ديل فيكينغو"],
    [/\bRey\s*Fenix\b/gi, "ري فينيكس"],
    [/\bPentagon(?:\s*Jr\.?)?\b/gi, "بينتاغون جونيور"],
    [/\bPenta(?:\s*El\s*Zero\s*M)?\b/gi, "بينتا"],
    [/\bWade\s*Barrett\b/gi, "ويد باريت"],
    [/\bMaria\s*Kanellis\b/gi, "ماريا كانيليس"],
    [/\bDon\s*Callis\b/gi, "دون كاليس"],
    [/\bDorian\s*Roldan\b/gi, "دوريان رولدان"],
  ];

  for (const [pattern, replacement] of NAMES) {
    shielded = shielded.replace(pattern, replacement);
  }

  // ── Action verbs and phrase patterns (order matters: longer first) ────────
  const VERBS: [RegExp, string][] = [
    // Movements / roster changes
    [/\bMoved?\s+To\b/gi, "تنتقل إلى"],
    [/\bTransferred?\s+To\b/gi, "تنتقل إلى"],
    [/\bReturn(?:ed|s|ing)?\s+To\b/gi, "يعود إلى"],
    [/\bReturn(?:ed|s|ing)?\b/gi, "يعود"],
    [/\bSigned?\s+With\b/gi, "يوقع مع"],
    [/\bSign(?:ed|s|ing)?\s+(?:A\s+)?(?:New\s+)?Deal(?:\s+With)?\b/gi, "يوقع عقداً"],
    [/\bReleased?\b/gi, "أُطلق سراحه"],
    [/\bLeaves?\b/gi, "يغادر"],
    [/\bLeft\b/gi, "غادر"],
    [/\bJoin(?:ed|s|ing)?\b/gi, "ينضم إلى"],
    [/\bDepart(?:ed|s|ing|ure)?\b/gi, "يغادر"],
    [/\bDebut(?:ed|s|ing)?\b/gi, "يظهر لأول مرة"],
    [/\bAppear(?:ed|s|ing|ance|ances)?\b/gi, "يظهر"],
    [/\bTo\s+Appear\s+On\b/gi, "سيظهر في"],

    // Match/championship verbs
    [/\bDef(?:eat(?:ed|s|ing)?|\.)\b/gi, "يهزم"],
    [/\bDefeats?\b/gi, "يهزم"],
    [/\bWin(?:s|ner|ning)?\b/gi, "يفوز"],
    [/\bWon\b/gi, "فاز"],
    [/\bLose(?:s)?\b/gi, "يخسر"],
    [/\bLost\b/gi, "خسر"],
    [/\bRetains?\b/gi, "يحتفظ بلقبه"],
    [/\bClaim(?:s|ed|ing)?\b/gi, "يحصل على"],
    [/\bCaptures?\b/gi, "يحصل على"],
    [/\bDefends?\b/gi, "يدافع عن"],
    [/\bChallenges?\b/gi, "يتحدى"],
    [/\bFace(?:s|d|ing)?\b/gi, "يواجه"],
    [/\bSet\s+For\b/gi, "مقرر في"],
    [/\bAnnounced?\s+For\b/gi, "أُعلن عنه في"],
    [/\bScheduled?\s+For\b/gi, "مجدول في"],
    [/\bAdded?\s+To\b/gi, "أضيف إلى"],
    [/\bRemoved?\s+From\b/gi, "أُزيل من"],

    // Statements / reactions
    [/\bSays?\b/gi, "يقول"],
    [/\bSaid\b/gi, "قال"],
    [/\bReacts?\s+To\b/gi, "يرد على"],
    [/\bResponds?\s+To\b/gi, "يرد على"],
    [/\bComments?\s+On\b/gi, "يعلق على"],
    [/\bReveals?\b/gi, "يكشف"],
    [/\bRevealed?\b/gi, "كشف"],
    [/\bOpens?\s+Up(?:\s+About)?\b/gi, "يتحدث بصراحة عن"],
    [/\bAddresses?\b/gi, "يتطرق إلى"],
    [/\bDiscusses?\b/gi, "يتحدث عن"],
    [/\bExplains?\b/gi, "يوضح"],
    [/\bConfirms?\b/gi, "يؤكد"],
    [/\bDenies?\b/gi, "ينفي"],
    [/\bPraises?\b/gi, "يُشيد بـ"],
    [/\bBlasts?\b/gi, "يهاجم"],
    [/\bSlams?\b/gi, "ينتقد"],
    [/\bCriticizes?\b/gi, "ينتقد"],
    [/\bTeases?\b/gi, "يلمح إلى"],
    [/\bTease(?:d|s)?\b/gi, "يلمح"],
    [/\bPitches?\b/gi, "يقترح"],
    [/\bAdvocates?\b/gi, "يدعو إلى"],
    [/\bRecalls?\b/gi, "يتذكر"],
    [/\bReflects?\s+On\b/gi, "يتأمل في"],
    [/\bSpeaks?\s+On\b/gi, "يتحدث عن"],
    [/\bNames?\b/gi, "يكشف عن"],
    [/\bUnhappy\s+With\b/gi, "غير راضٍ عن"],
    [/\bFrustrated?\s+With\b/gi, "محبط من"],
    [/\bLoves?\b/gi, "يحب"],
    [/\bRemembers?\b/gi, "يتذكر"],
    [/\bPretends?\b/gi, "يتظاهر بـ"],
    [/\bHopes?\b/gi, "يأمل في"],
    [/\bWants?\b/gi, "يريد"],
    [/\bPlans?\b/gi, "يخطط لـ"],
    [/\bExpects?\b/gi, "يتوقع"],
    [/\bThinks?\b/gi, "يعتقد"],
    [/\bBelieves?\b/gi, "يؤمن بـ"],
    [/\bWished?\b/gi, "تمنى"],
    [/\bShuts?\s+Down\b/gi, "يرفض"],
    [/\bCalled?\s+Out\b/gi, "يتحدى"],
    [/\bPicked?\s+Up\b/gi, "يتعاقد مع"],
    [/\bBackstage\s+At\b/gi, "كواليس"],
    [/\bInjured?\b/gi, "يتعرض لإصابة"],
    [/\bUpdated?\b/gi, "آخر تطورات"],
    [/\bUpdate\s+On\b/gi, "آخر تطورات حول"],

    // Injury terms
    [/\bUndergoes?\s+Surgery\b/gi, "يخضع لعملية جراحية"],
    [/\bTorn\s*Meniscus\b/gi, "تمزق في الغضروف الهلالي"],
    [/\bSurgery\b/gi, "عملية جراحية"],
    [/\bInjury\b/gi, "إصابة"],
    [/\bRehab(?:ilitation)?\b/gi, "إعادة تأهيل"],

    // Match types
    [/\b(\d+)-Man\b/gi, "نزال $1 مقاتلين"],
    [/\bLadder\s+Match\b/gi, "نزال السلالم"],
    [/\bTables?\s+Match\b/gi, "نزال الطاولات"],
    [/\bCage\s+Match\b/gi, "نزال القفص"],
    [/\bHell\s+in\s+a\s+Cell\b/gi, "الجحيم في القفص"],
    [/\bTLC\b/gi, "نزال السلالم والطاولات والكراسي"],
    [/\bBattle\s*Royal\b/gi, "بات رويال"],
    [/\bRoyal\s*Rumble\b/gi, "رويال رامبل"],
    [/\bFatal\s*[4-]Way\b/gi, "نزال رباعي"],
    [/\bTriple\s*Threat\b/gi, "نزال ثلاثي"],
    [/\bMixed\s+Tag\b/gi, "نزال ثنائي مختلط"],
    [/\bTag\s+Team\b/gi, "الزوجي"],
    [/\bGauntlet\b/gi, "نزال البوابة"],
    [/\bMain\s+Event\b/gi, "الحدث الرئيسي"],
    [/\bMatch\b/gi, "نزال"],
    [/\bBout\b/gi, "نزال"],
    [/\bContest\b/gi, "نزال"],
    [/\bShowdown\b/gi, "مواجهة"],
    [/\bClash\b/gi, "صدام"],
    [/\bWar(?:\s+Games)?\b/gi, "War Games"],
  ];

  for (const [pattern, replacement] of VERBS) {
    shielded = shielded.replace(pattern, replacement);
  }

  // ── Wrestling & roster terminology ────────────────────────────────────────
  const TERMS: [RegExp, string][] = [
    [/\bfrom\s+Free\s+Agency\b/gi, "من كونه مصارعاً حراً"],
    [/\bFree\s+Agency\b/gi, "المصارعة الحرة بدون عقد"],
    [/\bFree\s+Agents\b/gi, "مصارعون أحرار"],
    [/\bFree\s+Agent\b/gi, "مصارع حر"],
    // Roster must come BEFORE championship patterns to avoid "Women's Roster" clash
    [/\b(WWE|AEW|TNA|ROH|NXT|SmackDown|RAW)\s+Roster\b/gi, "قائمة $1"],
    [/\bRoster\b/gi, "القائمة"],
    // Promotions to preserve in English as requested
    [/\bRising\s+Stars\s+of\s+Women[''\u2019]?s\s+Wrestling\b/gi, "Rising Stars of Women’s Wrestling"],
    // Women's patterns — must come before generic World/Champion patterns
    [/\bWomen[''\u2019]?s\s+World\s+(?:Heavyweight\s+)?Champion(?:ship)?\b/gi, "بطولة العالم للسيدات"],
    [/\bWomen[''\u2019]?s\s+Tag\s+Team\s+Champion(?:ship)?\b/gi, "بطولة الزوجي للسيدات"],
    [/\bWomen[''\u2019]?s\s+Champion(?:ship)?\b/gi, "بطولة السيدات"],
    [/\bWomen[''\u2019]?s\s+Division\b/gi, "قسم السيدات"],
    [/\bWomen[''\u2019]?s\b/gi, "السيدات"],
    [/\bWorld\s+(?:Heavyweight\s+)?Champion(?:ship)?\b/gi, "بطولة العالم للوزن الثقيل"],
    [/\bIntercontinental\s+Champion(?:ship)?\b/gi, "بطولة القارات"],
    [/\bUnited\s+States\s+Champion(?:ship)?\b/gi, "بطولة الولايات المتحدة"],
    [/\bWorld\s+Tag\s+Team\s+Champion(?:ship)?\b/gi, "بطولة العالم للزوجي"],
    [/\bTag\s+Team\s+Champion(?:ship)?\b/gi, "بطولة الزوجي"],
    [/\bChampionship\b/gi, "بطولة"],
    [/\bChampion\b/gi, "بطل"],
    [/\bTitle\s+Match\b/gi, "نزال البطولة"],
    [/\bTitle\s+Defense\b/gi, "الدفاع عن اللقب"],
    [/\bTitle\b/gi, "لقب"],
    [/\bContract\b/gi, "عقد"],
    [/\bExtension\b/gi, "تمديد"],
    [/\bRenewal\b/gi, "تجديد"],
    [/\bHeelTurn\b/gi, "تحول للشرير"],
    [/\bFaceTurn\b/gi, "تحول للبطل"],
    [/\bHeel\b/gi, "الشرير"],
    [/\bFace\b/gi, "البطل"],
    [/\bBabyface\b/gi, "البطل المحبوب"],
    [/\bFeuding?\s+With\b/gi, "في صراع مع"],
    [/\bFeud\b/gi, "صراع"],
    [/\bStoryline\b/gi, "قصة عرض"],
    [/\bSpoiler\b/gi, "حرق نتائج"],
    [/\bResults?\b/gi, "نتائج"],
    [/\bReport(?:edly)?\b/gi, "وفقاً لتقارير صحفية"],
    [/\bSources?\s+(?:say|claim|report)\b/gi, "تقارير صحفية"],
    [/\bAccording\s+To\b/gi, "وفقاً لـ"],
    [/\bAccording\s+To\s+Reports?\b/gi, "وفقاً لتقارير صحفية"],
    [/\bExclusive(?:ly)?\b/gi, "حصري"],
    [/\bBreaking\b/gi, "عاجل"],
    [/\bDetails?\b/gi, "تفاصيل"],
    [/\bInsider\b/gi, "مصادر مطلعة"],
    [/\bBackstage\b/gi, "كواليس"],
    [/\bHouse\s+Show\b/gi, "House Show"],
    [/\bLive\s+Event\b/gi, "Live Event"],
    [/\bSpecial\s+Event\b/gi, "حدث خاص"],
    [/\bPay-?Per-?View\b/gi, "Pay-Per-View"],
    [/\bPPV\b/gi, "PPV"],
    [/\bSegment\b/gi, "مقطع"],
    [/\bPromo\b/gi, "ترويجي"],
    [/\bKayfabe\b/gi, "الواقع المتخيل"],
    [/\bHall\s+Of\s+Fame\b/gi, "قاعة المشاهير"],
    [/\bInductee\b/gi, "مدخل"],
    [/\bIndependent(?:s)?\b/gi, "المصارعة المستقلة"],
    [/\bFaction\b/gi, "فصيل"],
    [/\bStable\b/gi, "تحالف"],
    [/\bPartner(?:ship)?\b/gi, "شراكة"],
    [/\bRival(?:ry)?\b/gi, "منافسة"],
    [/\bCoach(?:ing)?\b/gi, "مدرب"],
    [/\bGeneral\s+Manager\b/gi, "المدير العام"],
    [/\bAuthority\b/gi, "الإدارة"],
    [/\bBoard\b/gi, "مجلس الإدارة"],
    [/\bReturn\b/gi, "عودة"],
    [/\bComeback\b/gi, "عودة قوية"],
    [/\bDebut\b/gi, "ظهور أول"],
    [/\bRetirement\b/gi, "اعتزال"],
    [/\bSuspension\b/gi, "إيقاف"],
    [/\bTerminated?\b/gi, "إنهاء العقد"],
    [/\bWaived?\b/gi, "إطلاق سراح"],
    [/\bVignette\b/gi, "مقطع ترويجي"],
    [/\bHighlight(?:s|ed)?\b/gi, "أبرز لحظات"],
  ];

  for (const [pattern, replacement] of TERMS) {
    shielded = shielded.replace(pattern, replacement);
  }

  // ── Structural words / prepositions ──────────────────────────────────────
  const STRUCTURE: [RegExp, string][] = [
    [/\bFrom\b/gi, "من"],
    [/\bTo\b/gi, "إلى"],
    [/\bAt\b/gi, "في"],
    [/\bIn\b/gi, "في"],
    [/\bOn\b/gi, "في"],
    [/\bWith\b/gi, "مع"],
    [/\bFor\b/gi, "لـ"],
    [/\bOf\b/gi, "من"],
    [/\bThe\b/gi, ""],
    [/\bA\b/gi, ""],
    [/\bAn\b/gi, ""],
    [/\bAnd\b/gi, "و"],
    [/\bOr\b/gi, "أو"],
    [/\bBut\b/gi, "لكن"],
    [/\bAfter\b/gi, "بعد"],
    [/\bBefore\b/gi, "قبل"],
    [/\bDuring\b/gi, "خلال"],
    [/\bOver\b/gi, "على"],
    [/\bAbout\b/gi, "حول"],
    [/\bAgainst\b/gi, "ضد"],
    [/\bVs\.?\b/gi, "ضد"],
    [/\bVersus\b/gi, "ضد"],
    [/\bDuring\b/gi, "خلال"],
    [/\bPast\b/gi, "السابق"],
    [/\bNext\b/gi, "القادم"],
    [/\bUpcoming\b/gi, "القادم"],
    [/\bLatest\b/gi, "أحدث"],
    [/\bNew\b/gi, "جديد"],
    [/\bBig\b/gi, "كبير"],
    [/\bMajor\b/gi, "بارز"],
    [/\bMore\b/gi, "المزيد"],
    [/\bAll\b/gi, "جميع"],
    [/\bFirst\b/gi, "الأول"],
    [/\bSecond\b/gi, "الثاني"],
    [/\bThird\b/gi, "الثالث"],
    [/\bFormer\b/gi, "السابق"],
    [/\bCurrent\b/gi, "الحالي"],
    [/\bOfficial\b/gi, "رسمي"],
    [/\bFull\b/gi, "كامل"],
    [/\bPart\b/gi, "جزء"],
    // Pronouns & question words
    [/\bHe\b/g, "هو"],
    [/\bShe\b/g, "هي"],
    [/\bHis\b/gi, "ه"],
    [/\bHer\b/gi, "ها"],
    [/\bTheir\b/gi, ""],
    [/\bThey\b/gi, ""],
    [/\bWhy\b/gi, "لماذا"],
    [/\bWhat\b/gi, "ما"],
    [/\bWho\b/gi, "من"],
    [/\bWhere\b/gi, "أين"],
    [/\bWhen\b/gi, "متى"],
    [/\bHow\b/gi, "كيف"],
    [/\bIf\b/gi, "إذا"],
    [/\bThat\b/gi, "أن"],
    [/\bThis\b/gi, "هذا"],
    [/\bThese\b/gi, "هذه"],
    [/\bWas\b/gi, "كان"],
    [/\bWere\b/gi, "كانوا"],
    [/\bHas\b/gi, "لديه"],
    [/\bHave\b/gi, "لديهم"],
    [/\bHad\b/gi, "كان لديه"],
    [/\bIs\b/gi, "هو"],
    [/\bAre\b/gi, ""],
    [/\bBeen\b/gi, ""],
    [/\bBeing\b/gi, ""],
    [/\bGet(?:s|ting)?\b/gi, "يحصل على"],
    [/\bGot\b/gi, "حصل على"],
    [/\bMake(?:s)?\b/gi, "يصنع"],
    [/\bTalk(?:s|ing)?\b/gi, "يتحدث عن"],
    [/\bAsk(?:s|ed|ing)?\b/gi, "يسأل عن"],
    [/\bSend(?:s|ing)?\b/gi, "يرسل"],
    [/\bSent\b/gi, "أرسل"],
    [/\bOut\b/gi, "خارج"],
    [/\bBack\b/gi, "مجدداً"],
    [/\bDown\b/gi, ""],
    [/\bUp\b/gi, ""],
    [/\bOff\b/gi, ""],
    [/\bAway\b/gi, "بعيداً"],
    [/\bHome\b/gi, "المنزل"],
    [/\bDay\b/gi, "يوم"],
    [/\bNight\b/gi, "ليلة"],
    [/\bTime\b/gi, "وقت"],
    [/\bYear\b/gi, "سنة"],
    [/\bWeek\b/gi, "أسبوع"],
    [/\bMonth\b/gi, "شهر"],
    [/\bLast\b/gi, "الماضي"],
    [/\bOnce\b/gi, "مرة واحدة"],
    [/\bTwo(?:\s*-?\s*Time)?\b/gi, "ذو المرتين"],
    [/\bThree(?:\s*-?\s*Time)?\b/gi, "ذو المرات الثلاث"],
    [/\bMultiple\b/gi, "متعددة"],
    [/\bWhile\b/gi, "بينما"],
    [/\bNow\b/gi, "الآن"],
    [/\bStill\b/gi, "لا يزال"],
    [/\bAlready\b/gi, "بالفعل"],
    [/\bYet\b/gi, "بعد"],
    [/\bJust\b/gi, "للتو"],
    [/\bOnly\b/gi, "فقط"],
    [/\bAlso\b/gi, "أيضاً"],
    [/\bToo\b/gi, "أيضاً"],
    [/\bEven\b/gi, "حتى"],
    [/\bSoon\b/gi, "قريباً"],
    [/\bLater\b/gi, "لاحقاً"],
    [/\bRecently\b/gi, "مؤخراً"],
    [/\bSuddenly\b/gi, "فجأة"],
    [/\bFinally\b/gi, "أخيراً"],
    [/\bSurprisingly\b/gi, "بشكل مفاجئ"],
    [/\bOfficial(?:ly)?\b/gi, "رسمياً"],
    [/\bConfirmed?\b/gi, "مؤكد"],
    [/\bPossible\b/gi, "محتمل"],
    [/\bPossibly\b/gi, "ربما"],
    [/\bApparently\b/gi, "على ما يبدو"],
    [/\bAllegedly\b/gi, "يُزعم"],
    [/\bApprox(?:imately)?\b/gi, "تقريباً"],
    [/\bLong\b/gi, "طويل"],
    [/\bShort\b/gi, "قصير"],
    [/\bBig(?:ger)?\b/gi, "أكبر"],
    [/\bSmall(?:er)?\b/gi, "أصغر"],
    [/\bBest\b/gi, "الأفضل"],
    [/\bWorst\b/gi, "الأسوأ"],
    [/\bGreat(?:est)?\b/gi, "الأعظم"],
    [/\bGood\b/gi, "جيد"],
    [/\bBad\b/gi, "سيء"],
    [/\bTop\b/gi, "الأفضل"],
    [/\bElite\b/gi, "النخبة"],
    [/\bFuture\b/gi, "المستقبل"],
    [/\bPast\b/gi, "الماضي"],
    [/\bHistory\b/gi, "تاريخ"],
    [/\bRecord\b/gi, "رقم قياسي"],
    [/\bNews\b/gi, "أخبار"],
    [/\bUpdate\b/gi, "تحديث"],
    [/\bVideo\b/gi, "فيديو"],
    [/\bPhoto\b/gi, "صورة"],
  ];

  for (const [pattern, replacement] of STRUCTURE) {
    shielded = shielded.replace(pattern, replacement);
  }

  // ── Restore protected tokens ─────────────────────────────────────────────
  let result = shielded.replace(/__PT_(\d+)__/g, (_, idx) => protectedTokens[Number(idx)] || "");

  // ── Cleanup: collapse spaces, fix word order, remove stray particles ───────
  result = result
    .replace(/\s{2,}/g, " ")
    .replace(/عرض\s+عرض/g, "عرض")
    // Not «من من»: "Who" is also «من», so «من من WWE» can be a real "who from WWE".
    .replace(/(?<![\u0600-\u06FF])إلى\s+إلى(?![\u0600-\u06FF])/g, "إلى")
    .replace(/(?<![\u0600-\u06FF])و\s+و(?![\u0600-\u06FF])/g, "و")
    // Fix "WWE SmackDown القائمة" → "قائمة WWE SmackDown" (Roster came after protected show name)
    .replace(/(WWE|AEW|TNA|ROH|NXT|NJPW|MLW|AAA|CMLL|GCW|MLP)\s+(RAW|SmackDown|Dynamite|Collision|Rampage|iMPACT|NXT|ROH TV)?\s*القائمة/g, "قائمة $1 $2")
    .replace(/(WWE|AEW|TNA|ROH|NXT|NJPW|MLW|AAA|CMLL|GCW|MLP)\s+القائمة/g, "قائمة $1")
    // Fix "يعود يعود" or "يعود إلى يعود إلى" duplicates
    .replace(/يعود\s+يعود/g, "يعود")
    .replace(/يعود\s+إلى\s+يعود\s+إلى/g, "يعود إلى")
    // Fix "يكشف عن" not followed by anything → just "يكشف"
    .replace(/يكشف\s+عن\s*$/g, "يكشف")
    // Remove stray "لـ" at end
    .replace(/\s+لـ\s*$/, "")
    // Collapse repeated Arabic words (common after multi-pattern hits)
    .replace(/(\S+)\s+\1\b/g, "$1")
    .trim();

  // ── Confidence check: if >30% of words are still untranslated English, fail ──
  const words = result.split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const englishWords = words.filter(w => /^[a-zA-Z]{3,}/.test(w) && !/^(WWE|AEW|TNA|ROH|NJPW|MLW|AAA|CMLL|GCW|MLP|UFC|PPV|RAW|NXT|SmackDown|iMPACT|Dynamite|Collision|Rampage|WrestleMania|SummerSlam)$/i.test(w));
  const confidence = 1 - (englishWords.length / words.length);
  if (confidence < 0.7) {
    // Too many untranslated words — let AI handle this one
    return null;
  }

  return sanitizeAIWatermarks(removeTashkeel(result));
}

// Interface for show timing analysis
interface ShowTimingInfo {
  isTonight: boolean;
  isFuture: boolean;
  isPreview: boolean;
  /** the show's date in the source title is before the day the story came out — it already aired */
  isPast?: boolean;
  daysAhead?: number;
  showMonth?: number;
  showDay?: number;
}

const AR_DAY_UNITS = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع"];
const AR_MONTH_NAMES = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
/** Day of the month in words: 13 → «الثالث عشر», 21 → «الحادي والعشرين». */
export function arabicDayOrdinal(n: number): string {
  if (n === 10) return "العاشر";
  if (n === 20) return "العشرين";
  if (n === 30) return "الثلاثين";
  const unit = n % 10 === 1 && n > 10 ? "الحادي" : AR_DAY_UNITS[n % 10];
  if (n < 10) return AR_DAY_UNITS[n];
  if (n < 20) return `${unit} عشر`;
  return `${unit} و${n < 30 ? "العشرين" : "الثلاثين"}`;
}

/**
 * «القادم» means the next episode. A card set two weeks out («Made Official For
 * 10/13 WWE NXT», posted 9/30) was titled «في عرض WWE NXT القادم» though 10/6
 * comes first (INCIDENTS #162): past a week, name the day instead.
 */
export function farFutureShowDate(title: string, originalTitle: string, postDate?: string): string {
  const timing = analyzeShowTiming(originalTitle, postDate);
  if (!timing.isFuture || !timing.daysAhead || timing.daysAhead <= 7 || !timing.showMonth || !timing.showDay) return title;
  const when = `يوم ${arabicDayOrdinal(timing.showDay)} من ${AR_MONTH_NAMES[timing.showMonth - 1]}`;
  return title.replace(/\s+(?:القادم|المقبل)(?=\s|$|[،.:])/, ` ${when}`);
}

// Analyzes whether an article refers to an event happening tonight/today vs future vs preview
export function analyzeShowTiming(originalTitle: string, postDate?: string): ShowTimingInfo {
  // Weekly roundups ("Biggest Winners And Losers Of The Week — 10/5/2026") carry
  // the publish date, not a show date — never treat them as tonight's show.
  if (/winners\s+(?:and|&)\s+losers|\bof\s+the\s+week\b|\bweek\s+in\s+review\b/i.test(originalTitle)) {
    return { isTonight: false, isFuture: false, isPreview: false };
  }
  const isPreview = /preview\b/i.test(originalTitle) || 
                    /how to watch\b/i.test(originalTitle) || 
                    /start time\b/i.test(originalTitle) ||
                    /watch guide\b/i.test(originalTitle) ||
                    /match card\b/i.test(originalTitle);

  const d = postDate ? new Date(postDate) : new Date();
  const postMonth = d.getMonth() + 1;
  const postDay = d.getDate();
  const postYear = d.getFullYear();

  // Pattern like (9/19) or (09/19) or 9/19 or 9-19
  const slashMatch = originalTitle.match(/\b(0?[1-9]|1[0-2])[\/\-](0?[1-9]|[12]\d|3[01])\b/);

  // Month names like Sept 19 or September 19
  const monthNames = ["jan(?:uary)?", "feb(?:ruary)?", "mar(?:ch)?", "apr(?:il)?", "may", "june?", "july?", "aug(?:ust)?", "sep(?:tember)?", "oct(?:ober)?", "nov(?:ember)?", "dec(?:ember)?"];
  const monthRegex = new RegExp(`\\b(${monthNames.join("|")})\\s+(0?[1-9]|[12]\\d|3[01])\\b`, "i");
  const monthMatch = originalTitle.match(monthRegex);

  let showMonth: number | null = null;
  let showDay: number | null = null;

  if (slashMatch) {
    showMonth = parseInt(slashMatch[1], 10);
    showDay = parseInt(slashMatch[2], 10);
  } else if (monthMatch) {
    const mStr = monthMatch[1].toLowerCase().slice(0, 3);
    const mIdx = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(mStr);
    if (mIdx !== -1) {
      showMonth = mIdx + 1;
      showDay = parseInt(monthMatch[2], 10);
    }
  }

  if (showMonth !== null && showDay !== null) {
    if (showMonth === postMonth && showDay === postDay) {
      return { isTonight: true, isFuture: false, isPreview };
    }
    const showDate = new Date(postYear, showMonth - 1, showDay);
    const postMidnight = new Date(postYear, postMonth - 1, postDay);
    if (showDate.getTime() > postMidnight.getTime()) {
      const daysAhead = Math.round((showDate.getTime() - postMidnight.getTime()) / 86400000);
      return { isTonight: false, isFuture: true, isPreview, daysAhead, showMonth, showDay };
    }
    if (showDate.getTime() === postMidnight.getTime()) {
      return { isTonight: true, isFuture: false, isPreview };
    }
    return { isTonight: false, isFuture: false, isPreview, isPast: true, showMonth, showDay };
  }

  // Previews of weekly TV shows (Collision, SmackDown, Dynamite, Raw, NXT, iMPACT) without a future date are for tonight
  if (isPreview) {
    return { isTonight: true, isFuture: false, isPreview: true };
  }

  return { isTonight: false, isFuture: false, isPreview: false };
}

// Helper to remove repetitive clickbait / cliché prefixes and enforce accurate timing words (الليلة vs القادم)
/**
 * A show that already aired is never «الليلة»: «Mila Moore Joins The Dollhouse On 11/12 TNA iMPACT»
 * came out on the 13th titled «… في عرض TNA iMPACT الليلة», which reads as if it is still to come
 * (INCIDENTS #1275). Only «عرض <English show name> الليلة» is touched, so a quote about «الليلة» stays.
 */
export function dropTonightForAiredShow(text: string, postDate?: string, originalTitle?: string): string {
  if (!text || !originalTitle || !analyzeShowTiming(originalTitle, postDate).isPast) return text;
  return text.replace(/(عرض\s+[A-Za-z][A-Za-z0-9!&'.\-]*(?:\s+[A-Za-z0-9!&'.\-]+)*)\s+(?:الليلة|هذه\s+الليلة)(?=\s|$|[،.:؟!])/g, "$1");
}

function cleanHeadlineClichés(title: string, postDate?: string, originalTitle?: string): string {
  if (!title) return title;
  let cleaned = title
    .replace(/^(?:تصريحات\s*نارية|صدمة\s*مدوية|اعترافات\s*صادمة|ليلة\s*نارية|مفاجأة\s*مدوية|مفاجأة\s*كبرى|كارثة\s*حقيقية|فضيحة\s*مدوية|عاجل|حصرياً|خاص)\s*[:.،\-–—]+\s*/i, "")
    .replace(/^(?:تصريح\s*ناري|تصريحات\s*ساخنة|تصريحات\s*صادمة|اعترافات\s*نارية|صدمة\s*كبرى)\s*[:.،\-–—]+\s*/i, "")
    // Purge fake sources claims from headlines if any
    .replace(/(?:و\s*)?(?:أفادت|افادت|أكدت|اكدت|كشفت|أوضحت|اوضحت|ذكرت|علمت)\s+مصادرنا(?:\s+الخاص[ةه])?(?:\s+(?:في|لدى|لموقع)?\s*(?:موقع\s+)?عرب\s*راسلنج)?\s+(?:بأن|بان|أن|ان)?\s*[:.،\-–—]?\s*/gi, "")
    .replace(/مصادرنا\s+الخاص[ةه]/gi, "تقارير صحفية")
    .replace(/مصادرنا/gi, "تقارير صحفية");

  // Show timing analysis
  const timing = originalTitle ? analyzeShowTiming(originalTitle, postDate) : { isTonight: false, isFuture: false, isPreview: false };
  const isPreviewHeadline = /دليل\s*مشاهدة/i.test(cleaned) || /معاينة\s*عرض/i.test(cleaned) || timing.isPreview;

  // Never alter past show results headlines starting with "نتائج عرض"
  if (!cleaned.startsWith("نتائج عرض")) {
    if (timing.isTonight || (isPreviewHeadline && !timing.isFuture)) {
      // Show is TONIGHT / TODAY: "القادم" is strictly prohibited!
      cleaned = cleaned
        .replace(/\s+القادم\s*$/g, " الليلة")
        .replace(/\s+القادم\s+/g, " الليلة ")
        .replace(/\s*بتاريخ\s+\d+(\/\d+|\s+(?:يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر))?/g, " الليلة")
        .replace(/\s*في\s+\d+(\/\d+|\s+(?:يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر))/g, " الليلة")
        .replace(/الليلة\s+الليلة/g, "الليلة");
    } else if (timing.isFuture) {
      // Show is strictly on a FUTURE date
      cleaned = cleaned
        .replace(/\s*بتاريخ\s+\d+(\/\d+|\s+(?:يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر))?/g, " القادم")
        .replace(/\s*في\s+\d+(\/\d+|\s+(?:يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر))/g, " القادم")
        .replace(/القادم\s+القادم/g, "القادم");
      cleaned = farFutureShowDate(cleaned, originalTitle || "", postDate);
    } else {
      cleaned = dropTonightForAiredShow(cleaned, postDate, originalTitle);
      // General news: remove awkward numeric date fragments without falsely adding "القادم"
      cleaned = cleaned
        .replace(/\s*بتاريخ\s+\d+(\/\d+|\s+(?:يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر))?/g, "")
        .replace(/القادم\s+القادم/g, "القادم");
    }
  }

  // Remove prompt leaks & rogue English words from headlines
  cleaned = cleaned
    .replace(/---\s*لا\s*تنسى\s*الفاصل[^\n-]*---/gi, "")
    .replace(/لا\s*تنسى\s*الفاصل\s*بين\s*الأسطر/gi, "")
    .replace(/\s*ولكني\s*STRAIGHT\b/gi, "")
    .replace(/\bSTRAIGHT\b/gi, "");

  // Enforce "Live" retention in show names if present in original title
  if (originalTitle && /\bLive\b/i.test(originalTitle)) {
    if (/\bNXT\s+Live\b/i.test(originalTitle)) {
      cleaned = cleaned.replace(/\bWWE\s+NXT\b(?!\s+Live)/gi, "WWE NXT Live");
      cleaned = cleaned.replace(/(?<!WWE\s+)\bNXT\b(?!\s+Live)/gi, "NXT Live");
    } else if (/\bRAW\s+Live\b/i.test(originalTitle)) {
      cleaned = cleaned.replace(/\bWWE\s+RAW\b(?!\s+Live)/gi, "WWE RAW Live");
    } else if (/\bSmackDown\s+Live\b/i.test(originalTitle)) {
      cleaned = cleaned.replace(/\bWWE\s+SmackDown\b(?!\s+Live)/gi, "WWE SmackDown Live");
    } else if (/\bWWE\s+Live\b/i.test(originalTitle)) {
      cleaned = cleaned.replace(/\bWWE\b(?!\s+Live|\s+NXT|\s+RAW|\s+SmackDown)/gi, "WWE Live");
    }
  }

  cleaned = cleaned.replace(/عرض\s+عرض/g, "عرض").trim();
  return cleaned;
}

// Helper to call Gemini with retry, quota protection & multi-key fallback.
//
// Main model — gemini-3.5-flash-lite (the owner's choice: highest free quota,
// 500 requests/day per key). Quota comes from rotating KEYS, not from switching
// models: GEMINI_API_KEYS is a comma-separated list; when a key's DAILY quota is
// used up it is skipped for the rest of the run and the next key takes over. A
// per-minute 429 waits and retries the same key. (2026-09-24: the single key hit
// its daily quota at ~18:40 UTC and no news was published for hours while every
// run still reported success.)
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
// Only when the main model answers «503 high demand» on every retry: the same request goes to
// these, one after the other, instead of the story waiting hours (2026-09-28: flash-lite
// was overloaded for 3+ hours and no Fightful story was written — INCIDENTS #102). Each model
// has its own quota, so this never spends the main model's. Thinking is off to keep answers
// short like flash-lite's.
const GEMINI_FALLBACK_MODELS = (process.env.GEMINI_FALLBACK_MODELS || "gemini-3.6-flash,gemini-flash-latest,gemini-3.1-flash-lite,gemini-3.8-flash")
  .split(",").map(s => s.trim()).filter(m => m && m !== GEMINI_MODEL);
const DAILY_CALLS_PER_KEY = 480;
// Google retires its models every few months. The main one answering 404 was asked three times on every key and the fallbacks
// were never tried, so the day it goes no news at all would be written — and nobody is there to change the name (INCIDENTS
// #1945). Now a retired model is left for the run and, when every model written above is gone, Google's own list says which to use.
const goneModels = new Set<string>();
const isModelGone = (status: number, body: string) => status === 404 || (status === 400 && /model/i.test(body) && /not found|not supported|deprecated|no longer|retired|shut ?down/i.test(body));
const isKeyRefused = (status: number, body: string) => status === 401 || status === 403 || (status === 400 && !/INVALID_ARGUMENT/.test(body)) || /API[_ ]?key/i.test(body);
/** Newest first, the light ones (biggest free quota) before the others; previews, picture and voice models never. */
export function usableModels(list: { name?: string; supportedGenerationMethods?: string[] }[]): string[] {
  return (list || [])
    .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map(m => String(m.name || "").replace(/^models\//, "").match(/^gemini-(\d+(?:\.\d+)?)-flash(-lite)?$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .sort((a, b) => Number(!!b[2]) - Number(!!a[2]) || Number(b[1]) - Number(a[1]))
    .map(m => m[0]);
}
let listedModels: string[] | null = null;
async function modelsFromGoogle(apiKey: string): Promise<string[]> {
  if (listedModels) return listedModels;
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": apiKey } });
    if (!res.ok) return [];
    listedModels = usableModels(((await res.json()) as any).models).slice(0, 4);
    console.warn(`[Watcher] 🔎 The models written in the code are gone; Google's list says: ${listedModels.join(", ") || "none"}`);
    return listedModels;
  } catch { return []; }
}
const exhaustedKeys = new Set<string>(); // out of the MAIN model's daily quota (the fallbacks have their own)
const invalidKeys = new Set<string>(); // rejected (400/401/403): no model gets it again this run
const fallbackOut = new Set<string>(); // «key|model» pairs out of that fallback's quota
let geminiBlocked = false;
// A fallback over its PER-MINUTE limit still has quota for the day: the request waits and asks again instead of the
// story being dropped for the run (INCIDENTS #1665). Bounded, so a run never hangs on it.
const MAX_FALLBACK_WAITS = 8;
let fallbackWaits = 0;
/** Seconds Google asks to wait in a 429 body («retryDelay: 34s» / «Please retry in 34.2s»), 5–60; 30 when it doesn't say. */
export function retryDelaySeconds(body: string): number {
  const m = body.match(/"retryDelay":\s*"([\d.]+)s"/) || body.match(/retry in ([\d.]+)s/i);
  return Math.min(60, Math.max(5, m ? Math.ceil(Number(m[1])) + 1 : 30));
}

/** True once this run can no longer reach Gemini (every key out of quota, or the
 *  daily safety cap hit). A processPost() failure after this point says nothing
 *  about the article, so callers must NOT mark it processed (INCIDENTS #37). */
/** English editions the last day's stories still lack (INCIDENTS #354): the source page fetched again, a few a run.
 *  Only this bot's own outlet's stories (INCIDENTS #355); Fightful's bot also takes the ones from anywhere else. */
/** The English edition is gone (owner 2026-11-22: «شيله بتاع لغة الموقع وان من كل حاجة نسختين عربي وانجليزي خليها عربي
 *  وبس»; INCIDENTS #1480): no English story is written or caught up. The prompt still asks for the English draft first —
 *  the Arabic story is written from it, and that is how the Arabic quality was tuned — it just isn't saved. */
export const ENGLISH_EDITION = false;

export async function englishCatchUp(outlets: string[] = ["Fightful", ""], limit = 2): Promise<number> {
  if (!ENGLISH_EDITION) return 0;
  try { dedupeEnglishEditions(); pruneDuplicateOrphanEnglish(); syncEnglishFromArabic(); } catch (e: any) { console.warn("[English] sync skipped:", e?.message || e); } // no request: always
  if (geminiQuotaExhausted() || newsBotsPaused()) return 0;
  return catchUpEnglishEditions(queryGemini, sourcePage, limit, outlets).catch((e) => { console.warn("[English] catch-up skipped:", e?.message || e); return 0; });
}
/** The source page of a published story, read again as text. */
export async function sourcePage(url: string): Promise<{ title: string; text: string } | null> {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; ArabWrestlingBot/1.0)" }, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (!res || !res.ok) return null;
    const html = await res.text();
    const title = (html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i) || html.match(/<title>([^<]+)<\/title>/i) || [])[1] || "";
    const main = (html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<div[^>]+class="[^"]*(?:entry-content|article-content|post-content)[^"]*"[\s\S]*?<\/div>\s*<\/div>/i) || [html])[0];
    return { title: title.replace(/&amp;/g, "&").replace(/&#8217;|&#039;/g, "'"), text: htmlToPlainText(main) };
}
/** How much of the day's Gemini requests is already used, 0–1. */
export function geminiDayUsed(): number { return (loadState().apiCallsToday || 0) / (DAILY_CALLS_PER_KEY * Math.max(1, API_KEYS.length)); }

export function geminiQuotaExhausted(): boolean {
  return geminiBlocked || (API_KEYS.length > 0 && API_KEYS.every(k => exhaustedKeys.has(k)));
}

/** What a 429 body says ran out («GenerateRequestsPerDay…=500 (retry in 34s)»): the log tells the day's limit from the minute's. */
export function quotaIds(body: string): string {
  let ids: string[] = [];
  try {
    for (const d of JSON.parse(body)?.error?.details || []) for (const v of d?.violations || []) ids.push([v.quotaId, v.quotaDimensions?.model, v.quotaValue].filter(Boolean).join("="));
  } catch { /* not JSON: the raw text below */ }
  const wait = body.match(/"retryDelay":\s*"([^"]+)"/)?.[1];
  return `${[...new Set(ids)].join(", ") || body.replace(/\s+/g, " ").slice(0, 200)}${wait ? ` (retry in ${wait})` : ""}`;
}

function isDailyQuotaError(body: string): boolean {
  return /per.?day|PerDay|daily|RESOURCE_EXHAUSTED[\s\S]*(?:Day|day)/.test(body);
}

export async function queryGemini(prompt: string, jsonMode: boolean = true, temperature: number = 0.6, maxOutputTokens: number = 2500): Promise<string | null> {
  const state = loadState();

  // Circuit breaker sized to the number of keys (each key: 500 requests/day).
  const dailyCap = DAILY_CALLS_PER_KEY * Math.max(1, API_KEYS.length);
  if ((state.apiCallsToday || 0) >= dailyCap) {
    console.warn(`[Watcher] 🛑 Safety Circuit Breaker: ${state.apiCallsToday}/${dailyCap} Gemini calls today. Pausing AI queries until tomorrow.`);
    geminiBlocked = true;
    return null;
  }

  let minuteWait = 0; // seconds until a fallback that is only over its per-minute limit answers again
  for (const [index, apiKey] of API_KEYS.entries()) {
    if (invalidKeys.has(apiKey)) continue;
    let overloaded = false;
    // A key out of the main model's daily quota still has each fallback's own quota: it skips
    // straight to them (2026-09-28: two of four keys ran out and half the writing power sat idle).
    for (let attempt = 0; attempt < 3 && !exhaustedKeys.has(apiKey) && !goneModels.has(GEMINI_MODEL); attempt++) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature,
              maxOutputTokens,
              ...(jsonMode ? { responseMimeType: "application/json" } : {}),
            },
          }),
        });

        if (res.status === 429) {
          const body = await res.text();
          if (isDailyQuotaError(body) || attempt === 2) {
            exhaustedKeys.add(apiKey);
            console.warn(`[Watcher] 🔑 Gemini key #${index + 1} is out of quota — switching to the next key. [${quotaIds(body)}]`);
            break;
          }
          console.warn(`[Watcher] Rate limit (429, per-minute) on key #${index + 1}; waiting 20s and retrying...`);
          await new Promise(r => setTimeout(r, 20000));
          continue;
        }

        if (!res.ok) {
          const errText = await res.text();
          console.warn(`[Watcher] ${GEMINI_MODEL} returned ${res.status} on key #${index + 1}:`, errText.slice(0, 160));
          if (isModelGone(res.status, errText)) { goneModels.add(GEMINI_MODEL); break; }
          if ((res.status === 400 || res.status === 401 || res.status === 403) && isKeyRefused(res.status, errText)) {
            exhaustedKeys.add(apiKey); // invalid/revoked key: never retry it this run
            invalidKeys.add(apiKey);
            break;
          }
          if (res.status === 503 || res.status === 500) overloaded = true;
          await new Promise(r => setTimeout(r, 3000));
          continue;
        }

        const data: any = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          state.apiCallsToday = (state.apiCallsToday || 0) + 1;
          saveState(state);
          return text;
        }
        console.warn(`[Watcher] ${GEMINI_MODEL} returned no text (finishReason: ${data.candidates?.[0]?.finishReason || "?"}).`);
        break;
      } catch (e: any) {
        console.warn(`[Watcher] Error calling ${GEMINI_MODEL} on key #${index + 1}:`, e.message || e);
        await new Promise(r => setTimeout(r, 3000));
      }
    }
    // The main model is overloaded, or this key is out of its quota: same request, other models, this key.
    if ((overloaded || exhaustedKeys.has(apiKey) || goneModels.has(GEMINI_MODEL)) && !invalidKeys.has(apiKey)) {
      const tried = new Set<string>();
      const others = async () => {
        const left = GEMINI_FALLBACK_MODELS.filter(m => !goneModels.has(m));
        return left.length || !goneModels.has(GEMINI_MODEL) ? left : (await modelsFromGoogle(apiKey)).filter(m => !goneModels.has(m));
      };
      for (let list = await others(), model = list[0]; model; list = await others(), model = list.find(m => !tried.has(m))!) {
        tried.add(model);
        if (fallbackOut.has(`${apiKey}|${model}`)) continue;
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature,
                // a model from Google's own list may not take this switch, so it gets room to think instead
                ...(listedModels?.includes(model) ? { maxOutputTokens: maxOutputTokens * 3 } : { maxOutputTokens, thinkingConfig: { thinkingBudget: 0 } }),
                ...(jsonMode ? { responseMimeType: "application/json" } : {}),
              },
            }),
          });
          if (!res.ok) {
            const body = await res.text().catch(() => "");
            if (isModelGone(res.status, body)) goneModels.add(model);
            console.warn(`[Watcher] Fallback ${model} returned ${res.status} on key #${index + 1}.${body ? ` [${quotaIds(body)}]` : ""}`);
            if (res.status === 429) {
              if (isDailyQuotaError(body)) fallbackOut.add(`${apiKey}|${model}`);
              else minuteWait = Math.min(minuteWait || 60, retryDelaySeconds(body));
            }
            continue;
          }
          const data: any = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            console.log(`[Watcher] ⚡ ${GEMINI_MODEL} ${goneModels.has(GEMINI_MODEL) ? "is retired" : exhaustedKeys.has(apiKey) ? `is out of quota on key #${index + 1}` : "is overloaded"} — written with ${model} instead.`);
            state.apiCallsToday = (state.apiCallsToday || 0) + 1;
            saveState(state);
            return text;
          }
        } catch (e: any) {
          console.warn(`[Watcher] Fallback ${model} failed on key #${index + 1}:`, e.message || e);
        }
      }
    }
  }

  if (minuteWait && fallbackWaits < MAX_FALLBACK_WAITS) {
    fallbackWaits++;
    console.warn(`[Watcher] ⏳ Only a per-minute limit is left in the way; waiting ${minuteWait}s (${fallbackWaits}/${MAX_FALLBACK_WAITS})...`);
    await new Promise(r => setTimeout(r, minuteWait * 1000));
    return queryGemini(prompt, jsonMode, temperature, maxOutputTokens);
  }

  if (API_KEYS.length && API_KEYS.every(k => exhaustedKeys.has(k))) {
    console.error(`[Watcher] ❌ All ${API_KEYS.length} Gemini keys are out of quota — nothing can be written until the quota resets.`);
  }
  return null;
}

// Helper to get formatted Arabic date like "11 سبتمبر 2026"
function getArabicDateFormatted(dateString?: string): string {
  const d = dateString ? new Date(dateString) : new Date();
  const monthsArabic = [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];
  return `${d.getDate()} ${monthsArabic[d.getMonth()]} ${d.getFullYear()}`;
}

// Real mistakes that reached production before being caught and patched downstream
// in sanitizeWrestlingTerms() / the title-validity check — listed here so the model
// avoids them at generation time instead of relying only on being cleaned up
// afterward. Shared by both the main article rewrite and the title-optimizer passes
// below, since the observed failures happened in both. Add a new line here whenever
// a genuinely new *class* of mistake (not a one-off typo) is found; see INCIDENTS.md.
// The editorial rules and every known wrong spelling now live in editorial/
// (style-guide.md + corrections.json) so they can grow without code changes.


// Second-pass AI Tool: Select and craft the ultimate faithful, click-worthy, SEO-optimized title
export async function optimizeTitleForSEOAndCTR(
  originalTitle: string,
  draftTitle: string,
  articleSummary: string,
  isResultsPost: boolean,
  arabicDate: string,
  postDate?: string
): Promise<string> {
  const timing = analyzeShowTiming(originalTitle, postDate);
  let specificTitleRules = "";
  if (isResultsPost) {
    specificTitleRules = `
نوع المقال: **تقرير نتائج وتغطية عرض مصارعة كامل (Full Show Results)**
1. **القاعدة الصارمة الحاسمة: حظر تام وشامل لأي حرق للنتائج في العنوان (Strict Zero-Spoiler Rule)**:
   - **ممنوع بتاتاً منعاً باتاً ذكر اسم الفائز أو الخاسر أو نتيجة أي نزال في العنوان نهائياً!**
   - **ممنوع منعاً باتاً** استخدام كلمات الحسم أو الفوز أو الخسارة في العنوان، مثل:
     (❌ "يهزم", ❌ "يسقط", ❌ "يتفوق على", ❌ "ينتصر على", ❌ "يخسر أمام", ❌ "يحتفظ بلقبه بعد فوزه", ❌ "يتوج بـ", ❌ "تتويج", ❌ "حسم المواجهة", ❌ "يحسم نزاله").
   - **البديل الاحترافي والتشويقي الإلزامي**:
     اذكر أطراف النزالات الكبرى وطبيعة الصراع والتصفيات دون كشف الفائز:
     - بدلاً من: ❌ "رومان رينز يهزم بينتا"
     - اكتب: ✅ "مواجهة نارية بين رومان رينز وبينتا" أو "صدام ملحمي بين رومان رينز وبينتا على لقب العالم" أو "رومان رينز يدافع عن لقبه أمام بينتا".
     - بدلاً من: ❌ "جيفون إيفانز يهزم إل فيسكال ويتأهل لموني إن ذا بانك"
     - اكتب: ✅ "تصفيات مشتعلة وحاسمة لمواجهة موني إن ذا بانك".
2. **أولوية اختيار الأحداث (المين إيفنت والنزالات الكبرى أولاً)**:
   - يجب حتماً أن يركز المانشيت على **الحدث الرئيسي (Main Event)** أو النزالات الكبرى والأحداث المشتعلة دون كشف نتائجها.
3. **قاعدة العروض متعددة الليالي (Multi-Night Events مثل Triplemania أو WrestleMania)**:
   - **احذف التاريخ نهائياً ولا تضعه في العنوان مطلقاً!**
   - ضع رقم الليلة بالعربية: "(الليلة الأولى)" أو "(الليلة الثانية)".
   - الصيغة: "نتائج عرض [اسم العرض] (الليلة الأولى): [وصف مثير ومفصل للحدث الأضخم/الرئيسي دون ذكر الفائز].. و[حدث بارز آخر]"
4. **قاعدة العروض العادية (ذات الليلة الواحدة فقط)**:
   - **يجب حتماً تضمين التاريخ بين قوسين**: (${arabicDate}).
   - الصيغة: "نتائج عرض [اسم العرض] (${arabicDate}): [المواجهة الكبرى بأطرافها دون ذكر الفائز].. و[أبرز الأحداث والتصفيات]"
5. **أسماء الاتحادات والعروض بالإنجليزية حصراً**:
   - أسماء الاتحادات تظل بالإنجليزية دائماً كما هي: (WWE, AEW, TNA, ROH, NJPW, MLW, AAA, CMLL, UFC, Dragon Gate, RevPro, Stardom, OTT). وأي اتحاد آخر يُكتب بالحروف اللاتينية زي المصدر — ممنوع تعريبه («دراغون غيت»، «ريف برو»، «ستاردوم»).
   - أسماء العروض تظل بالإنجليزية دائماً: (مثل WWE RAW, WWE SmackDown, WWE NXT, AEW Dynamite, AEW Collision, AEW Rampage, TNA iMPACT, Triplemania).
   - باقي الكلمات (النتائج، المصارعين، الأحداث، الوصف) بالعربية التامة وبدون أي تشكيل.`;
  } else {
    specificTitleRules = `
نوع المقال: **خبر صحفي مفرد / كواليس / تصريح / تتويج بلقب / إصابة (Breaking News & Exclusive Report)**
- **تحذير حاسم وقاطع**: هذا خبر صحفي مفرد وليس تقرير نتائج عرض! **ممنوع بتاتاً منعاً باتاً استخدام كلمة "نتائج عرض" أو وضع تاريخ العرض بين قوسين في العنوان!**
- **القاعدة الذهبية الحاسمة (نفس وقائع العنوان الأصلي ولكن بفصحى بيضاء مبسطة جدا وواضحة - 100% Faithful Rephrasing)**:
  - العنوان الإنجليزي الأصلي من المصدر: "${originalTitle}"
  - **مهمتك الأساسية**: صياغة العنوان العربي ليكون **إعادة صياغة بفصحى بيضاء بسيطة وأمينة 100% لنفس وقائع العنوان الأصلي بدقة**:
    - انقل نفس أطراف الحدث بالكامل (من عاد؟ من فاز؟ من تحالف مع من؟ في أي مواجهة؟).
    - **ممنوع منعاً باتاً** حذف أي طرف أو تفصيل مذكور في العنوان الأصلي.
    - **استثناء قوائم النزالات (عنوان قصير حتى 100 حرف)**: لو العنوان الأصلي قائمة فيها أكتر من 3 أجزاء (نزال كذا، نزال كذا، استمرار بطولة كذا، وعودة فلان)، اكتب أهم جزئين بس (النزال على اللقب الأكبر أو أهم عودة) والباقي بكلمة جامعة زي «وعودة ويل أوسبراي» أو «ونزالات أخرى»، والعنوان كله لا يزيد عن 100 حرف. ✅ "مرسيدس موني تدافع عن بطولة AEW للسيدات في نزال بلا قوانين وعودة ويل أوسبراي يوم 2 ديسمبر" مش ❌ "نزال بلا قوانين على بطولة AEW للسيدات، نزال على بطولة TBS، استمرار بطولة Continental Classic، وعودة ويل أوسبراي في عرض…" (INCIDENTS #1566).
    - **ممنوع تربط معلومتين بـ«بسبب» أو «لأن» إلا لو العنوان الأصلي نفسه بيقول إن الأولى سبب التانية** (because / due to / over). لو العنوان الأصلي بيقول «They Also Have…» أو «, Also…» فدي معلومة تانية منفصلة: اكتبها بعد «،» أو «و». مثال: "No Reason To Sign With MLW, They Also Have A Clause That Says You Can't Wrestle For GCW" ← ✅ "لا يوجد سبب للتوقيع مع اتحاد MLW، وعقوده تمنع المشاركة في عروض GCW" مش ❌ "لا يوجد سبب للتوقيع مع MLW بسبب بند يمنع…" (INCIDENTS #1192).
    - **لو العنوان الأصلي فيه خبرين ("X Denies…, Y Named Interim GM") اكتب الجزئين بنفس الصيغة: فعل + فعل**: ✅ "ري ميستيريو ينفي اتهامات الخيانة في عرض AAA ودوريان رولدان يصبح مديرا عاما مؤقتا" مش ❌ "ري ميستيريو ينفي اتهامات الخيانة… وتعيين دوريان رولدان…" (بعد الفعل «وتعيين» بتتقرا كأن ميستيريو بينفي التعيين كمان) (INCIDENTS #1318).
    - **ممنوع منعاً باتاً** اختلاق أي أحداث أو استبدال الوقائع بعبارات تهويل كاذبة فارغة (مثل: ❌ "يفاجئ الجميع", ❌ "عودته الصاعقة", ❌ "زلزال", ❌ "صدمة مدوية", ❌ "يهز الحلبات").
    - **مثال حي للتطبيق الصحيح**:
      - العنوان الأصلي: "El Grande Americano Returns To WWE Raw, Teams With Stephanie Vaquer In Mixed Tag Action"
      - ❌ عنوان تهويلي محظور: "إل غراندي أمريكانو يفاجئ الجميع ويسجل عودته الصاعقة في عرض WWE RAW"
      - ✅ **العنوان البسيط الواضح الأمين المعتمد**: "إل غراندي أمريكانو يعود إلى عرض WWE RAW ويتحالف مع ستيفاني فاكير في مواجهة مختلطة"
    - **العنوان لازم يذكر اسم الشخص صاحب الخبر من غير لف ودوران (شرط إلزامي)**: ابدأ العنوان باسم المصارع أو المسؤول صراحة، ممنوع تبدأ بعبارة مبهمة زي ❌ "نجم WWE..." أو ❌ "نجم TNA..." أو ❌ "مصادر..." أو ❌ "أبطال AEW العالمي للفرق: ..." (لو العنوان الأصلي بيبدأ بلقب زي "AEW World Tag Team Champions:" اكتب أسماءهم من الخبر: ✅ "ذا يانغ باكس: ...") أو ❌ "تطورات مهمة حول..." أو ❌ "أنباء عن..." من غير ذكر الاسم، وممنوع عنوان عام من غير اللي هيحصل فعلاً (اكتب ✅ "تقارير: بروس بريتشارد يترك منصبه في WWE بعد WrestleMania 43" مش ❌ "تطورات مهمة حول مستقبل بروس بريتشارد في WWE").
- **قاعدة أسماء الاتحادات والعروض (تظل بالإنجليزية حصراً بدون ترجمة ولا تعريب)**:
  - أسماء الاتحادات لا تُترجم ولا تُعرّب وتظل بالإنجليزية دائماً كما هي: (WWE, AEW, TNA, ROH, NJPW, MLW, AAA, CMLL, GCW, UFC, Dragon Gate, RevPro, Stardom, OTT). وأي اتحاد آخر يُكتب بالحروف اللاتينية زي المصدر — ممنوع تعريبه («دراغون غيت»، «ريف برو»، «ستاردوم»).
    - ممنوع نهائياً كتابة: "دبليو دبليو إي" أو "إيه إي دبليو" أو "تي إن إيه" أو "نيو جابان".
    - اكتب دائماً: WWE, AEW, TNA, NJPW, MLW.
  - أسماء العروض التابعة للاتحادات تظل بالإنجليزية دائماً:
    - مثل: WWE RAW, WWE SmackDown, WWE NXT, AEW Dynamite, AEW Collision, AEW Rampage, TNA iMPACT, AEW All In, WrestleMania, Royal Rumble, SummerSlam.
    - ممنوع نهائياً كتابة: "الرو", "راو", "سماكداون", "ديناميت", "كوليجن", "إمباكت".
    - اكتب دائماً: WWE RAW, WWE SmackDown, AEW Dynamite, AEW Collision, TNA iMPACT.
- **باقي عناصر العنوان (المصارعين، الأحداث، البطولات، الألقاب، الأفعال، التفاصيل)**:
  - تُترجم وتُكتب باللغة العربية الصحفية الرياضية الحصرية والمثيرة بدون كليشيهات مستهلكة:
  - **حظر تام وتجريم الكليشيهات والبادئات المكررة (Crucial Anti-Cliché & Variety Rule)**:
    - **ممنوع بتاتاً منعاً باتاً** تكرار أو استخدام البادئات المبتذلة المستهلكة مثل:
      - ❌ "تصريحات نارية.."
      - ❌ "صدمة مدوية.."
      - ❌ "ليلة نارية.."
      - ❌ "اعترافات صادمة.."
      - ❌ "مفاجأة كبرى.." / "مفاجأة مدوية.."
      - ❌ "عاجل.." / "حصرياً.." / "كارثة حقيقية.."
    - ممنوع تكرار نفس النمط أو البدء بكلمتين متكررتين في كل خبر. تجنب نهائياً صيغة [كلمة كليشيه].. [الخبر].
  - **حظر الترجمة الحرفية الآلية الركيكة (Google Translate Style) وصياغة العنوان كصحفي بشري محترف (حاسمة جداً)**:
    - **ممنوع بتاتاً منعاً باتاً الترجمة الحرفية الساذجة للعبارات والمجازات الإنجليزية**:
      - ❌ "فيلم حركة حي" / "أفلام الأكشن الحية" -> ✅ "أفلام الأكشن" (live action = أفلام بممثلين حقيقيين، ليست «أمام الجماهير»)
      - ❌ "سأمارس المصارعة مجانا ولكنهم يجب أن يدفعوا لي مقابل السفر" -> ✅ "سبيدبول مايك بيلي: مستعد للمصارعة بالمجان.. ولكن بشرط دفع تكاليف السفر"
      - ❌ "يتوعد بركل رأس راندي أورتن بعنف" -> ✅ "كودي رودز: لن أتردد في سحق راندي أورتن بالضربة القاضية مجدداً"
      - ❌ "كل الطرق تقود إلي" -> ✅ "بارون كوربين يهدد تريك ويليامز: كل الطرق ستقودك لمواجهتي"
      - ❌ "مباراة السلال" -> ✅ "نزال السلالم"
      - ❌ "يعيش داخل عقده" (من "lives inside his own head") -> ✅ "يعيش داخل رأسه" — "head/mind" هنا معناها الرأس/العقل، ليست "عقد" (contract) ولا "عقدة"؛ ترجم التعبير بمعناه وراجع كل كلمة تقابل كلمة مشتركة المعنى
      - ❌ ترك أي كلمة إنجليزية داخل العنوان (مثل: STRAIGHT) -> ✅ ممنوع تماماً وجود أي كلمة إنجليزية داخل العنوان إلا اسم الاتحاد واسم العرض!
    - **قاعدة حاسمة لترجمة صيغة الشرط الافتراضي الإنجليزية "If [Subject] Could [Verb], We/They Would [Verb]"**:
      - هذه الصيغة تعبّر عن **استعداد/رغبة افتراضية** إذا سنحت الفرصة، وليست سؤالاً عن "القدرة" الجسدية أو المادية — **ممنوع منعاً باتاً ترجمة "Could" هنا إلى "استطاع" أو "قدر" وترجمة "We Would" إلى "فسوف نفعل" أو "سنقوم بذلك"** لأنها ترجمة حرفية ركيكة تُفقد الجملة معناها الطبيعي بالعربية.
      - ❌ العنوان الأصلي: "Mark Shapiro: If UFC Could Do Another White House Event Next Year, We Would" -> ❌ ترجمة ركيكة محظورة: "مارك شابيرو: إذا استطاع UFC إقامة حدث آخر في البيت الأبيض العام القادم فسوف نفعل"
      - ✅ **الصياغة الصحيحة الطبيعية**: "مارك شابيرو: إذا أتيحت لـUFC فرصة إقامة فعالية أخرى في البيت الأبيض العام المقبل، فسنفعل ذلك"
      - استخدم دائماً في هذه الصيغة تعبيرات طبيعية مثل: "إذا أتيحت له/لهم الفرصة.. فسيفعل ذلك"، "إذا سنحت الفرصة مجدداً.. لن يتردد"، "لو قُدّر له ذلك.. سيكررها".
    - **الصياغة يجب أن تكون بأسلوب محرر صحفي بشري محترف؛ فصحى بيضاء مبسطة جدا بكلمات يومية سهلة، قصيرة، ومفهومة من القراءة الأولى، بلا عامية وبلا كلمات ثقيلة (القسم 0 في دليل التحرير)**.
  - **قاعدة أسماء المصارعين الصارمة (بالعربية دائماً وحصراً وممنوع نهائياً بالإنجليزية)**:
    - **ممنوع منعاً باتاً كتابة اسم أي مصارع أو نجم باللغة الإنجليزية في العنوان مطلقاً!**
    - الوحيد المسموح به بالإنجليزية فقط هو اسم الاتحاد (WWE, AEW, TNA) أو اسم العرض (WWE RAW, WWE SmackDown).
    - جميع أسماء المصارعين والنجوم تُكتب بالعربية حصراً وبالتعريب الصوتي الفصيح:
      - **Kenny Omega** يُكتب بالعربية حصراً: **كيني أوميغا** (ممنوع منعاً باتاً كتابة: "كيني أوميدا" أو "أوميدا"؛ اسمه المعتمد حصراً هو: **كيني أوميغا**).
      - **Giulia** تُكتب بالعربية حصراً: **جوليا** (ممنوع منعاً باتاً كتابة: "جيليا" أو "جولياس"؛ اسمها المعتمد حصراً هو: **جوليا**).
      - **Speedball Mike Bailey** يُكتب بالعربية حصراً: **سبيدبول مايك بيلي** (ممنوع: "سبيدبال" أو "مايك بايلي").
      - **Baron Corbin** يُكتب بالعربية حصراً: **بارون كوربين**.
      - **Tyler, The Creator** يُكتب: **تايلر ذا كرييتور** (ممنوع منعاً باتاً استبداله بأي اسم فنان آخر مثل ليل ياتي؛ انقل الأسماء بدقة وأمانة تامة).
      - **El Grande Americano** يُكتب حصراً: **إل غراندي أمريكانو** (ممنوع منعاً باتاً ترجمته إلى "الأمركنو الكبير" أو "الأمريكي الكبير"!).
      - **AJ Lee** تُكتب بالعربية: **إيه جيه لي**
      - **AJ Styles** يُكتب بالعربية: **إيه جيه ستايلز**
      - **CJ Perry** تُكتب بالعربية: **سي جيه بيري**
      - **Orange Cassidy** يُكتب: **أورانج كاسيدي**
      - **Dean Malenko** يُكتب: **دين مالينكو**
      - **Women's Division** يُترجم حصراً: **قسم السيدات** (ممنوع منعاً باتاً كتابة: "قسم النساء")
      - R-Truth يُكتب بالعربية دائماً: **ار تروث**
      - CM Punk يُكتب بالعربية: **سي ام بانك**
      - LA Knight يُكتب بالعربية: **ال ايه نايت**
      - MJF يُكتب بالعربية: **ام جيه اف**
      - MVP يُكتب بالعربية: **ام في بي**
      - أندرادي أو أندرادي إل إيدولو (Andrade / Andrade El Idolo - **ممنوع منعاً باتاً كتابة "انقرادي" أو "أنقرادي"**)
      - **Swerve Strickland** يُكتب بالعربية حصراً: **سويرف ستريكلاند** (ممنوع منعاً باتاً كتابة: "سوير ستريكلاند" أو "سوري ستركلند" أو "سويرف ستركلند"؛ اسمه المعتمد حصراً هو: **سويرف ستريكلاند**).
      - **Adam Copeland** يُكتب بالعربية حصراً: **آدم كوبلاند** (ممنوع كتابة: "أدم كوبلند").
      - **Money In The Bank** تُكتب بالعربية حصراً: **موني إن ذا بانك** (ممنوع منعاً باتاً كتابة: "موني إن دي بانك" أو "ماني إن دي").
      - **Lil Yachty** يُكتب بالعربية حصراً: **ليل ياتي** (ممنوع منعاً باتاً كتابة: "ليل ياشتي" أو "ليلت ياشتي"؛ اسمه المعتمد حصراً هو: **ليل ياتي**).
      - **Deonna Purrazzo** يُكتب بالعربية حصراً: **ديونا بورازو** (ممنوع منعاً باتاً كتابة: "ديونا بوراكزو" أو "بوراتزو").
      - **Tony Schiavone** يُكتب بالعربية حصراً: **توني شيفاني** (ممنوع منعاً باتاً كتابة: "توني كيفاني" أو "سكيافوني").
      - **Paige** يُكتب بالعربية حصراً: **بايج** (ممنوع منعاً باتاً كتابة: "بايد" أو "بيج" أو "بيدج"؛ اسمها المعتمد حصراً هو: **بايج**).
      - **Natalya / Nattie / Natty** يُكتب بالعربية حصراً: **ناتاليا** (ممنوع منعاً باتاً كتابة: "ناتي" أو "نتاليا"؛ اسمها المعتمد حصراً هو: **ناتاليا**).
      - **Logan Paul** يُكتب بالعربية حصراً: **لوغان بول** (ممنوع منعاً باتاً كتابة: "لغان بول" أو "لوجن بول" أو "لوجان بول"؛ اسمه المعتمد حصراً في الموقع هو: **لوغان بول**).
      - **Rising Stars of Women’s Wrestling**: اسم هذا الاتحاد يُكتب بالإنجليزية كما هو تماماً دون ترجمة أو تعريب (اكتب: **Rising Stars of Women’s Wrestling** وممنوع منعاً باتاً ترجمته أو تجزئته أو كتابة بطولة السيدات في اسمه).
      - **NJPW Road to Destruction / NJPW Destruction**: اسم العرض وجولة **NJPW Road To Destruction** و**Destruction in Kobe** يُكتب بالإنجليزية حصراً دون ترجمة أو تعريب (ممنوع منعاً باتاً ترجمته إلى "ديستركشن" أو "الدمار"؛ اكتب دائماً: **NJPW Road To Destruction** أو **Destruction in Kobe**).
      - سيث رولينز (Seth Rollins - ممنوع منعاً باتاً كتابة ستيف رولينز)، سولو سيكوا (Solo Sikoa)، كودي رودز، رومان رينز، جون سينا، داميان بريست، درو ماكنتاير، ليف مورغان، ستيفاني فاكير، دومينيك ميستيريو، ري ميستيريو.
  - **قاعدة مصطلحات Roster و Free Agency (حاسمة وإلزامية)**:
    - **Roster** = **قائمة** (ممنوع كتابة: "روستر" أو "قائمة عرض"؛ الصحيح: "قائمة WWE SmackDown" أو "قائمة WWE RAW").
    - **Free Agency / Free Agent** = **مصارع حر / مصارعة حرة (بدون عقد)** (ممنوع منعاً باتاً كتابة: "الوكالة الحرة" أو "الوكلاء الأحرار"؛ بل اكتب بلغة عربية صحفية طبيعية وواضحة: "مصارع حر" أو "من كونها مصارعة حرة" أو "بعد أن كانت مصارعة حرة"). **لكن لو الشخص مش مصارع (مذيعة/مذيع حلبة/مدير/منتج/معلق) اكتب "حر/حرة في التعاقد" ولا تكتب أبداً "مصارع/ة" — لا تغيّر وظيفة الشخص.**
    - مثال صحيح: "انتقلت بايج إلى قائمة WWE SmackDown من كونها مصارعة حرة" ✅
    - مثال محظور: "بايج تنتقل إلى قائمة WWE SmackDown من الوكالة الحرة" ❌
  - **قاعدة مصطلحات القصص والفرق ونسبة الكلام (INCIDENTS #167)**:
    - **program** في المصارعة = **قصة** أو **صراع** (ممنوع كتابة "برنامجهما" أو "برنامج رئيسي" بمعنى القصة).
    - **Cage & Cope** و**X & Y** = فريق واحد: «فريق كريستيان كيج وآدم كوبلاند»؛ ونزال ثلاثي بين فرق يتكتب: «على فريق كريستيان كيج وآدم كوبلاند وفريق إف تي آر» (ممنوع: «فريقي كيج وآدم كوبلاند وإف تي آر»).
    - لو المصدر بينقل عن شخص أو برنامج (مثلاً Self Made Pro في برنامج BackupHangman Radio) اذكره بالاسم: «وفقا لما كشفه Self Made Pro عبر برنامج BackupHangman Radio» (ممنوع «أوضحت الكواليس» أو «وفقا لكواليس العروض» كفاعل مجهول).
    - **كل فعل لصاحبه في المقابلات الطويلة**: قبل ما تلخص حكاية فيها أكتر من شخص، حدد من المصدر مين اقترح ومين رفض ومين اتصل. «He told me it can't be done… so I talked to Babo» = المتكلم هو اللي تواصل مع بابو والمدير كان شايف إنه غير ممكن، مش «وافق المدير وتواصل مع بابو» (INCIDENTS #2031).
  - **قاعدة الأمانة للمصدر في أخبار الوفاة والأسماء الحقيقية (INCIDENTS #186)**:
    - ممنوع تضيف أي عبارة مش موجودة في المصدر، وخصوصًا في أخبار الوفاة والتأبين: ممنوع «تمنوا له التوفيق» أو «الشفاء العاجل» لشخص متوفي.
    - **real name X** = «واسمه الحقيقي X» بعد الاسم وفاصلة: «باك، واسمه الحقيقي بنجامين ساتيرلي» (ممنوع «باك الحقيقي بنجامين ساتيرلي»).
  - **قاعدة الأرقام داخل النص (INCIDENTS #188)**:
    - المبالغ والأعمار والسنين والأرقام الكبيرة تتكتب **بالأرقام** زي ما هي في المصدر: «1501.51 دولار»، «48 عاما»، «2026». ممنوع تحويلها لكلمات («ألفا وخمسمائة وواحدا وخمسين… وفلسين») لأنها بتغلط الرقم.
    - «make it to / make the show / make [event]» معناها «يلحق بـ / يشارك في / يحضر»، مش «يقيم» ولا «يضمن إقامة»: «Kenny Omega Made Special Accommodations To Make AEW Tribute» ← «كيني أوميغا يجري ترتيبات خاصة للمشاركة في العرض التكريمي» (INCIDENTS #203).
    - «put [someone] over» معناها «خسر أمامه عن قصد عشان يرفع من شأنه»، مش «منحه الأفضلية» ولا «خسّره» (INCIDENTS #217).
    - الموجزات («Fight Size» وأمثالها، سطور كتير صغيرة): كل سطر تنقله بفاعله ومعناه زي ما هو، ومن غير ما تحذف اسم الشخص اللي عمل الحاجة. «Rusev took to social media to SHOOT HARD on EA FC 27» ← «هاجم روسيف لعبة EA FC 27 بشدة»، مش «أبدى رأيه عبر حساباته في اللعبة» (INCIDENTS #208). ومنشور على مواقع التواصل («MJF praises Queen Aminata») مش «من أبرز لحظات عرض AEW Dynamite»، ومتنسبش احتفال أو خبر لـ«الاتحاد» لو المصدر ماقالش مين؛ وعنوان الموجز يذكر أهم خبرين بفاعلهم («اتحاد GCW يعلن عودة عرضه السنوي ليلة رأس السنة وام جيه اف يشيد بكوين أميناتا»)، مش «وأبرز مقتطفات عرض X» (#985).
    - انقل الرقم من المصدر حرفيًا، من غير تقريب ولا تغيير.
    - عنوان الموجز اللي بيجمع خبرين: كل خبر بفاعله وفعله، عشان القارئ ميفتكرش إن الاتحاد الأول عمل التاني. «AEW To Stream On Twitch Before Blood & Guts, WWE RAW Highlights» ← «AEW يعود للبث على Twitch قبل Blood & Guts وقائمة WWE لأبرز لقطات RAW»، مش «AEW يبث على Twitch قبل Blood & Guts وأبرز لقطات WWE RAW» (INCIDENTS #893).
    - «addressing [someone]» معناها «تحدث إلى / وجّه كلامه إلى»، مش «اعترض على»: «Zayn opened the show by addressing Adam Pearce» ← «بدأ العرض بحديث سامي زين إلى آدم بيرس» (INCIDENTS #893).
  - **قاعدة إلزامية ذكر اسم الاتحاد قبل اسم أي عرض مباشرة (Mandatory Promotion Prefix)**:
    - ممنوع نهائياً كتابة اسم أي عرض بدون ذكر اسم الاتحاد قبله مباشرة (اكتب دائماً: عرض WWE RAW، عرض WWE SmackDown، عرض AEW Collision، عرض TNA iMPACT).
  - **قاعدة اللغة العربية المبسطة والحديثة (حظر الألفاظ التراثية والغريبة والأخطاء الإملائية)**:
    - **ممنوع بتاتاً استخدام كلمة "يستذكر"** نهائياً؛ استخدم دائماً اللفظ الشائع والمفهوم لكل القراء: **"يتذكر"** أو **"يسترجع ذكريات"**.
    - تجنب الأخطاء الإملائية الشائعة في رسم الهمزات (مثل: اكتب "يتذكر لقاءه" بنصب الهمزة على السطر لأنها مفعول به، وممنوع كتابة "لقائه" أو "لقاؤه" في هذا الموضع).
    - ممنوع صيغ التثنية الغريبة (❌ "نجلا الأسطورة", ❌ "ابنا ستينغ"؛ اكتب دائماً: "أبناء الأسطورة ستينغ").
  - **قاعدة أسماء الفرق والعصابات (حظر التعريب الصوتي الشاذ والكلمات الغريبة)**:
    - اكتب أسماء الفرق المعروفة بوضوح: (فريق الإخوة فاغنر، فريق وار رايدرز، فريق ذا بلودلاين، فريق ذا جادجمنت داي، فريق ذا نيو داي).
    - **ممنوع بتاتاً كتابة كلمات معربة صوتياً تبدو كأنها كلام هندي أو غير مفهوم** (مثل: ❌ "ديماند" أو ❌ "نيوليف").
    - اكتب دائماً أسماء النجوم صراحة: "الثلاثي ريكوشيه وبيشوب كاون وتوا ليونا"، و"سويرف ستريكلاند وكوفي واوستن كريد"، وإذا ذكرت اسم الفريق اكتبه بوضوح مقروناً بالإنجليزية: (فريق The Demand / فريق New Level).
  - **قاعدة أسماء الألقاب والبطولات بالعربية الخالصة ودون تكرار اسم الاتحاد**:
  ${timing.isTonight || (timing.isPreview && !timing.isFuture) ? `- 🚨 **قاعدة توقيت العروض الحاسمة (العرض يُقام الليلة/اليوم - Strict Rule)**:
    - هذا العرض يقام **الليلة** (${arabicDate}) وليس في موعد مستقبلي!
    - **ممنوع منعاً باتاً كتابة كلمة "القادم" نهائياً في أي عنوان من العناوين المرشحة!**
    - استخدم بدلاً منها **"الليلة"** أو اكتب اسم العرض مباشرة دون إضافات:
      - ✅ مثال صحيح: "دليل مشاهدة وتفاصيل وموعد انطلاق عرض AEW Collision الليلة"
      - ✅ مثال صحيح: "كل ما تريد معرفته عن مواجهات وتفاصيل عرض AEW Collision الليلة"
      - ❌ ممنوع تماماً ومرفوض: "عرض AEW Collision القادم"` : timing.isFuture ? `- **قاعدة العروض القادمة (Upcoming Show Rule)**:
    - إذا كان الخبر يتحدث عن ظهور مصارع في العرض التالي أو تحديد نزال في العرض القادم (مثل: Sami Zayn To Appear On 9/18 WWE SmackDown أو Match Set For 9/23 AEW Dynamite):
    - **وضح دائماً وبشكل طبيعي وسلس أنه "العرض القادم"** بدلاً من الاكتفاء بالصيغ الرقمية الجافة (مثل: "سامي زين يظهر في عرض WWE SmackDown القادم"، أو "مواجهة نارية في عرض AEW Collision القادم").${(timing.daysAhead ?? 0) > 7 ? ` 🚨 لكن العرض ده بعد أكتر من أسبوع (يوم ${arabicDayOrdinal(timing.showDay!)} من ${AR_MONTH_NAMES[timing.showMonth! - 1]})، فممنوع "القادم" في العنوان والمتن: اكتب "يوم ${arabicDayOrdinal(timing.showDay!)} من ${AR_MONTH_NAMES[timing.showMonth! - 1]}".` : ""}` : `- **قاعدة ذكر العروض**: اذكر اسم العرض مسبوقاً باسم الاتحاد دون إضافة كلمة "القادم" إلا إذا كان العرض مجدولاً لموعد مستقبلي.`}
  - **ممنوع بتاتاً استخدام التشكيل نهائياً في العنوان** (بدون فتحة أو ضمة أو كسرة أو تنوين أو سكون أو شدة).`;
  }

  const titleOptimizerPrompt = `أنت رئيس قسم التحرير لموقع "عرب راسلنج" (arab-wrestling.com).

المهمة الصحفية الإلزامية:
العنوان الأصلي من المصدر (Fightful):
"${originalTitle}"

مسودة العنوان الحالية:
"${draftTitle}"

المطلوب الأساسي:
صياغة العنوان العربي ليكون **واضحاً، مفهوماً جداً، ومباشراً كعناوين موقع Fightful العالمي تماماً**:
1. **⚠️ القانون الأول والأهم: كل العناوين المرشحة يجب أن تُبنى من عنوان Fightful الأصلي مباشرة — وليس من ملخص المقال!**
   - العنوان الأصلي: **"${originalTitle}"**
   - ملخص المقال أدناه للسياق فقط، **لا تستخدمه لتغيير وقائع العنوان أو استبدال أسماء أو أحداث بتفاصيل من المحتوى**.
   - **مثال حي على الخطأ الشائع المحظور**:
     - العنوان الأصلي: "8-Man Tailgate Brawl, Jack Perry Vs. Katsuyori Shibata Set For AEW All Out"
     - ❌ **خاطئ** (أخذ التفاصيل من المقال): "فريق بانغ بانغ غانغ يطلق تحديا ضد فريق ديث رايدرز في نزال عشاري ضمن AEW All Out"
     - ✅ **صحيح** (مبني من العنوان الأصلي): "جاك بيري يواجه كاتسوياري شيباتا في نزال ثماني المقاتلين بعرض AEW All Out"
2. **الوضوح التام والمباشر (Fightful Style)**: العنوان يجب أن يوضح الخبر ومجرياته بدقة من القراءة الأولى دون أي غموض أو لف أو دوران.
3. **الأمانة التامة لوقائع العنوان الأصلي ودقة التوقيت الزمني**:
   - ممنوع إضافة أي وقائع أو تفاصيل أو تكهنات لم ترد في العنوان الأصلي.
   - **إعلان قادم يبقى قادما في العنوان**: لو العنوان الأصلي فيه «to be announced» أو «will be revealed» أو «set to reveal» فالكشف لم يحدث بعد: اكتب «سيكشف/سيعلن… يوم الاثنين» أو «موعد الكشف عن…»، لا «يكشف عن المشاركين» كأنه حصل (حصل فعليا: «Continental Classic Participants To Be Announced At Halftime Of Monday Night Football» اتكتب «اتحاد AEW يكشف عن المشاركين في بطولة Continental Classic» والأسماء لسه ماتعلنتش).
   - **قاعدة توقيت العروض (الليلة vs القادم)**:
${timing.isTonight || (timing.isPreview && !timing.isFuture) ? `     - 🚨 هذا العرض يقام **الليلة** (${arabicDate})، ممنوع منعاً باتاً كتابة "القادم"! اكتب "الليلة" أو اذكر اسم العرض فقط دون إضافات (مثال: "دليل مشاهدة وتفاصيل وموعد انطلاق عرض AEW Collision الليلة").` : timing.isFuture ? `     - إذا كان الخبر يتحدث عن ظهور مصارع في العرض الأسبوعي التالي أو نزال قادم: اكتب بوضوح وسلاسة "في عرض [الاتحاد والعرض] القادم".${(timing.daysAhead ?? 0) > 7 ? ` 🚨 لكن العرض ده بعد أكتر من أسبوع، فاكتب "يوم ${arabicDayOrdinal(timing.showDay!)} من ${AR_MONTH_NAMES[timing.showMonth! - 1]}" بدل "القادم".` : ""}` : `     - اذكر اسم العرض مسبوقاً باسم الاتحاد دون استخدام كلمة "القادم" إلا للعروض المستقبلية المؤكدة.${timing.isPast ? ` 🚨 العرض ده اتذاع خلاص (${timing.showDay}/${timing.showMonth}): ممنوع كلمة "الليلة" عنه في العنوان والمتن — اكتب "في عرض [اسم العرض]" أو "في عرض [اسم العرض] الذي أقيم يوم [اليوم والشهر]".` : ""}`}
   - إذا كان العنوان الأصلي يحتوي على نزال محدد، اذكره بالأسماء الصريحة والمباشرة واسم العرض بدقة.
   - إذا كان العنوان الأصلي يحتوي على تصريح لمصارع، اذكر اسم المصارع والاقتباس بوضوح بين علامتي تنصيص.
   - اسم الهتاف أو الشعار يُكتب في العنوان بين علامتي تنصيص كما في الخبر (هتاف "What?" وليس «هتاف ما»).
   - إذا كان العنوان الأصلي يحتوي على حدث أو إصابة أو ظهور، اذكره مباشرة كما هو (مثل: "تيفاني ستراتون تتعرض لسقوط مخيف فوق الحبل العلوي").
4. **فصحى بيضاء مبسطة جدا (القسم 0 في دليل التحرير)**: كلمات يومية سهلة وجملة قصيرة يفهمها أي قارئ من أول قراءة، فصحى سليمة بلا أي كلمة عامية وبلا أي كلمة ثقيلة أو أدبية.

قم بصياغة 4 خيارات عناوين واضحة ومفهومة ومباشرة تماماً:
1. صياغة مباشرة ودقيقة تنقل عنوان Fightful بوضوح تام.
2. صياغة بسيطة تبرز الأطراف والعرض والتاريخ بدقة.
3. صياغة إخبارية واضحة تركز على الفعل والحدث.
4. صياغة تجمع بين الوضوح الصحفي التام والأمانة للأصل.

ثم اختر العنوان الأكثر وضوحاً وفهماً ومطابقة لأسلوب Fightful المباشر ليكون "العنوان النهائي" (champion_title).

القواعد الصارمة الملزمة لجميع العناوين:
${specificTitleRules}
${editorialGuideForPrompt(`${originalTitle}\n${articleSummary}`)}
ملخص ومحتوى المقال:
${articleSummary.slice(0, 3000)}

تاريخ العرض (لنتائج العروض فقط): ${arabicDate}

أخرج النتيجة حصراً بتنسيق JSON:
{
  "candidates": [
    { "angle": "صياغة مباشرة ودقيقة كالمصدر", "title": "..." },
    { "angle": "صياغة تبرز الأطراف والعرض", "title": "..." },
    { "angle": "صياغة إخبارية واضحة", "title": "..." },
    { "angle": "صياغة بسيطة ومتوازنة", "title": "..." }
  ],
  "champion_title": "العنوان الأوضح والأكثر إيضاحاً للخبر بأسلوب Fightful المباشر"
}`;

  try {
    const resText = await queryGemini(titleOptimizerPrompt, true);
    if (resText) {
      const parsed = safeParseJson<{ candidates?: Array<{ angle: string; title: string }>; champion_title?: string; best_title?: string }>(resText);
      if (parsed) {
        if (Array.isArray(parsed.candidates) && parsed.candidates.length > 0) {
          console.log(`[Watcher] 🥊 Headline Tournament - 6 Candidates Generated:`);
          parsed.candidates.forEach((c, idx) => {
            console.log(`  [${idx + 1}] (${c.angle}): "${c.title}"`);
          });
        }
        let winningRaw = parsed.champion_title || parsed.best_title;
        // «أسطورة WWE يلمح…» won while two candidates named JBL (2026-11-30, INCIDENTS #1572): a champion with a
        // headline-only mistake gives way to the first candidate without one
        if (winningRaw && headlineFlaws(winningRaw).length && Array.isArray(parsed.candidates)) {
          const clean = parsed.candidates.map(c => String(c?.title || "").trim()).find(c => c.length > 10 && !headlineFlaws(c).length);
          if (clean) { console.log(`[Watcher] ↪️ Champion headline has ${headlineFlaws(winningRaw).join(", ")} — using "${clean}"`); winningRaw = clean; }
        }
        if (winningRaw && winningRaw.trim().length > 10) {
          let winner = cleanHeadlineClichés(sanitizeWrestlingTerms(winningRaw.trim()), postDate, originalTitle);
          if (isResultsPost) {
            winner = sanitizeResultsTitleSpoilers(winner);
          }
          console.log(`[Watcher] 🏆 Champion Headline Selected: "${winner}"`);
          return winner;
        }
      }
    }
  } catch (e) {
    console.warn("[Watcher] Title tournament pass skipped, using draft title:", e);
  }

  let finalTitle = cleanHeadlineClichés(sanitizeWrestlingTerms(draftTitle), postDate, originalTitle);
  if (isResultsPost) {
    finalTitle = sanitizeResultsTitleSpoilers(finalTitle);
  }
  return finalTitle;
}

/** Mistakes a headline has on its own, whatever the story says (INCIDENTS #1572). */
const HEADLINE_ONLY_CODES = ["vague_title_subject", "title_vague_topic", "title_cliche", "title_verbal_noun_passive", "mangled_date"];
export function headlineFlaws(title: string): string[] {
  return checkArticle(title, "", []).filter(i => HEADLINE_ONLY_CODES.includes(i.code)).map(i => i.code);
}

// Format markdown to ensure clean spacing between lines and match sections
/** A results report («🏆 الفائز») where the model dressed a one-line «X def. Y» in its own praise:
 *  «مواجهة قوية»، «نزال حماسي»، «مواجهة نارية»، «نزالا قويا» — 131 of 428 results stories had it
 *  (CMLL Martes 17 Nov: «شهد النزال مواجهة مثيرة»، «نزال قوي جمع بين»). The source never says it,
 *  so the adjective goes and the noun stays («في نزال جمع بين»); one followed by «و…» stays, since «قوية وسريعة» would leave «مواجهة وسريعة». Quotes («> …») keep their words (INCIDENTS #1398). */
const HYPE_ADJ = "(?:قوي|قويا|قوية|مثير|مثيرا|مثيرة|حماسي|حماسيا|حماسية|ناري|ناريا|نارية|ملحمي|ملحميا|ملحمية|شرس|شرسا|شرسة)";
const HYPE_RE = new RegExp(`(?<![\u0621-\u064A])((?:ال)?(?:مواجهة|مواجهات|نزال|نزالا|نزالات))\\s+(?:ال)?${HYPE_ADJ}(?:\\s+و(?:ال)?${HYPE_ADJ})*(?:\\s+(?:جدا|للغاية))?(?![\u0621-\u064A])(?!\\s+و)`, "g");
/** What the strip leaves of «…بالمكسيك، وشهد العرض مواجهات قوية.» says nothing («the show had matches»), and so does
 *  «وشهد مواجهات متنوعة.»: the whole clause goes when nothing follows the noun (INCIDENTS #1810). */
const EMPTY_LEAD_RE = /([ء-ي\w)»])[ \t]*[،,]\s*(?:و)?(?:شهد|شهدت|تضمن|تضمنت|ضم|ضمت)(?:\s+(?:العرض|الأمسية|الليلة|الحدث))?\s+(?:عدة\s+)?(?:مواجهات|نزالات)(?:\s+(?:متنوعة|مختلفة|عديدة))?(?=\s*(?:\.|$))/g;
export function stripInventedMatchHype(text: string): string {
  if (!text || !text.includes("🏆")) return text;
  return text.split("\n").map((line) => (/^\s*>/.test(line) ? line : line.replace(HYPE_RE, "$1").replace(EMPTY_LEAD_RE, "$1"))).join("\n");
}

function formatResultsMarkdown(text: string): string {
  if (!text) return text;
  return noWinnerLines(stripInventedMatchHype(text))
    // Ensure every match line has its own paragraph
    .replace(/(🏆\s*\*\*الفائز(?:ون|تان|ة)?:?\*\*)/g, "\n\n$1")
    .replace(/(\*\*تفاصيل النزال:\*\*)/g, "\n\n$1")
    .replace(/(\*\*المواجهة (?:الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة)[^:]*:\*\*)/g, "\n\n---\n\n$1")
    .replace(/(\*\*الحدث الرئيسي\s*\(Main Event\):?\*\*)/g, "\n\n---\n\n$1")
    .replace(/(\*\*كواليس وحوارات خاصة:\*\*)/g, "\n\n---\n\n$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}


// Bulletproof detection of Show Results vs Single News
/** An English name tag («Hernandez») becomes its approved Arabic form when the
 *  glossary has one; show/federation names map to themselves and stay English. */
/** A wrestler/team name tag that the article never mentions («فريق ذا بلودلاين»
 *  on a SmackDown preview that doesn't name them) is noise: drop it. Only tags
 *  that are approved glossary NAMES are judged; topic tags stay. */
let glossaryNameValues: Set<string> | null = null;
export function isUnrelatedNameTag(tag: string, title: string, body: string): boolean {
  if (!glossaryNameValues) {
    const names = Object.values(WRESTLER_NAMES_MAP).filter(v => /[\u0600-\u06FF]/.test(v) && !/^بطولة|^جائزة|^حقيبة/.test(v));
    // «أندرتيكر» is the glossary's «ذا أندرتيكر» without its article: a Zelina Vega story got that tag with no word of
    // him in it (round 2026-11-19) because only the full form was judged. The bare form is judged too.
    glossaryNameValues = new Set([...names, ...names.filter(v => /^ذا\s+\S/.test(v)).map(v => v.replace(/^ذا\s+/, ""))]);
  }
  const bare = tag.replace(/^فريق\s+/, "").trim();
  if (!glossaryNameValues.has(tag) && !glossaryNameValues.has(bare)) return false;
  const text = `${title}\n${body}`;
  return !text.includes(bare);
}

/** A one-word Arabic topic tag the story never mentions in any form is noise: the Jeff Jarrett
 *  flight-delay story got «تطعيم» (vaccination) as a tag with no word of it (round 2026-11-21).
 *  The word is matched loosely (no «ال»/«ة», alef/yaa forms folded) so «التطعيم» in the body keeps «تطعيم». */
export function isUnrelatedTopicTag(tag: string, title: string, body: string): boolean {
  const t = String(tag || "").trim();
  if (!/^[\u0621-\u064A]{3,}$/.test(t)) return false;
  const fold = (x: string) => x.replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  const stem = fold(t).replace(/^ال/, "").replace(/ه$/, "");
  if (stem.length < 3) return false;
  return !fold(`${title}\n${body}`).includes(stem);
}

/** A person's name left half in Arabic, half in English («كودي Brennan» — Corey Brennan, the Fightful writer whose byline
 *  the source page carries — and «كylon King») names nobody a reader can follow: drop it. Topic tags that keep an English
 *  proper name («ملعب SoFi Stadium», «بطولة X Division») don't start with a first name and stay (INCIDENTS #1800). */
let glossaryFirstNames: Set<string> | null = null;
export function isHalfTranslatedNameTag(tag: string): boolean {
  const t = String(tag || "").trim();
  if (/(?<![\u0621-\u064A])[\u0621-\u064A][a-z]{2,}/.test(t)) return true;
  const m = t.match(/^([\u0621-\u064A]+)(?:\s+[A-Z][a-z][A-Za-z'’.-]*){1,2}$/);
  if (!m) return false;
  if (!glossaryFirstNames) {
    // Only two- and three-word people: the word before an English surname must be a first name, not «فريق» / «عرض»
    glossaryFirstNames = new Set(Object.entries(WRESTLER_NAMES_MAP)
      .filter(([en, ar]) => /^[A-Z][A-Za-z'’.-]+(?: [A-Z][A-Za-z'’.-]+){1,2}$/.test(en) && /^[\u0621-\u064A]+(?: [\u0621-\u064A]+){1,2}$/.test(ar))
      .map(([, ar]) => ar.split(" ")[0])
      .filter(w => !/^(?:ال.*|ذا|فريق|عرض|عروض|بطولة|بطل|بطلة|نزال|ملعب|صالة|منصة|برنامج|بودكاست|اتحاد|فيلم|مسلسل|لعبة|كتاب|قناة|شركة|تطبيق|جائزة|حقيبة|كأس|حزام|قاعة|جولة|مدرسة|حركة|مدينة)$/.test(w)));
  }
  return glossaryFirstNames.has(m[1]);
}

export function tagInArabic(tag: string): string {
  // A nickname in quotes doesn't belong in a tag: «تشانينغ “ستاكس” لورينزو» (INCIDENTS #147)
  const t = tag.replace(/\s*[“"«][^”"»]*[”"»]\s*/g, " ").replace(/\s{2,}/g, " ").trim();
  if (!/^[A-Za-z0-9 .'&-]+$/.test(t)) return t;
  // Federation / show abbreviations always stay English (WWE, NJPW, UFC, AEW...).
  if (/^[A-Z0-9&.-]{2,6}$/.test(t)) return t;
  const exact = WRESTLER_NAMES_MAP[t];
  const ci = exact ?? Object.entries(WRESTLER_NAMES_MAP).find(([k]) => k.toLowerCase() === t.toLowerCase())?.[1];
  if (ci && /[\u0600-\u06FF]/.test(ci)) return ci;
  // An English championship tag with no approved Arabic form («MLW World
  // Champion») is dropped (an empty tag is filtered as junk) rather than kept.
  if (/\b(?:Champion|Championship|Championships|Title|Titles)$/i.test(t)) return "";
  return t;
}

/** A results page that does not list its results yet (a live-coverage stub), or
 *  that is still being filled in during the show. A short show with a couple of
 *  matches is complete once the page has stopped changing (2026-09-25: WWE Main
 *  Event, 2 matches / 370 chars, was held back forever by a length threshold). */
/** How many match finishes a results page reports (Fightful «def.», Ringside «…for the win»). «picked up a victory over»
 *  and «successfully defended their titles» are finishes too: without them the NXT taping report had «2 winners too many»
 *  and was refused in every try (INCIDENTS #1748). «Winner:» / «Winners:» end in a colon, so they can't sit inside \b…\b:
 *  the one-match Halftime Havoc report waited seven hours as «no results yet» (INCIDENTS #2020). */
export function countResultLines(plainText: string): number {
  return (plainText.match(/\bdef\.|\bwinners?\s*:|\b(?:defeats?|defeated|beats?|retains?|retained|won|wins|no contest|draw|for the (?:win|victory)|the winners? (?:of|is|are)|pick(?:s|ed)? up (?:the|an?|another|his|her|their)(?: \w+)? ?(?:win|victory)|gets? the (?:win|pin)|pinfall victory|successfully defend(?:s|ed))\b/gi) || []).length;
}

export function isEmptyResultsStub(plainText: string, modifiedGmt?: string): boolean {
  // "def." ends in a period, so it can't sit inside \b…\b (that never matched).
  // «vs.» is a match CARD, not a result (a Ringside live page listing «Trick Williams
  // vs. Baron Corbin» before the show counted as results — 2026-09-26, INCIDENTS #53).
  // Ringside writes play-by-play: «…third Book End for the win.» / «The winner of the match…».
  const resultLines = countResultLines(plainText);
  if (resultLines === 0) return true;
  // A live-coverage page that still announces results "to come". Its preview part
  // narrates past matches («defeated», «retained»), so allow a few such verbs
  // (Wrestling Inc's All Out page had 4 before the show began — INCIDENTS #65).
  if (resultLines < 3 && /stay tuned|refresh (?:this page|for the latest)|live,? match-by-match|results? (?:will be|are) (?:posted|updated)|check back/i.test(plainText)) return true;
  // A pre-taped show's page says «coverage of …, coming to you from …» without «live»: SmackDown 25 December was written
  // and refused again and again, hours before the show aired (INCIDENTS #1876).
  if (resultLines < 6 && /live coverage|Wrestling Inc\.?['’]s coverage|coming to you (?:live|from)|live blog/i.test(plainText)) return true;
  const modified = modifiedGmt ? new Date(modifiedGmt.endsWith("Z") ? modifiedGmt : modifiedGmt + "Z").getTime() : NaN;
  const stillUpdating = Number.isFinite(modified) && Date.now() - modified < 45 * 60_000;
  return resultLines < 3 && stillUpdating;
}

/**
 * A live results page caught in the middle of a match: the last «… Match:» heading comes after the
 * last result phrase and the play-by-play has started («The match starts off…», «then hits…»).
 * Gemini then invented the finish — WWE RAW 9/11: Ringside's page stopped at «Liv Morgan then grabs her
 * leg, allowing Rodriguez to hit … a Tejana Bomb» and the report said Raquel and Roxanne won; IYO SKY and
 * Becky Lynch won (INCIDENTS #1201). Returns the text without that unfinished match (the live results
 * updater adds it once the source has its winner), or the text unchanged.
 */
export function dropUnfinishedLastMatch(plainText: string, modifiedGmt?: string): string {
  const text = String(plainText || "");
  if (modifiedGmt) {
    const modified = new Date(modifiedGmt.endsWith("Z") ? modifiedGmt : modifiedGmt + "Z").getTime();
    if (Number.isFinite(modified) && Date.now() - modified > 45 * 60_000) return text;
  }
  const heading = /\b(?:Singles|Tag Team|Six[- ](?:Man|Woman)(?: Tag(?: Team)?)?|Triple Threat|Fatal (?:4|Four)[- ]Way|(?:Four|Five|Six)[- ]Way|Handicap|Ladder|Street Fight|Steel Cage|No Disqualification|Mixed Tag(?: Team)?|Women's(?: Tag Team)?|Championship|Title)(?: [A-Z][\w'-]*){0,3} Match\s*:/g;
  let lastHeading = -1;
  for (const m of text.matchAll(heading)) lastHeading = m.index ?? -1;
  if (lastHeading < 0) return text;
  const tail = text.slice(lastHeading);
  const resultRe = /\bdef\.|\bwinners?\s*:|\b(?:defeats?|defeated|retains?|retained|wins|won|no contest|draw|for the (?:win|victory)|the winners? (?:of|is|are)|picks? up the (?:win|victory)|gets? the (?:win|pin)|pinfall victory|by disqualification|count[- ]?out)\b/i;
  if (resultRe.test(tail)) return text;
  if (!/\b(?:match (?:starts|begins|gets underway|kicks off)|bell rings|then (?:hits|goes for|sends|grabs|counters))\b/i.test(tail)) return text;
  const head = text.slice(0, lastHeading);
  // Keep a page that has no finished result at all as it is: isEmptyResultsStub decides about it.
  if (countResultLines(head) === 0) return text;
  return head.trimEnd();
}

let lastPostRetryable = false;
let lastPostFinal = false;
/** True when the last processPost() call decided the story never goes up (not important enough): mark it processed. */
export function lastPostIsFinal(): boolean {
  return lastPostFinal;
}
/** True when the last processPost() call skipped an article that is expected to
 *  become publishable later (e.g. results not filled in yet): don't mark it processed. */
export function lastPostShouldRetry(): boolean {
  return lastPostRetryable;
}

/**
 * «AEW Dynamite & Collision 12/16/26 W/ Live Updates»: Wrestling Inc's live results page with the word «Results» left out.
 * It missed every results rule, so its pre-show stub went out as a story (INCIDENTS #1727). A title with a show date and
 * «live updates/coverage/blog» is named like the others («… Results 12/16/26 W/ Live Updates»).
 */
export function namedAsResults(title: string): string {
  const t = String(title || "");
  if (/\b(?:results?|spoilers?|recap|preview|how to watch|start time)\b/i.test(t) || !/\blive (?:updates|coverage|blog)\b/i.test(t)) return t;
  return t.replace(/\s+(\(?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\)?)(?!\d)/, " Results $1");
}

export function isShowResultsArticle(originalTitle: string, plainText: string = ""): boolean {
  const title = (originalTitle || "").trim();

  // 1. Explicit negative checks: Non-show results (financial, medical tests, surveys, or news updates ABOUT results)
  if (/\b(?:financial|quarterly|earnings|fiscal|q[1-4]|medical|drug|wellness|investigation|poll|survey|election|test|exam|blood)\s+.*?\bresults\b/i.test(title)) {
    return false;
  }
  if (/\bresults\s+(?:update|clarification|details|reaction|comment|delayed|postponed)\b/i.test(title) && !/\b(?:quick results|full results)\b/i.test(title)) {
    return false;
  }
  if (/\b(?:preview|previews|set for|card for|how to watch|lineup|schedule|start time)\b/i.test(title) && !/\b(?:results|spoilers)\b/i.test(title)) {
    return false;
  }

  // Single match / title defense / qualifier articles must NEVER be treated as full show results
  if (/\b(?:defeats|defeated|defeating|def\.|pins|pinned|qualifies|advances|wins.*(?:championship|title|match)|retains.*(?:championship|title))\b/i.test(title)) {
    return false;
  }

  // 2. Strong Title Signals for Full Show Results / Spoilers
  // On Fightful, full show recaps ALWAYS announce themselves explicitly in the title:
  // e.g. "WWE Raw Results (9/14/2026): ...", "AEW Dynamite Results: ...", "WWE SmackDown Spoilers: ..."
  const hasResultsInTitle = /\b(?:results|spoilers|quick results|full results|live recap)\b/i.test(title);
  if (hasResultsInTitle) {
    return true;
  }

  return false;
}

/**
 * Ironclad Protection Shield: Detects single-match live coverage / spoiler stubs.
 * Filters out posts like:
 * - "Roman Reigns Defeats Penta To Retain World Heavyweight Championship On 9/14 WWE Raw"
 * - "Je’Von Evans Qualifies For Men’s Money In The Bank Match On WWE Raw"
 * - "Lola Vice Qualifies For Women's Money In The Bank Match On 9/14 WWE Raw"
 * - "Chad Gable Retains Intercontinental Championship Against Dragon Lee And Dr. Wagner Jr On 9/14 WWE Raw"
 * - "Rey Fenix Defeats El Fiscal To Advance In WWE World Heavyweight Title Tournament On 9/14 WWE Raw"
 *
 * GUARANTEES:
 * 1. Full Show Results recaps are NEVER blocked.
 * 2. Upcoming match announcements ("Set For", "Announced For", "To Face") are NEVER blocked.
 * 3. Surprise returns, debuts, and signings ("Returns", "Debuts", "Signs") are NEVER blocked.
 * 4. Backstage news, injuries, surgeries, and interviews/quotes are NEVER blocked.
 */
/**
 * Returns, debuts and surprise appearances are show spoilers: the owner forbade them on
 * social entirely (2026-09-27, «ساموا جو يعود في عرض AEW All Out» reached Telegram and
 * Facebook — INCIDENTS #68). Announced future returns/debuts are blocked too.
 */
export function isReturnOrDebutStory(rawTitle: string, plainText: string = ""): boolean {
  // A return that hasn't happened gives nothing away: "Anthony Henry Doesn't Know If He'll
  // Return To Pro Wrestling" (neck surgery) was kept off social — INCIDENTS #95. «… If Bianca
  // Belair Or Naomi Returned» is a wish, not a return (INCIDENTS #1484).
  const title = (rawTitle || "").replace(/\b(?:will|won't|'ll|to|could|may|might|would|can|can't|cannot|not|hopes?|plans?|expects?|eyes|targets?|nears?|nearing|awaits?|awaiting)\s+(?:\w+\s+)?(?:returns?|debuts?|comeback)\b|\b(?:returns?|comeback|debut) (?:date|timeline|update|plans?|hopes?)\b|\b(?:if|whether|when)\s+(?:[\w'-]+\s+){0,5}(?:returns?|returned|returning|debuts?|debuted|debuting|came back|comes? back)\b/gi, "");
  if (/\b(?:returns?|returned|returning|comeback|debuts?|debuted|debuting|re-?debut|surprise (?:appearance|return|entrant)|makes? (?:\w+ )?appearance|shows? up|is back|are back|back on (?:tv|television)|reappears?)\b/i.test(title)) return true;
  const AR_B = "(?<![\\u0600-\\u06FF])";
  if (new RegExp(`${AR_B}(?:و|ف)?(?:يعود|تعود|يعودان|يعودون|عودة|عودته|عودتها|عودتهم|العودة|العائد|العائدة|يسجل عودته|تسجل عودتها|الظهور الأول|ظهوره الأول|ظهورها الأول|ظهورهم الأول|أول ظهور|ظهور مفاجئ|ظهورا مفاجئا|يظهر لأول مرة|تظهر لأول مرة|ظهوره المفاجئ|ظهورها المفاجئ)`).test(title)) return true;
  const lead = plainText.slice(0, 500);
  return /\b(?:made (?:his|her|their) (?:\w+ )?(?:return|debut)|made a surprise|returned (?:at|on|to|during|tonight)|debuted (?:at|on|during|tonight)|surprise (?:return|appearance|debut))\b/i.test(lead);
}

/**
 * Any win/loss wording in the title or the story's lead. Verb lists kept missing a
 * phrasing ("Sisters Of Sin Score Win At AEW All Out" / "picked up the victory" /
 * "bested" reached Telegram and Facebook — INCIDENTS #71); the owner's rule is absolute:
 * no match outcome on social, only full results reports.
 */
const OUTCOME_WORDS = /(?:\bdef\.|\b(?:wins?|won|winning|winners?|victory|victories|victorious|defeat(?:s|ed|ing)?|beats?|beaten|bested|bests|pins?|pinned|pinfall|submits?|submitted|submission victory|retains?|retained|retaining|triumphs?|triumphed|overcomes?|overcame|topples?|toppled|edges?|edged|outlasts?|outlasted|eliminates?|eliminated|advances?|advanced|qualif(?:y|ies|ied)|captures?|captured|crowned|dethron(?:e|es|ed)|lose|loses|lost|losing|falls? to|fell to|upsets?|conquers?|conquered|dominates?|dominated|squash(?:es|ed)?|for the (?:win|victory|pin|fall)|by (?:pinfall|submission|dq|disqualification|count-?out|knockout|ko|tko)|no contest|draw|stopped|stoppage|called off|waved off|referee stops?|ends? in|ended in|cut short)\b)/i;
// The story's body only counts words that can mean nothing but a match result: «her
// SmackDown entrance was lost to a commercial break» blocked a Paige story (INCIDENTS #88).
const LEAD_OUTCOME_WORDS = /(?:\bdef\.|\b(?:defeated|defeats|bested|pinned|pinfall|submitted|retained (?:the|his|her|their)|retains (?:the|his|her|their)|captured the|crowned|dethroned|picked up (?:the|a) (?:win|victory)|scored (?:the|a) (?:win|victory)|for the (?:win|victory|pin|fall)|by (?:pinfall|submission|dq|disqualification|count-?out|knockout|tko)|no contest|won the (?:match|bout|title|championship|belt)|to (?:win|retain|capture) the (?:title|championship|belt))\b)/i;
export function leadHasMatchResult(plainText: string = "", title: string = ""): boolean {
  // "Losing 50 Pounds" is about weight, not a match.
  // "Why AEW Won Battle Against WWE In Chicago" is a promotion war, not a match (INCIDENTS #97).
  const clean = (t: string) => t.replace(/\b(?:los(?:e|es|ing|t)|won't)\s+(?:\d+\s+)?(?:pounds|lbs|kg|kilos|weight)\b/gi, "")
    .replace(/\b(?:won|wins?|winning|lost|loses?|losing)\s+(?:the\s+)?(?:\w+\s+)?(?:battle(?!\s+royal)|war|ratings?|head-to-head|weekend|night)\b(?:\s+(?:against|over|with|vs\.?)\s+(?:AEW|WWE|TNA|NXT|ROH|NJPW))?/gi, "")
    .replace(/\b(?:AEW|WWE|TNA|NXT|ROH|NJPW)\s+(?:beat|beats|tops|topped|won|wins|lost to|loses to)\s+(?:AEW|WWE|TNA|NXT|ROH|NJPW)\b/gi, "");
  return OUTCOME_WORDS.test(clean(title)) || LEAD_OUTCOME_WORDS.test(clean(plainText.slice(0, 500)));
}

/** Shows that aired in the last hours = the shows that have a results report published recently. */
/** The owner (2 Oct): a spoiler lasts 6 hours, and nothing is held longer (INCIDENTS #215). */
export const SPOILER_HOURS = 6;

/**
 * Source result lines («A def. B») a results report has fewer winners than (INCIDENTS #221). Returns
 * the source lines when the Arabic report has fewer «الفائز» lines than the source has results.
 */
export function missingResults(sourceText: string, body: string): string[] {
  // The source arrives as one flattened line («… BDE def. Mr Elegance Indi Hartwell def. …»):
  // count «def.» and hand the copy editor each one with its neighbours.
  const src = String(sourceText || "");
  const hits = [...src.matchAll(/\b(?:def\.|defeated|defeats)\s/gi)];
  const winners = (String(body || "").match(/الفائز(?:ات|ة|ان|تان|ون|ين)?:/g) || []).length;
  if (hits.length <= winners) return [];
  return hits.map(m => src.slice(Math.max(0, m.index! - 45), m.index! + 55).replace(/\s+/g, " ").trim());
}

/**
 * A match the report left out altogether: «Marina Shafir picked up a victory over Laynie Luck.» (Collision spoilers of 26
 * December, INCIDENTS #1860). missingResults counts «def./defeated» only, and nothing looked again after the copy editor.
 * A source sentence with one outcome, a glossary wrestler on each side, and not one of its wrestlers anywhere in the report.
 */
export function matchesLeftOut(sourceText: string, body: string, names: Record<string, string> = WRESTLER_NAMES_MAP): string[] {
  const text = String(body || "");
  const people = Object.entries(names || {}).filter(([en, ar]) => /^\S+ \S/.test(en.trim()) && /[ء-ي]/.test(ar || "") && !FEDERATION_OR_SHOW_NAME.test(en.trim())
    && !/\b(?:Championship|Title|Cup|Tournament|Classic|Series|Grand Prix)\b/i.test(en));
  const onSide = (side: string) => people.filter(([en]) => side.includes(en) && new RegExp(`(?<!\\p{L})${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "u").test(side)).map(([, ar]) => ar.trim());
  // written by one of its names («شافير») counts as written: this only looks for a match that is not there at all
  const written = (ar: string) => ar.split(/\s+/).some((w) => w.length >= 3 && text.includes(w));
  const out: string[] = [];
  for (const raw of String(sourceText || "").replace(/[‘’ʼ]/g, "'").split(/\n+|(?<=[.!?])(?<!\b(?:def|vs|jr|sr|mr|mrs|dr|st)\.)\s+(?=["“'(]*[A-Z])/i)) {
    const line = raw.replace(/\s+/g, " ").trim();
    // Ringside announces each finish as «The winners of the 6-Man Tag Team Match due to a disqualification, The Bloodline (…)!»
    // and never writes «A def. B»: the main event of RAW 28 December was left out and nothing noticed (INCIDENTS #1940).
    const announced = line.match(/\bThe winners? (?:of (?:the|this) [^!]{0,120}?\bMatch\b|and (?:new|still) [^!]{0,80}?\bChampions?\b)[^,!]{0,60},\s*([^!]{3,300})!?$/i);
    if (announced) {
      const winners = onSide(announced[1]);
      if (winners.length && !winners.some(written)) out.push(line);
      continue;
    }
    if (line.length > 400 || /\b(?:last (?:week|month|year|night)|earlier|previously|recently|ago|after|since|when|who|will|would|if|could|may)\b/i.test(line)) continue;
    const hits = [...line.matchAll(/\bdef\.\s|\b(?:defeated|defeats|(?:pick(?:s|ed) up|scor(?:es|ed)|earn(?:s|ed)|gets?|got|secur(?:es|ed)) (?:the|an?|another|his|her|their) (?:[\w-]+ ){0,3}(?:win|victory) (?:over|against))\s/gi)];
    if (hits.length !== 1) continue;
    const winners = onSide(line.slice(0, hits[0].index)), losers = onSide(line.slice(hits[0].index! + hits[0][0].length));
    if (winners.length && losers.length && ![...winners, ...losers].some(written)) out.push(line);
  }
  return out;
}

/**
 * More winners than the source has results = invented winners. NXT 27/10: the source listed «Hank and Tank vs. The Wagner
 * Brothers» with no result yet and the report wrote «فاز فريق هانك وتانك…» (INCIDENTS #910). Counts real «🏆 الفائز:» lines
 * (not «لم يتم الإعلان») against every outcome word in the source; returns how many winners are too many.
 */
/** True when a results report has 3+ match sections and fewer than half of them carry a winner line. */
export function winnerlessMatchSections(body: string): boolean {
  const sections = (String(body || "").match(/^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*\s*$/gm) || []).length;
  const winners = [...String(body || "").matchAll(/🏆[ \t]*\*{0,2}[ \t]*الفائز(?:ة|ان|تان|ون|ات)?[ \t]*:?[ \t]*\*{0,2}[ \t]*:?[ \t]*([^\n]+)/g)].length;
  return sections >= 3 && winners * 2 < sections;
}

/**
 * A match the source reports a winner for, written with no result line. The Dynamite/Collision results of
 * 11 November listed the mixed tag (Moné & Jay White vs. Shafir & Moxley) as «يواجه … فريق ديث رايدرز» with
 * no «🏆» line, while Ringside's page said «The winners of the Mixed Tag Team Match, The Death Riders (Marina
 * Shafir and … Jon Moxley)!» (INCIDENTS #1251). A section whose wrestlers stand in a source winner line
 * («def.», «defeats», «the winner(s) of», «for the win») and that has no «🏆»/«🤝»/«النتيجة» line is
 * returned by its heading. A match the source has not finished yet has no such line and is left alone.
 */
/**
 * The source as lines. The plain text of a page comes as ONE line, so «does this winner stand in a result line?» was
 * asked of the whole page and every name on it passed: SmackDown 18 Dec gave Trick Williams a win in a match that had
 * not started, and Damian Priest took the title (INCIDENTS #1793). A line that long is cut into its sentences.
 */
function sourceResultLines(sourceText: string): string[] {
  return String(sourceText || "").replace(/[‘’ʼ]/g, "'").split(/\n+/)
    .flatMap((l) => l.length <= 600 ? [l] : l.split(/(?<=[.!?]["”')]*)(?<!\b(?:def|vs|jr|sr|mr|mrs|dr|st|[a-z]\.[a-z])\.)\s+(?=["“'(]*[A-Z])/i));
}
const RESULT_WORDS = /\b(?:pins?|pinned|pinfall|submits?|submitted|submission|taps? out|tapped out|pass(?:es|ed) out|victory|victorious|count-?out|disqualif\w+|DQ|winners?)\b/i;
/** The result lines with the sentence on each side: «X hits the finisher. He gets the win.» */
function resultContext(sourceText: string): string[] {
  const lines = sourceResultLines(sourceText);
  if (lines.length === String(sourceText || "").split(/\n+/).length) return lines.filter((l) => countResultLines(l) > 0 || RESULT_WORDS.test(l));
  return lines.flatMap((l, i) => countResultLines(l) > 0 || RESULT_WORDS.test(l) ? [[lines[i - 1], l, lines[i + 1]].filter(Boolean).join(" ")] : []);
}
/** Play-by-play names a wrestler by surname: «Flair … for the win». */
const withSurnames = (ens: string[]) => [...ens, ...ens.map((en) => en.trim().split(/\s+/).pop() || "").filter((w) => w.length >= 4)];

/**
 * A match the source ends by submission or by passing out, written as a pin: «فاز غونتر … بعد تنفيذ حركة باوربومب
 * وتثبيته» for Frazer passing out in the sleeper hold (INCIDENTS #1793). Returns the headings.
 */
export function submissionWrittenAsPin(sourceText: string, body: string, names: Record<string, string> = WRESTLER_NAMES_MAP): string[] {
  const lines = sourceResultLines(sourceText);
  const finishes = lines.flatMap((l, i) => /\b(?:pass(?:es|ed) out|taps? out|tapped out)\b/i.test(l) && /\bthe winners? (?:of|and)\b/i.test(lines[i + 1] || "") ? [lines[i + 1]] : []);
  if (!finishes.length) return [];
  const out: string[] = [];
  for (const { head, text } of matchSections(body)) {
    const win = text.match(/🏆[^\n]*/)?.[0] || "";
    if (!/(?:و|ثم |بعد )(?:ثبت|تثبيت)/.test(text) || /إخضاع|استسل|خنق|وعي|سليبر/.test(text)) continue;
    const ens = Object.entries(names || {}).filter(([en, ar]) => en && ar && /[ء-ي]/.test(ar) && ar.trim().length >= 4 && win.includes(ar.trim())).map(([en]) => en);
    if (ens.length && inLines(finishes, ens)) out.push(head);
  }
  return out;
}

function sourceWinnerLines(sourceText: string): string[] {
  return sourceResultLines(sourceText)
    .filter((l) => /\bdef\.|\b(?:defeats?|defeated|the winners? (?:of|and)|for the (?:win|victory)|pins? \S+(?: \S+)? for the win)\b/i.test(l));
}
function arabicToEnglishNames(names: Record<string, string>): Map<string, string[]> {
  const byArabic = new Map<string, string[]>();
  for (const [en, ar] of Object.entries(names || {})) {
    if (!en || !ar || !/[ء-ي]/.test(ar) || ar.trim().split(/\s+/).length < 2) continue;
    // a belt or a show is no wrestler: «بطولة TBS» matched «…her TBS Championship… for the win» of another match
    if (FEDERATION_OR_SHOW_NAME.test(en.trim()) || /\b(?:Championship|Title|Cup|Tournament|Classic|Series|Grand Prix)\b/i.test(en)) continue;
    byArabic.set(ar.trim(), [...(byArabic.get(ar.trim()) || []), en]);
  }
  return byArabic;
}
function matchSections(body: string): { head: string; text: string }[] {
  const out: { head: string; text: string }[] = [];
  for (const part of String(body || "").split(/^(?=\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*\s*$)/m)) {
    const head = part.match(/^\*\*((?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*)\*\*/);
    if (head) out.push({ head: head[1].trim(), text: part.slice(head[0].length).split(/\n-{3,}\s*(?:\n|$)/)[0] });
  }
  return out;
}
// «هانغمان بيدج» is «"Hangman" Adam Page» on the source's result line; read as another man, his win was «made up» (INCIDENTS #1739)
const HANGMAN = ["Hangman Page", "Adam Page", "Hangman Adam Page"];
const withAliases = (ens: string[]) => (ens.some((en) => HANGMAN.includes(en)) ? [...ens, ...HANGMAN] : ens);
// «Black Ónix» on the result line is «Black Onix» in the glossary (#1793)
// and «A.R. Fox» is «AR Fox»: his win was refused as made up (ROH TV 24 December, #1866)
const plainLatin = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/(?<![A-Za-z.])(?:[A-Z]\.){2,}/g, (x) => x.replace(/\./g, ""));
const inLines = (lines: string[], ens: string[]) => lines.map(plainLatin).some((l) => withAliases(ens).some((en) => new RegExp(`(?<![A-Za-z])${plainLatin(en).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, "i").test(l)));

/** The prose of a results report before its first match heading: the opening and the backstage/promo scenes. */
function resultsOpening(body: string): string {
  const lines = body.split("\n");
  const firstHeading = lines.findIndex(l => /^\s*\*\*[^*\n]+\*\*\s*$/.test(l));
  return (firstHeading < 0 ? [] : lines.slice(0, firstHeading)).filter(l => !/^\s*https?:\/\//.test(l)).join(" ").replace(/\s+/g, " ").trim();
}
/** True when a rewrite of a published results report threw away most of its opening scenes (INCIDENTS #1252). */
export function resultsUpdateLostNarrative(oldBody: string, newBody: string): boolean {
  const before = resultsOpening(oldBody).length;
  const after = resultsOpening(newBody).length;
  return before >= 300 && after < before * 0.5;
}
/** The winner a match's own sentence names: «فاز X على Y»، «هزم X خصمه Y»، «حقق X الفوز على Y»; no match when it is not plain. */
const SIDE_NAME = "((?:\\([^)\\n]*\\)|[^\\n.،:()«»]){2,110}?)";
const WINNER_SENTENCES = [
  new RegExp(`(?<![ء-ي])و?(فاز|فازت|انتصر|انتصرت|تغلب|تغلبت)\\s+${SIDE_NAME}\\s*(?:،[^،.\\n]*،)?\\s+على\\s`),
  new RegExp(`(?<![ء-ي])و?(هزم|هزمت)\\s+${SIDE_NAME}\\s+(?:خصمه|خصمها|خصومه|خصومهم|منافسه|منافستها|منافسيهم|كلا\\s+من)\\s`),
  /(?<![ء-ي])و?(هزم)\s+(فريق\s[^\n.،:()«»]{2,60}\([^)\n]*\))\s+فريق\s/,
  // «هزم فريق شارلوت فلير وتايتوم باكسلي وجوليا فريق …» and «احتفظ داميان بريست باللقب بعد فوزه على …» (INCIDENTS #1993)
  /(?<![ء-ي])و?(هزم)\s+(فريق\s[^\n.،:()«»]{2,80}?)\s+فريق\s/,
  new RegExp(`(?<![ء-ي])و?(احتفظ|احتفظت)\\s+${SIDE_NAME}\\s+(?:باللقب|بالبطولة|بلقب|بلقبه|بلقبها|بلقبهم|ببطولة|ببطولته|ببطولتها|بألقاب|بالألقاب)(?![ء-ي])[^\\n.()]{0,60}?\\s(?:بعد|إثر)\\s+(?:ال)?(?:فوز|تغلب|انتصار)[ء-ي]*\\s+على\\s`),
  // «انتزع كايتو إشيدا اللقب من البطل أتسوشي كوتوغي» (NOAH The New Year, INCIDENTS #2001)
  new RegExp(`(?<![ء-ي])و?(انتزع|انتزعت)\\s+${SIDE_NAME}\\s+(?:اللقب|البطولة|الحزام|الألقاب|لقب|بطولة|ألقاب)(?![ء-ي])[^\\n.()]{0,60}?\\sمن\\s`),
  new RegExp(`(?<![ء-ي])و?(حقق|حققت|تمكن|تمكنت)\\s+${SIDE_NAME}\\s+(?:الفوز\\s+على|من\\s+(?:الفوز\\s+على|هزيمة))\\s`),
];
/** «(c)» and «(with Haku)» on a result line: neither is a name of that side (INCIDENTS #2023). */
const SIDE_MARKS = /\((?:c|(?:with|w\/)\s[^()]*)\)/gi;
let WOMEN_NAMES: string[] | null = null;
function womenNames(): string[] {
  if (!WOMEN_NAMES) {
    try { WOMEN_NAMES = JSON.parse(fs.readFileSync(path.join(process.cwd(), "editorial", "women-wrestlers.json"), "utf-8")).names || []; } catch { WOMEN_NAMES = []; }
  }
  return WOMEN_NAMES!;
}
/**
 * «دافع داميان بريست عن لقبه بنجاح ضد…», «انتهى النزال بفوز كودي رودز على…»: every try words it another way (Nashville results,
 * INCIDENTS #1993), so the winner is read from the source's own result line. Only when one line has both sides of the match, the
 * glossary knows every winner on it, and the first person after the sentence's winning verb is one of them.
 */
function winnerFromSourceLine(part: string, end: number, sentence: string, heading: string, wins: string[][], names: Record<string, string>, women: string[]): string {
  const verb = /(?<![ء-ي])و?(?:فاز|فازت|بفوز|بانتصار|دافع|دافعت|احتفظ|احتفظت|انتصر|انتصرت|نجح|نجحت|حسم|حسمت|حافظ|حافظت)(?![ء-ي])/.exec(sentence);
  if (!verb || /(?<![ء-ي])(?:خسر|خسرت|خسارة|هزيمة)(?![ء-ي])/.test(sentence)) return part;
  const after = sentence.slice(verb.index);
  const people = Object.entries(names || {}).filter(([en, ar]) => en && ar && /[ء-ي]/.test(ar) && ar.trim().includes(" ") && after.includes(ar.trim()));
  const line = wins.filter(([w, l]) => people.some(([en]) => inLines([w], [en])) && people.some(([en]) => inLines([l], [en])));
  if (line.length !== 1) return winnerByFirstNames(part, end, sentence, heading, wins, names, women);
  let side = line[0][0].replace(/^[^:]*:\s*/, "").replace(SIDE_MARKS, " ").trim();
  side = (/^[^()]*\(([^()]+)\)\s*$/.exec(side) || [])[1] || side; // «The MFTs (Tama Tonga & Tala Tonga)»
  const who = side.split(/\s*(?:,|&|\band\b)\s*/).map((n) => n.trim()).filter(Boolean).map((n) => (names[n] || "").trim());
  if (!who.length || who.some((ar) => !ar || !after.includes(ar))) return part;
  const firstPerson = people.map(([, ar]) => ar.trim()).sort((a, b) => after.indexOf(a) - after.indexOf(b) || b.length - a.length)[0];
  // «فريق إم إف تي (تاما تونغا وتالا تونغا)»: the team is in the glossary too, so it may stand first
  const firstEn = people.filter(([, ar]) => ar.trim() === firstPerson).map(([en]) => en);
  if (!who.includes(firstPerson) && (!inLines([line[0][0]], firstEn) || inLines([line[0][1]], firstEn))) return part;
  const she = /سيدات/.test(heading) || who.every((w) => women.includes(w));
  const label = who.length > 1 ? (she ? "الفائزات" : "الفائزون") : she ? "الفائزة" : "الفائز";
  return `${part.slice(0, end)}\n\n🏆 **${label}:** ${who.join(" و")}${part.slice(end)}`;
}
/**
 * «اتحدت كيلاني جوردان وبيكي لينش لمواجهة ليف مورغان وراكيل رودريغيز وانتهت بفوز كيلاني وبيكي.»: both teams in full, then the winners by
 * first name (Pittsburgh results, INCIDENTS #2001). Only when one source line has exactly the people of the sentence, and what follows
 * the winning verb has a first or last name of every winner and none of a loser.
 */
function winnerByFirstNames(part: string, end: number, sentence: string, heading: string, wins: string[][], names: Record<string, string>, women: string[]): string {
  const verb = /(?<![ء-ي])و?(?:بفوز|بانتصار|لصالح)(?![ء-ي])/.exec(sentence);
  if (!verb) return part;
  const side = (t: string) => {
    const s = t.replace(/^[^:]*:\s*/, "").replace(SIDE_MARKS, " ").replace(/\s+by\s.*$/i, "").trim();
    return ((/^[^()]*\(([^()]+)\)\s*$/.exec(s) || [])[1] || s).split(/\s*(?:,|&|\band\b)\s*/).map((n) => (names[n.trim()] || "").trim());
  };
  const all = wins.map(([w, l]) => [side(w), side(l)]).filter((s) => s.every((x) => x.length && x.every((ar) => ar.includes(" ") && sentence.includes(ar))));
  // Jordan also beat Morgan alone that night: the line with the most of the sentence's people is this match
  const most = Math.max(0, ...all.map((s) => s.flat().length));
  const hits = all.filter((s) => s.flat().length === most);
  if (hits.length !== 1) return part;
  const [who, lost] = hits[0];
  const told = (sentence.slice(verb.index + verb[0].length).match(/[ء-ي]+/g) || []).flatMap((w) => [w, w.replace(/^و/, "")]);
  const called = (ar: string) => { const w = ar.split(/\s+/); return told.includes(w[0]) || told.includes(w[w.length - 1]); };
  if (!who.every(called) || lost.some(called)) return part;
  const she = /سيدات/.test(heading) || who.every((w) => women.includes(w));
  const label = who.length > 1 ? (she ? "الفائزات" : "الفائزون") : she ? "الفائزة" : "الفائز";
  return `${part.slice(0, end)}\n\n🏆 **${label}:** ${who.join(" و")}${part.slice(end)}`;
}
const BESIDE_WINNER = /\s*\((?:بصحبة|بصحبته|بصحبتها|بمرافقة|بمرافقته|بمرافقتها|برفقة|برفقته|برفقتها|رفقة|ترافقه|يرافقه|ترافقها|يرافقها|ومعه|ومعها|مع)\s[^)]*\)/g;
/** The name alone: «تشين بالنزال بعد تفوقه», «رويس كيز (بصحبة جايدا باركر)» (labelled a woman for her) and «بطل القارات تشاد غيبل» all stood
 *  on a winner line (INCIDENTS #2001). */
export function winnerNameOnly(who: string, people: string[]): string {
  let out = who.replace(BESIDE_WINNER, "").replace(/\s+(?:بالنزال|بالمباراة|بالمواجهة|باللقب|بالبطولة|بعد|إثر|عقب)(?![ء-ي]).*$/, "").trim();
  if (/^(?:ال)?(?:بطلة?|حاملة?)\s/.test(out)) {
    const name = people.filter((ar) => out.endsWith(` ${ar}`)).sort((a, b) => b.length - a.length)[0];
    out = name || out.replace(/^البطلة?\s+/, "");
  }
  return out || who;
}
/** «🏆 الفائزة: رويس كيز (برفقته جايدا باركر)»: the writer's own winner lines too carry the winner alone, labelled for him. */
export function winnerLinesNameOnly(body: string, women: string[] = womenNames()): string {
  return String(body || "").replace(/^(🏆 \*\*)(الفائزة|الفائز|الفائزون|الفائزات)(:\*\* )([^\n]+)$/gm, (all, a, label, b, who) => {
    const alone = who.replace(BESIDE_WINNER, "").trim();
    if (!alone || alone === who.trim()) return all;
    const him = label === "الفائزة" && women.some((w) => who.includes(w)) && !women.some((w) => alone.includes(w));
    return `${a}${him ? "الفائز" : label}${b}${alone}`;
  });
}
/**
 * «دافع أولكا ساساكي عن لقبه بنجاح ضد تيتسويا إندو» for «Ulka Sasaki def. Tetsuya Endo (c)»: the champion's mark stood on the loser, so the
 * title changed hands (NOAH The New Year, INCIDENTS #2002). The opposite, a champion who won written as taking the belt, is put right too.
 * Only when one source line has a person of each side in its place and a mark on one side alone.
 */
export function titleChangeByMark(sourceLines: string, body: string, names: Record<string, string> = WRESTLER_NAMES_MAP): string {
  const wins = String(sourceLines || "").replace(/[‘’ʼ]/g, "'").split(/\n+/).map((l) => l.split(/\bdef\.\s|\bdefeat(?:s|ed)\s/i)).filter((p) => p.length === 2 && p[0].length <= 200);
  const mark = /\(c\)/i;
  if (!wins.some((p) => p.some((t) => mark.test(t)))) return body;
  const people = Object.entries(names || {}).filter(([en, ar]) => en && ar && /^[ء-ي\s]+$/.test(ar) && !/بطول|لقب|نزال|عرض/.test(ar) && ar.trim().length >= 4);
  const known = (t: string) => people.filter(([, ar]) => new RegExp(`(?<![ء-ي])[وبل]?${ar.trim()}(?![ء-ي])`).test(t)).map(([en]) => en);
  const BELT = "(?:لقبه|لقبها|لقبهم|لقبهن|ألقابه|ألقابها|ألقابهم|ألقابهن|اللقب|الألقاب|البطولة|بطولته|بطولتها|بطولتهم|بطولتهن)";
  const kept = [
    new RegExp(`^(دافع|دافعت)\\s+([^\\n.]{2,110}?)\\s+عن\\s+${BELT}(?:\\s+بنجاح)?\\s+(?:ضد|أمام|بفوزه على|بفوزها على|بفوزهم على|بعد فوزه على|بعد فوزها على|بعد فوزهم على)\\s+([^\\n.،]+)[.،]`),
    new RegExp(`^(احتفظ|احتفظت|حافظ|حافظت)\\s+([^\\n.]{2,110}?)\\s+(?:ب|على\\s+)(?:${BELT}|لقب|بطولة)\\s+(?:بفوزه على|بفوزها على|بفوزهم على|بعد فوزه على|بعد فوزها على|بعد فوزهم على|أمام|ضد)\\s+([^\\n.،]+)[.،]`),
  ];
  const took = /^(انتزع|انتزعت)\s+([^\n.]{2,110}?)\s+(?:اللقب|البطولة|الألقاب|لقب|بطولة)(?:\s[^\n.]{0,50}?)?\s+من\s+([^\n.،]+)[.،]/;
  const lineOf = (w: string, l: string) => {
    const a = known(w), b = known(l);
    const hit = wins.filter(([x, y]) => a.length && b.length && inLines([x], a) && inLines([y], b));
    return hit.length === 1 ? hit[0] : null;
  };
  return String(body || "").replace(/^(\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*\n\s*)([^\n]+)/gm, (all, head, text) => {
    const k = kept.map((re) => text.match(re)).find(Boolean), t = k ? null : text.match(took);
    const m = k || t;
    const line = m && lineOf(m[2], m[3]);
    if (!m || !line || mark.test(line[0]) === mark.test(line[1]) || mark.test(line[0]) === !!k) return all;
    const loser = m[3].replace(/^(?:البطلة?|حامل اللقب|حاملة اللقب)\s+/, "");
    const she = /ت$/.test(m[1]);
    const rest = m[0].slice(-1) + text.slice(m[0].length);
    if (!k) return `${head}${she ? "احتفظت" : "احتفظ"} ${m[2]} باللقب على حساب ${loser}${rest}`;
    const winner = winnerNameOnly(m[2], people.map(([, ar]) => ar.trim()));
    // a belt does not change hands on a disqualification or a count-out: «Cody Rhodes def. Sami Zayn (c) via DQ»
    const cheap = /\b(?:DQ|disqualification)\b/i.test(line[1]) ? "بالاستبعاد" : /count-?\s?out/i.test(line[1]) ? "بالعد خارج الحلبة" : "";
    if (cheap) return `${head}${she ? "فازت" : "فاز"} ${winner} على ${loser}${text.includes(cheap) ? "" : ` ${cheap}`}${rest}`;
    return `${head}${she ? "فازت" : "فاز"} ${winner} باللقب على حساب ${loser}${rest}`;
  });
}
/**
 * A results report whose matches say who won in their sentence but carry no «🏆 الفائز» line: Wrestling Open RI of 21 December
 * was refused try after try, though the source is six plain «X def. Y» lines (INCIDENTS #1874). The line is written from
 * the match's own sentence, only when a source result line has that wrestler on its WINNING side; anything less sure stays refused.
 */
export function restoreWinnerLines(sourceLines: string, body: string, names: Record<string, string> = WRESTLER_NAMES_MAP, women: string[] = womenNames()): string {
  const wins = String(sourceLines || "").replace(/[‘’ʼ]/g, "'").split(/\n+/)
    .map((l) => l.split(/\bdef\.\s|\bdefeat(?:s|ed)\s/i)).filter((p) => p.length === 2 && p[0].length <= 200);
  if (!wins.length) return body;
  const people = Object.entries(names || {}).filter(([en, ar]) => en && ar && /[ء-ي]/.test(ar) && ar.trim().includes(" "));
  const parts = String(body || "").split(/^(?=\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*$)/m);
  const known = (text: string) => people.filter(([, ar]) => text.includes(ar.trim())).map(([en]) => en);
  // The n-th match of the report is the n-th result line of the source, only when the counts agree and no known name disagrees:
  // Girl Fight (INCIDENTS #1910) lost three winner lines because the glossary has no Ashlyn Alexander, VertVixen or Lili Ruiz.
  const matches = parts.filter((p) => /^\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)/.test(p));
  // Only the match's own sentence tells whose match it is: «تحدت مينا شيراكاوا…», a segment told after it, made the order look wrong
  // and the ROH TV report was refused again (INCIDENTS #2036).
  const told = (p: string) => known(p.slice(p.indexOf("\n") + 1).trim().split("\n")[0]);
  const sideBySide = matches.length === wins.length && matches.some((p, i) => inLines([wins[i].join(" ")], told(p)))
    && matches.every((p, i) => { const ens = told(p); return !ens.length || inLines([wins[i].join(" ")], ens); });
  return parts.map((part) => {
    const head = part.match(/^\*\*((?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*)\*\*[ \t]*\n/);
    if (!head || /🏆|🤝|النتيجة\s*:|الفائز/.test(part)) return part;
    const first = part.slice(head[0].length).match(/^\s*([^\n]+)/); // the match's sentence; what follows may tell of another match
    const m = first && WINNER_SENTENCES.map((re) => first[1].match(re)).find(Boolean);
    if (!first) return part;
    if (!m) return winnerFromSourceLine(part, head[0].length + first[0].length, first[1], head[1], wins, names, women);
    const own = wins[matches.indexOf(part)];
    let who = winnerNameOnly(m[2].trim(), people.map(([, ar]) => ar.trim()));
    // «فاز بوكر على…» for «Brady Booker def. …»: the source's own winner in full
    if (!known(who).length && sideBySide) who = people.find(([en, ar]) => inLines([own[0]], [en]) && ar.trim().split(/\s+/).includes(who))?.[1].trim() || who;
    const ens = known(who);
    // by its place: the winner is unknown to the glossary, and so is every name on the source's winning side
    const byPlace = !ens.length && sideBySide && !people.some(([en]) => inLines([own[0]], [en]));
    let line = ens.length ? wins.filter(([w]) => inLines([w], ens)) : byPlace ? [own] : [];
    // Kelani Jordan won twice on one night, alone and with Becky Lynch: the match at the report's own place decides (INCIDENTS #2001)
    if (line.length > 1 && sideBySide && line.includes(own) && people.every(([en, ar]) => !inLines([own[0].replace(/^[^:]*:\s*/, "")], [en]) || who.includes(ar.trim()))) line = [own];
    if (line.length !== 1 || inLines([line[0][1]], ens)) return part;
    const many = /^فريق\s/.test(who) || /&|,|\band\b/.test(line[0][0]);
    const she = /ت$/.test(m[1]) || /سيدات/.test(head[1]) || women.some((w) => who.includes(w));
    const label = many ? (she ? "الفائزات" : "الفائزون") : she ? "الفائزة" : "الفائز";
    const end = head[0].length + first[0].length;
    return `${part.slice(0, end)}\n\n🏆 **${label}:** ${who}${part.slice(end)}`;
  }).join("");
}

/**
 * «🏆 الفائز: دافع داميان بريست (البطل) عن لقبه بنجاح بعد فوزه على تريك ويليامز.»: the match's sentence sat on the winner line, the line
 * inside the heading's bold, and the whole match came twice (Columbus results, INCIDENTS #2023). The sentence goes back under its
 * heading, for restoreWinnerLines to write the winner, and a next match told in the very same sentence is dropped.
 */
export function sentenceOffWinnerLine(body: string): string {
  const HEAD = "\\*\\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)";
  const open = new RegExp(`^(${HEAD}[^*\\n]*)\\n(?:[ \\t]*\\n)*([ \\t]*🏆[^*\\n]*)\\*\\*[ \\t]*$`, "gm");
  const bare = new RegExp(`^(${HEAD}[^\\n]*\\*\\*[ \\t]*\\n(?:[ \\t]*\\n)*)[ \\t]*🏆[^\\n:]*:\\**[ \\t]*((?:فاز|فازت|دافع|دافعت|احتفظ|احتفظت|هزم|هزمت|تغلب|تغلبت|انتزع|انتزعت)\\s[^\\n]*?\\s(?:على|من|ضد|أمام|خصمه|خصمها)\\s[^\\n]+)$`, "gm");
  const text = String(body || "").replace(open, "$1**\n\n$2");
  const moved: string[] = [];
  const out = text.replace(bare, (_all, head, sentence) => { moved.push(sentence.trim()); return `${head}${sentence}`; });
  if (!moved.length) return text;
  const seen = new Set<string>();
  return out.split(new RegExp(`^(?=${HEAD})`, "m")).filter((part) => {
    const first = (part.match(new RegExp(`^${HEAD}[^\\n]*\\n\\s*([^\\n]+)`)) || [])[1]?.trim();
    if (!first || !moved.includes(first)) return true;
    return !seen.has(first) && !!seen.add(first);
  }).join("");
}

/**
 * «**المواجهة الأولى: نزال فردي**» with only «🏆 الفائز: كيفن أوينز.» under it (match_without_text, INCIDENTS #1993): the sentence is
 * written from the source's result line, «فاز كيفن أوينز على غونتر.». Only when one line has exactly the winners the report names
 * and the glossary knows every person on both sides; anything less sure stays refused.
 */
export function sentenceForBareWinner(sourceLines: string, body: string, names: Record<string, string> = WRESTLER_NAMES_MAP, women: string[] = womenNames()): string {
  const side = (t: string): string[] | null => {
    let rest = t.replace(SIDE_MARKS, " ").trim();
    // «The MFTs (Tama Tonga & Tala Tonga)» is its members
    rest = rest.replace(/[^(),]*\(([^()]+)\)/g, (_m, members) => ` & ${members}`);
    const list = rest.split(/\s*(?:,|&|\band\b)\s*/).map((n) => n.trim()).filter(Boolean).map((n) => (names[n] || "").trim());
    return list.length && list.every((ar) => /[ء-ي]/.test(ar)) ? list : null;
  };
  const results = String(sourceLines || "").replace(/[‘’ʼ]/g, "'").split(/\n+/)
    .map((l) => l.split(/\s+def\.\s+/i)).filter((p) => p.length === 2 && p[0].length <= 200)
    .map(([w, l]) => ({ win: side(w.replace(/^[^:]*:\s*/, "")), lose: side(l) }));
  return String(body || "").replace(/^(\*\*(?:المواجهة|النزال|المباراة|الحدث الرئيسي)[^\n]*\*\*[ \t]*\n(?:[ \t]*\n)*)([ \t]*🏆[^\n:]*:\**[ \t]*)([^\n]+)/gm, (all, head, label, value) => {
    const said = String(value).replace(/[.\s*]+$/, "").trim();
    const hit = results.filter(({ win, lose }) => win && lose && win.join(" و") === said);
    if (hit.length !== 1) return all;
    const she = hit[0].win!.every((w) => women.includes(w));
    return `${head}${she ? "فازت" : "فاز"} ${said} على ${hit[0].lose!.join(" و")}.\n\n${label}${value}`;
  });
}

/** «🏆 الفائزون: كايلي أليكسا وباريس فان ديل»: a winner line that names only women takes the feminine label (INCIDENTS #1875). */
export function womenWinnerLabel(body: string, women: string[] = womenNames()): string {
  const byLength = [...women].sort((a, b) => b.length - a.length);
  return String(body || "").replace(/^(🏆 \*\*)(الفائزون|الفائز)(:\*\* )([^\n]+)$/gm, (all, a, label, b, who) => {
    let rest = who, found = 0;
    for (const w of byLength) if (rest.includes(w)) { rest = rest.split(w).join(" "); found++; }
    return found && !/[A-Za-zء-ي]/.test(rest.replace(/(?<![ء-ي])و(?![ء-ي])/g, " ")) ? `${a}${label === "الفائز" ? "الفائزة" : "الفائزات"}${b}${who}` : all;
  });
}

/**
 * Every wrestler of a women's promotion is a woman: Stardom Dream Queendom said «🏆 الفائزون: بي بريستلي وفوكيجين ديث»
 * because neither name was in the women's list (INCIDENTS #1953). A joint show with a men's promotion is left alone.
 */
export function womenPromotionLabels(title: string, body: string): string {
  const t = String(title || "");
  if (!/\b(?:Stardom|Marigold|TJPW|Tokyo Joshi|Sendai Girls|Ice Ribbon|SHIMMER|Girl Fight)\b/i.test(t) || /\b(?:NJPW|New Japan|AEW|WWE|TNA|ROH|CMLL|AAA|NOAH|DDT)\b/i.test(t)) return body;
  const text = String(body || "");
  // Ice Ribbon had a man against a woman: a writer who says «فازت» of the women and «فاز شوجي إيشيكاوا على…» of him means a man (INCIDENTS #2013)
  const tellsApart = /^فازت\s/m.test(text);
  return text.replace(/^(🏆 \*\*)(الفائزون|الفائز)(?=:\*\* )/gm, (all, a, label, at: number) => {
    const before = text.slice(0, at).trimEnd().split("\n").pop() || "";
    if (label === "الفائز" && tellsApart && /^فاز\s/.test(before)) return all;
    return `${a}${label === "الفائز" ? "الفائزة" : "الفائزات"}`;
  });
}

export function droppedMatchResults(sourceText: string, body: string, names: Record<string, string> = WRESTLER_NAMES_MAP): string[] {
  const src = sourceWinnerLines(sourceText);
  if (!src.length) return [];
  const byArabic = arabicToEnglishNames(names);
  const out: string[] = [];
  for (const { head, text } of matchSections(body)) {
    if (/🏆|🤝|النتيجة\s*:|الفائز/.test(text)) continue;
    const ens = [...byArabic.entries()].filter(([ar]) => text.includes(ar)).flatMap(([, en]) => en);
    if (ens.length && inLines(src, ens)) out.push(head);
  }
  return out;
}

/**
 * The reverse, and an empty section. The 04:33 rewrite of the same report gave the TBS three-way — still under
 * way on Ringside's page — «🏆 الفائزة: كوين أميناتا … ونجحت في الاحتفاظ بلقبها», and left two match headings
 * with nothing under them (INCIDENTS #1251). A «🏆» line naming glossary wrestlers none of whom stands in a
 * source winner line, and a match heading with no text, are returned by their heading.
 */
export function unbackedOrEmptyMatches(sourceText: string, body: string, names: Record<string, string> = WRESTLER_NAMES_MAP): { unbacked: string[]; empty: string[] } {
  const src = resultContext(sourceText);
  const byArabic = arabicToEnglishNames(names);
  const announced = sourceResultLines(sourceText).filter((l) => /^["“'(]*the winners? (?:of|and)\b/i.test(l.trim()));
  const unbacked: string[] = [], empty: string[] = [];
  for (const { head, text } of matchSections(body)) {
    if (!text.replace(/\s+/g, "")) { empty.push(head); continue; }
    const win = text.match(/🏆[^\n]*/);
    if (!win) continue;
    const ens = [...byArabic.entries()].filter(([ar]) => win[0].includes(ar)).flatMap(([, en]) => en);
    if (ens.length && !inLines(src, withSurnames(ens))) { unbacked.push(head); continue; }
    // «The winner and new WWE United States Champion, Damian Priest!» under a report that crowns Trick Williams (#1793)
    const opening = text.trim().split(/[.\n]/)[0]; // who met whom; a run-in after the match names other winners
    const announcedHere = [...byArabic.entries()].filter(([ar, en]) => opening.includes(ar) && !win[0].includes(ar) && inLines(announced, en));
    if (ens.length && announcedHere.length && !inLines(announced, ens)) { unbacked.push(head); continue; }
    // A winner line with no glossary name («🏆 الفائزون: سكاي فريق»): judge it by the match's wrestlers. When the
    // source names them but none stands in a result line, the match had no result yet (ROH tag titles, Dynamite
    // 11 Nov, INCIDENTS #1253).
    if (!ens.length && !NO_WINNER_VALUE.test(win[0].replace(/^🏆[^:]*:\**\s*/, "").trim())) {
      const sides = [...byArabic.entries()].filter(([ar]) => text.includes(ar)).flatMap(([, en]) => en);
      const lines = sourceResultLines(sourceText);
      const named = sides.filter((en) => inLines(lines, [en]));
      if (named.length >= 2 && !inLines(src, withSurnames(named))) unbacked.push(head);
    }
  }
  return { unbacked, empty };
}

export function extraWinners(sourceText: string, body: string): number {
  const winners = [...String(body || "").matchAll(/🏆[ \t]*\*{0,2}[ \t]*الفائز(?:ة|ان|تان|ون|ات)?[ \t]*:?[ \t]*\*{0,2}[ \t]*:?[ \t]*([^\n]+)/g)]
    .filter(m => !NO_WINNER_VALUE.test(m[1].trim())).length;
  return Math.max(0, winners - countDistinctResults(sourceText));
}

/**
 * countResultLines, with «def. … to retain the title» counted once: «retain» on a line that already has another
 * outcome word is the same result. Dynamite 11 Nov: «Tommaso Ciampa (c) def. "Speedball" Mike Bailey to retain the
 * title» counted twice, so the ROH tag match — only «vs.» in the source — got an invented winner and 7 winners
 * matched 7 «results» (INCIDENTS #1253). «… for the win. Winner: Punk» is one result too: the «Winner:» lines are
 * counted apart, and the higher of the two counts is the number of matches (INCIDENTS #2020).
 */
export function countDistinctResults(plainText: string): number {
  const winnerLine = /\bwinners?\s*:/gi;
  const named = (String(plainText || "").match(winnerLine) || []).length;
  let n = 0;
  // sentence by sentence: the page's text often comes as one line, and a «retained» of one match ate another's win (#1748)
  for (const line of String(plainText || "").replace(winnerLine, " ").split(/\n+|(?<=[.!?])(?<!\b(?:def|vs|jr|sr|mr|mrs|dr|st)\.)\s+(?=[A-Z])/)) {
    const all = countResultLines(line);
    if (!all) continue;
    const retains = (line.match(/\b(?:retains?|retained|successfully defend(?:s|ed))\b/gi) || []).length;
    n += all - retains > 0 ? all - retains : 1;
  }
  return Math.max(n, named);
}

/**
 * Glossary names the source's results carry that the Arabic report never writes. NJPW 7 Oct: the
 * main event «YOH def. Robbie X» came out «ضد روبي إيغلز» — the model swapped in the other Robbie
 * from the next line (INCIDENTS #335). Returns the source spellings missing from the body.
 */
export function sourceNamesMissing(sourceText: string, body: string): string[] {
  const src = String(sourceText || "").replace(/[‘’ʼ]/g, "'");
  const text = String(body || "");
  const found: string[] = [];
  for (const [english, arabic] of Object.entries(WRESTLER_NAMES_MAP)) {
    if (!english || !arabic || english === arabic || FEDERATION_OR_SHOW_NAME.test(english.trim())) continue;
    if (!/[ء-ي]/.test(arabic)) continue;
    try {
      const escaped = english.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // «a pretty damning way» is an adjective, not the wrestler Pretty: a name the source only writes in small letters is a
      // plain word, and «حريتي» became «بريتي» in a headline because of it (INCIDENTS #2029).
      const hits = src.match(new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, "giu")) || [];
      if (hits.some(h => h !== h.toLowerCase() || english === english.toLowerCase())) found.push(english);
    } catch {}
  }
  // «Robbie» alone is part of «Robbie Eagles» — only whole names count
  const names = found.filter(n => !found.some(o => o !== n && o.length > n.length && new RegExp(`(?<!\\p{L})${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "iu").test(o)));
  return names.filter(n => !text.includes(WRESTLER_NAMES_MAP[n]));
}

/**
 * «نتائج عرض WWE SmackDown (3 أكتوبر 2026)» for the 2 October show: the live report's later passes
 * dated it by the UTC day (INCIDENTS #249). When the source names the show's date («october-2-2026»,
 * «(10/2)», «October 2, 2026»), the «(D شهر YYYY)» in the Arabic title follows it.
 */
/** The show's (US) month/day the source gives — «november-9-2026» in its URL, «(11/9)» or «11/9/2026» in its title — else null. */
export function sourceShowMonthDay(source: string, bareSlash = false): { m: number; d: number } | null {
  const src = String(source || "").toLowerCase();
  let m: number | null = null, d: number | null = null;
  const named = src.match(new RegExp(`\\b(${EN_MONTHS.join("|")})[-\\s]+(\\d{1,2})(?:st|nd|rd|th)?,?[-\\s]+(?:20\\d{2})\\b`));
  if (named) { m = EN_MONTHS.indexOf(named[1]); d = +named[2]; }
  else {
    const slash = src.match(/\((\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\)/) || (bareSlash ? src.match(/(?<![\d\/])(\d{1,2})\/(\d{1,2})\/(?:20)?\d{2}(?![\d\/])/) : null);
    if (slash) { m = +slash[1] - 1; d = +slash[2]; }
  }
  if (m === null || d === null || m < 0 || m > 11 || d < 1 || d > 31) return null;
  return { m, d };
}

/**
 * The «(9 نوفمبر)» added to a headline another story already uses is the SHOW's date, not the day the bot
 * published: «عرض WWE RAW: ثلاثة أمور كرهناها… (10 نوفمبر)» for the 9 November RAW (INCIDENTS #1203). Source
 * date first, then the first date the story's own body gives, then the publish day.
 */
export function duplicateTitleDateSuffix(source: string, body: string, iso: string): string {
  const src = sourceShowMonthDay(source, true);
  if (src) return `${src.d} ${AR_MONTHS[src.m]}`;
  const inBody = String(body || "").match(new RegExp(`(?<!\\d)(\\d{1,2})\\s+(${AR_MONTHS.join("|")})`));
  if (inBody) return `${+inBody[1]} ${inBody[2]}`;
  return `${Number(iso.slice(8, 10))} ${AR_MONTH_NAMES[Number(iso.slice(5, 7)) - 1]}`;
}

/**
 * «NWA Powerrr Results (12/19)» names no year and the headline said 2023, in December 2026 (INCIDENTS #1836). With no year in
 * the source, the show's year is the one that puts its day nearest to the day the source published. Null: keep the title's year.
 */
export function yearOfShow(m: number, d: number, source: string, postDate: string): number | null {
  const posted = Date.parse(postDate);
  // «(12/31/26)» posted on 1 January: the year written with the day is the show's, never the publish day's (INCIDENTS #2013)
  const own = String(source || "").match(/\((\d{1,2})\/(\d{1,2})\/(?:20)?(\d{2})\)/);
  if (own && +own[1] === m + 1) return 2000 + +own[3];
  const named = String(source || "").toLowerCase().match(new RegExp(`\\b${EN_MONTHS[m]}[-\\s]+\\d{1,2}(?:st|nd|rd|th)?,?[-\\s]+(20\\d{2})\\b`));
  if (named) return +named[1];
  if (!posted || /(?<!\d)20\d{2}(?!\d)|\(\d{1,2}\/\d{1,2}\/\d{2}\)/.test(String(source || ""))) return null;
  const y = new Date(posted).getUTCFullYear();
  const away = (year: number) => Math.abs(Date.UTC(year, m, d) - posted);
  return [y - 1, y, y + 1].sort((a, b) => away(a) - away(b))[0];
}

export function alignTitleDateToSource(title: string, source: string, body = "", postDate = ""): string {
  const md = sourceShowMonthDay(source);
  if (!md) return title;
  let { m, d } = md;
  // Fightful's headline said «(11/20)» and its text «November 21»: the story's body followed the text and the title was
  // moved to 20, so title and body disagreed (Marvelous Pro report, INCIDENTS #1472). When the body gives one other day of
  // that month, one day away, and never the headline's day, the title follows the body.
  const bodyDays = [...String(body || "").matchAll(new RegExp(`(?<!\\d)(\\d{1,2})\\s+${AR_MONTHS[m]}`, "g"))].map(x => +x[1]);
  if (bodyDays.length && !bodyDays.includes(d) && new Set(bodyDays).size === 1 && Math.abs(bodyDays[0] - d) === 1) d = bodyDays[0];
  return String(title || "").replace(new RegExp(`\\((\\d{1,2}|أول)\\s+(${AR_MONTHS.join("|")})\\s+(\\d{4})\\)`), (_all, _d, _mo, y) => `(${d} ${AR_MONTHS[m!]} ${yearOfShow(m, d, source, postDate) ?? y})`);
}

export function recentShowNames(hours: number = 24, newsDir: string = NEWS_DIR): string[] {
  const names = new Set<string>();
  if (!fs.existsSync(newsDir)) return [];
  const cutoff = Date.now() - hours * 3600_000;
  for (const file of fs.readdirSync(newsDir)) {
    if (!/^\d{14}-.*\.md$/.test(file)) continue;
    try {
      const content = fs.readFileSync(path.join(newsDir, file), "utf-8");
      const published = content.match(/^published_at:\s*(\S+)/m);
      // a live results report is first published when the show starts and its date moves with every update: the show
      // ended at its last update. WrestleDream's report went up at 23:24 and was last updated at 04:17; the Hangman
      // story at 06:25 was 7 hours after the first and «old», so its result reached Telegram and Facebook (owner 2026-10-18)
      const dated = content.match(/^date:\s*(\S+)/m);
      const when = published || dated ? Math.max(published ? Date.parse(published[1]) || 0 : 0, dated ? Date.parse(dated[1]) || 0 : 0) : getFrontmatterDateMs(content);
      if (!(when >= cutoff)) continue;
      const src = content.match(/^source_title:\s*(.+)$/m);
      if (!src) continue;
      const raw = src[1].trim();
      const name = showResultsKey(raw.startsWith('"') ? JSON.parse(raw) : raw).name;
      if (name.split(" ").length >= 2) names.add(name);
    } catch { continue; }
  }
  return [...names];
}

/**
 * A story about a match at a show that aired in the last hours gives its outcome away
 * even when the title is an announcement: "Thekla Vs. Mercedes Mone Official For AEW
 * WrestleDream" opens with "At AEW All Out 2026, Thekla and Willow Nightingale went up
 * against each other to determine Mercedes Mone's challenger" (INCIDENTS #79).
 * The window is three days, not 12 hours: «Andrade: Pac Has To Be A World Champion…» opened
 * with "he defended his AEW National Championship against Pac and retained the belt" at
 * All Out 15 hours after the show and reached Telegram and Facebook (INCIDENTS #94).
 */
export function revealsTonightsMatch(rawTitle: string, plainText: string, shows: string[] = recentShowNames()): boolean {
  if (!shows.length) return false;
  const text = `${rawTitle} ${plainText.slice(0, 700)}`.toLowerCase().replace(/[^a-z0-9#.' ]+/g, " ").replace(/\s+/g, " ");
  if (!shows.some(n => text.includes(n))) return false;
  // The result can sit anywhere in a story about the show: «How Will Ospreay's Assassin's Creed
  // Entrance At AEW All Out Came Together» said in its third paragraph that he beat Moxley to
  // retain (INCIDENTS #98). Past the lead only unmistakable result phrases count.
  if (LEAD_OUTCOME_WORDS.test(plainText)) return true;
  return /\b(?:to determine|number one contender|#1 contender|no\. 1 contender|contendership|eliminator|went up against|faced off|squared off|battled|defeat\w*|beat|won|wins?|victory|pinn?ed|retain\w*|lost|the (?:bout|match) ended|finish)\b/i.test(text);
}

/** The text a social post carries: the title and the story's opening (the site's snippet is
 *  its first ~220 letters). Markdown, links and embeds stripped. */
export function socialOpening(body: string, max = 300): string {
  return String(body || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ").replace(/^#+\s*/gm, "").replace(/[*_>`|]/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * Does the post that would go to social (final title + opening) give away a match result or a
 * return/debut? Word lists always missed a phrasing («نجاحه في تجاوز عقبة جون موكسلي», INCIDENTS
 * #71/#104), so the finished text is read for its meaning. The shield holds a story when this
 * OR its word rules say so; with no answer (AI down) the word rules decide alone.
 */
export type SocialPriority = "high" | "normal" | "low";
export type SocialVerdict = { spoils: boolean; kind: "result" | "return" | "show" | "none"; note: string; age: "recent" | "old" | "none"; priority?: SocialPriority };

const EN_MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
/** Month-day pairs a text states: «28 سبتمبر», «September 28», «9/28». */
function statedMonthDays(text: string): { m: number; d: number }[] {
  const out: { m: number; d: number }[] = [];
  for (const x of text.matchAll(new RegExp(`(\\d{1,2})\\s+(${AR_MONTHS.join("|")})`, "g"))) out.push({ m: AR_MONTHS.indexOf(x[2]), d: +x[1] });
  for (const x of text.matchAll(new RegExp(`\\b(${EN_MONTHS.join("|")})\\s+(\\d{1,2})\\b`, "gi"))) out.push({ m: EN_MONTHS.indexOf(x[1].toLowerCase()), d: +x[2] });
  for (const x of text.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?(?![\d/])/g)) if (+x[1] >= 1 && +x[1] <= 12) out.push({ m: +x[1] - 1, d: +x[2] });
  return out.filter(x => x.d >= 1 && x.d <= 31);
}

/** What makes something that happened on a show a spoiler: a result, a title changing hands, a return or debut, or a
 *  surprise — an attack, a betrayal, an injury. A match made for a coming show, a tournament's rules, a card or an
 *  interview are not (owner 2026-12-09: «بيحجب اخبار عادية جدا مفهاش اي حاجة», INCIDENTS #1574). */
export function showSurprise(sourceTitle: string, arabicLead: string): boolean {
  const en = (sourceTitle || "").toLowerCase();
  if (/\b(?:attack(?:s|ed)?|assault(?:s|ed)?|ambush(?:es|ed)?|betray(?:s|ed)?|turns? on|turned on|heel turn|face turn|returns?|returned|debut(?:s|ed)?|surprise|injur(?:y|ed|es)|wins?|won|defeats?|defeated|beats?|retains?|retained|captures?|captured|new champion|pins?|pinned|eliminat(?:es|ed))\b/.test(en)) return true;
  const ar = arabicLead || "";
  return /(?<![\u0621-\u064A])(?:و|ف)?(?:يهاجم|تهاجم|يهاجمون|هاجم|هاجمت|هاجموا|هجوم|اعتداء|يعتدي|تعتدي|ينقلب|تنقلب|انقلب|انقلبت|خيانة|يخون|تخون|خان|يغدر|غدر|يعود|تعود|عودة|عاد|عادت|ظهور|يظهر|تظهر|ظهر|ظهرت|يفوز|تفوز|فاز|فازت|يهزم|تهزم|هزم|هزمت|يحتفظ|تحتفظ|احتفظ|احتفظت|يخسر|تخسر|خسر|خسرت|ينتزع|تنتزع|انتزع|يتوج|تتوج|تتويج|توج|بطل جديد|بطلة جديدة|يثبت|تثبت|ثبت|إصابة|يصاب|تصاب|أصيب|أصيبت|يقصي|تقصي|أقصى)(?![\u0621-\u064A])/.test(ar);
}

/**
 * Something that happened ON a show that aired in the last 24 hours — a match made during it, a
 * contract signing, an attack, an appearance — is a spoiler of that show, not only a result: «Big
 * Match Added To Money In The Bank During 9/28 WWE RAW» reached Telegram and Facebook while RAW was
 * still on the air (INCIDENTS #114). Read from the English source title and the finished Arabic
 * title + opening; a preview («will», «scheduled», «tonight … will») is not something that happened.
 */
export function happenedOnRecentShow(sourceTitle: string, arabicLead: string, shows: string[] = recentShowNames(SPOILER_HOURS)): boolean {
  if (!shows.length) return false;
  const en = (sourceTitle || "").toLowerCase().replace(/[^a-z0-9/' ]+/g, " ").replace(/\s+/g, " ");
  const ar = (arabicLead || "").toLowerCase().replace(/\s+/g, " ");
  for (const show of shows) {
    const s = show.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b(?:during|on|at|after)\\s+(?:this week'?s\\s+|monday'?s\\s+|last night'?s\\s+|tonight'?s\\s+)?(?:\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\s+)?${s}\\b`).test(en)
      && !/\b(?:will|to (?:appear|face|compete|return)|scheduled|preview|plans?|what to expect|how to watch|start time|lineup|card)\b/.test(en)) return true;
    // «تخلت عن اللقب خلال عرض WWE RAW في شهر أغسطس من عام 2025» is history, not tonight (INCIDENTS #119):
    // a date, a year or «الماضي/منذ» right after the show name means another episode.
    const onShow = new RegExp(`(?:خلال|أثناء|اثناء|شهد|في ختام|في افتتاح|بعد)\\s+(?:حلقة\\s+)?(?:عرض\\s+)?${s}(.{0,70})`, "g");
    if (!/(?:المقرر|المرتقب|سيشهد|يستعد|ستقام|سيقام|مرشح|توقعات|القادم)/.test(ar)
      && [...ar.matchAll(onShow)].some(m => !isOtherEpisode(m[1]))) return true;
    // Next week's card for the show that just aired was made ON that show: «AAA World Cruiserweight
    // Title Bout, Becky Lynch vs. Liv Morgan, More Set For 10/5 WWE Raw» went to Telegram, Facebook
    // and Instagram an hour after RAW went off the air (INCIDENTS #117).
    const nextEpisodeEn = new RegExp(`\\b(?:set for|confirmed for|announced for|added to|lineup for|card for|for next week'?s)\\s+(?:(\\d{1,2})/(\\d{1,2})\\s+|(${EN_MONTHS.join("|")})\\s+(\\d{1,2})\\s+)?${s}\\b`).exec(en);
    if (nextEpisodeEn) {
      const [, mm, dd, mon, day] = nextEpisodeEn;
      const m = mm ? +mm - 1 : mon ? EN_MONTHS.indexOf(mon) : -1, d = mm ? +dd : day ? +day : 0;
      if (m < 0 || isDaysAhead(m, d, 3)) return true;
    }
    if (new RegExp(`${s}\\s+(?:القادم|المقبل)|${s}\\s+(?:في\\s+)?الأسبوع\\s+(?:القادم|المقبل)`).test(ar)) return true;
  }
  return false;
}

/** Words right after «خلال عرض X» that place it on an earlier episode: «الماضي», a past year, a date
 *  that isn't today or yesterday. «… الذي أقيم يوم 28 سبتمبر 2026» the night of the show is tonight. */
function isOtherEpisode(after: string, now = Date.now()): boolean {
  if (/(?:الماضي|الماضية|السابق|السابقة|منذ|قبل\s+\S+\s+(?:أيام|أسابيع|أشهر|سنوات|سنة|شهر))/.test(after)) return true;
  const year = new Date(now).getUTCFullYear();
  if ((after.match(/\b(?:19|20)\d{2}\b/g) || []).some(y => +y !== year)) return true;
  const dates = statedMonthDays(after);
  if (dates.length) {
    const recent = [0, 1].map(i => new Date(now - i * 86400_000)).map(d => ({ m: d.getUTCMonth(), d: d.getUTCDate() }));
    return !dates.some(x => recent.some(r => r.m === x.m && r.d === x.d));
  }
  // A bare month («في شهر أغسطس») with no day is another episode unless it is this month
  const month = AR_MONTHS.findIndex(m => after.includes(m));
  return month >= 0 && month !== new Date(now).getUTCMonth();
}

/** Is month/day at least `days` days after now (this year or, across new year, the next)? */
function isDaysAhead(month: number, day: number, days: number, now = Date.now()): boolean {
  const y = new Date(now).getUTCFullYear();
  const t = [y, y + 1].map(yy => Date.UTC(yy, month, day)).find(x => x > now - 86400_000) ?? 0;
  return t - now >= (days - 1) * 86400_000;
}

/**
 * The model's «old» is only trusted when nothing in the text says otherwise. It called «RAW, 28
 * September» over 24 hours old at 01:00 UTC on the 29th, while RAW was still on the air in America
 * (INCIDENTS #114). A stated date of today or yesterday (UTC), or a show that aired in the last 24
 * hours, can't be «old».
 */
// Weekly TV and the night it airs (8pm New York = 00:00 UTC the next day). The results report is
// the only other record of «aired», and it comes out after the show — so a story written before the
// show was judged against the model's guess: «Mason Rook not cleared for NXT» two hours before NXT
// was held as «something from a show that aired» (INCIDENTS #156).
// Thursday streams too (MLW Fusion, ROH TV, WWE Main Event): Yota Tsuji's Fusion teaser was held a
// day later because Fusion wasn't known as a weekly show (INCIDENTS #243)
const WEEKLY_TV: [string, number][] = [["wwe raw", 1], ["wwe nxt", 2], ["aew dynamite", 3], ["tna impact", 4], ["wwe smackdown", 5], ["aew collision", 6], ["mlw fusion", 4], ["roh tv", 4], ["wwe main event", 4]];
/** A story whose source title is about New Japan Pro-Wrestling. */
export function isNjpwStory(sourceTitle: string): boolean {
  return /\bNJPW\b|\bNew Japan\b|\bWrestle Kingdom\b|\bG1 Climax\b|\bBest of the Super Juniors\b/i.test(sourceTitle || "");
}

/** A report of a taped show's results before it airs: «… Spoilers From 9/26 Taping», «تسريبات عرض…». */
export function isTapingSpoiler(sourceTitle: string, arabicTitle: string = ""): boolean {
  return /\bspoilers?\b|\btap(?:ing|ings|ed)\b/i.test(sourceTitle || "") || /(?:^|[\s«])تسريبات?(?:\s|$)/.test(arabicTitle || "");
}

/** The results prompt of a taped show. The episodes air later, so the writer treated every match as still to come and left
 *  out all the winners: the NXT tapings of 22 and 29 December were refused in every try (INCIDENTS #1748). */
export function tapingResultsRule(sourceTitle: string): string {
  if (!isTapingSpoiler(sourceTitle)) return "";
  return `\n\nتنبيه حاسم (عرض مسجل): العرض ده اتسجل خلاص ونزالاته انتهت، حتى لو تاريخ إذاعته لسه ما جاش. اكتب كل النزالات بصيغة الماضي، وتحت كل نزال له «def.» أو «defeated» في المصدر سطر «🏆 **الفائز:**» باسم الفائز. ممنوع «سيواجه» أو «مواجهة مرتقبة» لنزال له نتيجة في المصدر. ولو المصدر فيه أكثر من حلقة، اكتب قبل نزالات كل حلقة جملة بتاريخ إذاعتها.`;
}

/** «نتائج تسجيلات عرض WWE NXT (17 ديسمبر 2026): تفاصيل عروض 22 و29 ديسمبر»: the headline took the day we published, a date the
 *  story never mentions, and was refused (INCIDENTS #1748). A taping's headline carries the days the source says it airs. */
export function tapingTitleDates(title: string, sourceTitle: string): string {
  if (!isTapingSpoiler(sourceTitle)) return title;
  const m = String(title || "").match(/^(نتائج\s[^(:]*?)\s*\((\d{1,2})\s+([\u0600-\u06FF]+)\s+(20\d\d)\)(.*)$/);
  if (!m) return title;
  const aired = String(sourceTitle || "").replace(/\(?\btaped\b.*$/i, "");
  const dates = [...aired.matchAll(/(?<![\d\/])(\d{1,2})\/(\d{1,2})(?!\d)/g)].map((d) => ({ m: +d[1], d: +d[2] })).filter((d) => d.m >= 1 && d.m <= 12 && d.d >= 1 && d.d <= 31);
  if (!dates.length || dates.some((d) => d.d === +m[2] && AR_MONTH_NAMES[d.m - 1] === m[3])) return title;
  const oneMonth = dates.every((d) => d.m === dates[0].m);
  const when = oneMonth ? `${dates.map((d) => d.d).join(" و")} ${AR_MONTH_NAMES[dates[0].m - 1]} ${m[4]}` : dates.map((d) => `${d.d} ${AR_MONTH_NAMES[d.m - 1]}`).join(" و");
  // a second half that only repeats the same days goes
  const tail = dates.every((d) => new RegExp(`(?<!\\d)${d.d}(?!\\d)`).test(m[5])) ? "" : m[5];
  return `${m[1]} (${when})${tail}`;
}

/** Weekly shows whose latest airing started within the last `hours` (and has started). */
export function weeklyShowsAiredWithin(hours = 27, now = Date.now()): string[] {
  const out: string[] = [];
  for (const [name, weekday] of WEEKLY_TV) {
    const slotDay = (weekday + 1) % 7;
    const d = new Date(now);
    const back = (d.getUTCDay() - slotDay + 7) % 7;
    const slot = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back);
    if (slot <= now && now - slot < hours * 3600_000) out.push(name);
  }
  return out;
}

// How long each weekly show runs. The spoiler window starts when the show ends, not a flat 3 hours
// after it starts: Wren Sinclair's interview about NXT's battle royal was held at 08:54 UTC, nearly
// 7 hours after NXT went off the air at 02:00 (INCIDENTS #329).
const WEEKLY_TV_HOURS: Record<string, number> = { "wwe raw": 3 };
/** Weekly shows that are on the air now or ended less than SPOILER_HOURS ago. */
export function weeklyShowsInSpoilerWindow(now = Date.now()): string[] {
  return WEEKLY_TV.map(([n]) => n).filter(n => weeklyShowsAiredWithin(SPOILER_HOURS + (WEEKLY_TV_HOURS[n] ?? 2), now).includes(n));
}

export function settleSpoilerAge(v: SocialVerdict, text: string, shows: string[] = recentShowNames(SPOILER_HOURS), now = Date.now(), weekShows: string[] = recentShowNames(24 * 7), aired: string[] = weeklyShowsInSpoilerWindow(now), dayShows: string[] = recentShowNames(48)): SocialVerdict {
  // «Something from a show» about a weekly show that hasn't aired in the last day is an
  // announcement before the show, not a spoiler (INCIDENTS #156).
  {
    const low = text.toLowerCase();
    const named = WEEKLY_TV.map(([n]) => n).filter(n => low.includes(n));
    const anyRecent = shows.some(n => low.includes(n.toLowerCase())) || named.some(n => aired.includes(n));
    if (v.spoils && v.kind === "show" && named.length && !anyRecent) return { ...v, spoils: false, kind: "none", age: "none" };
  }
  // Dates are US (Eastern) show dates: a date counts as recent only within the spoiler window
  const recentDays = [0, SPOILER_HOURS + 3].map(h => new Date(now - h * 3600_000 - 4 * 3600_000)).map(d => ({ m: d.getUTCMonth(), d: d.getUTCDate() }));
  const datedRecently = statedMonthDays(text).some(x => recentDays.some(r => r.m === x.m && r.d === x.d));
  const lower = text.toLowerCase();
  const recentShow = shows.some(n => lower.includes(n)) || aired.some(n => lower.includes(n));
  // The reverse slip: the model called Ospreay's win at AEW All Out «recent» three days after the
  // show and held the story (INCIDENTS #155). A result — or a debut or return (Jaida Parker's RAW
  // debut, 40 hours on: INCIDENTS #159) — that names only a show whose last results report is over
  // 24 hours old and that hasn't aired since, with no recent date, is ordinary news — not a spoiler.
  // …whether or not the model called it a spoiler: Wardlow's return story, a day after Dynamite, came back
  // «not a spoiler, recent» and the title rule held it anyway (INCIDENTS #223).
  // …but only when that report really is the latest episode: a weekly show whose last report is over two days old
  // has a new episode by now. Mercedes Moné's title defence at «AEW Dynamite: Grand Slam Paris», a special on another
  // night with no report yet, was dated by last week's Dynamite, called «old», and reached Telegram and Facebook
  // (INCIDENTS #317).
  const weekly = new Set(WEEKLY_TV.map(([n]) => n));
  if (v.age === "recent" && !datedRecently && !recentShow && weekShows.some(n => !shows.includes(n) && lower.includes(n) && (!weekly.has(n) || dayShows.includes(n)))) {
    return { ...v, spoils: false, kind: "none", age: "old" };
  }
  // A result placed in a past month and nothing recent: Lola Vice's NXT title win «at Stand &
  // Deliver in April» was called «recent» and held on 1 October (INCIDENTS #197). The month must
  // be neither this one nor yesterday's, so «سبتمبر» on the 1st of October still counts as recent.
  if (v.spoils && v.age === "recent" && !datedRecently && !recentShow) {
    const fresh = new Set([0, 1].map(i => new Date(now - i * 86400_000).getUTCMonth()));
    const months = [...text.matchAll(new RegExp(`(?<![\\u0600-\\u06FF])(${AR_MONTHS.join("|")})(?![\\u0600-\\u06FF])`, "g"))].map(x => AR_MONTHS.indexOf(x[1]))
      // English: capitalised only, and never «May» (the verb)
      .concat([...text.matchAll(new RegExp(`\\b(${EN_MONTHS.filter(m => m !== "may").map(m => m[0].toUpperCase() + m.slice(1)).join("|")})\\b`, "g"))].map(x => EN_MONTHS.indexOf(x[1].toLowerCase())));
    if (months.length && months.every(m => !fresh.has(m))) return { ...v, spoils: false, kind: "none", age: "old" };
  }
  if (v.age !== "old") return v;
  if (datedRecently || recentShow) return { ...v, age: "recent" };
  // «old» needs evidence in the text — a past month or date, a past year, «منذ سنوات/الماضي»…
  // Chantel Monroe's return on that night's WWE Main Event was called «old» only because Main
  // Event wasn't in the list of recent shows, and the return and the result reached all three
  // platforms (INCIDENTS #219). Without evidence the age is unclear and the title rules decide.
  return hasOldEvidence(text, now) ? v : { ...v, age: "unclear" as any };
}

/** Something in the text that places the event before the spoiler window (INCIDENTS #219). */
export function hasOldEvidence(text: string, now = Date.now()): boolean {
  const t = String(text || "");
  const fresh = new Set([0, 1].map(i => new Date(now - i * 86400_000).getUTCMonth()));
  const year = new Date(now).getUTCFullYear();
  if ([...t.matchAll(new RegExp(`(?<![\\u0600-\\u06FF])(${AR_MONTHS.join("|")})(?![\\u0600-\\u06FF])`, "g"))].some(x => !fresh.has(AR_MONTHS.indexOf(x[1])))) return true;
  if ([...t.matchAll(/(?<!\d)(19\d{2}|20\d{2})(?!\d)/g)].some(x => +x[1] < year)) return true;
  if (/(?<![\u0600-\u06FF])(?:منذ\s+(?:سنوات|أعوام|عام|سنة|أشهر|شهور|أسابيع|فترة)|العام\s+الماضي|الشهر\s+الماضي|الأسبوع\s+الماضي|في\s+وقت\s+سابق\s+من\s+(?:العام|الشهر)|سابقا|قبل\s+(?:سنوات|أعوام|أشهر|أسابيع))/.test(t)) return true;
  const recentDays = [0, 1].map(i => new Date(now - i * 86400_000 - 4 * 3600_000)).map(d => ({ m: d.getUTCMonth(), d: d.getUTCDate() }));
  return statedMonthDays(t).some(x => !recentDays.some(r => r.m === x.m && r.d === x.d));
}

export async function judgeSocialSpoiler(title: string, body: string, sourceTitle: string = "", sourceDate: string = ""): Promise<SocialVerdict | null> {
  const opening = socialOpening(body);
  const shows = [...new Set([...recentShowNames(SPOILER_HOURS), ...weeklyShowsInSpoilerWindow()])];
  // The owner's rule (2026-09-29): a result or a return is a spoiler for 24 hours only. After
  // that it is ordinary news and goes out like any other story.
  const now = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
  // Weekday arithmetic is where the model slipped («السبت الماضي… ضمن الـ24 ساعة» on a Tuesday —
  // INCIDENTS #110): hand it the last week's days with their dates and ages instead.
  const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const AR_MONTHS_FULL = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const days = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(Date.now() - i * 86400_000);
    const label = i === 0 ? "النهارده" : i === 1 ? "امبارح" : `من ${i} أيام`;
    return `${AR_DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${AR_MONTHS_FULL[d.getUTCMonth()]} = ${label}${i >= 2 ? " (أكتر من ٦ ساعات أكيد)" : i === 1 ? " (غالبا أكتر من ٦ ساعات)" : ""}`;
  }).join("، ");
  const prompt = `أنت مراجع لمنشورات صفحات موقع عرب راسلنج على السوشيال ميديا. المتابعين مش عايزين «حرق»: أي معلومة تكشف نتيجة نزال أو عودة/ظهور لمصارع قبل ما يشوفوا العرض بنفسهم.
قاعدة صاحب الموقع: الحرق مدته ٦ ساعات بس. أي نزال أو عودة حصل من أكتر من ٦ ساعات بقى خبر عادي ومش حرق.
الوقت دلوقتي: ${now}.${sourceDate ? ` المصدر نشر الخبر: ${sourceDate}.` : ""}
الأيام (بتوقيت جرينتش): ${days}. استخدم الجدول ده لأي «يوم كذا اللي فات» في النص، ومتحسبش بنفسك. عرض أمريكي بليل ممكن يبقى تاريخه بتوقيت جرينتش اليوم اللي بعده: عرض تاريخه «امبارح» أو «النهارده» ممكن يكون لسه خالص من ساعة أو لسه شغال، فده مش «old».
${shows.length ? `العروض اللي اتذاعت في آخر ٦ ساعات (أي حاجة حصلت فيها لسه حرق): ${shows.join("، ")}.` : ""}

المنشور هيحتوي بالظبط على العنوان وأول الخبر ده (مش أكتر):
العنوان: ${JSON.stringify(title)}
أول الخبر: ${JSON.stringify(opening)}
(عنوان المصدر الإنجليزي للسياق فقط، مش هيتنشر: ${JSON.stringify(sourceTitle)})

اعتبره حرق (spoils = true) لو النص اللي هيتنشر (العنوان أو أول الخبر) يكشف بأي صياغة، صريحة أو ضمنية، حدث حصل في آخر ٦ ساعات:
- مين فاز أو خسر في نزال، أو احتفظ بلقب أو خسره أو فاز بيه، أو تأهل أو خرج، أو إن النزال اتوقف أو انتهى بشكل معين (kind = "result").
- إن مصارع رجع أو ظهر لأول مرة أو عمل ظهور مفاجئ في عرض (kind = "return").
- مفاجأة حصلت جوه عرض اتذاع في آخر ٦ ساعات وبتكشف اللي حصل فيه: هجوم، أو خيانة أو انقلاب، أو إصابة في العرض، أو ظهور مفاجئ (kind = "show"). مثال: «فريق ذا 946 يهاجم سيث رولينز في رو» = حرق لو رو اتذاع في آخر ٦ ساعات. (صاحب الموقع، ديسمبر ٢٠٢٦: الحجب للحرق الحقيقي بس — إعلان نزال جاي حتى لو اتعلن جوه العرض، أو قواعد بطولة، أو شكل العرض، أو مين هيواجه مين في عرض جاي = مش حرق.)

مش حرق (spoils = false): أي حدث عدّى عليه أكتر من ٦ ساعات، أو إعلان نزال أو عرض جاي (حتى لو اتعلن جوه عرض الليلة)، أو قواعد بطولة أو شكلها، أو كلام مصارع عن عرض قديم، أو معاينة لعرض لسه ماتذاعش، أو توقعات، أو تصريحات ومقابلات من غير نتيجة، أو إصابات وحالة صحية، أو تعاقدات ورحيل، أو وفاة وتأبين، أو كواليس، أو نسب مشاهدة، أو عودة لسه محصلتش (بيتمنى، ممكن، هل هيرجع)، أو خبر عن تقرير نتائج كامل لعرض.

قول كمان الحدث اللي بيتكلم عنه النص (النزال أو العودة أو اللي حصل في العرض) حصل إمتى: "recent" لو في آخر ٦ ساعات أو مش واضح، "old" لو واضح إنه عدّى عليه أكتر من ٦ ساعات (تاريخ أو يوم أو شهر في النص، أو «الأسبوع اللي فات»، أو إن المصدر نفسه نشر بعد العرض بأكتر من يوم)، "none" لو مفيش نزال ولا عودة في النص أصلًا.

وقيّم كمان أهمية الخبر لمتابعي إنستغرام (priority). إنستغرام بيقبل عدد محدود من المنشورات في اليوم، ومش كل خبر هيتنشر عليه، فخلي الحكم صارم:
- "high": خبر كبير يهم أغلب متابعي المصارعة العرب: وفاة، أو تعاقد أو رحيل أو اعتزال نجم معروف، أو إصابة نجم كبير، أو إعلان نزال أو عرض كبير في WWE أو AEW، أو قرار رسمي مهم، أو قضية كبيرة، أو تقرير نتائج عرض رئيسي، أو خبر عن نجم من الصف الأول (رومان رينز، سي ام بانك، كودي رودز، جون سينا، ذا روك…) فيه معلومة جديدة فعلًا.
- "normal": أخبار WWE وAEW وTNA العادية، وتصريحات نجوم معروفين فيها معلومة جديدة، والكواليس والخطط.
- "low": اتحادات مستقلة صغيرة أو محلية، وتصريحات بودكاست أو مقابلات من غير معلومة جديدة، والموجة التانية والتالتة من ردود الفعل والتأبين على نفس الحدث، وأخبار البيزنس والإعلام والمنتجات ونسب المشاهدة، ونتائج العروض المستقلة الصغيرة، ونجوم قدام أو مغمورين.

رد بـ JSON فقط: {"spoils": true|false, "kind": "result"|"return"|"show"|"none", "age": "recent"|"old"|"none", "priority": "high"|"normal"|"low", "note": "جملة عربية قصيرة: إيه اللي في النص بيكشف النتيجة وإمتى حصل، أو ليه مفيهوش حرق"}`;
  const text = await queryGemini(prompt, true, 0.1);
  if (!text) return null;
  const parsed = safeParseJson<{ spoils?: unknown; kind?: unknown; note?: unknown; age?: unknown; priority?: unknown }>(text);
  if (!parsed || typeof parsed.spoils !== "boolean") return null;
  const kind = parsed.kind === "result" || parsed.kind === "return" || parsed.kind === "show" ? parsed.kind : "none";
  const age = parsed.age === "old" || parsed.age === "none" ? parsed.age : "recent";
  const priority: SocialPriority = parsed.priority === "high" || parsed.priority === "low" ? parsed.priority : "normal";
  const verdict: SocialVerdict = { spoils: parsed.spoils, kind: parsed.spoils ? (kind === "none" ? "result" : kind) : "none", age, note: String(parsed.note || "").replace(/\s+/g, " ").trim().slice(0, 200), priority };
  return settleSpoilerAge(verdict, `${title} ${opening} ${sourceTitle}`, shows);
}

export function isSingleMatchResultArticle(rawTitle: string, plainText: string = ""): boolean {
  const title = (rawTitle || "").trim();
  if (!title) return false;

  // 1. RULE 1: Full show results are ALWAYS preserved (Never single match stubs)
  if (isShowResultsArticle(title, plainText)) {
    return false;
  }

  // 1.2 Returns / debuts / surprise appearances never go to social (owner, 2026-09-27).
  if (isReturnOrDebutStory(title, plainText)) return true;
  // 1.3 A match outcome in the TITLE («Sisters Of Win Score Win At AEW All Out»).
  if (leadHasMatchResult("", title)) return true;
  // 1.4 A match at a show that aired in the last hours, whatever the title says (INCIDENTS #79).
  if (revealsTonightsMatch(title, plainText)) return true;

  // 1.5 A leaked/revealed outcome ("Spoiler: Men's MITB Qualifying Outcome For 9/25
  // SmackDown Revealed") is a single-match result — INCIDENTS #56.
  if (/\bspoiler\b[^\n]*\b(?:outcome|result|winner|wins?|qualif\w*)\b/i.test(title) || /\b(?:outcome|winner)\b[^\n]*\brevealed\b/i.test(title)) {
    return true;
  }

  // 2. RULE 2: Preserved Content Safeguards (Must NEVER be blocked)
  // 2.1 Upcoming match announcements / Previews / Cards
  if (/\b(?:set for|announced for|added to|scheduled for|card for|match card|lineup for|line-up for|official for|will face|to face|to battle|to clash|to meet|to team|to challenge|to defend|to appear)\b/i.test(title)) {
    return false;
  }

  // 2.2 Signings, Releases & Departures (returns/debuts are blocked above — rule 1.2)
  if (/\b(?:signs? with|signed with|contract|free agent|re-signs?|departs?|leaves?|released by)\b/i.test(title)) {
    return false;
  }

  // 2.3 Backstage reports, Interviews, Quotes, Opinions & Reactions
  if (/\b(?:comments on|comments after|reacts to|reflects on|explains|discusses|reveals|details|opens up|recalls|speaks on|addresses|says|tells|praises|blasts|slams|shuts down|teases|advocates|pitches|names|backstage at|loves|remembers|unhappy with|frustrated with)\b/i.test(title)) {
    return false;
  }
  // Format like: 'Wrestler: Quote' or 'Wrestler On...'
  if (/^[A-Za-z0-9'\s\.\-]+?\s*:\s*['"“]/i.test(title) || /^[A-Za-z0-9'\s\.\-]+?\s+on\s+(?:why|how|what|his|her|their|the)\b/i.test(title)) {
    return false;
  }

  // 2.4 Medical, Injuries, Surgeries, Health, Movies & Non-match news
  if (/\b(?:injury|injured|surgery|torn acl|neck injury|pulled from|medical|health|hospital|out indefinitely|gofundme|trailer|movie|film|podcast|hall of fame|funeral|passes away|passed away|dies at|death of|historic gate|ticket sales|viewership|ratings)\b/i.test(title)) {
    return false;
  }

  // 2.5 Past the safeguards: a match outcome in the story's lead («after Jack Perry
  // defeated Shibata…»). Checked only here, so an injury or interview story that
  // mentions an old win in passing still goes out (Harley Cameron, INCIDENTS #74).
  if (leadHasMatchResult(plainText)) return true;

  // 3. RULE 3: POSITIVE IDENTIFICATION OF LIVE SINGLE-MATCH SPOILERS
  // A. Defeats / Beats / Pins / Submits / Triumphs Over (e.g. "X Defeats Y", "X Pins Y")
  const hasDefeatVerb = /\b(?:defeats?|defeated|defeating|def\.|beats?|beaten|pins?|pinned|submits?|submitted|triumphs? over|victorious over)\b/i.test(title);

  // B. Qualifiers / Tournaments (e.g. "Qualifies For Men's Money In The Bank", "Advances In Title Tournament")
  const hasQualifierVerb = /\b(?:qualifies? for|qualified for|advances? (?:to|in)|advanced (?:to|in)|eliminates?|eliminated from)\b/i.test(title);

  // C. Title Retains / Title Defenses (e.g. "Retains World Heavyweight Championship Against X")
  const hasRetainVerb = /\b(?:retains?|retained)\s+(?:the\s+)?(?:.*?\s+)?(?:championships?|titles?|champions?|gold|belts?|crowns?)|retains? against\b/i.test(title);

  // D. Title Wins / New Champions in single matches (e.g. "Wins Women's Title In Chile", "Captures TNT Championship")
  const hasWinVerb = /\b(?:wins?|won|captures?|captured|crowned(?: new)?|becomes(?: new)?)\s+(?:the\s+)?(?:.*?\s+)?(?:championships?|titles?|champions?|gold|belts?|crowns?|ladder match(?:es)?|battle royals?|eliminators?)\b/i.test(title) ||
                     /\bbecomes (?:the\s+)?no\.?\s*1 contender\b/i.test(title) ||
                     /\bearns (?:a\s+)?(?:.*?\s+)?title shot\b/i.test(title);

  // E. Survives to retain
  const hasSurviveVerb = /\bsurvives?.*to retain\b/i.test(title);

  // F. Live In-Show Angles / Attacks / Debuts / Segments during weekly shows (RAW, SmackDown, NXT, Dynamite, Collision)
  const hasLiveShow = /\b(?:on\s+(?:\d+[-\/]\d+\s+)?(?:WWE\s+)?(?:RAW|SmackDown|NXT)|on\s+(?:AEW\s+)?(?:Dynamite|Collision))\b/i.test(title);
  const hasLiveAngle = /\b(?:attacks?|ambushes?|turns on|brawls with|appears on|shows up on|confronts?|cost\b|interferes?)\b/i.test(title);

  if (hasDefeatVerb || hasQualifierVerb || hasRetainVerb || hasWinVerb || hasSurviveVerb) {
    return true;
  }
  if (hasLiveShow && hasLiveAngle) {
    return true;
  }

  return false;
}

// Fightful maintains evergreen "Full/Complete/Updated [federation] Roster"
// reference pages that get bumped with a fresh date_gmt whenever edited,
// making them look like ordinary new posts to the watcher. Their real
// content is a list of 100-300+ wrestler names grouped under headings
// (Men's, Women's, Tag Teams, Backstage Roles...) — not a narrative, so the
// site's "2-3 short paragraphs" rewrite prompt can only ever produce a vague
// summary paragraph about the page instead of reproducing the actual list,
// which is strictly worse than not publishing anything (a "complete list"
// headline whose body names a handful of stars and stops there).
// Anchored to the whole title, not just "contains roster" — genuine news
// often mentions a wrestler's "roster spot" in a sentence (e.g. "Says Khan
// Knows His Roster's Strengths"), which must still publish normally.
export function isRosterReferencePage(rawTitle: string): boolean {
  const title = (rawTitle || "").trim();
  if (!title) return false;
  // Evergreen reference pages (rosters, the free-agent list, current champions)
  // are 100+ names that can't fit the news format — rewriting them produced an
  // article promising «a list» with no names in it (2026-09-25, INCIDENTS #49).
  // «Full WWE Rosters For Raw, Smackdown, & Free Agents» (plural, brands after
  // it) and a bare «AAA Roster» are the same pages (2026-12-22, INCIDENTS #1808).
  const brand = "(?:wwe|raw|smackdown|nxt|evolve|aew|roh|tna|aaa|cmll|njpw|mlw|nwa|gcw|free\\s+agents?)";
  const brands = brand + "(?:(?:\\s|,|&(?:amp;|#0?38;)?|\\band\\b)+" + brand + ")*";
  return new RegExp("^(?:full|complete|updated)\\s+[a-z0-9\\s]{0,40}\\brosters?(?:\\s+for\\s+" + brands + ")?$", "i").test(title)
    || new RegExp("^" + brand + "(?:\\s+" + brand + ")?(?:\\s+wrestling)?\\s+rosters?$", "i").test(title)
    || /^(?:pro\s+wrestling\s+|wrestling\s+|wwe\s+|aew\s+)?free\s+agents?(?:\s+list|\s+tracker)?$/i.test(title)
    || /^(?:all\s+)?(?:current\s+)?(?:pro\s+)?wrestling\s+champions(?:\s+list)?$/i.test(title)
    || /^(?:list\s+of\s+)?all\s+current\s+champions$/i.test(title);
}

/**
 * A sportsbook's made-up bets on wrestlers («Charlotte Flair's Love Life Becomes Subject of Betting Odds»): Ringside News posted nine
 * in an hour, each one an advert for the site. Seven were written and then refused for its name; two went out once the copy editor
 * had taken the name away (INCIDENTS #1987). Odds on the matches of a real card («Final AEW Worlds End 2026 Betting Odds…») are news.
 */
export function isNoveltyBettingStory(rawTitle: string, plainText: string): boolean {
  const title = rawTitle || "";
  if (!/\b(?:betting\s+(?:odds|markets?)|odds\s+revealed)\b/i.test(title)) return false;
  return /\bbecomes?\s+(?:the\s+)?subject\s+of\b/i.test(title)
    || /\bspecial\s+(?:betting\s+)?odds\b/i.test(plainText || "");
}

// Programmatic safeguard: Ensures that show results titles NEVER spoil the match winners
export function sanitizeResultsTitleSpoilers(title: string): string {
  if (!title) return title;
  let clean = title;

  // Patterns in Arabic where a match winner is spoiled in a show results title:
  // e.g. "رومان رينز يهزم بينتا" -> "مواجهة نارية بين رومان رينز وبينتا"
  // e.g. "رومان رينز يسقط بينتا" -> "مواجهة نارية بين رومان رينز وبينتا"
  // e.g. "رومان رينز يتفوق على بينتا" -> "مواجهة نارية بين رومان رينز وبينتا"
  clean = clean.replace(/([^\s:،()]+(?:\s+[^\s:،()]+){0,3})\s+(?:يهزم|يسقط|يتفوق على|ينتصر على|يتغلب على)\s+([^\s:،()]+(?:\s+[^\s:،()]+){0,3})/g, "مواجهة نارية بين $1 و$2");
  
  // "ويحتفظ بـ..." -> "وصراع مشتعل على..."
  clean = clean.replace(/و?يحتفظ\s+(?:بلقبه|باللقب|ببطولة)\s*/g, "وصراع مشتعل على لقب ");
  clean = clean.replace(/و?يتوج\s+(?:بلقب|ببطولة)\s*/g, "ونزال تاريخي على بطولة ");

  return clean.replace(/\s+/g, " ").trim();
}

// Resilient JSON parser that handles code blocks, malformed quotes, and regex fallback
function safeParseJson<T>(rawText: string): T | null {
  if (!rawText) return null;
  let text = rawText.trim();

  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }

  // Auto-fix: if "title": unquoted text, wrap it cleanly in quotes
  text = text.replace(/"title"\s*:\s*([^"\n\r\{\[].*?)(,\s*\n|,\s*"|\n)/i, (m, val, ending) => {
    return `"title": "${val.trim().replace(/^"|"$/g, "")}"${ending}`;
  });

  try {
    return JSON.parse(text) as T;
  } catch (e1) {}

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const jsonBlock = text.slice(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(jsonBlock) as T;
    } catch (e2) {}
  }

  // Regex extraction fallback for resilient parsing of AI responses
  try {
    const titleMatch = text.match(/"title"\s*:\s*"([\s\S]+?)(?<!\\)",?\s*\n/i) ||
                       text.match(/"title"\s*:\s*"([^"]+)"/i) ||
                       text.match(/"title"\s*:\s*([^",\n\r]+)/i);
    const fedMatch = text.match(/"federation"\s*:\s*"([^"]+)"/i);
    const tagsMatch = text.match(/"tags"\s*:\s*\[([\s\S]*?)\]/i);
    const bodyMatch = text.match(/"body_markdown"\s*:\s*"([\s\S]+?)"\s*(?:,\s*"tags"|\})/i);

    if (titleMatch || bodyMatch) {
      const tags: string[] = [];
      if (tagsMatch) {
        const rawTags = tagsMatch[1].match(/"([^"]+)"/g);
        if (rawTags) {
          rawTags.forEach(t => tags.push(t.replace(/"/g, "").trim()));
        }
      }
      return {
        title: titleMatch ? titleMatch[1].replace(/\\"/g, '"').trim() : "",
        federation: fedMatch ? fedMatch[1].trim() : "INDIE",
        tags: tags.length ? tags : ["أخبار المصارعة"],
        body_markdown: bodyMatch ? bodyMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"').trim() : ""
      } as unknown as T;
    }
  } catch (e3) {}

  return null;
}

// Rewrites raw English post using Gemini into high-quality Arabic journalism
// Opinion/list pieces ("3 Things We Hated & 3 We Loved", "5 Takeaways", match
// ratings) promise N items in the headline; the default 120–180-word rule cut them
// down to a generic summary that delivered none of the promised items.
export function isListOrReviewArticle(title: string): boolean {
  return /\b\d+\s+(?:things|reasons|takeaways|moments|matches|thoughts|questions|winners|losers|biggest|best|worst|stars|ways|storylines)\b|\bwe (?:hated|loved)\b|\bhated\b.*\bloved\b|\bwinners\b.*\blosers\b|\b(?:grades?|ratings?|ranked|rankings?|report card|power rankings)\b/i.test(title || "");
}

/** The part of the source Gemini is given to write from. A check that asks for something «missing» must look here too: a 28,000-letter feature was refused 12 times in a day for four names that only came after it (INCIDENTS #1971). */
export function sourceForWriter(title: string, plainText: string): string {
  return plainText.slice(0, isListOrReviewArticle(title) ? SOURCE_LETTERS : 8000);
}

// «3 Things We Hated & 3 Things We Loved» puts «Hated: …» / «Loved: …» over every item. The John Cena Classic review
// came out with one item split in two and the last one («focuses on wrestling») dropped, so the count still looked
// right (INCIDENTS #1670). The headings go to Gemini as a numbered list, one bullet each.
export function reviewHeadings(plainText: string): string[] {
  const out: string[] = [];
  for (const m of String(plainText || "").matchAll(/(?<=^|[.!?"”)\s])(Hated|Loved):\s+((?:(?!\b(?:Hated|Loved):)[^\n]){5,90})/g)) out.push(`${m[1]}: ${m[2].trim()}`);
  return out.length >= 2 ? out : [];
}

// In the one-line text a heading runs on into its paragraph («Hated: 12 Too Many WWE Tonight's show started with Cody
// Rhodes…»), so a name from the paragraph counted as the item's subject and refused the review three times. The page's own
// heading tags give the heading alone; the one-line text is only the fallback (INCIDENTS #1880).
export function itemHeadings(html: string, plainText: string): string[] {
  const own = [...String(html || "").matchAll(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map(m => htmlToPlainText(m[2])).filter(h => /^(?:Hated|Loved):\s+\S/.test(h));
  return own.length >= 2 ? own : reviewHeadings(plainText);
}

/**
 * «Match of the Year: …» headings of a year-end awards page, as one line put before its text. The page is 36,000 letters and
 * the writer sees the first 8,000, so «Wrestler of the Year» and most of the winners never reached it (INCIDENTS #1981).
 */
export function awardWinners(html: string): string {
  const own = [...String(html || "").matchAll(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map(m => htmlToPlainText(m[2]).trim()).filter(h => /^[A-Z][^:]{2,40} of the Year:\s+\S/.test(h) && h.length < 140);
  return own.length >= 3 ? `All the winners: ${own.join("; ")}.\n` : "";
}

/** Prompt rule for that page: Pac's Black Arrow was written as Will Ospreay's award, and «Wrestler of the Year» was left out (INCIDENTS #1983). */
export function awardsRule(plainText: string): string {
  return /^All the winners: /.test(plainText) ? `   - **مقال جوائز سنوية**: أول سطر في المصدر (All the winners) فيه كل الجوائز وأصحابها. اذكر كل جائزة فيه مع صاحبها كما هو مكتوب بالضبط، وابدأ بـ«مصارع العام» و«نزال العام». ممنوع نسب جائزة لشخص غير المكتوب أمامها، و(tie) تعني تعادل اسمين في نفس الجائزة وليس أنهم فريق. الطول المسموح هنا حتى 250 كلمة بدلا من الحد المعتاد.\n` : "";
}

/**
 * A published report with its undecided matches taken out («ولم تصدر نتيجة النزال حتى الآن»): told to keep every paragraph, the writer copied
 * them word for word over the source's new results, and every update of Dynamite 1 January 2027 was refused (INCIDENTS #2038). The source
 * brings them back with their results.
 */
export function withoutOpenMatches(body: string): string {
  return String(body || "").split(/(?=^\s*\*\*[^*\n]+\*\*\s*$)/m)
    .filter(part => !(/(?:لم تصدر|لم تظهر|لم تعلن|لم تحسم) (?:بعد )?نتيجة|النتيجة (?:لم تصدر|غير معروفة)/.test(part) && !/🏆/.test(part))).join("");
}

/**
 * The published report, handed to Gemini when a live results report is updated. Without it the update was written from
 * scratch, came out shorter than the published one and was refused — Dynamite Holiday Bash stayed without its last two
 * matches (INCIDENTS #1845).
 */
export function publishedReportHint(publishedBody: string): string {
  const body = withoutOpenMatches(String(publishedBody || "")).trim();
  if (!body) return "";
  return `\n\nالتقرير المنشور حاليا على الموقع بين العلامتين. احتفظ بكل فقراته وتفاصيله (المقدمة، فقرات الكواليس، الخطابات، ما حدث بعد النزالات) وبأسماء المصارعين كما هي، وأضف إليه كل ما زاد في المصدر في مكانه بالترتيب، وصحح فقط ما يخالف المصدر. ممنوع اختصار التقرير أو حذف فقرة منه:\n<<<\n${body}\n>>>`;
}

async function rewriteWithGemini(
  originalTitle: string,
  plainText: string,
  categories: string[],
  postDate?: string,
  isUpdate: boolean = false,
  sourceUrl: string = "",
  publishedBody: string = "",
  refusedBefore: string = "",
  sourceLines: string = ""
): Promise<RewrittenArticle | null> {
  // 100% Bulletproof detection: Differentiates Full Show Results from Single News articles
  const isResultsPost = isShowResultsArticle(originalTitle, plainText);
  console.log(`[Watcher] Article classification: "${originalTitle}" -> [${isResultsPost ? "SHOW_RESULTS (نتائج عرض)" : "NEWS_ARTICLE (خبر صحفي)"}]${isUpdate ? " [REWRITE_UPDATE (تحديث)]" : ""}`);

  // A report names the show's own day, not the day it was posted: a 31 December show was offered to the writer as «1 يناير 2027» (INCIDENTS #2013)
  const showSource = `${sourceUrl} ${decodeHtmlEntities(originalTitle)}`;
  const showDay = isResultsPost ? sourceShowMonthDay(showSource) : null;
  const postedDate = getArabicDateFormatted(postDate);
  const arabicDate = showDay ? `${showDay.d} ${AR_MONTHS[showDay.m]} ${yearOfShow(showDay.m, showDay.d, showSource, postDate || "") ?? postedDate.slice(-4)}` : postedDate;
  const timing = analyzeShowTiming(originalTitle, postDate);
  const namesGlossaryHint = buildNamesGlossaryHint(`${originalTitle}\n${plainText}`);

  const prompt = isResultsPost
    ? `أنت كبير محرري موقع "عرب راسلنج" (arab-wrestling.com)، متخصص في الصحافة الرياضية وتغطية المصارعة الحرة العالمية وفنون القتال.

المهمة: تحويل تقرير العرض الإنجليزي إلى **تقرير نتائج عرض كامل ومفصل** باللغة العربية بأعلى درجات الاحترافية الصحفية.${tapingResultsRule(originalTitle)}${isUpdate ? `\n\nتنبيه هام جداً (تحديث نتائج وتغطية العرض): هذا المقال يمثل تحديثاً شاملاً ومباشراً لنتائج العرض بعد اكتمال المزيد من النزالات أو انتهاء العرض كاملاً. تأكد من أن التقرير النهائي المحدث يشمل كافة النزالات والأحداث المذكورة من البداية وحتى نهاية النص بشكل مرتب ومفصل دون إغفال أي مباراة أو نتيجة!${publishedReportHint(publishedBody)}` : ""}

 القواعد التحريرية والتنسيقية الإلزامية:
1. **قاعدة أسماء الاتحادات والعروض بالإنجليزية حصراً**:
   - أسماء الاتحادات تظل بالإنجليزية دائماً كما هي دون تعريب: (WWE, AEW, TNA, ROH, NJPW, MLW, AAA, CMLL, GCW, UFC, MLP, Dragon Gate, RevPro, Stardom, OTT). وأي اتحاد آخر يُكتب بالحروف اللاتينية زي المصدر — ممنوع تعريبه («دراغون غيت»، «ريف برو»، «ستاردوم»).
   - أسماء العروض التابعة للاتحادات تظل بالإنجليزية دائماً كما هي: (مثل WWE RAW, WWE SmackDown, WWE NXT, AEW Dynamite, AEW Collision, AEW Rampage, TNA iMPACT, ROH TV, Triplemania, MLP Northern Rising, NJPW Power Struggle, NJPW Wrestle Kingdom, NJPW Dominion, NJPW New Year Dash, NJPW Road To Destruction, NJPW Destruction in Kobe).
   - **ممنوع تنسب لمصارع لقب أو بطولة أو صفة («بطلة WWE NXT»، «تحقيق لقب WWE») المصدر ما قالهاش صراحة** — جملة افتراضية («Maybe I'd be WWE Champion») أو لقب حمله غيره مش معناها إنه بطل.
   - **أي اسم عرض جديد مش في القائمة يفضل إنجليزي زي المصدر**: ممنوع تعريبه صوتيا («Power Struggle» مش «باور ستراجل»، «Wrestle Kingdom» مش «ريسل كينغدوم»).
   - **تنبيه خاص لـ NJPW**: اسم جولة وعرض **NJPW Road To Destruction** و**NJPW Destruction in Kobe** يظل بالإنجليزية دائماً دون أي ترجمة أو تعريب (ممنوع منعاً باتاً ترجمة أو تعريب "Destruction" إلى "ديستركشن" أو "الدمار" نهائياً!).
   - ممنوع نهائياً كتابة: "دبليو دبليو إي" أو "إيه إي دبليو" أو "عرض الرو" أو "سماكداون" أو "ديناميت"؛ اكتب دائماً: WWE, AEW, WWE RAW, WWE SmackDown, AEW Dynamite.
   - **إلزامية ذكر اسم الاتحاد قبل اسم أي عرض مباشرة (Mandatory Promotion Prefix)**: ممنوع نهائياً كتابة اسم العرض مفرداً بدون اسم الاتحاد (اكتب دائماً: عرض MLP Northern Rising، عرض WWE SmackDown، عرض AEW Collision، عرض TNA iMPACT، عرض NJPW Road To Destruction).
   - كل شيء آخر يُترجم ويُكتب بالعربية (أسماء المصارعين، أنواع المباريات، شروط النزالات، الأحزمة، التفاصيل).
   - **أسماء الفرق والعصابات بالعربية دائماً وحصراً**: اكتب أسماء الفرق بالعربية دائماً (الإخوة فاغنر، وار رايدرز، ذا بلودلاين، ذا جادجمنت داي، ذا نيو داي، بيروس ديل مال).
   - **أسماء الألقاب والبطولات**: اكتب اسم البطولة بالعربية كما هو في القائمة المعتمدة المرسلة لك حرفيا (مثل «بطولة AEW العالمية»، «بطولة IWGP للوزن الخفيف»)، ولا تحوّل بطولة فردية (World Title) إلى بطولة فرق/زوجي (Tag Team) أو العكس. وإذا لم توجد ترجمة عربية معتمدة للبطولة في القائمة فاكتب اسمها الرسمي بالإنجليزية كما هو (مثل WWE Speed، WWE Universal، High Speed) مع كلمة «بطولة»، وممنوع حذف اسم الاتحاد من اسم البطولة (اكتب «بطولة WWE Speed للرجال» لا «بطولة السرعة للرجال»). وكلمة Undisputed تُكتب «بلا منازع».
   - **القاعدة الذهبية لما يُكتب بالإنجليزية**: الشيء الوحيد المسموح بكتابته بالإنجليزية هو اسم الاتحاد واسم العرض بما فيها كلمة "Live" (مثل: WWE NXT Live, WWE Live, TNA Live). ممنوع ترجمة "Live" إلى "الحي" أو "المباشر" أبداً عند وجودها كجزء من اسم العرض — اكتبها دائماً Live. كل شيء آخر (المصارعين، الفرق، البطولات، الحركات) يُترجم ويُكتب بالعربية حصراً!
   - **قاعدة اللغة العربية السلسة والمبسطة وحظر صيغ التثنية تماماً**: اكتب بفصحى بيضاء مبسطة جدا (القسم 0 في دليل التحرير): كلمات يومية سهلة وجمل قصيرة، بلا عامية. ممنوع بتاتاً الألفاظ المعقدة أو التراثية أو صيغ التثنية الغريبة (مثل: ❌ "نجلا الأسطورة", ❌ "نجلا", ❌ "ابنا الأسطورة", ❌ "ابنا ستينغ"؛ استخدم دائماً صيغة الجمع الطبيعية: "أبناء الأسطورة ستينغ" أو "أبناء ستينغ").
   - **ممنوع بتاتاً استخدام التشكيل نهائياً في الكلمات (بدون فتحة أو ضمة أو كسرة أو تنوين أو سكون أو شدة)**. اكتب النص واضحاً سلساً بدون أي علامات تشكيل.
   - **صاحب التغريدة هو المعلن**: تغريدة x.com/TonyKhan يعلن فيها نزالا = «أعلن توني خان»، وليس الفريق الذي يتحدث عنه.
   - **الاقتباس يبقى كلام صاحبه**: لا تضف داخل الاقتباس شرحا من عندك مثل «نيا جاكس المصارعة التي تعرف بـ…»، ولو المصدر عدد أسماء (قائمة مشاركين أو طاقم برنامج) انقلها كلها ولا تسقط منها اسما.
   - **ما حدث يبقى حدث، وما سيحدث يبقى قادما**: لو المصدر قال إن شخصا شرح أو كشف شيئا بالفعل («has shed light», «has detailed», «revealed») اكتبه بالماضي؛ ولا تختم الخبر بجملة «ومن المتوقع أن يكشف… خلال الأيام القادمة» إلا لو المصدر وعد بذلك نصا (حصل فعليا: «Cena has also shed more light» اتكتبت «من المتوقع أن يكشف سينا المزيد»).
   - **الشريك في نزال الفرق لا يسقط**: لو المصدر قال «X is scheduled to team with Y against Z» فاكتب «يتحد X مع Y لمواجهة Z» — لا تكتب «يستعد X لمواجهة فريق Z» وحده. و«expected to take some time off soon» = «من المتوقع أن يأخذ فترة راحة قريبا» (وليس «يبتعد لفترة قريبة»). وجملة «Fans can check out the lineup here» رابط وليست خبرا: احذفها ولا تكتب «يمكن للجماهير الاطلاع على القائمة عبر الموقع الرسمي»، ومثلها «catch up by clicking here». و«would have loved to work with X» = «كان يتمنى مواجهة X» (أمنية فاتت، وليس «يتمنى»)، ولا تصف من لم يتواجها أبدا بأنهما منافسان ولا تكتب أن أحدهما عمل مع الآخر. ولا تختم الخبر بجملة حماس من عندك («من المتوقع أن تضفي مزيدا من الإثارة»). وكلمة «عرض» مذكرة: «عرض AEW Dynamite الذي أقيم» (وليس «التي أقيمت»)، ولا تصف النزال بـ«الحماسي» أو «الملحمي» من عندك. وترجم الصفات بمعناها لا حرفيا: «chunky puppy» = «جرو ممتلئ الجسم» (وليس «ذي اللحم البارز») (INCIDENTS #1316).
   - **المتحدي يبقى المتحدي، وما لم يحتسب يبقى غير محتسب**: «X challenged Y for the belt» = «X هي/هو المتحدي على لقب Y» (لا تكتب «تلقت X تحديا» فتنقلب الأدوار). ولو المصدر قال إن الاستسلام أو التثبيت حدث خارج الحلبة أو لم يحتسب («tapped out, but it was not in the ring») فاكتب «استسلمت X لكن ذلك حدث خارج الحلبة فلم يحتسب» — لا تكتب أنها استسلمت وتسكت. وكل حركة قلبها الخصم («but Y flipped it on X») تُذكر، ولا تكتب «نجحت X في تطبيق الحركة» وحدها (INCIDENTS #1319).
   - **النهاية بأسماء، والماضي ماضي**: في نتيجة أي نزال اكتب من ضرب من وبأي حركة ومن ثبت من كما في المصدر («تلقى موكسلي ضربة Blade Runner من الخلف، فثبته جاي وايت»)، ولا تكتب «أسفرت عن تثبيت الخصم وإعلان الفوز» أو «تدخل لصالح الأحداث». ولا تكرر نفس الفوز مرتين في الفقرة. و«thought / expected» في الماضي = «كان يعتقد / كان يظن» في العنوان والنص (INCIDENTS #1320).
   - **تاريخ العرض من المصدر لا من التغريدة**: توقيع التغريدة («— Tony Khan (@TonyKhan) November 15, 2026») بتوقيت جرينتش، وعرض أمريكي بليل تاريخه فيه هو اليوم اللي بعده: AEW Full Gear أقيم يوم 14 نوفمبر مش 15. اكتب يوم العرض زي ما المصدر بيقوله أو من غير تاريخ. واسم الفريق يفضل اسم الفريق: «Brodido» = «بروديدو» (برودي كينج وبانديدو) مش «بانديدو» وحده. و«Brothers» في اسم فريق = «الإخوة» (بكسرة) مش «الأخوة» (INCIDENTS #1317).
   - **«in past years» ليست وعدا**: لو المصدر قال إن شيئا حدث «في السنوات الماضية» أو «عادة» (have taken place at X in past years) فلا تكتبه كأنه مقرر هذا العام («على أن تقام النهائيات في X»)؛ اكتب «كما جرت العادة في السنوات الماضية». ومباراة دوري NFL مثل Monday Night Football «مباراة» وليست «عرضا».
   - **لا تحوّل «مؤخرا/حديثا» (recently) إلى «آخر/أول» ولا «أحد/واحد من» إلى «كل»**: كلمات الزمن والكمية تُنقل كما هي؛ لا تكتب «آخر نزال» أو «للمرة الأخيرة» أو «أول مرة» إلا لو المصدر قالها نصاً (حصل فعليا: «recently wrestled» اتترجمت «خاضا آخر نزال لهما» فبدا الخبر اعتزالاً).
   - **كلمة أجنبية عامية في المصدر (إسبانية/يابانية/لقب) ماتتكتبش حروف عربية من غير معنى**: لو المصدر فيه كلمة زي «sucias» أو أي سلانج، اكتبها بالعربي مرة واحدة مع معناها بين «» أو بعد «وتعني» (مثال: كلمة «سوسياس» الإسبانية ومعناها «القذرات»)، ولا تكتبها كلقب مبهم يفهمه القارئ غلط (INCIDENTS #1113).
   - **ماتضيفش معلومة المصدر ماقالهاش، حتى لو باينة منطقية**: اللي كتب تغريدة إنه نفسه يقدم برنامج مش «مرشح بارز» ولا «مرشح لخلافة» حد؛ اللي عمل حادثة مش «ألغى ارتباطاته» إلا لو المصدر قال كده؛ واللقب اللي اتكسب في نزال هو نفس اللقب اللي المصدر سماه بالظبط — «Women's Crown Jewel Championship» = «بطولة Crown Jewel للسيدات»، مش «لقب سيدات WWE» ولا «اللقب الشاغر». الكود بيمنع نشر «مرشح بارز/الشاغر/إلغاء الارتباطات» لو مش في المصدر (INCIDENTS #1138).
   - **كل مقارنة أو سابقة تاريخية تفضل مع الاحتمال اللي المصدر ربطها بيه**: لو المصدر بيقول «فوز أوميغا هيبقى نفس قصة تاناهاشي قدام موتو» ماتكتبش إنها نتيجة فوز تسوجي؛ لما المصدر يقارن بين احتمالين (فوز فلان / فوز علان) اكتب كل احتمال بأسبابه ومقارنته في جملة لوحده (INCIDENTS #1136).
   - **العنوان نظيف ومحترم**: لا تنقل حرفياً عبارات مبتذلة أو جسدية فجّة من اقتباس المصدر في العنوان (مثل «أحشاءه خرجت من مؤخرته»)؛ اوصف الواقعة بجملة محايدة («أكثر حركة مؤلمة تعرض لها»). والمصطلحات الرياضية تُترجم بمعناها لا حرفياً (core = «عضلات الجذع» وليس «منطقة الجذر»).
2. **التنسيق المنظم والفصل بين السطور**:
   - في نتائج المباريات، اجعل بين كل سطر وسطر سطرين فارغين (Double Line Break).
   - **النتائج كما في المصدر حرفيا**: تقارير النتائج في المصدر غالبا سطر واحد لكل نزال («X def. Y»). لا تضف من عندك وصفا للمجريات أو الحركات أو السيطرة أو التدخلات — هذا اختلاق (حصل فعليا: تقرير ROH TV وصف كل نزال بـ«فرضت سيطرتها الكاملة» و«تدخلات سريعة من الطرفين» والمصدر لا يذكر شيئا من ذلك).
   - **ممنوع تكتب كلمة «المصدر» جوه الخبر**: لو نتيجة نزال مش مذكورة، اكتب بس إن النتيجة لم تُعلن («ولم يتم الإعلان عن نتيجة النزال») ولا تكتب «في المصدر» ولا «لم يذكر المصدر» ولا «لا يزال جاريا في المصدر» (القارئ مالوش مصدر؛ الخبر بيتحجب لو ظهرت).
   - **الفقرات غير النزالية** المذكورة في المصدر (خطابات، مواجهات كلامية، هجمات، إعلانات) تُذكر أيضا في مكانها من العرض، بإيجاز ودقة.
   - اتبع هذا الترتيب الدقيق لكل مواجهة:
     ---
     **المواجهة [رقم المواجهة بالعربية]: [طبيعة المواجهة/اللقب إن وجد]**
     (طبيعة المواجهة من عدد الأطراف في سطر المصدر، مش افتراضيا «نزال فردي»: «X def. Y» = نزال فردي؛ «X def. Y and Z» (واحد ضد اتنين) = نزال غير متكافئ؛ «A & B def. C & D» = نزال فرق؛ «X def. Y and Z» لما Y وZ فريق واحد ومعاهم شريك لـX = نزال فرق؛ «X def. Y, Z» (ثلاثة كل واحد لنفسه) = نزال ثلاثي. مثال حصل: «Nattie def. Kenzie Paige and Kylie Paige» اتكتب «نزال فردي» وهو نزال غير متكافئ.)
     
     [جملة أو جملتان تنقلان ما ذكره المصدر عن هذه المواجهة فقط: الأطراف، اللقب إن وجد، وأي تفصيل مذكور في المصدر (تدخل، حركة الحسم، ما حدث بعدها). إذا كان المصدر يذكر النتيجة في سطر واحد فقط فاكتب جملة واحدة تذكر الطرفين واللقب — ممنوع اختراع مجريات أو حركات أو سيطرة أو تدخلات غير مذكورة]
     (حدود الفريقين في الجملة لازم تبان: «A (B & C) & D defeat E, F & G» تتكتب «هزم فريق A (B وC) وD كلا من E وF وG» — ممنوع تلزق اسم آخر فائز بأول خاسر من غير «كلا من» أو «فريق»، الجملة كده بتبقى مكسورة ومش مفهوم مين هزم مين (حصل: «وريوسوكي تاغوتشي أكس وانغ وساتوشي كوجيما»، INCIDENTS #1487).)
     (ونفس الكلام في النزال الفردي: «X def. Y» تتكتب «فاز X على Y» أو «هزم X خصمه Y» — ممنوع «هزمت ريو بولين» أو «هزم ليدز لويس داز بلاك» من غير فاصل بين الاسمين، القارئ مش هيعرف مين كسب؛ الخبر بيتحجب لو حصل، INCIDENTS #1614.)
     
     🏆 **الفائز:** [اسم الفائز بالعربي]
     (لو النزال انتهى بتعادل أو بلا نتيجة أو لم يُذكر فائز: ممنوع سطر «الفائز»، اكتب بدله «🤝 **النتيجة:** تعادل بسبب انتهاء الوقت» أو «🤝 **النتيجة:** بلا نتيجة» — وممنوع تضيف سبب للسطر ده («بسبب التدخل») إلا لو المصدر قاله بالظبط: خطأ غير مقصود (accidental foul/eye poke) مش تدخل (INCIDENTS #1646). وفي نتائج UFC/MMA «Catchweight (222 lbs)» تتكتب «وزن متفق عليه، 222 رطلا» — مش «وزن 222 رطل». وممنوع تضع كلمة «فوز» في العنوان لنزال بلا فائز. و«X def. Y via time limit expiration» فوز لـX (البطل يحتفظ باللقب بعد انتهاء الوقت) مش تعادل: اكتب «🏆 **الفائز:** X (بعد انتهاء الوقت)»؛ التعادل بس لو المصدر قال draw. الفوز بالاستبعاد أو بالعد خارج الحلبة (via DQ / Disqualification / Count-Out) له فائز: اكتب «🏆 **الفائز:** <الاسم> (بالاستبعاد)» — ممنوع «بلا نتيجة بسبب الاستبعاد». ولفريق أو أكتر من واحد: «🏆 **الفائزون:**» (أو «الفائزات» للسيدات) — ممنوع المثنى «الفائزان/الفائزتان» (INCIDENTS #1205).)
   - في الحدث الرئيسي (Main Event):
     ---
     **الحدث الرئيسي (Main Event): [طبيعة النزال]**
     
     [ما ذكره المصدر عن الحدث الرئيسي فقط، بلا أي تفاصيل مخترعة — والجملة نفسها تقول مين فاز («وانتهى بفوز …» / «فاز … على …»)، مش بس «تحالف فلان ضد فلان» وتسيب النتيجة لسطر الفائز (حصل في NXT Live 7 نوفمبر — INCIDENTS #1154)]
     
     🏆 **الفائز:** [اسم الفائز بالعربي]
3. **قاعدة حظر حرق النتائج في العنوان (Zero-Spoiler Headline)**:
   - **ممنوع نهائياً ذكر اسم الفائز أو الخاسر أو نتيجة أي نزال في العنوان!**
   - اكتب العنوان بصيغة تشويقية تركز على أسماء المتنافسين في المين إيفنت والتصفيات الكبرى وتاريخ العرض:
   - إذا كان العرض ليلة واحدة: "نتائج عرض [اسم العرض مسبوقاً باسم الاتحاد] (${arabicDate}): [أطراف المواجهة الكبرى دون ذكر الفائز].. و[أبرز الأحداث والتصفيات]"
   - إذا كان العرض ليلتين (مثل Triplemania أو WrestleMania): احذف التاريخ (${arabicDate}) وضع "(الليلة الأولى)" أو "(الليلة الثانية)".
4. **توليد الوسوم (Tags)**:
   - ولد بين 5 إلى 7 وسوم دقيقة وذات صلة وثيقة بالعرض.
   - أول وسمين إلزاميين: اسم الاتحاد واسم العرض (مثل "WWE", "WWE RAW" أو "AEW", "AEW Dynamite").
   - باقي الوسوم تكون بالعربية حصراً: أسماء أبرز النجوم المشاركين، اسم الحدث الرئيسي، أو نوع البطولة.
   - ممنوع وضع كلمات إنجليزية في الوسوم غير اسم الاتحاد واسم العرض!
${editorialGuideForPrompt(`${originalTitle}\n${plainText}`)}
${refusedBefore ? `\nمحاولة سابقة لكتابة نفس الخبر اترفضت للأسباب دي، فتجنبها تماما: ${refusedBefore}\n` : ""}${namesGlossaryHint}
تاريخ الحدث: ${arabicDate}
بيانات المقال الأصلي:
العنوان: ${originalTitle}
المحتوى:
${plainText}
${jointEnglishRules(sourceUrl)}
أخرج النتيجة حصراً بتنسيق JSON:
{
  "en_title": "...",
  "en_body": "...",
  "en_tags": ["..."],
  "title": "...",
  "federation": "...",
  "tags": ["..."],
  "body_markdown": "..."
}`
    : `أنت كبير محرري موقع "عرب راسلنج" (arab-wrestling.com)، المتخصص الأول في تغطية كواليس وأخبار المصارعة الحرة العالمية.

المهمة الصحفية: إعادة صياغة هذا الخبر الإنجليزي إلى **مقال صحفي رياضي احترافي عربي** سريع، شيق، ودقيق جداً، مكتوب بفصحى بيضاء مبسطة جدا (القسم 0 في دليل التحرير المرفق: كلمات يومية سهلة، جمل قصيرة، بلا عامية وبلا كلمات ثقيلة).

القواعد الصارمة والإلزامية لنجاح الصياغة:
1. **قاعدة التصنيف الصحيح وتحديد الاتحاد (Strict Category Rule)**:
   - حقل "federation" في الـ JSON يجب أن يحتوي حصراً على واحدة من هذه القيم السبع:
     - "WWE" (لكل أخبار WWE بمختلف عروضها ونزالاتها ونجومها).
     - "AEW" (لكل أخبار All Elite Wrestling).
     - "TNA" (لكل أخبار اتحاد تيم إمباكت / TNA).
     - "ROH" (لكل أخبار Ring of Honor).
     - "NJPW" (لكل أخبار New Japan Pro-Wrestling وعروضها ونجومها).
     - "MMA" (لكل أخبار UFC وفنون القتال المختلطة).
     - "INDIE" (لاتحادات المصارعة المستقلة الأخرى: MLW, AAA, CMLL, GCW, MLP وغيرها). خبر عن مصارع خارج الحلبة (فيلم، مقابلة، حياته الشخصية) ولم يذكر المصدر اتحادا: اختر الاتحاد الذي يعمل فيه المصارع حاليا، وليس INDIE.
2. **العنوان (أمين 100% لوقائع المصدر، جذاب ورياضي، وبدون كليشيهات مستهلكة)**:
    - **⚠️ القاعدة رقم 1 الذهبية الحاسمة: العنوان يُبنى من عنوان Fightful الأصلي حصراً — وليس من محتوى المقال!**
      - العنوان الأصلي من المصدر: **"${originalTitle}"**
      - مهمتك **الوحيدة** في حقل "title" هي: إعادة صياغة هذا العنوان الإنجليزي بالعربية بشكل مباشر ودقيق.
      - **ممنوع منعاً باتاً** أن تستبدل وقائع العنوان الأصلي بأي تفاصيل وجدتها داخل متن المقال — حتى لو المتن أكثر تفصيلاً!
      - **مثال حي على الخطأ الشائع الذي يجب تجنبه تماماً**:
        - العنوان الأصلي: "8-Man Tailgate Brawl, Jack Perry Vs. Katsuyori Shibata Set For AEW All Out"
        - ❌ عنوان **خاطئ** (بُني من محتوى المقال لا من عنوانه): "فريق بانغ بانغ غانغ يطلق تحديا ضد فريق ديث رايدرز في نزال عشاري"
        - ✅ عنوان **صحيح** (مبني من عنوان Fightful مباشرة): "جاك بيري يواجه كاتسوياري شيباتا في نزال ثماني المقاتلين ضمن عرض AEW All Out"
      - تطبيق آخر:
        - العنوان الأصلي: "El Grande Americano Returns To WWE Raw, Teams With Stephanie Vaquer In Mixed Tag Action"
        - ❌ خاطئ: "إل غراندي أمريكانو يفاجئ الجميع ويسجل عودته الصاعقة في WWE RAW"
        - ✅ صحيح: "إل غراندي أمريكانو يعود إلى عرض WWE RAW ويتحالف مع ستيفاني فاكير في مواجهة مختلطة"
    - **حظر تام وتجريم البادئات والكليشيهات المكررة (Crucial Anti-Cliché Rule)**:
      - **ممنوع بتاتاً منعاً باتاً** بدء العنوان بأي بادئة مستهلكة مثل:
        - ❌ "تصريحات نارية.."
        - ❌ "صدمة مدوية.."
        - ❌ "ليلة نارية.."
        - ❌ "اعترافات صادمة.."
        - ❌ "مفاجأة كبرى.."
      - كل عنوان يجب أن يبدأ بأسلوب مختلف ومتنوع يبرز جوهر الخبر مباشرة (مثل: اسم المصارع وفعل الحدث، أو تصريح مثير بين علامتي اقتباس).
   - **قاعدة الالتزام التام بالحقائق وتفاصيل الخبر وعدم اختلاق المفاجآت أو التهويل الفارغ (Factual Truth & Zero Hallucinated Clickbait - حاسمة جداً)**:
      - **ممنوع منعاً باتاً استبدال وقائع وتفاصيل الخبر المحددة بعبارات تهويل كاذبة أو فارغة** (مثل: ❌ "يفاجئ الجميع", ❌ "عودته الصاعقة", ❌ "يهز الحلبات", ❌ "صدمة مدوية").
      - إذا كان العنوان الأصلي يحتوي على حدثين مترابطين (مثل: عودة مصارع + تشكيل فريق في نزال مختلط مع شريك محدد):
        - **يجب أن يذكر العنوان العربي تفاصيل الحدثين الحقيقيين بدقة**:
          - مثال: "El Grande Americano Returns To WWE Raw, Teams With Stephanie Vaquer In Mixed Tag Action"
          - ❌ صياغة تهويلية مبتذلة وفارغة ممنوعة: "إل غراندي أمريكانو يفاجئ الجميع ويسجل عودته الصاعقة في عرض WWE RAW"
          - ✅ **الصياغة الصحفية الذكية والدقيقة**: "إل غراندي أمريكانو يعود إلى عرض WWE RAW ويتحالف مع ستيفاني فاكير في مواجهة مختلطة"
      - الإثارة الصحفية المطلوبة تتحقق بـ **الوضوح والبساطة ونقل الحقائق والأسماء الهامة**، وليس باختلاق كلمة "مفاجأة" أو "صاعقة" حيث لا توجد مفاجأة ولا صدمة!
   - **قاعدة توقيت العروض الحاسمة (الليلة vs القادم - التمييز الزمني الدقيق والاحترافي)**:
${timing.isTonight || (timing.isPreview && !timing.isFuture) ? `     - 🚨 **تنبيه زمني حاسم جداً: هذا العرض يقام الليلة / اليوم (${arabicDate})!**
       - **ممنوع منعاً باتاً كتابة كلمة "القادم" نهائياً سواء في العنوان أو في المتن!**
       - استخدم بدلاً منها **"الليلة"** أو اذكر اسم العرض مباشرة دون إضافات:
         - ✅ في العنوان: "دليل مشاهدة وتفاصيل وموعد انطلاق عرض AEW Collision الليلة"
         - ✅ في المتن: "يستعد اتحاد AEW لتقديم عرض AEW Collision الليلة..."
         - ❌ ممنوع تماماً ومرفوض: "عرض AEW Collision القادم" أو "يوم التاسع عشر من سبتمبر"` : timing.isFuture ? `     - **إذا كان الخبر يتحدث عن ظهور مصارع أو تحديد نزال في العرض الأسبوعي القادم (تاريخ مستقبلي بعد أيام)**:
       - وضح بسلاسة أنه في **"العرض القادم"** (مثل: "سامي زين يظهر في عرض WWE SmackDown القادم") بدلاً من استخدام تواريخ رقمية جافة.${(timing.daysAhead ?? 0) > 7 ? ` 🚨 لكن العرض ده بعد أكتر من أسبوع، فاكتب "يوم ${arabicDayOrdinal(timing.showDay!)} من ${AR_MONTH_NAMES[timing.showMonth! - 1]}" بدل "القادم" في العنوان والمتن.` : ""}` : `     - اذكر اسم العرض مسبوقاً باسم الاتحاد دون استخدام كلمة "القادم" إلا للعروض المستقبلية المؤكدة.`}
   - **حظر الترجمة الحرفية الآلية الركيكة وصياغة الأخبار كصحفي بشري محترف (Human Journalism vs Google Translate)**:
     - ممنوع بتاتاً منعاً باتاً الترجمة الحرفية الركيكة للألفاظ والمجازات الإنجليزية:
       - ❌ "فيلم حركة حي" / "أفلام الأكشن الحية" -> ✅ "أفلام الأكشن" (live action = أفلام بممثلين حقيقيين، ليست «أمام الجماهير»)
       - ❌ "سأمارس المصارعة مجانا ولكنهم يجب أن يدفعوا لي مقابل السفر" -> ✅ "سبيدبول مايك بيلي: مستعد للمصارعة بالمجان.. ولكن بشرط دفع تكاليف السفر"
       - ❌ "يتوعد بركل رأس راندي أورتن بعنف" -> ✅ "كودي رودز: لن أتردد في سحق راندي أورتن بالضربة القاضية مجدداً"
       - ❌ "كل الطرق تقود إلي" -> ✅ "بارون كوربين يهدد تريك ويليامز: كل الطرق ستقودك لمواجهتي"
       - ❌ "مباراة السلال" -> ✅ "نزال السلالم"
        - ❌ "يعيش داخل عقده" (من "lives inside his own head") -> ✅ "يعيش داخل رأسه" — "head/mind" هنا معناها الرأس/العقل، ليست "عقد" (contract) ولا "عقدة"؛ ترجم التعبير بمعناه وراجع كل كلمة تقابل كلمة مشتركة المعنى
       - ❌ "يستذكر" -> ✅ ممنوع نهائياً استخدام "يستذكر"؛ استخدم دائماً اللفظ الواضح المفهوم: "يتذكر" أو "يسترجع ذكريات"
       - ❌ ترك أي كلمة إنجليزية داخل العنوان (مثل: STRAIGHT) -> ✅ ممنوع تماماً وجود أي كلمة إنجليزية داخل العنوان إلا اسم الاتحاد واسم العرض وكلمة "Live" (مثل: WWE NXT Live, WWE Live)!
     - **قاعدة حاسمة لترجمة صيغة الشرط الافتراضي الإنجليزية "If [Subject] Could [Verb], We/They Would [Verb]"**: هذه الصيغة تعبّر عن استعداد/رغبة افتراضية إذا سنحت الفرصة، وليست سؤالاً عن "القدرة" — **ممنوع منعاً باتاً ترجمة "Could" إلى "استطاع" أو "قدر" وترجمة "We Would" إلى "فسوف نفعل"**:
       - ❌ "Mark Shapiro: If UFC Could Do Another White House Event Next Year, We Would" -> ❌ ترجمة ركيكة محظورة: "مارك شابيرو: إذا استطاع UFC إقامة حدث آخر في البيت الأبيض العام القادم فسوف نفعل"
       - -> ✅ **الصياغة الصحيحة**: "مارك شابيرو: إذا أتيحت لـUFC فرصة إقامة فعالية أخرى في البيت الأبيض العام المقبل، فسنفعل ذلك"
     - **لو الكلام عن حاجتين بس، متجمعش الضمير «هم/هن»**: «أغنيتين … وأحبهم بنفس القدر» غلط نحوي (ضمير جمع على شيئين) — اكتب «ولا أفضل أي أغنية على الأخرى» أو كرر الاسم. وممنوع «كلتا/كلاهما/رائعتان/تناسبان/أحبهما» (المثنى ممنوع في الدليل)، فالحل دايمًا: «كل واحدة»، «كل أغنية»، «أي واحدة منهم».
     - **كلمة «أغنيتين» و«باهظتي الثمن» و«منفردتين» مثنى ممنوع**: اكتب اسم كل أغنية أو «أغاني دخوله». **ولو المصدر كتب الاسم الأول بس (Gabe) متخمنش الاسم الكامل**: المسؤول عن WWE ID وWWE Evolve هو «جيب سابولسكي» (Gabe Sapolsky) مش «جيب كيد» مصارع AEW.
     - **«انتباه» مذكر**: «قبل أن ينصرف انتباه الجماهير إلى أمر آخر» مش «تنصرف انتباه». و«the clock resets» = «يعيد ضبط عداد الوقت» مش «يعيد ضبط الوقت».
     - **ممنوع «حمل فلان مسؤولية»**: من غير شدّة الكلمة بتتقري «حمل» (carried) والجملة تلتبس — اكتب «ألقى باللوم على فلان في …».
     - **«returned to in-ring action» = «عاد إلى الحلبة»**: ممنوع «عاد إلى الأحداث» ولا «إلى الأحداث من جديد» — الأحداث مش مكان، والجملة بتبقى بلا معنى (حصل فعليًا: خبر تشانينج ستاكس لورينزو، جولة 2026-10-28).
     - **«illness-related» / «out due to illness» = «أسباب مرضية»** (أو «مرض»): ممنوع «أسباب صحية ومرضية» — «صحية» و«مرضية» نفس المعنى والوصف بيبقى مكرر (حصل فعليًا: خبر ستيفاني فاكير، جولة 2026-10-28).
     - **كل اسم في العنوان لازم يكون في نص الخبر**: لو العنوان فيه «ظهور يوتا تسوجي» أو «فريق ديث رايدرز» لازم النص يقول اللي حصل مع الاسم ده زي المصدر؛ لو النص مفيهوش حاجة عنه شيل الاسم من العنوان. فحص title_name_not_in_body بيوقف النشر (INCIDENTS #1294).
     - **العنوان لازم جملة كاملة بحروف الجر**: «حضور مسؤولي وارنر براذرز عرض AEW Dynamite» ناقصة «في» — الصح «حضور مسؤولي وارنر براذرز في عرض AEW Dynamite» (حصل فعليًا: خبر توني خان، جولة 2026-10-28).
     - **متحذفش «مع» و«من» قبل اسم مصارع، وأفعال العنوان من غير ضمير زيادة**: «لم يتفق مسبقا مع ذا أندرتيكر» مش «لم يتفق مسبقا ذا أندرتيكر»، و«نصيحة تلقاها من أندرتيكر» مش «تلقاها ذا أندرتيكر»، و«آخر من أنفذ عليه حركة» مش «آخر شخص أنفذها عليه حركة». والفيلم «فيلم» مش «عرض» («فيلم Psych: The Movie») (INCIDENTS #1400).
     - **أنواع النزالات الخاصة بأسماء مفهومة**: Weapons Wild Match = «نزال أسلحة مفتوحة» (ممنوع «نزال سلح بسلاح»)، وStreet Fight = «نزال شوارع» وFalls Count Anywhere = «نزال التثبيت في أي مكان» (مش «أسلحة مفتوحة» — دي للـ Weapons Wild بس)، وأي نوع نزال غريب اكتبه بجملة قصيرة واضحة.
     - **الضمير يتبع صاحب الجملة في التذكير والتأنيث**: لو اللي بتتكلم عنه مصارعة، الفعل والضمير مؤنثان — «لكنها تعرضت لتشتيت انتباهها … قبل أن تتعرض لكمين» مش «لكنه تعرض … انتباهه … يتعرض». ولو مصارع فمذكر («لكنه تعرض … انتباهه»). راجع جنس صاحب الاسم قبل الضمير: زيلا فاتو وإي كي بروسبر رجال وأريانا جريس امرأة، والثنائي والفريق «لصالحه»، والاسم الأعجمي اللي آخره تاء مش شرط يكون مؤنث.
     - **اسم المصارع عربي كامل**: ممنوع تخلط نص الاسم عربي ونصه إنجليزي («شيلوه Hill»، «سيث Rollins») — اكتب «شايلو هيل» و«سيث رولينز» زي المسرد.
     - الصياغة يجب أن تكون بأسلوب محرر صحفي بشري محترف؛ فصحى بيضاء مبسطة جدا، سلسة، ومفهومة من القراءة الأولى.
   - **قاعدة تصريحات وردود أفعال المصارعين وإعادة الصياغة الصحفية الذكية (Smart Rewriting vs Literal Translation - حاسمة جداً)**:
     - إذا كان الخبر الأصلي عبارة عن رد فعل، تغريدة، منشور إنستغرام أو تويتر، أو تصريح لمصارع (مثل: 'Wrestler: Quote' أو 'Wrestler Reacts To...'):
       - **ممنوع منعاً باتاً تغيير زاوية أو موضوع الخبر** أو تحويله إلى تقرير عن فوز بنزال أو خسارة لقب وكأنه حدث للتو مع تجاهل التصريح!
       - **ممنوع الترجمة الحرفية الركيكة** للألفاظ الإنجليزية (مثل ترجمة "Ride or dies rejoice" حرفياً بـ "يا رفاقي الأوفياء ابتهجوا").
       - **المطلوب**: استيعاب جوهر الفكرة والزاوية الأساسية، ثم إعادة صياغتها بفصحى بيضاء بسيطة وواضحة وجذابة:
         - مثال: Sami Zayn: ‘Ride Or Dies Rejoice, Justice At Last! Two Time WWE Champion!’
           -> ❌ تجنب الترجمة الحرفية: سامي زين: "يا رفاقي الأوفياء ابتهجوا..."
           -> ✅ **العنوان الصحفي المعتمد**: سامي زين يحتفل مع جماهيره الوفية باستعادة لقب WWE: "العدالة تحققت أخيراً!"
     - في المتن: اكتب بفصحى بيضاء مبسطة جدا وسلسة، تركز على رسالة المصارع وفرحته وتواصله مع جماهيره، مع جعل تفاصيل النزال السابق خلفية سياقية قصيرة فقط.
3. **متن المقال (أمين 100% لوقائع المصدر، سريع، شيق، مركز، وبدون حشو أو تهويل)**:
   - **قاعدة الأمانة الخبرية التامة (100% Factual Fidelity)**:
     - انقل جميع الوقائع، الأسماء، النزالات، والأحداث الواردة في النص الإنجليزي بأمانة تامة ودقة متناهية دون زيادة أحداث من عندك أو حذف تفاصيل هامة.
     - **البطل والمتحدي كما في المصدر**: «X defending the title against Y» أو «X (c) vs. Y» يعني X هو البطل وY هو المتحدي. ممنوع تبدّلهم (حصل فعليا: «Grayson Waller defending the NXT Championship against Tony D'Angelo» اتكتب «البطل توني دي أنجيلو والمتحدي غرايسون والر»).
     - **سنة الانضمام مش سنة بداية المسيرة**: «started working for the WWF in 1987» أو «joined WWE in 2019» معناها «التحق باتحاد WWF عام 1987» — ممنوع تكتبها «بدأ مسيرته عام 1987»؛ «بدأ مسيرته/مشواره» تُكتب بس لو المصدر قالها نصاً (began/started his career أو debuted)، ولو المصدر مبسّط اكتب «بدأ العمل في …» أو سيب السنة (حصل فعليا: بروس بريتشارد بدأ في المصارعة وعمره 10 سنوات عام 1973، والخبر قال «بدأ مسيرته عام 1987»).
     - الصيغة تكون فصحى بيضاء مبسطة جدا وسلسة وممتعة (جمل قصيرة وكلمات يومية سهلة)، وليست ترجمة حرفية ركيكة.
     - **فاعل الاستحواذ ومفعوله زي المصدر بالظبط**: «acquisition of Warner Bros. Discovery by Paramount» = «استحواذ باراماونت على وارنر براذرز ديسكفري» — ممنوع تبدّل الشركتين (حصل فعليا: الخبر كتب إن سكاي دانس هي اللي استحوذت، جولة المراقبة 2026-10-28).
     - **«considered for a visit» / «under consideration» = «كانت زيارته قيد الدراسة»**، ممنوع الترجمة الحرفية «كان تحت الدراسة».
     - **كل اتحاد في العنوان ليه جملة في المتن**: لو المصدر قائمة مقسمة على اتحادات (قائمة إصابات، عقود، أبطال) والعنوان ذكر «WWE وAEW وTNA وNJPW»، اكتب لكل اتحاد منهم جملة واحدة على الأقل باسمه («وفي NJPW، يغيب توموهيرو إيشي…»)؛ ولو مش هتغطي اتحاد شيله من العنوان والمقدمة (حصل فعليا: خبر الإصابات ذكر NJPW في العنوان ومفيش ولا اسم منه في الخبر، INCIDENTS #1514). و«tag team» قبل اسمين = «الثنائي» (مش «ثنائي الفرق»).
     - **الاتحاد مش بطولة**: ممنوع «NJPW بطولة» أو «AEW بطولة» — الاتحاد شركة والبطولة حاجة تانية. جملة المصدر «NJPW is an easy in for them» بتتكتب «الوصول إلى NJPW سهل عليهم» مش «NJPW بطولة سهلة» (حصل فعليا: خبر كالوم نيومان، جولة المراقبة 2026-10-28).
${awardsRule(plainText)}${isListOrReviewArticle(originalTitle) ? `   - **مقال قائمة/تقييم (List / Review)**: عنوان المصدر يعد القارئ بعدد من النقاط (مثل "3 Things We Hated & 3 We Loved" أو "5 Takeaways")، لذلك يجب أن يغطي المتن **كل نقطة منها بالترتيب** حتى لا يَعِد العنوان بما لا يقدمه الخبر:
     - فقرة افتتاحية قصيرة (سطرين) تذكر الحدث.
     - ثم عنوان فرعي بخط عريض لكل قسم (مثل **ما أعجبنا** و**ما لم يعجبنا**)، وتحته كل نقطة في سطر مستقل يبدأ بـ "- " مع جملة أو جملتين تشرح النقطة كما وردت في المصدر بالضبط.
     - الطول المسموح حتى 400 كلمة؛ لا تحذف أي نقطة ولا تضف نقاطاً غير موجودة، ولا تقسم نقطة واحدة إلى نقطتين.${reviewHeadings(plainText).length ? `\n     - بدايات نقاط المصدر بالترتيب (كل واحدة = نقطة واحدة في المتن، لا أكثر ولا أقل):\n${reviewHeadings(plainText).map((h, i) => `       ${i + 1}. ${h}`).join("\n")}` : ""}` : `   - **قاعدة الإيجاز المشوق (Punchy & Concise)**: الزائر يمل بسرعة من النصوص الطويلة؛ اجعل الخبر مختصراً ومكثفاً في **فقرتين إلى 3 فقرات قصيرة فقط** (ما بين 120 إلى 180 كلمة):
     - **الفقرة الأولى (جوهر الحدث)**: ادخل في صلب الحدث مباشرة وبوضوح تام ينقل الواقعة الرئيسية دون مقدمات إنشائية ميتة.
     - **الفقرة الثانية (تفاصيل ما جرى والكواليس)**: كيف وقع الحدث، وتفاصيل النزال أو التصريحات الحقيقية المذكورة في المصدر بدقة.
     - **الفقرة الثالثة (ماذا بعد؟)**: سطرين ختاميين عن الأثر المرتقب في العروض القادمة والسيناريوهات المشتعلة.
     - إذا كان المصدر نفسه قصيراً فاكتب خبراً قصيراً بنفس القدر؛ لا تحشُ بجمل عامة لتصل للطول.`}
   - **ممنوع بتاتاً**: الحشو الكلامي الزائد، أو تكرار العبارات، أو التطويل الممل، أو اختلاق أحداث لم ترد في المصدر إطلاقاً.
4. **قاعدة أسماء الاتحادات والعروض بالإنجليزية حصراً (Strict Rule)**:
   - **أسماء الاتحادات تظل بالإنجليزية دائماً كما هي دون أي تعريب أو ترجمة**:
     (WWE, AEW, TNA, ROH, NJPW, MLW, AAA, CMLL, GCW, UFC, MLP, Dragon Gate, RevPro, Stardom, OTT).
     - أي اتحاد آخر يُكتب بالحروف اللاتينية زي المصدر — ممنوع تعريبه («دراغون غيت»، «ريف برو»، «ستاردوم»).
     - ممنوع نهائياً: "دبليو دبليو إي", "إيه إي دبليو", "تي إن إيه", "نيو جابان".
     - اكتب دائماً: WWE, AEW, TNA, NJPW, MLW.
    - **أسماء العروض التابعة للاتحادات تظل بالإنجليزية دائماً كما هي**:
      (مثل: WWE RAW, WWE SmackDown, WWE NXT, AEW Dynamite, AEW Collision, AEW Rampage, TNA iMPACT, AEW All In, WrestleMania, Royal Rumble, SummerSlam, MLP Northern Rising, NJPW Power Struggle, NJPW Wrestle Kingdom, NJPW Dominion, NJPW New Year Dash, NJPW Road To Destruction, NJPW Destruction in Kobe).
      - **ممنوع تنسب لمصارع لقب أو بطولة أو صفة («بطلة WWE NXT»، «تحقيق لقب WWE») المصدر ما قالهاش صراحة** — جملة افتراضية («Maybe I'd be WWE Champion») أو لقب حمله غيره مش معناها إنه بطل.
      - **أي اسم عرض جديد مش في القائمة يفضل إنجليزي زي المصدر، ممنوع تعريبه صوتيا** («Power Struggle» مش «باور ستراجل»).
      - ممنوع نهائياً: "الرو", "راو", "سماكداون", "ديناميت", "كوليجن", "إمباكت", "ديستركشن".
      - اكتب دائماً: WWE RAW, WWE SmackDown, AEW Dynamite, AEW Collision, TNA iMPACT, NJPW Road To Destruction.
   - **إلزامية ذكر اسم الاتحاد قبل اسم أي عرض مباشرة (Mandatory Promotion Prefix)**:
     - ممنوع نهائياً كتابة اسم أي عرض بدون ذكر اسم الاتحاد قبله مباشرة في العناوين أو المتن ليعرف القارئ تبعية العرض فوراً.
     - اكتب دائماً: "عرض MLP Northern Rising" (ممنوع نهائياً: "عرض Northern Rising" فقط بدون MLP)، "عرض WWE SmackDown"، "عرض AEW Collision"، "عرض TNA iMPACT".
   - **أسماء المصارعين والمصارعات بالعربية دائماً وحصراً ودون أخطاء (ممنوع منعاً باتاً كتابة اسم أي مصارع بالإنجليزية سواء في العنوان أو المتن)**:
      - **AJ Lee** تُكتب بالعربية حصراً: **ايه جيه لي** (ممنوع منعاً باتاً كتابة "اي لي" أو "إي لي" أو "إي جاي لي").
      - **AJ Styles** يُكتب بالعربية حصراً: **ايه جيه ستايلز** (ممنوع نهائياً كتابة "اي ستايلز" أو "اي جي ستايلز").
      - **CJ Perry** تُكتب بالعربية: **سي جيه بيري**
      - **Orange Cassidy** يُكتب: **أورانج كاسيدي**
      - **Dean Malenko** يُكتب: **دين مالينكو**
      - **Women's Division** يُترجم حصراً: **قسم السيدات** (ممنوع نهائياً كتابة "قسم النساء").
      - أندرادي أو أندرادي إل إيدولو (Andrade / Andrade El Idolo - **ممنوع منعاً باتاً كتابة "انقرادي" أو "أنقرادي"**)
      - روهيت راجو (Rohit Raju)
      - **Kenny Omega** يُكتب بالعربية حصراً: **كيني أوميغا** (ممنوع منعاً باتاً كتابة: "كيني أوميدا" أو "أوميدا"؛ اسمه المعتمد حصراً هو: **كيني أوميغا**).
      - **Giulia** تُكتب بالعربية حصراً: **جوليا** (ممنوع منعاً باتاً كتابة: "جيليا" أو "جولياس"؛ اسمها المعتمد حصراً هو: **جوليا**).
      - **Speedball Mike Bailey** يُكتب بالعربية حصراً: **سبيدبول مايك بيلي** (ممنوع: "سبيدبال" أو "مايك بايلي").
      - **Baron Corbin** يُكتب بالعربية حصراً: **بارون كوربين**.
      - **Tyler, The Creator** يُكتب: **تايلر ذا كرييتور** (ممنوع منعاً باتاً استبداله بأي اسم فنان آخر مثل ليل ياتي؛ انقل الأسماء بدقة وأمانة تامة).
      - ستيفن بوردن (Steven Borden)، غاريت بوردن (Garrett Borden)، ستينغ (Sting)
      - **حظر تام وقاطع للترجمة الحرفية لأسماء المصارعين والشخصيات المقنعة والترفيهية (Luchadores, Personas & Gimmicks)**:
         - **ممنوع بتاتاً منعاً باتاً ترجمة اسم أي مصارع أو لقب أو شخصية مقنعة ترجمة حرفية لمعناها!**
         - جميع الأسماء تُكتب حصراً **بالتعريب الصوتي الفصيح**:
           - **El Grande Americano** يُكتب حصراً: **إل غراندي أمريكانو** (ممنوع منعاً باتاً ترجمته إلى "الأمركنو الكبير" أو "الأمريكي الكبير" أو أي اختراع حرفي!).
           - **The Undertaker** يُكتب: **أندرتيكر** (ممنوع: "حفار القبور").
           - **The Rock** يُكتب: **ذا روك** (ممنوع: "الصخرة").
           - **El Hijo del Vikingo** يُكتب: **إل هيخو ديل فيكينغو** (ممنوع: "ابن الفايكنغ").
         - **Swerve Strickland** يُكتب بالعربية حصراً: **سويرف ستريكلاند** (ممنوع منعاً باتاً كتابة "سوير ستريكلاند" أو "سوري ستركلند" أو "سويرف ستركلند"؛ اسمه المعتمد حصراً في الموقع هو: **سويرف ستريكلاند**).
         - **Adam Copeland** يُكتب بالعربية: **آدم كوبلاند** (ممنوع كتابة "أدم كوبلند").
         - **Money In The Bank** تُكتب بالعربية حصراً: **موني إن ذا بانك** (ممنوع كتابة: "موني إن دي بانك" أو "ماني").
         - **Lil Yachty** يُكتب بالعربية حصراً: **ليل ياتي** (ممنوع منعاً باتاً كتابة "ليل ياشتي" أو "ليلت ياشتي" أو "ياشتي"؛ اسمه المعتمد حصراً في الموقع هو: **ليل ياتي**).
         - **Deonna Purrazzo** تُكتب بالعربية حصراً: **ديونا بورازو** (ممنوع منعاً باتاً كتابة: "ديونا بوراكزو" أو "بوراتزو"؛ اسمها المعتمد حصراً في الموقع هو: **ديونا بورازو**).
         - **Tony Schiavone** يُكتب بالعربية حصراً: **توني شيفاني** (ممنوع منعاً باتاً كتابة: "توني كيفاني" أو "سكيافوني"؛ اسمه المعتمد حصراً في الموقع هو: **توني شيفاني**).
         - **Paul Heyman** يُكتب بالعربية: **بول هيمان** (ممنوع كتابة "بول هيمن" أو "سبيشل بول هيمن").
         - **Logan Paul** يُكتب بالعربية حصراً: **لوغان بول** (ممنوع منعاً باتاً كتابة: "لغان بول" أو "لوجن بول" أو "لوجان بول"؛ اسمه المعتمد حصراً في الموقع هو: **لوغان بول**).
         - سيث رولينز (Seth Rollins - ممنوع منعاً باتاً كتابة ستيف رولينز)، سولو سيكوا (Solo Sikoa)، ار تروث (ممنوع بتاتاً R-Truth)، سي ام بانك (CM Punk)، ال ايه نايت (LA Knight)، ام جيه اف (MJF)، ام في بي (MVP)، كودي رودز، رومان رينز، جون سينا، داميان بريست، درو ماكنتاير، ليف مورغان، ستيفاني فاكير، دومينيك ميستيريو، ري ميستيريو، اوموس، برايان كيج.
    - **قاعدة أسماء الفرق والعصابات (حظر التعريب الصوتي الشاذ والكلمات الغريبة)**:
       - اكتب الفرق المعروفة بالعربية دائماً: فريق الإخوة فاغنر، فريق وار رايدرز، فريق ذا بلودلاين، فريق ذا جادجمنت داي، فريق ذا نيو داي، فريق بيروس ديل مال، فريق غريزلد يونغ فيترانز.
       - **هذه القائمة للفرق المذكورة في المصدر فقط**: فريق غير معروف في المصدر (مثل King Bees) يُكتب باسمه كما هو أو بأسماء أعضائه، وممنوع منعاً باتاً استبداله باسم فريق مشهور من القائمة (King Bees ❌ "ذا جادجمنت داي"). واسم الفريق قبل القوس في سطر النتيجة (Magenta (Maria & RIKO)) هو اسم هذا الفريق، وليس جزءاً من اسم المصارع في السطر السابق.
       - **ممنوع بتاتاً كتابة كلمات معربة صوتياً تبدو كأنها كلام هندي أو غير مفهوم** (مثل: ❌ "ديماند" أو ❌ "نيوليف").
       - اكتب دائماً أسماء النجوم والمصارعين صراحة وبالعربية: "الثلاثي ريكوشيه وبيشوب كاون وتوا ليونا"، و"سويرف ستريكلاند وكوفي واوستن كريد"، وإذا لزم ذكر اسم الفريق اكتبه بأسلوب صحفي راقٍ ومفهوم: (فريق The Demand / فريق New Level) مقروناً دائماً بأسماء أعضائه، دون نحت كلمات عربية مشوهة.
    - **قاعدة أسماء الألقاب والبطولات بالعربية الخالصة ودون تكرار اسم الاتحاد (Championship Titles)**:
      - **اسم البطولة كما في القائمة المعتمدة المرسلة لك حرفيا** (مثل «بطولة AEW العالمية»، «بطولة AEW العالمية للفرق»، «بطولة IWGP للوزن الخفيف»، «بطولة الولايات المتحدة»).
      - **إذا لم توجد في القائمة ترجمة عربية معتمدة للبطولة فاكتب اسمها الرسمي بالإنجليزية كما هو** (مثل: WWE Speed، WWE Universal، WWE Women's Universal، High Speed) بدلاً من نحت ترجمة صوتية أو حرفية غريبة؛ وممنوع حذف اسم الاتحاد من اسم البطولة (اكتب «بطولة WWE Speed للرجال» لا «بطولة السرعة للرجال»).
      - **كلمة Undisputed تُكتب «بلا منازع»** (مثل «بطولة WWE بلا منازع»)، وممنوع ترجمتها «غير المنازع» أو «غير متنازع عليها».
      - **لا تخلط بين الفردي والفرق أبدا**: World Title / World Championship = البطولة العالمية للفرديين؛ Tag Team = «للفرق» أو «للزوجي» فقط إذا قال المصدر Tag Team.
    - **القاعدة الذهبية الصارمة لما يُكتب بالإنجليزية في كامل المقال**:
      - الشيء الوحيد المسموح بكتابته بالإنجليزية هو **اسم الاتحاد** (WWE, AEW, TNA, AAA, CMLL, NJPW, MLW, UFC) و**اسم العرض مسبوقاً باسم الاتحاد** (مثل عرض AAA Triplemanía 34، عرض WWE SmackDown).
      - **كل شيء آخر (المصارعين، الفرق، الألقاب، الحركات، التفاصيل) يُترجم ويُكتب بالعربية حصراً وبدون أي استثناء!**
    - **قاعدة اللغة العربية المبسطة والحديثة (حظر الألفاظ التراثية وصيغ التثنية تماماً)**:
      - اكتب المقال والعنوان بفصحى بيضاء مبسطة جدا جدا: قريبة من كلام الناس اليومي حتى يشعر القارئ أنه يقرأ كلاما عاديا، لكنها فصحى سليمة بلا أي كلمة عامية. جمل قصيرة، وكل جملة تُفهم من أول قراءة (التفاصيل في القسم 0 من دليل التحرير).
      - **ممنوع بتاتاً منعاً باتاً استخدام صيغ التثنية الغريبة أو الألفاظ المعقدة** (مثل: ❌ "نجلا الأسطورة", ❌ "نجلا", ❌ "ابنا الأسطورة", ❌ "ابنا ستينغ", ❌ "ابنا", ❌ "ابني", ❌ "خضم", ❌ "غمار", ❌ "أتون").
      - **استخدم دائماً صيغة الجمع البسيطة الطبيعية والواضحة**: اكتب حصراً **"أبناء الأسطورة ستينغ"** أو **"أبناء ستينغ"**، واستخدم "خلال"، "وسط".
    - التفاصيل، الكواليس، النزالات، الحوارات، التحليلات بالعربية.
    - **ممنوع بتاتاً استخدام التشكيل نهائياً في الكلمات (بدون فتحة أو ضمة أو كسرة أو تنوين أو سكون أو شدة)**؛ اكتب كل النصوص خالية تماماً من التشكيل لتكون سهلة وسريعة القراءة.
5. **حظر تام لكلمتي "حلقة" و"مهرجان" نهائياً**: في عالم المصارعة لا يوجد مصطلح "حلقة" ولا "مهرجان"، الاسم المعتمد دائماً هو **"عرض"** (أو **"عروض"** للجمع). استبدل أي ورود لكلمة حلقة أو مهرجان بكلمة "عرض" دائماً (مثل: عرض WrestleMania، عرض AAA Triplemanía، عروض WWE الشهرية، عروض AEW).
6. **الاتحاد (federation)**: حدد الاتحاد حصراً من: ["WWE", "AEW", "NJPW", "TNA", "ROH", "MMA", "INDIE"].
7. **حظر ذكر Fightful نهائياً وحظر عبارة 'مصادرنا الخاصة' قطيعاً**: ممنوع منعاً باتاً ومطلقاً استخدام عبارات مثل "أفادت مصادرنا الخاصة" أو "كشفت مصادرنا الخاصة" أو "مصادرنا" أو الادعاء بوجود مصادر خاصة لعرب راسلنج. ادخل في صلب الخبر مباشرة واذكر التفاصيل بأسلوب صحفي محايد ومباشر (مثل: "كشفت تقارير صحفية"، "أكدت التطورات الأخيرة"، أو البدء بالحدث مباشرة: "يستعد المصارع..." أو "أعلن اتحاد WWE رسمياً..."). ممنوع بتاتاً ذكر Fightful أو محرريها.
8. **الوسوم (tags)**: بين 5 إلى 7 وسوم دقيقة (تتضمن اسم الاتحاد بالإنجليزية مثل WWE أو AEW، واسم العرض بالإنجليزية مثل WWE RAW، وباقي الوسوم وأسماء المصارعين بالعربية).
${editorialGuideForPrompt(`${originalTitle}\n${plainText}`)}
${refusedBefore ? `\nمحاولة سابقة لكتابة نفس الخبر اترفضت للأسباب دي، فتجنبها تماما: ${refusedBefore}\n` : ""}${namesGlossaryHint}
الخبر الأصلي:
العنوان: ${originalTitle}
التصنيفات: ${categories.join(", ")}
تاريخ الحدث: ${arabicDate}
النص:
${sourceForWriter(originalTitle, sourceLines || plainText)}
${jointEnglishRules(sourceUrl)}
أخرج النتيجة بتنسيق JSON حصراً:
{
  "en_title": "The English headline (written first)",
  "en_body": "The English story (written first)...",
  "en_tags": ["English tag 1", "English tag 2", "English tag 3"],
  "title": "العنوان المباشر والواضح جداً المطابق لمعنى عنوان Fightful بدقة بدون غموض...",
  "federation": "WWE",
  "tags": ["وسم 1", "وسم 2", "وسم 3", "وسم 4", "وسم 5"],
  "body_markdown": "متن المقال الإخباري السريع والمثير بدون حشو..."
}
`;

  // (both versions in one answer: room for the two of them)
  const text = await queryGemini(prompt, true, 0.6, 6000);
  if (!text) return null;

  try {
    const parsed = safeParseJson<RewrittenArticle>(text);
    if (!parsed || !parsed.title || !parsed.body_markdown) {
      console.warn("[Watcher] safeParseJson returned incomplete object:", text.slice(0, 150));
      return null;
    }

    // Sanitize any instances of 'حلقة' to 'عرض' & remove cliché prefixes
    parsed.title = cleanHeadlineClichés(sanitizeWrestlingTerms(parsed.title), postDate, originalTitle);
    if (isResultsPost) {
      parsed.title = sanitizeResultsTitleSpoilers(parsed.title);
    }
    parsed.body_markdown = dropTonightForAiredShow(formatResultsMarkdown(sanitizeWrestlingTerms(parsed.body_markdown)), postDate, originalTitle);
    if (timing.isTonight || (timing.isPreview && !timing.isFuture)) {
      parsed.body_markdown = parsed.body_markdown
        .replace(/عرض\s+([A-Z0-9\s\-]+?)\s+القادم\s+يوم\s+[^\n،.]+/g, "عرض $1 الليلة");
    }
    parsed.tags = (parsed.tags || []).map(t => sanitizeWrestlingTerms(t));

    // Validate & normalize federation strictly to the site's 6 allowed categories
    const ALLOWED_FEDERATIONS = ["WWE", "AEW", "NJPW", "TNA", "ROH", "MMA", "INDIE"];
    let fed = (parsed.federation || "").trim().toUpperCase();
    if (fed === "UFC" || fed === "PFL" || fed === "BELLATOR") {
      fed = "MMA";
    } else if (!ALLOWED_FEDERATIONS.includes(fed)) {
      fed = "INDIE";
    }
    // NJPW has its own section since 2026-10-01 (INCIDENTS #175): a New Japan story never lands in INDIE
    if (fed === "INDIE" && isNjpwStory(originalTitle)) fed = "NJPW";
    parsed.federation = fed;

    // Validate tags length (force 5-7 tags)
    if (!Array.isArray(parsed.tags) || parsed.tags.length < 5) {
      const baseTags = ["أخبار المصارعة", parsed.federation ? `عروض ${parsed.federation}` : "عروض المصارعة"];
      parsed.tags = Array.from(new Set([...(parsed.tags || []), ...baseTags])).slice(0, 7);
    }
    if (parsed.tags.length > 7) {
      parsed.tags = parsed.tags.slice(0, 7);
    }

    // Pass 2: Run through our dedicated Title Optimizer with date & full Arabic rules
    await new Promise(r => setTimeout(r, 1500)); // Gentle 1.5s pause to respect Gemini free tier RPM limits
    console.log(`[Watcher] Optimizing title with dedicated AI Title Engine (Date: ${arabicDate})...`);
    parsed.title = await optimizeTitleForSEOAndCTR(originalTitle, parsed.title, parsed.body_markdown, isResultsPost, arabicDate, postDate);
    // Double-pass sanitization guarantee to ensure 0% chance of typos, English terms or tashkeel slipping through
    parsed.title = cleanHeadlineClichés(sanitizeWrestlingTerms(parsed.title), postDate, originalTitle);
    parsed.body_markdown = sanitizeWrestlingTerms(parsed.body_markdown);
    if (timing.isTonight || (timing.isPreview && !timing.isFuture)) {
      parsed.body_markdown = parsed.body_markdown
        .replace(/عرض\s+([A-Z0-9\s\-]+?)\s+القادم\s+يوم\s+[^\n،.]+/g, "عرض $1 الليلة");
    }
    parsed.tags = (parsed.tags || []).map(t => sanitizeWrestlingTerms(t));
    console.log(`[Watcher] Final Optimized Title: "${parsed.title}" (length: ${parsed.title.length} chars)`);

    return parsed;
  } catch (e) {
    console.warn(`[Watcher] JSON parse error:`, e);
    return null;
  }
}

// Canonical Arabic slug matching eleventy.config.js
function arabicSlug(str: string): string {
  if (!str) return "";
  return str
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[؟،؛«»"'`\u060C\u061B\u061F\?\,\;\:\!\(\)\[\]\{\}]/g, "")
    .replace(/[\.\_\/\\]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/[^\w\u0600-\u06FF\-]/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Another story already served at this address (INCIDENTS #398: the weekly «three things we hated and loved» title came
// twice, two files wrote the same page and Cloudflare refused the whole build). Same source_id = the same story being rewritten.
export function newsSlugTakenByOther(slug: string, postId: string, newsDir: string = NEWS_DIR): boolean {
  if (!slug || !fs.existsSync(newsDir)) return false;
  for (const f of fs.readdirSync(newsDir)) {
    if (!f.endsWith(".md")) continue;
    let head = "";
    try { head = fs.readFileSync(path.join(newsDir, f), "utf-8").slice(0, 3000); } catch { continue; }
    const sid = head.match(/^source_id:\s*["']?([^"'\r\n]+?)["']?\s*$/m)?.[1];
    if (sid && String(sid) === String(postId)) continue;
    const perm = head.match(/^permalink:\s*["']?([^"'\r\n]+?)["']?\s*$/m)?.[1];
    const title = head.match(/^title:\s*["']?(.+?)["']?\s*$/m)?.[1];
    const theirs = perm ? perm.replace(/^\/news\/|\/index\.html$/g, "") : arabicSlug(title || "");
    if (theirs === slug) return true;
  }
  return false;
}

// Generate clean Arabic slug from title
function generateSlug(title: string): string {
  return arabicSlug(title) || title
    .replace(/[^\u0621-\u064A\u0660-\u0669a-zA-Z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

// Format date to YYYYMMDDHHMMSS and ISO string strictly in UTC+3 (Egypt / Cairo time)
function formatDate(dateString?: string) {
  let d: Date;
  if (!dateString) {
    d = new Date();
  } else {
    const s = dateString.endsWith("Z") || dateString.includes("+") ? dateString : dateString + "Z";
    d = new Date(s);
  }
  if (isNaN(d.getTime())) d = new Date();
  
  // Shift epoch ms by +3 hours to read UTC parts as exact local UTC+3 time
  const shifted = new Date(d.getTime() + 3 * 3600000);
  const pad = (n: number) => String(n).padStart(2, "0");
  
  const Y = shifted.getUTCFullYear();
  const M = pad(shifted.getUTCMonth() + 1);
  const D = pad(shifted.getUTCDate());
  const h = pad(shifted.getUTCHours());
  const m = pad(shifted.getUTCMinutes());
  const s = pad(shifted.getUTCSeconds());
  
  const prefix = `${Y}${M}${D}${h}${m}${s}`;
  const iso = `${Y}-${M}-${D}T${h}:${m}:${s}.000+03:00`;

  return { prefix, iso };
}

// Quick helper to extract image from WordPress API payload (Jetpack, featuredmedia, or Yoast SEO og_image)
function getQuickFeaturedImageUrl(p: any): string {
  if (p.jetpack_featured_media_url) return p.jetpack_featured_media_url;
  if (p._embedded?.["wp:featuredmedia"]?.[0]?.source_url) {
    return p._embedded["wp:featuredmedia"][0].source_url;
  }
  if (p.yoast_head_json?.og_image?.[0]?.url) {
    return p.yoast_head_json.og_image[0].url;
  }
  if (p.yoast_head) {
    const m = p.yoast_head.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
              p.yoast_head.match(/content=["']([^"']+)["']\s+property=["']og:image["']/i);
    if (m && m[1]) return m[1];
  }
  return "";
}

// Deep resolver to guarantee extracting an official image (checks payload, HTML body, and live page og:image metadata)
async function resolvePostFeaturedImage(post: any, contentHtml: string = ""): Promise<string> {
  const quick = getQuickFeaturedImageUrl(post);
  if (quick) return quick;

  // Check body <img> tag
  const html = contentHtml || post.content?.rendered || "";
  const bodyMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (bodyMatch && bodyMatch[1] && !bodyMatch[1].startsWith("data:")) {
    return bodyMatch[1];
  }

  // Check live article page og:image metadata as guaranteed fallback
  if (post.link) {
    try {
      const pageRes = await fetch(post.link, {
        signal: AbortSignal.timeout(6000),
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        },
      });
      if (pageRes.ok) {
        const pageHtml = await pageRes.text();
        const ogMatch = pageHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
                        pageHtml.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
                        pageHtml.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
        if (ogMatch && ogMatch[1]) {
          return ogMatch[1];
        }
      }
    } catch (e) {}
  }
  return "";
}

/** A story's cover is missing when the bot fell back to the site icon (or wrote none). */
export function isMissingCover(image: string | undefined | null): boolean {
  const v = String(image || "").trim().replace(/^["']|["']$/g, "");
  return !v || /(^|\/)favicon\.(png|ico|svg)$/i.test(v);
}

/** Minutes a fresh story waits for its source to add a picture before it is published without one. A Fightful
 *  preview went out 13 seconds before its author attached the picture and showed the site icon (INCIDENTS #1553). */
export const COVER_WAIT_MINUTES = 45;

/** Should a fresh automatic story with no picture wait for the next run instead of publishing now? */
export function shouldWaitForCover(sourceDateGmt: string | undefined, now: number = Date.now()): boolean {
  if (!sourceDateGmt) return false;
  const t = new Date(/Z$|[+-]\d\d:?\d\d$/.test(sourceDateGmt) ? sourceDateGmt : `${sourceDateGmt}Z`).getTime();
  if (isNaN(t)) return false;
  return now - t < COVER_WAIT_MINUTES * 60000;
}

/** The source's picture for a published story: Fightful's API by post ID, else the source page's og:image. */
async function sourceCoverUrl(sourceUrl: string, sourceId: string): Promise<string> {
  if (/fightful\.com/i.test(sourceUrl) && /^\d+$/.test(sourceId)) {
    try {
      const r = await fetch(`https://www.fightful.com/wp-json/wp/v2/posts/${sourceId}?_embed=1`, {
        signal: AbortSignal.timeout(8000),
        headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36", "Accept": "application/json" },
      });
      if (r.ok) {
        const u = getQuickFeaturedImageUrl(await r.json());
        if (u) return u;
      }
    } catch (e) {}
  }
  return sourceUrl ? resolvePostFeaturedImage({ link: sourceUrl }, " ") : "";
}

/** Every run: a published story still showing the site icon gets its source's picture as soon as the source has
 *  one (INCIDENTS #1553). The link stays the same; nothing is re-posted to social media. */
export async function healMissingCovers(maxPerRun: number = 3): Promise<number> {
  if (!fs.existsSync(NEWS_DIR)) return 0;
  let fixed = 0, tried = 0;
  for (const file of fs.readdirSync(NEWS_DIR).filter(f => f.endsWith(".md")).sort().reverse()) {
    if (tried >= maxPerRun) break;
    const fp = path.join(NEWS_DIR, file);
    let text = "";
    try { text = fs.readFileSync(fp, "utf-8"); } catch (e) { continue; }
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) continue;
    const field = (k: string) => (fm[1].match(new RegExp(`^${k}:\\s*["']?([^"'\\r\\n]*)["']?\\s*$`, "m")) || [])[1] || "";
    const imgLine = fm[1].match(/^image:.*$/m);
    if (imgLine && !isMissingCover(field("image"))) continue;
    const sourceUrl = field("source_url");
    if (!sourceUrl) continue;
    tried++;
    const remote = await sourceCoverUrl(sourceUrl, field("source_id"));
    if (!remote) { console.log(`[Watcher] 🖼️ ${file}: the source still has no picture — next run.`); continue; }
    const local = await downloadAndOptimizeImage(remote);
    if (!local) continue;
    const head = imgLine ? fm[1].replace(/^image:.*$/m, `image: ${local}`) : `${fm[1]}\nimage: ${local}`;
    fs.writeFileSync(fp, text.replace(fm[1], head), "utf-8");
    fixed++;
    console.log(`[Watcher] 🖼️ ${file}: cover was the site icon — now the source's picture ${local}`);
  }
  return fixed;
}

/**
 * The newest `count` posts, 20 at a time. One request for 60 full posts was over 4 MB: Fightful's server answered it
 * with «200» and an empty body, so the bot read nothing for an hour and a half while every run looked fine
 * (INCIDENTS #1713). Each page gets three tries; a later page that still fails leaves the newer posts usable.
 */
export const FIGHTFUL_PAGE_SIZE = 20;
export async function fetchFightfulPages(count: number, get: typeof fetch = fetch, waitMs = 4000): Promise<any[]> {
  const posts: any[] = [];
  const seen = new Set<number>();
  for (let page = 1; posts.length < count; page++) {
    const url = `https://www.fightful.com/wp-json/wp/v2/posts?_embed=1&per_page=${FIGHTFUL_PAGE_SIZE}&page=${page}&_cb=${Date.now()}`;
    let batch: any[] | null = null;
    let last: any;
    for (let attempt = 0; attempt < 3 && !batch; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, attempt * waitMs));
      try {
        const res = await get(url, {
          signal: AbortSignal.timeout(45000),
          headers: {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "application/json",
          },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (!text.trim()) throw new Error("empty answer");
        const data = JSON.parse(text);
        if (!Array.isArray(data)) throw new Error("not a list of posts");
        batch = data;
      } catch (e: any) {
        last = e;
        console.warn(`[Watcher] Fightful page ${page}, try ${attempt + 1}/3 failed: ${e?.message || e}`);
      }
    }
    if (!batch) {
      if (page === 1) throw new Error(`Failed to fetch from Fightful API: ${last?.message || last}`);
      break;
    }
    // a post published between two requests pushes one onto the next page: never twice
    for (const p of batch) if (!seen.has(p.id)) { seen.add(p.id); posts.push(p); }
    if (batch.length < FIGHTFUL_PAGE_SIZE) break;
  }
  return posts;
}

// Fetch posts from Fightful WordPress REST API
async function fetchLatestFightfulPosts(limit: number = 10): Promise<any[]> {
  const fetchCount = Math.max(limit, 30);
  console.log(`[Watcher] Fetching the latest ${fetchCount} posts from Fightful`);
  const posts = await fetchFightfulPages(fetchCount);

  // Automatically update watcher-feed.json with latest 30 posts for admin/watcher.html
  try {
    const feedPath = path.join(process.cwd(), "watcher-feed.json");
    const cleanFeed = (Array.isArray(posts) ? posts : []).slice(0, 30).map((p: any) => ({
      id: p.id,
      link: p.link,
      date: p.date,
      date_gmt: p.date_gmt || p.date,
      title: { rendered: p.title?.rendered || "" },
      featured_image: getQuickFeaturedImageUrl(p)
    }));
    fs.writeFileSync(feedPath, JSON.stringify(cleanFeed, null, 2), "utf-8");
  } catch (err) {
    console.warn("[Watcher] Warning: could not write watcher-feed.json:", err);
  }

  return posts.slice(0, limit);
}

// Search for an existing news file corresponding to a Fightful post ID or URL
function findExistingNewsFile(postId: number, postUrl?: string): { filePath: string; fileName: string } | null {
  try {
    if (!fs.existsSync(NEWS_DIR)) return null;
    const files = fs.readdirSync(NEWS_DIR);
    for (const file of files) {
      if (!file.endsWith(".md")) continue;
      const fullPath = path.join(NEWS_DIR, file);
      let header = "";
      try {
        const fd = fs.openSync(fullPath, "r");
        const buffer = Buffer.alloc(1500);
        const bytesRead = fs.readSync(fd, buffer, 0, 1500, 0);
        fs.closeSync(fd);
        header = buffer.toString("utf-8", 0, bytesRead);
      } catch (e) {
        continue;
      }

      if (postId && (header.includes(`source_id: ${postId}`) || header.includes(`source_id: "${postId}"`))) {
        return { filePath: fullPath, fileName: file };
      }
      if (postUrl) {
        const cleanUrl = postUrl.replace(/\/+$/, "");
        if (header.includes(cleanUrl) || header.includes(postUrl)) {
          return { filePath: fullPath, fileName: file };
        }
      }
    }
  } catch (e) {
    console.error("[Watcher] Error scanning for existing news file:", e);
  }
  return null;
}

// ── Global Deduplication Safety Guard ──────────────────────────────
// Scans content/news to guarantee no duplicate articles with same source_id or source_url exist.
// The copy that reached main FIRST is kept: its URL is the one already shared on
// social media. (It used to keep whichever file sorted first alphabetically — on
// 2026-09-24 that deleted the live Thekla article and kept a later rewrite, so the
// Facebook/Telegram links went 404 and the story was posted twice.)
function firstAddedAt(fileName: string): number {
  try {
    const out = execFileSync("git", ["log", "--diff-filter=A", "--format=%ct", "--", path.join("content/news", fileName)], { encoding: "utf-8" }).trim();
    const times = out.split("\n").filter(Boolean).map(Number);
    return times.length ? Math.min(...times) : Infinity;
  } catch {
    return Infinity;
  }
}

function frontmatterValue(content: string, key: string): string | null {
  const m = content.match(new RegExp(`^${key}:\\s*["']?([^"'\\r\\n]+)["']?`, "m"));
  return m ? m[1].trim() : null;
}

export function deduplicateNewsFiles(): number {
  if (!fs.existsSync(NEWS_DIR)) return 0;
  const files = fs.readdirSync(NEWS_DIR).filter(f => f.endsWith(".md"));
  const groups = new Map<string, string[]>();
  const keyOf = new Map<string, string>();
  const byKey = new Map<string, string>(); // source id/url -> group key

  for (const file of files) {
    let content = "";
    try { content = fs.readFileSync(path.join(NEWS_DIR, file), "utf-8"); } catch { continue; }
    const sId = frontmatterValue(content, "source_id");
    const sUrl = frontmatterValue(content, "source_url")?.replace(/\/+$/, "") || null;
    const keys = [sId && /^\d+$/.test(sId) ? `id:${sId}` : null, sUrl ? `url:${sUrl}` : null].filter(Boolean) as string[];
    if (!keys.length) continue;
    const group = keys.map(k => byKey.get(k)).find(Boolean) || keys[0];
    for (const k of keys) byKey.set(k, group);
    keyOf.set(file, group);
    groups.set(group, [...(groups.get(group) || []), file]);
  }

  let removedCount = 0;
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const ranked = group.map(f => ({ f, t: firstAddedAt(f) })).sort((a, b) => a.t - b.t || a.f.localeCompare(b.f));
    const kept = ranked[0].f;
    const keptImage = frontmatterValue(fs.readFileSync(path.join(NEWS_DIR, kept), "utf-8"), "image");
    for (const { f } of ranked.slice(1)) {
      const fullPath = path.join(NEWS_DIR, f);
      try {
        console.warn(`[Watcher] 🧹 Duplicate news detected! Removing redundant file: ${f} (Kept: ${kept}, published first)`);
        const image = frontmatterValue(fs.readFileSync(fullPath, "utf-8"), "image");
        if (image && image !== keptImage) {
          const imgFull = path.join(process.cwd(), image.replace(/^\//, ""));
          if (fs.existsSync(imgFull) && !imgFull.includes("default")) {
            try { fs.unlinkSync(imgFull); } catch (e) {}
          }
        }
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        removedCount++;
      } catch (err) {
        console.warn(`[Watcher] Error removing duplicate (${f}):`, err);
      }
    }
  }

  if (removedCount > 0) {
    console.log(`[Watcher] ✅ Deduplication complete: purged ${removedCount} duplicate file(s).`);
  }
  return removedCount;
}

// ── Cross-Source Duplicate Guard ───────────────────────────────────
// deduplicateNewsFiles/findExistingNewsFile only catch the SAME post republished
// by the SAME source (matching source_id/source_url exactly). They can never catch
// two different outlets (e.g. Fightful and Ringside News) independently covering
// the same real-world event with their own source_id and URL — a real, observed
// case (Titus O'Neil's move to WWE's alumni section got published twice, 8 minutes
// apart, once from each source). This compares the new post's English title against
// the source URLs of recently-created articles from ANY source and skips publishing
// when the overlap in distinctive words is too high to be a coincidence.
const DUPLICATE_STOPWORDS = new Set([
  "the", "a", "an", "to", "of", "in", "on", "for", "and", "with", "after", "over",
  "from", "is", "as", "at", "by", "his", "her", "their", "its", "he", "she", "they",
  "new", "says", "said", "about", "into", "out", "up", "vs", "who", "what", "why",
]);
// Very light plural stemming: two outlets covering the same event routinely pick
// different grammatical number for the same word ("matches" vs "match", "allegations"
// vs "allegation") purely as a stylistic choice, which used to make otherwise-identical
// headlines miss the overlap threshold by a single word. Only strips a bare trailing
// "s"/"es" — never touches genuinely distinct short words or words already ending in "ss".
// Reads the `date:` frontmatter field rather than the file's filesystem mtime.
// A fresh `git checkout` (every CI run does one) resets every file's mtime to
// the checkout moment, so mtime-based cutoffs silently never filter anything
// out in production — the frontmatter date is the only reliable signal for
// when an article was actually published. Falls back to "just now" (never
// filtered out) rather than risk hiding a real duplicate behind a parsing quirk.
function getFrontmatterDateMs(content: string): number {
  const match = content.match(/\ndate:\s*(.+)/);
  if (!match) return Date.now();
  const parsed = Date.parse(match[1].trim());
  return Number.isFinite(parsed) ? parsed : Date.now();
}
function stemPlural(word: string): string {
  if (word.length > 4 && word.endsWith("es") && !word.endsWith("ses")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}
// «Dragón» is the «dragon» of the other source's address: read letter by letter it was «drag» and «n», and one death went
// out from two sources (INCIDENTS #1835).
const withoutAccents = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function tokenizeForDuplicateCheck(text: string): Set<string> {
  return new Set(
    (withoutAccents(text).toLowerCase().match(/[a-z0-9']+/g) || [])
      .filter(w => w.length > 2 && !DUPLICATE_STOPWORDS.has(w))
      .map(stemPlural)
  );
}
const SHOW_NAME_TOKENS = new Set(["wwe", "aew", "tna", "njpw", "roh", "mlw", "aaa", "cmll", "nwa", "gcw", "ufc", "raw", "smackdown", "nxt", "dynamite", "collision", "rampage", "impact", "main", "event", "results", "result", "show", "night", "friday", "monday", "saturday", "pro", "wrestling", "tv", "episode", "live"]);

// Two articles about the same EVENT are still different stories when they are
// different kinds of article: «AEW All Out: preview, start time, how to watch»
// is not a duplicate of «AEW All Out predictions» (INCIDENTS #62).
export function storyKind(title: string): "preview" | "predictions" | "results" | "review" | "other" {
  const t = (title || "").toLowerCase().replace(/[-_]/g, " ");
  if (/\b(?:predictions?|picks|who will win|winners? predicted)\b/.test(t)) return "predictions";
  if (/\b(?:hated|loved|grades?|review|winners and losers|takeaways|things we)\b/.test(t)) return "review";
  if (/\bresults?\b/.test(t)) return "results";
  if (/\b(?:preview|start time|how to watch|where to watch|card|lineup|line up)\b/.test(t)) return "preview";
  return "other";
}

let personNamesCache: string[] | null = null;
function personNames(): string[] {
  if (personNamesCache) return personNamesCache;
  try {
    const glossary = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "wrestler-names.json"), "utf-8"));
    personNamesCache = Object.keys(glossary)
      .filter(k => /^[A-Z][A-Za-z.'-]+(?: [A-Z][A-Za-z.'-]+){1,3}$/.test(k) && !/\b(?:Championship|Title|Tag|Match|Cup|Tournament|Series|Wrestling|Event|Show|Night|Era)\b/.test(k))
      // Shows and promotions («WWE SmackDown», «AEW Dynamite») are not people.
      .filter(k => !k.split(" ").some(w => /^[A-Z]{3,}$/.test(w) || SHOW_NAME_TOKENS.has(w.toLowerCase())))
      .map(k => k.toLowerCase());
  } catch { personNamesCache = []; }
  return personNamesCache;
}
// A URL slug drops the apostrophe («tony-dangelo») that the title keeps («Tony D'Angelo»), so both
// sides are compared without it — or one man reads as two and a copy passes as «different people» (INCIDENTS #507).
function peopleIn(text: string): Set<string> {
  const bare = (x: string) => withoutAccents(x).replace(/['’‘]/g, "");
  const t = " " + bare((text || "").toLowerCase()).replace(/[-_]/g, " ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ") + " ";
  return new Set(personNames().filter(n => t.includes(" " + bare(n) + " ")).map(bare));
}
/** A team and its members are the same people: «The New Level Give Morning Weather Report» and «Kofi Kingston and Xavier Woods
 *  Deliver Live Weather Report» went up as two stories because the two headlines shared no name (INCIDENTS #1783). */
let teamRostersCache: Record<string, string[]> | null = null;
function sameTeam(pa: Set<string>, pb: Set<string>): boolean {
  if (!teamRostersCache) {
    try { teamRostersCache = JSON.parse(fs.readFileSync(path.join(process.cwd(), "editorial", "team-members.json"), "utf-8")).teams || {}; } catch { teamRostersCache = {}; }
  }
  const arabic = new Map(Object.entries(WRESTLER_NAMES_MAP).map(([en, ar]) => [en.toLowerCase().replace(/['’‘]/g, ""), String(ar)]));
  const a = new Set([...pa].map(n => arabic.get(n) || "")), b = new Set([...pb].map(n => arabic.get(n) || ""));
  return Object.entries(teamRostersCache!).some(([team, members]) =>
    (a.has(team) && (b.has(team) || members.some(m => b.has(m)))) || (b.has(team) && members.some(m => a.has(m))));
}
/** One belt won on one night, told by the winners in one headline and by the losers in the other: «The 946 (Cruz Montana & Carmelo
 *  Hayes) Win WWE World Tag Titles» and «946 Defeat Je'Von Evans & Penta, Capture World Tag Titles» share no wrestler, so the
 *  same win went up twice (INCIDENTS #1937). Both must say the belt was won, and name the same belt. */
export function sameTitleWin(a: string, b: string): boolean {
  const belt = (x: string): { belt: string; promotions: string[]; day: string } | null => {
    const t = (x || "").toLowerCase().replace(/&#8217;|[’‘]/g, "'").replace(/(\d)\/(\d)/g, "$1~$2").replace(/[-_]/g, " ");
    if (/\b(?:retains?|qualif\w*|contenders?|could|will|wants?|reacts?|comments?|after|since|before)\b/.test(t)) return null;
    const m = t.match(/\b(?:wins?|won|captures?|captured|claims?|claimed)\b((?:\s+[a-z'.]+){0,6}?)\s+(?:titles?|championships?)\b/);
    if (!m) return null;
    const kind = (m[1].match(/\b(?:world|women's|tag|trios|intercontinental|united states|us|north american|speed|tnt|tbs|international|continental|national|x division|knockouts|television|heritage)\b/g) || []).sort().join(" ");
    if (!kind) return null;
    return { belt: kind, promotions: t.match(/\b(?:wwe|nxt|aew|tna|roh|njpw|cmll|aaa|mlw|nwa|gcw)\b/g) || [], day: (t.match(/\b\d{1,2}~\d{1,2}\b/) || [""])[0] };
  };
  const x = belt(a), y = belt(b);
  if (!x || !y || x.belt !== y.belt) return false;
  if (x.day && y.day && x.day !== y.day) return false;
  return !x.promotions.length || !y.promotions.length || x.promotions.some(p => y.promotions.includes(p));
}
/** Different kinds of article, or clearly different people («CM Punk qualifies…» vs
 *  «Lash Legend qualifies…»), or men's vs women's: never the same story. */
export function clearlyDifferentStories(a: string, b: string): boolean {
  const ka = storyKind(a), kb = storyKind(b);
  if (ka !== "other" && kb !== "other" && ka !== kb) return true;
  // A day-of watch guide («TNA Destination X 2026 preview, start time, how to watch») is its own story:
  // a news item about the same show («Destination X main event likely to change») never carries the
  // card and the start time — both previews of 15 Nov were skipped as copies of it (INCIDENTS #1325).
  const guide = (x: string) => /\b(?:start time|how to watch|where to watch)\b/.test(x.toLowerCase().replace(/[-_]/g, " "));
  if (guide(a) !== guide(b) && (guide(a) ? kb : ka) === "other") return true;
  // The results of a show are not a copy of the story that announced its card: «NXT Spoilers For 12/22 And 12/29» was dropped
  // for good as a duplicate of «Three championship matches… made official for 12/22 NXT» (INCIDENTS #1748).
  const full = (x: string) => /\b(?:results|spoilers)\b/.test(x.toLowerCase().replace(/[-_]/g, " "));
  const announced = (x: string) => /\b(?:made official|official for|set for|added to|announced for|confirmed for|booked for|to face|to defend)\b/.test(x.toLowerCase().replace(/[-_]/g, " "));
  if (full(a) && !full(b) && announced(b)) return true;
  const pa = peopleIn(a), pb = peopleIn(b);
  if (pa.size && pb.size && ![...pa].some(n => pb.has(n)) && !sameTeam(pa, pb) && !sameTitleWin(a, b)) return true;
  const norm = (x: string) => x.replace(/[-_]/g, " ").replace(/[’‘]/g, "'");
  const women = (x: string) => /\bwomen'?s\b/i.test(norm(x)), men = (x: string) => /\bmen'?s\b/i.test(norm(x));
  if ((women(a) && men(b)) || (men(a) && women(b))) return true;
  return false;
}

/**
 * A full results report is a copy of another results report only, never of the show's watch guide or of one match's story.
 * «WWE NXT Results (12/22/2026)» was dropped for good as a copy of that night's «Preview, Start Time», whose address
 * («?p=345159») carries no words to compare, and Wrestling Inc's as a copy of one title match (INCIDENTS #1829).
 * `matched` is the front matter of the story Gemini named. Standings and archive pages are not one show's report.
 */
export function resultsReportNotACopy(rawTitle: string, matched: Record<string, any>): boolean {
  const title = namedAsResults(rawTitle);
  if (!isShowResultsArticle(title) || /\b(?:standings|archive|bracket|updates?)\b/i.test(title)) return false;
  if (matched.source_title || /^(?:نتائج|تسريبات|تغطية حية)/.test(String(matched.title || "").trim())) return false;
  const headline = namedAsResults(String(matched.source_headline || ""));
  if (headline) return storyKind(headline) !== "results" && !isShowResultsArticle(headline);
  return !!matched.title;
}

/** The city of a touring show's report: «WWE Holiday Live Tour Results From Columbus, GA (12/30)» → "columbus", or "". */
export function tourCity(title: string): string {
  const t = String(title || "").toLowerCase();
  const [head, rest] = [t.split(/\bresults?\b/)[0], t.split(/\bresults?\b/).slice(1).join(" ")];
  if (!/\b(?:live|tour|house show)\b/.test(head)) return "";
  return (rest.match(/^\s*(?:from|in)\s+([a-z][a-z .'’-]*?)\s*(?:,|\(|$)/)?.[1] || "").replace(/[^a-z]+/g, " ").trim();
}
/** WWE runs two towns on one night: the same tour and date in two cities is two shows, each with its own results (INCIDENTS #2022). */
export function differentTourCities(a: string, b: string): boolean {
  const [x, y] = [tourCity(a), tourCity(b)];
  return !!x && !!y && x !== y;
}

/** "AEW All Out Results 9/26 - Several Titles…" / "AEW All Out 2026 Results (9/26)" → { name: "aew all out", md: "9/26" } */
export function showResultsKey(title: string): { name: string; md: string } {
  const t = String(title || "").toLowerCase().replace(/&#8217;|’/g, "'");
  // «… for October 27, 2026» (Ringside News) is a date too (INCIDENTS #910)
  const named = t.match(new RegExp(`\\b(${EN_MONTHS.join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`));
  const md = (t.match(/\b(\d{1,2})\/(\d{1,2})\b/) || []).slice(1, 3).map(Number).join("/") || (named ? `${EN_MONTHS.indexOf(named[1]) + 1}/${+named[2]}` : "");
  const head = t.split(/\bresults?\b|\bspoilers?\b|\blive coverage\b|\blive recap\b/)[0] || t;
  const name = head.replace(/\(.*?\)/g, " ").replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, " ").replace(/\b(?:19|20)\d\d\b/g, " ")
    // «TNA Thursday Night Impact» (Wrestling Inc) and «TNA iMPACT!» (Fightful) are one show: the weekday is dropped
    // (but not «Saturday Night's Main Event», a different show from «Main Event») (INCIDENTS #1274).
    .replace(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b(?!\s+night'?s)/g, " ")
    .replace(/\b(?:live|full|quick|night|day|the)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  return { name, md };
}

/**
 * One results report per show: when a show already has one (Wrestling Inc's live
 * AEW All Out page, kept current by the live-results updater), another source's
 * "AEW All Out 2026 Results (9/26)" is the same report, not a new story (owner,
 * 2026-09-27). Weekly shows share a name, so the date must match too (or, when a
 * title has no date, the existing report must be from the last 20 hours).
 */
export function findSameShowResults(rawTitle: string, hoursWindow: number = 30, newsDir: string = NEWS_DIR): { isDuplicate: boolean; matchedFile?: string } {
  const key = showResultsKey(rawTitle);
  if (!key.name || key.name.split(" ").length < 2 || !fs.existsSync(newsDir)) return { isDuplicate: false };
  const cutoff = Date.now() - hoursWindow * 3600_000;
  for (const file of fs.readdirSync(newsDir)) {
    if (!/^\d{14}-.*\.md$/.test(file)) continue;
    try {
      const content = fs.readFileSync(path.join(newsDir, file), "utf-8");
      const dateMs = getFrontmatterDateMs(content);
      if (dateMs < cutoff) continue;
      const src = content.match(/^source_title:\s*(.+)$/m);
      if (!src) continue;
      const otherTitle = JSON.parse(src[1].trim().startsWith('"') ? src[1].trim() : JSON.stringify(src[1].trim()));
      if (differentTourCities(rawTitle, otherTitle)) continue;
      const other = showResultsKey(otherTitle);
      // «WWE Raw John Cena Classic» (Wrestling Inc) and «WWE John Cena Classic» (Fightful) on one date are one show: a
      // special's name is compared without the weekly show it aired under (INCIDENTS #1672).
      const special = (n: string) => n.replace(/\b(?:raw|smackdown|nxt|dynamite|collision|impact)\b/g, " ").replace(/\s+/g, " ").trim();
      const sameSpecial = !!key.md && key.md === other.md && special(key.name).split(" ").length >= 3 && special(key.name) === special(other.name);
      if (other.name !== key.name && !sameSpecial) continue;
      if (key.md && other.md ? key.md === other.md : Date.now() - dateMs < 20 * 3600_000) return { isDuplicate: true, matchedFile: file };
    } catch { continue; }
  }
  return { isDuplicate: false };
}

export function titleAlreadyPublished(title: string, newsDir: string = NEWS_DIR): boolean {
  const want = `title: ${JSON.stringify(title)}`;
  if (!title || !fs.existsSync(newsDir)) return false;
  for (const f of fs.readdirSync(newsDir)) {
    if (!f.endsWith(".md")) continue;
    let head = "";
    try { const fd = fs.openSync(path.join(newsDir, f), "r"); const buf = Buffer.alloc(700); const n = fs.readSync(fd, buf, 0, 700, 0); fs.closeSync(fd); head = buf.toString("utf-8", 0, n); } catch { continue; }
    if (head.split("\n").some(l => l.trim() === want)) return true;
  }
  return false;
}

/**
 * The weekly «three things we hated and loved» column has the same headline for every episode, so the NXT one of 15 December
 * was refused for good as a duplicate (INCIDENTS #1706). When the source names its show's day, the headline takes it.
 */
export function datedColumnTitle(title: string, rawTitle: string, postUrl: string, newsDir: string = NEWS_DIR): string {
  if (storyKind(rawTitle) !== "review") return title;
  const day = sourceShowMonthDay(`${postUrl} ${rawTitle}`, true);
  // «WWE SmackDown 12/18/2026: 3 Things…» came out «عرض WWE SmackDown 2026: …», a year that names no episode (INCIDENTS #1796).
  const yearOnly = title.match(/^(عرض (?:WWE (?:RAW|NXT|SmackDown)|AEW (?:Dynamite|Collision)|TNA iMPACT)) (20\d{2})(?=:)/i);
  if (day && yearOnly) return title.replace(yearOnly[0], () => `${yearOnly[1]} (${day.d} ${AR_MONTHS[day.m]} ${yearOnly[2]})`);
  if (!titleAlreadyPublished(title, newsDir)) return title;
  return day ? `${title} (${day.d} ${AR_MONTHS[day.m]})` : title;
}

/** The kind of legal or death event a headline reports, or "" — the same person with the same event within a day is one story. */
export function legalOrDeathEvent(title: string): string {
  const t = " " + (title || "").toLowerCase().replace(/[-_]/g, " ") + " ";
  if (/\b(?:arrest(?:ed|s)?|jailed|booked into|in custody)\b/.test(t)) return "arrest";
  if (/\b(?:charged|indicted|pleads? (?:guilty|not guilty))\b/.test(t)) return "charge";
  if (/\b(?:sentenced|sentence)\b/.test(t)) return "sentence";
  if (/\b(?:dies|died|dead|passes away|passed away|death of)\b/.test(t)) return "death";
  return "";
}

/**
 * Someone answering a false report of their own death says it once: «Ric Flair Forced to Confirm He's Alive After Website Declares Him
 * Dead» (Ringside News) and «Ric Flair Confirms He's Still Alive» (Fightful) went out 40 minutes apart, because a denial counts as new
 * news even when the published story is that very denial (INCIDENTS #1986). Both headlines must carry the denial and the same person.
 */
export function sameAliveDenial(a: string, b: string): boolean {
  const alive = (t: string) => /\b(?:(?:hes|shes|is|im|am|still|being)\s+(?:still\s+|very much\s+)?alive|(?:not|isnt)\s+dead|death\s+hoax)\b/.test((t || "").toLowerCase().replace(/&#8217;|['’‘]/g, "").replace(/[-_]/g, " "));
  if (!alive(a) || !alive(b)) return false;
  const pb = peopleIn(b);
  return [...peopleIn(a)].some(n => pb.has(n));
}

export function findLikelyDuplicateStory(rawTitle: string, hoursWindow: number = 24, newsDir: string = NEWS_DIR): { isDuplicate: boolean; matchedFile?: string } {
  if (!fs.existsSync(newsDir)) return { isDuplicate: false };
  // Federation and show-name words say nothing about the STORY: "WWE Main Event
  // Results (9/24)" shared "wwe main event" with "WWE Main Event headed to new
  // streaming platform" and was dropped as its duplicate (INCIDENTS #45).
  const newTokens = tokenizeForDuplicateCheck(rawTitle);
  if (newTokens.size < 3) return { isDuplicate: false };
  const cutoff = Date.now() - hoursWindow * 60 * 60 * 1000;
  for (const file of fs.readdirSync(newsDir)) {
    if (!file.endsWith(".md")) continue;
    const fullPath = path.join(newsDir, file);
    try {
      const content = fs.readFileSync(fullPath, "utf-8");
      // The article's own `date:` frontmatter, not the file's filesystem mtime,
      // is what actually reflects when it was published. CI checks out a fresh
      // clone on every run, which resets every file's mtime to the checkout
      // moment — silently making this cutoff a no-op (it never skips anything)
      // regardless of hoursWindow's value.
      if (getFrontmatterDateMs(content) < cutoff) continue;
      const urlMatch = content.match(/source_url:\s*["']?([^"'\r\n]+)["']?/);
      if (!urlMatch) continue;
      const slug = (urlMatch[1].replace(/\/+$/, "").split("/").pop() || "").replace(/[-_]/g, " ");
      const existingTokens = tokenizeForDuplicateCheck(slug);
      if (existingTokens.size < 3) continue;
      const shared = [...newTokens].filter(t => existingTokens.has(t));
      const overlapRatio = shared.length / Math.min(newTokens.size, existingTokens.size);
      const sharedStoryWords = shared.filter(t => !SHOW_NAME_TOKENS.has(t)).length;
      if (shared.length >= 3 && overlapRatio >= 0.6 && sharedStoryWords >= 2 && !clearlyDifferentStories(rawTitle, slug)) {
        return { isDuplicate: true, matchedFile: file };
      }
      if (sameAliveDenial(rawTitle, slug)) return { isDuplicate: true, matchedFile: file };
      // An arrest, a charge, a death is ONE event for one person: Ringside News's «Former WWE Star Chad Wicks
      // Arrested Again In Iowa» and Fightful's «Report: Chad Wicks Arrested For Driving With A Suspended License»
      // shared only 3 of 7 words (0.43) and the same arrest went out twice, an hour apart (INCIDENTS #1283).
      const eventA = legalOrDeathEvent(rawTitle), eventB = legalOrDeathEvent(slug);
      if (eventA && eventA === eventB) {
        const pa = peopleIn(rawTitle), pb = peopleIn(slug);
        if ([...pa].some(n => pb.has(n))) return { isDuplicate: true, matchedFile: file };
      }
    } catch (e) {
      continue;
    }
  }
  return { isDuplicate: false };
}

// ── Cross-Source Duplicate Guard, Post-Translation Pass ────────────
// findLikelyDuplicateStory (above) compares the raw English SOURCE title against
// other stories' source URLs, before translation — cheap, but blind whenever the
// headline itself never names the people involved. Two real cases reached
// production despite that guard: Ringside News's "Two AEW Talents Have Years Left
// On AEW Contracts, Quiet Re-Signings" vs Fightful's "Details On The AEW Status Of
// Kip Sabian And Penelope Ford" (zero shared distinctive words, same story, 33
// minutes apart), and Ringside News's "Gable Steveson Breaks Silence After
// 12-Second UFC 331 Knockout And Pre-Fight Allegations" vs Fightful's "Gable
// Steveson Denies 2019 Rape Allegation, Issues Statement On KO Loss" (same
// statement, same fight, 40 minutes apart, but "allegations"/"allegation" and
// "knockout"/"KO loss" never matched as literal words).
//
// By the time an article is translated, the AI-generated Arabic tags DO name the
// people — and the same real person tends to get the same Arabic spelling from
// one watcher run to the next, even though the *title itself* never mentioned
// them. So tag overlap catches what pre-translation title-word overlap misses.
// Requiring the article BODIES to also substantially overlap (not just the
// people mentioned) is what keeps this from swallowing a legitimately broader
// story that only touches the same person in passing — e.g. a full "next NXT
// card" preview naming the same two wrestlers as an earlier, narrower article
// about one confrontation on that card is NOT a duplicate of it.
const GENERIC_TAG_MARKERS = ["المصارعة", "أخبار", "عقود", "كواليس", "اتحادات", "مستحقات", "تصريحات", "نجوم", "بطولة"];
const KNOWN_PROMOTION_TAG = /^(WWE|WWF|AEW|TNA|ROH|NJPW|MLW|AAA|CMLL|GCW|INDIE|MMA|UFC|NXT|RAW|SmackDown|iMPACT|Dynamite|Collision|Rampage)(\s+\S+)*$/i;
function isGenericTag(tag: string): boolean {
  const t = (tag || "").trim();
  if (!t) return true;
  if (KNOWN_PROMOTION_TAG.test(t)) return true;
  return GENERIC_TAG_MARKERS.some(marker => t.includes(marker));
}
const CONTENT_STOPWORDS = new Set([
  "من", "في", "على", "إلى", "الى", "عن", "مع", "أن", "ان", "إن", "لم", "لن", "قد", "هل", "لا", "ما", "كل",
  "بعد", "قبل", "حيث", "حتى", "أو", "او", "ثم", "كان", "كانت", "كانوا", "يكون", "هذا", "هذه", "ذلك", "تلك",
  "التي", "الذي", "الذين", "إلا", "الا", "كما", "بين", "ضد", "عند", "دون", "غير", "هناك", "نحو", "خلال", "إذا", "اذا",
]);
function tokenizeBodyForOverlap(text: string): Set<string> {
  return new Set(
    (text.toLowerCase().match(/[ء-يa-z0-9']+/g) || []).filter(w => w.length > 2 && !CONTENT_STOPWORDS.has(w))
  );
}
function bodyOverlapRatio(a: string, b: string): number {
  const ta = tokenizeBodyForOverlap(a);
  const tb = tokenizeBodyForOverlap(b);
  if (ta.size < 5 || tb.size < 5) return 0;
  let shared = 0;
  for (const w of ta) if (tb.has(w)) shared++;
  return shared / Math.min(ta.size, tb.size);
}
// Two tags name the same real-world entity when one IS the other's initials —
// e.g. "JCW" and "Juggalo Championship Wrestling" — which happens whenever one
// source's AI translation run abbreviates a promotion/org and another spells it
// out in full. Without this, a genuine cross-source duplicate about a narrow
// person+org story is missed because the two "specific" tags never match as
// exact strings even though they clearly refer to the same organization.
function tagInitials(tag: string): string {
  return tag.trim().split(/\s+/).map(w => w[0] || "").join("").toUpperCase();
}
function tagsRefertoSameEntity(a: string, b: string): boolean {
  if (a === b) return true;
  const isAcronym = (t: string) => /^[A-Z]{2,6}$/.test(t.trim());
  if (isAcronym(a) && a.trim().length > 1 && tagInitials(b) === a.trim()) return true;
  if (isAcronym(b) && b.trim().length > 1 && tagInitials(a) === b.trim()) return true;
  return false;
}
// Articles often close with the raw social-media post they were sourced from
// (e.g. "https://x.com/Collider/status/2100601926169592228"). Two outlets citing
// the literal same status link is near-certain proof they're covering the same
// underlying event, even when they only share one distinctive tag (e.g. one
// article tags the film's other cast members while the other tags the genre) —
// a signal word-overlap and tag-overlap alone can both miss.
function extractSpecificSourceLinks(text: string): string[] {
  return (text.match(/https?:\/\/\S+\/status\/\d+/gi) || []).map(u => u.replace(/[.,)\]]+$/, ""));
}
export function findLikelyDuplicateStoryByTagsAndBody(
  newTags: string[],
  newBody: string,
  hoursWindow: number = 24,
  newsDir: string = NEWS_DIR
): { isDuplicate: boolean; matchedFile?: string; byLink?: boolean } {
  const specificNewTags = [...new Set((newTags || []).map(t => (t || "").trim()).filter(t => t && !isGenericTag(t)))];
  const newLinks = extractSpecificSourceLinks(newBody);
  // The same embedded post is proof whatever the tags say
  if ((specificNewTags.length < 2 && !newLinks.length) || !fs.existsSync(newsDir)) return { isDuplicate: false };
  const cutoff = Date.now() - hoursWindow * 60 * 60 * 1000;
  for (const file of fs.readdirSync(newsDir)) {
    if (!file.endsWith(".md")) continue;
    const fullPath = path.join(newsDir, file);
    try {
      const content = fs.readFileSync(fullPath, "utf-8");
      if (getFrontmatterDateMs(content) < cutoff) continue;
      const tagsBlockMatch = content.match(/\ntags:\n([\s\S]*?)\nimage:/);
      if (!tagsBlockMatch) continue;
      const existingTags = [...tagsBlockMatch[1].matchAll(/^\s*-\s*(.+?)\s*$/gm)].map(m => m[1]);
      const specificExistingTags = existingTags.filter(t => t && !isGenericTag(t));
      const sharedTags = specificNewTags.filter(t => specificExistingTags.some(e => tagsRefertoSameEntity(t, e)));
      const closingIdx = content.indexOf("\n---\n");
      const existingBody = closingIdx >= 0 ? content.slice(closingIdx + 5) : content;
      const sharedLink = newLinks.some(link => extractSpecificSourceLinks(existingBody).includes(link));
      if (sharedLink) return { isDuplicate: true, matchedFile: file, byLink: true };
      if (sharedTags.length < 2) continue;
      if (bodyOverlapRatio(newBody, existingBody) >= 0.35) {
        return { isDuplicate: true, matchedFile: file };
      }
    } catch (e) {
      continue;
    }
  }
  return { isDuplicate: false };
}

const PROMOTION_IN_TEXT: Record<string, RegExp> = {
  WWE: /\b(?:WWE|Raw|SmackDown|NXT|WrestleMania|SummerSlam)\b/i,
  AEW: /\b(?:AEW|Dynamite|Collision|Rampage)\b/i,
  TNA: /\b(?:TNA|iMPACT|Impact Wrestling)\b/i,
  ROH: /\b(?:ROH|Ring of Honor)\b/i,
  NJPW: /\b(?:NJPW|New Japan|Wrestle Kingdom|G1 Climax)\b/i,
  MMA: /\b(?:UFC|MMA|PFL|Bellator)\b/i,
};
/**
 * The writer picks the promotion from what the model remembers: Joe Hendry — on WWE RAW for months
 * on this site — came out «TNA» (his old home) with «TNA», «TNA iMPACT», «عروض TNA» tags, though the
 * source never names TNA (INCIDENTS #136). When the source text doesn't name the chosen promotion
 * and the site's last 30 days of stories on the same people clearly say another one, use that, and
 * swap the old promotion's tags for the new one.
 */
export function federationFromHistory(federation: string, tags: string[], sourceText: string, news: { tags: string[]; federation?: string; date: number }[], now = Date.now()): { federation: string; tags: string[]; by: string } {
  const fed = String(federation || "").toUpperCase();
  const said = PROMOTION_IN_TEXT[fed];
  if (!said || said.test(sourceText)) return { federation, tags, by: "" };
  const people = tags.filter(t => /[\u0600-\u06FF]/.test(t) && !isGenericTag(t));
  const recent = news.filter(n => now - n.date < 30 * 86400_000 && n.federation);
  const count: Record<string, number> = {};
  let by = "";
  for (const person of people) {
    const mine = recent.filter(n => n.tags.includes(person));
    if (mine.length < 3) continue;
    const c: Record<string, number> = {};
    for (const n of mine) c[String(n.federation).toUpperCase()] = (c[String(n.federation).toUpperCase()] || 0) + 1;
    const [top, k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    if (top !== fed && k / mine.length >= 0.75 && !(c[fed] > 0)) { count[top] = (count[top] || 0) + 1; by = by || person; }
  }
  const winner = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  if (!winner) return { federation, tags, by: "" };
  const oldTag = new RegExp(`(?:^|\\s)${fed}(?:\\s|$)`, "i");
  const kept = tags.filter(t => !oldTag.test(t));
  if (!kept.some(t => t.toUpperCase() === winner)) kept.unshift(winner);
  return { federation: winner, tags: kept, by };
}

/**
 * The Centella crash story — AAA wrestlers, the source never names AEW — came out «AEW» with an «AEW» tag (INCIDENTS #1824).
 * When the text never names the promotion the writer picked and names a Mexican/independent one, the site's box is INDIE.
 */
export function federationIsIndie(federation: string, tags: string[], sourceText: string): { federation: string; tags: string[] } {
  const fed = String(federation || "").toUpperCase();
  if (!PROMOTION_IN_TEXT[fed] || Object.values(PROMOTION_IN_TEXT).some(re => re.test(sourceText))) return { federation, tags };
  const named = String(sourceText || "").match(/\b(?:AAA|CMLL|MLW|GCW|NWA)\b/)?.[0];
  // A results report naming no promotion at all is a stand-alone show: Shinjiro Otani's anniversary came out «NJPW» (INCIDENTS #2028)
  const standAlone = fed === "NJPW" && /^[^\n]*\bResults\b/i.test(String(sourceText || ""));
  if (!named && !standAlone) return { federation, tags };
  const kept = tags.filter(t => !new RegExp(`(?:^|\\s)${fed}(?:\\s|$)`, "i").test(t));
  if (named && !kept.includes(named)) kept.unshift(named);
  return { federation: "INDIE", tags: kept };
}

/**
 * Ringside News files each story under its promotion's desk («TNA Wrestling News», «WWE News», «AEW News»). The
 * Jeff Hardy family story — a «TNA Wrestling News» item whose text names no promotion — came out «WWE» from the
 * model's memory, and his mixed history (TNA, WWE, AEW) gave federationFromHistory no clear answer (INCIDENTS #1327).
 * When the source's desk names exactly one promotion and the text never names the one the writer picked, the desk wins.
 */
const DESK_PROMOTION: [RegExp, string][] = [[/^WWE\b/i, "WWE"], [/^AEW\b/i, "AEW"], [/^(?:TNA|Impact)\b/i, "TNA"], [/^(?:ROH|Ring of Honor)\b/i, "ROH"], [/^(?:NJPW|New Japan)\b/i, "NJPW"]];
export function federationFromSourceDesk(federation: string, tags: string[], categories: unknown, sourceText: string): { federation: string; tags: string[] } {
  const fed = String(federation || "").toUpperCase();
  const desks = new Set<string>();
  for (const c of Array.isArray(categories) ? categories : []) {
    const name = String(c || "").trim();
    if (!/\b(?:News|Videos|Photos|Featured|Results)$/i.test(name)) continue;  // «Jeff Hardy», «AEW Full Gear» are topics, not desks
    const hit = DESK_PROMOTION.find(([re]) => re.test(name));
    if (hit) desks.add(hit[1]);
  }
  if (desks.size !== 1) return { federation, tags };
  const desk = [...desks][0];
  const said = PROMOTION_IN_TEXT[fed];
  if (desk === fed || (said && said.test(sourceText))) return { federation, tags };
  const oldTag = new RegExp(`(?:^|\\s)${fed}(?:\\s|$)`, "i");
  const kept = fed ? tags.filter(t => !oldTag.test(t)) : [...tags];
  if (!kept.some(t => t.toUpperCase() === desk)) kept.unshift(desk);
  return { federation: desk, tags: kept };
}

/**
 * A wrestler named in the headline is a tag: «سيرينا لينتون» (her ROH debut) and «لايلا» (the Kelly
 * Kelly story about her) were in the title but not in the tags, so the story never reached their tag
 * pages (INCIDENTS #140). Names come from the glossary (people, not titles or shows).
 */
export function titleNamesAsTags(title: string, tags: string[], names: Record<string, string> = WRESTLER_NAMES_MAP): string[] {
  const out = [...tags];
  const has = (n: string) => out.some(t => t === n);
  const cand = [...new Set(Object.values(names))]
    .filter(v => /^[\u0600-\u06FF]+(?: [\u0600-\u06FF]+){0,2}$/.test(v) && v.length >= 4 && v !== "الرجل" && !/(?:بطولة|عرض|اتحاد|نزال|فريق|لقب|حزام)/.test(v)) // «الرجل» (The Man) is in every «الرجل الأخير الصامد» headline (INCIDENTS #1965)
    .sort((a, b) => b.length - a.length);
  let covered = title;
  for (const name of cand) {
    const re = new RegExp(`(?<![\\u0600-\\u06FF])(?:ل|ب|و)?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\u0600-\\u06FF])`);
    if (!re.test(covered)) continue;
    covered = covered.replace(re, " ");  // «كيلي كيلي» doesn't also add «كيلي»
    if (!has(name)) out.splice(Math.min(out.length, 2), 0, name);
  }
  return out.slice(0, 10);
}

/**
 * One wrestler, one tag: «مايك بيلي» and «سبيدبول» next to «سبيدبول مايك بيلي» split the story over three
 * tag pages (INCIDENTS #144). An Arabic tag whose words all sit, in order, inside a longer Arabic tag of
 * the same story is dropped. Latin tags (WWE, WWE RAW) are left alone.
 */
export function dropPartialNameTags(tags: string[]): string[] {
  const ar = (t: string) => /^[\u0600-\u06FF ]+$/.test(t.trim());
  return tags.filter(t => !(ar(t) && tags.some(o => o !== t && ar(o) && o.length > t.length && ` ${o} `.includes(` ${t} `))));
}

/** Spelling-blind key of a tag: hamza forms, final ta/ya, spaces, dashes, tatweel and case don't count. */
export function tagKey(tag: string): string {
  return tag.replace(/[أإآ]/g, "ا").replace(/ة(?=\s|$)/g, "ه").replace(/ى/g, "ي").replace(/[\s\-ـ]/g, "").toLowerCase();
}
let knownTagCache: Map<string, string> | null = null;
/** Spelling key → the spelling to use: the glossary's, else the one most stories already carry. */
export function knownTagSpellings(news: { tags: string[] }[] = loadNews(NEWS_DIR), glossary: Record<string, string> = WRESTLER_NAMES_MAP): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const n of news) for (const t of n.tags) {
    const k = tagKey(t); if (!k) continue;
    const m = counts.get(k) || new Map<string, number>(); m.set(t, (m.get(t) || 0) + 1); counts.set(k, m);
  }
  const out = new Map<string, string>();
  for (const [k, m] of counts) out.set(k, [...m].sort((a, b) => b[1] - a[1])[0][0]);
  for (const v of Object.values(glossary)) if (v) out.set(tagKey(v), v);
  return out;
}
/**
 * One person, one tag page: «إيو سكاي» (5 stories) beside «آيو سكاي», «أخبارالمصارعة» beside «أخبار
 * المصارعة» (521), «AAA on Fox» beside «AAA on FOX» — fourteen split tags (INCIDENTS #164). A new tag
 * takes the spelling the site already uses for it.
 */
export function canonicalTags(tags: string[], known: Map<string, string> = (knownTagCache ||= knownTagSpellings())): string[] {
  // «عرض WWE SmackDown» is the tag «WWE SmackDown» with a word in front: 81 stories carried both
  // forms and split the show's tag page in two (INCIDENTS #227)
  return [...new Set(tags.map(t => t.replace(/^عرض\s+(?=[A-Za-z])/, "")).map(t => known.get(tagKey(t)) || t))];
}

/** The shared-names suspect always reaches the same-story check, first in line. */
export function withSuspect(candidates: NewsFile[], news: NewsFile[], suspect: string): NewsFile[] {
  const hit = suspect ? news.find(n => n.file === suspect) : undefined;
  return hit ? [hit, ...candidates.filter(c => c.file !== suspect)].slice(0, 5) : candidates;
}

// Process a single Fightful post
// options.manual: an explicit add/update from the admin panel — the owner already
// decided to publish it, so the automatic duplicate guards don't apply.
// options.keepUrl: rewrite an already-published article in place — same file, same
// URL (pinned permalink), no redirect and no social re-post (used to repair articles).
/** The video(s) in a Fightful page's featured-video slot (`<div class="post-video"><iframe src=…>`), as clean watch URLs. */
export function extractFeaturedVideos(pageHtml: string): string[] {
  const out: string[] = [];
  for (const m of pageHtml.matchAll(/class="[^"]*\bpost-video\b[^"]*"[^>]*>[\s\S]{0,600}?<iframe[^>]+src="([^"]+)"/gi)) {
    for (const url of extractEmbeds(`<iframe src="${m[1]}"></iframe>`)) if (!out.includes(url)) out.push(url);
  }
  return out;
}
export async function fetchFeaturedVideos(pageUrl: string): Promise<string[]> {
  try {
    const res = await fetch(pageUrl, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36" } });
    return res.ok ? extractFeaturedVideos(await res.text()) : [];
  } catch { return []; }
}

/**
 * A viewership/ratings report about a show more than STALE_RATINGS_DAYS before the source posted
 * it. Wrestling Inc posted the 22–25 September reports on 5 October; the bot published them as
 * new stories (two of them already on the site from Fightful), with titles like «… عرض WWE
 * NXT/2026» (INCIDENTS #268). Returns the show's date when the report is stale, else null.
 */
export const STALE_RATINGS_DAYS = 8; // SmackDown numbers come out up to 6 days after the show
export function staleRatingsReport(title: string, url: string, sourceDate: string | number | Date): string | null {
  const text = `${title || ""} ${(url || "").replace(/[-_/]+/g, " ")}`;
  if (!/\b(?:viewership|ratings?)\b/i.test(text)) return null;
  const posted = new Date(sourceDate).getTime();
  if (!Number.isFinite(posted)) return null;
  const year = new Date(posted).getUTCFullYear();
  let month = -1, day = 0, y = year;
  const named = new RegExp(`\\b(${EN_MONTHS.join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d\\d))?\\b`, "i").exec(text);
  const numeric = /\b(1[0-2]|0?[1-9])[\/.](3[01]|[12]\d|0?[1-9])(?:[\/.](20)?(\d\d))?\b/.exec(title || "");
  if (named) { month = EN_MONTHS.indexOf(named[1].toLowerCase()); day = +named[2]; if (named[3]) y = +named[3]; }
  else if (numeric) { month = +numeric[1] - 1; day = +numeric[2]; if (numeric[4]) y = 2000 + +numeric[4]; }
  if (month < 0 || !day) return null;
  let show = Date.UTC(y, month, day);
  if (!named?.[3] && !numeric?.[4] && show > posted + 2 * 86400_000) show = Date.UTC(y - 1, month, day); // «December 30» read in January
  return posted - show > STALE_RATINGS_DAYS * 86400_000 ? new Date(show).toISOString().slice(0, 10) : null;
}

/** Only the news people read (owner 2026-11-22: «الاخبار عندي كتير ملهاش لازمة ومحدش بيشوفها خليك في المهم ال ممكن يتشاف
 *  فقط»; INCIDENTS #1483). The site's own statistics for the stories of 8–20 Nov: "high" 4.2 views each on average, WWE and
 *  AEW "normal" 2.5, everything else 0.3–1.6 with about a third never opened at all. So: a show's results report and any
 *  "high" story always; a "normal" one only from WWE or AEW; "low" never. An unrated story (the rating call failed) counts
 *  as "normal", so a bad hour at Gemini doesn't empty the site. */
export function newsWorthPublishing(priority: string | undefined, federation: string | undefined, resultsReport: boolean): boolean {
  if (resultsReport || priority === "high") return true;
  if (priority === "low") return false;
  return /^(WWE|AEW)$/i.test(String(federation || "").trim());
}

export async function processPost(post: any, customDate?: Date | string, bypassSpoilerFilter: boolean = false, options: { manual?: boolean; keepUrl?: boolean } = {}): Promise<boolean> {
  lastPostRetryable = false;
  lastPostFinal = false;
  const postId = post.id;
  const rawTitle = namedAsResults(post.title?.rendered?.replace(/&#8217;/g, "'").replace(/&#8216;/g, "'").replace(/&amp;/g, "&") || "News");
  const postUrl = post.link || "";
  const sourceDate = post.date_gmt || post.date;
  // When the source published it, in UTC — for the 24-hour spoiler rule's «how long ago»
  const postDateGmtForSocial = post.date_gmt ? `${String(post.date_gmt).replace(/Z$/, "")}Z` : String(post.date || "");
  const effectiveDate = customDate ? (customDate instanceof Date ? customDate.toISOString() : customDate) : sourceDate;
  const contentHtml = post.content?.rendered || "";

  // Check if this post was already published on the site (e.g. show results/coverage updated over the course of the event)
  const existingFile = findExistingNewsFile(postId, postUrl);
  const isUpdate = Boolean(existingFile);
  // Updating a published article (new title → new URL + social state reset) is
  // only ever a deliberate action (admin panel / regenerate). Automatic runs that
  // meet an existing article skip it — otherwise a lost processedIds entry turned
  // into a second round of social posts for the same story.
  if (isUpdate && !options.manual && !options.keepUrl) {
    console.log(`[Watcher] ⏭️ Post #${postId} is already published (${existingFile!.fileName}); automatic runs never re-publish it.`);
    noteOutcome(postUrl, "نزل قبل كده على الموقع");
    return false;
  }
  const guardDuplicates = !isUpdate && !options.manual;

  console.log(`\n--------------------------------------------------`);
  console.log(`[Watcher] Processing post #${postId}: "${rawTitle}"${isUpdate ? ` [UPDATE to ${existingFile?.fileName}]` : ""}`);
  console.log(`[Watcher] Effective publish date: ${effectiveDate} (Source: ${sourceDate})`);

  // Extract primary article image strictly from WordPress featured media, Yoast SEO, body image, or live page og:image (NEVER from YouTube video)
  let imageUrl = await resolvePostFeaturedImage(post, contentHtml);

  // Detect YouTube video solely for embedding the video watch link in the article text (NEVER as cover image)
  let ytVideoId = extractYouTubeVideoId(contentHtml) || extractYouTubeVideoId(post.link || "");

  // Extract categories & tags
  const terms: string[] = [];
  if (Array.isArray(post._embedded?.["wp:term"])) {
    for (const group of post._embedded["wp:term"]) {
      if (Array.isArray(group)) {
        for (const t of group) {
          if (t.name) terms.push(t.name);
        }
      }
    }
  }

  // Clean plain text for AI
  let plainText = awardWinners(contentHtml) + htmlToPlainText(contentHtml);
  if (isShowResultsArticle(rawTitle, plainText)) {
    const finished = dropUnfinishedLastMatch(plainText, post.modified_gmt);
    if (finished.length < plainText.length) {
      console.log(`[Watcher] ✂️ #${postId}: the last match on the live page has no winner yet — written without it (INCIDENTS #1201).`);
      plainText = finished;
    }
  }
  noteSourceNames(`${rawTitle}\n${plainText}`); // «ليندامان» is El Lindaman, not a dual verb (INCIDENTS #1978)
  const sourceLines = htmlToResultLines(contentHtml); // the line-by-line checks (INCIDENTS #1701)
  if (plainText.length < 25) {
    console.warn(`[Watcher] Post #${postId} has insufficient text content, skipping.`);
    noteOutcome(postUrl, "المصدر مفيهوش نص كفاية يتكتب منه خبر");
    return false;
  }

  // Live results pages are published as a stub ("Full results are below.") and
  // filled in during the show. Writing from the stub made Gemini invent a whole
  // results article with no results (2026-09-24, TNA iMPACT — INCIDENTS #39),
  // and automatic updates are refused, so the real results would never replace
  // it. Wait until the source actually lists results; the post stays
  // unprocessed and is retried on the next run.
  if (isShowResultsArticle(rawTitle, plainText) && isEmptyResultsStub(plainText, post.modified_gmt)) {
    console.log(`[Watcher] ⏳ Results not posted yet for #${postId} ("${rawTitle}") — will retry next run.`);
    noteOutcome(postUrl, "تقرير النتائج لسه متنزلش كامل في المصدر، هيتحاول تاني", true);
    lastPostRetryable = true;
    return false;
  }

  // A ratings report for a show that aired more than a few days ago is old news (INCIDENTS #268)
  const staleShow = !options.manual ? staleRatingsReport(rawTitle, postUrl, sourceDate) : null;
  if (staleShow) {
    console.log(`[Watcher] ⏭️ Post #${postId} is a ratings report for ${staleShow} — too old to publish.`);
    noteOutcome(postUrl, `تقرير مشاهدة لعرض قديم (${staleShow})`);
    return false;
  }

  const isSingleMatch = isSingleMatchResultArticle(rawTitle, plainText);

  // Single-Match Spoiler Shield: Only skip on site if explicitly configured, otherwise publish to site
  if (SKIP_SINGLE_MATCH_ON_SITE && !bypassSpoilerFilter && isSingleMatch) {
    console.log(`[Watcher] 🛡️ Single-Match Spoiler Shield: Post #${postId} ("${rawTitle}") is an individual match outcome stub. Skipping on site.`);
    noteOutcome(postUrl, "نتيجة نزال واحد، ومش بننزل النوع ده على الموقع");
    return false;
  }

  if (isRosterReferencePage(rawTitle)) {
    console.log(`[Watcher] 📋 Roster reference page: Post #${postId} ("${rawTitle}") skipped — a 100+ name list can't fit the news rewrite format.`);
    noteOutcome(postUrl, "قائمة مصارعين طويلة، مش خبر");
    return false;
  }

  if (!options.manual && !options.keepUrl && isNoveltyBettingStory(rawTitle, plainText)) {
    console.log(`[Watcher] 🎰 Sportsbook advert: Post #${postId} ("${rawTitle}") skipped — made-up bets on a wrestler, not news.`);
    noteOutcome(postUrl, "إعلان لموقع مراهنات، مش خبر");
    return false;
  }

  if (guardDuplicates && isKnownDuplicate(postUrl)) {
    console.log(`[Watcher] 🔁 Already judged a duplicate of a published story: Post #${postId} ("${rawTitle}") skipped.`);
    noteOutcome(postUrl, "مكرر مع خبر نزل قبل كده");
    return false;
  }

  if (guardDuplicates && isShowResultsArticle(rawTitle, plainText)) {
    const same = findSameShowResults(rawTitle);
    if (same.isDuplicate) {
      console.log(`[Watcher] 🔁 This show already has a results report (${same.matchedFile}), kept current by the live-results updater: Post #${postId} ("${rawTitle}") skipped.`);
    noteOutcome(postUrl, "تقرير نتائج نفس العرض موجود على الموقع، وبيتحدّث لوحده");
      recordDuplicate(postUrl, same.matchedFile || "", "تقرير نتائج لنفس العرض منشور بالفعل");
      return false;
    }
  }
  // Gemini was already used on it a moment ago and it didn't go out: wait before paying for it again (INCIDENTS #1663)
  const draftSource = `${rawTitle}\n${plainText}`;
  const waiting = guardDuplicates ? loadDraft<RewrittenArticle>(postUrl, draftSource) : null;
  // …unless a check just refused its wording: the next run only asks the copy editor to repair it (INCIDENTS #1671)
  const repairNow = waiting?.refused && outcomeOf(postUrl)?.reason.startsWith(REFUSED);
  const wait = guardDuplicates && !repairNow ? retryWaitMinutes(outcomeOf(postUrl), isShowResultsArticle(rawTitle, plainText), Date.now(), checksVersion()) : 0;
  if (wait) {
    console.log(`[Watcher] 💤 Post #${postId} was tried a short while ago — next try in ${wait} min.`);
    lastPostRetryable = true;
    return false;
  }
  // Written by an earlier run, only its copy editor was missing (INCIDENTS #1668)
  const checkedAgainst = new Set(waiting?.checkedAgainst || []);
  // Results reports are never judged by title words (every episode of a show
  // shares them); the content + Gemini check below handles them.
  if (guardDuplicates && !isShowResultsArticle(rawTitle, plainText)) {
    const dupe = findLikelyDuplicateStory(rawTitle);
    if (dupe.isDuplicate && !checkedAgainst.has(dupe.matchedFile || "")) {
      // Title words shared with a recent story are names more often than news: «No Indications Of
      // Foul Play Or Trauma In Death Of PAC (Benjamin Satterley)» was dropped as a copy of the death
      // announcement (INCIDENTS #115). One short same-story question, on the source text, decides.
      const match = loadNews(NEWS_DIR).filter(n => n.file === dupe.matchedFile);
      let publishedSlug = "";
      try { publishedSlug = String(matter(fs.readFileSync(path.join(NEWS_DIR, dupe.matchedFile || ""), "utf-8")).data.source_url || "").replace(/\/+$/, "").split("/").pop() || ""; } catch {}
      if (sameAliveDenial(rawTitle, publishedSlug)) {
        recordDuplicate(postUrl, dupe.matchedFile || "", "نفس نفي خبر الوفاة من نفس الشخص");
        console.log(`[Watcher] 🔁 Same «still alive» denial as ${dupe.matchedFile}: Post #${postId} ("${rawTitle}") skipped.`);
        return false;
      }
      const answer = match.length ? await queryGemini(duplicatePrompt({ title: rawTitle, body: plainText.slice(0, 1500), tags: [] }, match), true, 0.1) : null;
      if (match.length && !answer && !options.manual) {
        console.warn(`[Watcher] ⏳ Title looks like ${dupe.matchedFile} but the same-story check didn't answer — retry next run.`);
        noteOutcome(postUrl, "عنوانه شبه خبر منشور، وفحص التكرار مردّش؛ هيتحاول تاني", true);
        lastPostRetryable = true;
        return false;
      }
      const verdict = parseDuplicateAnswer(answer, match);
      if (verdict || !match.length) {
        console.log(`[Watcher] 🔁 Same story as ${dupe.matchedFile}: Post #${postId} ("${rawTitle}") skipped.`);
        // Record it: an unrecorded skip is retried (and re-translated by Gemini)
        // on every run for 24h — INCIDENTS #43.
        recordDuplicate(postUrl, dupe.matchedFile || "", verdict?.reason || "تشابه العنوان مع خبر منشور حديثاً");
        return false;
      }
      if (answer && dupe.matchedFile) checkedAgainst.add(dupe.matchedFile);
      console.log(`[Watcher] ↪️ Title shares words with ${dupe.matchedFile}, but it is new news — writing it.`);
    }
  }

  // 1. Download & compress image (with fallback)
  let localImagePath: string | null = null;
  if (imageUrl) {
    localImagePath = await downloadAndOptimizeImage(imageUrl);
  }

  // If image download failed but this is an update, reuse existing article image
  if ((!localImagePath || localImagePath === "/favicon.png") && existingFile) {
    try {
      const oldContent = fs.readFileSync(existingFile.filePath, "utf-8");
      const imgMatch = oldContent.match(/^image:\s*["']?([^"'\r\n]+)["']?/m);
      if (imgMatch && imgMatch[1] && !imgMatch[1].includes("favicon")) {
        localImagePath = imgMatch[1];
        console.log(`[Watcher] Reusing existing verified image: ${localImagePath}`);
      }
    } catch (e) {}
  }

  // The source often attaches the picture a little after publishing: a fresh story waits for it (INCIDENTS #1553)
  if (!localImagePath && !options.manual && !isUpdate && shouldWaitForCover(post.date_gmt || post.date)) {
    console.log(`[Watcher] 🖼️ Post #${postId} has no picture yet at the source — waiting for it (retry next run, up to ${COVER_WAIT_MINUTES} min).`);
    noteOutcome(postUrl, "المصدر لسه مضافش صورة للخبر؛ هيتحاول تاني لما الصورة تنزل", true);
    lastPostRetryable = true;
    return false;
  }

  if (!localImagePath) {
    console.warn(`[Watcher] Could not download image for post #${postId}, using reliable site fallback banner.`);
    const defaultBanner = path.join(IMAGES_DIR, "wwe_perth_official.jpg");
    if (fs.existsSync(defaultBanner)) {
      localImagePath = "/content/images/wwe_perth_official.jpg";
    } else {
      localImagePath = "/favicon.png";
    }
  }

  // 2. Rewrite with Gemini AI
  console.log(waiting ? `[Watcher] 📝 Post #${postId} was written by an earlier run — going straight to the copy editor.` : `[Watcher] Calling Gemini for Arabic rewriting & title crafting...`);
  let publishedBody = "";
  if (options.keepUrl && existingFile && isShowResultsArticle(rawTitle, plainText)) {
    try { publishedBody = matter(fs.readFileSync(existingFile.filePath, "utf-8")).content; } catch { /* written from the source alone */ }
  }
  const before = outcomeOf(postUrl)?.reason || "";
  const refusedReason = before.startsWith(REFUSED) ? before.slice(REFUSED.length).trim().slice(0, 900) : "";
  const rewritten = waiting?.article || await rewriteWithGemini(rawTitle, plainText, terms, sourceDate, isUpdate, postUrl, publishedBody, refusedReason,
    // a results page line by line: in one line «Michael Oku def. Soleil Brady Booker def. Tyler Shoop» gave a wrestler «سوليد برادي» (INCIDENTS #2036)
    isShowResultsArticle(rawTitle, plainText) && sourceLines.replace(/\s+/g, " ").trim() === plainText.replace(/\s+/g, " ").trim() ? sourceLines : "");
  if (!rewritten || !rewritten.title || !rewritten.body_markdown) {
    console.error(`[Watcher] Failed to rewrite post #${postId} with Gemini.`);
    noteOutcome(postUrl, NO_GEMINI, true, !geminiQuotaExhausted());
    lastPostRetryable = true; // without it Ringside/Wrestling Inc marked the story done and lost it
    return false;
  }

  const asWritten: RewrittenArticle = structuredClone(rewritten);
  const keepDraft = () => { if (guardDuplicates) saveDraft(postUrl, draftSource, asWritten, [...checkedAgainst], undefined, waiting?.refused); };
  console.log(`[Watcher] Generated Arabic Title (AI): "${rewritten.title}"`);

  // 2b. Override AI title with deterministic translation if confidence is high enough
  // Rely on Gemini for natural, fluent, human Arabic titles that faithfully reflect Fightful.
  // Use deterministic translation strictly as a fallback if AI title is missing, failed, or
  // — critically — if both AI passes silently echoed the English source title untranslated
  // (a real observed failure mode: the body comes back in fluent Arabic while the title field
  // alone leaks through verbatim, especially for acronym-heavy titles like "ESPN & BAMTech...").
  // A title with zero Arabic characters can never be a legitimate translation, so it's treated
  // exactly like a missing title rather than trusted as-is.
  const hasArabicScript = (text: string) => /[؀-ۿ]/.test(text || "");
  if (!rewritten.title || rewritten.title.trim().length < 5 || !hasArabicScript(rewritten.title)) {
    if (rewritten.title && !hasArabicScript(rewritten.title)) {
      console.warn(`[Watcher] ⚠️ AI title came back with no Arabic at all, discarding: "${rewritten.title}"`);
    }
    const deterministicTitle = translateTitleDeterministic(rawTitle);
    if (deterministicTitle) {
      rewritten.title = deterministicTitle;
      console.log(`[Watcher] ⚠️ AI title missing/untranslated, fallback to deterministic: "${rewritten.title}"`);
    } else {
      rewritten.title = "";
    }
  }

  // Final guard: never publish an article whose title isn't Arabic. If every translation path
  // failed, bail out without marking the post as processed so the watcher retries it next run
  // instead of shipping an English-only headline live.
  if (!rewritten.title || !hasArabicScript(rewritten.title)) {
    console.error(`[Watcher] Refusing to publish post #${postId}: no valid Arabic title could be produced for "${rawTitle}".`);
    noteOutcome(postUrl, "مقدرش يطلع عنوان عربي سليم، هيتحاول تاني", true, true);
    lastPostRetryable = true;
    return false;
  }

  // Ensure title is sanitized, names glossary applied, and clichés cleaned
  rewritten.title = cleanHeadlineClichés(sanitizeWrestlingTerms(applyNamesGlossary(rewritten.title)), sourceDate, rawTitle);

  console.log(`[Watcher] Final Title: "${rewritten.title}"`);
  {
    const fixed = federationFromHistory(rewritten.federation || "", rewritten.tags || [], `${rawTitle}\n${plainText}`, loadNews(NEWS_DIR));
    if (fixed.federation !== rewritten.federation) console.log(`[Watcher] Federation ${rewritten.federation} → ${fixed.federation} (the source never names it; the site's recent stories on ${fixed.by} do)`);
    rewritten.federation = fixed.federation; rewritten.tags = fixed.tags;
    const desk = federationFromSourceDesk(rewritten.federation || "", rewritten.tags || [], post?.source_categories, `${rawTitle}\n${plainText}`);
    if (desk.federation !== rewritten.federation) console.log(`[Watcher] Federation ${rewritten.federation} → ${desk.federation} (the source files it under that promotion and never names the other)`);
    const indie = federationIsIndie(desk.federation, desk.tags, `${rawTitle}\n${plainText}`);
    if (indie.federation !== desk.federation) console.log(`[Watcher] Federation ${desk.federation} → INDIE (the source names no big promotion)`);
    rewritten.federation = indie.federation; rewritten.tags = indie.tags;
  }
  console.log(`[Watcher] Federation: ${rewritten.federation} | Tags (${rewritten.tags.length}): ${rewritten.tags.join(", ")}`);

  // 3. Extract media embeds and append clean standalone URLs to body
  const embeds = extractEmbeds(contentHtml);
  // Fightful puts a story's video in the theme's "featured video" slot above the text,
  // which the WP API's content never includes — «مشاهدة العرض الكامل لعرض Lucha Libre AAA»
  // went out without the video it is about (INCIDENTS #78).
  if (/fightful\.com/i.test(postUrl) && !embeds.some(e => /youtube\.com|youtu\.be/.test(e))) {
    for (const url of await fetchFeaturedVideos(postUrl)) if (!embeds.includes(url)) embeds.push(url);
  }
  // A fan-reaction story embeds every tweet it quotes — 20 random fan posts under «الجماهير
  // تتدفق على منشور أندرادي…» (INCIDENTS #98). Videos stay; social posts are capped at four.
  let socialPosts = 0;
  const cappedEmbeds = embeds.filter(u => /youtube\.com|youtu\.be/.test(u) || ++socialPosts <= MAX_SOCIAL_EMBEDS);
  embeds.splice(0, embeds.length, ...cappedEmbeds);
  if (ytVideoId) {
    const cleanYtUrl = `https://www.youtube.com/watch?v=${ytVideoId}`;
    if (!embeds.includes(cleanYtUrl)) {
      embeds.push(cleanYtUrl);
    }
  }
  // 4. Create or update markdown file (Upon re-publishing/updating, delete old file completely as requested)
  const { prefix, iso } = formatDate(effectiveDate);
  let oldSlug = "";
  let oldFileName = "";

  let keptPermalink = "";
  let oldFileToRemove = "";
  // When the article actually reached the site (the Worker's social window is
  // measured from this, not from the source's own date — see INCIDENTS #36).
  // A keepUrl repair keeps the original value so it never re-enters the window.
  let publishedAt = new Date().toISOString();
  if (existingFile) {
    oldFileName = existingFile.fileName;
    try {
      const oldContent = fs.readFileSync(existingFile.filePath, "utf-8");
      if (options.keepUrl) {
        const data = matter(oldContent).data;
        keptPermalink = data.permalink ? String(data.permalink) : `/news/${arabicSlug(String(data.title || ""))}/index.html`;
        const oldPublishedAt = data.published_at ? new Date(data.published_at) : null;
        publishedAt = oldPublishedAt && !isNaN(oldPublishedAt.getTime()) ? oldPublishedAt.toISOString() : new Date(data.date || 0).toISOString();
      }
      const tMatch = oldContent.match(/^title:\s*["']?([^"'\r\n]+)["']?/m);
      // A repaired article is served from its pinned permalink, not its title slug —
      // redirect from THAT address (INCIDENTS #60: the old SmackDown link went 404).
      const pinned = String(matter(oldContent).data.permalink || "").replace(/^\/news\/|\/index\.html$/g, "");
      if (pinned) {
        oldSlug = pinned;
      } else if (tMatch && tMatch[1]) {
        oldSlug = arabicSlug(tMatch[1]);
      } else {
        oldSlug = existingFile.fileName.replace(/^\d+-/, "").replace(/\.md$/, "");
      }

      // The old file is removed only AFTER the new version is written (below). Deleting it
      // here lost the article whenever the rewrite was then refused by QA — a regenerated
      // «نتائج عرض AEW Collision (19 سبتمبر)» vanished this way (INCIDENTS #81).
      oldFileToRemove = existingFile.filePath;
    } catch (e) {
      console.warn(`[Watcher] Warning: could not delete old file:`, e);
    }
  }

  // Final fail-safe sanitization guarantee before saving to disk
  // Step 1: Apply full names glossary (2078 names) — permanent, no-code solution
  rewritten.title = applyNamesGlossary(rewritten.title);
  rewritten.body_markdown = applyNamesGlossary(rewritten.body_markdown.trim());
  // Step 2: Apply wrestling terms sanitization on top
  rewritten.title = cleanHeadlineClichés(sanitizeWrestlingTerms(rewritten.title), sourceDate, rawTitle);
  let finalBody = sanitizeWrestlingTerms(rewritten.body_markdown);
  const timing = analyzeShowTiming(rawTitle, sourceDate);
  if (timing.isTonight || (timing.isPreview && !timing.isFuture)) {
    finalBody = finalBody
      .replace(/عرض\s+([A-Z0-9\s\-]+?)\s+القادم\s+يوم\s+[^\n،.]+/g, "عرض $1 الليلة");
  }
  if (embeds.length > 0) {
    finalBody += `\n\n${embeds.join("\n\n")}`;
  }
  rewritten.tags = (rewritten.tags || []).map(t => sanitizeWrestlingTerms(applyNamesGlossary(t)));

  // Second-pass cross-source duplicate guard, now that translation has produced
  // real Arabic tags and body text (see findLikelyDuplicateStoryByTagsAndBody
  // above for why this is needed in addition to the pre-translation check).
  // Results reports and list/review pieces ("3 Things We Hated & Loved") name
  // everyone from the episode, so shared names + overlapping text say nothing:
  // a TNA review was recorded as a duplicate of a single Nic Nemeth news item
  // (INCIDENTS #45). The Gemini same-story check below still judges them.
  // Shared names + overlapping text is only a suspicion: during a big story every follow-up
  // shares them. PAC's death skipped «Dynamite will be a tribute show», Tony Khan's «the
  // wrestlers have a choice» and «no signs of foul play» as copies of older articles
  // (INCIDENTS #113). It goes to the Gemini same-story check below, which knows a real new
  // development is not a duplicate.
  let suspectedDuplicate = "";
  if (guardDuplicates && !isShowResultsArticle(rawTitle, plainText) && !isListOrReviewArticle(rawTitle)) {
    const postDupe = findLikelyDuplicateStoryByTagsAndBody(rewritten.tags, finalBody);
    // Even the same embedded post is only a suspicion: Tony Khan's one tweet carried both the ROH
    // ten-bell salute and «Dynamite will be a tribute show» — two stories (INCIDENTS #115).
    if (postDupe.isDuplicate) suspectedDuplicate = postDupe.matchedFile || "";
  }

  // Editorial pass (see scripts/editorial.ts): deterministic fixes + editorial/corrections.json,
  // a Gemini same-story check against recent articles, then a Gemini copy editor.
  let draft: ArticleDraft = {
    title: tapingTitleDates(applyCorrections(autoFix(applyCorrections(rewritten.title))), decodeHtmlEntities(rawTitle)),
    body: endProseParagraphs(applyCorrections(autoFix(applyCorrections(finalBody)))),
    tags: splitGluedTags(rewritten.tags).map(t => applyCorrections(autoFix(applyCorrections(t)))).filter(t => !isJunkTag(t)),
  };

  if (guardDuplicates) {
    const recentNews = loadNews(NEWS_DIR);
    const sameDeath = recentNews.find(n => Date.now() - n.date < 7 * 86400_000 && sameDeathStory(draft, n));
    if (sameDeath) {
      recordDuplicate(postUrl, sameDeath.file, "نفس خبر الوفاة بنفس المنشور الرسمي");
      console.log(`[Watcher] 🔁 Same death story as ${sameDeath.file}: Post #${postId} ("${rawTitle}") skipped.`);
      dropDraft(postUrl);
      return false;
    }
    const candidates = withSuspect(findDuplicateCandidates(draft, recentNews), recentNews, suspectedDuplicate).filter(c => !checkedAgainst.has(c.file));
    if (candidates.length) {
      const answer = await queryGemini(duplicatePrompt(draft, candidates), true, 0.1);
      if (!answer && suspectedDuplicate && !options.manual) {
        console.warn(`[Watcher] ⏳ Looks like ${suspectedDuplicate} but the same-story check didn't answer — retry next run.`);
        noteOutcome(postUrl, "شبه خبر منشور، وفحص التكرار مردّش؛ هيتحاول تاني", true, !geminiQuotaExhausted());
        keepDraft();
        lastPostRetryable = true;
        return false;
      }
      const verdict = parseDuplicateAnswer(answer, candidates);
      // Gemini judges "same event" too eagerly: a start-time preview, a predictions
      // piece and a results report of one show are three different stories.
      let matched: Record<string, any> = {};
      try { matched = matter(fs.readFileSync(path.join(NEWS_DIR, verdict ? verdict.file : ""), "utf-8")).data; } catch {}
      // The source's own headline says what the story is; the address may be a bare «?p=345159» (INCIDENTS #1829)
      const matchedSlug = String(matched.source_title || matched.source_headline || "") || String(matched.source_url || "").replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() || "";
      const matchedNews = verdict ? recentNews.find(n => n.file === verdict.file) : undefined;
      const subject = matchedNews ? newSubject(draft, matchedNews) || newMedicalOutcome(draft, matchedNews) : null;
      if (verdict && ((matchedSlug && clearlyDifferentStories(rawTitle, matchedSlug)) || differentTourCities(rawTitle, String(matched.source_title || "")) || resultsReportNotACopy(rawTitle, matched))) {
        console.log(`[Watcher] ↪️ Gemini called #${postId} a duplicate of ${verdict.file}, but they are different kinds of story / different people — publishing.`);
      } else if (verdict && subject) {
        console.log(`[Watcher] ↪️ Gemini called #${postId} a duplicate of ${verdict.file}, but that story never mentions «${subject}» — publishing.`);
      } else if (verdict) {
        recordDuplicate(postUrl, verdict.file, verdict.reason);
        console.log(`[Watcher] 🔁 Gemini: same story as ${verdict.file} (${verdict.reason}): Post #${postId} ("${rawTitle}") skipped.`);
        dropDraft(postUrl);
        return false;
      }
      if (answer) for (const c of candidates) checkedAgainst.add(c.file);
    }
  }

  let proofEdits: ProofEdit[] = [];
  // a two-sentence source gives a short story: asking for more only brings padding (INCIDENTS #1767)
  const shortIsFine = (i: { code: string }) => i.code === "body_too_short" && shortSourceAllowsShortBody(draft.body, `${rawTitle}\n${plainText}`);
  const preIssues = checkArticle(draft.title, draft.body, draft.tags, { now: new Date() }).filter(i => !shortIsFine(i));
  // A results report must carry every result the source lists: TNA iMPACT 1 Oct dropped «Cedric
  // Alexander def. Ricky Sosa» (INCIDENTS #221). The copy editor gets the source lines to add.
  const missing = missingResults(plainText, draft.body);
  if (missing.length) preIssues.push({ code: "missing_result", severity: "error", field: "body", message: `تقرير النتائج ناقصه ${missing.length} نتيجة من المصدر — أضفها بنفس الشكل`, excerpt: missing.join(" | ") });
  const leftOut = isShowResultsArticle(rawTitle, plainText) ? matchesLeftOut(plainText, draft.body) : [];
  if (leftOut.length) preIssues.push({ code: "missing_result", severity: "error", field: "body", message: `نزال كامل من المصدر مش مكتوب في التقرير — أضفه في مكانه بنفس الشكل (عنوان النزال والجملة وسطر «🏆 الفائز»)`, excerpt: leftOut.join(" | ") });
  // A results report names everyone the source names — a missing one usually means a swapped name.
  const droppedNames = isShowResultsArticle(rawTitle, plainText) ? sourceNamesMissing(plainText, draft.body) : [];
  if (droppedNames.length) preIssues.push({ code: "name_missing", severity: "error", field: "body", message: `أسماء في نتائج المصدر غير موجودة في التقرير — تأكد أن كل نزال بأسماء مصارعيه الصحيحة كما في المصدر ولم يُستبدل اسم بآخر`, excerpt: droppedNames.map(n => `${n} = ${WRESTLER_NAMES_MAP[n]}`).join(" | ") });
  if (refusedReason) preIssues.push({ code: "refused_before", severity: "error", field: "body", message: "محاولة سابقة لنفس الخبر اترفضت للأسباب دي — لو لسه موجودة صلحها", excerpt: refusedReason });
  // The copy editor is part of publishing, not optional: an unreviewed article
  // went out with 5 obvious mistakes when one call failed (2026-09-26). Retry
  // once; if it still doesn't answer, wait for the next run (manual publishes
  // from the admin panel still go out).
  let edits: ProofEdit[] | null = null;
  for (let attempt = 0; attempt < 2 && !edits; attempt++) {
    if (attempt) await new Promise(r => setTimeout(r, 5000));
    const answer = await queryGemini(
      proofreadPrompt(draft, rawTitle, plainText, buildNamesGlossaryHint(`${rawTitle}\n${plainText}`), preIssues), true, 0.1, 5000);
    edits = parseProofEdits(answer);
    if (answer && !edits) console.warn(`[Watcher] Copy editor's answer is unreadable (${answer.length} chars): ${answer.slice(0, 120)} … ${answer.slice(-80)}`);
  }
  if (edits) {
    dropDraft(postUrl); // goes out below, or a check refuses it
    ({ article: draft, applied: proofEdits } = applyProofEdits(draft, edits, `${rawTitle}\n${plainText}`));
    console.log(`[Watcher] ✍️ Copy editor applied ${proofEdits.length}/${edits.length} fixes.`);
  } else if (!options.manual) {
    console.warn(`[Watcher] ⏳ Copy editor unavailable for post #${postId} — not publishing unreviewed; retry next run.`);
    noteOutcome(postUrl, "المراجعة اللغوية مكانتش متاحة، ومش بينزل من غير مراجعة؛ هيتحاول تاني", true, !geminiQuotaExhausted());
    keepDraft();
    lastPostRetryable = true;
    return false;
  } else {
    console.warn(`[Watcher] ⚠️ Copy editor unavailable for manual post #${postId}; publishing with deterministic fixes only.`);
  }
  // The editor must never reintroduce a known mistake.
  const fixText = (t: string) => applyCorrections(autoFix(applyCorrections(t)));
  draft = { title: fixText(draft.title), body: spelledAgesToDigits(spelledMoneyToDigits(fixText(draft.body))), tags: [...new Set(splitGluedTags(draft.tags).map(fixText).map(tagInArabic))].filter(t => !isJunkTag(t) && !isHeadlineTag(t, draft.title) && !isUnrelatedNameTag(t, draft.title, draft.body) && !isUnrelatedTopicTag(t, draft.title, draft.body) && !isHalfTranslatedNameTag(t)) };
  draft.tags = canonicalTags(dropPartialNameTags(titleNamesAsTags(draft.title, draft.tags)));
  // A source name the story spells one letter off («قوين أميناتا»، «جوش أكسندر») takes the glossary spelling (INCIDENTS #956).
  {
    const want = sourceNamesMissing(`${rawTitle}\n${plainText}`, `${draft.title}\n${draft.body}`).map(n => WRESTLER_NAMES_MAP[n]);
    if (want.length) draft = { title: fixNearGlossaryNames(draft.title, want), body: fixNearGlossaryNames(draft.body, want), tags: canonicalTags(draft.tags.map(t => fixNearGlossaryNames(t, want))) };
    // «تري مونتانا» for Trey Miguel: the first name kept, another glossary wrestler's surname glued on (INCIDENTS #1336).
    const src = `${rawTitle}\n${plainText}`;
    if (want.length) draft = { title: fixSwappedSurnames(draft.title, want, src), body: fixSwappedSurnames(draft.body, want, src), tags: canonicalTags(draft.tags.map(t => fixSwappedSurnames(t, want, src))) };
  }
  // «جوش بيجاك» = Josh Bishop + Dijak melted into one name, and "CCO" written as COO (INCIDENTS #1693).
  {
    const src = `${rawTitle}\n${plainText}`;
    const people = Object.entries(WRESTLER_NAMES_MAP).filter(([en]) => en.includes(" ") && src.includes(en)).map(([, ar]) => ar);
    const known = Object.values(WRESTLER_NAMES_MAP);
    // «وكسيلافاني جوردان» for Kelani Jordan (INCIDENTS #1898)
    const fix = (t: string) => independentNotInSource(inventedMatchGloss(closedWrittenAsOpened(ccoNotOperations(fixFirstNameWithExtraLetters(fixBlendedSurnames(t, people), people, known), src), src), src), src); // #1694, #1696
    draft = { title: fix(draft.title), body: fix(draft.body), tags: canonicalTags(draft.tags.map(fix)) };
  }
  // «Alexis» written «أليكس»: a full first name in the source keeps its full spelling (INCIDENTS #1235).
  {
    const src = `${rawTitle}\n${plainText}`;
    draft = { title: fixShortenedFirstNames(draft.title, src), body: fixShortenedFirstNames(draft.body, src), tags: draft.tags.map(t => fixShortenedFirstNames(t, src)) };
    // A name tag two letters off from the name the story uses («ليوه روش» / «ليو راش», INCIDENTS #1247).
    draft.tags = snapTagsToStoryNames(draft.tags, draft.title, draft.body, WRESTLER_NAMES_MAP);
    // «special enforcer» written as a referee, and two listed wrestlers glued into one name (INCIDENTS #1236).
    draft = { ...draft, body: fixJoinedListedNames(fixEnforcerAsReferee(draft.body, src), src, WRESTLER_NAMES_MAP) };
    // «Jimmy V3» written «جيمي في 3» (INCIDENTS #1237).
    draft = { ...draft, title: fixLetterDigitHandles(draft.title, src), body: fixLetterDigitHandles(draft.body, src) };
    // «Allie Katch» written «آلي» all through a results report (INCIDENTS #1785).
    draft = { ...draft, body: fixDroppedSurnames(draft.body, src, WRESTLER_NAMES_MAP) };
    // «You were the first…» written «كنت أول…» (reads «I was», INCIDENTS #1259).
    draft = { ...draft, body: fixYouWereQuote(draft.body, src) };
    // «got knee surgery» written «عملية جراحية ناجحة» with no word of success in the source (INCIDENTS #1495).
    draft = { ...draft, title: fixUnsourcedSurgerySuccess(draft.title, src), body: fixUnsourcedSurgerySuccess(draft.body, src) };
    // «لم يصدر أي تعليق رسمي من …» when the source never spoke of a statement (INCIDENTS #1711).
    draft = { ...draft, body: dropUnsourcedNoComment(draft.body, src) };
    // a main event the source never named, and «multi time world champion» written «بطلة عالمية سابقة» (INCIDENTS #1716).
    draft = { ...draft, title: fixMultiTimeAsFormer(draft.title, src), body: fixMultiTimeAsFormer(dropUnsourcedMainEvent(draft.body, src), src) };
    // «just over a week» written «قبل أسبوع واحد فقط» (INCIDENTS #1719).
    draft = { ...draft, title: fixJustOverAWeek(draft.title, src), body: fixJustOverAWeek(draft.body, src) };
    // last week's rating dated «يوم الجمعة الماضي», which is the day of the show itself (INCIDENTS #1728).
    draft = { ...draft, body: fixPreviousRatingDay(draft.body) };
    // «اقتراب انقضاء ثمانية أسابيع على غيابه» when more than eight have passed (INCIDENTS #1729).
    draft = { ...draft, body: fixSpanAlreadyPassed(draft.body, draft.title, src) };
    // «weekend event» written «حدث أسبوعي», and «niece» guessed as «ابنة أخيها» (INCIDENTS #1721).
    draft = { ...draft, title: fixGuessedNiece(fixWeekendAsWeekly(draft.title, src), src), body: fixGuessedNiece(fixWeekendAsWeekly(draft.body, src), src) };
    // «Continental Champion Jon Moxley» written «بطل AEW العالمي» (INCIDENTS #1727).
    draft = { ...draft, title: fixWrongWorldChampion(draft.title, src, WRESTLER_NAMES_MAP), body: fixWrongWorldChampion(draft.body, src, WRESTLER_NAMES_MAP) };
    // a second «قالت فلانة» with nothing after it, at the end of a paragraph (INCIDENTS #1723).
    // before the blocking check: «فلانة وفلانة تكشفان» is a plural, not a refusal (INCIDENTS #1724)
    draft = { ...draft, title: fixTwoNamesSingularVerb(draft.title, draft.body), body: dropDanglingSpeaker(draft.body) };
    // «Elijah» written «إيليا» instead of the glossary's «إلياس» (INCIDENTS #1274).
    draft = { ...draft, title: fixElijahAsIlya(draft.title, src), body: fixElijahAsIlya(draft.body, src), tags: draft.tags.map(t => fixElijahAsIlya(t, src)) };
    // «backstage at Natural Born Killers» (an event) written «في كواليس فيلم Natural Born Killers» (INCIDENTS #1267).
    draft = { ...draft, title: fixDivasChampion(fixEventCalledMovie(draft.title, src), src), body: fixDivasChampion(fixEventCalledMovie(draft.body, src), src) };
    // «former TNT Champion» written «بطل AEW السابق» (INCIDENTS #1791).
    draft = { ...draft, title: fixFormerTntChampion(draft.title, src), body: fixFormerTntChampion(draft.body, src) };
    // «Claims» written «يؤكد», and «Appears to» told as a fact in the title (INCIDENTS #1792).
    draft = { ...draft, title: keepHeadlineDoubt(draft.title, rawTitle) };
    // «World Welterweight Championship» written «بطولة العالم للوزن الخفيف» (INCIDENTS #1595).
    draft = { ...draft, title: fixWelterweightAsLightweight(draft.title, src), body: fixWelterweightAsLightweight(draft.body, src) };
    // «IWGP Heavyweight Championship» written as the retired World title (INCIDENTS #1967).
    draft = { ...draft, title: humblingIsNotModest(twoPeopleNotTeams(fixIwgpWorldTitle(draft.title, src), src), src), body: humblingIsNotModest(twoPeopleNotTeams(fixIwgpWorldTitle(draft.body, src), src), src) };
    // «multiple appearances» written «مناسبات قليلة», and «national TV» written «الشاشات الكبرى» (INCIDENTS #1976).
    draft = { ...draft, title: nationalTvNotBigScreen(multipleIsNotFew(draft.title, src), src), body: nationalTvNotBigScreen(multipleIsNotFew(draft.body, src), src) };
    // a rock festival written as a show, «casual» as «باستهتار», «first ballot» as «الدفعة الأولى» (INCIDENTS #1984).
    const plainSense = (t: string) => shouldNotIsForbidding(heatIsCrowdHate(deadPoolIsGuessing(firstBallotIsFirstNomination(casualIsNotReckless(rockFestivalIsNotAShow(t, src), src), src), src), src), src);
    draft = { ...draft, title: plainSense(draft.title), body: plainSense(draft.body) };
    // «Marigold» written «Stardom» (INCIDENTS #1978).
    draft = { title: joshiPromotionFromSource(draft.title, src), body: joshiPromotionFromSource(draft.body, src), tags: draft.tags.map(t => joshiPromotionFromSource(t, src)) };
    // a results page still growing: the last finish so far is not «الحدث الرئيسي» while the headliner is unplayed (INCIDENTS #1317).
    draft = { ...draft, body: demoteUnplayedMainEvent(draft.body, rawTitle, sourceLines) };
    // the show is still on and the source calls no match the main event; «multi-woman» is not six (INCIDENTS #1804).
    draft = { ...draft, ...demoteMainEventWhileOn(draft.title, draft.body, decodeHtmlEntities(rawTitle), src) };
    draft = { ...draft, title: fixInventedEntrantCount(draft.title, src), body: fixInventedEntrantCount(draft.body, src) };
    // «7 PM ET» written «بالتوقيت المحلي» (John Cena Classic countdown, INCIDENTS #1658).
    draft = { ...draft, title: fixEasternTimeAsLocal(draft.title, src), body: fixEasternTimeAsLocal(draft.body, src) };
    // The groups ended, not the tournament (INCIDENTS #1745).
    draft = { ...draft, title: fixGroupStageAsTournamentEnd(draft.title, src), body: fixGroupStageAsTournamentEnd(draft.body, src) };
    // «announces a tournament» written «إعلان بطولة جديدة» (INCIDENTS #1801).
    draft = { ...draft, title: fixTournamentAsNewTitle(draft.title, src), body: fixArenaColiseo(fixTournamentAsNewTitle(draft.body, src), src) };
    // «the majority of 2027» written «طوال عام 2027» (INCIDENTS #1803).
    draft = { ...draft, title: fixMostOfYearAsWhole(draft.title, src), body: fixMostOfYearAsWhole(draft.body, src) };
    // «According to PWInsider» written «تقارير صحفية», and «Given My History» written «نظرا لماضيها» (INCIDENTS #1815).
    draft = { ...draft, title: fixMyReasonInQuote(draft.title, decodeHtmlEntities(rawTitle)), body: interviewOutletNamed(nameCreditedOutlet(namePWInsider(draft.body, src), src), src) };
    // «one more edition until the new year»: this show is not the year's last (INCIDENTS #1828).
    draft = { ...draft, title: fixNotLastShowOfYear(draft.title, src), body: fixNotLastShowOfYear(draft.body, src) };
    // Fightful's own NordVPN advert at the end of its previews (INCIDENTS #1811).
    draft = { ...draft, body: dropVpnAdvert(draft.body, src) };
    // An English title with an Arabic name inside, «her ex» as an opponent, 40 in each match (INCIDENTS #1753).
    const asSource = (t: string) => fixOfferedHelp(fixCountInEachMatch(fixExAsOpponent(restoreEnglishTitle(t, src), src), src), src);
    draft = { ...draft, title: asSource(draft.title), body: asSource(draft.body) };
  }

  // The headline's date is put right from the source BEFORE the checks: «(15 ديسمبر 2026)», the UTC day, on the results of
  // 14 December refused the John Cena Classic report again and again, though the line that fixes it was further down (INCIDENTS #1671).
  draft.title = alignTitleDateToSource(draft.title, `${postUrl} ${rawTitle}`, draft.body, sourceDate);
  if (!options.manual) draft.title = datedColumnTitle(draft.title, decodeHtmlEntities(rawTitle), postUrl);
  const sourceDay = sourceShowMonthDay(`${postUrl} ${rawTitle}`);
  // the announcement's own tweet still in English under a story that already tells it (INCIDENTS #1769)
  draft = { ...draft, body: dropRepeatedEnglishQuote(draft.body, `${rawTitle}\n${plainText}`) };
  // «🏆 الفائز» put by the copy editor inside a news paragraph (INCIDENTS #1814)
  draft = { ...draft, body: dropInlineWinner(draft.body) };
  // no «🏆 الفائز» line although the match's sentence and the source both say who won (INCIDENTS #1874)
  draft = { ...draft, body: criticismNotComments(draft.body, `${rawTitle}\n${plainText}`) };
  draft = { ...draft, body: teasedByHimselfNotReports(reportedBackstage(outletPraiseNotHisWords(draft.body, plainText), plainText), `${rawTitle}\n${plainText}`) };
  draft = { ...draft, title: megalomaniacNotControlFreak(draft.title, `${rawTitle}\n${plainText}`), body: oneOfTheBestInQuote(megalomaniacNotControlFreak(draft.body, `${rawTitle}\n${plainText}`), plainText) };
  // a quote told twice, a belief told as a fact, «Global Hero» as a world champion (INCIDENTS #1891)
  draft = { ...draft, body: globalHeroNotChampion(believesNotConfirms(dropRepeatedArabicQuote(draft.body), decodeHtmlEntities(rawTitle)), plainText) };
  // «أحدث حلقة» the source never said, «أثاث مصغر» for WeeLC, «وسعيد جدا» without its speaker (INCIDENTS #1892)
  draft = { ...draft, body: thrilledNeedsSpeaker(miniatureWeaponsNotFurniture(latestEpisodeOnlyIfSaid(draft.body, plainText), plainText)) };
  // «way sooner than everyone thinks» told as a grand return (INCIDENTS #1896)
  draft = { ...draft, title: soonerThanThought(draft.title, `${rawTitle}\n${plainText}`), body: soonerThanThought(draft.body, `${rawTitle}\n${plainText}`) };
  if (isShowResultsArticle(rawTitle, plainText)) draft = { ...draft, body: womenWinnerLabel(restoreWinnerLines(sourceLines, draft.body)) };
  if (isShowResultsArticle(rawTitle, plainText)) draft = { ...draft, body: womenPromotionLabels(decodeHtmlEntities(rawTitle), draft.body) };
  if (isShowResultsArticle(rawTitle, plainText)) draft = { ...draft, body: teamInitialsWhole(draft.body, plainText, WRESTLER_NAMES_MAP) }; // «وRJ» for RJW (INCIDENTS #1957)
  draft = { ...draft, body: womanChampionMark(draft.body, womenNames()) }; // «ماغي لي (البطل)» (INCIDENTS #1933)
  // a promotion the source never gave the wrestler, a move taken told as performed, "w/" told as help, an invented «مرتين» (INCIDENTS #1925)
  {
    const src = `${rawTitle}\n${plainText}`;
    const told = (t: string) => yearsToComeNotSoon(longestReignIsRecord(plankNotStick(unlikelyNotUnsure(intimidatingNotScary(workEthicNotMorals(ministryIsReligious(noInventedTwice(withIsAccompanied(somewhatReluctant(moveTakenNotPerformed(dropUnsupportedPromotion(t, src, WRESTLER_NAMES_MAP), src), src), src), src), src), src), src), src), src), src), src);
    draft = { ...draft, title: titleChangeSaid(told(draft.title)), body: runSheetIsPlanned(reportNamed(told(draft.body), src), src) };
    // a viewing guide's headline, the weekly NXT called its tour, Sapp hidden behind «تقارير صحفية» (INCIDENTS #1950)
    draft = { ...draft, title: weeklyNxtNotTour(viewingGuideTitle(draft.title, decodeHtmlEntities(rawTitle)), src), body: digestLinesOwner(observerReporterNamed(sappNamed(weeklyNxtNotTour(draft.body, src), src), src), `${decodeHtmlEntities(rawTitle)}\n${src}`) }; // Alvarez/Meltzer hidden the same way (INCIDENTS #1960)
  }
  // «بكينا» for "I cried", «اللعب إلى جانبها» for "tag with her", a headline that hides the advice it promises (INCIDENTS #1920)
  draft = { ...draft, title: costHerMatch(draft.title, `${rawTitle}\n${plainText}`), body: costHerMatch(draft.body, `${rawTitle}\n${plainText}`) };
  draft = { ...draft, title: adviceInTitle(criedAndTagged(draft.title, `${rawTitle}\n${plainText}`), draft.body), body: criedAndTagged(draft.body, `${rawTitle}\n${plainText}`) };
  // another wrestler's surname after the right first name (INCIDENTS #2027)
  {
    const whole = `${draft.title}\n${draft.body}`, src = `${rawTitle}\n${plainText}`;
    const named = (t: string) => sameFirstNameRestored(t, whole, src, WRESTLER_NAMES_MAP);
    draft = { ...draft, title: named(draft.title), body: named(draft.body) };
  }
  // a feud only the source's own headline names (INCIDENTS #1930)
  {
    const short = dropHeadlineOnlyFeud(draft.title, draft.body, plainText);
    // a name cut from the headline is no tag either: «جاك موريس» stayed on NOAH's results (INCIDENTS #2002)
    const cutNames = short === draft.title ? "" : draft.title.replace(short, "");
    draft = { ...draft, title: short, tags: draft.tags.filter((tag) => !(tag.includes(" ") && cutNames.includes(tag) && !draft.body.includes(tag))) };
  }
  // Only the refused sentences go back to Gemini, now, instead of the story waiting for a whole new text (INCIDENTS #1945)
  {
    const fix = await repairWording(draft, REPAIRABLE_CODES, `${rawTitle}\n${plainText}`, (p) => queryGemini(p, true, 0.2, 3000));
    if (fix.repaired.length) {
      // the rewritten sentence came back with «The Miz وKit Wilson» after the glossary had already run (INCIDENTS #2042)
      const named = (t: string) => fixText(applyNamesGlossary(t));
      draft = { ...fix.article, body: named(fix.article.body), title: named(fix.article.title) };
      proofEdits.push(...fix.repaired);
      console.log(`[Watcher] 🩹 ${fix.repaired.length} refused sentence(s) rewritten: ${fix.repaired.map(r => `«${r.find.slice(0, 90)}» → «${r.replace.slice(0, 90)}»`).join(" | ")}`);
    }
  }
  draft = { ...draft, body: dropFanExcitement(handicapNotSingles(draft.body, `${rawTitle}\n${plainText}`), plainText) }; // INCIDENTS #2042, #2046
  draft = { ...draft, body: splitGluedResult(draft.body) }; // «هزم كيفن أوينز غونتر.» (INCIDENTS #1993)
  if (isShowResultsArticle(rawTitle, plainText)) draft = { ...draft, body: winnerLinesNameOnly(sentenceForBareWinner(sourceLines, restoreWinnerLines(sourceLines, titleChangeByMark(sourceLines, sentenceOffWinnerLine(draft.body))))) }; // after the copy editor and the rewritten sentences (INCIDENTS #1993)
  // again after the copy editor: it wrote «🏆 الفائز: لم يحدد (بسبب الإصابة)» once the first pass was over (INCIDENTS #1734)
  draft = { ...draft, body: noWinnerLines(draft.body) };
  const blocking = checkArticle(draft.title, draft.body, draft.tags, { now: new Date() })
    .filter(i => BLOCKING_QA_CODES.includes(i.code))
    // a one-off special on another weekday, dated by the source itself (INCIDENTS #1920)
    .filter(i => !(i.code === "show_wrong_day" && sourceDatesShow(i.excerpt || "", plainText)))
    .filter(i => !shortIsFine(i))
    // a date the source itself gives is not a made-up one, even when the body doesn't repeat it
    .filter(i => !(i.code === "title_date_not_in_body" && sourceDay && i.excerpt === `${sourceDay.d} ${AR_MONTHS[sourceDay.m]}`))
    // «Added To 1/4 WWE Raw» has no brackets, so sourceDay misses it (INCIDENTS #1943)
    .filter(i => !(i.code === "title_date_not_in_body" && sourceGivesDay(`${postUrl} ${rawTitle}`, parseInt(i.excerpt || "", 10), (i.excerpt || "").split(/\s+/).pop() || "")));
  const wordingIssues = blocking.length; // what is added below comes from comparing with the source
  // the match called «الحدث الرئيسي» is not the source's last result (WWE Raw 16 Nov, INCIDENTS #1376).
  const lastWinner = mainEventNotLastResult(draft.body, sourceLines, WRESTLER_NAMES_MAP);
  if (lastWinner) {
    blocking.push({ code: "main_event_not_last", severity: "error", field: "body", message: `آخر نزال في المصدر (الحدث الرئيسي) فاز فيه ${lastWinner}، والتقرير سمّى نزال تاني «الحدث الرئيسي» — رتّب النزالات زي المصدر وخلي آخر نزال فيه هو الحدث الرئيسي، والعنوان يتكلم عنه`, excerpt: lastWinner });
    lastPostRetryable = true;
  }
  // A champion who caused the DQ on purpose and kept the title written as «دافعت بنجاح … بالاستبعاد» (INCIDENTS #1397).
  {
    const dq = champDqLossAsDefense(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
    if (dq) { blocking.push({ code: "champ_dq_loss_as_defense", severity: "error", field: "body", message: `المصدر بيقول البطل تسبب في الاستبعاد عمدا (خسر النزال بالاستبعاد واحتفظ باللقب لأن البطولة لا تنتقل بالاستبعاد)، والخبر كتبها «دفاع ناجح»: «${dq}» — اكتب «خسر بالاستبعاد واحتفظ بالبطولة لأن اللقب لا ينتقل بالاستبعاد»`, excerpt: dq }); lastPostRetryable = true; }
  }
  // A challenger who won by DQ/count-out written as the new champion (ETU 6 Dec, INCIDENTS #1619).
  {
    const dqc = dqWinAsTitleChange(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
    if (dqc) { blocking.push({ code: "dq_win_as_title_change", severity: "error", field: "body", message: `المصدر بيقول المتحدي فاز على البطل بالاستبعاد أو العد خارج الحلبة، والبطولة لا تنتقل بالاستبعاد ولا بالعد — والخبر كتب إن فيه بطل جديد: «${dqc}» — اكتب «فاز X على حامل اللقب Y بالاستبعاد» من غير تتويج`, excerpt: dqc }); lastPostRetryable = true; }
  }
  // A match type the source never names: Falls Count Anywhere written as «نزال أسلحة مفتوحة» (INCIDENTS #1761).
  {
    const wm = weaponsMatchNotInSource(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
    if (wm) { blocking.push({ code: "match_type_not_in_source", severity: "error", field: "body", message: `الخبر سمّى نزال «أسلحة مفتوحة» والمصدر مفيهوش نزال أسلحة (Weapons Wild): «${wm}» — اكتب نوع النزال زي المصدر: Falls Count Anywhere = «نزال التثبيت في أي مكان»، Ladder = «نزال السلالم»`, excerpt: wm }); lastPostRetryable = true; }
  }
  // The same headline already published (a re-post of an old story by another site) is a duplicate whatever its age (INCIDENTS #850).
  if (!options.manual && titleAlreadyPublished(draft.title)) {
    blocking.push({ code: "same_title_published", severity: "error", field: "title", message: "نفس العنوان منشور قبل كده — الخبر مكرر", excerpt: draft.title });
  }
  // An age the source never gives is an invented number (INCIDENTS #341).
  // A wrestler the source never names but the story keeps naming is a swapped name (INCIDENTS #461).
  for (const en of wrestlerNotInSource(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`, WRESTLER_NAMES_MAP)) {
    blocking.push({ code: "name_not_in_source", severity: "error", field: "body", message: `اسم مصارع في العنوان أو المتن غير موجود في المصدر: ${en}`, excerpt: en });
  }
  // The wrestler the source is about, swapped for another one it names (Jacy Jayne written «جايد كارغيل», INCIDENTS #1366).
  for (const en of mainWrestlerMissing(`${draft.title}\n${draft.body}`, `${rawTitle}\n${isShowResultsArticle(rawTitle, plainText) ? plainText : sourceForWriter(rawTitle, plainText)}`, WRESTLER_NAMES_MAP,
    isShowResultsArticle(rawTitle, plainText) ? sourceLines : undefined,
    isListOrReviewArticle(rawTitle) ? itemHeadings(contentHtml, plainText) : undefined)) {
    blocking.push({ code: "main_wrestler_missing", severity: "error", field: "body", message: `المصدر بيتكلم عن ${en} (اسمه متكرر فيه) والخبر مفيهوش الاسم ده خالص — غالبا اتكتب اسم مصارع تاني مكانه، اكتب الاسم زي المصدر`, excerpt: en });
    lastPostRetryable = true;
  }
  // «ثلاثة نزالات» for «Two Three-Way Matches»: three-way is the kind of match, not the count (INCIDENTS #1336).
  {
    const threeWay = threeWayAsCount(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
    if (threeWay) { blocking.push({ code: "three_way_as_count", severity: "error", field: "body", message: `المصدر بيقول three-way (نزال ثلاثي، يعني ٣ مصارعين) والخبر كتبها عدد نزالات: «${threeWay}» — اكتب «نزال ثلاثي» وعدد النزالات زي المصدر`, excerpt: threeWay }); lastPostRetryable = true; }
  }
  // "def. … via time limit expiration" is a win, not a draw (INCIDENTS #1199).
  const tlDraw = timeLimitWinAsDraw(draft.body, `${rawTitle}\n${sourceLines}`);
  if (tlDraw) {
    blocking.push({ code: "time_limit_win_as_draw", severity: "error", field: "body", message: "المصدر بيقول إن النزال له فائز بعد انتهاء الوقت (def. … via time limit) — مش تعادل", excerpt: tlDraw });
    lastPostRetryable = true;
  }
  // «عرض AEW Full Gear الذي أقيم يوم 15 نوفمبر» — the tweet's UTC sign-off date, not the show's day (INCIDENTS #1317).
  {
    const tweetDay = tweetDateAsShowDate(`${draft.title}\n${draft.body}`, plainText);
    if (tweetDay) { blocking.push({ code: "tweet_date_as_show_date", severity: "error", field: "body", message: `تاريخ العرض مأخوذ من توقيع التغريدة (توقيت جرينتش) مش من يوم العرض — اكتب يوم العرض بتوقيت أمريكا زي المصدر أو شيل التاريخ: ${tweetDay}`, excerpt: tweetDay }); lastPostRetryable = true; }
  }
  // «يوم الأربعاء» while the source names only Friday (INCIDENTS #1794).
  {
    const day = weekdayNotInSource(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
    if (day) { blocking.push({ code: "weekday_not_in_source", severity: "error", field: "body", message: `اليوم ده مش مذكور في المصدر: «${day}» — اكتب اليوم اللي في المصدر بالظبط`, excerpt: day }); lastPostRetryable = true; }
  }
  const badAges = ageNotInSource(draft.body, `${rawTitle}\n${plainText}`);
  if (badAges.length) {
    blocking.push({ code: "age_not_in_source", severity: "error", field: "body", message: `سن في المتن غير موجود في المصدر: ${badAges.join("، ")}`, excerpt: badAges.join(" ") });
    lastPostRetryable = true;
  }
  // «مرشحة بارزة»، «الشاغر»، «إلغاء ارتباطاتها» with nothing in the source that says it (INCIDENTS #1138).
  const badClaims = claimNotInSource(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
  if (badClaims.length) {
    blocking.push({ code: "claim_not_in_source", severity: "error", field: "body", message: `معلومة في الخبر غير موجودة في المصدر: ${badClaims.join("، ")}`, excerpt: badClaims.join(" ") });
    lastPostRetryable = true;
  }
  // Two people's quotes one under the other with no name between them (Triple H / DeSantis, INCIDENTS #1685).
  {
    const orphan = quoteSpeakerMissing(draft.body, plainText);
    if (orphan) {
      blocking.push({ code: "quote_speaker_missing", severity: "error", field: "body", message: `اقتباسين ورا بعض لشخصين مختلفين من غير اسم صاحب التاني — اكتب «وقال فلان:» قبل كل اقتباس: ${orphan}`, excerpt: orphan });
      lastPostRetryable = true;
    }
  }
  // «أوضح المصدر» for a speaker the source names, and "not as far along as Kyle" turned round (INCIDENTS #1689).
  {
    const nameless = speakerCalledSource(draft.body, plainText);
    if (nameless) {
      blocking.push({ code: "speaker_called_source", severity: "error", field: "body", message: `صاحب الكلام اسمه موجود في المصدر — اكتب اسمه بدل «المصدر»: ${nameless}`, excerpt: nameless });
      lastPostRetryable = true;
    }
    const dropped = scheduleListDropped(draft.title, draft.body, plainText);
    if (dropped) {
      blocking.push({ code: "schedule_list_dropped", severity: "error", field: "body", message: `الخبر عن جدول عروض والمصدر فيه ${dropped.source} مواعيد والخبر ذكر ${dropped.body} بس — اكتب كل المواعيد قائمة: «- 1 يناير: عرض … في الساعة …»`, excerpt: draft.title });
      lastPostRetryable = true;
    }
    const ahead = behindWrittenAsAhead(draft.body, plainText);
    if (ahead) {
      blocking.push({ code: "behind_written_as_ahead", severity: "error", field: "body", message: `المصدر بيقول إنه لسه متأخر عن زميله (not as far along) والخبر كتب العكس — اكتب «لم يصل بعد إلى المرحلة التي وصل إليها فلان»: ${ahead}`, excerpt: ahead });
      lastPostRetryable = true;
    }
  }
  // The live event's matches written as the card of the next RAW (INCIDENTS #1816).
  {
    const onTv = liveEventCardOnTv(draft.body, rawTitle, plainText);
    if (onTv) {
      blocking.push({ code: "live_event_card_on_tv", severity: "error", field: "body", message: `النزالات دي بطاقة العرض غير المتلفز اللي الخبر عنه، مش بطاقة RAW/SmackDown — اكتبها باسم العرض نفسه: ${onTv}`, excerpt: onTv });
      lastPostRetryable = true;
    }
  }
  // Who hit whom turned round, and an older statement told as the end of this interview (INCIDENTS #1693).
  {
    const given = shotsTakenWrittenAsGiven(draft.body, plainText, WRESTLER_NAMES_MAP);
    if (given) {
      blocking.push({ code: "shots_taken_as_given", severity: "error", field: "body", message: `المصدر بيقول إنه اتضرب (takes shots from) والخبر كتب إنه هو اللي ضرب — اكتب «تلقى فلان ضربات من فلان»: ${given}`, excerpt: given });
      lastPostRetryable = true;
    }
    const closing = earlierStatementAsClosing(draft.body, plainText);
    if (closing) {
      blocking.push({ code: "earlier_statement_as_closing", severity: "error", field: "body", message: `المصدر بيقول had previously (كلام قديم) والخبر كتبه ختام للمقابلة — اكتب «وكان فلان قد قال في وقت سابق»: ${closing}`, excerpt: closing });
      lastPostRetryable = true;
    }
  }
  // «شروط صارمة» with no word of what the condition is (INCIDENTS #1694).
  {
    const vague = conditionLeftVague(draft.body, plainText);
    if (vague) {
      blocking.push({ code: "condition_left_vague", severity: "error", field: "body", message: `المصدر بيقول الشرط بالظبط (لو حد اتدخل يحصل إيه) والخبر كتبه مبهم — اكتب «إذا تدخل فلان، فسيحصل كذا»: ${vague}`, excerpt: vague });
      lastPostRetryable = true;
    }
  }
  // «وتحدت إيزي ونيكو» when they are the ones challenged (INCIDENTS #1696).
  {
    const swapped = challengerSwapped(draft.body, plainText, WRESTLER_NAMES_MAP);
    if (swapped) {
      blocking.push({ code: "challenger_swapped", severity: "error", field: "body", message: `صاحب التحدي مش مكتوب، فالجملة بتتفهم بالعكس — اكتب «فلان تحدى فلان» زي المصدر بالظبط: ${swapped}`, excerpt: swapped });
      lastPostRetryable = true;
    }
  }
  // «his Kliq This podcast» written «برنامج الكواليس الخاص به»: a podcast keeps its English name (INCIDENTS #1259).
  {
    const lost = podcastNameTranslated(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
    if (lost.length) {
      blocking.push({ code: "podcast_name_translated", severity: "error", field: "body", message: `اسم البرنامج/البودكاست اتترجم للعربي — اكتبه بالإنجليزي زي المصدر: ${lost.join("، ")}`, excerpt: lost.join(" ") });
      lastPostRetryable = true;
    }
  }
  // «documentary series titled The Toni Storm Tapes» written «بعنوان توني ستورم التقديمية» (INCIDENTS #1445).
  {
    const lost = seriesTitleTranslated(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
    if (lost.length) {
      blocking.push({ code: "series_title_translated", severity: "error", field: "body", message: `اسم السلسلة/الفيلم اتترجم للعربي — اكتبه بالإنجليزي زي المصدر: ${lost.join("، ")}`, excerpt: lost.join(" ") });
      lastPostRetryable = true;
    }
  }
  // A headline «نزال» over what the English edition of the same request calls a segment (INCIDENTS #1184).
  {
    const segMsg = titleSegmentAsMatch(draft.title, typeof (rewritten as { en_title?: unknown }).en_title === "string" ? (rewritten as { en_title: string }).en_title : null);
    if (segMsg) { blocking.push({ code: "title_segment_as_match", severity: "error", field: "title", message: segMsg, excerpt: draft.title }); lastPostRetryable = true; }
  }
  // «لا يوجد سبب للتوقيع مع MLW بسبب بند…» over a source title whose second claim starts with «They Also» — a cause the source never gave (INCIDENTS #1192).
  {
    const causeMsg = titleCauseNotInSource(draft.title, rawTitle);
    if (causeMsg) { blocking.push({ code: "title_cause_not_in_source", severity: "error", field: "title", message: causeMsg, excerpt: draft.title }); lastPostRetryable = true; }
  }
  // «Feels 'Weird'» headlined in English as «Feels 'I'm Weird'» — a quote the source never said (INCIDENTS #1214).
  {
    const enT = typeof (rewritten as { en_title?: unknown }).en_title === "string" ? (rewritten as { en_title: string }).en_title : "";
    const badQuotes = enT ? quotedTitleNotInSource(enT, `${rawTitle}\n${plainText}`) : [];
    if (badQuotes.length) { blocking.push({ code: "title_quote_not_in_source", severity: "error", field: "title", message: `اقتباس في العنوان الإنجليزي مش موجود في المصدر: ${badQuotes.join("، ")} — انقل كلام المصدر بحروفه`, excerpt: enT }); lastPostRetryable = true; }
  }
  // A results report that swaps one stable for another: Arabic «ذا 946» where the source and the English say DarkState (INCIDENTS #1228).
  if (isShowResultsArticle(rawTitle, plainText)) {
    const enB = typeof (rewritten as { en_body?: unknown }).en_body === "string" ? (rewritten as { en_body: string }).en_body : "";
    const swap = stableSwappedFromEnglish(draft.body, enB, WRESTLER_NAMES_MAP);
    if (swap) { blocking.push({ code: "stable_swapped", severity: "error", field: "body", message: `اسم فريق في التقرير العربي مختلف عن الإنجليزي: العربي ذكر ${swap.arabicOnly.join("، ")} والإنجليزي ذكر ${swap.englishOnly.join("، ")} — انقل اسم الفريق كما في المصدر`, excerpt: swap.arabicOnly.join(" ") }); lastPostRetryable = true; }
  }
  // Look-alike names/titles swapped against the paired English: «آش باي إليغانس» for M By Elegance, «بيور» for the Women's title (INCIDENTS #1451).
  {
    const enB = typeof (rewritten as { en_body?: unknown }).en_body === "string" ? (rewritten as { en_body: string }).en_body : "";
    // «the late 2010s» → «أواخر عشرينيات القرن الماضي» (the 1920s): the English decade decides (INCIDENTS #1465).
    draft = { ...draft, title: fixDecadeFromEnglish(draft.title, enB), body: fixDecadeFromEnglish(draft.body, enB) };
    const swapped = confusableSwappedFromEnglish(draft.body, enB, WRESTLER_NAMES_MAP);
    if (swapped.length) { blocking.push({ code: "stable_swapped", severity: "error", field: "body", message: `اسم في الخبر العربي مختلف عن الإنجليزي: ${swapped.join("، ")} — انقل الاسم أو اللقب كما في المصدر (آش/إم/هيذر باي إليغانس مصارعات مختلفات، و«بيور» لقب غير بطولة السيدات العالمية)`, excerpt: swapped.join(" ") }); lastPostRetryable = true; }
  }
  // Tony Khan's tweet credited to the team it talks about (INCIDENTS #1225).
  const tkPhrase = tonyKhanTweetMisattributed(`${draft.title}\n${draft.body}`, embeds.join("\n"));
  if (tkPhrase) {
    blocking.push({ code: "claim_not_in_source", severity: "error", field: "body", message: `التغريدة بتاعة توني خان والخبر نسبها لغيره: ${tkPhrase} — اكتب «أعلن توني خان»`, excerpt: tkPhrase });
    lastPostRetryable = true;
  }
  // «مصارع WWE مات كاردونا» when the source never ties him to WWE — an invented affiliation (INCIDENTS #1176).
  const badPromos = promotionLabelNotInSource(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`, WRESTLER_NAMES_MAP);
  if (badPromos.length) {
    blocking.push({ code: "promotion_not_in_source", severity: "error", field: "body", message: `المصدر مابيربطش المصارع بالاتحاد ده: ${badPromos.join("، ")} — اكتب «المصارع <الاسم>» من غير اسم اتحاد`, excerpt: badPromos.join(" ") });
    lastPostRetryable = true;
  }
  // '"WWE SmackDown" star Damian Priest' written as «… في عرض WWE SmackDown» — a brand label turned into an event (INCIDENTS #1563).
  const brandEvents = showEventFromBrandLabel(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
  if (brandEvents.length) {
    blocking.push({ code: "claim_not_in_source", severity: "error", field: "body", message: `المصدر بيذكر العرض كوصف للمصارع بس ("SmackDown star" = نجم عرض SmackDown)، والخبر كتب إن الكلام أو الحدث حصل ${brandEvents.join("، ")} — احذف العرض أو اكتب «نجم عرض SmackDown»`, excerpt: brandEvents.join(" ") });
    lastPostRetryable = true;
  }
  // «دافع بيدج وكينج وبانديدو عن ألقابهم أمام سويرف» when the source says Swerve and the New Level won the titles (INCIDENTS #1335).
  const defensePhrase = isShowResultsArticle(rawTitle, plainText) ? "" : titleChangeWrittenAsDefense(`${draft.title}\n${draft.body}`, `${rawTitle}\n${plainText}`);
  if (defensePhrase) {
    blocking.push({ code: "claim_not_in_source", severity: "error", field: "body", message: `المصدر بيقول إن اللقب اتنقل (recaptured / captured / new champions) والخبر كتبه «${defensePhrase}» كأن الأبطال احتفظوا بيه — اكتب مين انتزع اللقب من مين`, excerpt: defensePhrase });
    lastPostRetryable = true;
  }
  // «Set For First Appearance» headlined as «يظهر علنا لأول مرة» — a coming event written as done (INCIDENTS #1167).
  const doneVerb = upcomingTitleAsDone(draft.title, rawTitle);
  if (doneVerb) {
    blocking.push({ code: "upcoming_title_as_done", severity: "error", field: "title", message: `المصدر بيقول إن الحدث لسه هيحصل (set for / scheduled) والعنوان كتبه «${doneVerb}» كأنه حصل — اكتب «سيظهر» أو «يستعد لأول ظهور» أو حط الموعد`, excerpt: doneVerb });
    lastPostRetryable = true;
  }
  // «2 months ago» written as «قبل شهر»: a span the source states with another count (INCIDENTS #1111).
  const badSpans = agoSpanNotInSource(draft.body, `${rawTitle}\n${plainText}`);
  if (badSpans.length) {
    blocking.push({ code: "span_not_in_source", severity: "error", field: "body", message: `مدة زمنية في المتن غير مطابقة للمصدر: ${badSpans.join("، ")}`, excerpt: badSpans.join(" ") });
    lastPostRetryable = true;
  }
  // A results report must report results (INCIDENTS #53: a SmackDown «results» article
  // was a match card with every winner line removed).
  if (isShowResultsArticle(rawTitle, plainText) && !/الفائز|الفائزة|الفائزون|الفائزتان|الفائزان/.test(draft.body)) {
    blocking.push({ code: "results_without_winners", severity: "error", field: "body", message: "تقرير نتائج بلا أي نتيجة", excerpt: "" });
    lastPostRetryable = true;
  }
  // A results update kept the match headings but dropped the «🏆 الفائز» line of 5 of 6 matches
  // (AEW Fright Night Dynamite 28/10, INCIDENTS #956): the live updater then keeps the older version.
  if (isShowResultsArticle(rawTitle, plainText) && winnerlessMatchSections(draft.body)) {
    blocking.push({ code: "results_missing_winners", severity: "error", field: "body", message: "أغلب نزالات التقرير من غير سطر «🏆 الفائز»", excerpt: "" });
    lastPostRetryable = true;
  }
  // The copy editor was asked to add it and did not: the report waits for a new try instead of going out short (#1860).
  const stillOut = isShowResultsArticle(rawTitle, plainText) ? matchesLeftOut(plainText, draft.body) : [];
  if (stillOut.length) {
    blocking.push({ code: "missing_result", severity: "error", field: "body", message: `نزال كامل من المصدر مش مكتوب في التقرير: ${stillOut.join(" | ")}`, excerpt: stillOut.join(" | ") });
    lastPostRetryable = true;
  }
  const dropped = isShowResultsArticle(rawTitle, plainText) ? droppedMatchResults(plainText, draft.body) : [];
  if (dropped.length) {
    console.log(`[Watcher] 🔎 Report without its winners, as written:\n${draft.body.slice(0, 3000)}`); // so the cause can be read in the run's log (#1874)
    blocking.push({ code: "match_result_dropped", severity: "error", field: "body", message: `المصدر فيه نتيجة النزال ده والتقرير كتبه من غير سطر «🏆 الفائز»: ${dropped.join("، ")} — اكتب الفائز زي المصدر وبالماضي`, excerpt: dropped.join(" | ") });
    lastPostRetryable = true;
  }
  const odd = isShowResultsArticle(rawTitle, plainText) ? unbackedOrEmptyMatches(plainText, draft.body) : { unbacked: [], empty: [] };
  if (odd.unbacked.length) {
    blocking.push({ code: "invented_winner", severity: "error", field: "body", message: `فائز مش موجود في نتايج المصدر (النزال لسه ما خلصش؟): ${odd.unbacked.join("، ")}`, excerpt: odd.unbacked.join(" | ") });
    lastPostRetryable = true;
  }
  const asPin = isShowResultsArticle(rawTitle, plainText) ? submissionWrittenAsPin(plainText, draft.body) : [];
  if (asPin.length) {
    blocking.push({ code: "wrong_finish", severity: "error", field: "body", message: `النزال انتهى بالإخضاع في المصدر والتقرير كاتب تثبيت: ${asPin.join("، ")}`, excerpt: asPin.join(" | ") });
    lastPostRetryable = true;
  }
  // A live update that keeps every result but throws away the story around them — the backstage scenes,
  // the promos, how each match ended — read «واجه X Y، وانتهى النزال بفوز X» ten times over (Dynamite/Collision
  // 11 نوفمبر, 05:02 UTC, INCIDENTS #1252). It is refused and the fuller published version stays.
  if (options.keepUrl && existingFile && isShowResultsArticle(rawTitle, plainText)) {
    try {
      const oldBody = matter(fs.readFileSync(existingFile.filePath, "utf-8")).content;
      if (resultsUpdateLostNarrative(oldBody, draft.body)) {
        blocking.push({ code: "results_update_shrunk", severity: "error", field: "body", message: "التحديث شال فقرات الكواليس وتفاصيل النزالات من التقرير المنشور — اكتب التقرير كامل وزوّد الجديد", excerpt: "" });
        lastPostRetryable = true;
      }
    } catch { /* the published file is optional here */ }
  }
  if (odd.empty.length) {
    blocking.push({ code: "results_missing_winners", severity: "error", field: "body", message: `عنوان نزال من غير أي كلام تحته: ${odd.empty.join("، ")}`, excerpt: odd.empty.join(" | ") });
    lastPostRetryable = true;
  }
  const tooMany = isShowResultsArticle(rawTitle, plainText) ? extraWinners(plainText, draft.body) : 0;
  if (tooMany) {
    blocking.push({ code: "invented_winner", severity: "error", field: "body", message: `في التقرير ${tooMany} فائز زيادة عن النتايج اللي في المصدر — نزال لسه ما خلصش اتكتبله فائز`, excerpt: "" });
    lastPostRetryable = true;
  }
  // A body far longer than its source means Gemini padded a teaser with filler
  // (what happened with Wrestling Inc's RSS teasers) — never publish that.
  const proseLength = draft.body.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().length;
  if (!options.manual && plainText.length < 800 && proseLength > plainText.length * 3.5) {
    blocking.push({ code: "padded", severity: "error", field: "body", message: `المتن (${proseLength} حرف) أطول بكثير من المصدر (${plainText.length} حرف) — حشو`, excerpt: "" });
  }
  // Calling a living person dead is the worst possible error (seen: «رئيس الاتحاد
  // الراحل فينس مكمان»). Any death wording must be backed by the source.
  const sourceMentionsDeath = /\b(?:late|passed away|passing|died|dies|death|dead|RIP|R\.I\.P|memorial|funeral|tribute|in memory|obituary)\b/i.test(plainText);
  // Known deceased legends («الأسطورة الراحل إيدي غيريرو») are fine without a death word in the source.
  let deceased: string[] = [];
  try { deceased = JSON.parse(fs.readFileSync(path.join(process.cwd(), "editorial", "deceased.json"), "utf-8")).names || []; } catch {}
  const withoutKnownDeceased = deceased.reduce((text, name) =>
    text.split(`الراحل ${name}`).join(name).split(`${name} الراحل`).join(name).split(`الراحلة ${name}`).join(name), `${draft.title}\n${draft.body}`);
  if (!sourceMentionsDeath && mentionsDeath(withoutKnownDeceased)) {
    blocking.push({ code: "invented_death", severity: "error", field: "body", message: "الخبر يصف شخصاً بالراحل/المتوفى والمصدر لا يذكر أي وفاة", excerpt: "" });
  }
  // Severity must come from the source: a plain "procedure" became «عملية جراحية
  // عاجلة» (Maya World, 2026-09-26 — INCIDENTS #55). Drop invented urgency.
  if (!/\b(?:emergency|urgent(?:ly)?|immediate)\b/i.test(plainText)) {
    const dropUrgency = (t: string) => t.replace(/((?:عملية|جراحة|إجراء)(?:\s+(?:جراحية|طبية|جراحي|طبي))?)\s+(?:عاجلة|طارئة|عاجل|طارئ)(?![\u0621-\u064A])/g, "$1");
    draft = { ...draft, title: dropUrgency(draft.title), body: dropUrgency(draft.body) };
  }
  // "Shelved" is a pause, never «يلغي» (INCIDENTS #291).
  draft = { ...draft, title: dropPromotionAfterName(careerChangeNotInSource(returnDateNotAnnounced(mvpIsWholeRoster(shelvedNotCancelled(draft.title, plainText), plainText), rawTitle), `${rawTitle}\n${plainText}`), rawTitle), body: observerRadioNotReport(nameTheProgramme(gorillaNotControlRoom(leftWithNotRetained(rallyIsNotTheShow(stillScheduled(ageDecadeFromSource(addressIsNotVenue(mvpIsWholeRoster(forumIsAVenue(shelvedNotCancelled(draft.body, plainText), plainText), plainText)), plainText), plainText), plainText), plainText), plainText), plainText), plainText) };
  // «أدائه الحالي في WWE» for "his current work in AEW", and «25 ديسمبر المقبل» in December (INCIDENTS #1685).
  {
    const fix = (t: string) => nextMonthIsThisMonth(currentWorkPromotion(worldTagTitleFromSource(womensTitleFromSource(t, `${rawTitle}\n${plainText}`), `${rawTitle}\n${plainText}`), plainText), new Date());
    draft = { ...draft, title: fix(draft.title), body: fix(draft.body) };
  }
  // «بين كيني أوميغا والمنافس يوتا تسوجي» while the source marks Tsuji «(c)» (INCIDENTS #1817).
  draft = { ...draft, body: championCalledRival(draft.body, plainText, WRESTLER_NAMES_MAP) };
  // «الذي أقيم يوم 25 ديسمبر» in a story of 24 December, and «لأسباب مرضية» the source never gives (INCIDENTS #1843).
  {
    const fix = (t: string) => nicknameNotTitle(triosNotTripleThreat(healthReasonNotInSource(heldAfterPublish(t, `${rawTitle}\n${plainText}`, new Date().toISOString()), `${rawTitle}\n${plainText}`), `${rawTitle}\n${plainText}`), `${rawTitle}\n${plainText}`);
    draft = { ...draft, title: fix(draft.title), body: fix(draft.body) };
  }
  // «رأى فريق العمل» in a review that never names the site (INCIDENTS #1847).
  // …a taped show told as held on a day to come, men's pronouns for women winners, «ابنتي» for "The Queen" (INCIDENTS #1942).
  draft = { ...draft, body: womenWinnersPronouns(queenNotDaughter(tapedNotHeld(reviewCrewNamed(draft.body, `${rawTitle}\n${plainText}`), decodeHtmlEntities(rawTitle), new Date().toISOString()), plainText)) };
  // «بعد أسابيع قليلة» for "less than two weeks later" (INCIDENTS #1944).
  draft = { ...draft, title: underTwoWeeksNotFewWeeks(draft.title, plainText), body: underTwoWeeksNotFewWeeks(draft.body, plainText) };
  // «ري فيوركس» for Rey Horus, and «نزال دموي» for a Hardcore Match (GCW results, INCIDENTS #1818).
  draft = { ...draft, title: hardcoreIsNotBloody(draft.title, plainText), body: fullNameForLee(hardcoreIsNotBloody(fixTeamListFirstName(fixWinnerSurnameFromGlossary(draft.body, plainText, WRESTLER_NAMES_MAP), plainText, WRESTLER_NAMES_MAP), plainText), WRESTLER_NAMES_MAP) };
  // «برودي كينج» then «سيطر كينغ», and «يدافعون عن لقبهم» for two champions with a belt each (INCIDENTS #2038).
  draft = { ...draft, title: ownBeltsInTitle(draft.title, draft.body), body: twoLossesPlain(oneSurnameSpelling(draft.body, Object.values(WRESTLER_NAMES_MAP), draft.title), plainText) };
  // «إم إف تي (تاما تونغا وجاكوب فاتو)» for Tama & Talla Tonga, and «وجها لوجه» for "face first" (INCIDENTS #1904).
  draft = { ...draft, title: faceFirstNotFaceToFace(draft.title, plainText), body: faceFirstNotFaceToFace(teamListMemberFromSource(draft.body, plainText, WRESTLER_NAMES_MAP), plainText) };
  // «في نهائي Gran Alternativa» for the pair that won it, and «أول اسم يختاره» for "happy to have" (INCIDENTS #1905).
  draft = { ...draft, title: tournamentWonNotFinal(draft.title, rawTitle), body: happyToHaveNotFirstPick(draft.body, plainText) };
  // «مثل رومان رينز وأندرتيكر وتريبل إتش» for Shawn Michaels, «بيته» for "my company", and Phil Brooks unexplained (INCIDENTS #1909).
  draft = { ...draft, body: philBrooksIsPunk(looseQuotesToSource(likeListFromSource(draft.body, plainText, WRESTLER_NAMES_MAP), plainText)) };
  // «80 إلى 90 بالمئة» in the headline and only «أغلب» in the story, and the writer's closing line told as the guest's (INCIDENTS #1910).
  draft = { ...draft, body: experienceNotSaid(headlinePercentInBody(draft.title, draft.body, `${rawTitle}\n${plainText}`), plainText) };
  // «What Do You Wanna Talk About? with كودي رودز», and «مؤخرا» for an episode of 2024 (INCIDENTS #1912).
  draft = { ...draft, title: hostInEnglishTitle(draft.title, `${rawTitle}\n${plainText}`, WRESTLER_NAMES_MAP), body: recentlyIsDated(hostInEnglishTitle(draft.body, `${rawTitle}\n${plainText}`, WRESTLER_NAMES_MAP), plainText) };
  // «مسيرة جده القتالية» for an Air Force veteran, and «حكمة» for "the safety" (INCIDENTS #1913).
  draft = { ...draft, body: safetyNotWisdom(veteranNotFighter(draft.body, plainText), plainText) };
  // «أبرز نزالات علق عليها» for "the greatest calls of his career" (INCIDENTS #1918).
  draft = { ...draft, title: callsAreCommentary(draft.title, `${rawTitle}\n${plainText}`), body: callsAreCommentary(draft.body, `${rawTitle}\n${plainText}`) };
  // «جي بي إل & Cole Show» for "The JBL & Cole Show" (INCIDENTS #1919).
  draft = { ...draft, title: ampersandTitleInEnglish(draft.title, `${rawTitle}\n${plainText}`, WRESTLER_NAMES_MAP), body: ampersandTitleInEnglish(draft.body, `${rawTitle}\n${plainText}`, WRESTLER_NAMES_MAP) };
  // «بطل WWE كودي رودز» when the source names no WWE champion (INCIDENTS #1907).
  draft = { ...draft, title: championNotInSource(draft.title, `${rawTitle}\n${plainText}`), body: championNotInSource(draft.body, `${rawTitle}\n${plainText}`) };
  // «(الليلة الثانية)» for Week Two, and «نزال ثلاثي» for one against two (AAA results, INCIDENTS #1898).
  draft = { ...draft, title: weekNotNight(draft.title, rawTitle), body: oneOnTwoNotTripleThreat(draft.body, plainText, WRESTLER_NAMES_MAP) };
  // «باللطيف» for a mocking «cute», and «نزال فرق سباعي» for seven-on-seven (INCIDENTS #1899).
  {
    const src = `${rawTitle}\n${plainText}`;
    const fix = (t: string) => womenPluralForms(backstageAgents(separatingIsDistance(notGoingToDoAndBuildTo(sidesNotTotal(cuteIsMockery(t, src), src), src), src), src)); // the last two: INCIDENTS #1903
    draft = { ...draft, title: fix(draft.title), body: fix(draft.body) };
  }
  // «نزال الموت» for the Texas Death Match the source names (INCIDENTS #1865).
  {
    const src = `${rawTitle}\n${plainText}`;
    draft = { ...draft, title: texasDeathNamed(draft.title, src), body: texasDeathNamed(draft.body, src) };
    // «I'll be back when I'm back» is not «سيعود قريبا» (#1867)
    draft = { ...draft, title: returnSoonNotInSource(draft.title, src), body: returnSoonNotInSource(draft.body, src) };
    // a death «على الفور» the source never says (#1870)
    draft = { ...draft, title: diedInstantlyNotInSource(draft.title, src), body: diedInstantlyNotInSource(draft.body, src) };
    // a «رسالة صوتية» the source calls a recording (#1872)
    draft = { ...draft, title: voicemailNotInSource(draft.title, src), body: voicemailNotInSource(draft.body, src) };
  }
  // «نشر بانديدو صورة لكاحله» for «posted a video of his ankle» (INCIDENTS #1819).
  draft = { ...draft, body: videoNotPhoto(draft.body, plainText) };
  // «for seven decades» written «لأكثر من سبعة عقود» (INCIDENTS #1825).
  draft = { ...draft, body: fixInventedMoreThan(draft.body, plainText) };
  // «منذ 13 عاما» for «nearly 13 years», «ضربة قاضية» for a chop, «يعلق على وفاة» for a tribute, «أن يواجهن» for two men (INCIDENTS #1826).
  {
    const src = `${rawTitle}\n${plainText}`;
    draft = { ...draft, title: mournsNotComments(keepNearlyYears(draft.title, src), src), body: dropUnsourcedFalls(keepSeemsSplit(oneScrewjobFinish(twoOfThreeFalls(fixMetEachOther(chopIsNotKnockout(keepNearlyYears(draft.body, src), src), src), src), src), src), sourceLines) };
  }
  // «King of الكيج» for "King of the Cage" (INCIDENTS #2006).
  {
    const src = `${rawTitle}\n${plainText}`;
    draft = { ...draft, title: halfArabicEnglishName(draft.title, src), body: halfArabicEnglishName(draft.body, src) };
  }
  // «من بين هؤلاء المصارعين كريستيان كيج» for «One of them was not Christian Cage» (INCIDENTS #1834).
  draft = { ...draft, body: notOneOfThem(draft.body, plainText, WRESTLER_NAMES_MAP) };
  // «تجريد بروك ليسنر من اللقب» for a champion who dropped it in a match (INCIDENTS #1820).
  draft = { ...draft, title: lostNotStripped(draft.title, plainText), body: lostNotStripped(draft.body, plainText) };
  // "Walks away from Team USA" is leaving the ring, never «ينسحب من فريق» (INCIDENTS #1513).
  draft = { ...draft, title: walkedAwayNotQuit(draft.title, plainText), body: walkedAwayNotQuit(draft.body, plainText) };
  // A story about Vince Russo is never «فينس مكمان» (INCIDENTS #294).
  draft = { ...draft, title: vinceIsRusso(draft.title, plainText), body: vinceIsRusso(draft.body, plainText), tags: [...new Set(draft.tags.map(t => vinceIsRusso(t, plainText)))] };
  // «started working for the WWF in 1987» is not «بدأ مسيرته عام 1987» (INCIDENTS #906).
  draft = { ...draft, title: careerStartNotInSource(draft.title, `${rawTitle}\n${plainText}`), body: careerStartNotInSource(draft.body, `${rawTitle}\n${plainText}`) };
  if (blocking.length) {
    // These are one-off Gemini glitches: a fresh translation next run usually comes out clean.
    if (blocking.some(i => RETRYABLE_QA_CODES.includes(i.code))) lastPostRetryable = true;
    console.error(`[Watcher] 🛑 Refusing to publish post #${postId}: ${blocking.map(i => `${i.message} «${i.excerpt}»`).join(" | ")}`);
    // Only the wording is wrong (a dual, a weekday…): the edited text is kept and the copy editor is asked once to repair the
    // named mistakes, instead of a whole new text with new duals — the John Cena Classic results were written 11 times (INCIDENTS #1671).
    if (guardDuplicates && !waiting?.refused && blocking.length === wordingIssues && !blocking.some(i => /result|winner|short/.test(i.code))) {
      const text = draft.body.split("\n").filter(l => !embeds.includes(l.trim())).join("\n").trim();
      saveDraft(postUrl, draftSource, { ...asWritten, title: draft.title, body_markdown: text, tags: draft.tags }, [...checkedAgainst], waiting ? Date.parse(waiting.at) : undefined, true);
    }
    noteOutcome(postUrl, `${REFUSED} ${blocking.map(i => i.message).join("، ")}`, lastPostRetryable, true);
    return false;
  }
  // The steps above ran after the last corrections pass: «دفاع بطولة الولايات المتحدة تريك ويليامز عن لقبه» went out though
  // its correction exists. Nothing is published with a mistake the list already knows (INCIDENTS #1792).
  draft = { ...draft, title: applyCorrections(draft.title), body: applyCorrections(draft.body) };
  // A man's name with a feminine title verb («بروس بريتشارد تطالب») takes «ي» (INCIDENTS #1279).
  rewritten.title = numberWordsInTitle(resultsTitleOutcome(fixTwoNamesSingularVerb(fixTitleSubjectGender(draft.title, draft.body), draft.body), draft.body));
  // A live event / tour is never titled as the TV episode: «WWE NXT» → «WWE NXT Holiday Live Tour» (INCIDENTS #1327).
  { const live = liveEventInResults(rewritten.title, draft.body, decodeHtmlEntities(rawTitle)); rewritten.title = live.title; draft = { ...draft, body: live.body }; }
  // «أحد عروض WWE Live» for Wrestlepalooza, named only in the source's text (INCIDENTS #1862).
  rewritten.title = bigShowNotLiveEvent(rewritten.title, draft.body, decodeHtmlEntities(rawTitle), plainText);
  // «كشف الاستراتيجية القاسية…» while the story opens with «كشف ديفون دادلي» (INCIDENTS #1863).
  rewritten.title = newcomerNamed(revealerInTitle(rewritten.title, draft.body, WRESTLER_NAMES_MAP), draft.body, WRESTLER_NAMES_MAP); // newcomerNamed: INCIDENTS #2012
  // «الكشف عن المشاركة الأخيرة في…» while the story opens with who it is (INCIDENTS #1992).
  rewritten.title = finalEntrantNamed(rewritten.title, draft.body, WRESTLER_NAMES_MAP);
  // «تقرير كواليس سحب نزال…»: four nouns in a row (INCIDENTS #2003).
  rewritten.title = backstageReportTitle(rewritten.title);
  // A taped show that hasn't aired: the title never names a winner (INCIDENTS #1700).
  rewritten.title = tapingResultsTitle(rewritten.title, decodeHtmlEntities(rawTitle));
  if (!isShowResultsArticle(rawTitle, plainText)) rewritten.title = tonightInTitle(rewritten.title);
  rewritten.title = dropTimezoneFromTitle(rewritten.title);
  // A results report's title date is the show's (US) date from the source, never today's UTC date
  rewritten.title = alignTitleDateToSource(rewritten.title, `${postUrl} ${rawTitle}`, draft.body, sourceDate);
  // These date steps run after the blocking checks: a title they cut goes back to the checked one (INCIDENTS #1773)
  if (/\s(?:ال|لل)$/.test(rewritten.title)) rewritten.title = draft.title;
  finalBody = draft.body;
  // a tweet whose account went private is an empty box under the story (INCIDENTS #1926)
  finalBody = await dropGoneTweets(finalBody, `${rawTitle}\n${plainText}`, async (url) =>
    (await fetch(`https://publish.twitter.com/oembed?omit_script=1&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(8000) })).status);
  rewritten.tags = draft.tags;

  // A title another story already uses (the weekly «three things we hated and loved» came twice) gets its date, so two
  // stories never share a title or write the same page and break the build (INCIDENTS #398)
  if (!keptPermalink && newsSlugTakenByOther(generateSlug(rewritten.title), String(postId))) {
    rewritten.title = `${rewritten.title} (${duplicateTitleDateSuffix(`${postUrl} ${rawTitle}`, draft.body, iso)})`;
    console.log(`[Watcher] 🔗 Title already used by another story — date added: ${rewritten.title}`);
  }
  const slug = keptPermalink ? keptPermalink.replace(/^\/news\/|\/index\.html$/g, "") : generateSlug(rewritten.title);
  const targetFileName = keptPermalink && oldFileName ? oldFileName : `${prefix}-${slug}.md`;
  const targetFilePath = path.join(NEWS_DIR, targetFileName);

  const tagsYaml = rewritten.tags.map(t => `  - ${t}`).join("\n");
  // The source's own pictures in its text (INCIDENTS #359): shown under the story, Arabic and English, never in the
  // text itself (the social posts, the copy editor and every check read the text). One that doesn't download is left out.
  const gallery: string[] = [];
  for (const url of extractBodyImages(contentHtml, imageUrl || "")) {
    const local = await downloadAndOptimizeImage(url, GALLERY_IMAGE);
    if (local && local !== localImagePath) gallery.push(local);
  }
  if (gallery.length) console.log(`[Watcher] 🖼️ ${gallery.length} picture(s) from the source's text: ${gallery.join(", ")}`);
  // The social shield's second opinion, on the finished text (full results reports go out with
  // a fixed text, so they need none).
  // A leaks report («… Spoilers From 9/26 Taping») is a results report too: it goes out with the
  // show's name and a fixed line only, never a result — the owner's call (INCIDENTS #168).
  let socialVerdict = isShowResultsArticle(rawTitle, plainText) || isTapingSpoiler(rawTitle, rewritten.title) ? null : await judgeSocialSpoiler(rewritten.title, finalBody, rawTitle, postDateGmtForSocial).catch(() => null);
  // Something that happened on a show that just aired is held whatever the model said (INCIDENTS #114)
  // …only a real spoiler: a result, a return or a surprise (attack, betrayal, injury); a match made for a coming show,
  // a tournament's rules or an interview held normal stories for a whole day (owner 2026-12-09, INCIDENTS #1574)
  if (!isShowResultsArticle(rawTitle, plainText) && !socialVerdict?.spoils && happenedOnRecentShow(rawTitle, `${rewritten.title} ${socialOpening(finalBody)}`)
      && showSurprise(rawTitle, `${rewritten.title} ${socialOpening(finalBody)}`)) {
    socialVerdict = { spoils: true, kind: "show", age: "recent", note: "حصل جوه عرض اتذاع في آخر ٦ ساعات، فهو حرق من العرض" };
  }
  if (socialVerdict) console.log(`[Watcher] Social check: ${socialVerdict.spoils ? `🛡️ spoils (${socialVerdict.kind})` : "clean"} — ${socialVerdict.note}`);
  // Only the news people read (INCIDENTS #1483): automatic runs skip the rest — remembered as done, never tried again
  if (!options.manual && !options.keepUrl && !newsWorthPublishing(socialVerdict?.priority, rewritten.federation || "WWE", isShowResultsArticle(rawTitle, plainText))) {
    console.log(`[Watcher] ⏭️ Post #${postId} skipped: not important enough (${socialVerdict?.priority || "unrated"}, ${rewritten.federation || "WWE"}) — «${rewritten.title}»`);
    lastPostFinal = true;
    noteOutcome(postUrl, "خبر مش مهم كفاية: الموقع بينشر الأخبار المهمة بس");
    return false;
  }
  const socialYaml = socialVerdict ? `\nsocial_spoiler: ${socialVerdict.spoils}\nsocial_spoiler_kind: ${socialVerdict.kind}\nsocial_spoiler_age: ${socialVerdict.age}\nsocial_spoiler_note: ${JSON.stringify(cleanSpoilerNote(socialVerdict.note))}${socialVerdict.priority ? `\nsocial_priority: ${socialVerdict.priority}` : ""}` : "";
  let markdownContent = `---
federation: ${rewritten.federation || "WWE"}
title: ${JSON.stringify(rewritten.title)}${keptPermalink ? `\npermalink: ${JSON.stringify(keptPermalink)}` : ""}
date: ${iso}
published_at: ${publishedAt}
source_id: ${postId}
source_url: ${JSON.stringify(postUrl)}
single_match_result: ${isSingleMatch}${socialYaml}${isShowResultsArticle(rawTitle, plainText) ? `\nsource_title: ${JSON.stringify(decodeHtmlEntities(rawTitle))}\nsource_results: ${countResultLines(plainText)}` : `\nsource_headline: ${JSON.stringify(decodeHtmlEntities(rawTitle))}`}
tags:
${tagsYaml}
image: ${localImagePath}${gallery.length ? `\ngallery:\n${gallery.map(g => `  - ${g}`).join("\n")}` : ""}
layout: post-layout.njk
---
${finalBody}
`;

  // Absolute fail-safe guarantee: Never allow fake source claims to reach saved news files
  markdownContent = markdownContent
    .replace(/(?:و\s*)?(?:أفادت|افادت|أكدت|اكدت|كشفت|أوضحت|اوضحت|ذكرت|علمت)\s+مصادرنا(?:\s+الخاص[ةه])?(?:\s+(?:في|لدى|لموقع)?\s*(?:موقع\s+)?عرب\s*راسلنج)?\s+(?:بأن|بان|أن|ان)?\s*/gi, "كشفت تقارير صحفية أن ")
    .replace(/مصادرنا\s+الخاص[ةه]/gi, "التقارير الصحفية")
    .replace(/مصادرنا/gi, "التقارير الصحفية");

  // Extra safeguard: remove any prior file matching postId or postUrl before writing
  const prior = findExistingNewsFile(postId, postUrl);
  if (prior && prior.filePath !== targetFilePath && fs.existsSync(prior.filePath)) {
    try {
      fs.unlinkSync(prior.filePath);
      console.log(`[Watcher] 🗑️ Cleaned up existing duplicate file before write: ${prior.fileName}`);
    } catch (e) {}
  }

  fs.writeFileSync(targetFilePath, markdownContent, "utf-8");
  console.log(`[Watcher] Successfully published fresh news file: ${targetFilePath}`);
  if (oldFileToRemove && path.resolve(oldFileToRemove) !== path.resolve(targetFilePath) && fs.existsSync(oldFileToRemove)) {
    fs.unlinkSync(oldFileToRemove);
    console.log(`[Watcher] 🗑️ Replaced old article file: ${path.basename(oldFileToRemove)}`);
  }
  logProofEdits(targetFileName, proofEdits);

  // The English edition for the English site (INCIDENTS #354, #356): the same request wrote it first and the Arabic
  // story from it, so it is saved as written, with no request of its own. Only when it is missing or fails its checks
  // is it asked for separately. It never holds the Arabic story up; one that doesn't come out is tried again by
  // englishCatchUp on a later run.
  try {
    const enInput = {
      sourceTitle: rawTitle, sourceText: plainText, sourceUrl: postUrl, sourceId: postId,
      arabicTitle: rewritten.title, arabicBody: finalBody, federation: rewritten.federation || "WWE",
      image: localImagePath, gallery, date: new Date(iso).toISOString(), filePrefix: prefix,
    };
    if (ENGLISH_EDITION && !saveJointEnglishEdition(rewritten, enInput) && !geminiQuotaExhausted()) await writeEnglishEdition(enInput, queryGemini);
  } catch (e: any) { console.warn("[English] skipped:", e?.message || e); }

  // Optional background auto-reel generation if enabled
  if (process.env.AUTO_GENERATE_REEL === "true") {
    import("./generate-news-video.js")
      .catch(() => import("./generate-news-video.ts"))
      .then(m => m.generateNewsVideo(targetFilePath))
      .catch(err => console.warn("[Watcher] Auto-reel note:", err.message));
  }

  // Register 301 redirect if old article had a different URL
  if (!keptPermalink && oldSlug && oldSlug !== slug) {
    try {
      const redirectsPath = path.join(process.cwd(), "_redirects");
      if (fs.existsSync(redirectsPath)) {
        const oldPath = `/news/${oldSlug}/`;
        const newPath = `/news/${slug}/`;
        const redirRule = `${oldPath}* ${newPath}:splat 301!`;
        const currentRedir = fs.readFileSync(redirectsPath, "utf-8");
        if (!currentRedir.includes(oldPath)) {
          fs.appendFileSync(redirectsPath, `\n${redirRule}\n`, "utf-8");
          console.log(`[Watcher] 🔀 Added 301 redirect from old article URL to new URL: ${redirRule}`);
        }
      }
    } catch (e) {}
  }

  // Handle publish-state for this article:
  // If this is a single-match result, mark it as claimed across all social platforms
  // so social feeds remain 100% spoiler-free!
  // Otherwise, clear any old slug state so social platforms will publish fresh news.
  try {
    const stateFile = path.join(process.cwd(), "_data", "publish-state.json");
    if (!keptPermalink && fs.existsSync(stateFile)) {
      const pState = JSON.parse(fs.readFileSync(stateFile, "utf-8"));
      if (isSingleMatch) {
        const siteUrl = `https://arab-wrestling.com/news/${slug}/`;
        const itemKey = siteUrl.replace(/[^a-zA-Z0-9_-]/g, "_");
        const now = Date.now();
        for (const platform of ["telegram", "facebook", "instagram", "x"] as const) {
          if (!pState[platform]) pState[platform] = {};
          pState[platform][itemKey] = now;
        }
        fs.writeFileSync(stateFile, JSON.stringify(pState, null, 2), "utf-8");
        console.log(`[Watcher] 🛡️ Social Media Shield: Post #${postId} ("${rawTitle}") saved to site archive, and marked claimed in publish-state.json to keep social media 100% spoiler-free!`);
      } else {
        let modified = false;
        for (const platform of ["telegram", "facebook", "instagram", "x"] as const) {
          if (pState[platform]) {
            for (const k of Object.keys(pState[platform])) {
              if ((oldSlug && k.includes(oldSlug)) || (slug && k.includes(slug))) {
                delete pState[platform][k];
                modified = true;
              }
            }
          }
        }
        if (modified) {
          fs.writeFileSync(stateFile, JSON.stringify(pState, null, 2), "utf-8");
          console.log(`[Watcher] 📢 Reset publish-state so social media platforms will re-publish this post!`);
        }
      }
    }
  } catch (e) {}

  return true;
}


// Maximum allowed age (in hours) for auto-publishing articles from Fightful.
// Set to 24 hours to ensure news is never dropped or skipped if there is a gap or delay.
const MAX_AUTO_PUBLISH_AGE_HOURS = 24;

// Main check function
export async function runWatcher(options: { forceLatest?: boolean; maxCount?: number; maxPerRun?: number } = {}) {
  // Pre-execution deduplication guarantee
  deduplicateNewsFiles();
  // A story that went out with the site icon gets its source's picture (INCIDENTS #1553)
  try { await healMissingCovers(); } catch (e: any) { console.warn("[Watcher] cover repair failed:", e?.message || e); }

  const state = loadState();

  if (state.enabled === false && !options.forceLatest) {
    console.log("[Watcher] ⏸️ Watcher is currently PAUSED by admin in watcher-state.json. Skipping execution.");
    return;
  }

  // 60, not 30: a busy day has about 40 posts, and one still waiting for its next try fell out of the batch and was lost
  // before its 24 hours were over (INCIDENTS #1673)
  const batchLimit = options.maxCount || 60;
  console.log(`[Watcher] Checking for new posts at ${new Date().toLocaleTimeString()} (Batch: ${batchLimit}, Max Age: ${MAX_AUTO_PUBLISH_AGE_HOURS}h)...`);

  let posts: any[];
  try {
    posts = await fetchLatestFightfulPosts(batchLimit);
    state.feedFailures = 0;
  } catch (e: any) {
    // One run without the list is the source's hiccup. Ten in a row (about half an hour) is a real problem: the run
    // fails, so the watchdog says so, instead of looking fine while nothing is read (INCIDENTS #1713).
    state.feedFailures = (state.feedFailures || 0) + 1;
    saveState(state); // «lastChecked» stays: nothing was checked
    console.error(`[Watcher] ⏭️ No stories list from Fightful (${state.feedFailures} run(s) in a row): ${e?.message || e}`);
    if (state.feedFailures >= 10) process.exitCode = 1;
    return;
  }

  try {
    if (!Array.isArray(posts) || posts.length === 0) {
      console.log("[Watcher] No posts found.");
      return;
    }

    let processedCount = 0;

    // Process from oldest to newest among the fetched batch
    const candidatePosts = writingOrder([...posts].reverse(), (p) => p.title?.rendered, (p) => p.link);

    for (const post of candidatePosts) {
      const postId = post.id;
      const isAlreadyProcessed = state.processedIds.includes(postId);

      // An article already on the site is never re-processed automatically, even
      // if its ID is missing from processedIds (a lost state update used to make
      // the next run "update" it: new title/URL + social state reset = the same
      // story posted to Telegram/Facebook twice). Re-publishing is a manual action
      // from the admin panel (--urls). A missing ID is healed here.
      if (!options.forceLatest && findExistingNewsFile(postId, post.link)) {
        if (!isAlreadyProcessed) {
          state.processedIds.push(postId);
          saveState(state);
          console.log(`[Watcher] 🩹 Post #${postId} is already on the site but was missing from processedIds — recorded, not re-published.`);
        }
        continue;
      }
      // Done with, and nothing on the site: judged not important (or taken off it). This line was missing, so the list was
      // written but never read here and the same stories were written again on every run (INCIDENTS #1666).
      if (!options.forceLatest && isAlreadyProcessed) continue;

      // Check age: strictly skip old news in automated watcher mode
      const rawTitle = post.title?.rendered?.replace(/&#8217;/g, "'").replace(/&#8216;/g, "'").replace(/&amp;/g, "&") || `Post #${postId}`;
      const postDateGmt = post.date_gmt
        ? (post.date_gmt.endsWith("Z") ? post.date_gmt : post.date_gmt + "Z")
        : (post.date ? post.date + "Z" : "");
      const postTime = postDateGmt ? new Date(postDateGmt).getTime() : NaN;
      const ageHours = !isNaN(postTime) ? (Date.now() - postTime) / (1000 * 60 * 60) : 999;

      // In automated mode, skip old news (older than MAX_AUTO_PUBLISH_AGE_HOURS)
      if (!options.forceLatest && ageHours > MAX_AUTO_PUBLISH_AGE_HOURS) {
        console.log(`[Watcher] ⏭️ Skipping OLD post #${postId} ("${rawTitle}"): published ${ageHours.toFixed(1)}h ago (older than ${MAX_AUTO_PUBLISH_AGE_HOURS}h threshold).`);
        continue;
      }

      // Check single-match live result spoiler shield if enabled for site
      const contentHtml = post.content?.rendered || "";
      const plainText = htmlToPlainText(contentHtml);
      if (SKIP_SINGLE_MATCH_ON_SITE && isSingleMatchResultArticle(rawTitle, plainText)) {
        console.log(`[Watcher] 🛡️ Single-Match Spoiler Shield: Skipping individual match outcome #${postId} ("${rawTitle}") on site.`);
        continue;
      }

      if (isRosterReferencePage(rawTitle)) {
        console.log(`[Watcher] 📋 Roster reference page: Skipping #${postId} ("${rawTitle}") — a 100+ name list can't fit the news rewrite format.`);
        continue;
      }

      if (!options.forceLatest && runTimeUp()) {
        console.log(`[Watcher] ⏱️ ${RUN_MINUTES} minutes used — saving what is done; the remaining posts wait for the next run (INCIDENTS #1684).`);
        break;
      }
      const success = await processPost(post);
      if (success) {
        if (!state.processedIds.includes(postId)) {
          state.processedIds.push(postId);
        }
        saveState(state);
        processedCount++;


        // Pause 3.5 seconds between posts to respect API rate limits
        await new Promise(r => setTimeout(r, 3500));
      } else if (lastPostIsFinal() && !state.processedIds.includes(postId)) {
        // Judged not important: never written again. Only the other two bots recorded it, so this one wrote the same
        // unimportant stories again on every run (INCIDENTS #1663).
        state.processedIds.push(postId);
        saveState(state);
      }

      if (options.forceLatest && processedCount >= 1) {
        break;
      }

      // Safe pacing cap: never publish more than 5 posts in a single automated run.
      // If a massive backlog builds up, it will be drained safely up to 5 posts at a time.
      const MAX_POSTS_PER_AUTOMATED_RUN = 5;
      if (!options.forceLatest && processedCount >= MAX_POSTS_PER_AUTOMATED_RUN) {
        console.log(`[Watcher] 🛑 Safe pacing cap reached (${MAX_POSTS_PER_AUTOMATED_RUN} posts in this run). Remaining posts will be processed gracefully in the next cycle.`);
        break;
      }
    }

    state.lastChecked = new Date().toISOString();
    saveState(state);

    // The source corrected who a published story is about (INCIDENTS #1741)
    await checkAndUpdateRecentlyModifiedPosts(posts, state);

    // Post-execution deduplication guarantee
    deduplicateNewsFiles();
    await englishCatchUp(); // English editions an earlier run could not write (INCIDENTS #354)
    // The boxers' Arabic names the live section is waiting for (INCIDENTS #2007)
    if (!options.forceLatest && !runTimeUp() && !geminiQuotaExhausted()) {
      try { const { liveNames } = await import("./live-names"); await liveNames({ ask: (p) => queryGemini(p, true, 0.1, 1500) }); }
      catch (e: any) { console.warn("[LiveNames] skipped:", e?.message || e); }
    }
    // Every published story is read against its source once more, and its mistakes become lessons (INCIDENTS #1945)
    if (!options.forceLatest && !runTimeUp() && !geminiQuotaExhausted() && geminiDayUsed() < 0.7) {
      try { const { secondLook } = await import("./second-look"); await secondLook({ ask: (p) => queryGemini(p, true, 0.1, 4000), source: sourcePage, names: buildNamesGlossaryHint }); }
      catch (e: any) { console.warn("[SecondLook] skipped:", e?.message || e); }
    }

    console.log(`[Watcher] Check completed. New posts published: ${processedCount}`);
  } catch (e) {
    console.error("[Watcher] Error during watcher execution:", e);
  } finally {
    state.lastChecked = new Date().toISOString();
    saveState(state);
  }
}

/** The people a headline names, by their glossary spelling («Orange Cassidy», «Jay White»). */
function headlineNames(headline: string, names: Record<string, string>): string[] {
  let rest = ` ${decodeHtmlEntities(headline).replace(/[^A-Za-z0-9\u00C0-\u024F'.-]+/g, " ")} `;
  const out: string[] = [];
  for (const name of Object.keys(names).sort((a, b) => b.length - a.length)) {
    if (name.length < 4 || !/[\u0621-\u064A]/.test(names[name]) || !rest.includes(` ${name} `)) continue;
    out.push(name);
    rest = rest.split(` ${name} `).join(" | ");
  }
  return out;
}

/**
 * Did the source put another person in its headline? «Jon Moxley To Face Orange Cassidy In … Semifinals» became «Jon
 * Moxley To Face Jay White …» nine minutes after the site had published the first one (INCIDENTS #1741). A name must
 * have gone AND another come: an added name, or «Adam Page» → «Hangman Page», is only a reworded headline.
 */
export function sourceSwappedName(was: string, now: string, names: Record<string, string> = WRESTLER_NAMES_MAP): boolean {
  const words = (t: string) => new Set(decodeHtmlEntities(t).toLowerCase().split(/[^a-z0-9\u00e0-\u024f]+/));
  const [before, after] = [words(was), words(now)];
  const isNew = (name: string, other: Set<string>) => name.toLowerCase().split(/[^a-z0-9\u00e0-\u024f]+/).every(w => !w || !other.has(w));
  return headlineNames(was, names).some(n => isNew(n, after)) && headlineNames(now, names).some(n => isNew(n, before));
}

/**
 * The source corrected who the story is about after we published it: write it again from the corrected page, in place
 * (same file, same address, no second social post). A refused rewrite waits 15 minutes, three tries per correction.
 */
async function checkAndUpdateRecentlyModifiedPosts(posts: any[], state: WatcherState): Promise<void> {
  for (const post of posts) {
    const published = Date.parse(String(post.date_gmt || "").replace(/Z?$/, "Z"));
    if (!(Date.now() - published < 12 * 3600_000)) continue;
    const existing = findExistingNewsFile(post.id, post.link);
    if (!existing) continue;
    try {
      const data = matter(fs.readFileSync(existing.filePath, "utf-8")).data;
      const now = decodeHtmlEntities(post.title?.rendered || "");
      if (!data.source_headline || !now || !sourceSwappedName(String(data.source_headline), now)) continue;
      const fixes = (state.sourceFixes ||= {});
      const last = fixes[post.id]?.headline === now ? fixes[post.id] : { headline: now, tries: 0, at: 0 };
      if (last.tries >= 3 || Date.now() - last.at < 15 * 60_000 || geminiQuotaExhausted()) continue;
      fixes[post.id] = { headline: now, tries: last.tries + 1, at: Date.now() };
      saveState(state);
      console.log(`[Watcher] ✏️ The source corrected #${post.id}: «${data.source_headline}» → «${now}» — rewriting ${existing.fileName} in place.`);
      const ok = await processPost(post, new Date(data.date || data.published_at).toISOString(), false, { manual: true, keepUrl: true });
      console.log(ok ? `[Watcher] ✅ #${post.id} now follows the corrected source.` : `[Watcher] ⚠️ The rewrite of #${post.id} was refused — try ${last.tries + 1}/3.`);
    } catch (e: any) {
      console.warn(`[Watcher] Could not follow the source's correction of #${post.id}:`, e?.message || e);
    }
  }
}


// Command-line runner
async function cli() {
  const args = process.argv.slice(2);
  const isDaemon = args.includes("--daemon");
  const isForceOne = args.includes("--force-one");
  const urlsArg = args.find(a => a.startsWith("--urls="))?.split("=").slice(1).join("=") ||
                  args.find(a => a.startsWith("--url="))?.split("=").slice(1).join("=") ||
                  args.find(a => a.startsWith("--post-urls="))?.split("=").slice(1).join("=") ||
                  args.find(a => a.startsWith("--post-url="))?.split("=").slice(1).join("=");

  if (urlsArg) {
    const rawList = urlsArg.split(/[,\s]+/).map(u => u.trim()).filter(Boolean);
    console.log(`[Watcher] Processing batch of ${rawList.length} articles immediately...`);
    const state = loadState();
    let successCount = 0;
    for (let i = 0; i < rawList.length; i++) {
      const itemUrl = rawList[i];
      // The admin panel sends every source through this one workflow; the other
      // two sources are RSS-based and have their own item → post adapters.
      const host = (() => { try { return new URL(itemUrl).hostname; } catch { return ""; } })();
      if (/wrestlinginc\.com$/.test(host) || /ringsidenews\.com$/.test(host)) {
        console.log(`\n[Watcher] [${i + 1}/${rawList.length}] Routing ${host} URL: ${itemUrl}`);
        try {
          const ok = /wrestlinginc/.test(host)
            ? await (await import("./wrestlinginc-watcher")).processWrestlingIncUrl(itemUrl)
            : await (await import("./ringsidenews-watcher")).processRingsideNewsUrl(itemUrl);
          if (ok) successCount++;
        } catch (err: any) {
          console.error(`[Watcher] Error processing "${itemUrl}":`, err.message);
        }
        continue;
      }
      const cleanUrl = itemUrl.replace(/\/+$/, "");
      const slug = cleanUrl.split("/").pop();
      if (!slug) {
        console.warn(`[Watcher] Could not determine slug from URL: ${itemUrl}`);
        continue;
      }

      console.log(`\n[Watcher] [${i + 1}/${rawList.length}] Fetching article with slug: "${slug}"...`);
      try {
        const apiUrl = `https://www.fightful.com/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&_embed=1`;
        const res = await fetch(apiUrl, {
          headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" }
        });
        const posts: any = await res.json();
        if (Array.isArray(posts) && posts[0]) {
          // All posts publish immediately at current time
          const publishTime = new Date();
          console.log(`[Watcher] Publish time: ${publishTime.toISOString()} (Immediate)`);
          const ok = await processPost(posts[0], publishTime, false, { manual: true });
          if (ok) {
            successCount++;
            if (!state.processedIds.includes(posts[0].id)) {
              state.processedIds.push(posts[0].id);
              saveState(state);
            }
          }
        } else {
          console.error(`[Watcher] Post not found for slug: ${slug}`);
        }
      } catch (err: any) {
        console.error(`[Watcher] Error processing "${slug}":`, err.message);
      }

      // 2-second rate limit pause between posts
      await new Promise(r => setTimeout(r, 2000));
    }

    state.lastChecked = new Date().toISOString();
    saveState(state);
    await fetchLatestFightfulPosts(30).catch(() => {});
    console.log(`\n[Watcher] Batch complete! Successfully processed and scheduled ${successCount} articles.`);
  } else if (isDaemon) {
    console.log("[Watcher] Starting daemon mode. Checking every 5 minutes...");
    await runWatcher();
    setInterval(async () => {
      await runWatcher();
    }, 5 * 60 * 1000);
  } else if (isForceOne) {
    console.log("[Watcher] Running test with --force-one...");
    await runWatcher({ forceLatest: true, maxCount: 1 });
  } else {
    await runWatcher();
  }
}

if (require.main === module || process.argv[1]?.endsWith("fightful-watcher.ts")) {
  cli().catch(err => {
    console.error("[Watcher] Fatal error:", err);
    process.exit(1);
  });
}
