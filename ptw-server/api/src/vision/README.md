# Verificação visual por foto (SPEC 020)

Apoio à conferência humana. **O app e o banco não conhecem o provedor**: tudo passa pelo contrato canônico
(`canonical.ts`) e pelo registro de análises (`analyses/`). Trocar o provedor mexe só aqui, no servidor.

```
app ──▶ rotas (routes/visual.ts) ──▶ VisionService (fila, prazo, 1 nova tentativa, disjuntor)
                                          └──▶ VisionProvider (port.ts) ◀── providers/<adaptador>.ts ──▶ fornecedor
banco: visual_analysis.result (canônico) · raw (bruto do fornecedor, só auditoria) · visual_review (humano)
```

## Como trocar o provedor (6 passos)

1. Crie `providers/<nome>.ts` implementando `VisionProvider` (`port.ts`): `key`, `label`, `requiresCredential`,
   `capabilities` (análises, formatos, bytes, megapixels, prazo), `analyze()` e `ready()`. Use `providers/inteliperm.ts` como gabarito.
2. **Traduza** a resposta do fornecedor para `VisualResult` usando as chaves do registro (`analyses/painel_eletrico.ts`):
   rótulo e dicionário de classes são NOSSOS. Estado desconhecido ou formato inesperado → `ProviderError("resposta_invalida")`.
3. Traduza os erros para os códigos canônicos (`indisponivel`, `foto_recusada`, `tempo_esgotado`, `desligada`, `resposta_invalida`).
   Nunca devolva segredo, nem no erro. Não siga redirecionamento; limite o tamanho lido.
4. Registre UMA linha em `ADAPTERS` (`providers/index.ts`).
5. Rode a suíte de conformidade: em `test/vision-providers.test.ts`, chame `describeProviderConformance("<nome>", {...})`
   com um servidor simulado do fornecedor (nunca o real, nunca token real).
6. Configure: `PTW_VISION_PROVIDER=<nome>`, `PTW_VISAO_URL`, e o segredo em `secrets/visao_token` (ou `PTW_VISAO_TOKEN`).
   Nenhuma tela, tabela ou rota muda. PTs antigas guardam o resultado do provedor que as analisou (`provider.key`, modelo, versão).

## Segurança

- O token só é lido na hora da chamada (`config.vision.token()`), nunca é logado, gravado ou devolvido.
- `PTW_VISION_PROVIDER=none` (padrão) desliga tudo: o catálogo responde `available: false` e o app só oferece "seguir sem análise".
- Em Docker a API não tem saída para a internet: use `compose.visao.yaml` (repassador TCP de destino fixo).
- Falha do provedor vira código canônico; o detalhe técnico vai só para o log, sem segredo.
