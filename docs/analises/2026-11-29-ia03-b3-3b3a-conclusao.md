# Conclusão — IA-03 B3.3b3a: Histórico dos Agentes Separado por Conta (29/11/2026)

> **Estado:** Correção **P2** aplicada em `ChatWindow.jsx` e `CopiarRespostaBotao.jsx` com evidências em [`docs/evidencias/2026-11-29-ia03-b3-3b3a-correcao-copia/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-29-ia03-b3-3b3a-correcao-copia/) (preservando [`docs/evidencias/2026-11-29-ia03-b3-3b3a/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-29-ia03-b3-3b3a/) e [`docs/evidencias/2026-11-29-ia03-b3-3b3a-revisao/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-29-ia03-b3-3b3a-revisao/)); **pronto para segunda revisão independente** (não declarar aprovado globalmente). Gate `/api/assistencia-ia` permanece fechado (`habilitado: false`); **B3.3b3b não executado**; sem commit, push ou deploy.

---

## 1. Delta Produtivo

Arquivos produtivos criados/alterados (4 arquivos no escopo estrito de Agentes):
1. `frontend/src/dominio/agentes/HistoricoConta.js` *(novo)* — domínio puro sem dependência de browser ou banco. Define `AGENTES_VALIDOS_HISTORICO` (`ensino-medio`, `fundamental-2`), `PROVEDORES_CONTA_HISTORICO` (`firebase`, `django`), normalização estrita de identidade canônica (`normalizarContaCanonicaHistorico`, rejeitando ausência de namespace, provedores desconhecidos, espaços ou controles), construção exata das chaves `agente_history_v2:${encodeURIComponent(contaCanonica)}:${agentId}` e `agente_history_backup_v2:${encodeURIComponent(contaCanonica)}:${agentId}`, e `construirContextoHistoricoAgente` com retorno congelado (`Object.freeze`) ou `null` (sem fallback global).
2. `frontend/src/hooks/agentes/useAgentChat.js` — integra reatividade do contexto de autenticação existente via `useOptionalAuth()` (em conjunto com `obterContaAtualIA()`, exigindo convergência fail-closed quando dentro de `AuthProvider` e mantendo compatibilidade quando montado fora do provider); bloqueia leitura/gravação/remoção/envio/retry sem sessão canônica válida; captura origem imutável (`conta`, `agentId`, `storageKey`, `backupKey`, versão e `AbortController`); passa `contaEsperada: origem.conta` para `obterHeadersAutenticadosIA`; revalida antes de `getItem`/`setItem`/`removeItem`, `sendMessage`, `retryLastMessage`, `clearHistory` e após cada `await` (`headers`, `fetch`, `res.json()`); usa trava síncrona contra duplo clique (`sendingRef`) e trava `sessaoInvalidada` + `sessaoInvalidadaRef` para impedir que uma instância obsoleta re-renderizada adote ou leia a nova conta após troca/encerramento sem rerender do auth; limpa apenas `origem.storageKey` em `clearHistory` (preservando backups v2, demais contas e legado global); mantém `StrictMode`, recuperação/backup/quota isolados por conta/agente e expõe `hasValidSession`, `accountKey` e `validarSessaoAtiva`.
3. `frontend/src/components/agentes/ChatWindow.jsx` — consome `hasValidSession`, `accountKey` e `validarSessaoAtiva` com valores padrão compatíveis com mocks existentes; vincula o rascunho de entrada a `accountKey` para descartá-lo imediatamente na troca/logout sem usar efeito imperativo; remonta `AcoesConversa` com `key={`${accountKey}:${agente.id}`}` para fechar diálogos abertos na troca de conta/agente; exibe aviso acessível (`role="status"`) e bloqueia textarea/envio quando `!hasValidSession`.
4. `frontend/src/components/agentes/AcoesConversa.jsx` — aceita `validarSessaoAtiva` (padrão `() => true`) e bloqueia o download TXT (`role="alert"`) se a sessão tiver mudado sem rerender enquanto o diálogo estava aberto.

**Arquivos preservados intactos (`16/16` hashes SHA-256 `OK` em `protected-hashes.txt`):** `/api/agentes/route.js`, `ConversaAgente.js`, `agentesConfig.js`, `auth-context.js`, `sessaoClienteIA.js`, `aiHeaders.js`, `assistencia-ia/route.js`, `revisaoConteudoIA.js`, 4 testes UI/reutilização não autorizados (`AgentesHistoricoAviso`, `AgentesResponsividade`, `AgentesReutilizacao`, `AgentesReutilizacaoRevisao`), 2 integrações HTTP de agentes, `agentes_config.test.js` e `ia_rotas_autenticacao.test.js`.

---

## 2. Legado Global Intacto e Inativo + Fronteiras de Storage/Rede

- As chaves globais antigas (`agente_history_{agentId}` e `agente_history_backup_{agentId}`) não são lidas, migradas, atribuídas à conta ativa, enviadas ao provedor em `POST /api/agentes` nem apagadas em `clearHistory()` ou recuperação de corrupção — comprovado byte a byte em `IsolamentoHistoricoB33b3.test.jsx`.
- Recuperação futura desses dados legados exigirá etapa própria com consentimento e identificação de autoria.
- Sem sessão válida: `localStorage.getItem`/`setItem`/`removeItem` e `fetch` têm `0` chamadas.
- Troca ou encerramento de sessão sem rerender: operações em instância obsoleta são bloqueadas antes de I/O/rede e respostas/erros/`finally` em voo são descartados sem gravar ou apagar históricos de A ou B.

---

## 3. Baseline, 4 Adaptações Autorizadas e AST

Somente os **4 arquivos autorizados em 29/11/2026** foram adaptados com fixture de sessão sintética (`obterContaAtualIA: () => 'firebase:prof-teste'`) e substituição dos literais das 3 chaves globais pelas chaves v2 correspondentes (baseline salvo em `baseline/` e diff em `diff-testes-autorizados.patch`):
- `tests/unit/components/agentes/AgentesHistoricoRevisao.test.jsx`: `7/7` asserções AST idênticas (`0` inversões)
- `tests/unit/components/agentes/AgentesHistoricoRobustez.test.jsx`: `26/26` asserções AST idênticas (`0` inversões)
- `tests/unit/components/agentes/AgentesHistoricoRevisaoIndependente.test.jsx`: `1/1` asserção AST idêntica (`0` inversões)
- `tests/unit/components/agentes/AgentesHistoricoDesmontagemRetry.test.jsx`: `13/13` asserções AST idênticas (`0` inversões)
- **Total AST (`verificacao-ast.txt`):** `47/47` cadeias `expect(...)` preservadas com normalização virtual restrita aos 3 literais v2, **0 inversões**.

---

## 4. TDD (RED → GREEN) e Validações Pós-Última Edição

1. **Domínio (`tests/unit/agentes_historico_conta_b33b3.test.js`):** RED `exit 1` (`red-dominio.log`) → GREEN `5/5` (`green-dominio.log`, `exit 0`).
2. **Hook + UI real (`tests/unit/components/agentes/IsolamentoHistoricoB33b3.test.jsx` e `ContaAtivaChatB33b3.test.jsx`):** RED `exit 1` (`red-hook-ui.log`: `7 failed | 1 passed (8)`) → GREEN `2/2` arquivos, `10/10` testes (`green-hook-ui.log`, `exit 0`: `8/8` hook + `2/2` ChatWindow com `AuthProvider`).
3. **Novos testes B3.3b3a (`final-novos.log`):** `3 passed (3)` arquivos, `15/15` testes, `exit 0`.
4. **Todos os testes de agentes + API + auth (`final-agentes-api.log`):** `14 passed (14)` arquivos, `117/117` testes, `exit 0`.
5. **Regressões B2/B3 (`final-regressoes-b2-b3.log`):** `18 passed (18)` arquivos, `95/95` testes, `exit 0`.
6. **ESLint (`final-lint.log`):** `--max-warnings=0` nos 4 arquivos produtivos → `0` erros, `0` warnings (`exit 0`).
7. **Build de produção (`final-build.log`):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → `50/50`, `exit 0`.
8. **Suíte completa com workers explícitos (`final-suite-completa.log`):**
   - Comando: `cd frontend && npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests`
   - Resultado observado: **`570 passed | 5 skipped (575)` arquivos, `2670 passed | 11 skipped (2681)` testes, `0` falhas (`Duration 196.12s`, `exit 0`)**. *(Os 5 arquivos/11 testes ignorados são os de emulador Firestore pré-existentes.)*
9. **Hashes (`final-hashes.log`), AST (`verificacao-ast.txt`) e `git diff --check`:** `16/16 OK`, `47/47` AST (`0` inversões), `diff --check` limpo (`exit 0`).

---

## 5. Limites Honestos e Pendências

- **O que B3.3b3a garante:** isolamento de chaves locais, reatividade/bloqueio por conta canônica e guarda de concorrência/origem no cliente para `localStorage` e disparo de requisições. O namespace separa contas na aplicação, **não criptografa nem defende contra scripts maliciosos no mesmo origin**.
- **O que B3.3b3a NÃO faz:** **não** implementa revisão explícita da cópia externa das mensagens nem altera `/api/agentes` (**B3.3b3b**, pendente); **não** garante anonimização nem autorização contratual.
- **Demais pendências:** B3.3b3b, recuperação legada explícita com consentimento, B3.3b4–b5 (gateway `/api/maritaca`, correção de atividades, apresentações/voz), minimização visual/prompts de imagens, decisão contratual **C** e abertura do gate `/api/assistencia-ia` (`habilitado: false`).

---

## 6. Correção P2 — Guarda de Propriedade na Cópia (`CopiarRespostaBotao.jsx`, 29/11/2026)

- **Causa raiz do P2 (`docs/analises/2026-11-29-ia03-b3-3b3a-revisao.md`):** `ChatWindow.jsx` repassava somente `conteudo` para `MessageBubble` e `CopiarRespostaBotao`, permitindo que `navigator.clipboard.writeText(conteudo)` executasse após troca de conta ou logout sem rerender intermediário.
- **Correção aplicada exclusivamente em `ChatWindow.jsx` e `CopiarRespostaBotao.jsx`:**
  1. `frontend/src/components/agentes/ChatWindow.jsx` propaga `validarSessaoAtiva` até `MessageBubble` (chaveado com `accountKey`) e `<CopiarRespostaBotao conteudo={msg.content} validarSessaoAtiva={validarSessaoAtiva} />`.
  2. `frontend/src/components/agentes/CopiarRespostaBotao.jsx` aceita `validarSessaoAtiva = () => true` (preservando compatibilidade dos usos existentes), valida imediatamente antes de `navigator.clipboard.writeText` (bloqueando cópia e exibindo `role="alert"` controlado sem reconstruir proprietário pela nova conta) e descarta feedback assíncrono em resolução ou rejeição quando `montadoRef.current` for `false`, a operação não for a vigente (`operacaoRef.current !== opId`) ou `validarSessaoAtiva()` se tornar `false` durante o `await`.
  3. `CopiaContaObsoletaRevisaoB33b3.test.jsx`, `useAgentChat.js`, `HistoricoConta.js`, `AcoesConversa.jsx`, autenticação global, API/prompts e testes existentes permaneceram **100% intactos** (`27/27` hashes `OK`).
- **Evidências TDD e pós-edição final (`docs/evidencias/2026-11-29-ia03-b3-3b3a-correcao-copia/`):**
  - **RED reprodução intacta (`red-reproducao.log`):** `CopiaContaObsoletaRevisaoB33b3.test.jsx` (`1 passed | 2 failed (3)`, `exit 1`).
  - **RED novo teste (`red-correcao-novos.log`):** `tests/unit/components/agentes/CopiaFeedbackObsoletoB33b3Correcao.test.jsx` (`5 failed | 1 passed (6)`, `exit 1`).
  - **GREEN (`green-correcao.log`):** `2 passed (2)` arquivos (`CopiaContaObsoletaRevisaoB33b3.test.jsx` `3/3` + `CopiaFeedbackObsoletoB33b3Correcao.test.jsx` `6/6`), `9/9` testes, `exit 0`.
  - **Agentes + API + Auth (`final-agentes-api.log`):** `16 passed (16)` arquivos, `125/125` testes, `exit 0`.
  - **ESLint `--max-warnings=0` (`final-lint.log`):** `0` erros, `0` avisos nos 5 arquivos produtivos (`exit 0`).
  - **Build (`final-build.log`):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → `50/50`, `exit 0`.
  - **Suíte completa (`final-suite-completa.log`):** `cd frontend && npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` → **`572 passed | 5 skipped (577)` arquivos, `2679 passed | 11 skipped (2690)` testes, `0` falhas (`196.73s`, `exit 0`)**.
  - **Hashes (`final-hashes.log`), AST (`final-ast.log`) e `git diff --check`:** `27/27 OK`, `47/47` cadeias AST idênticas (`0` inversões), `diff --check` limpo (`exit 0`).
- **Status:** pronto para **segunda revisão independente**. Gate `/api/assistencia-ia` continua fechado (`habilitado: false`); B3.3b3b e demais pendências seguem abertos; sem commit/push/deploy.

## 7. Resultado da segunda revisão independente

29/11/2026: **aprovado localmente**, conforme `docs/analises/2026-11-29-ia03-b3-3b3a-segunda-revisao.md`. Verificações próprias: 125 testes focados e 2679 na suíte completa aprovados, 11 ignorados, zero falhas; build/lint/hashes/AST/diff check aprovados. A correção não exigiu alterar a reprodução independente. B3.3b3b e demais pendências continuam abertas; gate fechado e sem publicação.
