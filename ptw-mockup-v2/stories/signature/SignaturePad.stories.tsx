import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { SignaturePad } from "@/components/signature/SignaturePad"
import { initialChoice, SignatureChooser, type MarkChoice } from "@/components/signature/SignatureChooser"
import type { MarkStroke } from "@/core/signatureMark"

/**
 * Rubrica (SPEC 038). `SignaturePad`: quadro branco com linha de base, mouse, dedo ou caneta (a pressão engrossa o
 * traço), Desfazer e Limpar. `SignatureChooser`: o passo "Sua assinatura" do diálogo Assinar — usar a
 * cadastrada, rabiscar ou escrever o nome (fonte manuscrita, sem desenhar).
 */
const meta: Meta<typeof SignaturePad> = {
  title: "Assinatura/SignaturePad",
  component: SignaturePad,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof SignaturePad>

const wave: MarkStroke = Array.from({ length: 40 }, (_, i) => ({ x: 20 + i * 8, y: 70 + Math.sin(i / 3) * 25, p: 0.5 }))

export const Vazio: Story = {
  name: "Vazio",
  render: function Render() {
    const [strokes, setStrokes] = useState<MarkStroke[]>([])
    return <div className="max-w-md"><SignaturePad strokes={strokes} onChange={setStrokes} label="Quadro para desenhar a rubrica" /></div>
  },
}

export const Desenhado: Story = {
  name: "Com um desenho",
  render: function Render() {
    const [strokes, setStrokes] = useState<MarkStroke[]>([wave])
    return <div className="max-w-md"><SignaturePad strokes={strokes} onChange={setStrokes} label="Quadro para desenhar a rubrica" /></div>
  },
}

export const Desativado: Story = {
  name: "Desativado (registrando)",
  render: () => <div className="max-w-md"><SignaturePad strokes={[wave]} onChange={() => {}} label="Quadro" disabled /></div>,
}

export const EscolhaSemCadastrada: Story = {
  name: "Sua assinatura · sem rubrica cadastrada",
  render: function Render() {
    const [c, setC] = useState<MarkChoice>(initialChoice(null))
    return <div className="max-w-md"><SignatureChooser personName="Marina Costa" saved={null} loading={false} value={c} onChange={setC} /></div>
  },
}

export const EscolhaNome: Story = {
  name: "Sua assinatura · escrever meu nome",
  render: function Render() {
    const [c, setC] = useState<MarkChoice>({ option: "nome", strokes: [], keep: true })
    return <div className="max-w-md"><SignatureChooser personName="Marina Costa" saved={null} loading={false} value={c} onChange={setC} /></div>
  },
}
