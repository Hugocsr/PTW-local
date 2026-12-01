import { useEffect, useMemo, useState, type FormEvent } from "react"
import { ChevronRightIcon, CircleAlertIcon, LoaderCircleIcon, LogInIcon, RefreshCwIcon, SearchIcon, ShieldCheckIcon } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useCell, useData } from "@/data/context"
import type { EntryPerson } from "@/data/port"
import { TONE_BLOCK } from "./Status"
import { useT } from "./i18n"
import { PermitOneSymbol } from "@/components/ui/permit-one-logo"
import { PRODUCT } from "@/core/brand"
import { useBrand } from "@/data/brand"
import { cn } from "@/lib/utils"
import { BrandLogo, BrandMark } from "./BrandMark"

type Mode = "senha" | "como"

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join("").toUpperCase()
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/** Both entry modes open an audited server session. The server advertises which are available. */
export function LoginView() {
  const { t } = useT()
  const brand = useBrand()
  const { session } = useData()
  const state = useCell(session)
  const [people, setPeople] = useState<EntryPerson[] | null>(null)
  const [login, setLogin] = useState("")
  const [password, setPassword] = useState("")
  const [picked, setPicked] = useState<Mode | null>(null)
  const [query, setQuery] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)
  const both = state.devLogin && state.passwordLogin
  const mode: Mode = state.devLogin && (picked === "como" || !state.passwordLogin) ? "como" : "senha"
  const as = mode === "como"
  useEffect(() => {
    if (!as || state.status !== "ausente" || state.serverDown || !session.entryPeople) return
    let live = true
    void session.entryPeople().then((r) => {
      if (!live) return
      if (Array.isArray(r)) { setPeople(r); setError("") }
      else setError(r.message)
    })
    return () => { live = false }
  }, [as, state.status, state.serverDown, session, retry])
  const shown = useMemo(() => {
    const q = fold(query.trim())
    return (people ?? []).filter((p) => !q || fold(p.name).includes(q) || fold(p.login).includes(q))
  }, [people, query])
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!login.trim() || !password || busy || state.serverDown) return
    setBusy("senha"); setError("")
    const e = await session.login?.(login.trim(), password)
    setPassword("")
    if (e) setError(e.message)
    setBusy(null)
  }
  const enterAs = async (p: EntryPerson) => {
    if (busy || state.serverDown) return
    setBusy(p.id); setError("")
    const e = await session.devLogin?.(p.login)
    if (e) setError(e.message)
    setBusy(null)
  }
  const recover = async () => {
    setBusy("retry"); setError("")
    const e = await session.retry?.()
    if (e) setError(e.message)
    setRetry((v) => v + 1); setBusy(null)
  }
  const problem = state.serverDown ? t("login.serverDown") : error || state.error?.message
  const loading = state.status === "carregando" && !problem
  const ready = (state.passwordLogin || state.devLogin) && state.status === "ausente"
  return (
    <main className="app-login relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* SPEC 010 · protótipo SGI (Backoffice): fundo da marca com a ilustração industrial, cartão branco central com logo, nome e subtítulo. */}
      <div className="relative flex w-full max-w-[26.25rem] flex-col gap-5 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 ease-out motion-reduce:animate-none">
        <div className="flex flex-col gap-6 rounded-2xl bg-card p-6 text-card-foreground shadow-[0_24px_70px_rgb(7_20_50/0.45)] sm:p-9">
        {/* Marca da planta (SPEC 022, decisão 2): quem entra reconhece o próprio ambiente; o produto assina no rodapé. */}
        <div className={cn("flex items-center justify-center", brand.logoUrl ? "flex-col gap-3" : "gap-3")}>
          <BrandLogo className="h-10 max-w-64 object-center" />
          {!brand.logoUrl && <BrandMark className="size-12 rounded-xl text-base font-semibold" />}
          <div className={cn("flex min-w-0 flex-col", brand.logoUrl && "items-center text-center")}>
            <h1 className="text-xl leading-7 font-semibold tracking-tight">{brand.name}</h1>
            <p className="type-meta">{t("login.tagline")}</p>
          </div>
        </div>

        <p className="-mt-1 text-center type-body text-muted-foreground">{t("login.subtitle")}</p>

        <div className="flex flex-col gap-5">
          {both && (
            <div role="tablist" aria-label={t("login.entryMethod")} className="grid grid-cols-2 gap-1 rounded-lg bg-surface-well p-1">
              {(["senha", "como"] as const).map((m) => (
                <button key={m} type="button" role="tab" aria-selected={mode === m} disabled={!!busy}
                  onClick={() => { setPicked(m); setError(""); setPassword("") }}
                  className={`min-h-11 rounded-md px-3 text-sm font-medium transition-colors md:min-h-9 ${mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                  {m === "senha" ? t("login.password") : t("login.as")}
                </button>
              ))}
            </div>
          )}

          {problem && <Alert className={TONE_BLOCK.attention}><CircleAlertIcon /><AlertTitle>{t("login.failedTitle")}</AlertTitle><AlertDescription>{problem}</AlertDescription></Alert>}

          {loading ? <p className="flex items-center gap-2 py-6 type-body" role="status"><LoaderCircleIcon className="size-4 animate-spin" aria-hidden />{t("common.loading")}</p>
            : !ready ? (!problem && <p className="type-body">{t("login.notAvailable")}</p>)
            : as ? (
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input aria-label={t("login.searchPerson")} placeholder={t("login.searchPerson")} value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 pl-9 text-base md:text-sm" />
                </div>
                {people === null ? (!problem && <p className="flex items-center gap-2 py-4 type-body" role="status"><LoaderCircleIcon className="size-4 animate-spin" aria-hidden />{t("login.loadingPeople")}</p>)
                  : shown.length === 0 ? <p className="py-4 type-body text-muted-foreground" role="status">{people.length ? t("login.noMatch") : t("login.noPeople")}</p>
                  : (
                    <ul className="-mx-2 flex max-h-[22rem] flex-col overflow-y-auto">
                      {shown.map((p) => (
                        <li key={p.id}>
                          <button type="button" disabled={!!busy || state.serverDown} onClick={() => void enterAs(p)}
                            className="group flex min-h-14 w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface-well focus-visible:bg-surface-well focus-visible:outline-none disabled:opacity-60">
                            <Avatar><AvatarFallback>{initials(p.name)}</AvatarFallback></Avatar>
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate text-sm font-medium">{p.name}</span>
                              <span className="truncate type-data text-muted-foreground">{p.login}</span>
                            </span>
                            {busy === p.id ? <LoaderCircleIcon className="size-4 animate-spin text-muted-foreground" aria-label={t("login.signingInAria")} />
                              : <ChevronRightIcon aria-hidden className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
              </div>
            ) : (
              <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-6">
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="entry-login">{t("login.loginLabel")}</FieldLabel>
                    <Input id="entry-login" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={login} onChange={(e) => setLogin(e.target.value)} disabled={!!busy || state.serverDown} required className="h-11 text-base md:text-sm" />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="entry-password">{t("login.passwordLabel")}</FieldLabel>
                    <Input id="entry-password" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!!busy || state.serverDown} required className="h-11 text-base md:text-sm" />
                  </Field>
                </FieldGroup>
                <Button type="submit" size="lg" disabled={!login.trim() || !password || !!busy || state.serverDown} className="w-full">{busy === "senha" ? <LoaderCircleIcon className="animate-spin" data-icon="inline-start" /> : <LogInIcon data-icon="inline-start" />}{busy === "senha" ? t("login.signingIn") : t("login.signIn")}</Button>
              </form>
            )}

          {(state.serverDown || state.error || (as && !people && error)) && <Button variant="outline" disabled={!!busy} onClick={() => void recover()} className="min-h-11 md:min-h-9"><RefreshCwIcon data-icon="inline-start" />{busy === "retry" ? t("login.retrying") : t("common.retry")}</Button>}
        </div>

        <div className="flex flex-col items-center gap-4">
          <p className="flex items-center gap-1.5 type-meta"><ShieldCheckIcon aria-hidden className="size-3.5" />{t("login.auditedNote")}</p>
          <div className="h-px w-full bg-border" />
          {/* SPEC 010: o estado do servidor só aparece quando ele não responde, junto do domínio. */}
          <div className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <p className="flex items-center gap-1.5 type-meta text-muted-foreground"><PermitOneSymbol className="size-4" />{PRODUCT.name}</p>
            <p className="type-data text-muted-foreground">{location.host}</p>
            {state.serverDown && (
              <p className="flex items-center gap-1.5 type-meta text-st-stop-fg" role="status">
                <span aria-hidden className="size-2 rounded-full bg-st-stop-solid" />{t("login.serverNoResponse")}
              </p>
            )}
          </div>
        </div>
        </div>
      </div>
    </main>
  )
}
