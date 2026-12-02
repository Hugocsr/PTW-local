import { LockIcon } from "lucide-react"
import type { StageKind } from "@/registry/modelTypes"
import { Badge } from "@/components/ui/badge"
import { InfoTip } from "@/components/shell/InfoTip"
import { useT } from "@/components/shell/i18n"
import { cn } from "@/lib/utils"

/**
 * SPEC 027 · a mandatory stage of the Fluxo (one with a `kind`: Solicitação, Emissão, Aceite no campo,
 * Entrega, Aceite da área). The neutral "Obrigatória" badge (it describes the model, not a permit's
 * state) and an ⓘ that says what the stage is for, why every permit needs it and what may change in it.
 * Its role line keeps the stage recognisable after it is renamed: the rules follow `kind`, never the name.
 */
export function MandatoryStage({ kind, name, className }: { kind: StageKind; name: string; className?: string }) {
  const { t } = useT()
  return (
    <span className={cn("flex items-center gap-0.5", className)}>
      <Badge variant="outline" className="gap-1"><LockIcon className="size-3" aria-hidden />{t("fe.mandatory")}</Badge>
      <InfoTip label={t("fe.whyAria", { name })}>
        <span className="flex flex-col gap-1.5">
          <span className="type-label">{t(`fe.role.${kind}`)}</span>
          <span>{t(`fe.why.${kind}`)}</span>
          <span className="type-meta">{t("fe.whyCan")}</span>
        </span>
      </InfoTip>
    </span>
  )
}
