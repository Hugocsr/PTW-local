import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { SideNav, type SideNavSection } from "@/components/ui/side-nav"
import { PermitOneLogo, PermitOneSymbol } from "@/components/ui/permit-one-logo"
import { NAV, NAV_GROUP_LABELS } from "@/components/shell/nav"
import { navigationSections } from "@/core/navigation"

/**
 * **Menu lateral** (`@/components/ui/side-nav`) — a navegação principal do app, orientada a dados e o mesmo
 * componente que o app renderiza. Topo: a faixa do produto (Permit One) com o recolher; abaixo, o card da
 * empresa (abre as Configurações da empresa); depois as seções, montadas a partir da **política real**
 * (`core/navigation` + `shell/nav`): com todos os grants saem Operação, Cadastros, Acesso e Governança.
 *
 * **Cor do ícone:** azul do DS (`--sidebar-accent-foreground`) em todos os itens; o ativo se destaca pelo
 * fundo em primária suave (`--sidebar-accent`), negrito e uma barra de 3px. Um único contador aparece no
 * menu: "Sua vez" (Dashboard). Fonte e tamanhos do DS (Noto Sans, item de 44px, ícone de 18px).
 */
const meta: Meta<typeof SideNav> = {
  title: "Components/Navigation",
  component: SideNav,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    // Falso-positivo revisado: o card da empresa é um botão com nome acessível correto
    // ("Configurações da empresa <nome>", bom para leitor de tela). A regra `label-content-name-mismatch`
    // exige que o texto VISÍVEL caiba no nome acessível — mas o visível é o rótulo-categoria "Empresa" e o
    // nome da planta, enquanto o nome acessível traz o prefixo "Configurações da empresa". Mantemos o nome
    // legível para o leitor de tela e desligamos SÓ esta regra nesta story (as demais seguem ativas).
    a11y: { config: { rules: [{ id: "label-content-name-mismatch", enabled: false }] } },
  },
}
export default meta
type Story = StoryObj<typeof SideNav>

/** Sessão com todos os grants administrativos: mostra o menu inteiro. */
const FULL_ACCESS = { canEditRegistry: true, canEditModels: true, canAudit: true, canExport: true }
const PRODUCT = { name: "Permit One", mark: "P1", logo: <PermitOneLogo />, symbol: <PermitOneSymbol className="size-8" /> }
/** Empresa de exemplo (a planta): sem logotipo, cai nas iniciais, como o app faz quando a planta não enviou símbolo. */
const COMPANY = { name: "Planta exemplo", mark: "PE" }

function sectionsFor(badge: Record<string, number> = {}): SideNavSection[] {
  return navigationSections(FULL_ACCESS).map((s) => ({
    label: NAV_GROUP_LABELS[s.group],
    items: s.views.map((k) => ({ key: k, label: NAV[k].title, icon: NAV[k].icon, badge: badge[k] })),
  }))
}

export const Completo: Story = {
  name: "Full menu",
  render: () => {
    const Demo = () => {
      const [active, setActive] = useState("modelos")
      return (
        <div className="flex h-[860px] bg-surface-canvas">
          <SideNav
            product={PRODUCT}
            company={{ ...COMPANY, active: active === "empresa", onOpen: () => setActive("empresa") }}
            active={active}
            sections={sectionsFor({ dashboard: 3 })}
            onSelect={setActive}
            onToggle={() => {}}
          />
          <div className="hidden flex-1 items-center justify-center p-8 text-sm text-muted-foreground md:flex">
            Conteúdo da tela selecionada.
          </div>
        </div>
      )
    }
    return <Demo />
  },
}

export const SemContador: Story = {
  name: "No badge · dashboard active",
  render: () => {
    const Demo = () => {
      const [active, setActive] = useState("dashboard")
      return (
        <div className="flex h-[860px] bg-surface-canvas">
          <SideNav
            product={PRODUCT}
            company={{ ...COMPANY, active: active === "empresa", onOpen: () => setActive("empresa") }}
            active={active}
            sections={sectionsFor()}
            onSelect={setActive}
            onToggle={() => {}}
          />
        </div>
      )
    }
    return <Demo />
  },
}

/**
 * Recolhido: só os ícones (a moldura `ui/sidebar` guarda este estado e o drawer do mobile; o conteúdo
 * visível é sempre este SideNav). Clique no botão de recolher do topo para alternar.
 */
export const Recolhido: Story = {
  name: "Collapsed · rail",
  render: () => {
    const Demo = () => {
      const [active, setActive] = useState("modelos")
      const [collapsed, setCollapsed] = useState(true)
      return (
        <div className="flex h-[860px] bg-surface-canvas">
          <SideNav
            product={PRODUCT}
            company={{ ...COMPANY, active: active === "empresa", onOpen: () => setActive("empresa") }}
            active={active}
            sections={sectionsFor({ dashboard: 3 })}
            collapsed={collapsed}
            onSelect={setActive}
            onToggle={() => setCollapsed((c) => !c)}
          />
          <div className="hidden flex-1 items-center justify-center p-8 text-sm text-muted-foreground md:flex">
            A barra recolhe para um trilho de ícones.
          </div>
        </div>
      )
    }
    return <Demo />
  },
}
