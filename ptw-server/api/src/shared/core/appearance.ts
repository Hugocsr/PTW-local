// @ts-nocheck — cópia de ptw-mockup-v2/src/core/appearance.ts; não edite (node scripts/sync-shared.mjs)
import { parseBrand, type Brand } from "./brand.ts"

export interface AppearanceRecord {
  revision: number
  brand: Brand | null
  updatedAt: string | null
  updatedBy: string | null
}

/**
 * Imagem já resolvida para um endereço local: asset empacotado ("/…", nunca "//host") ou imagem embutida
 * (`data:image/…`), usados pelo modo demonstração. Na API, o contrato só aceita nome de arquivo (SPEC 022).
 */
const LOCAL_IMAGE = /^(\/(?!\/)|data:image\/)/

/** Drops presentation-only fields (resolved URLs) without changing or repairing the edited values. */
export function editableBrand(b: Brand): Brand {
  return { name: b.name, mark: b.mark, logo: b.logo, symbol: b.symbol, colors: { ...b.colors }, font: { ...b.font } }
}

/** Converts the editor's brand to the compatible plant-file contract. */
export function brandManifest(b: Brand): Record<string, unknown> {
  return { nome: b.name, sigla: b.mark, logo: b.logo, simbolo: b.symbol,
    cores: { marca: b.colors.brand, fundo: b.colors.canvas, tinta: b.colors.ink, ...(b.colors.button ? { botao: b.colors.button } : {}) },
    fonte: { familia: b.font.family, arquivo: b.font.file } }
}

/** Rejects inaccessible colours and unsafe asset/font names using the existing theme rules. */
export function appearanceProblems(b: Brand): string[] {
  // Logo e símbolo já resolvidos a um caminho local (asset empacotado "/…" ou "data:image/…") são válidos: não são nome
  // de arquivo do tema, então não passam pela regra de nome. URLs externas (http/https) não contam como resolvidas:
  // seguem para a validação e são recusadas. Nome de arquivo (ex.: <sha>.png) segue validado como antes.
  const resolved = (f: string | null) => f !== null && LOCAL_IMAGE.test(f)
  const forCheck: Brand = { ...b, logo: resolved(b.logo) ? null : b.logo, symbol: resolved(b.symbol) ? null : b.symbol }
  return parseBrand(brandManifest(forCheck)).problems
}

/** Uploaded images have content addresses; legacy plant files retain their original directory. */
export function brandImageUrl(file: string | null): string | null {
  if (file === null) return null
  // Modo demonstração: a marca já traz a URL de um asset empacotado ("/…") ou embutido ("data:image/…"); usa como está.
  // Nunca um endereço externo (http/https ou "//host"): a política de segurança do site só aceita imagens dele.
  if (LOCAL_IMAGE.test(file)) return file
  return /^[0-9a-f]{64}\.png$/.test(file) ? `/api/v1/appearance/assets/${file}` : `/tema/${file}`
}

/**
 * Templates de identidade visual (Identidade visual): a unidade escolhe um, sem edição livre de cor.
 * "Azul" (#1559cc) é o padrão e a cor do sistema (marcado "Padrão" na faixa). Esmeralda, Índigo, Uva, Laranja e Vermelho são
 * os demais. Cada template define uma cor; dela derivam o botão primário, a suave (clarinho), o texto da suave, o
 * anel e o item ativo do menu. Uma planta ainda pode dar um botão próprio (cores.botao). Fundo slate-50 e texto slate-900 em
 * todos. Toda cor foi conferida: texto branco OU escuro lê com no mínimo 4,5:1 sobre a marca (ver `onBrand`).
 * As cores de estado de segurança (verde, azul, âmbar, vermelho) não entram no template e nunca mudam.
 */
export const BRAND_PRESETS = [
  { name: "Azul", note: "Clássico", colors: { brand: "#1559cc", canvas: "#f8fafc", ink: "#0f172a" } },
  { name: "Esmeralda", note: "Verde", colors: { brand: "#047857", canvas: "#f8fafc", ink: "#0f172a" } },
  { name: "Índigo", note: "Violeta", colors: { brand: "#4f46e5", canvas: "#f8fafc", ink: "#0f172a" } },
  { name: "Uva", note: "Vibrante", colors: { brand: "#a21caf", canvas: "#f8fafc", ink: "#0f172a" } },
  { name: "Laranja", note: "Quente", colors: { brand: "#cf4408", canvas: "#f8fafc", ink: "#0f172a" } },
  { name: "Vermelho", note: "Alerta", colors: { brand: "#d81e1e", canvas: "#f8fafc", ink: "#0f172a" } },
] as const
