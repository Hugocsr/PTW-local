/** Escopo: where and on what a permit of this model may be issued, the window limit and the equipment rule. */
import { useId, useState } from "react"
import { cn } from "cn"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { NumberInput } from "../NumberInput"
import { PageSection } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { useRegistry } from "@/registry/store"
import { type TemplateContent } from "@/registry/types"
import { assetIcon, locationIcon } from "../common"
import { PickList } from "../PickList"

/* =============================================================== */
/*  Escopo: where and on what a permit of this model may be issued */
/* =============================================================== */

export function Scope({ tpl, set, disabled, showErrors }: { tpl: TemplateContent; set: (patch: Partial<TemplateContent>) => void; disabled: boolean; showErrors?: boolean }) {
  const { state } = useRegistry()
  const { t } = useT()
  const { locationTypes, assetTypes, workTypes } = state
  return (
    // Os três tipos são campos do Escopo (rótulo type-field colado ao combobox, como "Descrição da versão"),
    // não seções com título grande.
    <>
      {disabled ? (
        <ReadField label={t("ms.locationTypes")}><ReadList items={locationTypes.filter((lt) => tpl.locationTypeIds.includes(lt.id)).map((lt) => ({ id: lt.id, label: lt.label, icon: locationIcon(lt) }))} /></ReadField>
      ) : (
        <PickList required invalid={showErrors && tpl.locationTypeIds.length === 0} label={t("ms.locationTypes")} ariaLabel={t("ms.locationTypesAria")} addLabel={t("ms.addLocationType")} empty={t("ms.pickLocationType")}
          options={locationTypes.map((lt) => ({ id: lt.id, label: lt.label, icon: locationIcon(lt) }))}
          value={tpl.locationTypeIds} onChange={(v) => set({ locationTypeIds: v })}
        />
      )}
      {disabled ? (
        <ReadField label={t("ms.assetTypes")}><ReadList items={assetTypes.filter((at) => tpl.assetTypeIds.includes(at.id)).map((at) => ({ id: at.id, label: at.label, icon: assetIcon(at) }))} /></ReadField>
      ) : (
        <PickList required invalid={showErrors && tpl.assetTypeIds.length === 0} label={t("ms.assetTypes")} ariaLabel={t("ms.assetTypesAria")} addLabel={t("ms.addAssetType")} empty={t("ms.pickAssetType")}
          options={assetTypes.map((at) => ({ id: at.id, label: at.label, icon: assetIcon(at) }))}
          value={tpl.assetTypeIds} onChange={(v) => set({ assetTypeIds: v })}
        />
      )}
      {disabled ? (
        <ReadField label={t("ms.workTypes")}><ReadList items={workTypes.filter((wt) => tpl.workTypeIds.includes(wt.id)).map((wt) => ({ id: wt.id, label: wt.label }))} /></ReadField>
      ) : (
        <PickList required invalid={showErrors && tpl.workTypeIds.length === 0} label={t("ms.workTypes")} ariaLabel={t("ms.workTypesAria")} addLabel={t("ms.addWorkType")} empty={t("ms.pickWorkType")} help={t("ms.workTypesHelp")}
          options={workTypes.filter((wt) => wt.active || tpl.workTypeIds.includes(wt.id)).map((wt) => ({ id: wt.id, label: wt.label }))}
          value={tpl.workTypeIds} onChange={(v) => set({ workTypeIds: v })}
        />
      )}
    </>
  )
}

/** Campo em modo leitura: rótulo-título (type-section, com um pouco mais de peso que o rótulo de edição) acima do conteúdo. */
function ReadField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="type-section text-foreground">{label}</span>
      {children}
    </div>
  )
}

/** The chosen types of a version no one can change: plain rows, no picker and no ×. */
function ReadList({ items }: { items: { id: string; label: string; icon?: React.ComponentType<{ className?: string }> }[] }) {
  const { t } = useT()
  if (items.length === 0) return <p className="type-meta">{t("ms.readNone")}</p>
  return (
    <ul className="flex flex-col divide-y border-b">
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
  // "até N horas/dias" traduzido (a função do núcleo é pt, só para a mensagem de regra PTW31).
  const upTo = (n: number, u: "horas" | "dias") =>
    u === "dias" ? t(n === 1 ? "ms.upToDay" : "ms.upToDays", { n }) : t(n === 1 ? "ms.upToHour" : "ms.upToHours", { n })
  return (
    // Campo do Escopo (sem o título de seção "Janela de trabalho"): só o rótulo "Prazo máximo da janela".
    <div className="flex flex-col gap-2">
      {disabled ? (
        <>
          <span className="type-section text-foreground">{t("ms.maxWindowLabel")}</span>
          <p className="type-body">{hours === null || shown === undefined ? t("ms.noMaxWindow") : cap(upTo(shown, unit))}</p>
        </>
      ) : (
        <>
          {/* Rótulo na gramática do formulário (type-field, 20px de linha): não cola no campo como o Label puro. */}
          <Label htmlFor="ver-max-window" className="contents"><span className="type-field text-foreground">{t("ms.maxWindowLabel")}</span></Label>
          {/* Separados: campo de número (menos/mais nas pontas) e a unidade (Horas/Dias) como Select ao lado. */}
          <div className="flex flex-wrap items-start gap-3">
            <NumberInput id="ver-max-window" value={shown} decimals={0} step={1} onChange={(n) => put(n)} describedBy="ver-max-window-help" className="w-36" />
            <Select value={unit} onValueChange={(v) => { const u = v as typeof unit; setUnit(u); if (shown !== undefined) put(shown, u) }}>
              <SelectTrigger aria-label={t("ms.windowUnit")} className="w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="horas">{t("ms.hours")}</SelectItem>
                <SelectItem value="dias">{t("ms.days")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p id="ver-max-window-help" className="type-meta">{hours === null || shown === undefined ? t("ms.windowEmptyHelp") : `${cap(upTo(shown, unit))}, ${t("ms.windowHelpTail")}`}</p>
        </>
      )}
    </div>
  )
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * "Prende o equipamento" (template_version.holds_equipment): off, a permit of this version neither
 * holds its equipment nor is blocked by another open PT on it (e.g. disabling an interlock).
 */
export function HoldsEquipment({ holds, disabled, onChange }: { holds: boolean; disabled: boolean; onChange: (v: boolean) => void }) {
  const { t } = useT()
  const switchId = useId()
  return (
    <PageSection title={t("ms.equipment")}>
      {disabled ? (
        // Leitura espelha o card de edição: rótulo da reserva + estado atual e sua explicação, sem o toggle.
        <div className="flex flex-col gap-1">
          <p className="type-section text-foreground">{t("ms.holdsLabel")}</p>
          <p className="type-body text-muted-foreground">
            <span className="font-medium">{holds ? t("ms.holdsStateOn") : t("ms.holdsStateOff")}:</span> {holds ? t("ms.holdsHelpOn") : t("ms.holdsHelpOff")}
          </p>
        </div>
      ) : (
        // Card de ponta a ponta (borda stroke, fundo do card): toggle à esquerda (perto do mouse que
        // desce dos campos), depois título + subtítulo.
        <div className="rounded-lg border border-border bg-card p-4">
          {/* Toggle e título na mesma linha, centrados (eixo do switch = eixo do título). */}
          <div className="flex items-center gap-3">
            <Switch id={switchId} checked={holds} onCheckedChange={onChange} className="shrink-0" />
            <Label htmlFor={switchId} className="type-section cursor-pointer text-foreground">{t("ms.holdsLabel")}</Label>
          </div>
          {/* Um texto por vez (o do estado atual), indentado sob o título (pl-11 = switch + gap). Os dois
              ocupam a mesma célula do grid e o inativo fica invisível: a altura é sempre a do texto maior,
              então o card não muda de altura ao ligar/desligar. */}
          <div className="mt-1.5 grid pl-11">
            <p className={cn("type-body col-start-1 row-start-1 text-muted-foreground", !holds && "invisible")}>
              <span className="font-medium">{t("ms.holdsStateOn")}:</span> {t("ms.holdsHelpOn")}
            </p>
            <p className={cn("type-body col-start-1 row-start-1 text-muted-foreground", holds && "invisible")}>
              <span className="font-medium">{t("ms.holdsStateOff")}:</span> {t("ms.holdsHelpOff")}
            </p>
          </div>
        </div>
      )}
    </PageSection>
  )
}
