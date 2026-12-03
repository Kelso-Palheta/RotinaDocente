# Conclusão Local — Central de Avaliações, Correções R2 (03/12/2026)

## 1. Correções Implementadas (sem commit/push/deploy)
- **C-R11 (Isolamento de conta/recurso e descarte de respostas tardias):**
  - `frontend/src/app/avaliacoes/[id]/page.js`: limpeza imediata de `formulario`, `turmas`, `erro` e `alteracoesNaoSalvas` na troca de `uid`/`id`, guarda por `contextoRef` antes e depois de `obterHeaders()` e `fetch()` em carregamento, salvamento e publicação, e isolamento por `key={`${uid}::${formulario.id}`}`.
  - `frontend/src/components/formularios/AcompanhamentoAplicacao.jsx`: limpeza imediata na troca de `aplicacaoId`, guarda por `seqRef` em carregamento, abertura de detalhe, encerramento e revogação, limpando dados/detalhe em erro (`403`).
  - `frontend/src/components/formularios/CentralAvaliacoes.jsx`: limpeza imediata e guarda `contextoSeqRef` na troca de `resolverHeaders` e paginação.
- **C-R12 / C-R2 (Bloqueio de publicação com alterações não salvas e proteção de saída):**
  - `frontend/src/components/formularios/EditorFormulario.jsx`, `PublicarFormulario.jsx` e `app/avaliacoes/[id]/page.js`: `temAlteracoesNaoSalvas` sincronizado com o editor bloqueia o botão e a chamada `publicar()`, exibindo aviso claro para salvar antes de publicar; link `← Voltar à Central` solicita confirmação se houver alterações não salvas.
  - `frontend/src/components/formularios/FormularioAluno.jsx`: controle de `rascunhoSujo` com `beforeunload` e confirmação no link `← Voltar ao Portal` enquanto não salvo/enviado.
- **C-R13 (Headers completos do adaptador Django):**
  - `CentralAvaliacoes.jsx` (`carregarMaisFormularios`, `carregarMaisAplicacoes`) e `AcompanhamentoAplicacao.jsx` (`carregar`, `useEffect`, `abrirResposta`, `encerrar`, `revogar`) passaram a usar `resolverHeaders()` preservando `x-user-ai-auth-provider: 'django'`.
- **C-R5 e C-R10 (`RespostasAlunoService.listarCards`):**
  - Paginação em lotes limitados (`MAX_RODADAS = 10`) avançando o cursor sobre itens realmente percorridos (alcançando itens ativos após 21+ revogados, múltiplos vínculos e empates sem duplicação).
  - Atribuição pós-autorização ao `professorUid` canônico (`executarComResponsavelConsumo`) nas consultas `lerTurmasDocente`, `listarDestinatariosPorAluno`, `aplicacoesFormularios` e `rascunhos`, mantendo o ator aluno opaco sem professor artificial.

## 2. Verificações Executadas
- **Reproduções R2 e aceites novos:**
  - `tests/unit/components/CentralFormulariosSegundaRevisao.test.jsx`: `4/4` GREEN.
  - `tests/integration/central_formularios_revisao_r1_revogados_paginacao.test.js`: `1/1` GREEN.
  - `tests/integration/central_formularios_r2_aceites.test.js`: `1/1` GREEN.
  - `tests/unit/components/CentralFormulariosR2AceitesUI.test.jsx`: `2/2` GREEN.
- **Emulador Firestore (`demo-rotina-central-r2`):** `central_formularios_emulador.test.js` (`2/2` GREEN).
- **Build, Lint, Diff e Hashes:** `npm run build` (`BUILD_R2_EXIT=0`), `npm run lint` (`LINT_R2_EXIT=0`, `0` erros), `git diff --check` limpo e `shasum -a 256 -c docs/evidencias/2026-12-03-central-avaliacoes-fase1/baseline-hashes.txt` (`9/9 OK`).
- **Suíte completa Vitest:** `664 passed | 6 failed | 10 skipped (680)` arquivos e `3167 passed | 12 failed | 20 skipped (3199)` testes. As 6 falhas são apenas os 4 testes antigos do Portal (`C-R8`) + `central_formularios_revisao_paginacao.test.js` (que aguardam autorização específica de adaptação de fixtures) e `questoes_multijogo_revisao_b.test.js` (escopo separado do Lote B).
