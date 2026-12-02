import { useRef, useState, type CSSProperties } from "react"
import { CheckIcon, FileTextIcon, ImageUpIcon, LayoutGridIcon, RefreshCwIcon, RotateCcwIcon, ScrollTextIcon, Trash2Icon, UploadIcon } from "lucide-react"
import { toast } from "sonner"
import { appearanceProblems, BRAND_PRESETS, brandImageUrl, editableBrand } from "@/core/appearance"
import { brandVars, DEFAULT_BRAND, type Brand } from "@/core/brand"
import { useAppearance } from "@/data/hooks"
import { useBrand } from "@/data/brand"
import { useSim } from "@/sim/SimProvider"
import { Page, PageHeader } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { PermitOneLogo } from "@/components/ui/permit-one-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

function fileBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "")
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem"))
    reader.readAsDataURL(file)
  })
}

/** As quatro tonalidades que uma cor de marca gera (iguais às variáveis `--primary*`): escura, média, clara e clarinho. */
function tonesOf(c: string) {
  return {
    dark: `color-mix(in srgb, ${c} 85%, black)`,
    mid: c,
    light: `color-mix(in srgb, ${c} 35%, white)`,
    faint: `color-mix(in srgb, ${c} 10%, white)`,
  }
}

const sameColors = (a: Brand["colors"], b: Brand["colors"]) => a.brand === b.brand && a.canvas === b.canvas && a.ink === b.ink

/** Maps each preset's stored (pt) name to its dictionary slug, so the template names localise (`appearance.color.<slug>`). */
const COLOR_SLUG: Record<string, string> = { Azul: "azul", Esmeralda: "esmeralda", "Índigo": "indigo", Uva: "uva", Laranja: "laranja", Vermelho: "vermelho" }

/** `embedded`: render inside the company area (`#empresa`), without the page frame and the "Identidade visual" header. */
export function AppearanceView({ embedded = false }: { embedded?: boolean } = {}) {
  const active = useBrand(), editor = useAppearance()
  const { t } = useT()
  if (!editor.record) {
    const body = editor.error
      ? <div role="alert" className="space-y-2"><p className="type-body">{editor.error.message}</p><Button variant="outline" onClick={() => void editor.reload()} disabled={editor.busy}>{t("common.retry")}</Button></div>
      : <p role="status" className="type-meta">{t("appearance.loadingConfig")}</p>
    return embedded ? body : <Page><PageHeader title={t("appearance.visualIdentity")} />{body}</Page>
  }
  return <AppearanceEditor key={`${editor.record.revision}:${JSON.stringify(active)}`} active={active} editor={editor} embedded={embedded} />
}

function AppearanceEditor({ active, editor, embedded = false }: { active: Brand; editor: ReturnType<typeof useAppearance>; embedded?: boolean }) {
  const { serverDown } = useSim()
  const { t } = useT()
  const slug = (name: string): string | undefined => COLOR_SLUG[name]
  const colorName = (p: { name: string }) => { const s = slug(p.name); return s ? t(`appearance.color.${s}.name`) : p.name }
  const colorNote = (p: { name: string; note: string }) => { const s = slug(p.name); return s ? t(`appearance.color.${s}.note`) : p.note }
  const [draft, setDraft] = useState<Brand>(() => editableBrand(editor.record?.brand ?? active))
  const [restore, setRestore] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<Partial<Record<"logo" | "symbol", string>>>({})
  const problems = appearanceProblems(draft)
  const disabled = editor.busy || uploading || serverDown
  const dirty = JSON.stringify(draft) !== JSON.stringify(editableBrand(editor.record?.brand ?? active))
  const image = async (field: "logo" | "symbol", file?: File) => {
    if (!file) return
    if (file.type !== "image/png" || file.size > 262144) { toast.error(t("appearance.pngOnly")); return }
    setUploading(true)
    try {
      const base64 = await fileBase64(file), r = await editor.upload(base64)
      if ("code" in r) toast.error(r.message)
      else {
        setDraft((b) => ({ ...b, [field]: r.file }))
        setPreview((p) => ({ ...p, [field]: `data:image/png;base64,${base64}` }))
      }
    } catch { toast.error(t("appearance.uploadFailed")) }
    finally { setUploading(false) }
  }
  const saved = async (brand: Brand | null) => {
    if (await editor.save(brand)) toast.success(brand ? t("appearance.appliedToast") : t("appearance.restoredToast"))
  }
  const resetDraft = () => { setDraft(editableBrand(editor.record?.brand ?? active)); setPreview({}) }
  const companyIcon = preview.symbol ?? brandImageUrl(draft.symbol)
  const frame = "[&_button]:min-h-11 [&_input]:min-h-11 md:[&_button]:min-h-9 md:[&_input]:min-h-9"
  const onTemplate = BRAND_PRESETS.some((p) => sameColors(p.colors, draft.colors))

  const body = <>
    {!embedded && <PageHeader title={t("appearance.visualIdentity")} meta={t("appearance.pageMeta")} />}
    {editor.error && <div role="alert" className="space-y-2 rounded-lg border p-4 type-body"><p>{editor.error.message}</p><Button variant="outline" onClick={() => void editor.reload()} disabled={editor.busy}>{t("appearance.reloadConfig")}</Button></div>}

    <div className="space-y-6">
      {/* Bloco 1 — dados configuráveis: identidade (ícone + nome/sigla) e cores do sistema. O título da página já diz "Configurações da empresa", então os grupos não repetem isso. */}
      <fieldset disabled={disabled} className={cn("min-w-0 overflow-hidden rounded-lg border bg-card p-0 shadow-(--shadow-elev-2)", frame)}>
        <legend className="sr-only">{t("appearance.companyData")}</legend>

        {/* Identidade: ícone (quadrado maior) à esquerda com as ações; nome e sigla à direita. */}
        <div className="space-y-8 p-8">
          <div className="space-y-1">
            <h3 className="type-subtitle text-foreground">{t("appearance.identity")}</h3>
            <p className="type-body text-muted-foreground">{t("appearance.identitySub")}</p>
          </div>
          <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-10 sm:gap-y-6">
            <div className="flex w-full flex-col gap-2 sm:min-w-64 sm:max-w-sm sm:flex-1">
              <Label htmlFor="brand-symbol">{t("appearance.companyIcon")}</Label>
              <div className="mt-1 flex items-center gap-4">
                <div onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); void image("symbol", e.dataTransfer.files?.[0]) }}
                  className={cn("flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-surface-canvas transition-colors motion-fast", dragging ? "border-primary ring-3 ring-ring/40" : "border-border")}>
                  {companyIcon ? <img src={companyIcon} alt="" className="size-full object-contain p-2" /> : <ImageUpIcon className="size-7 text-muted-foreground" />}
                </div>
                <div className="flex min-w-0 flex-col items-start gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>{draft.symbol ? <RefreshCwIcon /> : <UploadIcon />}{draft.symbol ? t("appearance.replace") : t("appearance.upload")}</Button>
                  {draft.symbol && <Button type="button" variant="ghost" size="sm" className="text-destructive-text hover:text-destructive-text" onClick={() => { setDraft({ ...draft, symbol: null }); setPreview((p) => ({ ...p, symbol: undefined })) }}><Trash2Icon />{t("common.remove")}</Button>}
                </div>
                <input ref={fileRef} id="brand-symbol" type="file" accept="image/png" className="sr-only" onChange={(e) => void image("symbol", e.target.files?.[0])} />
              </div>
              <p className="type-meta">{t("appearance.iconHint")}</p>
            </div>
            <div className="flex w-full min-w-0 flex-col gap-5 sm:min-w-72 sm:max-w-md sm:flex-1">
              <div className="flex flex-col gap-2">
                <Label htmlFor="brand-name">{t("appearance.companyName")}</Label>
                <Input id="brand-name" maxLength={40} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="brand-mark">{t("appearance.companyMark")}</Label>
                <Input id="brand-mark" maxLength={2} value={draft.mark} onChange={(e) => setDraft({ ...draft, mark: e.target.value })} />
                <p className="type-meta">{t("appearance.markHint")}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cores do sistema: faixa horizontal de amostras. */}
        <div className="space-y-8 border-t p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h3 className="type-subtitle text-foreground">{t("appearance.systemColors")}</h3>
              <p className="type-body text-muted-foreground">{t("appearance.systemColorsSub")}</p>
            </div>
            <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setDraft({ ...draft, colors: { ...DEFAULT_BRAND.colors } })}><RotateCcwIcon />{t("appearance.systemDefault")}</Button>
          </div>
          <div role="radiogroup" aria-label={t("appearance.colorTemplate")} className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {BRAND_PRESETS.map((p) => {
              const on = sameColors(p.colors, draft.colors)
              const tn = tonesOf(p.colors.brand)
              return (
                <button key={p.name} type="button" role="radio" aria-checked={on} aria-label={t("appearance.templateAria", { name: colorName(p), note: colorNote(p) })}
                  onClick={() => setDraft({ ...draft, colors: { ...p.colors } })}
                  className={cn("flex min-w-0 flex-col gap-2.5 rounded-xl border bg-card p-3 text-left transition-colors motion-fast", on ? "border-transparent" : "border-border hover:border-border-strong")}
                  style={on ? { borderColor: p.colors.brand, boxShadow: `0 0 0 3px color-mix(in srgb, ${p.colors.brand} 22%, transparent)` } : undefined}>
                  <span className="relative block">
                    {/* recorte em cruz: 2x2 com as quatro tonalidades; ocupa a largura do card (cresce com o espaço). */}
                    <span aria-hidden className="grid h-14 w-full grid-cols-2 grid-rows-2 gap-px overflow-hidden rounded-lg bg-black/10 ring-1 ring-black/10">
                      <span style={{ background: tn.dark }} /><span style={{ background: tn.mid }} />
                      <span style={{ background: tn.light }} /><span style={{ background: tn.faint }} />
                    </span>
                    {on && <CheckIcon aria-hidden className="absolute top-1.5 right-1.5 size-4 rounded-full bg-white/90 p-px shadow-sm" style={{ color: p.colors.brand }} />}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="min-w-0 truncate text-sm font-semibold text-foreground">{colorName(p)}</span>
                      {sameColors(p.colors, DEFAULT_BRAND.colors) && <span className="shrink-0 rounded-full border px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("appearance.defaultBadge")}</span>}
                    </span>
                    <span className="type-meta truncate">{colorNote(p)}</span>
                  </span>
                </button>
              )
            })}
          </div>
          {!onTemplate && <p className="type-meta">{t("appearance.customColors", { color: draft.colors.brand })}</p>}
        </div>
      </fieldset>

      {/* Bloco 2 — prévia: cabeçalho no padrão do app (título + secundário + primário) e um exemplo de conteúdo simples. */}
      <section className="space-y-8 rounded-lg border bg-card p-8 shadow-(--shadow-elev-2)">
        <div className="space-y-1">
          <h3 className="type-subtitle text-foreground">{t("appearance.preview")}</h3>
          <p className="type-body text-muted-foreground">{t("appearance.previewSub")}</p>
        </div>
        <div style={problems.length ? undefined : brandVars(draft) as CSSProperties} className="overflow-hidden rounded-xl border bg-surface-canvas text-foreground">
          <div className="flex min-h-64">
            {/* Menu lateral claro (o mesmo do app): produto no topo, empresa abaixo, item ativo no destaque do template. */}
            <nav aria-hidden className="hidden w-52 shrink-0 flex-col gap-3 border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground sm:flex">
              <span className="px-1"><PermitOneLogo className="h-3.5" /></span>
              <span className="flex items-center gap-2 px-1">
                {companyIcon
                  ? <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md"><img src={companyIcon} alt="" className="size-full object-contain" /></span>
                  : <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-xs font-bold text-sidebar-accent-foreground">{draft.mark}</span>}
                <span className="truncate text-sm font-semibold">{draft.name}</span>
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="flex items-center gap-2 rounded-md bg-sidebar-accent px-2 py-1.5 text-sm font-semibold text-sidebar-accent-foreground"><LayoutGridIcon className="size-4" />{t("appearance.pv.panel")}</span>
                <span className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm"><FileTextIcon className="size-4 text-sidebar-accent-foreground" />{t("appearance.pv.templates")}</span>
                <span className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm"><ScrollTextIcon className="size-4 text-sidebar-accent-foreground" />{t("nav.auditoria")}</span>
              </div>
            </nav>
            <div className="flex min-w-0 flex-1 flex-col bg-surface-canvas">
              {/* Cabeçalho no padrão do app: fundo branco de ponta a ponta, título com um secundário (suave) e um primário ao lado. */}
              <div className="flex items-center justify-between gap-3 border-b bg-card px-4 py-3">
                <p className="text-sm font-semibold text-foreground">{t("appearance.pv.permitExample")}</p>
                <div className="flex items-center gap-2">
                  <Button tabIndex={-1} variant="secondary" className="h-8 min-h-0 md:h-8">{t("work.return")}</Button>
                  <Button tabIndex={-1} className="h-8 min-h-0 md:h-8">{t("appearance.pv.issue")}</Button>
                </div>
              </div>
              {/* Um cartão branco simples, com um título, ocupando o resto da altura da prévia. */}
              <div className="flex flex-1 flex-col p-4">
                <div className="min-h-32 flex-1 rounded-lg border bg-card p-3">
                  <span className="text-sm font-medium text-foreground">{t("appearance.pv.situation")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        {problems.length > 0 && <ul role="alert" className="list-disc space-y-1 pl-5 type-body">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      </section>
    </div>

    {/* Rodapé fixo: ações sempre acessíveis, de uma ponta à outra do conteúdo (até a borda do menu), presas embaixo.
        Restaurar (terciário) na esquerda; Descartar (secundário) e Aplicar (primário) na direita, Aplicar na extremidade. */}
    <div className="app-page-bleed sticky bottom-0 z-20 -mx-4 -mb-8 border-t bg-background px-4 py-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
      <div className="mx-auto flex w-full max-w-[var(--page-frame,90rem)] flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between [&_button]:min-h-11 md:[&_button]:min-h-10">
        <Button variant="ghost" className="w-full justify-center sm:w-auto sm:justify-start" disabled={disabled || !editor.record?.brand} onClick={() => setRestore(true)}><RotateCcwIcon />{t("appearance.restorePlant")}</Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
          <Button variant="secondary" className="w-full sm:w-auto" disabled={disabled || !dirty} onClick={resetDraft}>{t("appearance.discardChanges")}</Button>
          <Button className="w-full sm:w-auto" disabled={disabled || problems.length > 0 || !dirty} onClick={() => void saved(draft)}><CheckIcon />{t("appearance.apply")}</Button>
        </div>
      </div>
    </div>

    <Dialog open={restore} onOpenChange={setRestore}><DialogContent><DialogHeader><DialogTitle>{t("appearance.restoreTitle")}</DialogTitle><DialogDescription>{t("appearance.restoreDesc")}</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setRestore(false)}>{t("common.cancel")}</Button><Button disabled={disabled} onClick={() => { setRestore(false); void saved(null) }}>{t("appearance.restore")}</Button></DialogFooter></DialogContent></Dialog>
  </>

  return embedded ? body : <Page>{body}</Page>
}
