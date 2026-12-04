import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useData, useMySignature } from "@/data/hooks"
import { fmtDateTime } from "@/sim/SimProvider"
import { choiceProblem, resolveChoice, SignatureChooser, type MarkChoice } from "./SignatureChooser"

/**
 * "Minha assinatura" (menu da conta, SPEC 038): ver a rubrica cadastrada, trocar (desenhar ou escrever o
 * nome) e remover. Só a própria pessoa cadastra a sua; a anterior fica guardada, desativada.
 */
export function MySignatureDialog({ open, onOpenChange, personName }: { open: boolean; onOpenChange: (open: boolean) => void; personName: string }) {
  const { session } = useData()
  const mine = useMySignature()
  const [editing, setEditing] = useState(false)
  const [choice, setChoice] = useState<MarkChoice>({ option: "cadastrar", strokes: [], keep: true })
  const [busy, setBusy] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const problem = choiceProblem(choice, mine.saved, mine.loading)
  const showEditor = editing || (!mine.loading && !mine.saved)

  const reset = () => { setEditing(false); setChoice({ option: "cadastrar", strokes: [], keep: true }); setConfirmRemove(false) }
  const save = async () => {
    if (problem || busy) return
    setBusy(true)
    try {
      const r = await resolveChoice(choice, personName)
      const e = r.png ? await session.saveMySignature(r.png) : null
      if (e) { toast.error("Rubrica não guardada", { description: e.message }); return }
      toast.success("Rubrica guardada", { description: "Nas próximas assinaturas, é só usar." })
      mine.reload(); reset()
    } catch { toast.error("Não foi possível gerar a imagem da rubrica") } finally { setBusy(false) }
  }
  const remove = async () => {
    setBusy(true)
    const e = await session.removeMySignature()
    setBusy(false)
    if (e) { toast.error("Rubrica não removida", { description: e.message }); return }
    toast.success("Rubrica removida", { description: "A próxima assinatura vai pedir outra." })
    mine.reload(); reset()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!busy) { onOpenChange(o); if (!o) reset() } }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Minha assinatura</DialogTitle>
          <DialogDescription>A rubrica que vai nas suas assinaturas de PT. Trocar não muda o que você já assinou.</DialogDescription>
        </DialogHeader>
        {mine.loading ? <p role="status" className="type-meta">Carregando…</p>
          : showEditor ? (
            <SignatureChooser mode="cadastrar" personName={personName} saved={mine.saved} loading={false} value={choice} onChange={setChoice} disabled={busy} />
          ) : mine.saved && (
            <div className="flex flex-col gap-2">
              <div className="flex min-h-24 items-center justify-center rounded-md border bg-white p-3">
                <img src={mine.saved.url} alt={`Rubrica cadastrada de ${personName}`} className="max-h-24 max-w-full object-contain" />
              </div>
              <p className="type-meta">Cadastrada em {fmtDateTime(mine.saved.createdAt)}</p>
              {confirmRemove && <p className="type-body">Remover a sua rubrica? As assinaturas já feitas continuam com ela.</p>}
            </div>
          )}
        <DialogFooter className="flex-col-reverse gap-2 md:flex-row md:justify-end">
          {showEditor ? (
            <>
              {mine.saved && <Button variant="outline" className="min-h-11 md:min-h-9" disabled={busy} onClick={reset}>Cancelar</Button>}
              <Button className="min-h-11 md:min-h-9" disabled={!!problem || busy} title={problem ?? undefined} onClick={() => void save()}>{busy ? "Guardando…" : "Guardar rubrica"}</Button>
            </>
          ) : confirmRemove ? (
            <>
              <Button variant="outline" className="min-h-11 md:min-h-9" disabled={busy} onClick={() => setConfirmRemove(false)}>Voltar</Button>
              <Button variant="stop" className="min-h-11 md:min-h-9" disabled={busy} onClick={() => void remove()}>{busy ? "Removendo…" : "Remover rubrica"}</Button>
            </>
          ) : (
            <>
              <Button variant="ghost-destructive" className="min-h-11 md:mr-auto md:min-h-9" disabled={busy} onClick={() => setConfirmRemove(true)}>Remover</Button>
              <Button className="min-h-11 md:min-h-9" disabled={busy} onClick={() => setEditing(true)}>Trocar rubrica</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
