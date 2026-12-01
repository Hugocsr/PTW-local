/** Escopo: where and on what a permit of this model may be issued, the window limit and the equipment rule. */
import { useState } from "react"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { NumberInput } from "../NumberInput"
import { maxWindowText } from "@/core/windowLimit"
import { PageSection } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { useRegistry } from "@/registry/store"
import { type TemplateContent } from "@/registry/types"
import { assetIcon, locationIcon, ToggleField } from "../common"
import { PickList } from "../PickList"

/* =============================================================== */
/*  Escopo: where and on what a permit of this model may be issued */
/* =============================================================== */

export function Scope({ tpl, set, disabled }: { tpl: TemplateContent; set: (patch: Partial<TemplateContent>) => void; disabled: boolean }) {
  const { state } = useRegistry()
  const { t } = useT()
  const { locationTypes, assetTypes, workTypes } = state
  return (
    <>
      <PageSection title={t("ms.locationTypes")}>
        {disabled ? <ReadList items={locationTypes.filter((lt) => tpl.locationTypeIds.includes(lt.id)).map((lt) => ({ id: lt.id, label: lt.label, icon: locationIcon(lt) }))} /> : <PickList
          ariaLabel={t("ms.locationTypesAria")} addLabel={t("ms.addLocationType")} empty={t("ms.pickLocationType")} invalid
          options={locationTypes.map((lt) => ({ id: lt.id, label: lt.label, icon: locationIcon(lt) }))}
          value={tpl.locationTypeIds} onChange={(v) => set({ locationTypeIds: v })}
        />}
      </PageSection>
      <PageSection title={t("ms.assetTypes")}>
        {disabled ? <ReadList items={assetTypes.filter((at) => tpl.assetTypeIds.includes(at.id)).map((at) => ({ id: at.id, label: at.label, icon: assetIcon(at) }))} /> : <PickList
          ariaLabel={t("ms.assetTypesAria")} addLabel={t("ms.addAssetType")} empty={t("ms.pickAssetType")} invalid
          options={assetTypes.map((at) => ({ id: at.id, label: at.label, icon: assetIcon(at) }))}
          value={tpl.assetTypeIds} onChange={(v) => set({ assetTypeIds: v })}
        />}
      </PageSection>
      <PageSection title={t("ms.workTypes")}>
        {disabled ? <ReadList items={workTypes.filter((wt) => tpl.workTypeIds.includes(wt.id)).map((wt) => ({ id: wt.id, label: wt.label }))} /> : <PickList
          ariaLabel={t("ms.workTypesAria")} addLabel={t("ms.addWorkType")} empty={t("ms.pickWorkType")} invalid
          options={workTypes.filter((wt) => wt.active || tpl.workTypeIds.includes(wt.id)).map((wt) => ({ id: wt.id, label: wt.label }))}
          value={tpl.workTypeIds} onChange={(v) => set({ workTypeIds: v })}
        />}
        <p className="type-meta">{t("ms.workTypesHelp")}</p>
      </PageSection>
    </>
  )
}

/** The chosen types of a version no one can change: plain rows, no picker and no ×. */
function ReadList({ items }: { items: { id: string; label: string; icon?: React.ComponentType<{ className?: string }> }[] }) {
  const { t } = useT()
  if (items.length === 0) return <p className="type-meta">{t("ms.readNone")}</p>
  return (
    <ul className="flex flex-col divide-y border-y">
      {items.map((o) => (
        <li key={o.id} className="flex min-h-11 items-center gap-2 type-body md:min-h-9">
          {o.icon && <o.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}{o.label}
        </li>
      ))}
    </ul>
  )
}

/**
 * The longest work window a permit of this version may have (R3, PTW31: checked at Enviar, at the
 * Emissão and at Prorrogar). Typed in hours or days; empty = no limit; shown as "até 3 dias".
 */
export function WindowLimit({ hours, disabled, onChange }: { hours: number | null; disabled: boolean; onChange: (h: number | null) => void }) {
  const { t } = useT()
  const [unit, setUnit] = useState<"horas" | "dias">(hours !== null && hours % 24 === 0 ? "dias" : "horas")
  const shown = hours === null ? undefined : unit === "dias" ? hours / 24 : hours
  const put = (n: number | undefined, u = unit) => onChange(n === undefined || n <= 0 ? null : u === "dias" ? n * 24 : n)
  return (
    <PageSection title={t("ms.workWindow")}>
      {disabled ? (
        <p className="type-body">{hours === null ? t("ms.noMaxWindow") : t("ms.maxWindowIs", { text: maxWindowText(hours) })}</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ver-max-window">{t("ms.maxWindowLabel")}</Label>
          <div className="flex flex-wrap items-start gap-2">
            <NumberInput id="ver-max-window" value={shown} decimals={0} onChange={(n) => put(n)} describedBy="ver-max-window-help" className="w-28" />
            <ToggleGroup type="single" variant="outline" spacing={0} value={unit} aria-label={t("ms.windowUnit")} className="w-fit"
              onValueChange={(v) => { if (!v) return; const u = v as typeof unit; setUnit(u); if (shown !== undefined) put(shown, u) }}>
              <ToggleGroupItem value="horas" className="min-h-11 px-4 data-[state=on]:border-primary data-[state=on]:bg-primary-soft data-[state=on]:text-primary-hover data-[state=on]:font-semibold md:min-h-9">{t("ms.hours")}</ToggleGroupItem>
              <ToggleGroupItem value="dias" className="min-h-11 px-4 data-[state=on]:border-primary data-[state=on]:bg-primary-soft data-[state=on]:text-primary-hover data-[state=on]:font-semibold md:min-h-9">{t("ms.days")}</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <p id="ver-max-window-help" className="type-meta">{hours === null ? t("ms.windowEmptyHelp") : `${cap(maxWindowText(hours))}, ${t("ms.windowHelpTail")}`}</p>
        </div>
      )}
    </PageSection>
  )
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * "Prende o equipamento" (template_version.holds_equipment): off, a permit of this version neither
 * holds its equipment nor is blocked by another open PT on it (e.g. disabling an interlock).
 */
export function HoldsEquipment({ holds, disabled, onChange }: { holds: boolean; disabled: boolean; onChange: (v: boolean) => void }) {
  const { t } = useT()
  return (
    <PageSection title={t("ms.equipment")}>
      {disabled ? (
        <div className="flex flex-col gap-1">
          <p className="type-body">{holds ? t("ms.holdsOn") : t("ms.holdsOff")}</p>
          {!holds && <p className="type-meta">{t("ms.holdsOffNote")}</p>}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <ToggleField label={t("ms.holdsLabel")} checked={holds} onChange={onChange} />
          <p className="type-meta">{t("ms.holdsHelp")}</p>
        </div>
      )}
    </PageSection>
  )
}
