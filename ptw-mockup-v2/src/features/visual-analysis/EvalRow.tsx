/** Uma verificação do resultado: rótulo, palavra de estado (cor nunca sozinha), e a conferência da pessoa. */
import { useState } from "react"
import { CheckIcon, EyeIcon, EyeOffIcon, InfoIcon, MinusIcon, OctagonXIcon, TriangleAlertIcon, XIcon, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { StatusBadge } from "@/components/shell/Status"
import { cn } from "@/lib/utils"
import { MIN_DISMISS, TONE, WORD, type Verdict } from "./rules"
import type { CatalogCheck, Evaluation, Review } from "./types"

const ICON: Record<Verdict["kind"], LucideIcon> = {
  conferir: TriangleAlertIcon, observacao: InfoIcon, confirmado: CheckIcon, descartado: XIcon,
  sem_alerta: EyeIcon, nao_se_aplica: MinusIcon, nao_verificavel: EyeOffIcon, informativo: InfoIcon,
}

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const blocks = verdict.kind === "confirmado" && verdict.blocks
  return (
    <StatusBadge tone={blocks ? "stop" : TONE[verdict.kind]} icon={blocks ? OctagonXIcon : ICON[verdict.kind]} className={cn(verdict.kind === "nao_se_aplica" && "opacity-70")}>
      {blocks ? "Confirmado · impede a etapa" : WORD[verdict.kind]}
    </StatusBadge>
  )
}

export function EvalRow({ e, verdict, check, review, who, readOnly, busy, onReview }: {
  e: Evaluation; verdict: Verdict; check?: CatalogCheck; review?: Review; who: (id: string) => string
  readOnly: boolean; busy: boolean
  onReview: (decision: "confirmado" | "descartado", note?: string) => Promise<string | null>
}) {
  const [dismissing, setDismissing] = useState(false)
  const [note, setNote] = useState("")
  const [problem, setProblem] = useState<string | null>(null)
  const actionable = !readOnly && (verdict.kind === "conferir" || (review !== undefined && (verdict.kind === "confirmado" || verdict.kind === "descartado")))
  const send = async (d: "confirmado" | "descartado", n?: string) => {
    const err = await onReview(d, n)
    setProblem(err)
    if (!err) { setDismissing(false); setNote("") }
  }
  const dismissId = `dismiss-${e.key}`
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-md bg-surface-row px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="type-body font-medium text-foreground">{e.label}</span>
        <VerdictBadge verdict={verdict} />
      </div>
      {(verdict.kind === "conferir" || verdict.kind === "observacao") && (
        <p className="type-meta">{[check?.hint, e.classLabel].filter(Boolean).join(" · ")}</p>
      )}
      {review && (
        <p className="type-meta">
          {review.decision === "confirmado" ? "Confirmado" : "Não procede"} por {who(review.reviewedBy)}
          {review.note ? <> · <span className="text-foreground">{review.note}</span></> : null}
        </p>
      )}
      {actionable && !dismissing && (
        <div className="flex flex-wrap gap-2">
          <Button variant={review?.decision === "confirmado" ? "secondary" : "outline"} className="min-h-11 bg-background md:min-h-9" disabled={busy || review?.decision === "confirmado"} onClick={() => void send("confirmado")}>
            <CheckIcon data-icon="inline-start" />Confirmar achado
          </Button>
          <Button variant="outline" className="min-h-11 bg-background md:min-h-9" disabled={busy || review?.decision === "descartado"} onClick={() => setDismissing(true)}>
            <XIcon data-icon="inline-start" />Não procede
          </Button>
        </div>
      )}
      {actionable && dismissing && (
        <div className="flex flex-col gap-2">
          <label htmlFor={dismissId} className="type-field text-foreground">Por que não procede?</label>
          <Textarea id={dismissId} value={note} maxLength={500} onChange={(ev) => setNote(ev.target.value)} className="min-h-20 bg-background" aria-describedby={`${dismissId}-hint`} />
          <p id={`${dismissId}-hint`} className="type-meta">Mínimo de {MIN_DISMISS} caracteres. Fica na folha e na trilha.</p>
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11 md:min-h-9" disabled={busy || note.trim().length < MIN_DISMISS} onClick={() => void send("descartado", note)}>Registrar</Button>
            <Button variant="ghost" className="min-h-11 md:min-h-9" onClick={() => { setDismissing(false); setNote("") }}>Cancelar</Button>
          </div>
        </div>
      )}
      {problem && <p className="type-meta text-st-stop-fg" role="alert">{problem}</p>}
    </li>
  )
}
