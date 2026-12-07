export const LANGUAGES = { zh: '中文', en: '英文', ja: '日文', ko: '韩文', fr: '法文', de: '德文', es: '西班牙文' } as const
export type Language = keyof typeof LANGUAGES
export type LanguagePair = { source: Language; target: Language }
export const DEFAULT_PAIR: LanguagePair = { source: 'zh', target: 'en' }
export function languagePair(raw?: LanguagePair): LanguagePair {
  return raw && raw.source in LANGUAGES && raw.target in LANGUAGES && raw.source !== raw.target ? raw : DEFAULT_PAIR
}
