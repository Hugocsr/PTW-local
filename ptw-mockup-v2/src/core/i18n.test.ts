import { describe, expect, it } from "vitest"
import { DICT, keyParityProblems, LANGS } from "@/core/i18n"
import { PTW_MESSAGE } from "@/core/ptwErrors"
import { PERMIT_STATE_LABEL, PERMIT_STATES } from "@/core/permitState"

/** Every source file as raw text, minus tests, stories, type decls and the dictionary folder itself. */
const SOURCES = import.meta.glob<string>(
  ["/src/**/*.{ts,tsx}", "!/src/**/*.test.*", "!/src/**/*.stories.*", "!/src/**/*.d.ts", "!/src/core/i18n/**"],
  { query: "?raw", import: "default", eager: true },
)

/** Static `t("key")` / `t('key')` calls; template literals (with `${}`) are checked separately. */
const CALL = /(?<![\w.$])t\(\s*(["'`])([^"'`$]+)\1/g

describe("i18n dictionary", () => {
  it("pt and en have exactly the same keys", () => {
    const { onlyPt, onlyEn } = keyParityProblems(DICT)
    expect({ onlyPt, onlyEn }).toEqual({ onlyPt: [], onlyEn: [] })
  })

  it("no translation is blank", () => {
    for (const lang of LANGS) {
      const blank = Object.entries(DICT[lang]).filter(([, v]) => v.trim() === "").map(([k]) => k)
      expect(blank, `empty values in ${lang}`).toEqual([])
    }
  })

  it("permit-state labels match the core table (pt) and exist in en", () => {
    for (const state of PERMIT_STATES) {
      expect(DICT.pt[`state.${state}`], `state.${state} pt`).toBe(PERMIT_STATE_LABEL[state])
      expect(DICT.en[`state.${state}`], `state.${state} en`).toBeTruthy()
    }
  })

  it("error titles match the core table (pt) and exist in en", () => {
    for (const code of Object.keys(PTW_MESSAGE) as (keyof typeof PTW_MESSAGE)[]) {
      expect(DICT.pt[`error.${code}`], `error.${code} pt`).toBe(PTW_MESSAGE[code])
      expect(DICT.en[`error.${code}`], `error.${code} en`).toBeTruthy()
    }
  })

  it("every key used in the source exists in both languages", () => {
    const missing: { key: string; file: string }[] = []
    for (const [file, text] of Object.entries(SOURCES)) {
      for (const m of text.matchAll(CALL)) {
        const key = m[2]
        if (!(key in DICT.pt) || !(key in DICT.en)) missing.push({ key, file })
      }
    }
    expect(missing).toEqual([])
  })
})
