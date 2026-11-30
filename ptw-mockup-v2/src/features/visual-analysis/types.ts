/**
 * O contrato CANÔNICO da verificação visual (SPEC 020 §5.10), como o servidor o entrega. O módulo só
 * conhece esta forma: nunca o fornecedor, a URL dele, a credencial ou os campos dele.
 */
export type CheckPolicy = "info" | "confirm" | "block"
export type EvalState = "conferir" | "sem_alerta" | "nao_se_aplica" | "nao_verificavel" | "informativo"
export type FailureCode = "indisponivel" | "foto_recusada" | "tempo_esgotado" | "limite_de_uso" | "desligada" | "resposta_invalida" | "interrompida"
export type Decision = "confirmado" | "descartado"

export interface CatalogCheck { key: string; label: string; hint: string; defaultPolicy: CheckPolicy; canBlock: boolean }
export interface CatalogAnalysis { key: string; label: string; checks: CatalogCheck[] }
export interface Catalog {
  /** Há provedor no servidor E a integração está habilitada na unidade. */
  available: boolean
  provider: { key: string; label: string } | null
  unitEnabled: boolean
  limits: { maxPhotosPerItem: number; imageMaxSide: number; imageQuality: number; maxBytes: number; mimes: string[]; maxAttempts: number }
  analyses: CatalogAnalysis[]
}

export interface Evaluation { key: string; state: EvalState; label: string; classKey?: string; classLabel?: string }
export interface VisualResult {
  schemaVersion: number
  requestNewPhoto: boolean
  evaluations: Evaluation[]
  provider: { key: string; label: string; model?: string; version?: string; analysisId?: string }
}
export interface Review { evaluationKey: string; decision: Decision; note?: string; reviewedBy: string; reviewedAt: string }
export interface Analysis {
  id: string
  permitId: string
  itemId: string
  attachmentId: string
  analysisKey: string
  status: "pendente" | "concluida" | "falhou"
  error?: FailureCode
  attempt: number
  requestedAt: string
  finishedAt?: string
  result?: VisualResult
  reviews: Review[]
}

export interface IntegrationStatus {
  key: "visao"
  label: string
  provider: { key: string; label: string } | null
  situation: "desabilitada" | "sem_provedor" | "sem_credencial" | "sem_resposta" | "ativa"
  enabled: boolean
  credential: "configured" | "missing" | "none"
  lastTestAt?: string
  lastTestOk?: boolean
  usageMonth: number
  model?: string
  version?: string
}

/** O que o módulo precisa saber do item do formulário (o app passa o item inteiro; a forma é estrutural). */
export interface VisualItem {
  id: string
  label: string
  required: boolean
  kind: "verificacao_visual"
  analysis: string
  hint?: string
  min: number
  max: number
  policy: Record<string, CheckPolicy>
  allowSkip: boolean
}
/** A resposta do item (`permit_answer.value`). */
export interface VisualAnswer { t: "verificacao_visual"; files: string[]; skip?: { reason: string } }

/** Como o módulo fala com o servidor: o app entrega o transporte (cookie, CSRF, erros já tratados). */
export interface TransportRequest { method: "GET" | "HEAD" | "POST" | "PUT"; path: string; body?: unknown; file?: Blob; key?: string; as?: "json" | "none" }
export type TransportResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; error: { code: string; message: string }; status: number; down: boolean }
export interface Transport { request<T>(r: TransportRequest): Promise<TransportResult<T>> }

export type Outcome<T> = { ok: true; data: T } | { ok: false; code: string; message: string; down: boolean }
