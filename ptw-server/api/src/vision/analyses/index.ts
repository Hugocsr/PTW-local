import { painelEletrico, type AnalysisDef } from "./painel_eletrico.js"

/** Registro de análises. Nova análise (EPI, andaime…) = novo arquivo + uma linha aqui; app, banco e contrato não mudam. */
export const ANALYSES: Readonly<Record<string, AnalysisDef>> = { [painelEletrico.key]: painelEletrico }

export const analysisOf = (key: string): AnalysisDef | undefined => ANALYSES[key]
export type { AnalysisDef, AnalysisCheck, CheckPolicy } from "./painel_eletrico.js"
