# Conclusão — Central de Avaliações / Formulários (Fase 1)

**Data:** 03/12/2026  
**Escopo executado:** Implementação local completa da Fase 1 conforme `specs/CENTRAL_AVALIACOES_FASE1_SPEC.md`, `specs/CENTRAL_AVALIACOES_MODELOS_JOGOS_ESCOLARES.md`, `specs/CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md`, `docs/plans/2026-12-03-central-avaliacoes-fase1.md` e `docs/prompts/2026-12-03-antigravity-central-avaliacoes-fase1.md`.  
**Decisões e guardrails respeitados:** Nenhuma nota oficial, ranking acadêmico ou sincronização/escrita no Diário (`atividades`, `entregas`, `notasAluno`, `professores/*/turmas/data` permanecem somente leitura autorizada para turmas/alunos). Nenhuma dependência npm adicionada, nenhuma chamada real de IA, nenhum commit/push/deploy e árvore de Apresentações V2 preservada (`9/9` hashes SHA-256 OK).

---

## 1. Arquitetura e Arquivos Implementados

### Domínio puro (`frontend/src/dominio/formularios/`)
- `estados.js`: estados `aberta | encerrada | arquivada`, limites operacionais (`10` seções, `50` perguntas, `20` opções, `400` destinatários, `256 KiB` HTTP, `200 KiB` snapshot), `idEstavelValido`, `estadoEfetivoAplicacao` e `classificarSituacaoAluno`.
- `modelo.js`: `normalizarFormulario` (`schemaVersion: 1`), `TIPOS_PERGUNTA` fechados (`texto_curto`, `texto_longo`, `selecao_unica`, `selecao_multipla`, `escala`, `autoavaliacao`), `ESCALA_ROTULOS`, rejeição de HTML/scripts e campos de nota oficial, `hashCanonicoTexto`.
- `respostas.js`: `validarRespostas` (diferenciando `naoSeAplica` de omitido e de `0`, validando `autoavaliacao` 0–10 finita até 2 decimais inclusive `0`, e opção `exclusiva` em seleção múltipla) e `hashRespostasNormalizadas`.
- `modelosJogosEscolares.js`: factories puras `criarModeloJogosComissao` (`jogos_comissao_v1`, 18 perguntas) e `criarModeloJogosEstudantes` (`jogos_estudantes_v1`, 14 perguntas com `nao_participei` exclusiva), além de `instanciarModelo` com cópia imutável.
- `portal.js`: `classificarFormulariosPortal` para distribuição nas abas `Pendentes`, `Realizadas` e `Encerradas` sem transformar encerrado em enviado.

### Aplicação, Infraestrutura e APIs (`aplicacao/formularios/`, `infraestrutura/formularios/`, `app/api/`)
- `acessoServidor.js`: autenticação docente (`verifyIdToken`) e aluno (`getSessionFromRequest` cookie assinado), validação de `Origin` vs `Host` em mutações, limite de corpo `256 KiB` (`413`) e leitura autorizada de turmas no Diário (`lerTurmasDocente`).
- `FirestoreStore.js`: `destIdCanonico(ownerUid, turmaId, alunoId)` via SHA-256 (nunca por nome), consultas paginadas e `collectionGroup('destinatarios')` filtrado por `modulo: 'central_formularios'` e `destId`.
- `FormulariosService.js`, `AplicacoesService.js`, `RespostasAlunoService.js`:
  - Publicação transacional imutável (todas as leituras antes de escritas, replay idempotente por `requestId`, conflito `409`, rejeição `422` sem publicação parcial).
  - Envio atômico de resposta (`respostas/{destId}` + `destinatarios/{destId}` + exclusão de `rascunhos/{destId}`, sem contador compartilhado; replay idempotente com `0` escritas mesmo após prazo; `409` em alteração ou novo envio após prazo).
  - Acompanhamento docente por metadados de `destinatarios` sem reler textos de `respostas/*`.
- `http.js` e `runtimeServidor.js`: respostas `private, no-store`, erros sanitizados e instrumentação `getAdminDb({ modulo: 'atividades' })` com `executarComContextoConsumo` + `derivarIdentidadeAtor` (ator opaco `alu_<hash>` para aluno).
- Rotas Next.js: `/api/formularios`, `/api/formularios/turmas`, `/api/formularios/[id]`, `/api/formularios/[id]/publicar`, `/api/formularios/aplicacoes`, `/api/formularios/aplicacoes/[id]`, `/api/formularios/aplicacoes/[id]/respostas`, `/api/formularios/aplicacoes/[id]/encerrar`, `/api/formularios/aplicacoes/[id]/revogar`, `/api/aluno/formularios`, `/api/aluno/formularios/[id]`, `/api/aluno/formularios/[id]/rascunho`, `/api/aluno/formularios/[id]/enviar`.
- Índice declarado (não aplicado em produção): `collectionGroup: "destinatarios"` em `frontend/firestore.indexes.json`.

### UI e Integração ao Portal (`components/formularios/`, `app/avaliacoes/`, `app/aluno/`)
- `RendererFormulario.jsx`: renderer compartilhado entre prévia docente e formulário do aluno para os 6 tipos fechados.
- `EditorFormulario.jsx`, `PublicarFormulario.jsx`, `CentralAvaliacoes.jsx`, `AcompanhamentoAplicacao.jsx`, páginas `/avaliacoes`, `/avaliacoes/nova`, `/avaliacoes/[id]`, `/avaliacoes/aplicacoes/[id]`.
- `FormularioAluno.jsx` e `/aluno/formularios/[aplicacaoId]`: redirecionamento para `/aluno?next=...` quando `401` (sem expor `loginKey`/segredo na URL), preservação de respostas em falha de rede e confirmação de recibo.
- `FormularioPortalCard.jsx` e integração em `frontend/src/app/aluno/notas/page.js`: cards `origem: 'central_formularios'` nas abas `Pendentes`, `Realizadas` e `Encerradas` com estado de erro/retry isolado sem apagar boletim ou jogos.

---

## 2. Evidências, Custos, Capturas e Verificações

- **Testes novos (`CF-01..CF-15`):**
  - Dirigidos sem emulador (`docs/evidencias/2026-12-03-central-avaliacoes-fase1/dirigidos-central.log`): `10` arquivos aprovados (`21` testes aprovados), `1` arquivo de emulador ignorado fora do `emulators:exec`.
  - Emulador Firestore real local com JDK 21 portátil (`docs/evidencias/2026-12-03-central-avaliacoes-fase1/emulador-cf08-14.log`): `1/1` arquivo aprovado (`2/2` testes — `CF-08`: `30` envios simultâneos + replay concorrente + concorrência envio/encerramento; `CF-14`: `403` do SDK cliente por `frontend/firestore.rules`).
- **Medição de custos (`1/30/60` alunos em `docs/evidencias/2026-12-03-central-avaliacoes-fase1/custos-medicao.json`):**
  - Envio do aluno: `7` leituras, `2` gravações (`respostas/{destId}` + `destinatarios/{destId}`), `modulo: "atividades"`, `atorUid` opaco (`alu_...`) — **idêntico para 1, 30 ou 60 colegas (O(1))**.
  - Replay do aluno: `7` leituras, `0` gravações.
  - Publicação: `3` leituras e `5` / `34` / `64` gravações para `1` / `30` / `60` destinatários.
  - Acompanhamento docente (sem ler `respostas/*`): `3` leituras e `0` gravações na consulta agregada sintética.
- **Capturas CDP em viewport real (`docs/evidencias/2026-12-03-central-avaliacoes-fase1/capturas/` e `viewport-metricas.json`):**
  - `central-390.png`: `innerWidth: 390`, `scrollWidth: 390`, `overflowHorizontal: false`.
  - `central-768.png`: `innerWidth: 768`, `scrollWidth: 768`, `overflowHorizontal: false`.
  - `central-1280.png`: `innerWidth: 1280`, `scrollWidth: 1280`, `overflowHorizontal: false`.
- **Build Next.js (`build.log`):** `BUILD_EXIT=0`.
- **ESLint (`lint.log`):** `LINT_EXIT=0` (`0` erros, `27` warnings pré-existentes).
- **Hashes de baseline (`baseline-hashes.txt`) e `git diff --check`:** `9/9 OK` (incluindo `firestore.rules`, `package.json` e todos os arquivos de Apresentações V2) e `git diff --check` limpo.
- **Suíte completa (`docs/evidencias/2026-12-03-central-avaliacoes-fase1/suite-completa.log`):**
  - `651 passed | 4 failed | 10 skipped (665)` arquivos; `3139 passed | 4 failed | 20 skipped (3163)` testes (`SUITE_EXIT=1`; `10` arquivos / `20` testes de emulador Firestore ignorados sem `FIRESTORE_EMULATOR_HOST`).
  - **4 falhas exatas em testes antigos que assumem 1 único `fetch` em `frontend/src/app/aluno/notas/page.js`** (preservados sem edição conforme regra de blindagem de testes):
    1. `tests/unit/components/aluno/BoletimFalhaSecao.test.jsx:38` (`expect(fetchMock).toHaveBeenCalledTimes(2)` recebeu `4`: `2` chamadas de `/api/aluno/boletim` + `2` de `/api/aluno/formularios`).
    2. `tests/unit/components/aula-gamificada/PortalJogosAtividadesCiclo.test.jsx:24` (`expect(fetcher).toHaveBeenCalledTimes(1)` recebeu `2`: `1` de boletim + `1` de formulários).
    3. `tests/unit/components/redacao/PortalHistoricoRedacoes.test.jsx:25` (`expect(f).toHaveBeenCalledTimes(2)` recebeu `4`: `2` de boletim + `2` de formulários).
    4. `tests/unit/components/revisao/PortalRetencao.test.jsx` (mocka apenas `2` chamadas `mockResolvedValueOnce` para `fetch`; a 3ª chamada de `/api/aluno/formularios` retorna `undefined`).

---

## 3. Pendências para Próxima Etapa / Publicação
1. Revisão independente deste diff local antes de qualquer commit/push.
2. Deploy do novo índice `collectionGroup: "destinatarios"` (`frontend/firestore.indexes.json`) antes do uso em produção.
3. Homologação autenticada manual (professor cria cópia de modelo → publica para turma de teste → aluno responde via Portal e via link direto → professor acompanha recebidos e lê resposta).
4. Pendência separada de Apresentações V2 (`S-R6`: enquadramento 16:9 curto) permanece intacta fora deste lote.
