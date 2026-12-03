import { LockIcon } from "lucide-react"
import type { StageKind } from "@/registry/modelTypes"
import type { FreeStagePhase } from "@/core/flowRules"
import { Badge } from "@/components/ui/badge"
import { InfoTip } from "@/components/shell/InfoTip"
import { useT } from "@/components/shell/i18n"
import { cn } from "@/lib/utils"

/**
 * SPEC 027 · a mandatory stage of the Fluxo (one with a `kind`: Solicitação, Emissão, Aceite no campo,
 * Entrega, Aceite da área). The neutral "Obrigatória" badge (it describes the model, not a permit's
 * state) and an ⓘ that says what the stage is for, why every permit needs it and what may change in it.
 * Its role line keeps the stage recognisable after it is renamed: the rules follow `kind`, never the name.
 * `kind="dados"` is the model editor's fixed first stage (Escopo, the permit header): not a
 * stored stage, so it cannot be renamed either.
 */
export function MandatoryStage({ kind, name, className }: { kind: StageKind | "dados"; name: string; className?: string }) {
  const { t } = useT()
  return (
    <span className={cn("flex items-center gap-0.5", className)}>
      <Badge variant="secondary" className="gap-1"><LockIcon className="size-3" aria-hidden />{t("fe.mandatory")}</Badge>
      <InfoTip label={t("fe.whyAria", { name })}>
        <span className="flex flex-col gap-1.5">
          <span className="type-label">{t(`fe.role.${kind}`)}</span>
          <span>{t(`fe.why.${kind}`)}</span>
          <span className="type-meta">{t(kind === "dados" ? "fe.whyCanDados" : "fe.whyCan")}</span>
        </span>
      </InfoTip>
    </span>
  )
}

/**
 * SPEC 030 · a free stage (no `kind`): which state the PT is in while it is the current one (it never
 * changes the state) and an ⓘ with how it works, how to make it optional per permit and what it does
 * not hold (the electrical module's fields). Text, not a badge: it describes where the stage sits.
 */
export function FreeStage({ phase, name, className }: { phase: FreeStagePhase; name: string; className?: string }) {
  const { t } = useT()
  return (
    <span className={cn("flex items-center gap-0.5", className)}>
      <span className="type-meta">{t(`fe.phase.${phase}`)}</span>
      <InfoTip label={t("fe.freeAria", { name })}>
        <span className="flex flex-col gap-1.5">
          <span className="type-label">{t("fe.freeRole")}</span>
          <span>{t(`fe.phaseWhy.${phase}`)}</span>
          <span>{t("fe.freeWhy")}</span>
          {phase !== "em_analise" && <span>{t("fe.freeElectrical")}</span>}
          {phase === "ativa" && <span className="type-meta">{t("fe.freeHandBack")}</span>}
        </span>
      </InfoTip>
    </span>
  )
}
