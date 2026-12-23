import en from './en.json';
import ta from './ta.json';

export type Locale = 'en' | 'ta';
export type TranslationKey = keyof typeof en;

const bundles: Record<Locale, Record<string, string>> = {
  en,
  ta,
};

export function t(
  locale: Locale,
  key: TranslationKey | string,
  params?: Record<string, string | number>
): string {
  const raw = bundles[locale]?.[key] ?? bundles.en[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{\{(\w+)\}\}/g, (_, k: string) =>
    params[k] !== undefined ? String(params[k]) : ''
  );
}

/**
 * Neutral-language guard: flags accusatory English and Tamil terms so the UI
 * stays respectful and never accuses anyone of wrongdoing.
 */
export const BANNED_ACCUSATORY_TERMS = [
  'overcharged',
  'overcharging',
  'cheating',
  'cheater',
  'fraud',
  'scam',
  'scammer',
  'loot',
  'extortion',
  'ripoff',
  'rip-off',
  'மோசடி',
  'ஏமாற்று',
  'கொள்ளை',
  'திருட்டு',
];

export function findAccusatoryTerms(text: string): string[] {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const term of BANNED_ACCUSATORY_TERMS) {
    if (lower.includes(term.toLowerCase())) {
      hits.push(term);
    }
  }
  return hits;
}
