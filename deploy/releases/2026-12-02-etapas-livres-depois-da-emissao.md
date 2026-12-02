# Release 02/12/2026: etapas livres depois da Emissão (SPEC 030)

**Banco:** sem mudança. Não há script para rodar no Supabase.

## O que muda para quem usa

- **Mais lugares para etapas livres:** no Fluxo de um modelo, agora dá para criar etapas livres também entre Emissão e Aceite no campo (a PT fica Emitida) e entre Aceite no campo e Entrega (a PT fica Ativa). Exemplos: Preparação e Isolamento antes do aceite; Execução, Teste, Liberação e Religamento durante o trabalho.
- **Onde continua proibido:** entre Entrega e Aceite da área, e depois do Aceite da área. A ativação da versão recusa.
- **Texto ao lado do nome:** cada etapa livre mostra em que estado a PT estará enquanto ela for a etapa da vez, com um ⓘ que explica como ela funciona.
- **Etapa opcional por PT:** coloque um item de marcação antes das etapas (por exemplo, "Etapas desta PT") e, nas assinaturas de cada etapa, use "Obrigatória só quando" com a opção dela. Sem a opção marcada, a PT passa direto pela etapa.
- **A Entrega espera as etapas da fase Ativa.** A saída de emergência continua: se a janela vencer, ou se o trabalho for parado e não retomado, a PT vai direto para a Entrega e as etapas que faltavam ficam puladas.
- **Módulo elétrico:** os campos de isolamento continuam antes da Emissão e os de reenergização no Aceite da área.
- **Importação de pacote:** aceita as etapas livres nesses espaços e mantém a ordem do pacote.

## Para instalar

1. Faça o push do branch `ptw-sgi`. Não há script de banco.
2. Copie `deploy\releases\2026-12-02-etapas-livres-skill\SKILL.md` e `padroes.md` para `.claude\skills\ptw-modelo-de-formulario\`.
