/** Screen 1: the list of models, and the name dialog. */
import { useState } from "react"
import { CircleAlertIcon, CircleCheckIcon, FileInputIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Page, PageHeader } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { NAV } from "@/components/shell/nav"
import { useSim } from "@/sim/SimProvider"
import { useRegistry } from "@/registry/store"
import { type PermitTemplate, type TemplateVersion } from "@/registry/types"
import { uuidv7 } from "@/lib/id"
import { normalizeSeparation } from "@/core/templateVersions"
import { DataTable } from "../DataTable"
import { TextField } from "../forms"
import { defaultStages } from "../FlowEditor"
import { DownBanner } from "../../work/state"
import { ImportView } from "../ImportView"
import { StatusBadge } from "@/components/shell/Status"
import { ModelDetail } from "./ModelDetail"
import { activeOf, shortDate } from "./shared"

export function TemplatesView({ recordId, versionId }: { recordId?: string; versionId?: string } = {}) {
  const { state, upsert, now } = useRegistry()
  const { t } = useT()
  const sim = useSim()
  const { templates } = state
  const [dialog, setDialog] = useState(false)
  const [importing, setImporting] = useState(false)
  // A rota manda: "#modelos/<id>" abre o modelo e "/<versão>" abre a versão; sem estado interno, o breadcrumb acompanha.
  const openId = recordId ?? null
  const open = templates.find((t) => t.id === openId)

  if (importing && sim.canEditModels) return <ImportView onBack={() => setImporting(false)} onCreated={(tplId, verId) => { setImporting(false); window.location.hash = `modelos/${tplId}/${verId}` }} />
  if (open) return <ModelDetail key={`${open.id}/${versionId ?? ""}`} tpl={open} initialVersion={versionId ?? null} onImport={() => setImporting(true)} onBack={() => { window.location.hash = "modelos" }} />

  return (
    <Page>
      <PageHeader icon={NAV.modelos.icon} title={t("templates.title")} count={templates.length}
        meta={t("templates.meta")}
        actions={sim.canEditModels ? {
          primary: { label: t("templates.new"), icon: PlusIcon, disabled: sim.serverDown, onClick: () => setDialog(true) },
          secondary: [{ label: t("templates.import"), icon: FileInputIcon, disabled: sim.serverDown, onClick: () => setImporting(true) }],
        } : undefined} />
      {sim.serverDown && <DownBanner now={sim.now} />}

      <DataTable<PermitTemplate>
        rows={templates}
        rowKey={(tpl) => tpl.id}
        noun={[t("templates.nounOne"), t("templates.nounOther")]}
        alwaysPager
        showPageSize={false}
        searchLabel={t("templates.searchLabel")}
        searchText={(tpl) => tpl.name}
        onRowClick={(tpl) => { window.location.hash = `modelos/${tpl.id}` }}
        rowLabel={(tpl) => t("templates.openRow", { name: tpl.name })}
        defaultSort={{ id: "name", dir: "asc" }}
        filter={{
          label: t("templates.statusFilter"),
          options: [{ value: "ativa", label: t("templates.filterInUse") }, { value: "sem", label: t("templates.notUsable") }],
          test: (tpl, v) => (v === "ativa" ? !!activeOf(tpl) : !activeOf(tpl)),
        }}
        empty={<Empty><EmptyHeader><EmptyTitle>{t("templates.emptyTitle")}</EmptyTitle></EmptyHeader></Empty>}
        columns={[
          {
            id: "name", header: t("templates.colTemplate"), className: "whitespace-normal font-medium", sort: (x, y) => x.name.localeCompare(y.name, "pt-BR"),
            // A linha inteira abre (onRowClick) e a seta final é o controle focável: a primeira coluna é só texto, sem link.
            cell: (tpl) => tpl.name,
          },
          {
            id: "active", header: t("templates.colInUse"), sort: (x, y) => (activeOf(x)?.number ?? 0) - (activeOf(y)?.number ?? 0),
            cell: (tpl) => { const act = activeOf(tpl); return act ? <StatusBadge tone="ok" icon={CircleCheckIcon}>{t("templates.versionN", { n: act.number })}</StatusBadge> : <StatusBadge tone="attention" icon={CircleAlertIcon}>{t("templates.notUsable")}</StatusBadge> },
          },
          {
            id: "since", header: t("templates.colActiveSince"), className: "hidden tabular-nums lg:table-cell",
            sort: (x, y) => (activeOf(x)?.activatedAt ?? "").localeCompare(activeOf(y)?.activatedAt ?? ""),
            cell: (tpl) => { const act = activeOf(tpl); return act ? shortDate(act.activatedAt ?? act.createdAt) : "—" },
          },
          { id: "versions", header: t("templates.colVersions"), align: "right", className: "hidden lg:table-cell", sort: (x, y) => x.versions.length - y.versions.length, cell: (tpl) => tpl.versions.length },
          {
            id: "drafts", header: t("templates.colDrafts"), align: "right", className: "hidden lg:table-cell",
            sort: (x, y) => x.versions.filter((v) => v.status === "rascunho").length - y.versions.filter((v) => v.status === "rascunho").length,
            cell: (tpl) => tpl.versions.filter((v) => v.status === "rascunho").length || "—",
          },
        ]}
      />

      <NameDialog
        open={dialog}
        onOpenChange={setDialog}
        title={t("templates.newTitle")}
        description={t("templates.newDesc")}
        submit={t("templates.create")}
        onSubmit={async (name) => {
          const at = now()
          const v: TemplateVersion = {
            // note: valor persistido no registro (não chrome); fica em pt-BR para não depender do idioma na criação.
            id: uuidv7(), number: 1, status: "rascunho", createdAt: at, activatedAt: null, note: "Primeira versão",
            locationTypeIds: [], assetTypeIds: [], workTypeIds: [], stages: defaultStages(), separation: [], form: { sections: [] },
            maxWindowHours: null, holdsEquipment: true, origin: "manual", sourceSha256: null,
          }
          v.separation = [normalizeSeparation(v.stages[1].slots[0].id, v.stages[2].slots[0].id, true)]
          const tpl: PermitTemplate = { id: uuidv7(), name, retentionClass: "pt", revision: 1, updatedAt: at, versions: [v] }
          if (!await upsert("templates", tpl)) return
          setDialog(false)
          window.location.hash = `modelos/${tpl.id}`
          toast.success(t("templates.createdToast"), { description: name })
        }}
      />
    </Page>
  )
}

/** A name typed in a small modal: creating a model and renaming one (the page title is never an input). */
export function NameDialog({ open, onOpenChange, title, description, submit, initial = "", onSubmit }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; submit: string; initial?: string; onSubmit: (n: string) => void | Promise<void>
}) {
  const { t } = useT()
  const [name, setName] = useState(initial)
  const [saving, setSaving] = useState(false)
  return (
    <Dialog open={open} onOpenChange={(o) => { if (saving) return; onOpenChange(o); if (!o) setName(initial) }}>
      <DialogContent className="sm:max-w-md">
        <form className="flex flex-col gap-4" onSubmit={async (e) => { e.preventDefault(); if (!name.trim() || saving) return; setSaving(true); try { await onSubmit(name.trim()) } finally { setSaving(false) } }}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="sr-only">{description}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <TextField label={t("templates.nameLabel")} value={name} onChange={setName} placeholder={t("templates.namePlaceholder")} />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11 md:min-h-9" disabled={saving} onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" className="min-h-11 md:min-h-9" disabled={saving || !name.trim()}>{saving ? t("templates.saving") : submit}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
