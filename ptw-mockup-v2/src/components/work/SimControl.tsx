import { useState } from "react"
import { ChevronDownIcon, ChevronsUpDownIcon, ClockIcon, LogOutIcon, SignatureIcon } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { initials, label, useRegistry } from "@/registry/store"
import { fmtDateTime } from "@/sim/SimProvider"
import { useCell, useData } from "@/data/context"
import { TONE_TEXT } from "../shell/Status"
import { useT } from "../shell/i18n"
import { MySignatureDialog } from "../signature/MySignatureDialog"

/** The current database session; passwordless switching is enabled only by the server. */
export function SimControl() {
  const { t } = useT()
  const { state } = useRegistry()
  const { session } = useData()
  const current = useCell(session)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [markOpen, setMarkOpen] = useState(false)
  const me = state.people.find((p) => p.id === current.personId)
  // Cargo(s) da pessoa: rótulos distintos dos person_role, sem repetir. Subtítulo no cabeçalho e na lista.
  const roleOf = (p?: typeof me) => [...new Set(p?.roles.map((r) => r.roleId) ?? [])].map((id) => label(state.roleTypes, id)).filter(Boolean).join(" · ")
  const role = roleOf(me)
  const users = state.people.filter((p) => p.login && p.enabled && p.status === "ativo")
  const switchTo = async (login: string) => {
    if (busy || current.serverDown) return
    const target = users.find((p) => p.login === login)
    if (!target || target.id === current.personId) return
    // No servidor a troca sem senha é POST /session/dev-login; em memória (demo) não há esse método, então troca a pessoa da sessão direto.
    if (!session.devLogin) { session.setPerson(target.id); return }
    setBusy(true); setError("")
    const e = await session.devLogin(login)
    if (e) setError(e.message)
    setBusy(false)
  }
  const logout = async () => {
    setBusy(true); setError("")
    const e = await session.logout?.()
    if (e) setError(e.message)
    setBusy(false)
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="ml-auto flex min-h-11 max-w-[45%] shrink-0 items-center gap-2 rounded-full pl-1.5 md:min-h-9 lg:min-h-12 lg:py-1.5" aria-label={t("user.current", { name: me?.name ?? "—" })}>
          <Avatar><AvatarFallback>{initials(me?.name ?? "?")}</AvatarFallback></Avatar>
          {/* Nome com o cargo como subtítulo (só com espaço, a partir de lg). */}
          <span className="hidden min-w-0 flex-col items-start lg:flex">
            <span className="truncate text-sm leading-tight font-medium not-italic">{me?.name ?? "—"}</span>
            {role && <span className="truncate type-meta leading-tight font-normal text-muted-foreground not-italic">{role}</span>}
          </span>
          <ChevronDownIcon data-icon="inline-end" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={16} className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-0 p-0">
        {/* Bloco de identidade (estilo conta Google): avatar, nome, cargo e o relógio da sessão juntos no topo. */}
        <div className="flex flex-col gap-4 px-4 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <Avatar className="size-11 shrink-0 ring-2 ring-primary ring-offset-2 ring-offset-background after:hidden"><AvatarFallback>{initials(me?.name ?? "?")}</AvatarFallback></Avatar>
            <div className="flex min-w-0 flex-col">
              {/* Trocar de pessoa vira um menu no próprio nome (chevron ao lado), sem bloco separado (pedido da usuária). */}
              {current.devLogin ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" disabled={busy || current.serverDown} aria-label={t("user.switch")}
                      className="flex min-w-0 cursor-pointer items-center gap-1 rounded-md text-left transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60">
                      <span className="truncate type-section">{me?.name}</span>
                      {/* Chevron duplo (↕): sinal de "selecionável/trocar", como nos comboboxes e switchers do DS. */}
                      <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-72 w-64 overflow-auto">
                    <DropdownMenuRadioGroup value={me?.login ?? ""} onValueChange={(v) => void switchTo(v)}>
                      {users.map((p) => (
                        <DropdownMenuRadioItem key={p.id} value={p.login!} textValue={p.name}>
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate">{p.name}</span>
                            <span className="type-meta text-muted-foreground">{roleOf(p) || t("user.noRole")}</span>
                          </span>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <p className="truncate type-section">{me?.name}</p>
              )}
              <p className="truncate type-meta text-muted-foreground">{role || t("user.noRole")}</p>
            </div>
          </div>
          {/* Relógio sincronizado da sessão: ícone, rótulo e a data/hora alinhada à direita. */}
          <p className="flex items-center gap-2 type-meta text-muted-foreground">
            <ClockIcon className="size-3.5 shrink-0" aria-hidden />
            {t("user.now")}
            <span className="ml-auto tabular-nums text-foreground">{fmtDateTime(current.now)}</span>
          </p>
          {error && <p role="alert" className={`type-meta ${TONE_TEXT.stop}`}>{error}</p>}
        </div>
        <Separator />
        {/* Sair como linha de menu (ghost), ícone alinhado ao avatar e ao relógio (px-4). */}
        <div className="flex flex-col p-2">
          {/* SPEC 038: a rubrica cadastrada da pessoa (ver, trocar, remover). */}
          <Button variant="ghost" disabled={busy || current.serverDown || !me} onClick={() => setMarkOpen(true)} className="min-h-11 w-full justify-start px-2 md:min-h-9"><SignatureIcon data-icon="inline-start" />{t("user.mySignature")}</Button>
          <Button variant="ghost" disabled={busy || current.serverDown} onClick={() => void logout()} className="min-h-11 w-full justify-start px-2 md:min-h-9"><LogOutIcon data-icon="inline-start" />{busy ? t("common.wait") : t("user.logout")}</Button>
        </div>
      </PopoverContent>
      {me && <MySignatureDialog open={markOpen} onOpenChange={setMarkOpen} personName={me.name} />}
    </Popover>
  )
}
