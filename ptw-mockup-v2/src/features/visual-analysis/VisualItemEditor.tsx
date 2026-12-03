/**
 * As opções do item "Verificação visual" no editor de modelos: instrução, fotos mínimas e máximas, seguir
 * sem análise e, em "Ajustes avançados" (fechado), o que cada verificação significa neste modelo.
 * Rótulos e padrões vêm do catálogo do servidor: uma análise nova aparece aqui sem mudar o app.
 */
import { useEffect } from "react"
import { InfoIcon } from "lucide-react"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { TONE_BLOCK } from "@/components/shell/Status"
import { DeferredText, Stepper, ToggleField, TOGGLE_ON, useClient } from "./host"
import { useCatalog } from "./store"
import type { CheckPolicy, VisualItem } from "./types"

const POLICY_TEXT: Record<CheckPolicy, string> = { info: "Só informar", confirm: "Exigir conferência", block: "Impedir se confirmado" }

export function VisualItemEditor({ item, onChange }: { item: VisualItem; onChange: (i: VisualItem) => void }) {
  const { client } = useClient()
  const catalog = useCatalog(client)
  const analysis = catalog?.analyses.find((a) => a.key === item.analysis)
  const id = (s: string) => `${item.id}-${s}`

  // Dá ao item a política padrão de cada verificação do catálogo (o banco trata a que falta como "exigir conferência").
  useEffect(() => {
    const missing = analysis?.checks.filter((c) => item.policy[c.key] === undefined) ?? []
    if (!analysis || missing.length === 0) return
    onChange({ ...item, policy: { ...Object.fromEntries(missing.map((c) => [c.key, c.defaultPolicy])), ...item.policy } })
  }, [analysis, item, onChange])

  return (
    <>
      {catalog && !catalog.provider && (
        <p className={cn("flex items-start gap-2 rounded-md border px-3 py-2 type-body", TONE_BLOCK.attention)} role="status"><InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />A análise visual não está configurada no servidor. O modelo pode ser desenhado, mas a versão só ativa depois que o servidor oferecer a análise.</p>
      )}
      {catalog?.provider && !catalog.unitEnabled && (
        <p className={cn("flex items-start gap-2 rounded-md border px-3 py-2 type-body", TONE_BLOCK.attention)} role="status"><InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />A análise visual está desabilitada nesta unidade. Habilite em Configuração › Integrações antes de ativar a versão.</p>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="type-field" id={id("an")}>Tipo de análise</span>
        {catalog && catalog.analyses.length > 1 ? (
          <ToggleGroup type="single" variant="outline" spacing={0} value={item.analysis} aria-labelledby={id("an")} className="w-full sm:w-fit"
            onValueChange={(v) => v && onChange({ ...item, analysis: v, policy: {} })}>
            {catalog.analyses.map((a) => <ToggleGroupItem key={a.key} value={a.key} className={cn("h-auto min-h-11 flex-1 basis-0 self-stretch px-2 py-1.5 text-center leading-tight whitespace-normal sm:flex-auto sm:basis-auto sm:px-4 sm:whitespace-nowrap md:min-h-9", TOGGLE_ON)}>{a.label}</ToggleGroupItem>)}
          </ToggleGroup>
        ) : <p className="type-body" aria-labelledby={id("an")}>{analysis?.label ?? item.analysis}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id("hint")}>Instrução para quem fotografa</Label>
        <DeferredText id={id("hint")} value={item.hint ?? ""} maxLength={160} onCommit={(hint) => onChange({ ...item, ...(hint.trim() ? { hint } : { hint: undefined }) })}
          placeholder="Fotografe o painel inteiro, de frente, com boa luz." className="min-h-11 md:min-h-9" />
      </div>
      <Stepper label="Fotos no mínimo" value={item.min} min={1} max={item.max} onChange={(n) => onChange({ ...item, min: n })} />
      <Stepper label="Fotos no máximo" value={item.max} min={item.min} max={5} onChange={(n) => onChange({ ...item, max: n })} />
      <ToggleField label="Permitir seguir sem análise se o serviço falhar" checked={item.allowSkip} onChange={(v) => onChange({ ...item, allowSkip: v })} />
      {analysis && (
        <details className="group rounded-md border border-border/60">
          <summary className="min-h-11 cursor-pointer list-none px-3 py-2 type-field text-foreground focus-ring md:min-h-9">Ajustes avançados: o que fazer com cada verificação</summary>
          <div className="flex flex-col gap-3 border-t border-border/60 px-3 py-3">
            <p className="type-meta">Quando a análise aponta um ponto para conferir, uma pessoa sempre decide. “Impedir” só vale se a pessoa confirmar o ponto.</p>
            {analysis.checks.map((c) => (
              <div key={c.key} className="flex flex-col gap-1.5">
                <span className="type-field" id={id(`p-${c.key}`)}>{c.label}</span>
                <ToggleGroup type="single" variant="outline" spacing={0} value={item.policy[c.key] ?? c.defaultPolicy} aria-labelledby={id(`p-${c.key}`)} className="w-full flex-wrap sm:w-fit"
                  onValueChange={(v) => v && onChange({ ...item, policy: { ...item.policy, [c.key]: v as CheckPolicy } })}>
                  {/* Rótulos longos: abaixo de sm, colunas iguais com o texto quebrando dentro do botão (mesma altura);
                      de sm para cima, cada botão do tamanho do seu texto. Com flex-1 + w-fit o texto passava do botão e se sobrepunha. */}
                  {(["info", "confirm", "block"] as const).filter((p) => p !== "block" || c.canBlock).map((p) => (
                    <ToggleGroupItem key={p} value={p} className={cn("h-auto min-h-11 flex-1 basis-0 self-stretch px-2 py-1.5 text-center leading-tight whitespace-normal sm:flex-auto sm:basis-auto sm:px-3 sm:whitespace-nowrap md:min-h-9", TOGGLE_ON)}>{POLICY_TEXT[p]}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            ))}
          </div>
        </details>
      )}
    </>
  )
}

/** Resumo do item na lista do editor (uma linha). */
export function visualSummary(i: VisualItem): string {
  return `Foto do painel · ${i.min === i.max ? i.min : `${i.min} a ${i.max}`} ${i.max === 1 ? "foto" : "fotos"}${i.allowSkip ? "" : " · sem dispensa"}`
}
