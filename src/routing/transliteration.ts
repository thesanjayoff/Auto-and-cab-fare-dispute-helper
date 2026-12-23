import type { PlaceEntry } from './places';

/**
 * Lightweight Tamil-to-Latin transliteration for offline search matching.
 * Supports Tamil vowels, vowel signs, and common consonants used in place names.
 */
const TAMIL_MAP: Record<string, string> = {
  அ: 'a', ஆ: 'aa', இ: 'i', ஈ: 'ii', உ: 'u', ஊ: 'uu', எ: 'e', ஏ: 'ee', ஐ: 'ai', ஒ: 'o', ஓ: 'oo', ஔ: 'au',
  க: 'k', ங: 'ng', ச: 's', ஞ: 'nj', ட: 't', ண: 'n', த: 'th', ந: 'n', ப: 'p', ம: 'm',
  ய: 'y', ர: 'r', ல: 'l', வ: 'v', ழ: 'zh', ள: 'l', ற: 'r', ன: 'n', ஜ: 'j', ஷ: 'sh', ஸ: 's', ஹ: 'h',
  'ா': 'a', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo', 'ெ': 'e', 'ே': 'ee', 'ை': 'ai', 'ொ': 'o', 'ோ': 'oo', 'ௌ': 'au',
  '்': '', 'ஃ': 'h',
};

export function transliterateTamil(input: string): string {
  let out = '';
  for (const ch of input) {
    out += TAMIL_MAP[ch] ?? ch;
  }
  return out
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeQuery(q: string): string {
  const trimmed = q.trim().toLowerCase();
  const hasTamil = /[\u0B80-\u0BFF]/.test(trimmed);
  return hasTamil ? transliterateTamil(trimmed) : trimmed.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function searchPlaces(places: PlaceEntry[], query: string, limit = 8): PlaceEntry[] {
  const qRaw = query.trim().toLowerCase();
  if (!qRaw) return places.slice(0, limit);
  const qNorm = normalizeQuery(qRaw);

  const scored = places
    .map((p) => {
      const en = p.nameEn.toLowerCase();
      const ta = p.nameTa.toLowerCase();
      const taTrans = transliterateTamil(p.nameTa);
      const area = p.areaEn.toLowerCase();
      const aliases = p.aliases.map((a) => normalizeQuery(a));

      let score = 0;
      if (en.includes(qRaw) || ta.includes(qRaw)) score += 100;
      if (en.startsWith(qRaw) || ta.startsWith(qRaw)) score += 40;
      if (qNorm && (en.includes(qNorm) || taTrans.includes(qNorm))) score += 70;
      if (qNorm && area.includes(qNorm)) score += 35;
      if (aliases.some((a) => a.includes(qRaw) || (qNorm && a.includes(qNorm)))) score += 60;
      if (p.aliases.some((a) => a.toLowerCase().includes(qRaw))) score += 60;

      return { place: p, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.place);
}
