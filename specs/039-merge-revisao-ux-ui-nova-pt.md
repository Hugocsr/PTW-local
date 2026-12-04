# SPEC 039 · Merge da revisão de UI/UX (Nova PT em wizard) com a rubrica

**Status:** Executada (04/12/2026)
**Origem:** branch `revisao-ux-ui-nova-pt` (commits `6401bb1` e `626c55d`, Juliane Holanda), sobre a `ptw-sgi` em `6e83d24` (SPEC 038, rubrica).

## 1. O que entra

A revisão traz a Nova PT e a PT como **wizard**, em rotas próprias e provisórias, ao lado das páginas atuais (que continuam valendo):

- `#nova-pt-v2`: escolha do modelo (ModelPicker), Escopo como etapa 1 e etapas em cartões;
- `#pt-v2/<id>`: a PT em etapas, com abas Etapas, PT completa, Equipe e Histórico no cabeçalho, barra de ações fixa no pé (ActionBar) e cartão de vez (TurnCard).

Também ajusta chips da trilha (StageChip), cabeçalho de página (slot `tabs`), PlacePicker, AssetTreePicker, rascunho do Escopo (`draftScope`, rascunhos na demonstração) e o toast acima da barra de ações. Banco, OpenAPI e regras não mudam.

## 2. Conflitos e como foram resolvidos

| Arquivo | Nossa versão (SPEC 038) | Revisão | Resultado |
|---|---|---|---|
| `components/work/AssinarDialog.tsx` | rodapé `sticky` para os botões não sumirem com a rubrica | conteúdo rolável + rodapé fora da rolagem, resumo do Escopo com "Alterar" | Fica o layout da revisão (rolagem + rodapé fixo, `sm:max-w-2xl`, Escopo), com a seção **Sua assinatura** e o botão com a miniatura da rubrica |
| `data/memory/index.ts` | `markUrl` (rubrica na demonstração) | `memoryDrafts` (rascunhos do wizard) | As duas linhas |

O wizard assina pelo mesmo `AssinarDialog`, então a rubrica vale nele sem mudança. Não há "Segure para…" em nenhum caminho.

## 3. Verificação (04/12/2026)

- **App:** `tsc -b` e `eslint` limpos; **565 testes** (61 arquivos); build ok.
- **API:** `tsc` limpo; `sync-shared --check` com 43 arquivos iguais; **278 testes com o banco real**.
- **Demonstração:** em `#pt-v2/<id>`, preencher a Reabilitação e assinar abre o diálogo com Escopo, verificações e **Sua assinatura**; a assinatura entra com a rubrica no cartão da etapa. `#nova-pt-v2` abre a escolha do modelo. Sem erros de página.

## 4. Ponto de restauração

Antes do merge: tag `restauro/2026-12-04-antes-wizard` em `6e83d24`. Para voltar depois de publicado: `git revert -m 1 <commit do merge>`. Nenhum script de banco nesta publicação.

## 5. O wizard passa a ser a PT (pedido do Hugo, 04/12/2026)

Depois do merge, a tela antiga ainda aparecia: o wizard só abria pelos endereços de revisão. Agora:

- `#nova-pt` e `#pt/<id>/<aba>` abrem o wizard. Assim o botão Nova PT, o Dashboard, as listas, a busca (Ctrl+K), a Auditoria e os links de PT que prende o ativo levam a ele.
- `#nova-pt-v2` e `#pt-v2/<id>` continuam valendo e são reescritos para os endereços acima. `#nova-pt/<id>` (rascunho) também abre o wizard.
- O painel **Cenários** (trocar de pessoa, servidor fora do ar) aparece só na demonstração, nunca com a API. Saiu dele o link "Ver versão atual".
- `NewPermitView` não é mais usado por rota; `PermitDetailView` fica porque o wizard reaproveita `History` e `Team`. A remoção do código antigo fica para uma limpeza à parte.

Verificação: `tsc`, `eslint`, **565 testes** e build ok. Na demonstração, o botão Nova PT abre a escolha de modelo, o link do Dashboard abre o wizard com as abas, a troca de aba atualiza o endereço, `#pt-v2/<id>` é reescrito e a assinatura pelo wizard sai com a rubrica. Sem erros de página.

## 6. Efeito na Preview da revisão

Depois deste merge, a `revisao-ux-ui-nova-pt` pode receber a `ptw-sgi` e passa a assinar com a rubrica, sem o erro PTW38.
