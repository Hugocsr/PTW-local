// @ts-nocheck — cópia de ptw-mockup-v2/src/core/brand.ts; não edite (node scripts/sync-shared.mjs)
/**
 * The plant's look ("tema da planta"): product name, mark, logo, three colours and the text font, read
 * from `/tema/tema.json`. Pure: this file only checks the theme and says which CSS variables it sets.
 *
 * What a theme may NOT change: the state colours (green done, blue your turn, amber attention, red
 * stopped). They are a safety signal and stay the same in every plant. A colour that would make text
 * hard to read is refused and the default stays, with the reason in `problems`.
 */

/**
 * The product. Fixed, the same in every plant: it names the application itself, shown at the very top of the
 * sidebar above the company. It is not part of the theme and a plant cannot change it.
 */
export const PRODUCT = { name: "Permit One", mark: "P1" } as const

export interface Brand {
  /** The company (plant) display name: shown under the product at the sidebar top, and in the browser tab. */
  name: string
  /** One to three letters shown where there is no room for the logo. */
  mark: string
  /** Wide logo (symbol + name), a file under `/tema/` (svg, png, webp); shown where there is room. */
  logo: string | null
  /** Square symbol, a file under `/tema/`; takes the place of the letters. */
  symbol: string | null
  /** `brand` colore os destaques (menu, item ativo, suaves, anel); `button` (opcional) é o botão primário; ausente, usa `brand`. */
  colors: { brand: string; canvas: string; ink: string; button?: string }
  /** `file`: a font file under `/tema/` (woff2, woff, ttf); null = a font the app already has or the device's. */
  font: { family: string; file: string | null }
}

/**
 * Product default = Permit One (SGI Forces Design System v2.0): a cor do sistema é o azul da marca (#1559cc) —
 * botão primário e destaques —, fundo slate-50, texto slate-900 e a fonte do sistema (`system-ui`).
 */
export const DEFAULT_BRAND: Brand = {
  name: "PTW Local",
  mark: "PT",
  logo: null,
  symbol: null,
  colors: { brand: "#1559cc", canvas: "#f8fafc", ink: "#0f172a" },
  font: { family: "system-ui", file: null },
}

const HEX = /^#[0-9a-f]{6}$/i
const FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/
const FAMILY = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,60}$/
const WHITE = "#ffffff"

/** WCAG relative luminance of a "#rrggbb" colour. */
function luminance(hex: string): number {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}

/** WCAG contrast ratio between two "#rrggbb" colours (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Text on the brand colour: white when it reads (4.5:1), else the ink. */
export const onBrand = (b: Brand): string => (contrast(WHITE, b.colors.brand) >= 4.5 ? WHITE : b.colors.ink)

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const ext = (f: string) => f.slice(f.lastIndexOf(".") + 1).toLowerCase()

/**
 * Reads `tema.json` (keys in Portuguese: nome, sigla, logo, simbolo, cores {marca, fundo, tinta}, fonte
 * {familia, arquivo}). Every key is optional; what is absent or refused keeps the default, and each refusal is a
 * sentence in `problems` for whoever is setting the theme up.
 */
export function parseBrand(raw: unknown): { brand: Brand; problems: string[] } {
  const problems: string[] = []
  const brand: Brand = structuredClone(DEFAULT_BRAND)
  if (!isObj(raw)) return { brand, problems: raw === undefined || raw === null ? [] : ["tema.json precisa ser um objeto"] }
  const text = (key: string, max: number): string | undefined => {
    const v = raw[key]
    if (v === undefined || v === null) return undefined
    if (typeof v === "string" && v.trim().length >= 1 && v.trim().length <= max) return v.trim()
    problems.push(`${key}: texto de 1 a ${max} caracteres`)
    return undefined
  }
  brand.name = text("nome", 40) ?? brand.name
  brand.mark = text("sigla", 3) ?? brand.mark

  const image = (key: string): string | null => {
    const v = raw[key]
    if (v === undefined || v === null) return null
    if (typeof v === "string" && FILE.test(v) && ["svg", "png", "webp"].includes(ext(v))) return v
    problems.push(`${key}: nome de um arquivo svg, png ou webp na pasta do tema (sem barras)`)
    return null
  }
  brand.logo = image("logo")
  brand.symbol = image("simbolo")

  const cores = isObj(raw.cores) ? raw.cores : {}
  if (raw.cores !== undefined && !isObj(raw.cores)) problems.push("cores: precisa ser um objeto")
  const color = (key: string): string | undefined => {
    const v = cores[key]
    if (v === undefined || v === null) return undefined
    if (typeof v === "string" && HEX.test(v)) return v.toLowerCase()
    problems.push(`cores.${key}: use o formato #rrggbb`)
    return undefined
  }
  const marca = color("marca"), fundo = color("fundo"), tinta = color("tinta"), botao = color("botao")
  // The ink has to read on the canvas and on the white sheets (7:1); the canvas has to stay light.
  const ink = tinta ?? brand.colors.ink
  const canvas = fundo ?? brand.colors.canvas
  if (tinta && contrast(tinta, WHITE) < 7) problems.push("cores.tinta: clara demais para texto sobre branco (mínimo 7:1)")
  else if (fundo && contrast(ink, canvas) < 7) problems.push("cores.fundo: o texto não lê bem sobre este fundo (mínimo 7:1); use um tom claro")
  else brand.colors = { ...brand.colors, ink, canvas }
  // A cor de destaque; a planta que a define também a leva ao botão primário, a menos que `botao` substitua.
  if (marca) {
    if (Math.max(contrast(WHITE, marca), contrast(brand.colors.ink, marca)) >= 4.5) { brand.colors.brand = marca; brand.colors.button = marca }
    else problems.push("cores.marca: nem texto branco nem escuro lê bem sobre esta cor (mínimo 4,5:1)")
  }
  // Cor do botão primário (opcional); sem ela, usa a cor de destaque (o Permit One mantém o azul-marinho).
  if (botao) {
    if (Math.max(contrast(WHITE, botao), contrast(brand.colors.ink, botao)) >= 4.5) brand.colors.button = botao
    else problems.push("cores.botao: nem texto branco nem escuro lê bem sobre esta cor (mínimo 4,5:1)")
  }

  if (raw.fonte !== undefined && raw.fonte !== null) {
    const f = isObj(raw.fonte) ? raw.fonte : null
    if (!f) problems.push("fonte: precisa ser um objeto")
    else if (typeof f.familia !== "string" || !FAMILY.test(f.familia)) problems.push("fonte.familia: o nome da fonte, só letras, números, espaço e hífen")
    else if (f.arquivo !== undefined && f.arquivo !== null && !(typeof f.arquivo === "string" && FILE.test(f.arquivo) && ["woff2", "woff", "ttf"].includes(ext(f.arquivo)))) {
      problems.push("fonte.arquivo: nome de um arquivo woff2, woff ou ttf na pasta do tema (sem barras)")
    } else brand.font = { family: f.familia, file: (f.arquivo as string | null | undefined) ?? null }
  }
  return { brand, problems }
}

/** Generic font keywords are written bare; a named family is quoted. */
const GENERIC_FONTS = new Set(["system-ui", "ui-sans-serif", "ui-serif", "ui-monospace", "sans-serif", "serif"])
/** Sem fonte própria da planta (`system-ui`), vale a fonte do sistema de design: Noto Sans, embutida no app. */
const fontValue = (family: string) => (family === "system-ui" ? "'Noto Sans Variable', system-ui" : GENERIC_FONTS.has(family) ? family : `'${family}'`)

/**
 * The CSS variables a theme sets on the page root. State colours are never among them, and neither are the
 * neutrals: lines, wells and secondary text stay the slate scale of the SGI Forces Design System in every
 * plant. A theme changes the brand colour (button, active item, focus, mark), the page canvas and the ink.
 */
export function brandVars(b: Brand): Record<string, string> {
  const on = onBrand(b)
  const { brand, canvas, ink } = b.colors
  // O botão primário usa `button` (ex.: azul-marinho do Permit One); sem ele, a própria cor de destaque.
  const primaryBtn = b.colors.button ?? brand
  return {
    "--primary": primaryBtn,
    "--primary-foreground": contrast(WHITE, primaryBtn) >= 4.5 ? WHITE : ink,
    "--primary-hover": `color-mix(in srgb, ${primaryBtn} 85%, black)`,
    "--primary-soft": `color-mix(in srgb, ${brand} 9%, white)`,
    "--primary-soft-foreground": `color-mix(in srgb, ${brand} 72%, black)`,
    "--sidebar-primary": brand,
    "--sidebar-primary-foreground": on,
    "--ring": `color-mix(in srgb, ${brand} 80%, white)`,
    "--brand-mark-from": brand,
    "--brand-glow": `color-mix(in srgb, ${brand} 9%, white)`,
    "--foreground": ink,
    "--card-foreground": ink,
    "--popover-foreground": ink,
    "--surface-canvas": canvas,
    "--sidebar": WHITE,
    "--sidebar-accent": `color-mix(in srgb, ${brand} 9%, white)`,
    "--sidebar-accent-foreground": `color-mix(in srgb, ${brand} 85%, black)`,
    "--sidebar-ring": `color-mix(in srgb, ${brand} 80%, white)`,
    "--app-font": fontValue(b.font.family),
  }
}

/** The `@font-face` rule for a font file of the theme, or null when the theme brings none. */
export function brandFontFace(b: Brand, base = "/tema/"): string | null {
  if (!b.font.file) return null
  const format = { woff2: "woff2", woff: "woff", ttf: "truetype" }[ext(b.font.file)]
  return `@font-face { font-family: '${b.font.family}'; src: url('${base}${b.font.file}') format('${format}'); font-weight: 100 900; font-display: swap; }`
}

/** True when the theme is the default one: nothing is written on the page. */
export const isDefaultBrand = (b: Brand): boolean => JSON.stringify(b) === JSON.stringify(DEFAULT_BRAND)
