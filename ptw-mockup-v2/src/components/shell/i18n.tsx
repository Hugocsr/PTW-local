import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { DEFAULT_LANG, DICT, LANGUAGE_SWITCH, LOCALE, isLang, translate, type Lang, type TParams } from "@/core/i18n"

/** Where the chosen language is kept, per browser. */
const STORAGE_KEY = "ptw.lang"

/** The saved language; pt-BR when none is saved or storage is unavailable (private window, blocked). */
function readLang(): Lang {
  if (!LANGUAGE_SWITCH) return DEFAULT_LANG
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLang(saved)) return saved
  } catch { /* storage blocked: use the default */ }
  return DEFAULT_LANG
}

export interface I18n {
  lang: Lang
  setLang: (lang: Lang) => void
  /** The text for a key in the current language; `{name}` placeholders filled from params. */
  t: (key: string, params?: TParams) => string
}

/** A pt-bound translator, so a component still renders without a provider (Storybook, unit tests). */
const FALLBACK: I18n = { lang: DEFAULT_LANG, setLang: () => {}, t: (key, params) => translate(DICT, DEFAULT_LANG, key, params) }
const LanguageContext = createContext<I18n>(FALLBACK)

/** Holds the current language and persists it; wrap the whole app (login included). */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readLang)
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, lang) } catch { /* storage blocked: keep it for this tab only */ }
    document.documentElement.lang = LOCALE[lang]
  }, [lang])
  const value = useMemo<I18n>(() => ({ lang, setLang, t: (key, params) => translate(DICT, lang, key, params) }), [lang])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

/** The current language, a setter and `t`. Safe without a provider (falls back to pt-BR). */
export function useT(): I18n {
  return useContext(LanguageContext)
}
