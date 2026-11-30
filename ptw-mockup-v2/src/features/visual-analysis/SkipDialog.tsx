/** "Seguir sem análise": a inspeção é registrada como feita sem apoio da análise automática, com justificativa. */
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { MIN_SKIP } from "./rules"

export function SkipDialog({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("")
  const ok = reason.trim().length >= MIN_SKIP
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setReason("") }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Seguir sem análise</DialogTitle>
          <DialogDescription>A inspeção visual será registrada como feita sem apoio da análise automática.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <label htmlFor="skip-reason" className="type-field text-foreground">Justificativa</label>
          <Textarea id="skip-reason" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} className="min-h-24 bg-background" aria-describedby="skip-hint" />
          <p id="skip-hint" className="type-meta">Mínimo de {MIN_SKIP} caracteres. Aparece na folha da PT.</p>
        </div>
        <DialogFooter>
          <Button variant="ghost" className="min-h-11 md:min-h-9" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button className="min-h-11 md:min-h-9" disabled={!ok} onClick={() => { onConfirm(reason.trim()); onOpenChange(false); setReason("") }}>Seguir sem análise</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
