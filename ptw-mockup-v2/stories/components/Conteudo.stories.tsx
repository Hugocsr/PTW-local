import type { Meta, StoryObj } from "@storybook/react-vite"
import { FlameIcon, WrenchIcon, ChevronRightIcon, PlayIcon, CalendarClockIcon } from "lucide-react"
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from "@/components/ui/card"
import { Item, ItemGroup, ItemMedia, ItemContent, ItemTitle, ItemDescription, ItemActions } from "@/components/ui/item"
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarBadge } from "@/components/ui/avatar"
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/shell/Status"

/**
 * Blocos de conteúdo (`@/components/ui/*`, shadcn/Tailwind). Esta story importa os **componentes reais**:
 * `Card` para um bloco com cabeçalho/rodapé, `Item` para linhas de lista, `Avatar` para pessoas,
 * `Breadcrumb` para o caminho e `Separator` para dividir. Mexer nos arquivos muda o app e o Storybook juntos.
 */
const meta: Meta = {
  title: "Components/Content",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

export const Cartao: Story = {
  name: "Card",
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle className="font-bold tabular-nums">PT-2026-0142</CardTitle>
        <CardDescription>Trabalho a quente na caldeira</CardDescription>
        <CardAction><StatusBadge tone="ok" icon={PlayIcon}>Ativa</StatusBadge></CardAction>
      </CardHeader>
      {/* Blocos cinza-claro (sem borda escura), rótulo 12px normal, valor 14px medium, com ícone. */}
      <CardContent className="flex flex-col gap-2.5">
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
          <Avatar size="sm"><AvatarFallback>AP</AvatarFallback></Avatar>
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">Emitente</div>
            <div className="truncate text-sm font-medium">Ana Pereira</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
            <CalendarClockIcon className="size-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">Janela</div>
            <div className="truncate text-sm font-medium tabular-nums">27/11 08:00 até 17:00</div>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full">Abrir PT</Button>
      </CardFooter>
    </Card>
  ),
}

export const Lista: Story = {
  name: "Item · list rows",
  render: () => (
    <ItemGroup className="w-96">
      <Item variant="outline" asChild>
        <a href="#">
          <ItemMedia variant="icon"><FlameIcon /></ItemMedia>
          <ItemContent>
            <ItemTitle>Trabalho a quente</ItemTitle>
            <ItemDescription>Solda, corte e esmerilhamento com chama ou faísca.</ItemDescription>
          </ItemContent>
          <ItemActions><ChevronRightIcon className="size-4 text-muted-foreground" /></ItemActions>
        </a>
      </Item>
      <Item variant="outline" asChild>
        <a href="#">
          <ItemMedia variant="icon"><WrenchIcon /></ItemMedia>
          <ItemContent>
            <ItemTitle>Manutenção mecânica</ItemTitle>
            <ItemDescription>Intervenção em equipamento parado e bloqueado.</ItemDescription>
          </ItemContent>
          <ItemActions><ChevronRightIcon className="size-4 text-muted-foreground" /></ItemActions>
        </a>
      </Item>
    </ItemGroup>
  ),
}

export const Pessoas: Story = {
  name: "Avatar",
  render: () => (
    <div className="flex items-center gap-8">
      <div className="flex items-center gap-3">
        <Avatar size="sm"><AvatarFallback>AP</AvatarFallback></Avatar>
        <Avatar><AvatarFallback>JC</AvatarFallback></Avatar>
        <Avatar size="lg">
          <AvatarFallback>MR</AvatarFallback>
          <AvatarBadge className="bg-st-ok-solid" />
        </Avatar>
      </div>
      <AvatarGroup>
        <Avatar><AvatarFallback>AP</AvatarFallback></Avatar>
        <Avatar><AvatarFallback>JC</AvatarFallback></Avatar>
        <Avatar><AvatarFallback>MR</AvatarFallback></Avatar>
        <AvatarGroupCount>+4</AvatarGroupCount>
      </AvatarGroup>
    </div>
  ),
}

export const Caminho: Story = {
  name: "Breadcrumb",
  render: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink href="#">Modelos</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem><BreadcrumbLink href="#">Trabalho a quente</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem><BreadcrumbPage>Versão ativa</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
}

export const Divisores: Story = {
  name: "Separator",
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="type-body">Escopo da versão</div>
      <Separator />
      <div className="flex h-6 items-center gap-3 text-sm text-muted-foreground">
        <span>Rascunho</span>
        <Separator orientation="vertical" />
        <span>Sugerida pela importação</span>
      </div>
    </div>
  ),
}
