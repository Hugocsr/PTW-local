import type { Meta, StoryObj } from "@storybook/react-vite"
import type { PermitState } from "@/core/permitState"
import { Button } from "@/components/ui/button"
import { PermitStateBadge } from "@/components/work/state"

/**
 * Regras de acessibilidade do DS (DESIGN.md). O painel **Accessibility** (addon-a11y) roda o axe em cada
 * story e aponta contraste, ARIA e nome acessível. Aqui ficam as regras que o sistema já cumpre.
 */
const meta: Meta = { title: "Foundations/Accessibility", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

const TONES: PermitState[] = ["encerrada", "em_analise", "expirada", "suspensa", "rascunho"]

export const Acessibilidade: Story = {
  name: "Acessibilidade",
  render: () => (
    <div className="flex max-w-3xl flex-col gap-10 p-6">
      <section className="flex flex-col gap-3">
        <h3 className="type-heading">Nunca só cor</h3>
        <p className="type-meta max-w-prose">
          Todo tom de estado vem com <strong>ícone ou palavra</strong>. Quem não distingue verde de vermelho
          lê o mesmo estado. O <code className="type-data">StatusBadge</code> exige texto; ícone isolado tem
          <code className="type-data"> aria-label</code>.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {TONES.map((s) => <PermitStateBadge key={s} state={s} />)}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="type-heading">Alvos de toque</h3>
        <p className="type-meta max-w-prose">
          44px abaixo de <code className="type-data">md</code>, 36px acima
          (<code className="type-data">h-11 md:h-9</code>). As ações de segurança da PT ficam ≥ 44px em todos
          os tamanhos.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Ação (44px no celular)</Button>
          <Button variant="outline">Secundária</Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="type-heading">Foco visível</h3>
        <p className="type-meta max-w-prose">
          Dê <kbd className="rounded border border-border bg-muted px-1.5 type-data">Tab</kbd> até os botões:
          o anel de foco aparece na cor de marca (<code className="type-data">ring</code>), sempre visível, nunca
          removido.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primeiro</Button>
          <Button variant="outline">Segundo</Button>
          <Button variant="ghost">Terceiro</Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="type-heading">Contraste</h3>
        <p className="type-meta max-w-prose">
          Texto e estado passam em <strong>WCAG AA</strong> (≥ 4,5:1). As cores de estado (ok, pendente,
          atenção, parado, neutro) usam tons de texto escurecidos sobre a superfície suave de cada tom.
        </p>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-md bg-st-ok-surface px-3 py-1.5 type-meta font-semibold text-st-ok-fg">Concluído</span>
          <span className="rounded-md bg-st-pending-surface px-3 py-1.5 type-meta font-semibold text-st-pending-fg">Sua vez</span>
          <span className="rounded-md bg-st-attention-surface px-3 py-1.5 type-meta font-semibold text-st-attention-fg">Revisar</span>
          <span className="rounded-md bg-st-stop-surface px-3 py-1.5 type-meta font-semibold text-st-stop-fg">Parado</span>
          <span className="rounded-md bg-st-neutral-surface px-3 py-1.5 type-meta font-semibold text-st-neutral-fg">Aguardando</span>
        </div>
      </section>
    </div>
  ),
}
