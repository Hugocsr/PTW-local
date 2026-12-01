import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import {
  SearchIcon,
  XIcon,
  EyeIcon,
  EyeOffIcon,
  CircleCheckIcon,
  AtSignIcon,
  LockIcon,
  ChevronUpIcon,
  ChevronDownIcon,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel, FieldRequired, FieldDescription, FieldError } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { DateInput } from "@/components/registry/DateInput"
import { TimeInput } from "@/components/registry/TimeInput"
import { cn } from "@/lib/utils"

/**
 * Campo de entrada (`@/components/ui/input`, shadcn/Tailwind). Esta story importa os **componentes reais**:
 * mexer em `input.tsx`, `input-group.tsx` ou `field.tsx` muda o app e o Storybook juntos.
 *
 * **Como os design systems chamam:** o primitivo é *Input* (shadcn, Ant), *Text Field* (Material), *Text Input*
 * (Carbon), *TextField* (Polaris). Aqui o primitivo é **Campo** (`Input`); "Formulário" é o agrupamento maior.
 *
 * **Espaçamento único (regra do DS):** todo campo é embrulhado por `Field`, com `FieldLabel` em cima. O
 * intervalo rótulo→campo é sempre 8px (`gap-2`) e os paddings laterais do campo são sempre os mesmos, em
 * todos os exemplos — simples, com ícone, com prefixo/sufixo, número, taxa, senha. Nada de `mt-1.5` avulso.
 *
 * - **Tamanhos** acompanham os botões: 40 (padrão) e 36 (pequeno); 32 é a versão densa (tabelas e barras).
 * - **Estados**: padrão, hover, foco, preenchido, desabilitado, somente leitura, erro, sucesso.
 * - **Ícone, prefixo, sufixo, limpar** com `InputGroup`. Tipos especiais: número com setas, taxa, valor financeiro, máscara.
 * - Texto de ajuda, erro e sucesso em **12px**; o erro tem ícone de círculo (DESIGN.md · nunca só cor).
 */
const meta: Meta = {
  title: "Components/Field",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

/* ---------- tamanhos ---------- */

export const Tamanhos: Story = {
  name: "Sizes · 40 / 36 / 32",
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      {[
        { s: "default", h: "40 px", l: "Padrão" },
        { s: "sm", h: "36 px", l: "Pequeno" },
        { s: "xs", h: "32 px", l: "Denso" },
      ].map(({ s, h, l }) => (
        <div key={s} className="flex items-center gap-4">
          <span className="type-meta w-16 shrink-0">{l}</span>
          <Input inputSize={s as "default" | "sm" | "xs"} placeholder="Digite aqui" />
          <span className="type-data shrink-0 text-muted-foreground">{h}</span>
        </div>
      ))}
    </div>
  ),
}

/* ---------- rótulos ---------- */

export const Rotulos: Story = {
  name: "Label · top and side",
  render: () => (
    <div className="flex w-full max-w-[30rem] flex-col gap-5">
      <Field>
        <FieldLabel htmlFor="r-solicitante">Solicitante</FieldLabel>
        <Input id="r-solicitante" placeholder="Nome de quem pede a PT" />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel htmlFor="r-os" className="w-40 shrink-0 whitespace-nowrap">Ordem de serviço</FieldLabel>
        <Input id="r-os" placeholder="OS-0000" />
      </Field>
    </div>
  ),
}

/* ---------- estados ---------- */

export const Estados: Story = {
  name: "States",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid w-full max-w-2xl gap-x-8 gap-y-5 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="st-def">Padrão</FieldLabel>
        <Input id="st-def" placeholder="Digite aqui" />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-hover">Hover</FieldLabel>
        <Input id="st-hover" defaultValue="Passe o mouse" className="border-border-strong" />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-focus">Foco</FieldLabel>
        <Input id="st-focus" defaultValue="Campo em foco" className="border-ring ring-3 ring-ring/50" />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-fill">Preenchido</FieldLabel>
        <Input id="st-fill" defaultValue="Caldeira de recuperação" />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-off">Desabilitado</FieldLabel>
        <Input id="st-off" defaultValue="Definido na emissão" disabled />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-ro">Somente leitura</FieldLabel>
        <Input id="st-ro" defaultValue="PT-2026-0142" readOnly className="tabular-nums" />
      </Field>
    </div>
  ),
}

/* ---------- obrigatório ---------- */

export const Obrigatorio: Story = {
  name: "Required · asterisk",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-5">
      <Field>
        <FieldLabel htmlFor="ob-exec">Executante <FieldRequired /></FieldLabel>
        <Input id="ob-exec" placeholder="Quem executa o serviço" required aria-required />
        <FieldDescription>O asterisco vermelho no fim do rótulo marca o campo obrigatório.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="ob-area">Área <FieldRequired /></FieldLabel>
        <Input id="ob-area" placeholder="Área da planta" required aria-required />
      </Field>
    </div>
  ),
}

/* ---------- mensagens (12 px) ---------- */

export const Mensagens: Story = {
  name: "Help, error and success",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Field>
        <FieldLabel htmlFor="m-ajuda">Justificativa</FieldLabel>
        <Input id="m-ajuda" placeholder="Explique o motivo" />
        <FieldDescription>Até 500 caracteres; aparece no histórico da PT.</FieldDescription>
      </Field>

      <Field data-invalid>
        <FieldLabel htmlFor="m-erro">Número de pessoas</FieldLabel>
        <Input id="m-erro" defaultValue="0" aria-invalid className="tabular-nums" />
        <FieldError>Informe ao menos uma pessoa na equipe.</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor="m-ok">TAG do ativo</FieldLabel>
        <Input id="m-ok" defaultValue="PE-1001" aria-describedby="m-ok-msg" className="tabular-nums" />
        <p id="m-ok-msg" className="flex items-center gap-1.5 text-xs text-st-ok-fg">
          <CircleCheckIcon className="size-3.5 shrink-0" aria-hidden />TAG encontrada no cadastro.
        </p>
      </Field>
    </div>
  ),
}

/* ---------- ícones, prefixo, sufixo, limpar ---------- */

export const ComIcone: Story = {
  name: "With icon · left and right",
  render: () => (
    <div className="flex w-80 flex-col gap-5">
      <Field>
        <FieldLabel htmlFor="ic-busca" className="sr-only">Buscar equipamento</FieldLabel>
        <InputGroup>
          <InputGroupAddon align="inline-start"><SearchIcon /></InputGroupAddon>
          <InputGroupInput id="ic-busca" placeholder="Buscar equipamento" />
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel htmlFor="ic-email" className="sr-only">E-mail</FieldLabel>
        <InputGroup>
          <InputGroupInput id="ic-email" type="email" placeholder="voce@planta.com" />
          <InputGroupAddon align="inline-end"><AtSignIcon /></InputGroupAddon>
        </InputGroup>
      </Field>
    </div>
  ),
}

export const PrefixoESufixo: Story = {
  name: "Prefix and suffix",
  render: () => (
    <div className="flex w-80 flex-col gap-5">
      <Field>
        <FieldLabel htmlFor="ps-tag">TAG do ativo</FieldLabel>
        <InputGroup>
          <InputGroupAddon align="inline-start"><InputGroupText>PE-</InputGroupText></InputGroupAddon>
          <InputGroupInput id="ps-tag" placeholder="1001" className="tabular-nums" />
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel htmlFor="ps-pressao">Pressão de teste</FieldLabel>
        <InputGroup>
          <InputGroupInput id="ps-pressao" type="number" placeholder="0" className="tabular-nums" />
          <InputGroupAddon align="inline-end"><InputGroupText>bar</InputGroupText></InputGroupAddon>
        </InputGroup>
      </Field>
    </div>
  ),
}

export const Limpar: Story = {
  name: "With clear",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("Caldeira de recuperação")
      return (
        <Field className="w-80">
          <FieldLabel htmlFor="cl-busca" className="sr-only">Buscar</FieldLabel>
          <InputGroup>
            <InputGroupAddon align="inline-start"><SearchIcon /></InputGroupAddon>
            <InputGroupInput id="cl-busca" value={v} onChange={(e) => setV(e.target.value)} placeholder="Buscar" />
            {v && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label="Limpar" onClick={() => setV("")}><XIcon /></InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </Field>
      )
    }
    return <Demo />
  },
}

/* ---------- tipos especiais ---------- */

function Stepper({ onUp, onDown }: { onUp: () => void; onDown: () => void }) {
  const btn = "flex w-7 flex-1 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted/70"
  return (
    // Faixa de altura cheia, separada por borda e recortada no raio do campo: o hover não vaza e o bloco não
    // ultrapassa a borda direita (has-[>button]:mr-0 cancela a margem negativa padrão do addon inline-end).
    <InputGroupAddon align="inline-end" className="mr-0 h-full flex-col items-stretch gap-0 self-stretch overflow-hidden rounded-r-md border-l p-0 has-[>button]:mr-0">
      <button type="button" aria-label="Aumentar" onClick={onUp} className={cn(btn, "border-b")}><ChevronUpIcon className="size-3.5" /></button>
      <button type="button" aria-label="Diminuir" onClick={onDown} className={btn}><ChevronDownIcon className="size-3.5" /></button>
    </InputGroupAddon>
  )
}

export const Numero: Story = {
  name: "Number · with steppers",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState(2)
      const min = 0, max = 99
      const clamp = (n: number) => Math.min(max, Math.max(min, n))
      return (
        <Field className="w-44">
          <FieldLabel htmlFor="n-pessoas">Número de pessoas</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="n-pessoas" type="number" inputMode="numeric" min={min} max={max} step={1}
              value={v} onChange={(e) => setV(clamp(Number(e.target.value || 0)))}
              className="tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <Stepper onUp={() => setV((n) => clamp(n + 1))} onDown={() => setV((n) => clamp(n - 1))} />
          </InputGroup>
          <FieldDescription>Digite, use ↑ ↓ no teclado ou as setas.</FieldDescription>
        </Field>
      )
    }
    return <Demo />
  },
}

export const Taxa: Story = {
  name: "Rate · percentage",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState(80)
      const clamp = (n: number) => Math.min(100, Math.max(0, n))
      return (
        <Field className="w-44">
          <FieldLabel htmlFor="t-umidade">Umidade máxima</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="t-umidade" type="number" inputMode="numeric" min={0} max={100} step={1}
              value={v} onChange={(e) => setV(clamp(Number(e.target.value || 0)))}
              className="tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <InputGroupAddon align="inline-end" className="mr-0"><InputGroupText>%</InputGroupText></InputGroupAddon>
            <Stepper onUp={() => setV((n) => clamp(n + 1))} onDown={() => setV((n) => clamp(n - 1))} />
          </InputGroup>
        </Field>
      )
    }
    return <Demo />
  },
}

export const Financeiro: Story = {
  name: "Currency",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("1.250,00")
      return (
        <Field className="w-56">
          <FieldLabel htmlFor="f-custo">Custo estimado</FieldLabel>
          <InputGroup>
            <InputGroupAddon align="inline-start"><InputGroupText>R$</InputGroupText></InputGroupAddon>
            <InputGroupInput
              id="f-custo" inputMode="decimal" value={v}
              onChange={(e) => setV(e.target.value.replace(/[^\d.,]/g, ""))}
              className="text-right tabular-nums"
            />
          </InputGroup>
        </Field>
      )
    }
    return <Demo />
  },
}

export const Mascara: Story = {
  name: "Mask · special characters",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("PE-1001")
      return (
        <Field className="w-56">
          <FieldLabel htmlFor="mk-tag">TAG do ativo</FieldLabel>
          <Input
            id="mk-tag" value={v}
            onChange={(e) => setV(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
            placeholder="PE-0000" className="tabular-nums uppercase"
          />
          <FieldDescription>Só letras, números e hífen; vira maiúsculas.</FieldDescription>
        </Field>
      )
    }
    return <Demo />
  },
}

export const DataHora: Story = {
  name: "Date and time",
  render: () => {
    const Demo = () => {
      const [data, setData] = useState<string | undefined>("2026-11-27")
      const [hora, setHora] = useState<string | undefined>("08:00")
      return (
        <div className="flex w-full max-w-xs flex-col gap-5">
          <Field>
            <FieldLabel htmlFor="dh-data">Data <FieldRequired /></FieldLabel>
            <DateInput id="dh-data" value={data} onChange={setData} today="2026-11-27" />
            <FieldDescription>Digite dd/mm/aaaa ou use o calendário.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="dh-hora">Hora <FieldRequired /></FieldLabel>
            <TimeInput id="dh-hora" value={hora} onChange={setHora} seconds={false} picker now="08:00:00" />
            <FieldDescription>Digite hh:mm ou escolha a hora e o minuto.</FieldDescription>
          </Field>
        </div>
      )
    }
    return <Demo />
  },
}

export const Senha: Story = {
  name: "Password · show and hide",
  render: () => {
    const Demo = () => {
      const [show, setShow] = useState(false)
      return (
        <Field className="w-80">
          <FieldLabel htmlFor="pw">Senha</FieldLabel>
          <InputGroup>
            <InputGroupAddon align="inline-start"><LockIcon /></InputGroupAddon>
            <InputGroupInput id="pw" type={show ? "text" : "password"} placeholder="••••••••" />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label={show ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShow((s) => !s)}>
                {show ? <EyeOffIcon /> : <EyeIcon />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Field>
      )
    }
    return <Demo />
  },
}

export const AreaDeTexto: Story = {
  name: "Textarea · with counter",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("")
      return (
        <Field className="w-full max-w-[24rem]">
          <FieldLabel htmlFor="ta">Justificativa</FieldLabel>
          <InputGroup>
            <InputGroupTextarea id="ta" value={v} maxLength={500} onChange={(e) => setV(e.target.value)} placeholder="Explique o motivo da prorrogação" className="min-h-24" />
            <InputGroupAddon align="block-end" className="justify-end">
              <InputGroupText className="text-xs tabular-nums">{v.length}/500</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </Field>
      )
    }
    return <Demo />
  },
}
