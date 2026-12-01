/** Screens 2-3: a model (its versions) and a version (tabs + side panel). */
import { useState } from "react"
import { CheckCircle2Icon, CircleCheckIcon, BracesIcon, FileInputIcon, FlaskConicalIcon, MapPinIcon, OctagonXIcon, PencilIcon, PlusIcon, Trash2Icon, WorkflowIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { JsonView } from "../JsonView"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Narrow, Page, PageHeader, PageSection, PropertyList, SidePanel } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { cn } from "@/lib/utils"
import { useSim } from "@/sim/SimProvider"
import { useRegistry } from "@/registry/store"
import type { PermitTemplate, TemplateVersion } from "@/registry/types"
import { copyVersion } from "@/core/templateVersions"
import { DeferredText } from "../DeferredText"
import { DataTable } from "../DataTable"
import { FlowEditor } from "../FlowEditor"
import { DownBanner } from "../../work/state"
import { FlowReadOnly } from "../FlowReadOnly"
import { useLatest, type SetTpl } from "../FormEditor"
import { SourceContext, SuggestedBadge } from "../origem"
import { countItems } from "@/core/form"
import { TONE_BLOCK, TONE_TEXT } from "@/components/shell/Status"
import { HoldsEquipment, Scope, WindowLimit } from "./ModelSettings"
import { TryPanel } from "./TryPanel"
import { NameDialog } from "./list"
import { VERSION_ORIGIN, VERSION_STATUS, VersionBadge, OriginLabel, activeOf, latestOf, plural, problems, shortDate } from "./shared"

/** Escopo: where and on what. Fluxo: per stage, what is filled in and who signs. Testar: all of it together. */
export type Tab = "escopo" | "fluxo" | "test" | "json"
const TABS: Record<Tab, { titleKey: string; icon: typeof WorkflowIcon }> = {
  escopo: { titleKey: "md.tab.escopo", icon: MapPinIcon },
  fluxo: { titleKey: "md.tab.fluxo", icon: WorkflowIcon },
  test: { titleKey: "md.tab.test", icon: FlaskConicalIcon },
  json: { titleKey: "md.tab.json", icon: BracesIcon },
}

export function ModelDetail({ tpl, onBack, onImport, initialVersion = null }: { tpl: PermitTemplate; onBack: () => void; onImport: () => void; initialVersion?: string | null }) {
  const { state, upsert, removeTemplate, now } = useRegistry()
  const { t } = useT()
  const { today, serverDown, now: simNow, canEditModels } = useSim()
  /** The model as last rendered: "Desfazer" on a toast patches what is there now, not a stale copy. */
  const live = useLatest(tpl)
  // A versão aberta vem da rota (initialVersion): a tela é remontada por chave quando ela muda, então não há estado local dela.
  const verId = initialVersion
  const [tab, setTab] = useState<Tab>("escopo")
  const [renaming, setRenaming] = useState(false)
  const ver = tpl.versions.find((v) => v.id === verId) ?? null
  const hasHistory = tpl.versions.some((v) => v.status !== "rascunho")
  const base = activeOf(tpl) ?? latestOf(tpl)

  const setVersions = (versions: TemplateVersion[]) => upsert("templates", { ...tpl, versions })
  const patchVersion = (id: string, patch: Partial<TemplateVersion>) => setVersions(tpl.versions.map((v) => (v.id === id ? { ...v, ...patch } : v)))
  const patchLive = (id: string, fn: (v: TemplateVersion) => Partial<TemplateVersion>) => {
    const cur = live.current
    if (cur.versions.some((v) => v.id === id)) upsert("templates", { ...cur, versions: cur.versions.map((v) => (v.id === id ? { ...v, ...fn(v) } : v)) })
  }
  // Abrir/fechar a versão é navegar: "#modelos/<id>/<versão>" ou "#modelos/<id>". O breadcrumb acompanha a rota.
  const openVersion = (id: string | null) => { window.location.hash = id ? `modelos/${tpl.id}/${id}` : `modelos/${tpl.id}` }

  /** Active and archived versions are history: never edited, only copied into a new draft. */
  /** New stage and signature ids (unique in the unit); item ids stay, so answers keep their meaning. */
  const newVersion = async (from: TemplateVersion) => {
    const number = Math.max(...tpl.versions.map((v) => v.number)) + 1
    const copy = copyVersion(from, number, now())
    if (!await setVersions([...tpl.versions, copy])) return
    openVersion(copy.id)
    toast.success(t("md.versionCreatedDraft", { n: number }))
  }
  /** Only one active version per model: activating archives the current one. */
  const activate = async (v: TemplateVersion) => {
    if (await setVersions(tpl.versions.map((x) => (x.id === v.id ? { ...x, status: "ativa", activatedAt: now() } : x.status === "ativa" ? { ...x, status: "arquivada" } : x)))) toast.success(t("md.versionActivated", { n: v.number }))
  }
  const removeDraft = async (v: TemplateVersion) => {
    if (!await setVersions(tpl.versions.filter((x) => x.id !== v.id))) return
    openVersion(null)
    toast(t("md.draftRemoved"), { description: t("templates.versionN", { n: v.number }) })
  }

  /* level 3: one version, tabs on the left, state and actions on the right (like the PT) */
  if (ver) {
    const draft = ver.status === "rascunho"
    /** Suggested by "Importar modelo": marked, with each element's origin, until it is activated. */
    const suggested = draft && ver.origin === "sugerida"
    const issues = problems(ver, state, today)
    const active = activeOf(tpl)
    const set: SetTpl = (patch) => (typeof patch === "function" ? patchLive(ver.id, patch) : patchVersion(ver.id, patch))
    // Without the server nothing is saved: the draft reads like history until it is back.
    const editable = draft && canEditModels && !serverDown
    const properties = (
      <PropertyList items={[
        { label: t("md.colDesc"), value: ver.note || "—" },
        { label: t("md.colOrigin"), value: <OriginLabel origin={ver.origin} /> },
        { label: t("md.createdAt"), value: shortDate(ver.createdAt) },
        ...(ver.activatedAt ? [{ label: t("md.activatedAt"), value: shortDate(ver.activatedAt) }] : []),
        { label: t("md.stages"), value: ver.stages.length },
        { label: t("md.signatures"), value: ver.stages.flatMap((x) => x.slots).length },
        { label: t("md.form"), value: `${plural(ver.form?.sections.length ?? 0, t("md.sectionOne"), t("md.sectionMany"))} · ${plural(countItems(ver.form), t("md.itemOne"), t("md.itemMany"))}` },
      ]} />
    )
    /* Situação → pendências → the one primary (DESIGN.md: state, then action). */
    const panel = (
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="type-label">{t("md.situacao")}</span>
          <span className="flex flex-wrap items-center gap-2 type-body">
            <VersionBadge status={ver.status} />
            {draft ? (issues.length
              ? <span className={cn("inline-flex items-center gap-1", TONE_TEXT.stop)}><OctagonXIcon className="size-4 shrink-0" aria-hidden />{plural(issues.length, t("md.issueOne"), t("md.issueMany"))} {t("md.toActivate")}</span>
              : <span className={cn("inline-flex items-center gap-1", TONE_TEXT.ok)}><CircleCheckIcon className="size-4 shrink-0" aria-hidden />{t("md.readyToActivate")}</span>)
              : ver.status === "ativa" ? t("md.since", { date: shortDate(ver.activatedAt ?? ver.createdAt) }) : t("md.readOnly")}
          </span>
        </div>
        {canEditModels && draft && issues.length > 0 && (
          <div className={cn("flex flex-col gap-2 rounded-lg border p-3", TONE_BLOCK.stop)} role="status">
            <ul className={cn("flex flex-col gap-1 type-meta", TONE_TEXT.stop)}>{issues.map((i) => <li key={i.text} className="flex items-start gap-1.5"><OctagonXIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />{i.text}</li>)}</ul>
            <div className="flex flex-wrap gap-2">
              {(["escopo", "fluxo"] as const).filter((k) => k !== tab && issues.some((i) => i.tab === k)).map((k) => (
                <Button key={k} variant="outline" className="h-11 w-fit bg-surface-row md:h-9" onClick={() => setTab(k)}>{t("md.fixIn", { tab: t(TABS[k].titleKey) })}</Button>
              ))}
            </div>
          </div>
        )}
        {canEditModels && draft && (
          <Popover>
            <PopoverTrigger asChild><Button className="h-11 w-full md:h-9" disabled={issues.length > 0 || serverDown}><CheckCircle2Icon data-icon="inline-start" />{t("md.activateVersion")}</Button></PopoverTrigger>
            <PopoverContent collisionPadding={16} className="flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2">
              <span className="type-body">{active ? t("md.activateExplainActive", { active: active.number, n: ver.number }) : t("md.activateExplainFirst", { n: ver.number })} {t("md.thenReadOnly")}</span>
              <Button className="min-h-11 md:min-h-9" onClick={() => activate(ver)}>{t("md.confirmActivation")}</Button>
            </PopoverContent>
          </Popover>
        )}
      </div>
    )
    return (
      <Page>
        <PageHeader back={{ label: tpl.name, onClick: () => openVersion(null) }} title={t("templates.versionN", { n: ver.number })}
          meta={<>
            <VersionBadge status={ver.status} />
            {suggested && <SuggestedBadge />}
            <span>{draft && canEditModels ? (serverDown ? t("md.noServerNote") : t("md.savedOnEdit")) : ver.status === "ativa" ? t("md.activeReadOnly", { date: shortDate(ver.activatedAt ?? ver.createdAt) }) : t("md.readOnly")}</span>
          </>}
          actions={canEditModels ? (!draft ? {
            primary: { label: t("md.newVersionFromThis"), icon: PlusIcon, disabled: serverDown, onClick: () => newVersion(ver) },
          } : tpl.versions.length > 1 ? {
            menu: [{
              label: t("md.removeDraft"), icon: Trash2Icon, destructive: true, disabled: serverDown,
              confirm: { what: t("templates.versionN", { n: ver.number }), detail: t("md.removeDraftDetail") }, onClick: () => removeDraft(ver),
            }],
          } : undefined) : undefined} />
        {serverDown && <DownBanner now={simNow} />}

        <SidePanel label={t("md.versionPanelAria")} actions={panel} properties={properties}>
          <div className="min-w-0 rounded-2xl border bg-card p-4 shadow-elev-2 md:p-6">
          <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="min-w-0 gap-4">
            <TabsList className="w-full sm:w-fit">
              {(Object.keys(TABS) as Tab[]).map((k) => {
                const Icon = TABS[k].icon
                return (
                  <TabsTrigger key={k} value={k}>
                    <Icon aria-hidden className="hidden sm:block" />
                    {t(TABS[k].titleKey)}
                  </TabsTrigger>
                )
              })}
            </TabsList>

            <TabsContent value="escopo">
              <Narrow size="list">
                {editable && (
                  <div className="flex flex-col gap-1.5 pb-4">
                    <Label htmlFor="ver-note">{t("md.versionDescLabel")}</Label>
                    <DeferredText id="ver-note" value={ver.note} maxLength={2000} onCommit={(note) => patchVersion(ver.id, { note })} placeholder={t("md.versionDescPlaceholder")} className="min-h-11 md:min-h-9" />
                  </div>
                )}
                <Scope tpl={ver} set={set} disabled={!editable} />
                <WindowLimit key={ver.id} hours={ver.maxWindowHours} disabled={!editable} onChange={(maxWindowHours) => patchVersion(ver.id, { maxWindowHours })} />
                <HoldsEquipment holds={ver.holdsEquipment} disabled={!editable} onChange={(holdsEquipment) => patchVersion(ver.id, { holdsEquipment })} />
                {/* The panel's properties show only from xl; below it they close the first tab. */}
                <PageSection title={t("md.versionSummary")} className="xl:hidden">{properties}</PageSection>
              </Narrow>
            </TabsContent>

            {/* A version no one can change is shown as text (FlowReadOnly), never as a disabled editor. */}
            <TabsContent value="fluxo" className="flex flex-col gap-4">
              {suggested && (
                <p className="flex flex-wrap items-center gap-2 type-meta">
                  <SuggestedBadge />{t("md.checkEachStage", { file: ver.importSource?.documentos[0] ? ` (${ver.importSource.documentos[0].arquivo})` : "" })}
                </p>
              )}
              <SourceContext.Provider value={ver.importSource ?? null}>
                {editable ? <FlowEditor tpl={ver} set={set} /> : <FlowReadOnly tpl={ver} />}
              </SourceContext.Provider>
            </TabsContent>
            <TabsContent value="json"><JsonView tpl={tpl} ver={ver} onImport={onImport} /></TabsContent>
            <TabsContent value="test"><TryPanel tpl={ver} head={{ templateId: tpl.id, name: tpl.name, version: ver.number, versionId: ver.id }} /></TabsContent>
          </Tabs>
          </div>
        </SidePanel>
      </Page>
    )
  }

  /* level 2: one model, its versions */
  return (
    <Page>
      <PageHeader back={{ label: t("nav.modelos"), onClick: onBack }} title={tpl.name}
        meta={t("md.modelSubtitle")}
        actions={canEditModels ? {
          primary: { label: t("md.newVersion"), icon: PlusIcon, disabled: serverDown, onClick: () => newVersion(base) },
          menu: [
            { label: t("md.rename"), icon: PencilIcon, disabled: serverDown, onClick: () => setRenaming(true) },
            { label: t("md.importNewVersion"), icon: FileInputIcon, disabled: serverDown, onClick: onImport },
            ...(hasHistory ? [] : [{
              label: t("md.removeModel"), icon: Trash2Icon, destructive: true, disabled: serverDown,
              confirm: { what: tpl.name, detail: t("md.removeModelDetail") },
              onClick: async () => { if (!await removeTemplate(tpl.id)) return; onBack(); toast(t("md.modelRemoved"), { description: tpl.name }) },
            }]),
          ],
        } : undefined} />
      {serverDown && <DownBanner now={simNow} />}

      <DataTable<TemplateVersion>
        rows={tpl.versions}
        rowKey={(v) => v.id}
        noun={[t("md.versionOne"), t("md.versionMany")]}
        showPageSize={false}
        searchLabel={t("md.searchVersion")}
        searchText={(v) => `${v.number} ${VERSION_STATUS[v.status].text} ${VERSION_ORIGIN[v.origin].text} ${v.note}`}
        onRowClick={(v) => openVersion(v.id)}
        rowLabel={(v) => t("md.openVersion", { n: v.number })}
        defaultSort={{ id: "number", dir: "desc" }}
        filter={{
          label: t("templates.statusFilter"),
          options: [{ value: "ativa", label: t("version.status.ativa") }, { value: "rascunho", label: t("version.status.rascunho") }, { value: "arquivada", label: t("version.status.arquivada") }],
          test: (v, s) => v.status === s,
        }}
        columns={[
          {
            id: "number", header: t("md.colVersion"), className: "whitespace-normal font-medium", sort: (a, b) => a.number - b.number,
            // A linha inteira abre (onRowClick) e a seta final é o controle focável: a primeira coluna é só texto, sem link.
            cell: (v) => (
              <span className="flex min-h-11 flex-col justify-center">
                {t("templates.versionN", { n: v.number })}
                {/* On a phone the note sits under the number instead of in its own column (no sideways scroll). */}
                {v.note && <span className="type-meta font-normal sm:hidden">{v.note}</span>}
              </span>
            ),
          },
          { id: "status", header: t("md.colStatus"), sort: (a, b) => a.status.localeCompare(b.status), cell: (v) => <VersionBadge status={v.status} /> },
          { id: "origin", header: t("md.colOrigin"), className: "hidden sm:table-cell", sort: (a, b) => a.origin.localeCompare(b.origin), cell: (v) => <OriginLabel origin={v.origin} /> },
          {
            id: "date", header: t("md.colDate"), className: "hidden tabular-nums lg:table-cell", sort: (a, b) => (a.activatedAt ?? a.createdAt).localeCompare(b.activatedAt ?? b.createdAt),
            cell: (v) => shortDate(v.status === "ativa" ? v.activatedAt ?? v.createdAt : v.createdAt),
          },
          { id: "note", header: t("md.colDesc"), className: "hidden max-w-32 truncate sm:table-cell lg:max-w-48", cell: (v) => v.note },
        ]}
      />

      {/* Keyed by the name: it reopens with the current one after a rename. */}
      <NameDialog key={tpl.name} open={renaming} onOpenChange={setRenaming} title={t("md.renameModelTitle")} description={t("md.renameModelDesc")} submit={t("md.saveName")} initial={tpl.name}
        onSubmit={async (name) => { if (!await upsert("templates", { ...tpl, name })) return; setRenaming(false); toast.success(t("md.modelRenamed"), { description: name }) }} />
    </Page>
  )
}
