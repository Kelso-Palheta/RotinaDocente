# Conclusão Local — Central de Avaliações, Correção R4 (03/12/2026)

## 1. Resumo das Correções (`C-R11` e `C-R5 Portal`, sem commit/push/deploy)

- **`C-R11` (`frontend/src/app/avaliacoes/[id]/page.js`, `frontend/src/components/formularios/PublicarFormulario.jsx`):**
  - Adicionado `vivoRef` com limpeza em desmontagem e helper `contextoValido(chaveInicial)` (`vivoRef.current && contextoRef.current === chaveInicial`).
  - Revalidação explícita após **cada** `await` (`obterHeaders()`, `fetch()`, `rForm.json()`, `rTurmas.json()`, `res.json()` de `salvar` e `res.json()` de `publicar`) antes de atualizar `setFormulario`, `setTurmas`, `setErro`, retornar dados ou alterar `alteracoesNaoSalvas` via `onSujoChange`.
  - Em `PublicarFormulario.jsx`, guarda `vivoRef` impede atualização tardia de `recibo`, `erro` ou `publicando` após desmontagem/remount por troca de conta.
- **`C-R5 Portal` (`frontend/src/app/aluno/notas/page.js`):**
  - Seção `"Atividades e Tarefas"` (linha ~455) agora inclui `Boolean(cursorFormularios)` na condição de visibilidade, garantindo a renderização do botão `"Carregar mais formulários"` mesmo quando `formularios` retorna `[]` com `proximoCursor` ativo (cenário legítimo ao atingir o orçamento de 10 rodadas sobre destinatários revogados) e quando não há outras atividades ou jogos.
  - Extraído `carregarMaisFormularios` com disparo exclusivamente explícito (sem auto-polling/recursão), revalidação de `vivoRef.current` e `sessionStorage.getItem('aluno_login')` antes e após `await fetch()` e `await res.json()`, deduplicação por `aplicacaoId`, preservação de `cursorFormularios` em caso de falha para permitir retry explícito e isolamento entre contas.

---

## 2. Evidências Reais Verificadas

- **Reproduções R4 (`tests/unit/components/CentralFormulariosQuartaRevisao.test.jsx`):**
  - Antes da correção (RED): `2` falhas (`JSON tardio de salvar não restaura formulário privado após troca de conta` e `Portal oferece continuação quando página vazia ainda tem cursor`).
  - Após a correção final (GREEN): **`2/2` aprovados**.
- **Novos aceites e integração real R4 (`tests/unit/components/CentralFormulariosR4Aceites.test.jsx`):** **`3/3` aprovados**:
  - Integração real `RespostasAlunoService` → `criarHandlerAlunoFormularios` → `PortalAluno` sem mock do resultado final: `215` destinatários revogados recentes + `1` ativo (`"Avaliação Ativa Após Orçamento"`); 1ª carga atinge o orçamento real de `10` rodadas retornando `{ formularios: [], proximoCursor }`, exibe `"Carregar mais formulários"` sem polling automático e, ao clicar, busca `?cursor=...` e exibe o cartão ativo;
  - Erro `500` na paginação explícita exibe `role="alert"` preservando o botão e recupera no clique seguinte; troca de `sessionStorage.aluno_login` em voo descarta JSON tardio de outra conta;
  - Em `/avaliacoes/[id]`, `publicar` com JSON tardio após troca de conta (`prof-A` → `prof-B`, 403) não exibe recibo nem restaura formulário da conta A, e desmontagem durante `salvar` não gera atualização tardia.
- **Testes dirigidos R1 + R2 + R3 + R4 (`10/10` arquivos, `23/23` testes GREEN):**
  - `CentralFormulariosQuartaRevisao.test.jsx` (`2/2`)
  - `CentralFormulariosR4Aceites.test.jsx` (`3/3`)
  - `CentralFormulariosTerceiraRevisao.test.jsx` (`3/3`)
  - `central_formularios_terceira_revisao_paginacao.test.js` (`1/1`)
  - `CentralFormulariosR3AceitesUI.test.jsx` (`2/2`)
  - `CentralFormulariosSegundaRevisao.test.jsx` (`4/4`)
  - `central_formularios_revisao_r1_revogados_paginacao.test.js` (`1/1`)
  - `central_formularios_r2_aceites.test.js` (`1/1`)
  - `CentralFormulariosR2AceitesUI.test.jsx` (`2/2`)
  - `central_formularios_correcao_r1.test.js` (`4/4`)
- **Emulador Firestore real (`demo-rotina-central-r4`):** `tests/integration/central_formularios_emulador.test.js` **`2/2` GREEN** (`CF-08` e `CF-14`).
- **Build, Lint, Diff e Integridade:**
  - `cd frontend && npm run build`: `EXIT=0` (57/57 rotas compiladas)
  - `cd frontend && npm run lint`: `LINT_EXIT=0` (`0` erros, `27` warnings pré-existentes)
  - `git diff --check`: `EXIT=0` (limpo)
  - `shasum -a 256 -c docs/evidencias/2026-12-03-central-avaliacoes-fase1/baseline-hashes.txt`: **`9/9 OK`**
  - `shasum -a 256 -c docs/evidencias/2026-12-03-questoes-multijogo-lote-b/baseline-hashes.txt`: **`5/5 OK`**
- **Suíte Vitest completa (`cd frontend && npm test -- --maxWorkers=2`):**
  - Resultado literal: **`Test Files 10 failed | 669 passed | 11 skipped (690)`** e **`Tests 25 failed | 3174 passed | 21 skipped (3220)`**.
  - Origem das 10 falhas pré-existentes/separadas (nenhum teste existente alterado sem autorização):
    - `4` fixtures antigas do Portal (`C-R8`: `BoletimFalhaSecao.test.jsx`, `PortalJogosAtividadesCiclo.test.jsx`, `PortalHistoricoRedacoes.test.jsx`, `PortalRetencao.test.jsx` — `1` falha cada, aguardando autorização);
    - `1` fixture antiga de paginação (`central_formularios_revisao_paginacao.test.js` — `1` falha, store mockado sem cursor, aguardando autorização);
    - `4` fixtures antigas de Aula Gamificada 2–3 alternativas (`M-R6`: `aula_gamificada_banco.test.js` `7`, `aula_gamificada_complementos_revisao.test.js` `1`, `aula_gamificada_jogos.test.js` `9`, `aula_gamificada_medicao_leituras.test.js` `1` — aguardando autorização);
    - `1` arquivo de revisão R3 do lote separado Multijogo (`questoes_multijogo_terceira_revisao.test.js` `2` RED — fora deste escopo da Central R4).

---

## 3. Pendências Fora do Escopo R4 (Sem Commit/Push/Deploy)

- Autorização explícita para adaptar as 5 fixtures antigas da Central/Portal (`4` `C-R8` + `central_formularios_revisao_paginacao.test.js`) sem relaxar asserções.
- Deploy dos índices do Firestore (`frontend/firestore.indexes.json`) e homologação autenticada após revisão/aprovação da R4.
- Lotes separados (`Multijogo R3` e `Apresentações S-R6`) permanecem isolados e intactos.
