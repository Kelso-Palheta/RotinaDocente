# Antigravity — Lote B: acabar com releitura integral no polling

Leia integralmente AGENTS.md, specs/RULES.md, PRD.md, TESTS_SPEC.md, **specs/AULA_GAMIFICADA_LOTE_B_SPEC.md**, **docs/plans/2026-11-30-aula-gamificada-lote-b.md**, conclusão do Lote A e sua terceira revisão independente.

Implementar localmente, por etapas RED/GREEN do plano: agregados/projeções duráveis por sala, separados por papel e atualizados atomicamente nas mutações; GET com autorização atual e leituras direcionadas O(1); preparação única de legado sem reset; versão de leitura separada da revision de controle. Nada de cache global de resposta docente, gabarito antecipado, autorização cacheada, repetição de pontos ou listagens históricas deslocadas para cada tentativa.

Metas: zero listagens de participantes/respostas no GET preparado e <=8 documentos aluno/<=3 docente incluindo autorização; medir frio/quente/mutações/retries e apresentar orçamento real para aula longa. Não prometer capacidade ilimitada do Spark. Não basta passar um teste de contador: comprovar equivalência de todas modalidades/papéis/fases, grupo compartilhado, aberta/manual, memória, revelação e ranking acumulado.

**Autorização específica recebida em 30/11/2026 (“autorizo”), registrada na spec/TASKS.** Pode adaptar `tests/unit/aula_gamificada_medicao_leituras.test.js` exclusivamente no escopo abaixo; não pedir novamente essa autorização nem ampliá-la. Escopo autorizado: somente contador/categorias, preparação e expectativas de custo, preservando cenários e autenticação/autorização; reportar preparação sem ocultar seu custo. Demais testes recebidos não autorizados para edição. Conflito adicional exige arquivo/delta exatos; não implementar bypass para passar fixture.

Seguir arquivos/testes/validações do plano. Medir limites de documento/transação e contenção, preservando fontes canônicas e idempotência. Não editar regras para liberar documentos internos ou refatorar store compartilhado da Revisão. Sem dependências, billing, migração em massa, dados reais, chamada IA, commit/push/deploy ou abertura de gate. Preservar Lote A e mudanças alheias; não misturar progressivo ou IA b4b.

Entregar relatório de capacidade, logs RED/GREEN/finais, hashes/diffs autorizados e atualizações de specs/pendências para revisão independente. Não autoaprovar nem afirmar recuperação de cota já consumida.
