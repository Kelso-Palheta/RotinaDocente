# Conclusão R1 — Central de Avaliações / Formulários (Fase 1)

**Data:** 03/12/2026  
**Escopo executado:** Correções `C-R1..C-R7`, `C-R9`, `C-R10` e compatibilidade Django da primeira revisão independente (`docs/analises/2026-12-03-central-avaliacoes-fase1-revisao.md`), preservando autoavaliação numérica opcional `0–10`, zero nota oficial/lançamento no Diário, testes antigos (`C-R8` intacto sem autorização) e árvore local de Apresentações V2 (`9/9` hashes SHA-256 OK).

---

## 1. Correções Aplicadas por Achado

| Achado | Correção aplicada | Arquivos |
|---|---|---|
| **C-R1 (P1)** | `classificarSituacaoAluno` agora exige `enviadoEmMs !== null && enviadoEmMs !== undefined && Number(enviadoEmMs) > 0` (ou `resposta` presente); `Number(null) === 0` não classifica mais recém-publicado como enviado. `RespostasAlunoService.listarCards` também não fabrica `resposta: { ok: true }` a partir de `enviadoEmMs`. | `frontend/src/dominio/formularios/estados.js`, `frontend/src/aplicacao/formularios/RespostasAlunoService.js` |
| **C-R2 (P1)** | `EditorFormulario` rastreia `edicaoSeqRef` e `sujo` (+ `beforeunload`): salvamento lento não sobrescreve edições digitadas em voo (atualiza apenas `revisao` e mantém `sujo`). `FormularioAluno` trava `RendererFormulario` durante `ocupado` e confirma recibo usando o mesmo `structuredClone(respostas)` enviado. | `frontend/src/components/formularios/EditorFormulario.jsx`, `frontend/src/components/formularios/FormularioAluno.jsx` |
| **C-R3 (P1)** | `gerarIdUnico` coleta todos os IDs existentes de seções, perguntas e opções no formulário antes de gerar `sec_N`/`perg_N`/`op_N`, impedindo colisão após reabertura, cópia ou remoção. | `frontend/src/components/formularios/EditorFormulario.jsx` |
| **C-R4 (P1)** | Declarados todos os índices compostos exigidos pelas queries docentes (`formulariosPedagogicos`, `aplicacoesFormularios` com `ownerUid` + `turmaId`/`estado` + `publicadoEmMs DESC`) e `destinatarios` collectionGroup (`modulo`, `destId`, `publicadoEmMs DESC`, `aplicacaoId DESC`) em `frontend/firestore.indexes.json` (sem aplicar em produção). | `frontend/firestore.indexes.json` |
| **C-R5 (P2)** | `FirestoreStore.listarDestinatariosPorAluno` agora recebe `cursor` opaco (`{ publicadoEmMs, aplicacaoId }` em base64url) e aplica `orderBy('publicadoEmMs', 'desc').orderBy('aplicacaoId', 'desc').startAfter(...)`. `CentralAvaliacoes.jsx` e `aluno/notas/page.js` expõem botões de paginação usando `proximoCursor`. | `frontend/src/infraestrutura/formularios/FirestoreStore.js`, `frontend/src/aplicacao/formularios/RespostasAlunoService.js`, `frontend/src/components/formularios/CentralAvaliacoes.jsx`, `frontend/src/app/aluno/notas/page.js` |
| **C-R6 (P1)** | `EditorFormulario` completo: reordenar seções e perguntas (`↑`/`↓`) preservando IDs, excluir seção, editar texto de ajuda, adicionar/editar/remover opções, marcar opção `exclusiva` e botão **Copiar** em `CentralAvaliacoes.jsx` (`copiarDeId` em `FormulariosService.criar`). | `frontend/src/components/formularios/EditorFormulario.jsx`, `frontend/src/components/formularios/CentralAvaliacoes.jsx`, `frontend/src/aplicacao/formularios/FormulariosService.js` |
| **C-R7 (P2)** | `frontend/src/app/aluno/page.js` valida `?next=/aluno/...` (rejeitando destinos externos ou credenciais na URL) após login e seleção de vínculo; `Dashboard.js` adiciona entrada **Abrir Central de Avaliações** para `/avaliacoes`. | `frontend/src/app/aluno/page.js`, `frontend/src/components/Dashboard.js` |
| **C-R9 (P1)** | `RespostasAlunoService._validarElegibilidade` e `listarCards` negam qualquer vínculo com `revogado: true` mesmo com matrícula e destinatário ativos. | `frontend/src/aplicacao/formularios/RespostasAlunoService.js` |
| **C-R10 (P2)** | `RespostasAlunoService` vincula `executarComResponsavelConsumo(ap.ownerUid, ...)` somente após autorização canônica em `listarCards`, `obterFormulario`, `salvarRascunho` e `enviarResposta`, mantendo `atorUid` opaco (`alu_...`). | `frontend/src/aplicacao/formularios/RespostasAlunoService.js` |
| **Django (Limitação)** | `acessoServidor.js` aceita sessões Django verificadas via `criarAutenticadorDocenteIA` (`x-user-ai-auth-provider: 'django'`); páginas `/avaliacoes/*` usam `obterHeadersDocente(user)`. | `frontend/src/infraestrutura/formularios/acessoServidor.js`, `frontend/src/components/formularios/authDocenteCliente.js`, `frontend/src/app/avaliacoes/*` |

---

## 2. Verificações Executadas (R1)

- **Reproduções da revisão (`docs/evidencias/2026-12-03-central-avaliacoes-r1/green-reproducoes.log`):**
  - `CentralFormulariosRevisaoFase1.test.jsx`: **3/3 aprovados** (`C-R2`, `C-R3`, revisão pai).
  - `central_formularios_revisao_estado.test.js`: **2/2 aprovados** (`C-R1`).
  - `central_formularios_revisao_revogacao.test.js`: **1/1 aprovado** (`C-R9`).
  - `central_formularios_revisao_paginacao.test.js`: **1 falha mantida intacta** — o mock na linha `9` (`listarDestinatariosPorAluno: async (_, { limite }) => registros.slice(0, limite)`) reproduz a assinatura antiga sem suporte a `cursor`, portanto devolve apenas `21` itens independente de `cursor`. Não foi editado conforme regra de preservação de testes existentes.
- **Novos testes de aceite R1 (`docs/evidencias/2026-12-03-central-avaliacoes-r1/green-r1-novos.log`):** **2/2 arquivos, 5/5 testes aprovados**:
  - `tests/integration/central_formularios_correcao_r1.test.js` (`4/4`): fluxo integrado `publicação (enviadoEmMs: null) → lista Portal → envio` via runtime HTTP com `responsavelUid` fixado após autorização, paginação real no `FirestoreStore` (`20 + 10`), matriz completa de revogação (`C-R9`) e autenticação Django verificada.
  - `tests/unit/components/CentralFormulariosCorrecaoR1.test.jsx` (`1/1`): controles completos de edição/opções/exclusividade/ordem preservando IDs (`C-R6`).
- **Dirigidos da Central (`docs/evidencias/2026-12-03-central-avaliacoes-r1/dirigidos-r1.log`):** `15 passed | 1 failed | 1 skipped (17)` arquivos; `32 passed | 1 failed | 2 skipped (35)` testes (única falha: `central_formularios_revisao_paginacao.test.js:9`; `central_formularios_emulador.test.js` ignorado fora do `emulators:exec`).
- **Emulador Firestore real local (`docs/evidencias/2026-12-03-central-avaliacoes-r1/emulador-r1.log`):** `1/1` arquivo aprovado, `2/2` testes aprovados (`EMU_R1_EXIT=0`: `30` envios concorrentes + replay/encerramento + negação `403` de rules).
- **Build (`build-r1.log`):** `BUILD_R1_EXIT=0`.
- **ESLint (`lint-r1.log`), hashes e `git diff --check`:** `LINT_R1_EXIT=0` (`0` erros, `27` warnings pré-existentes), `9/9` hashes OK e `git diff --check` limpo.
- **Suíte completa (`docs/evidencias/2026-12-03-central-avaliacoes-r1/suite-completa-r1.log`):** `656 passed | 5 failed | 10 skipped (671)` arquivos; `3150 passed | 5 failed | 20 skipped (3175)` testes (`SUITE_R1_EXIT=1`; `10` arquivos / `20` testes de emulador ignorados sem `FIRESTORE_EMULATOR_HOST`; as `5` falhas correspondem exatamente aos `4` testes antigos do Portal `C-R8` e ao mock sem `cursor` de `central_formularios_revisao_paginacao.test.js:9`, todos preservados sem edição).

---

## 3. Pendências para Autorização / Próxima Etapa
- **C-R8 (4 testes antigos do Portal com expectativa rígida de contagem global de `fetch` em `/aluno/notas`, aguardando autorização específica para adaptação):**
  1. `tests/unit/components/aluno/BoletimFalhaSecao.test.jsx:38` (`toHaveBeenCalledTimes(2)` recebe `4`).
  2. `tests/unit/components/aula-gamificada/PortalJogosAtividadesCiclo.test.jsx:24` (`toHaveBeenCalledTimes(1)` recebe `2`).
  3. `tests/unit/components/redacao/PortalHistoricoRedacoes.test.jsx:25` (`toHaveBeenCalledTimes(2)` recebe `4`).
  4. `tests/unit/components/revisao/PortalRetencao.test.jsx` (mock sequencial com apenas `2` respostas `mockResolvedValueOnce`).
- **Reprodução C-R5 (`tests/integration/central_formularios_revisao_paginacao.test.js:9`):** requer suporte a `cursor` no mock caso mantida como teste permanente (o contrato real com `FirestoreStore` já está coberto em `central_formularios_correcao_r1.test.js`).
- Deploy dos índices (`frontend/firestore.indexes.json`), homologação autenticada e segunda revisão independente antes de publicação.
