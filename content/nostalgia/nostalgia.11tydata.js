// An old weekly show carries its air date in its title («WWE RAW 09.12.2013»). The panel's date box starts on today, and one
// was saved with the day it was uploaded: the page said «بتاريخ 17 سبتمبر 2026» (INCIDENTS #1712). The title's date wins.
module.exports = {
  eleventyComputed: {
    event_date: (data) => {
      const t = String(data.title || "").match(/\b(\d{2})\.(\d{2})\.((?:19|20)\d{2})\b/);
      if (!t) return data.event_date;
      const iso = `${t[3]}-${t[2]}-${t[1]}`;
      const own = data.event_date instanceof Date ? data.event_date.toISOString().slice(0, 10) : String(data.event_date || "").slice(0, 10);
      return own === iso ? data.event_date : new Date(`${iso}T00:00:00.000Z`);
    },
  },
};
