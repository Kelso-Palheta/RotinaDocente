# Conclusão — IA-03 B3.3b3b: Revisão Completa da Cópia Externa dos Agentes (29/11/2026)

> **Estado atual: aprovado localmente na terceira revisão independente (29/11).** Correções de troca/destino ausente verificadas; 2703 testes aprovados, 11 ignorados, zero falhas; focados 144/144; build/lint/hashes/AST e quatro getters autorizados aprovados. Relatório `docs/analises/2026-11-29-ia03-b3-3b3b-terceira-revisao.md`. Registros de bloqueios anteriores abaixo são históricos. Gate fechado; sem publicação.

> **Estado pós-correção de destino ausente (29/11 — pronto para 3ª revisão independente; não autoaprovado):** O ramo permissivo para `destinoOrigem.provedor === null` em `frontend/src/hooks/agentes/useAgentChat.js` foi removido e os **4 getters autorizados** (`getClientAIHeaders` em `AgentesHistoricoRevisao`, `AgentesHistoricoRobustez`, `AgentesHistoricoRevisaoIndependente` e `AgentesHistoricoDesmontagemRetry`) passaram a declarar `'x-user-ai-provider': 'gemini'` sem chave/token e sem alterar qualquer assert. Evidências próprias em [`docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-destino-ausente/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-destino-ausente/) (preservando todas as pastas anteriores). Gate `/api/assistencia-ia` permanece fechado (`habilitado: false`); sem commit, push ou deploy.

> **Histórico anterior da 2ª revisão independente (29/11):** [`docs/analises/2026-11-29-ia03-b3-3b3b-segunda-revisao.md`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/analises/2026-11-29-ia03-b3-3b3b-segunda-revisao.md) apontou aceitação de destino capturado nulo (`DestinoAusenteRevisaoIndependenteB33b3b.test.jsx`: 1 falha; focados: 139 aprovados, 1 falha), endereçada na seção 6 abaixo.

> **Histórico anterior da 1ª revisão e correção P2 (29/11):** A primeira revisão reproduziu o achado P2 (`ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx`: 1 controle aprovado, 2 falhas) descrito em `docs/analises/2026-11-29-ia03-b3-3b3b-revisao.md` e `docs/prompts/2026-11-29-antigravity-ia03-b3-3b3b-correcao-provedor.md`, endereçado na seção 5 abaixo.

---

## 1. Delta Produtivo

Arquivos produtivos criados/alterados (5 arquivos no escopo delimitado de Agentes):
1. `frontend/src/dominio/agentes/RevisaoConversaIA.js` *(novo)* — domínio puro de preparação/validação de cópia externa: constantes `VERSAO_REVISAO_AGENTES = 'ia-revisao-agentes-b3.3b3b-v1'` e `ESCOPO_REVISAO_AGENTES = 'agentes-conversa'`; seleção das últimas `50` mensagens com contagem exata de `mensagensOmitidas` antes da prévia e sem truncamento de texto; snapshot canônico exato `{ versao, escopo, agentId, messages }` sem normalização ou corte posterior; reutilização de `calcularImpressaoDigitalSnapshot`/`serializarJsonCanonico` de `revisaoConteudoIA.js` (intacto); medição UTF-8 exata do envelope JSON com declaração frente a 256 KiB; edição exclusiva de `content` invalidando confirmação anterior; validação estrita de servidor (`CONTENT_REVIEW_REQUIRED`, `CONTENT_REVIEW_INVALID`, `CONTENT_REVIEW_MISMATCH`) retornando projeção fechada `[{ role, content }]`; e alertas locais auxiliares `O(n)` sem IA externa.
2. `frontend/src/hooks/agentes/useAgentChat.js` — separa preparação local (`sendMessage`/`retryLastMessage`: zero headers, zero `fetch`, zero gravação em `localStorage`) de edição/confirmação/cancelamento (`atualizarMensagemRevisao`, `alternarConfirmacaoRevisao`, `cancelarRevisao`) e transporte único (`confirmarEnvioRevisado`). Captura origem imutável (`conta`, `agentId`, `storageKey`, `versaoBase`, `assinaturaOrigem`, `historicoBase`), revalida antes de preparar/editar/confirmar e após cada `await` (`obterHeadersAutenticadosIA` com `contaEsperada`, `fetch`, `res.json()`) inclusive em troca/logout sem rerender (`sessaoInvalidada`), persiste apenas originais e resposta recebida no proprietário correto (sem duplicar em retry e sem persistir cópia editada ou declaração), e preserva todas as guardas de B3.3b3a, StrictMode e trava de duplo clique.
3. `frontend/src/components/agentes/RevisaoEnvioAgente.jsx` *(novo)* — diálogo acessível sobre `DialogoChat` (`Revisar conteúdo para IA`) exibindo provedor pessoal conectado (sem chave/token), papéis somente leitura (`user`/`assistant`), textareas editáveis por mensagem, aviso de mensagens anteriores fora da janela de 50, alertas locais auxiliares, contador UTF-8 de envelope, nota explícita de que a confirmação não realiza anonimização automática, checkbox inicialmente desmarcado (`Revisei todas as mensagens e removi dados pessoais desnecessários.`) e botões `Cancelar` / `Confirmar e enviar`.
4. `frontend/src/components/agentes/ChatWindow.jsx` — integra `pendingReview` e `RevisaoEnvioAgente` mantendo defaults compatíveis com mocks existentes e restaura a pergunta original ao cancelar apenas se a mesma sessão válida continuar ativa (sem transferir para outra conta); mantém `CopiarRespostaBotao` e `AcoesConversa` intactos.
5. `frontend/src/app/api/agentes/route.js` — exige `validarDeclaracaoRevisaoAgentes(corpo)` após as validações prévias (`401`/`403`, `AI_KEY_REQUIRED`, `413 PAYLOAD_TOO_LARGE`, `INVALID_JSON`, `INVALID_BODY`, `INVALID_AGENT`, `INVALID_MESSAGES`) e antes de `callAI`, retornando `400 CONTENT_REVIEW_REQUIRED` / `CONTENT_REVIEW_INVALID` / `CONTENT_REVIEW_MISMATCH` com `private, no-store` / `nosniff`, preservando `SYSTEM_PROMPTS` byte a byte e encaminhando exclusivamente `revisao.mensagensProjetadas`.

---

## 2. Preservação de Hashes, `SYSTEM_PROMPTS` e 8 Adaptações Autorizadas

- **`SYSTEM_PROMPTS` (`system-prompts-check.log`):** SHA-256 `89f75d946c52be6f8133a346aaf1f0ea67df2ffa1f336c8ab3cabb1eeca31e72` **idêntico byte a byte**.
- **17 arquivos protegidos (`final-hashes.log`):** **17/17 OK** (`ConversaAgente.js`, `HistoricoConta.js`, `revisaoConteudoIA.js`, `auth-context.js`, `sessaoClienteIA.js`, `aiHeaders.js`, `assistencia-ia/route.js`, `CopiarRespostaBotao.jsx`, `AcoesConversa.jsx`, `CopiaContaObsoletaRevisaoB33b3.test.jsx`, `CopiaFeedbackObsoletoB33b3Correcao.test.jsx`, `ContaAtivaChatB33b3.test.jsx`, `AgentesHistoricoAviso.test.jsx`, `AgentesResponsividade.test.jsx`, `AgentesReutilizacao.test.jsx`, `AgentesReutilizacaoRevisao.test.jsx`, `agentes_config.test.js`).
- **8 testes autorizados em 29/11/2026 (`verificacao-ast.txt` e `diff-testes-autorizados.patch`):** adaptados exclusivamente com preparação/confirmação nos 5 testes de histórico (`AgentesHistoricoRevisao`, `AgentesHistoricoRobustez`, `AgentesHistoricoRevisaoIndependente`, `AgentesHistoricoDesmontagemRetry`, `IsolamentoHistoricoB33b3`) e `comRevisaoAgentes` (via `tests/fixtures/revisaoAgentesIA.js`) nas fixtures válidas de `agentes_api_revisao`, `agentes_api_validacao` (`AG-04h`) e `PAYLOAD_AGENTES` de `ia_rotas_autenticacao`. **Total AST sem normalização: `228/228` cadeias `expect(...)` idênticas (`0` inversões).**

---

## 3. TDD (RED → GREEN) e Validações Pós-Última Edição

1. **Domínio (`tests/unit/agentes_copia_externa_b33b3b.test.js`):** RED `exit 1` (`red-dominio.log`) → GREEN `5/5` (`green-dominio.log`, `exit 0`).
2. **Hook + UI reais (`tests/unit/components/agentes/RevisaoEnvioAgenteB33b3b.test.jsx`):** RED `exit 1` (`red-cliente.log`, `4 failed (4)`) → GREEN `4/4` (`green-cliente.log`, `exit 0`).
3. **Rota HTTP (`tests/integration/agentes_copia_externa_b33b3b.test.js`):** RED `exit 1` (`red-rota.log`) → GREEN `3/3` (`green-rota.log`, `exit 0`).
4. **Focada agentes + API + auth (`final-focados.log`):** `18 passed (18)` arquivos, `132/132` testes, `exit 0`.
5. **ESLint (`final-lint.log`):** `--max-warnings=0` nos 5 arquivos produtivos → `0` erros, `0` avisos (`exit 0`).
6. **Build (`final-build.log`):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → `50/50`, `exit 0`.
7. **Suíte completa com `--maxWorkers=2 --passWithNoTests` (`final-suite-completa.log`):** **`575 passed | 5 skipped (580)` arquivos, `2691 passed | 11 skipped (2702)` testes, `0` falhas (`Duration 202.51s`, `exit 0`)**. *(Os 5 arquivos/11 testes ignorados são os de emulador Firestore pré-existentes.)*
8. **`git diff --check`:** limpo (`exit 0`).

---

## 4. Limites Honestos e Pendências

- **Escopo da declaração:** `revisaoConteudo` comprova apenas correspondência exata entre a cópia confirmada no cliente e as mensagens recebidas em `/api/agentes`; **não garante anonimização automática, ausência de dados pessoais ou consentimento contratual** e utiliza transporte IA simulado neste lote.
- **Legado global (`agente_history_*`):** permanece byte a byte intacto e inativo; recuperação explícita continua pendente.
- **Demais pendências:** B3.3b4–b5 (gateway `/api/maritaca`, correção de atividades, apresentações/voz), minimização visual/prompts de imagens, decisão contratual **C** e abertura do gate `/api/assistencia-ia` (`habilitado: false`).

---

## 5. Correção P2 — Vínculo Imutável de Provedor/Destino na Revisão (29/11/2026)

- **Causa raiz do P2 (`docs/analises/2026-11-29-ia03-b3-3b3b-revisao.md`):** `useAgentChat.js` exibia `nomeProvedor` na prévia, mas `validarRevisaoPendenteVigente` e `confirmarEnvioRevisado` não vinculavam o identificador canônico do provedor à confirmação nem comparavam o `x-user-ai-provider` efetivo retornado por `obterHeadersAutenticadosIA` antes de chamar `fetch`.
- **Correção aplicada exclusivamente em `frontend/src/hooks/agentes/useAgentChat.js`:**
  1. Adicionadas `normalizarProvedorDestino` e `obterProvedorDestinoLocal` (leitura síncrona sem incluir chaves/tokens em estado, corpo, digest ou log).
  2. `prepararRevisao` captura `destinoOrigem = Object.freeze({ provedor: provedorOrigem })` associado ao `nomeProvedor` exibido.
  3. `validarRevisaoPendenteVigente` (usada em edição, marcação da confirmação e entrada de `confirmarEnvioRevisado`) e a checagem pós-`await obterHeadersAutenticadosIA` comparam o provedor local atual e o `x-user-ai-provider` efetivo dos headers contra `destinoOrigem.provedor`, **antes** de atualizar `conversation.messages`, persistir em `localStorage` ou chamar `fetch`.
  4. Em divergência ou ausência de provedor: `invalidarRevisaoPorProvedor` limpa apenas `pendingReview` e exibe `error` orientando preparar nova revisão — sem persistir pergunta obsoleta, sem autoenviar, sem forçar chave antiga, sem apagar originais e **sem invalidar sessão/login global** (`hasValidSession` preservado).
  5. `ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx`, `RevisaoConversaIA.js`, `RevisaoEnvioAgente.jsx`, `ChatWindow.jsx`, `route.js` (`SYSTEM_PROMPTS`), `auth-context.js`, `aiHeaders.js` e todos os testes existentes permaneceram **100% intactos** (`34/34` hashes `OK`).
- **Evidências TDD e pós-edição final (`docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-provedor/`):**
  - **RED reprodução intacta (`red-reproducao.log`):** `ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx` (`1 passed | 2 failed (3)`, `exit 1`).
  - **RED novo teste (`red-correcao-novos.log`):** `tests/unit/components/agentes/ProvedorDestinoB33b3bCorrecao.test.jsx` (`4 failed (4)`, `exit 1`).
  - **GREEN (`green-correcao.log`):** `2 passed (2)` arquivos (`ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx` `3/3` + `ProvedorDestinoB33b3bCorrecao.test.jsx` `4/4`), `7/7` testes, `exit 0`.
  - **Focada domínio + agentes + API + auth (`final-focados.log`):** `20 passed (20)` arquivos, `139/139` testes, `exit 0`.
  - **ESLint `--max-warnings=0` (`final-lint.log`):** `0` erros, `0` avisos em `useAgentChat.js` (`exit 0`).
  - **Build (`final-build.log`):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → `50/50`, `exit 0`.
  - **Suíte completa (`final-suite-completa.log`):** `cd frontend && npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` → **`577 passed | 5 skipped (582)` arquivos, `2698 passed | 11 skipped (2709)` testes, `0` falhas (`198.77s`, `exit 0`)**.
  - **Hashes (`final-hashes.log`), `SYSTEM_PROMPTS` (`system-prompts-check.log`), AST (`final-ast.log`) e `git diff --check`:** `34/34 OK`, `SYSTEM_PROMPTS` idêntico byte a byte (`89f75d946c52be6f8133a346aaf1f0ea67df2ffa1f336c8ab3cabb1eeca31e72`), `228/228` cadeias AST idênticas (`0` inversões) e `diff --check` limpo (`exit 0`).
- **Status:** pronto para **3ª revisão independente** (ver seção 6). Gate `/api/assistencia-ia` continua fechado (`habilitado: false`); sem commit/push/deploy.

---

## 6. Correção de Destino Ausente / Desconhecido (29/11/2026)

- **Causa raiz (`docs/analises/2026-11-29-ia03-b3-3b3b-segunda-revisao.md`):** `prepararRevisao` aceitava `destinoOrigem.provedor === null`, `validarRevisaoPendenteVigente` aceitava `null === null`, `obterNomeProvedorVisivel` mascarava destino ausente com texto genérico e `confirmarEnvioRevisado` mantinha ramo permissivo pós-`await obterHeadersAutenticadosIA` para `provedorCapturado === null`.
- **Correção aplicada em produção (exclusivamente `frontend/src/hooks/agentes/useAgentChat.js`):**
  1. `obterNomeProvedorVisivel(provedorOrigem)` retorna `provedorOrigem` diretamente, sem fallback genérico.
  2. `prepararRevisao` exige `obterProvedorDestinoLocal()` válido antes de montar `pendingReview`; se ausente/inválido, chama `invalidarRevisaoPorProvedor('Conecte e selecione um provedor de IA válido antes de preparar a revisão para envio.')` e retorna `{ preparado: false }` sem criar prévia, sem obter credenciais, sem persistir e sem derrubar login (`hasValidSession` permanece `true`).
  3. `validarRevisaoPendenteVigente` exige `!destinoOrigem?.provedor || !provedorAtual || provedorAtual !== destinoOrigem.provedor`.
  4. `confirmarEnvioRevisado` (pós-`await obterHeadersAutenticadosIA`) exige `!provedorCapturado || !provedorEfetivo || !provedorPosHeaders || provedorEfetivo !== provedorCapturado || provedorPosHeaders !== provedorCapturado` — **zero ramo permissivo para `null`**.
- **Adaptação estritamente autorizada nos 4 getters (`diff-quatro-getters.patch`):** alterado exclusivamente `getClientAIHeaders: () => ({})` → `getClientAIHeaders: () => ({ 'x-user-ai-provider': 'gemini' })` (sem chave/token e com `228/228` cadeias AST idênticas e `0` inversões) em `AgentesHistoricoRevisao.test.jsx`, `AgentesHistoricoRobustez.test.jsx`, `AgentesHistoricoRevisaoIndependente.test.jsx` e `AgentesHistoricoDesmontagemRetry.test.jsx`.
- **Evidências TDD e pós-edição final (`docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-destino-ausente/`):**
  - **RED reprodução intacta (`red-reproducao.log`):** `DestinoAusenteRevisaoIndependenteB33b3b.test.jsx` (`1 failed (1)`, `exit 1`).
  - **RED novo teste (`red-correcao-novos.log`):** `tests/unit/components/agentes/DestinoAusenteB33b3bCorrecao.test.jsx` (`2 failed | 2 passed (4)`, `exit 1`).
  - **GREEN (`green-correcao.log`):** `4 passed (4)` arquivos (`DestinoAusenteRevisaoIndependenteB33b3b.test.jsx` `1/1`, `DestinoAusenteB33b3bCorrecao.test.jsx` `4/4`, `ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx` `3/3`, `ProvedorDestinoB33b3bCorrecao.test.jsx` `4/4`), `12/12` testes, `exit 0`.
  - **Focada domínio + agentes + API + auth (`final-focados.log`):** `22 passed (22)` arquivos, `144/144` testes, `exit 0`.
  - **ESLint `--max-warnings=0` (`final-lint.log`):** `0` erros, `0` avisos em `useAgentChat.js` (`exit 0`).
  - **Build (`final-build.log`):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → `50/50`, `exit 0`.
  - **Suíte completa (`final-suite-completa.log`):** `cd frontend && npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` → **`579 passed | 5 skipped (584)` arquivos, `2703 passed | 11 skipped (2714)` testes, `0` falhas (`196.25s`, `exit 0`)**.
  - **Hashes (`final-hashes.log`), `SYSTEM_PROMPTS` (`system-prompts-check.log`), AST (`final-ast.log`) e `git diff --check`:** `32/32 OK` (incluindo `DestinoAusenteRevisaoIndependenteB33b3b.test.jsx` e demais arquivos protegidos), `SYSTEM_PROMPTS` idêntico byte a byte (`89f75d946c52be6f8133a346aaf1f0ea67df2ffa1f336c8ab3cabb1eeca31e72`), `228/228` cadeias AST idênticas (`0` inversões) e `git diff --check` limpo (`exit 0`).
- **Status:** pronto para **3ª revisão independente** (não autoaprovado). Pendências preservadas: recuperação legada explícita (`agente_history_*`), B3.3b4–b5, minimização visual, decisão contratual **C** e gate `/api/assistencia-ia` fechado (`habilitado: false`); sem commit, push ou deploy.
