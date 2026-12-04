import { useEffect, useMemo, useState } from "react"
import { useRegistry } from "@/registry/store"
import { ModelPickerDialog } from "@/components/registry/ModelPicker"
import { modelOption } from "./ModelSwitch"
import { goBack, navigate } from "../nav"

/**
 * A Nova PT começa escolhendo o modelo sobre a lista de Solicitações (#nova-pt): só a modal abre, a lista
 * fica atrás. Confirmar leva ao wizard já com o modelo (#nova-pt/novo/<modelo>); fechar ou cancelar volta à
 * lista. Um único modelo ativo (ou nenhum) não tem o que escolher: segue direto, e o wizard resolve
 * (auto-seleção, ou o aviso para ativar uma versão).
 */
export function NovaPtModelGate() {
  const { state } = useRegistry()
  const options = useMemo(() => state.templates.filter((t) => t.versions.some((v) => v.status === "ativa")).map((t) => modelOption(t, undefined, state)), [state])
  const many = options.length > 1
  useEffect(() => { if (!many) navigate("nova-pt/novo", { replace: true }) }, [many])
  const [open, setOpen] = useState(true)
  if (!many) return null
  return <ModelPickerDialog open={open}
    onOpenChange={(o) => { if (!o) { setOpen(false); goBack("solicitacoes") } }}
    options={options} title="Escolha o modelo para começar"
    description="O modelo define as etapas, os locais e ativos aceitos e quem assina. Dá para trocar enquanto o rascunho não é salvo."
    confirm="Confirmar modelo"
    onConfirm={(id) => navigate(`nova-pt/novo/${id}`, { replace: true })} />
}
