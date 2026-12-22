import { CSI_KK_CHURCHES } from "./churches";

/**
 * A rough sound-alike key, so "Kuzhithurai", "Kulithurai" and "kuzhi thurai"
 * find the same church: no spaces or dots, zh = l, ch = s (Chothavilai, Sothavilai), th = t, c = k,
 * oo = u, ee = i, no double letters.
 */
export const soundKey = (s) =>
  (s || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/zh/g, "l")
    .replace(/ch/g, "s")
    .replace(/([tdpkbg])h/g, "$1")
    .replace(/c/g, "k")
    .replace(/oo/g, "u")
    .replace(/ee/g, "i")
    .replace(/(.)\1+/g, "$1");

const entry = (name, district) => ({
  name,
  district,
  k: soundKey(name),
  words: name.split(/[\s,–-]+/).map(soundKey).filter(Boolean),
  dk: soundKey(district),
});

export const OFFICIAL_CHURCHES = CSI_KK_CHURCHES.flatMap(([district, names]) => names.map((n) => entry(n, district)));

/** The official list plus names already used at this event that are not on it (district ""). */
export function churchCatalog(extraNames = []) {
  const known = new Set(OFFICIAL_CHURCHES.map((c) => c.k));
  const extra = [...new Set(extraNames.map((n) => (n || "").trim().replace(/\s+/g, " ")).filter(Boolean))]
    .filter((n) => !known.has(soundKey(n)))
    .map((n) => entry(n, ""));
  return [...extra, ...OFFICIAL_CHURCHES];
}

/** Best matches for what was typed: same spelling first, then sound-alike, then inside a word, then by district. */
export function searchChurches(catalog, text, max = 6) {
  const q = soundKey(text);
  if (q.length < 2) return [];
  const typed = (text || "").trim().replace(/\s+/g, " ").toLowerCase();
  const scored = [];
  for (const c of catalog) {
    let score = null;
    if (c.name.toLowerCase().startsWith(typed)) score = 0;
    else if (c.k.startsWith(q)) score = 1;
    else if (c.words.some((w) => w.startsWith(q))) score = 2;
    else if (c.k.includes(q)) score = 3;
    else if (c.dk.startsWith(q)) score = 4;
    if (score !== null) scored.push([score, c]);
  }
  scored.sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length);
  return scored.slice(0, max).map((s) => s[1]);
}
