/**
 * Registro da análise "Painel elétrico" (nosso, estável): as verificações, o texto em português, a
 * política padrão e o dicionário de classes. O adaptador TRADUZ a resposta do fornecedor para estas chaves.
 */
export type CheckPolicy = "info" | "confirm" | "block"

export interface AnalysisCheck {
  key: string
  label: string
  /** Frase curta que o app mostra no ponto a conferir. */
  hint: string
  defaultPolicy: CheckPolicy
  /** Pode ser configurada como "impedir se confirmado" no modelo? */
  canBlock: boolean
}

export interface AnalysisDef {
  key: string
  label: string
  checks: readonly AnalysisCheck[]
  /** Classes conhecidas (rótulo em português); classe desconhecida vira "Classe: <valor>". */
  classes: Readonly<Record<string, string>>
}

export const painelEletrico: AnalysisDef = {
  key: "painel_eletrico",
  label: "Painel elétrico",
  checks: [
    { key: "componentes_expostos", label: "Componentes expostos", hint: "Aparenta painel com componentes energizados à vista.", defaultPolicy: "confirm", canBlock: true },
    { key: "sinais_dano_termico", label: "Sinais de dano térmico", hint: "Aparenta marcas de queima, derretimento ou escurecimento.", defaultPolicy: "confirm", canBlock: true },
    { key: "objeto_no_painel", label: "Objeto no painel", hint: "Aparenta objeto estranho dentro ou sobre o painel.", defaultPolicy: "confirm", canBlock: true },
    { key: "agua_no_painel", label: "Água no painel", hint: "Aparenta água ou umidade no painel.", defaultPolicy: "confirm", canBlock: true },
    { key: "area_sem_isolamento", label: "Área sem isolamento", hint: "Aparenta área de acesso sem isolamento ou sinalização.", defaultPolicy: "confirm", canBlock: true },
    { key: "protecao_arco", label: "Proteção contra arco (EPI)", hint: "Aparenta pessoa sem proteção contra arco elétrico.", defaultPolicy: "confirm", canBlock: true },
    { key: "bloqueio_visivel", label: "Bloqueio visível", hint: "Observação visual sobre bloqueio (cadeado, etiqueta).", defaultPolicy: "info", canBlock: false },
  ],
  classes: {
    exposto: "Aparenta exposto",
    fechado: "Aparenta fechado",
    sem_dano: "Sem dano aparente",
    sem_agua: "Sem água aparente",
    sem_objeto: "Sem objeto aparente",
    sem_bloqueio: "Sem bloqueio aparente",
    sem_pessoa: "Sem pessoa na imagem",
    nao_se_aplica: "Não se aplica",
  },
}
