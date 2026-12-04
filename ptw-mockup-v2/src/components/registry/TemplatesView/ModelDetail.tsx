/** Screens 2-3: a model (its versions) and a version (tabs + side panel). */
import { useRef, useState } from "react"
import { CheckCircle2Icon, EyeIcon, FileBracesIcon, FileInputIcon, PencilIcon, PlusIcon, Trash2Icon, WorkflowIcon } from "lucide-react"
import { toast } from "sonner"
import { RequiredLegend } from "@/components/ui/required"
import { JsonView } from "../JsonView"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Narrow, Page, PageHeader, PanelCard, PropertyList, SidePanel } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { useSim } from "@/sim/SimProvider"
import { useRegistry } from "@/registry/store"
import type { PermitTemplate, TemplateVersion } from "@/registry/types"
import { copyVersion } from "@/core/templateVersions"
import { DataTable } from "../DataTable"
import { FlowEditor } from "../FlowEditor"
import { DownBanner } from "../../work/state"
import { FlowReadOnly } from "../FlowReadOnly"
import { InlineName, useLatest, type SetTpl } from "../FormEditor"
import { SourceContext } from "../origem"
import { InfoTip } from "@/components/shell/InfoTip"
import { countItems } from "@/core/form"
import { HoldsEquipment, Scope, WindowLimit } from "./ModelSettings"
import { ReadinessCard } from "./ReadinessCard"
import { TryPanel } from "./TryPanel"
import { NameDialog } from "./list"
import { VERSION_ORIGIN, VERSION_STATUS, VersionBadge, OriginLabel, DateLabel, activeOf, latestOf, plural, problems, shortDate, type StageIssues } from "./shared"

/**
 * Etapas: 1 · Escopo (the scope: where, on what, for how long) and then, per stage, what is
 * filled in and who signs. Pré-visualização: all of it together, last.
 */
export type Tab = "etapas" | "test" | "json"
const TABS: Record<Tab, { titleKey: string; icon: typeof WorkflowIcon }> = {
  etapas: { titleKey: "md.tab.etapas", icon: WorkflowIcon },
  json: { titleKey: "md.tab.json", icon: FileBracesIcon },
  test: { titleKey: "md.tab.test", icon: EyeIcon },
}

/** Acrescenta uma pendência ao grupo Escopo (prazo máximo por decidir), reaproveitando o grupo se já houver. */
function addScopeIssue(groups: StageIssues[], text: string): StageIssues[] {
  const scope = groups.find((g) => g.key === "dados")
  if (scope) return groups.map((g) => (g === scope ? { ...g, items: [...g.items, text] } : g))
  return [{ key: "dados", n: 1, name: "Escopo", items: [text] }, ...groups]
}

export function ModelDetail({ tpl, onBack, onImport, initialVersion = null }: { tpl: PermitTemplate; onBack: () => void; onImport: () => void; initialVersion?: string | null }) {
  const { state, upsert, removeTemplate, now } = useRegistry()
  const { t } = useT()
  const { today, serverDown, now: simNow, canEditModels } = useSim()
  /** The model as last rendered: "Desfazer" on a toast patches what is there now, not a stale copy. */
  const live = useLatest(tpl)
  // A versão aberta vem da rota (initialVersion): a tela é remontada por chave quando ela muda, então não há estado local dela.
  const verId = initialVersion
  const [tab, setTab] = useState<Tab>("etapas")
  // Bumped when activating with problems: the Etapas rail opens the stage of the first one.
  const [reveal, setReveal] = useState({ n: 0, to: "dados" })
  // Cada aba começa do topo: ao trocar, zera o scroll do container de conteúdo (pedido da usuária).
  const tabScroll = useRef<HTMLDivElement>(null)
  const [renaming, setRenaming] = useState(false)
  // "Tentou ativar": com pendências, o botão Ativar não dispara a ativação; só revela os erros (painel em
  // vermelho + marcações vermelhas no editor). Zera ao trocar de versão (a tela é remontada por chave).
  const [triedActivate, setTriedActivate] = useState(false)
  // Prazo máximo por decidir (desmarcado e sem número): o WindowLimit avisa, e isso barra a ativação como as demais pendências.
  const [windowIncomplete, setWindowIncomplete] = useState(false)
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
  const openVersion = (id: string | null) => { window.location.assign(id ? `#modelos/${tpl.id}/${id}` : `#modelos/${tpl.id}`) }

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
    const issues = windowIncomplete ? addScopeIssue(problems(ver, state, today), t("ms.windowRequired")) : problems(ver, state, today)
    const active = activeOf(tpl)
    // Activating with problems lights the errors and leads to the first: the Etapas tab, Escopo
    // when it is a scope problem, then the first marked field (data-field-error), else the top of the tab.
    const attemptActivate = () => {
      setTriedActivate(true)
      if (tab !== "etapas") setTab("etapas")
      if (issues[0]) setReveal((r) => ({ n: r.n + 1, to: issues[0].key }))
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const scope = tabScroll.current
        const target = scope?.querySelector<HTMLElement>("[data-field-error]")
        if (target) target.scrollIntoView({ block: "center", behavior: "smooth" })
        else scope?.scrollTo({ top: 0, behavior: "smooth" })
      }))
    }
    const set: SetTpl = (patch) => (typeof patch === "function" ? patchLive(ver.id, patch) : patchVersion(ver.id, patch))
    // Without the server nothing is saved: the draft reads like history until it is back.
    const editable = draft && canEditModels && !serverDown
    const properties = (
      <PropertyList flow items={[
        // The version note is the editor's own record ("what changes"): never shown in the permit, so it lives
        // here and not in Escopo. Editable in place while the draft can be saved (same InlineName as a stage name);
        // mt-1 adds to the list gap so the edit box sits 8 px under the label, the DS label → field gap.
        { label: t("md.versionDescLabel"), wide: true, value: editable
          ? <InlineName editLabel={t("md.editVersionDesc")} wrap fullText id="ver-note" value={ver.note} maxLength={2000} onCommit={(note) => patchVersion(ver.id, { note })} placeholder={t("md.versionDescPlaceholder")} aria-label={t("md.versionDescLabel")} className="-mx-1.5 mt-1 w-full" inputClassName="type-body" />
          : ver.note || "—" },
        { label: t("md.colOrigin"), value: (
          <span className="flex items-center gap-1">
            <OriginLabel origin={ver.origin} />
            {/* -my: the 44/32 px target keeps the row at text height, aligned with the other facts. */}
            {(ver.importSource?.documentos.length ?? 0) > 0 && (
              <InfoTip label={t("md.importedDocLabel")} className="-my-3 md:-my-1.5">
                {t("md.importedFrom", { files: ver.importSource!.documentos.map((d) => d.arquivo).join(", ") })}
              </InfoTip>
            )}
          </span>
        ) },
        { label: t("md.form"), value: `${plural(ver.form?.sections.length ?? 0, t("md.sectionOne"), t("md.sectionMany"))} · ${plural(countItems(ver.form), t("md.itemOne"), t("md.itemMany"))}` },
        { label: t("md.createdAt"), value: <DateLabel>{shortDate(ver.createdAt)}</DateLabel> },
        ...(ver.activatedAt ? [{ label: t("md.activatedAt"), value: <DateLabel>{shortDate(ver.activatedAt)}</DateLabel> }] : []),
        // Escopo counts: it is stage 1 here and in the permit (StageRail).
        { label: t("md.stages"), value: ver.stages.length + 1 },
        { label: t("md.signatures"), value: ver.stages.flatMap((x) => x.slots).length },
      ]} />
    )
    // 1 · Escopo: the version scope (where, on what, for how long), first stage of the Etapas tab.
    // gap-8: breathing room between fields (end of the chips → next label), larger than the default 16.
    const requestData = (
      <Narrow size="list" className="gap-8">
        <Scope tpl={ver} set={set} disabled={!editable} showErrors={triedActivate} />
        <WindowLimit key={ver.id} hours={ver.maxWindowHours} disabled={!editable} showErrors={triedActivate} onChange={(maxWindowHours) => patchVersion(ver.id, { maxWindowHours })} onIncomplete={setWindowIncomplete} />
        <HoldsEquipment holds={ver.holdsEquipment} disabled={!editable} onChange={(holdsEquipment) => patchVersion(ver.id, { holdsEquipment })} />
        {/* Asterisk legend, at the foot (only with editable required fields). */}
        {editable && <RequiredLegend />}
      </Narrow>
    )
    // Só o badge de situação no subtítulo (mesmo padrão de Pessoas/Ativos/Locais). A data e o "somente
    // leitura" não se repetem aqui: a data já está no card de metadados; as pendências, no aviso abaixo.
    return (
      <Page frame="76rem">
        <PageHeader back={{ label: tpl.name, onClick: () => openVersion(null) }} title={t("templates.versionN", { n: ver.number })}
          titleBadge={<VersionBadge status={ver.status} />}
          actions={canEditModels ? (draft ? {
            // Com pendências, o botão fica clicável mas não ativa: só acende os erros (todo campo obrigatório
            // bloqueia). Sem pendências, confirma e ativa.
            primary: issues.length > 0 ? {
              label: t("md.activateVersion"), icon: CheckCircle2Icon, disabled: serverDown,
              onClick: attemptActivate,
            } : {
              label: t("md.activateVersion"), icon: CheckCircle2Icon, disabled: serverDown,
              confirm: { detail: `${active ? t("md.activateExplainActive", { active: active.number, n: ver.number }) : t("md.activateExplainFirst", { n: ver.number })} ${t("md.thenReadOnly")}` },
              onClick: () => activate(ver),
            },
            ...(tpl.versions.length > 1 ? { secondary: [{
              label: t("md.removeDraft"), icon: Trash2Icon, destructive: true, disabled: serverDown,
              confirm: { what: t("templates.versionN", { n: ver.number }), detail: t("md.removeDraftDetail") }, onClick: () => removeDraft(ver),
            }] } : {}),
          } : {
            primary: { label: t("md.newVersionFromThis"), icon: PlusIcon, disabled: serverDown, onClick: () => newVersion(ver) },
          }) : undefined} />
        {serverDown && <DownBanner now={simNow} />}
        <SidePanel fitMain label={t("md.versionPanelAria")} properties={properties} panelWidth="24rem"
          below={canEditModels && draft ? (
            issues.length > 0 ? (
              // Grouped by stage, collapsible; from xl it ends with the stages card (SidePanel fitMain). The block
              // itself is the Ativar button; trying it turns the alerts red (triedActivate).
              <ReadinessCard groups={issues} alarm={triedActivate} />
            ) : (
              // Sem pendências: card "Pronta para ativar" (check verde). Display-only, não é um ato.
              <PanelCard role="status">
                <p className="flex items-center gap-2 type-heading">
                  <CheckCircle2Icon className="size-4 shrink-0 text-st-ok-fg" aria-hidden />{t("md.readyToActivate")}
                </p>
              </PanelCard>
            )
          ) : undefined}>
          {/* Card recorta nos cantos (overflow-hidden rounded): a faixa de abas fica fixa no topo e o conteúdo rola DENTRO do card
              (não passa por baixo), então a borda, os cantos redondos e a linha ficam sempre. O card gruda na viewport (sticky). */}
          <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-elev-2 sticky top-20 max-h-[calc(100dvh-7rem)]">
          <Tabs value={tab} onValueChange={(v) => { setTab(v as Tab); if (tabScroll.current) tabScroll.current.scrollTop = 0 }} className="flex min-h-0 min-w-0 flex-1 flex-col gap-0">
            {/* A faixa de abas rola na horizontal quando não cabe (celular): o container rola e a lista
                toma a largura do conteúdo (w-max). Barra escondida; o scroll é por toque/arraste. */}
            <div className="shrink-0 overflow-x-auto border-b border-border bg-muted/30 px-4 md:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <TabsList className="w-max group-data-horizontal/tabs:border-b-0">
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
            </div>
            {/* overflow-anchor:none: ao marcar/limpar, a lista de chips muda de altura; sem isso o
                navegador reancora o scroll e a página "pula" sozinha. */}
            <div ref={tabScroll} className="scroll-auto-hide min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-6 [overflow-anchor:none] md:px-6 md:pb-6 md:pt-8">
            {/* A version no one can change is shown as text (FlowReadOnly), never as a disabled editor. */}
            <TabsContent value="etapas" className="flex flex-col gap-4">
              <SourceContext.Provider value={ver.importSource ?? null}>
                {editable ? <FlowEditor tpl={ver} set={set} showErrors={triedActivate} lead={{ content: requestData, reveal }} /> : <FlowReadOnly tpl={ver} lead={requestData} />}
              </SourceContext.Provider>
            </TabsContent>
            <TabsContent value="json"><JsonView tpl={tpl} ver={ver} onImport={onImport} /></TabsContent>
            <TabsContent value="test"><TryPanel tpl={ver} head={{ templateId: tpl.id, name: tpl.name, version: ver.number, versionId: ver.id }} /></TabsContent>
            </div>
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
            // "Ativada em" (igual ao detalhe): data de ativação; rascunho nunca ativado mostra "—".
            id: "date", header: t("md.activatedAt"), className: "hidden tabular-nums lg:table-cell", sort: (a, b) => (a.activatedAt ?? "").localeCompare(b.activatedAt ?? ""),
            cell: (v) => (v.activatedAt ? shortDate(v.activatedAt) : "—"),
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
