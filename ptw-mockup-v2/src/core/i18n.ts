/**
 * The app's bundled translations (pt-BR is the source of truth; en is a translation with pt fallback).
 * Entry of the `i18n` subject: dictionaries live in `./i18n/*`, one file per area, each under the size
 * limit; this file merges them into one `DICT` and re-exports the pure helpers. Import only from here
 * (`@/core/i18n`), never from inside the folder. The React side (provider, `useT`) lives in shell.
 */
import type { Dict } from "./i18n/types"
import { mergeDicts } from "./i18n/translate"
import { commonDict } from "./i18n/common"
import { shellDict } from "./i18n/shell"
import { errorsDict } from "./i18n/errors"
import { workDict } from "./i18n/work"
import { registryDict } from "./i18n/registry"
import { auditDict } from "./i18n/audit"

export * from "./i18n/types"
export * from "./i18n/translate"

/** Every area's strings, merged. Add an area dictionary here when you create one. */
export const DICT: Dict = mergeDicts([
  commonDict,
  shellDict,
  errorsDict,
  workDict,
  registryDict,
  auditDict,
])
