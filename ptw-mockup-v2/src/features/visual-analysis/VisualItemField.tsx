/**
 * O item "Verificação visual" no preenchimento da PT (e, somente leitura, na tela da PT): três momentos
 * (foto, análise, conferência). A pessoa decide; a análise só aponta. O estado vem do servidor.
 */
import { useRef, useState, type ReactNode } from "react"
import { CameraIcon, InfoIcon, SkipForwardIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TONE_BLOCK } from "@/components/shell/Status"
import { cn } from "@/lib/utils"
import { analysisCopy } from "./copy"
import { PhotoCard, DISCLAIMER } from "./PhotoCard"
import { SkipDialog } from "./SkipDialog"
import { useClient, useHostFiles, usePersonName } from "./host"
import { missingOf, photoState, skipValid } from "./rules"
import { useAnalyses, useCatalog } from "./store"
import type { VisualAnswer, VisualItem } from "./types"

/** Cópia de análise já enviada, por anexo (a página pode ficar aberta por horas). */
const copies = new Map<string, string>()

const STEPS = ["Foto", "Análise", "Conferência"]

export function VisualItemField({ item, answer, onChange, head, readOnly = false }: {
  item: VisualItem; answer: VisualAnswer | undefined; onChange: (a: VisualAnswer | null) => void; head: ReactNode; readOnly?: boolean
}) {
  const { client } = useClient()
  const host = useHostFiles()
  const who = usePersonName()
  const catalog = useCatalog(client)
  const permitId = host?.permitId ?? null
  const { byAttachment, store } = useAnalyses(client, permitId)
  const files = answer?.files ?? []
  const skip = answer?.skip
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [skipping, setSkipping] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const maxPhotos = Math.min(item.max, catalog?.limits.maxPhotosPerItem ?? item.max)
  const maxAttempts = catalog?.limits.maxAttempts ?? 3
  const photoOf = (id: string) => host?.attachments.find((a) => a.id === id)

  const set = (next: string[], nextSkip = skip) => onChange(next.length === 0 && !nextSkip ? null : { t: "verificacao_visual", files: next, ...(nextSkip ? { skip: nextSkip } : {}) })

  async function copyFor(attachmentId: string, original?: Blob): Promise<string | undefined> {
    const known = copies.get(attachmentId)
    if (known) return known
    const a = photoOf(attachmentId)
    let source = original
    if (!source && a) {
      const url = host?.urlOf(a.sha256)
      if (url) { try { const r = await fetch(url, { credentials: "same-origin" }); if (r.ok) source = await r.blob() } catch { /* sem a cópia: o servidor usa o original se couber */ } }
    }
    if (!source || !catalog) return undefined
    const c = await analysisCopy(source, catalog.limits.imageMaxSide, catalog.limits.imageQuality)
    if (!c) return undefined
    const up = await client.putBlob(c.sha256, c.blob)
    if (!up.ok) return undefined
    copies.set(attachmentId, c.sha256)
    return c.sha256
  }

  async function ask(attachmentId: string, original?: Blob) {
    if (!permitId || !store || !catalog?.available) return
    setBusy(true); setNote(null)
    try {
      const copySha256 = await copyFor(attachmentId, original)
      const r = await client.request(permitId, { itemId: item.id, attachmentId, ...(copySha256 ? { copySha256 } : {}) })
      if (r.ok) store.upsert(r.data)
      else { setNote(r.down ? "O servidor não respondeu. Tente de novo." : r.message); void store.refresh() }
    } finally { setBusy(false) }
  }

  async function onFile(file: File) {
    if (!host) return
    setBusy(true); setNote(null)
    const att = await host.capture(item.id, file)
    setBusy(false)
    if (!att) { setNote("A foto não foi gravada. Tente de novo."); return }
    set([...files, att.id])
    await ask(att.id, file)
  }

  async function review(analysisId: string, key: string, decision: "confirmado" | "descartado", why?: string): Promise<string | null> {
    if (!store) return "Sem PT para conferir."
    setBusy(true)
    try {
      const r = await client.review(analysisId, key, decision, why)
      if (r.ok) { store.upsert(r.data); return null }
      return r.down ? "O servidor não respondeu. Tente de novo." : r.message
    } finally { setBusy(false) }
  }

  const states = files.map((f) => photoState(byAttachment.get(f)))
  const step = files.length === 0 ? 0 : states.some((s) => s === "sem_analise" || s === "analisando" || s === "falhou") ? 1 : 2
  const missing = files.length > 0 ? missingOf(item, files, byAttachment, skip) : null
  const preview = permitId === null
  const unavailable = !preview && catalog !== undefined && !catalog?.available
  const failed = states.includes("falhou")
  const canSkip = !readOnly && item.allowSkip && !skipValid(item, answer) && files.length > 0 && (unavailable || failed || catalog === null)
  const room = files.length < maxPhotos

  const capture = (
    <Button asChild variant="outline" className="min-h-11 w-full cursor-pointer bg-surface-row has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 sm:w-fit md:min-h-9">
      <label>
        <CameraIcon data-icon="inline-start" />{files.length === 0 ? "Tirar foto do painel" : "Tirar outra foto"}
        <input ref={input} type="file" className="sr-only" accept="image/*" capture="environment" aria-label={`Tirar foto: ${item.label}`} disabled={busy || !host}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void onFile(f) }} />
      </label>
    </Button>
  )
  const retake = () => input.current?.click()

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-1">{head}</legend>
      <p className="-mt-1.5 type-meta">{item.hint?.trim() || "Fotografe o painel inteiro, de frente, com boa luz."}</p>
      {!readOnly && (
        <ol aria-label="Etapas" className="flex flex-wrap gap-x-4 gap-y-1 type-meta">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex items-center gap-1.5", i === step ? "font-semibold text-foreground" : i < step ? "text-foreground" : "")}>
              <span aria-hidden className={cn("grid size-5 place-items-center rounded-full text-[0.6875rem] font-semibold", i <= step ? "bg-primary text-primary-foreground" : "bg-surface-row")}>{i + 1}</span>{s}
            </li>
          ))}
        </ol>
      )}

      {files.length > 0 && (
        <ul className="flex flex-col gap-3">
          {files.map((id, i) => {
            const a = byAttachment.get(id)
            const p = photoOf(id)
            return (
              <PhotoCard key={id} item={item} index={i} total={files.length} photo={p} url={p ? host?.urlOf(p.sha256) : undefined} analysis={a} catalog={catalog}
                readOnly={readOnly} busy={busy} canAskAgain={(a?.attempt ?? 0) < maxAttempts} who={who} preview={preview}
                onRetry={() => void ask(id)} onRetake={retake} onRemove={() => set(files.filter((f) => f !== id))}
                onReview={(k, d, n) => (a ? review(a.id, k, d, n) : Promise.resolve("Sem análise para conferir."))} />
            )
          })}
        </ul>
      )}
      {files.length === 0 && readOnly && <p className="type-body">—</p>}

      {!readOnly && room && capture}
      {!readOnly && !room && <p className="type-meta">Máximo de {maxPhotos} {maxPhotos === 1 ? "foto" : "fotos"} neste item.</p>}
      {!readOnly && files.length < Math.max(1, item.min) && <p className="type-meta">Faltam {Math.max(1, item.min) - files.length} de {Math.max(1, item.min)} {Math.max(1, item.min) === 1 ? "foto" : "fotos"}.</p>}
      {unavailable && !readOnly && <p className="flex items-start gap-2 type-meta" role="status"><InfoIcon className="mt-px size-3.5 shrink-0" aria-hidden />A análise automática não está disponível agora. {item.allowSkip ? "A foto fica registrada e você pode seguir sem análise." : ""}</p>}
      {note && <p className="type-meta text-st-stop-fg" role="alert">{note}</p>}
      {missing && !readOnly && !skip && <p className="type-meta" role="status">{missing}</p>}

      {skip && (
        <div className={cn("flex flex-col gap-2 rounded-md border px-3 py-2", TONE_BLOCK.attention)}>
          <p className="type-body font-medium">Inspeção sem análise automática: <span className="font-normal">{skip.reason}</span></p>
          {!readOnly && <Button variant="outline" className="min-h-11 w-fit bg-background md:min-h-9" onClick={() => set(files, undefined)}>Desfazer</Button>}
        </div>
      )}
      {canSkip && <Button variant="ghost" className="min-h-11 w-fit px-2 md:min-h-9" onClick={() => setSkipping(true)}><SkipForwardIcon data-icon="inline-start" />Seguir sem análise</Button>}
      {!readOnly && files.length === 0 && <p className="type-meta">{DISCLAIMER}</p>}
      <SkipDialog open={skipping} onOpenChange={setSkipping} onConfirm={(reason) => set(files, { reason })} />
    </fieldset>
  )
}

/** Somente leitura: a mesma foto, resultado e conferências, sem botões. */
export function VisualAnswerView(props: { item: VisualItem; answer: VisualAnswer | undefined }) {
  return <VisualItemField {...props} onChange={() => {}} head={null} readOnly />
}
