/** O cartão de uma foto: miniatura, estado da análise e a conferência de cada ponto. */
import { useState } from "react"
import { CameraIcon, InfoIcon, LoaderCircleIcon, RefreshCwIcon, TriangleAlertIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { TONE_BLOCK } from "@/components/shell/Status"
import { cn } from "@/lib/utils"
import { EvalRow } from "./EvalRow"
import { awaiting, canRetry, FAILURE_TEXT, KEEP_KEY, MIN_KEEP, photoState, policyOf, reviewOf, summarize, verdictOf } from "./rules"
import type { Analysis, Catalog, VisualItem } from "./types"

export interface PhotoInfo { id: string; sha256: string; fileName: string }

export const DISCLAIMER = "Apoio à conferência. Não substitui a inspeção de quem assina."

export function PhotoCard({ item, index, total, photo, url, analysis, catalog, readOnly, busy, canAskAgain, who, onRetry, onRetake, onRemove, onReview, preview }: {
  item: VisualItem; index: number; total: number; photo: PhotoInfo | undefined; url: string | undefined
  analysis: Analysis | undefined; catalog: Catalog | null | undefined; readOnly: boolean; busy: boolean; canAskAgain: boolean
  who: (id: string) => string
  onRetry: () => void; onRetake?: () => void; onRemove?: () => void
  onReview: (evaluationKey: string, decision: "confirmado" | "descartado", note?: string) => Promise<string | null>
  /** Teste do modelo: sem PT, sem análise. */
  preview: boolean
}) {
  const state = photoState(analysis)
  const sum = summarize(analysis, item)
  const checks = new Map((catalog?.analyses.find((a) => a.key === item.analysis)?.checks ?? []).map((c) => [c.key, c]))
  const [keeping, setKeeping] = useState(false)
  const [why, setWhy] = useState("")
  const [problem, setProblem] = useState<string | null>(null)
  const evals = analysis?.result?.evaluations ?? []
  const open = evals.filter((e) => e.state === "conferir")
  const rest = evals.filter((e) => e.state !== "conferir")
  const keep = reviewOf(analysis, KEEP_KEY)
  const row = (e: (typeof evals)[number]) => (
    <EvalRow key={e.key} e={e} verdict={verdictOf(e, policyOf(item, e.key), reviewOf(analysis, e.key))} check={checks.get(e.key)} review={reviewOf(analysis, e.key)} who={who}
      readOnly={readOnly} busy={busy} onReview={(d, n) => onReview(e.key, d, n)} />
  )
  const title = total > 1 ? `Foto ${index + 1}` : "Foto"
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-3">
      <div className="flex items-start gap-3">
        {url ? <img src={url} alt={photo?.fileName ?? title} className="aspect-[4/3] w-28 shrink-0 rounded-md bg-surface-row object-cover sm:w-36" />
          : <div className="aspect-[4/3] w-28 shrink-0 rounded-md bg-surface-row sm:w-36" aria-hidden />}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="type-field text-foreground">{title}</p>
          {state === "analisando" && (
            <div role="status" aria-live="polite" className="flex flex-col gap-1.5">
              <span className="flex items-center gap-2 type-body"><LoaderCircleIcon className="size-4 animate-spin" aria-hidden />Analisando a foto…</span>
              <span className="h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-surface-row" aria-hidden><span className="block h-full w-1/3 animate-pulse rounded-full bg-st-pending-solid" /></span>
              <span className="type-meta">Pode levar até 2 minutos. Você pode continuar preenchendo.</span>
            </div>
          )}
          {state === "sem_analise" && (
            <p className="type-meta" role="status">
              {preview ? "No teste do modelo a análise não é feita." : catalog?.available ? "A análise ainda não foi pedida." : "Sem análise automática: o serviço não está habilitado."}
            </p>
          )}
          {(state === "pronta" || state === "refazer") && (
            <p className="type-body" role="status">
              {sum.toConfirm > 0 ? <span className="font-medium text-st-attention-fg">{sum.toConfirm} {sum.toConfirm === 1 ? "ponto para conferir" : "pontos para conferir"}</span>
                : open.length > 0 ? "Pontos conferidos" : <span className="font-medium">Sem alerta visual</span>}
              {rest.length > 0 && <span className="type-meta"> · {rest.length} {rest.length === 1 ? "outra verificação" : "outras verificações"}</span>}
            </p>
          )}
          {!readOnly && onRemove && <Button variant="ghost" className="min-h-11 w-fit px-2 md:min-h-9" aria-label={`Remover ${title}`} onClick={onRemove}><XIcon data-icon="inline-start" />Remover foto</Button>}
        </div>
      </div>

      {state === "falhou" && (
        <div className={cn("flex flex-col gap-2 rounded-md border px-3 py-2", TONE_BLOCK.attention)} role="status">
          <p className="flex items-start gap-2 type-body font-medium"><TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />{analysis?.error ? FAILURE_TEXT[analysis.error] : "A análise falhou."}</p>
          {!readOnly && (
            <div className="flex flex-wrap gap-2">
              {canRetry(analysis?.error) && canAskAgain && <Button variant="outline" className="min-h-11 bg-background md:min-h-9" disabled={busy} onClick={onRetry}><RefreshCwIcon data-icon="inline-start" />Tentar de novo</Button>}
              {(!canRetry(analysis?.error) || !canAskAgain) && onRetake && <Button variant="outline" className="min-h-11 bg-background md:min-h-9" onClick={onRetake}><CameraIcon data-icon="inline-start" />Tirar outra foto</Button>}
            </div>
          )}
          {!canAskAgain && <p className="type-meta">Esta foto já teve {catalog?.limits.maxAttempts ?? 3} análises.</p>}
        </div>
      )}

      {state === "refazer" && (
        <div className={cn("flex flex-col gap-2 rounded-md border px-3 py-2", TONE_BLOCK.attention)}>
          <p className="flex items-start gap-2 type-body font-medium"><TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />A análise sugere uma nova foto (imagem escura, cortada ou sem o painel inteiro).</p>
          {!readOnly && !keeping && (
            <div className="flex flex-wrap gap-2">
              {onRetake && <Button className="min-h-11 md:min-h-9" onClick={onRetake}><CameraIcon data-icon="inline-start" />Tirar nova foto</Button>}
              <Button variant="outline" className="min-h-11 bg-background md:min-h-9" onClick={() => setKeeping(true)}>Manter assim</Button>
            </div>
          )}
          {!readOnly && keeping && (
            <div className="flex flex-col gap-2">
              <label htmlFor={`keep-${photo?.id}`} className="type-field text-foreground">Por que manter esta foto?</label>
              <Textarea id={`keep-${photo?.id}`} value={why} maxLength={500} onChange={(e) => setWhy(e.target.value)} className="min-h-20 bg-background" />
              <p className="type-meta">Mínimo de {MIN_KEEP} caracteres. Fica na folha e na trilha.</p>
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-11 md:min-h-9" disabled={busy || why.trim().length < MIN_KEEP} onClick={() => void onReview(KEEP_KEY, "descartado", why).then((m) => { setProblem(m); if (!m) setKeeping(false) })}>Manter a foto</Button>
                <Button variant="ghost" className="min-h-11 md:min-h-9" onClick={() => setKeeping(false)}>Cancelar</Button>
              </div>
            </div>
          )}
        </div>
      )}
      {keep && <p className="type-meta">Foto mantida mesmo com a sugestão de refazer, por {who(keep.reviewedBy)}: <span className="text-foreground">{keep.note}</span></p>}
      {problem && <p className="type-meta text-st-stop-fg" role="alert">{problem}</p>}

      {evals.length > 0 && (
        <>
          {open.length > 0 && <ul className="flex flex-col gap-2" aria-label={`Pontos para conferir, ${title}`}>{open.map(row)}</ul>}
          {rest.length > 0 && (
            <details className="group">
              <summary className="min-h-11 cursor-pointer list-none py-2 type-body font-medium text-primary underline-offset-2 hover:underline focus-ring md:min-h-9">
                {open.length > 0 ? `Ver as outras ${rest.length} verificações` : `Ver as ${rest.length} verificações`}
              </summary>
              <ul className="flex flex-col gap-2">{rest.map(row)}</ul>
            </details>
          )}
          <p className="flex items-start gap-2 rounded-md bg-surface-well px-3 py-2 type-meta"><InfoIcon className="mt-px size-3.5 shrink-0" aria-hidden />{DISCLAIMER}</p>
          {analysis?.result && (
            <p className="type-meta">Análise automática: {[analysis.result.provider.label, analysis.result.provider.version, analysis.result.provider.analysisId].filter(Boolean).join(" · ")}{analysis.finishedAt ? ` · ${new Date(analysis.finishedAt).toLocaleString("pt-BR")}` : ""}</p>
          )}
        </>
      )}
      {awaiting(analysis, item).length > 0 && !readOnly && <span className="sr-only" role="status">{awaiting(analysis, item).length} pontos aguardam conferência.</span>}
    </li>
  )
}
