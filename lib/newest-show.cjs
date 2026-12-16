// «الأخير» in a page's head belongs to the program's newest show by the day it AIRED, not by the day its file was added:
// RAW 30.11 with Arabic commentary was uploaded after RAW 07.12 and took «عرض الرو الأخير» from it, and a members'
// request from 2021 was titled «عرض سماك داون الأخير 16.07.2021» (INCIDENTS #1680). A program's own list
// of shows follows the same day since 2026-12-15 (byAired); `latest` in the library collection is still the last added.
const DAY = 86_400_000;
const ARCHIVE_AFTER = 60 * DAY; // a show added this long after it aired is from the archive, never «الأخير»

const ms = (v) => { const t = v instanceof Date ? v.getTime() : Date.parse(String(v || "")); return isNaN(t) ? 0 : t; };

// «WWE RAW 14.12.2026» names its date, a special («WWE RAW John Cena Classic (2026)») its year. They aired the same day, the
// special was added later and took the program's «الأخير» — a word a yearly event's title never carries (#993) — so no page was
// «عرض الرو الأخير» that week (INCIDENTS #1695).
const isEpisode = (s) => /\d{1,2}[.\/-]\d{1,2}[.\/-]\d{4}/.test(String((s && s.title) || ""));

/** The program's newest show by event date; of two aired the same day the weekly episode, then the one added last. */
function newestShow(shows) {
  return (shows || []).reduce((best, s) => {
    if (!best) return s;
    const d = ms(s.eventDate) - ms(best.eventDate);
    if (d === 0 && isEpisode(s) !== isEpisode(best)) return isEpisode(s) ? s : best;
    return d > 0 || (d === 0 && (s.timestamp || 0) > (best.timestamp || 0)) ? s : best;
  }, null);
}

/** Newest first by the day it aired, then by when it was added: a program's shows in its library section and under its show
 *  pages. The owner uploads Arabic-commentary shows late and out of turn, and RAW 30.11 stood above RAW 07.12 (owner
 *  2026-12-15: «المشكلة فقط في الترتيب رتبهم»). The members' requests section is no program: its newest request first. */
const airedDay = (s) => Math.floor((ms(s.eventDate) || s.timestamp || 0) / DAY);
const byAired = (programName) => isRequestsSection(programName)
  ? (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
  : (a, b) => airedDay(b) - airedDay(a) || (b.timestamp || 0) - (a.timestamp || 0);

const isArchiveUpload = (s) => !!s && ms(s.eventDate) > 0 && (s.timestamp || 0) - ms(s.eventDate) > ARCHIVE_AFTER;

/** Whether the page at `url` may call itself its program's «الأخير» in the head. */
// A program whose last show aired long before the site's newest one is over or stopped (Stardom and TNA Lockdown of August,
// a season that ended): «عرض تي ان ايه لوك داون 2026 الأخير 23.08.2026» in December (INCIDENTS #1697). Measured against the
// library's own newest day, not the clock, so a rebuild of the same files gives the same page.
const STOPPED_AFTER = 45 * DAY;
const newestDay = (library) => (library || []).reduce((m, p) => Math.max(m, ms(p.newest && p.newest.eventDate)), 0);
/** Whether a program's last show is long past, measured the same way. */
const isStopped = (library, prog) => !!(prog && prog.newest && ms(prog.newest.eventDate)) && newestDay(library) - ms(prog.newest.eventDate) > STOPPED_AFTER;
const isNewestUrl = (library, url) => (library || []).some((p) => p.newest && p.newest.url === url && !isArchiveUpload(p.newest)
  && !(ms(p.newest.eventDate) && newestDay(library) - ms(p.newest.eventDate) > STOPPED_AFTER));

// «طلبات الاعضاء المميزين» is a section of requests, not a program: the head names the show by its own English title
const isRequestsSection = (name) => /^طلبات(?:\s|$)/.test(String(name || "").trim());
function headProgramName(programName, title) {
  if (!isRequestsSection(programName)) return programName;
  const own = String(title || "").replace(/\(.*?\)|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g, " ").replace(/\s+/g, " ").trim();
  return /^[A-Za-z]/.test(own) ? own : programName;
}

module.exports = { isStopped, newestShow, byAired, isArchiveUpload, isNewestUrl, isRequestsSection, headProgramName };
