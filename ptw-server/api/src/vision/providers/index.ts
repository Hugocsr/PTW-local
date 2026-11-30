/**
 * Mapa de adaptadores. Para um provedor novo: crie `providers/<nome>.ts` (rode a suíte de conformidade
 * em `test/vision-conformance.ts`), acrescente UMA linha em `ADAPTERS` e use `PTW_VISION_PROVIDER=<nome>`.
 */
import type { VisionConfig } from "../../config.js"
import type { VisionProvider } from "../port.js"
import { createFake } from "./fake.js"
import { createInteliperm } from "./inteliperm.js"

type Factory = (cfg: VisionConfig) => VisionProvider

export const ADAPTERS: Readonly<Record<string, Factory>> = {
  inteliperm: (cfg) => {
    if (!cfg.url) throw new Error("Configuração: PTW_VISAO_URL é obrigatório com PTW_VISION_PROVIDER=inteliperm")
    return createInteliperm({ baseUrl: cfg.url, token: cfg.token, timeoutMs: cfg.timeoutMs })
  },
  fake: (cfg) => createFake(cfg.fakeScenario ? { defaultScenario: cfg.fakeScenario } : {}),
}

export function createProvider(cfg: VisionConfig): VisionProvider | null {
  if (cfg.provider === "none") return null
  const make = ADAPTERS[cfg.provider]
  if (!make) throw new Error(`Configuração: PTW_VISION_PROVIDER desconhecido (${cfg.provider}); válidos: none, ${Object.keys(ADAPTERS).join(", ")}`)
  return make(cfg)
}
