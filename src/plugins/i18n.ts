import { createI18n } from 'vue-i18n'
import en from '@/locales/en'
import es from '@/locales/es'

export type LocaleCode = 'es' | 'en'

export interface LocaleOption {
  code: LocaleCode
  label: string
  shortLabel: string
}

export const LOCALE_STORAGE_KEY = 'app-locale'

export const SUPPORTED_LOCALES: LocaleOption[] = [
  { code: 'es', label: 'Español', shortLabel: 'ES' },
  { code: 'en', label: 'English', shortLabel: 'EN' },
]

export function getInitialLocale (): LocaleCode {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    if (saved === 'es' || saved === 'en') {
      return saved
    }
  }
  return 'es'
}

export default createI18n({
  legacy: false,
  locale: getInitialLocale(),
  fallbackLocale: 'es',
  messages: {
    es,
    en,
  },
})
