import { useState } from "react"
import type { RegistryState, PermitTemplate, TemplateVersion } from "@/registry/types"
import { ModelBar, ModelPickerDialog, type ModelOption } from "../../registry/ModelPicker"
import type { ScopeDraft } from "../useScopeDraft"

/** A model as the picker shows it (its active version, or the PT's own). */
export function modelOption(tpl: PermitTemplate, ver: TemplateVersion | undefined, state: RegistryState): ModelOption {
  const v = ver ?? tpl.versions.find((x) => x.status === "ativa")
  return {
    id: tpl.id, name: tpl.name, version: v?.number ?? 0, holdsEquipment: v?.holdsEquipment ?? true, maxWindowHours: v?.maxWindowHours ?? null,
    // A kind of work that only repeats the model name says nothing new.
    workTypes: state.workTypes.filter((w) => v?.workTypeIds.includes(w.id)).map((w) => w.label).filter((l) => l.toLowerCase() !== tpl.name.toLowerCase()),
    stages: v?.stages.map((s) => ({ name: s.name, kind: s.kind ?? undefined })) ?? [],
  }
}

/** "o local, os 2 ativos e a equipe": what depends on the model and is cleared when it changes. */
const lostOf = (d: ScopeDraft) => {
  const l = [d.locationId && "o local", d.assetIds.length && (d.assetIds.length === 1 ? "o ativo" : `os ${d.assetIds.length} ativos`), Object.values(d.team).some((x) => x.length) && "a equipe"].filter(Boolean) as string[]
  return l.join(", ").replace(/, ([^,]*)$/, " e $1")
}

/** The Nova PT starts here: the model first, in a large dialog, before the wizard (the rail waits behind it). */
export function ModelChoice({ d, state, open, onOpenChange }: { d: ScopeDraft; state: RegistryState; open: boolean; onOpenChange: (o: boolean) => void }) {
  return <ModelPickerDialog open={open} onOpenChange={onOpenChange} options={d.templates.map((t) => modelOption(t, undefined, state))}
    title="Escolha o modelo para começar" description="O modelo define as etapas, os locais e ativos aceitos e quem assina. Dá para trocar enquanto o rascunho não é salvo."
    confirm="Confirmar modelo" onConfirm={(id) => { d.setTemplateId(id); onOpenChange(false) }}
    focusAfter={(ok) => document.getElementById(ok ? "wz-scope" : "wz-choose-model")} />
}

/**
 * The model line above the request, and its "Trocar": the same dialog; what depends on the model (place,
 * assets, team) is said before it is cleared. Shown until the draft is first saved: then the model is fixed
 * (the API takes no model change on a draft) and Dados da PT says why.
 */
export function ModelSwitch({ d, state }: { d: ScopeDraft; state: RegistryState }) {
  const [open, setOpen] = useState(false)
  if (!d.template) return null
  const lost = lostOf(d)
  return <>
    <ModelBar option={modelOption(d.template, d.version, state)} onChange={d.templates.length > 1 ? () => setOpen(true) : undefined} />
    <ModelPickerDialog open={open} onOpenChange={setOpen} options={d.templates.map((t) => modelOption(t, undefined, state))} current={d.templateId}
      title="Trocar o modelo" description="Serviço e janela continuam." confirm="Trocar modelo"
      note={() => lost ? <p className="type-body">Saem {lost}: o novo modelo aceita outros locais, ativos e cargos.</p> : null}
      onConfirm={(id) => { d.setTemplateId(id); setOpen(false) }} focusAfter={() => document.getElementById("wz-scope")} />
  </>
}
