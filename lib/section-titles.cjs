// The Arabic name of a library section that gathers one-off shows, so its name cannot come from their headlines
// (INCIDENTS #883, #2032). Every «<federation> Special Events» section gets «عروض … الخاصة» by itself.
const FED_AR = {
  AEW: "ايه اي دبليو", WWE: "دبليو دبليو اي", NJPW: "ان جيه بي دبليو", TNA: "تي ان ايه", ROH: "ار او اتش", CMLL: "سي ام ال ال",
  AAA: "ايه ايه ايه", MLW: "ام ال دبليو", MLP: "ام ال بي", GCW: "جي سي دبليو", NWA: "ان دبليو ايه", AJPW: "ايه جي بي دبليو", UFC: "يو اف سي",
};
const FIXED = {
  "cmll-ppv": "عروض سي ام ال ال الكبرى",
  // both were «عروض ام ال بي»
  "mlp-mayhem": "عروض ام ال بي مايهم",
  "mlp-special": "عروض ام ال بي الخاصة",
};
function sectionTitle(slug, name) {
  if (FIXED[slug]) return FIXED[slug];
  const m = /^([A-Z]{3,4})\s+Special\s+Events?$/i.exec(String(name || "").trim());
  const ar = m && FED_AR[m[1].toUpperCase()];
  return ar ? `عروض ${ar} الخاصة` : "";
}
module.exports = { sectionTitle };
