import { useCallback, useEffect, useMemo, useState } from 'react';
import { Locale, LocalizedText } from '../types/vibe';
import { TRANSLATIONS, TranslationDictionary } from './translations';

const LOCALE_STORAGE_KEY = 'vibe_locale';

export function getInitialLocale(): Locale {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') {
      return saved;
    }
  }
  return 'fr';
}

export function useI18n() {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      document.documentElement.lang = next;
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'fr' ? 'en' : 'fr');
  }, [locale, setLocale]);

  const t: TranslationDictionary = useMemo(() => TRANSLATIONS[locale], [locale]);

  const localize = useCallback(
    (text: LocalizedText | string): string => {
      if (typeof text === 'string') return text;
      return text[locale] || text.fr || text.en;
    },
    [locale]
  );

  return { locale, setLocale, toggleLocale, t, localize };
}
