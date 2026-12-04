import type { ReactNode } from "react"
import { EqualNotIcon, EyeIcon, PenLineIcon, ClipboardListIcon, TagIcon } from "lucide-react"
import { MOMENT_LABEL, stageStatusIds } from "@/core/businessStatus"
import { StatusChip } from "@/components/shell/BusinessStatus"
import { FreeStage, MandatoryStage } from "./MandatoryStage"
import { StageNumber } from "./StageChip"
import { stagePhase } from "@/core/flowRules"
import { cn } from "@/lib/utils"
import { label, useRegistry } from "@/registry/store"
import { rolesText, slotKind } from "@/core/eligibility"
import type { FormSection, SignSlot, Stage, TemplateContent } from "@/registry/types"
import { conditionText, itemMeta, KindIcon, KINDS } from "./FormEditor"
import { TONE_TEXT } from "@/components/shell/Status"
import { useT } from "@/components/shell/i18n"

/**
 * The Fluxo of a version nobody can change any more (em uso, arquivada): stages → sections → items →
 * signatures as plain text. No buttons, pickers or switches: a disabled editor looks like a draft
 * that is broken, this looks like a document (DESIGN.md).
 */
/** `lead`: the fixed first stage (Escopo, the version scope as text); stored stages then count from 2. */
export function FlowReadOnly({ tpl, lead }: { tpl: TemplateContent; lead?: ReactNode }) {
  const { t } = useT()
  const off = lead ? 1 : 0
  const { state } = useRegistry()
  const people = state.people
  const allSections = tpl.form?.sections ?? []
  const inStage = (s: FormSection, id: string) => s.stageId === id || (s.stageId === undefined && id === tpl.stages[0]?.id)
  const ordered = tpl.stages.flatMap((st) => allSections.filter((s) => inStage(s, st.id))).flatMap((s) => s.items)
  const slotLabels = new Map<string, string>()
  tpl.stages.forEach((st, i) => st.slots.forEach((sl) => slotLabels.set(sl.id, `${i + 1 + off}. ${sl.meaning || t("fe.noDescription")}`)))
  const roleLabel = (id: string) => label(state.roleTypes, id)

  const slotText = (sl: SignSlot) => {
    const kind = slotKind(sl)
    const who = kind === "pessoa" ? (people.find((p) => p.id === sl.personId)?.name ?? t("fr.personRemoved")) : sl.roleIds.length ? rolesText(sl.roleIds, roleLabel) : t("fr.roleUndefined")
    const need = !sl.required ? t("fe.optional") : sl.requiredWhen ? t("fe.requiredWhen", { cond: conditionText(sl.requiredWhen, ordered, state.optionLists) }) : t("fe.required")
    return [t("fe.signsLabel", { who }), kind === "cargo" && sl.min > 1 ? t("jv.slotMany", { n: sl.min }) : "", need].filter(Boolean).join(" · ")
  }

  return (
    <ol className="flex max-w-3xl flex-col">
      {lead && (
        <li className="flex gap-3 sm:gap-4">
          <div className="flex flex-col items-center gap-2">
            <StageNumber n={1} className="text-sm" />
            {tpl.stages.length > 0 && <span aria-hidden className="w-px flex-1 bg-border" />}
          </div>
          <section aria-label={t("fe.stageNamed", { n: 1, name: t("fe.requestData") })} className={cn("flex min-w-0 flex-1 flex-col gap-6", tpl.stages.length > 0 ? "pb-10" : "pb-1")}>
            <header className="flex min-h-8 flex-wrap items-center gap-2">
              <h3 className="type-title min-w-0 flex-1 break-words">{t("fe.requestData")}</h3>
              <MandatoryStage kind="dados" name={t("fe.requestData")} />
            </header>
            {lead}
          </section>
        </li>
      )}
      {tpl.stages.map((st: Stage, i) => {
        const sections = allSections.filter((s) => inStage(s, st.id))
        const last = i === tpl.stages.length - 1
        return (
          <li key={st.id} className="flex gap-3 sm:gap-4">
            {/* Trilho do fluxo: o número da etapa e a linha até a próxima (um passo a passo vertical). */}
            <div className="flex flex-col items-center gap-2">
              <StageNumber n={i + 1 + off} className="text-sm" />
              {!last && <span aria-hidden className="w-px flex-1 bg-border" />}
            </div>
            <section aria-label={t("fe.stageNamed", { n: i + 1 + off, name: st.name })} className={cn("flex min-w-0 flex-1 flex-col gap-6", last ? "pb-1" : "pb-10")}>
              <header className="flex min-h-8 flex-wrap items-center gap-2">
                <h3 className="type-title min-w-0 flex-1 break-words">{st.name}</h3>
                {st.kind && <MandatoryStage kind={st.kind} name={st.name} />}
                {!st.kind && stagePhase(tpl.stages, i) && <FreeStage phase={stagePhase(tpl.stages, i)!} name={st.name} />}
              </header>

              {sections.some((s) => s.items.length > 0) && <div className="flex flex-col gap-4">
                <h4 className="flex items-center gap-2.5 text-[0.8125rem] font-bold uppercase tracking-wide text-foreground"><ClipboardListIcon className="size-4 text-primary" aria-hidden />{t("fr.fill")}</h4>
                {sections.map((s, k) => (
                  <section key={s.id} aria-label={t("fr.sectionNamed", { n: k + 1, title: s.title })} className="flex min-w-0 flex-col gap-1.5 rounded-lg border bg-surface-canvas p-3 sm:p-4">
                    <span className="type-meta tabular-nums">{t("fr.section", { n: k + 1 })} · {t(s.items.length === 1 ? "jv.itemOne" : "jv.itemMany", { n: s.items.length })}</span>
                    <h5 className="break-words type-heading">{s.title.trim() || t("fr.noTitle")}</h5>
                    {s.items.length > 0 && (
                      <ul className="mt-1 flex flex-col divide-y border-t">
                        {s.items.map((item) => {
                          const K = KINDS[item.kind]
                          const text = (item.kind === "aviso" ? item.text : item.label).trim()
                          const meta = [item.kind === "texto" ? (item.long ? t("fr.long") : t("fr.short")) : itemMeta(item, state.optionLists, state.roleTypes), item.kind === "aviso" ? "" : item.required ? t("fr.requiredItem") : t("fe.optional")].filter(Boolean).join(" · ")
                          return (
                            <li key={item.id} className="flex items-start gap-2 py-2.5 sm:gap-3">
                              <KindIcon kind={item.kind} />
                              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="break-words type-body font-medium">{text || t("fr.noLabel", { kind: K.title })}</span>
                                <span className="break-words type-meta"><span className="font-medium text-foreground/80">{K.title}</span>{meta ? ` · ${meta}` : ""}</span>
                                {item.showWhen && <span className="flex items-center gap-1 type-meta"><EyeIcon className="size-3.5 shrink-0" aria-hidden />{t("fr.showWhen", { cond: conditionText(item.showWhen, ordered, state.optionLists) })}</span>}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </section>
                ))}
              </div>}

              <div className="flex flex-col gap-3">
                <h4 className="flex items-center gap-2.5 text-[0.8125rem] font-bold uppercase tracking-wide text-foreground"><PenLineIcon className="size-4 text-primary" aria-hidden />{t("fe.signHeading")}</h4>
                {st.slots.length === 0 && <p className={cn("type-body", TONE_TEXT.stop)}>{t("fr.noSignatures")}</p>}
                {st.slots.map((sl) => {
                  const rules = tpl.separation.filter((r) => r.slotA === sl.id || r.slotB === sl.id)
                  return (
                    <div key={sl.id} className="flex min-w-0 flex-col gap-1 rounded-lg border bg-surface-canvas p-3 sm:px-4">
                      <span className="break-words type-body font-medium">{sl.meaning?.trim() || t("fr.noDescriptionCap")}</span>
                      <span className="break-words type-meta">{slotText(sl)}</span>
                      {rules.map((r) => (
                        <span key={`${r.slotA}-${r.slotB}`} className="flex items-center gap-1.5 type-meta">
                          <EqualNotIcon className="size-3.5 shrink-0" aria-hidden />{t("fe.differentFrom", { slot: slotLabels.get(r.slotA === sl.id ? r.slotB : r.slotA) ?? "" })}
                        </span>
                      ))}
                    </div>
                  )
                })}
              </div>

              {/* SPEC 025: the Status da PT of this stage, as text. */}
              {(st.statuses?.length ?? 0) > 0 && (
                <div className="flex flex-col gap-2">
                  <h4 className="flex items-center gap-2.5 text-[0.8125rem] font-bold uppercase tracking-wide text-foreground"><TagIcon className="size-4 text-primary" aria-hidden />Status da PT</h4>
                  {(["chegada", "conclusao"] as const).map((m) => {
                    const items = stageStatusIds(st, m).map((id) => state.statusTypes.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x)
                    return items.length ? (
                      <div key={m} className="flex flex-wrap items-center gap-1.5">
                        <span className="type-meta">{MOMENT_LABEL[m]}:</span>
                        {items.map((x) => <StatusChip key={x.id} type={x} muted={!x.active} />)}
                      </div>
                    ) : null
                  })}
                </div>
              )}
            </section>
          </li>
        )
      })}
    </ol>
  )
}
