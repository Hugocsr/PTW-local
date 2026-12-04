import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { ModelBar, ModelPicker, ModelPickerDialog, type ModelOption, type ModelStage } from "@/components/registry/ModelPicker"

/**
 * Escolha do modelo (`ModelPicker`, `ModelBar`, `@/components/registry/ModelPicker`): a primeira decisão da Nova PT.
 * Um cartão por modelo ativo, com versão, tipos de trabalho e o caminho das etapas em blocos com ícone (o ícone
 * segue o papel da etapa, nunca o nome). A Nova PT começa nesta escolha, num modal grande (`ModelPickerDialog`). Escolher só
 * marca o cartão (setas passam de um para outro); quem confirma é o botão da tela. Acima de oito modelos aparece a
 * busca. Escolhido, o modelo vira uma linha (`ModelBar`) com "Trocar" enquanto o rascunho não é salvo.
 */
const meta: Meta<typeof ModelPicker> = { title: "Componentes/ModelPicker", component: ModelPicker, tags: ["autodocs"] }
export default meta
type Story = StoryObj<typeof ModelPicker>

const base: ModelStage[] = [{ name: "Solicitação", kind: "solicitacao" }, { name: "Emissão", kind: "emissao" }, { name: "Aceite no campo", kind: "aceite_campo" }, { name: "Entrega", kind: "entrega" }, { name: "Aceite da área", kind: "aceite_area" }]
const options: ModelOption[] = [
  { id: "quente", name: "Trabalho a quente", version: 3, workTypes: ["Solda", "Corte"], stages: base, holdsEquipment: true },
  { id: "altura", name: "Trabalho em altura", version: 2, workTypes: ["Altura"], stages: [base[0], { name: "Análise de risco" }, ...base.slice(1)], holdsEquipment: true },
  { id: "eletrica", name: "Intervenção elétrica (NR-10)", version: 1, workTypes: ["Elétrica"], stages: [base[0], base[1], { name: "Bloqueio e etiquetagem" }, ...base.slice(2)], holdsEquipment: true },
  { id: "bypass", name: "Desabilitação de intertravamento", version: 4, workTypes: [], stages: base, holdsEquipment: false },
]

function Pick({ list }: { list: ModelOption[] }) {
  const [v, setV] = useState("")
  return <ModelPicker options={list} value={v} onChange={setV} />
}

export const Cartoes: Story = { name: "Cartões", render: () => <Pick list={options} /> }
export const ComBusca: Story = {
  name: "Com busca (mais de oito)",
  render: () => <Pick list={Array.from({ length: 10 }, (_, i) => ({ ...options[i % 4], id: `m${i}`, name: `${options[i % 4].name} ${i + 1}` }))} />,
}
export const Escolhido: Story = { name: "Escolhido (linha do topo)", render: () => <ModelBar option={options[0]} onChange={() => {}} /> }
export const Fixo: Story = { name: "Fixo (rascunho salvo)", render: () => <ModelBar option={options[3]} lockedWhy="O modelo fica fixo depois que o rascunho é salvo." /> }
function NovaPTDemo() {
  const [o, setO] = useState(true)
  return <><button onClick={() => setO(true)}>Abrir</button><ModelPickerDialog open={o} onOpenChange={setO} options={options} title="Nova PT: qual é o trabalho?" description="O modelo define as etapas, os locais e ativos aceitos e quem assina." confirm="Começar com este modelo" onConfirm={() => setO(false)} /></>
}
export const NovaPT: Story = { name: "Modal da Nova PT", render: () => <NovaPTDemo /> }
