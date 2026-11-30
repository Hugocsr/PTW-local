/**
 * A ÚNICA ponte do módulo com o resto do app (SPEC 020 §5.10). Tudo que o módulo precisa de fora
 * entra por aqui; trocar o app por baixo não toca o resto do módulo. Regra do ESLint: só este arquivo
 * pode importar de `@/` além de `ui`, `shell` e `lib`.
 */
import { useContext, useMemo } from "react"
import { useData } from "@/data/context"
import { useRegistry } from "@/registry/store"
import { FormFilesContext } from "@/components/registry/FormFill/context"
import { createClient, type VisualClient } from "./client"
import type { Transport } from "./types"

const clients = new WeakMap<Transport, VisualClient>()
export function useClient(): { client: VisualClient; transport: Transport } {
  const transport = useData().visual as Transport
  let client = clients.get(transport)
  if (!client) { client = createClient(transport); clients.set(transport, client) }
  return { client, transport }
}

/** Os arquivos do formulário em que o item está (PT real) ou nada (Testar o modelo). */
export interface HostFiles {
  /** Nulo no "Testar" do modelo: não há PT, então não há análise. */
  permitId: string | null
  attachments: { id: string; sha256: string; fileName: string; capturedAt: string }[]
  urlOf(sha256: string): string | undefined
  /** Grava a foto (blob + anexo) e devolve o anexo, ou nulo se recusada. */
  capture(itemId: string, file: File): Promise<{ id: string } | null>
}
export function useHostFiles(): HostFiles | null {
  const f = useContext(FormFilesContext)
  return useMemo(() => f && ({
    permitId: f.permitId ?? null,
    attachments: f.attachments,
    urlOf: f.urlOf,
    capture: async (itemId, file) => f.capture(itemId, "foto", file),
  }), [f])
}

export function usePersonName(): (id: string) => string {
  const { state } = useRegistry()
  return (id) => state.people.find((p) => p.id === id)?.name ?? "alguém"
}

/** Peças de formulário do editor de modelos, para o editor do item ter a mesma cara dos demais. */
export { Stepper, ToggleField, TOGGLE_ON } from "@/components/registry/common"
export { DeferredText } from "@/components/registry/DeferredText"
