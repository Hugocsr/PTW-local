import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { TriangleAlertIcon, InfoIcon } from "lucide-react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel, FieldRequired } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { DateInput } from "@/components/registry/DateInput"
import { TimeInput } from "@/components/registry/TimeInput"

/**
 * Diálogo do DS (`@/components/ui/dialog`, Radix). Camada modal centrada: cabeçalho (título + descrição),
 * corpo e rodapé; fecha por Esc, pelo fundo ou pelo X. Esta story importa o **componente real**.
 *
 * **Tipos necessários** (além de confirmar e destrutivo): **formulário em diálogo** (coleta dados antes de
 * concluir, o mais comum no PTW: Assinar, Prorrogar, Nova delegação), **aviso/atenção** (condição que exige
 * ciência) e **informativo**. Sucesso não vira diálogo: vira toast (ver *Estados e avisos*).
 *
 * **Ícone?** O padrão do app é **sem ícone no cabeçalho**: o título diz a ação e a variante do botão carrega
 * o tom. Use ícone colorido só para **aviso** (âmbar) e **informativo** (azul), onde ele acrescenta
 * significado. Em confirmar/formulário/destrutivo o ícone é dispensável (o botão `stop`/`destructive` já sinaliza).
 */
const meta: Meta<typeof Dialog> = {
  title: "Components/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
}
export default meta
type Story = StoryObj<typeof Dialog>

export const Confirmacao: Story = {
  name: "Confirmation · no icon",
  render: () => (
    <Dialog>
      <DialogTrigger asChild><Button>Prorrogar</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Prorrogar a janela</DialogTitle>
          <DialogDescription>O novo fim deve ser depois do atual e respeitar o prazo máximo do modelo.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
          <Button>Confirmar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export const Formulario: Story = {
  name: "Form in dialog",
  render: () => {
    const Demo = () => {
      const [data, setData] = useState<string | undefined>("2026-11-27")
      const [hora, setHora] = useState<string | undefined>("17:00")
      return (
        <Dialog>
          <DialogTrigger asChild><Button>Prorrogar PT</Button></DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Prorrogar a janela</DialogTitle>
              <DialogDescription>Defina o novo fim e justifique. O novo fim deve ser depois do atual.</DialogDescription>
            </DialogHeader>
            {/* Data e hora separadas, com o campo estilizado do app (não o datetime-local nativo). */}
            {/* Uma coluna no celular (campos com respiro); lado a lado a partir de sm, com 32px entre os
                dois grupos para que "Data" (data + Hoje) e "Hora" (hora + Agora) não pareçam um bloco só. */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-x-8">
              <Field>
                <FieldLabel htmlFor="d-data">Data do novo fim <FieldRequired /></FieldLabel>
                <DateInput id="d-data" value={data} onChange={setData} today="2026-11-27" />
              </Field>
              <Field>
                <FieldLabel htmlFor="d-hora">Hora <FieldRequired /></FieldLabel>
                <TimeInput id="d-hora" value={hora} onChange={setHora} seconds={false} picker now="17:00:00" />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="d-just">Justificativa <FieldRequired /></FieldLabel>
              <Textarea id="d-just" maxLength={500} placeholder="Motivo da prorrogação" required aria-required />
            </Field>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
              <Button>Prorrogar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )
    }
    return <Demo />
  },
}

export const Destrutivo: Story = {
  name: "Destructive · with reason",
  render: () => {
    const Demo = () => {
      const [motivo, setMotivo] = useState("")
      return (
        <Dialog>
          <DialogTrigger asChild><Button variant="destructive">Descartar rascunho</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Descartar rascunho</DialogTitle>
              <DialogDescription>O rascunho será cancelado. O registro e seu histórico continuam na auditoria.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="d-motivo">Motivo <FieldRequired /></FieldLabel>
              <Textarea id="d-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} required aria-required placeholder="Por que o rascunho está sendo descartado" />
            </Field>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Voltar</Button></DialogClose>
              <Button variant="stop" disabled={!motivo.trim()}>Descartar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )
    }
    return <Demo />
  },
}

export const Aviso: Story = {
  name: "Warning · amber icon",
  render: () => (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline">Emitir mesmo assim</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          {/* Ícone centrado com o título (mesma linha); descrição logo abaixo, recuada para alinhar sob o título. */}
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-st-attention-surface text-st-attention-fg">
              <TriangleAlertIcon className="size-5" aria-hidden />
            </span>
            <DialogTitle>Janela perto do fim do turno</DialogTitle>
          </div>
          <DialogDescription className="pl-12">O fim previsto passa do turno. Confirme que a condição foi avaliada antes de emitir.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Revisar</Button></DialogClose>
          <Button>Emitir</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export const Informativo: Story = {
  name: "Info · blue icon",
  render: () => (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline">Sobre o prazo máximo</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          {/* Ícone centrado com o título (mesma linha); descrição logo abaixo, recuada para alinhar sob o título. */}
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-st-pending-surface text-st-pending-fg">
              <InfoIcon className="size-5" aria-hidden />
            </span>
            <DialogTitle>Prazo máximo da janela</DialogTitle>
          </div>
          <DialogDescription className="pl-12">É definido por versão do modelo e contado do início original; Prorrogar respeita esse limite.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button>Entendi</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}
