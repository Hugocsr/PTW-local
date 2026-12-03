/** Models: names, version badge and the problems of a version, shared by the list and the model page. */
import type { ReactNode } from "react"
import { ArchiveIcon, CalendarIcon, CircleCheckIcon, FileInputIcon, PencilLineIcon, type LucideIcon } from "lucide-react"
import { fmtDate } from "@/registry/store"
import { type FormSection, type PermitTemplate, type RegistryState, type Stage, type TemplateContent, type VersionOrigin, type VersionStatus } from "@/registry/types"
import { StatusBadge, type StatusTone } from "@/components/shell/Status"
import { useT } from "@/components/shell/i18n"
import { signatureIssues, type SignatureIssueKind } from "@/core/templateChecks"
import { validateFormIssues } from "@/core/form"

/* =============================================================== */
/*  Models: list (model A) -> model (model C) -> version (model C)  */
/* =============================================================== */

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
export const shortDate = (iso: string) => fmtDate(iso.slice(0, 10))
export const activeOf = (t: PermitTemplate) => t.versions.find((v) => v.status === "ativa")
export const latestOf = (t: PermitTemplate) => [...t.versions].sort((a, b) => b.number - a.number)[0]
/** The sections of a stage; a section without a stage goes with the first one. */
export const sectionsOf = (t: TemplateContent, st: Stage): FormSection[] => (t.form?.sections ?? []).filter((s) => s.stageId === st.id || (s.stageId === undefined && st.id === t.stages[0]?.id))

/** Ativa = ok (a que vale), Rascunho = pending (em preparação, a ativar), Arquivada = neutral. O âmbar
 * (attention) fica reservado ao aviso de modelo "Sem versão ativa" na lista, para não repetir o tom. */
export const VERSION_STATUS: Record<VersionStatus, { text: string; tone: StatusTone; icon: LucideIcon }> = {
  ativa: { text: "Ativa", tone: "ok", icon: CircleCheckIcon },
  rascunho: { text: "Rascunho", tone: "pending", icon: PencilLineIcon },
  arquivada: { text: "Arquivada", tone: "neutral", icon: ArchiveIcon },
}

export function VersionBadge({ status }: { status: VersionStatus }) {
  const { t } = useT()
  const st = VERSION_STATUS[status]
  return <StatusBadge tone={st.tone} icon={st.icon}>{t(`version.status.${status}`)}</StatusBadge>
}

/** Origin of a version: a permanent fact, separate from status. Manual = made by hand; imported = read from a plant form. */
export const VERSION_ORIGIN: Record<VersionOrigin, { text: string; icon: LucideIcon }> = {
  manual: { text: "Manual", icon: PencilLineIcon },
  sugerida: { text: "Importada", icon: FileInputIcon },
}

/** Muted text + icon (not a status pill): origin is provenance, not a state. */
export function OriginLabel({ origin }: { origin: VersionOrigin }) {
  const { t } = useT()
  const Icon = VERSION_ORIGIN[origin].icon
  return <span className="inline-flex items-center gap-2"><Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />{t(`version.origin.${origin}`)}</span>
}

/** Data com ícone de calendário, no mesmo padrão do OriginLabel (tamanho e espaçamento iguais). */
export function DateLabel({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-2"><CalendarIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />{children}</span>
}

/** One stage of the Etapas tab with what blocks activation there: "dados" (stage 1, the scope) or a stored stage id. */
export interface StageIssues { key: string; n: number; name: string; items: string[] }
/** Short form of an issue that names several stages, said once under each of them. */
const PER_STAGE: Partial<Record<SignatureIssueKind, string>> = {
  sem_assinatura: "Etapa sem assinatura",
  sem_quem: "Assinatura sem cargo ou pessoa",
  sem_descricao: "Assinatura sem descrição",
}
/** What blocks activation, grouped by the stage where it is fixed, in the stages' order (empty stages left out). */
export function problems(t: TemplateContent, state: RegistryState, today: string): StageIssues[] {
  const groups: StageIssues[] = [{ key: "dados", n: 1, name: "Escopo", items: [] }, ...t.stages.map((st, i) => ({ key: st.id, n: i + 2, name: st.name, items: [] as string[] }))]
  const byKey = new Map(groups.map((g) => [g.key, g]))
  const first = t.stages[0]?.id ?? "dados"
  const put = (key: string | undefined, text: string) => { const g = byKey.get(key ?? first) ?? byKey.get(first)!; if (!g.items.includes(text)) g.items.push(text) }
  if (t.locationTypeIds.length === 0) put("dados", "Escolha ao menos um tipo de local")
  if (t.assetTypeIds.length === 0) put("dados", "Escolha ao menos um tipo de ativo")
  if (t.workTypeIds.length === 0) put("dados", "Escolha ao menos um tipo de trabalho")
  const stageOfSlot = new Map(t.stages.flatMap((st) => st.slots.map((sl) => [sl.id, st.id] as const)))
  for (const issue of signatureIssues(t, state, today)) {
    const short = PER_STAGE[issue.kind]
    if (issue.stageIds && short) issue.stageIds.forEach((id) => put(id, short))
    else put(issue.slotId ? stageOfSlot.get(issue.slotId) : undefined, issue.text)
  }
  for (const issue of validateFormIssues(t.form, t.stages, state.optionLists)) put(issue.stageId, issue.text)
  return groups.filter((g) => g.items.length > 0)
}
