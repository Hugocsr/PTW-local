/**
 * Provedor de teste e demonstração (`PTW_VISION_PROVIDER=fake`). Escolhe o cenário pelos primeiros
 * bytes da imagem: `FAKE:<cenário>`; sem marcador, `defaultScenario` (env `PTW_VISAO_FAKE_CENARIO`) ou
 * `sem_alerta`. O app reduz a foto antes de enviar (o marcador se perde), por isso o cenário padrão. Nunca sai para a rede.
 */
import { SCHEMA_VERSION, type EvaluationState, type VisualResult } from "../canonical.js"
import { ANALYSES } from "../analyses/index.js"
import { ProviderError, type AnalyzeInput, type VisionProvider } from "../port.js"

export const FAKE_SCENARIOS = ["sem_alerta", "conferir", "conferir_agua", "nova_foto", "indisponivel", "recusada", "tempo_esgotado", "resposta_invalida"] as const

export interface FakeOptions { delayMs?: number; calls?: { count: number }; defaultScenario?: string }

export function scenarioOf(image: Uint8Array, fallback = "sem_alerta"): string {
  const head = Buffer.from(image.subarray(0, 80)).toString("latin1")
  return /FAKE:([a-z_]+)/.exec(head)?.[1] ?? fallback
}

export function createFake(opts: FakeOptions = {}): VisionProvider {
  const fallback = opts.defaultScenario && (FAKE_SCENARIOS as readonly string[]).includes(opts.defaultScenario) ? opts.defaultScenario : "sem_alerta"
  const label = "Provedor de teste"
  return {
    key: "fake",
    label,
    requiresCredential: false,
    capabilities: { analyses: Object.keys(ANALYSES), mimes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 10 * 1024 * 1024, maxMegapixels: 24, timeoutMs: 5000 },
    async analyze({ image, mime, analysisKey }: AnalyzeInput) {
      if (opts.calls) opts.calls.count++
      if (!this.capabilities.mimes.includes(mime) || image.length > this.capabilities.maxBytes) throw new ProviderError("foto_recusada", "formato ou tamanho")
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs))
      const def = ANALYSES[analysisKey]
      if (!def) throw new ProviderError("foto_recusada", "análise não suportada")
      const sc = scenarioOf(image, fallback)
      if (sc === "indisponivel") throw new ProviderError("indisponivel", "simulado")
      if (sc === "recusada") throw new ProviderError("foto_recusada", "simulado")
      if (sc === "tempo_esgotado") throw new ProviderError("tempo_esgotado", "simulado")
      if (sc === "resposta_invalida") throw new ProviderError("resposta_invalida", "simulado")
      const flagged = sc === "conferir" ? ["componentes_expostos", "sinais_dano_termico"] : sc === "conferir_agua" ? ["agua_no_painel"] : []
      const result: VisualResult = {
        schemaVersion: SCHEMA_VERSION,
        requestNewPhoto: sc === "nova_foto",
        evaluations: def.checks.map((c) => {
          let state: EvaluationState = c.key === "bloqueio_visivel" ? "informativo" : "sem_alerta"
          if (flagged.includes(c.key)) state = "conferir"
          else if (sc === "nova_foto" && c.key === "componentes_expostos") state = "nao_verificavel"
          return { key: c.key, state, label: c.label, ...(state === "conferir" ? { classKey: "exposto", classLabel: def.classes.exposto! } : {}) }
        }),
        provider: { key: "fake", label, model: "fake", version: "1.0", analysisId: `fake-${Math.random().toString(16).slice(2, 10)}` },
      }
      return { result, raw: { fake: true, scenario: sc } }
    },
    async ready() { return { model: "fake", version: "1.0" } },
  }
}
