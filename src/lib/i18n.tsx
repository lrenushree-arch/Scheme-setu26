import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type TranslationDict, type TranslationKey } from './translations/en';
import { hi } from './translations/hi';
import { mr } from './translations/mr';
import { kn } from './translations/kn';

export type Language = 'en' | 'hi' | 'mr' | 'kn';

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: Language;
  nativeLabel: string;
  englishLabel: string;
}> = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada' },
];

const STORAGE_KEY = 'schemesetu_lang';

const DICTS: Record<Language, TranslationDict> = {
  en,
  hi,
  mr,
  kn,
};

const ERROR_KEY_BY_ENGLISH: Record<string, TranslationKey> = {
  [en.errIncomeNegative]: 'errIncomeNegative',
  [en.errIncomeInvalid]: 'errIncomeInvalid',
  [en.errAgeInvalid]: 'errAgeInvalid',
  [en.errEmailInvalid]: 'errEmailInvalid',
  [en.errPasswordShort]: 'errPasswordShort',
  [en.errPasswordMismatch]: 'errPasswordMismatch',
  [en.errFullName]: 'errFullName',
  [en.errGenderRequired]: 'errGenderRequired',
  [en.errCategoryRequired]: 'errCategoryRequired',
  [en.errEducationRequired]: 'errEducationRequired',
  [en.errOccupationRequired]: 'errOccupationRequired',
  [en.errPasswordRequired]: 'errPasswordRequired',
  [en.errCodeRequired]: 'errCodeRequired',
  [en.errCompleteBackground]: 'errCompleteBackground',
  [en.errLoginFailed]: 'errLoginFailed',
  [en.errGeneric]: 'errGeneric',
};

function loadInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi' || saved === 'mr' || saved === 'kn') {
      return saved;
    }
  } catch {
    // Ignore storage read issues
  }
  return 'en';
}

interface I18nContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tOption: (value: string) => string;
  tError: (message: string | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => loadInitialLanguage());

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage write issues
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const dict = DICTS[lang] ?? en;

    const t = (key: TranslationKey, vars?: Record<string, string | number>) => {
      let text = dict[key] ?? en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replaceAll(`{${k}}`, String(v));
        }
      }
      return text;
    };

    const tOption = (val: string) => dict.options[val] ?? en.options[val] ?? val;

    const tError = (message: string | undefined) => {
      if (!message) return '';
      const mappedKey = ERROR_KEY_BY_ENGLISH[message];
      return mappedKey ? t(mappedKey) : message;
    };

    return { lang, setLang, t, tOption, tError };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
