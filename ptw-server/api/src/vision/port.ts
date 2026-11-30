/**
 * A PORTA (SPEC 020 §5.10). Todo provedor de análise de imagem implementa `VisionProvider`; nada de
 * HTTP, token ou nome de campo do fornecedor aparece fora do adaptador. Trocar de provedor = novo
 * arquivo em `providers/`, uma linha em `providers/index.ts` e `PTW_VISION_PROVIDER`.
 */
import type { FailureCode, VisualResult } from "./canonical.js"

export interface ProviderCapabilities {
  /** Chaves de análise que o provedor sabe fazer (ex.: `painel_eletrico`). */
  analyses: readonly string[]
  mimes: readonly string[]
  maxBytes: number
  maxMegapixels: number
  /** Tempo máximo de uma chamada. */
  timeoutMs: number
}

export interface AnalyzeInput {
  image: Uint8Array
  mime: string
  analysisKey: string
  signal?: AbortSignal
}

/** Falha já traduzida para o vocabulário canônico; `detail` é só para o log (sem segredo). */
export class ProviderError extends Error {
  constructor(readonly code: FailureCode, readonly detail = "") {
    super(code)
    this.name = "ProviderError"
  }
  /** Vale tentar de novo (rede, 5xx, tempo esgotado)? */
  get transient(): boolean { return this.code === "indisponivel" || this.code === "tempo_esgotado" }
}

export interface VisionProvider {
  /** Chave estável gravada em cada resultado (`inteliperm`, `fake`...). */
  readonly key: string
  /** Nome exibido ao usuário. */
  readonly label: string
  /** O provedor exige credencial no servidor? (O fake não.) */
  readonly requiresCredential: boolean
  readonly capabilities: ProviderCapabilities
  /** Devolve o resultado CANÔNICO ou lança `ProviderError`. Nunca devolve token. */
  analyze(input: AnalyzeInput): Promise<{ result: VisualResult; raw: unknown }>
  /** Teste de conexão. Lança `ProviderError` se não estiver pronto. */
  ready(signal?: AbortSignal): Promise<{ model?: string; version?: string }>
}
