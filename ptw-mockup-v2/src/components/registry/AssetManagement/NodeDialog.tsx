import { useId, useMemo, useState } from "react"
import { toast } from "sonner"
import { AREA_FIELDS, EQUIPMENT_FIELDS, formValues, PLANT_FIELDS, PROTECTION_FIELDS, protectionOf, sheetFrom, sheetProblems, type AttrField, type Protection } from "@/core/assetAttrs"
import { levelType, locationKind, partOfKindIds, plantsOf } from "@/core/assetTree"
import { byId } from "@/core/indexes"
import { useData, useLocationAssets } from "@/data/hooks"
import { locationPath, newId, useRegistry } from "@/registry/store"
import type { Asset, Location, RecordAttrs } from "@/registry/types"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useT } from "@/components/shell/i18n"
import { FormDialog, SelectField, TextField } from "../forms"
import { PickList } from "../PickList"
import { DateInput } from "../DateInput"
import { AssetIcon } from "@/components/shell/TypeIcon"

/** What the dialog creates or edits (SGI · Nova planta / Nova área / Novo equipamento / Equip. aninhado). */
export type NodeDialogMode =
  | { level: "planta"; existing?: Location }
  | { level: "area"; existing?: Location; plantId?: string }
  | { level: "equip"; existing?: Asset; areaId?: string; parentAssetId?: string }

const NO_PROTECTION: Protection = { tipo: "", principio: "", bypass: "", sistema: "", classeRisco: "", protegidos: [] }
const grid = "grid gap-x-4 gap-y-4 sm:grid-cols-2"

/** The plant type is the one whose systemKey (or name) says "planta"; every other location type can be an area's. */
const locationKindOfType = (ty: { systemKey?: string | null; label: string }) =>
  ty.systemKey === "planta" || /^planta$/i.test(ty.label.trim()) ? "planta" : "area"

export function NodeDialog({ mode, onClose, onSaved }: { mode: NodeDialogMode; onClose: () => void; onSaved: (id: string) => void }) {
  const { t } = useT()
  const { state, upsert, update, addType, now } = useRegistry()
  const port = useData()
  const existing = mode.existing
  const fields: readonly AttrField[] = mode.level === "planta" ? PLANT_FIELDS : mode.level === "area" ? AREA_FIELDS : EQUIPMENT_FIELDS
  const nestedIn = mode.level === "equip" && mode.parentAssetId ? byId(state.assets, mode.parentAssetId) : undefined
  const startArea = mode.level === "equip" ? (existing as Asset | undefined)?.locationIds[0] ?? (nestedIn?.locationIds[0] ?? mode.areaId ?? "") : ""
  // SPEC 004: the plant is the root of the area's chain (never an intermediate area), whatever opened the dialog.
  const rootOf = (locId: string) => locId ? locationPath(state.locations, locId)[0]?.id ?? "" : ""
  const startPlant = mode.level === "area" ? ((existing as Location | undefined)?.parentId ?? mode.plantId ?? "") : rootOf(startArea)

  const [name, setName] = useState(existing?.name ?? "")
  const [code, setCode] = useState(existing?.code ?? "")
  const [active, setActive] = useState(existing ? existing.status !== "inativo" : true)
  const [plantId, setPlantId] = useState(startPlant)
  const [areaId, setAreaId] = useState(startArea)
  const areaTypes = state.locationTypes.filter((ty) => locationKindOfType(ty) !== "planta")
  const defaultAreaType = levelType(state.locationTypes, "area")?.id ?? ""
  const [typeId, setTypeId] = useState(mode.level === "equip" ? (existing as Asset | undefined)?.typeId ?? ""
    : mode.level === "area" ? (existing as Location | undefined)?.typeId ?? defaultAreaType : "")
  const [values, setValues] = useState<Record<string, string>>(() => formValues(existing?.attrs, fields))
  const before = protectionOf(existing?.attrs)
  const [guard, setGuard] = useState(!!before)
  const [prot, setProt] = useState<Protection>(before ?? NO_PROTECTION)

  const plants = plantsOf(state.locations).filter((p) => locationKind(p, state.locationTypes) === "planta" && (p.status !== "inativo" || p.id === plantId))
  const areas = state.locations.filter((l) => l.parentId === plantId && (l.status !== "inativo" || l.id === areaId)).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
  const plantAssets = useLocationAssets(port.whole ? "" : plantId)
  const candidates = useMemo(() => {
    const under = new Set(state.locations.filter((l) => l.id === plantId || l.parentId === plantId).map((l) => l.id))
    const pool = port.whole ? state.assets.filter((a) => a.locationIds.some((l) => under.has(l))) : plantAssets.items
    return pool.filter((a) => a.id !== existing?.id).map((a) => ({ id: a.id, label: a.name, detail: a.code }))
  }, [port.whole, state.assets, state.locations, plantId, plantAssets.items, existing?.id])

  const problems = sheetProblems(fields, values)
  const protProblems = guard ? sheetProblems(PROTECTION_FIELDS, prot as unknown as Record<string, string>) : {}
  const list = mode.level === "equip" ? state.assets : state.locations
  const taken = !!code.trim() && list.some((r) => r.code.toLowerCase() === code.trim().toLowerCase() && r.id !== existing?.id)
  const missing = [
    !name.trim() && t("am.fName"), !code.trim() && (mode.level === "equip" ? t("am.fCodeTag") : t("am.code")),
    mode.level !== "planta" && !plantId && t("am.kind.planta"), mode.level === "equip" && !areaId && t("am.kind.area"), mode.level === "equip" && !typeId && t("am.type"),
    mode.level === "area" && !typeId && !!areaTypes.length && t("am.type"),
  ].filter((x): x is string => !!x)
  const valid = missing.length === 0 && !taken && [...name.trim()].length <= 200 && [...code.trim()].length <= 64 && !Object.keys(problems).length && !Object.keys(protProblems).length
  // SPEC 004: an area only receives PTs of models whose scope accepts its type; say how many do.
  const acceptingModels = mode.level === "area" && typeId
    ? state.templates.filter((tpl) => tpl.versions.some((v) => v.status === "ativa" && v.locationTypeIds.includes(typeId))).length : 0
  const typeName = state.locationTypes.find((ty) => ty.id === typeId)?.label ?? ""
  const modelsHint = !typeId ? undefined : acceptingModels
    ? t(acceptingModels === 1 ? "am.modelsAcceptOne" : "am.modelsAcceptMany", { n: acceptingModels, type: typeName })
    : t("am.noModelsAccept")

  /** The location type of a level; created (with its icon) the first time the plant uses it. */
  const levelTypeId = async (kind: "planta" | "area"): Promise<string | null> => {
    const found = levelType(port.registry.get().locationTypes, kind)
    if (found) return found.id
    if (!await addType("locationTypes", kind === "planta" ? "Planta" : "Área")) return null
    return levelType(port.registry.get().locationTypes, kind)?.id ?? null
  }

  const save = async () => {
    const attrs: RecordAttrs = sheetFrom(existing?.attrs, fields, values, mode.level === "equip" && guard ? prot : null)
    const status = active ? (existing?.status === "em_revisao" ? "em_revisao" : "ativo") : "inativo"
    if (mode.level !== "equip") {
      const kind = mode.level
      if (existing) {
        const ok = await update<Location>("locations", existing.id, (l) => ({ ...l, name: name.trim(), code: code.trim(), status, attrs, parentId: kind === "area" ? plantId : l.parentId, typeId: kind === "area" && typeId ? typeId : l.typeId }))
        if (ok) { toast.success(t(kind === "planta" ? "am.plantUpdated" : "am.areaUpdated"), { description: name.trim() }); onSaved(existing.id) }
        return
      }
      const levelId = kind === "area" && typeId ? typeId : await levelTypeId(kind)
      if (!levelId) return
      const item: Location = { id: newId(), unitId: state.units[0].id, revision: 1, updatedAt: now(), origin: "manual", status, parentId: kind === "area" ? plantId : null, typeId: levelId, code: code.trim(), name: name.trim(), aliases: [], attrs }
      if (await upsert("locations", item)) { toast.success(t(kind === "planta" ? "am.plantCreated" : "am.areaCreated"), { description: item.name }); onSaved(item.id) }
      return
    }
    if (existing) {
      const a = existing as Asset
      const ok = await update<Asset>("assets", a.id, (x) => ({ ...x, name: name.trim(), code: code.trim(), status, typeId, attrs, locationIds: nestedIn ? x.locationIds : [areaId, ...x.locationIds.filter((l) => l !== a.locationIds[0] && l !== areaId)] }))
      if (ok) { toast.success(t("am.equipUpdated"), { description: code.trim() }); onSaved(a.id) }
      return
    }
    const item: Asset = { id: newId(), unitId: state.units[0].id, revision: 1, updatedAt: now(), origin: "manual", status, typeId, code: code.trim(), name: name.trim(), aliases: [], locationIds: [areaId], attrs }
    if (!await upsert("assets", item)) return
    if (nestedIn) {
      const kind = partOfKindIds(state.relationKinds)[0]
      if (!kind) toast.error(t("am.nestNoRelation"))
      else if (!await upsert("relations", { id: newId(), fromId: item.id, toId: nestedIn.id, kindId: kind })) return
    }
    toast.success(t("am.equipCreated"), { description: item.code })
    onSaved(item.id)
  }

  const set = (k: string) => (v: string) => setValues((s) => ({ ...s, [k]: v }))
  return (
    <FormDialog open wide onOpenChange={(o) => !o && onClose()} title={existing ? t(`am.dlg.${mode.level}.edit`) : nestedIn ? t("am.dlg.nestedTitle") : t(`am.dlg.${mode.level}.title`)}
      description={t(`am.dlg.${mode.level}.sub`)} meta={nestedIn ? t("am.dlg.nestedMeta", { name: nestedIn.name, code: nestedIn.code }) : t(`am.dlg.${mode.level}.sub`)}
      valid={valid} missing={missing} submitLabel={existing ? t("am.saveChanges") : t(`am.dlg.${mode.level}.save`)} onSubmit={save}>
      <div className={grid}>
        {nestedIn && (
          <Field className="sm:col-span-2">
            <FieldLabel>{t("am.parentEquipLabel")}</FieldLabel>
            <p className="flex min-h-11 items-center gap-2 rounded-md border bg-muted/50 px-3 type-body md:min-h-9" aria-label={t("am.parentEquipAria", { code: nestedIn.code, name: nestedIn.name })}>
              <AssetIcon id={nestedIn.id} className="size-4 text-muted-foreground" />
              <span className="font-mono text-sm">{nestedIn.code}</span><span className="text-muted-foreground">·</span><span className="min-w-0 truncate">{nestedIn.name}</span>
            </p>
            <FieldDescription>{t("am.nestedHelp")}</FieldDescription>
          </Field>
        )}
        {mode.level !== "planta" && (
          <SelectField label={t("am.kind.planta")} value={plantId} onChange={(v) => { setPlantId(v); setAreaId("") }} placeholder={t("am.selectEllipsis")} disabled={!!nestedIn}
            options={plants.map((p) => ({ value: p.id, label: p.name }))} description={nestedIn ? t("am.inheritedFromParent") : undefined} />
        )}
        {mode.level === "equip" && (
          <SelectField label={t("am.kind.area")} value={areaId} onChange={setAreaId} placeholder={plantId ? t("am.selectEllipsis") : t("am.pickPlantFirst")} disabled={!!nestedIn}
            options={areas.map((a) => ({ value: a.id, label: a.name }))} description={nestedIn ? t("am.inheritedFromParent") : undefined} />
        )}
        <TextField label={mode.level === "equip" ? t("am.fName") : mode.level === "planta" ? t("am.plantName") : t("am.areaName")} value={name} onChange={setName}
          placeholder={mode.level === "planta" ? t("am.phPlantName") : mode.level === "area" ? t("am.phAreaName") : t("am.phEquipName")} />
        <TextField label={mode.level === "equip" ? t("am.fCodeTag") : t("am.code")} value={code} onChange={setCode} placeholder={mode.level === "planta" ? t("am.phPlantCode") : mode.level === "area" ? t("am.phAreaCode") : t("am.phEquipCode")}
          error={taken ? t("am.codeTaken") : [...code.trim()].length > 64 ? t("am.max64") : undefined}
          description={mode.level === "equip" ? t("am.codeUniqueEditable") : undefined} />
        {mode.level === "area" && areaTypes.length > 0 && (
          <SelectField label={t("am.type")} value={typeId} onChange={setTypeId} placeholder={t("am.selectEllipsis")} description={modelsHint}
            options={areaTypes.filter((ty) => ty.active || ty.id === typeId).map((ty) => ({ value: ty.id, label: ty.label }))} />
        )}
        {mode.level === "equip" && (
          <SelectField label={t("am.type")} value={typeId} onChange={setTypeId} placeholder={state.assetTypes.some((ty) => ty.active) ? t("am.selectEllipsis") : t("am.registerTypesHint")}
            options={state.assetTypes.filter((ty) => ty.active || ty.id === typeId).map((ty) => ({ value: ty.id, label: ty.label }))} />
        )}
        {fields.map((f) => <SheetField key={f.key} field={f} value={values[f.key] ?? ""} onChange={set(f.key)} error={problems[f.key]} />)}
      </div>
      {mode.level === "equip" && (
        <div className="flex flex-col gap-4 rounded-lg border bg-surface-canvas p-4">
          <Toggle label={t("am.protToggle")} checked={guard} onChange={setGuard} help={t("am.protToggleHelp")} />
          {guard && (
            <div className={grid}>
              {PROTECTION_FIELDS.map((f) => (
                <SheetField key={f.key} field={f} value={prot[f.key as keyof Omit<Protection, "protegidos">]} error={protProblems[f.key]}
                  onChange={(v) => setProt((p) => ({ ...p, [f.key]: v }))} />
              ))}
              <Field className="sm:col-span-2">
                <FieldLabel>{t("am.protOthers")}</FieldLabel>
                <PickList options={candidates} value={prot.protegidos} onChange={(ids) => setProt((p) => ({ ...p, protegidos: ids }))}
                  addLabel={t("am.pickEquip")} ariaLabel={t("am.protectedEquipAria")} empty={t("am.protectedEquipEmpty")} />
              </Field>
            </div>
          )}
        </div>
      )}
      <Toggle label={mode.level === "equip" ? t("am.equipActive") : mode.level === "planta" ? t("am.plantActive") : t("am.areaActive")} checked={active} onChange={setActive}
        help={active ? undefined : t("am.inactiveHelp")} />
    </FormDialog>
  )
}

function SheetField({ field, value, onChange, error }: { field: AttrField; value: string; onChange: (v: string) => void; error?: string }) {
  const { t } = useT()
  const id = useId()
  if (field.kind === "select") {
    const options = field.options ?? []
    return <div className={cn(field.full && "sm:col-span-2")}><SelectField label={field.label} value={value} onChange={onChange} placeholder={t("am.selectEllipsis")} description={field.help}
      options={value && !options.some((o) => o.value === value) ? [...options, { value, label: value }] : [...options]} error={error} /></div>
  }
  if (field.kind === "textarea") {
    return (
      <Field className={cn(field.full && "sm:col-span-2")}>
        <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
        <Textarea id={id} value={value} placeholder={field.placeholder} maxLength={field.maxLength} onChange={(e) => onChange(e.target.value)} rows={3} aria-invalid={!!error || undefined} />
        {error && <p className="type-meta text-st-stop-fg">{error}</p>}
        {field.help && <FieldDescription>{field.help}</FieldDescription>}
      </Field>
    )
  }
  if (field.kind === "date") {
    // dd/mm/aaaa with its own mask (SGI P19: never the browser's mm/dd/aaaa); stored as AAAA-MM-DD.
    return (
      <Field className={cn(field.full && "sm:col-span-2")}>
        <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
        <DateInput id={id} value={value || undefined} onChange={(v) => onChange(v ?? "")} invalid={!!error} label={field.label} />
        {error && <p className="type-meta text-st-stop-fg">{error}</p>}
        {field.help && <FieldDescription>{field.help}</FieldDescription>}
      </Field>
    )
  }
  return <div className={cn(field.full && "sm:col-span-2")}><TextField label={field.label} value={value} onChange={onChange} placeholder={field.placeholder}
    description={field.help} error={error} maxLength={field.maxLength} /></div>
}

function Toggle({ label, checked, onChange, help }: { label: string; checked: boolean; onChange: (v: boolean) => void; help?: string }) {
  const id = useId()
  return (
    <div className="flex items-start gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5" />
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="text-sm font-semibold">{label}</label>
        {help && <p className="type-meta">{help}</p>}
      </div>
    </div>
  )
}
