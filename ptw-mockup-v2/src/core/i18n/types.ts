/**
 * Interface languages. pt-BR is the default and the source of truth; en is a translation that
 * always falls back to pt. The app never reaches the network for text: every string is bundled here.
 */
export type Lang = "pt" | "en"
export const LANGS: readonly Lang[] = ["pt", "en"] as const
export const DEFAULT_LANG: Lang = "pt"
/**
 * O seletor de idioma só aparece quando a tradução cobre o app inteiro (SPEC 022, decisão 1): hoje ficam em
 * português a verificação visual, as mensagens das regras do servidor e a folha impressa. Desligado, o app
 * sempre abre em pt-BR, mesmo que o navegador tenha guardado outro idioma antes.
 */
export const LANGUAGE_SWITCH = false

/** BCP-47 tag for `<html lang>` and for Intl date/number formatting. */
export const LOCALE: Record<Lang, string> = { pt: "pt-BR", en: "en-US" }

/** A flat table of message key to text, for one language. */
export type Messages = Record<string, string>
/** Both languages for one set of keys (a whole app dictionary, or one area's slice). */
export type Dict = Record<Lang, Messages>
/** Values allowed in `{name}` placeholders. */
export type TParams = Record<string, string | number>

export const isLang = (v: unknown): v is Lang => v === "pt" || v === "en"
