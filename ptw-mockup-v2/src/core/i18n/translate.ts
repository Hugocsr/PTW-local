import { DEFAULT_LANG, type Dict, type Lang, type Messages, type TParams } from "./types"

/** Combine area dictionaries into one, per language. */
export function mergeDicts(parts: Dict[]): Dict {
  const out: Dict = { pt: {}, en: {} }
  for (const part of parts) {
    Object.assign(out.pt, part.pt)
    Object.assign(out.en, part.en)
  }
  return out
}

/**
 * The text for a key in a language. en falls back to pt, then to the key itself, so a missing
 * translation never throws and never shows blank. `{name}` placeholders are filled from params.
 */
export function translate(dict: Dict, lang: Lang, key: string, params?: TParams): string {
  const table: Messages = dict[lang] ?? dict[DEFAULT_LANG]
  let text = table[key] ?? dict[DEFAULT_LANG][key] ?? key
  if (params) for (const name in params) text = text.split(`{${name}}`).join(String(params[name]))
  return text
}

/** Keys present in one language but missing from the other (both directions). For the parity test. */
export function keyParityProblems(dict: Dict): { onlyPt: string[]; onlyEn: string[] } {
  const pt = new Set(Object.keys(dict.pt))
  const en = new Set(Object.keys(dict.en))
  return {
    onlyPt: [...pt].filter((k) => !en.has(k)).sort(),
    onlyEn: [...en].filter((k) => !pt.has(k)).sort(),
  }
}
