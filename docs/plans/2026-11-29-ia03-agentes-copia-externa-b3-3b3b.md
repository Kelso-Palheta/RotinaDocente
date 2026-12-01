# Agentes — Revisão da cópia externa Implementation Plan

> Executar tarefa a tarefa, com a skill executing-plans quando disponível. Execução prevista pelo Antigravity; revisão independente neste chat.

**Goal:** Exigir conferência da cópia completa de cada envio aos agentes, preservando os originais locais.

**Architecture:** Domínio puro para snapshot/digest/declaracão; hook captura origem imutável e separa preparação de transporte; diálogo docente edita apenas a cópia. Rota valida declaração antes do provedor e mantém prompts/configuração existentes.

**Tech Stack:** React/Next.js e Vitest existentes; SHA-256 canônico já disponível, sem dependências novas.

---

Contrato completo: `specs/IA_AGENTES_COPIA_EXTERNA_B3_3B3B_SPEC.md`. Baseline aprovado: B3.3b3a, 2679 testes/11 ignorados. Não trabalhar em nova worktree ou publicar: preservar checkout local e mudanças alheias. Não implementar adaptações de testes pendentes antes de autorização específica.

## 1. Baseline e escopo

1. Ler AGENTS.md, RULES/PRD/TESTS_SPEC e o contrato completo acima.
2. Registrar hashes de `/api/agentes` (separando o bloco SYSTEM_PROMPTS para preservar bytes), ConversaAgente.js, HistoricoConta.js, revisão compartilhada, auth/headers/gate e testes existentes. Guardar baseline dos oito testes potencialmente adaptáveis e dos testes independentes de cópia.
3. Autorização específica recebida em 29/11/2026 (“autorizo”), registrada na spec para os oito arquivos delimitados. Respeitar estritamente preparação/confirmação e declarações nas fixtures, preservando todas as verificações; não pedir novamente essa mesma autorização nem ampliá-la.

## 2. Domínio puro

Arquivos: criar `frontend/src/dominio/agentes/RevisaoConversaIA.js` e `tests/unit/agentes_copia_externa_b33b3b.test.js`.

1. Escrever testes RED para snapshot, roles, conteúdo, limites, digest, versão/escopo e adulteração de agentId/mensagens/ordem.
2. Executar Vitest apenas do novo arquivo e guardar falha pertinente.
3. Implementar projeção/validação e declaração reutilizando `calcularImpressaoDigitalSnapshot` sem mudar o módulo compartilhado.
4. GREEN; incluir contagem de bytes do corpo final com declaração e multibyte, sem truncamento.

## 3. Revisão no cliente

Arquivos: modificar `frontend/src/hooks/agentes/useAgentChat.js` e `frontend/src/components/agentes/ChatWindow.jsx`; criar `frontend/src/components/agentes/RevisaoEnvioAgente.jsx` e `tests/unit/components/agentes/RevisaoEnvioAgenteB33b3b.test.jsx`.

1. RED com hook/UI reais: preparar sem I/O, editar user+assistant, checkbox, confirmar, cancelar e retry.
2. Separar `sendMessage`/`retryLastMessage` (preparação) de `confirmarEnvioRevisado` (único caminho de transporte) e `cancelarRevisao`. Estado pendente captura origem/versionamento e originais; qualquer alteração da cópia desmarca confirmação.
3. Transportar snapshot confirmado; persistir somente originais/resultado no dono correto, mantendo todas as guardas de B3.3b3a. A UI preserva texto original ao cancelar; não passa rascunho entre contas.
4. RED/GREEN de troca/clear/logout/unmount/StrictMode nas esperas e antes de confirmar sem rerender. Duplo clique e confirmação obsoleta não acionam rede. Verificar corpo observado no fetch, não apenas mock de callbacks.

## 4. Rota

Arquivos: modificar `frontend/src/app/api/agentes/route.js`; criar `tests/integration/agentes_copia_externa_b33b3b.test.js`.

1. RED: válida sem revisão, declaração incorreta, conteúdo adulterado, auth inválida, limites, JSON e papéis inválidos; provar zero callAI nos bloqueios.
2. Integrar validador depois das validações existentes e antes de callAI. Preservar SYSTEM_PROMPTS, resposta, userConfig e parâmetros byte a byte quando possível.
3. GREEN com callAI inspecionado: somente mensagens revisadas e configuração existente; nunca declaração/dados locais.

## 5. Regressões e entrega

1. Após autorização registrada, adaptar somente os oito arquivos delimitados na spec; preservar expectativas e semântica dos cenários assíncronos. Registrar diffs e AST, sem skips/timeouts novos ou mocks que contornem confirmação.
2. Executar no frontend:

```sh
npx --no-install vitest run --dir ../tests ../tests/unit/agentes_copia_externa_b33b3b.test.js ../tests/unit/components/agentes ../tests/integration/agentes_copia_externa_b33b3b.test.js ../tests/integration/agentes_api_revisao.test.js ../tests/integration/agentes_api_validacao.test.js ../tests/integration/ia_rotas_autenticacao.test.js
npx --no-install eslint src/dominio/agentes/RevisaoConversaIA.js src/hooks/agentes/useAgentChat.js src/components/agentes/ChatWindow.jsx src/components/agentes/RevisaoEnvioAgente.jsx src/app/api/agentes/route.js --max-warnings=0
NODE_USE_SYSTEM_CA=1 npm run build
npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests
```

3. Na raiz: conferir hashes protegidos, AST/diff autorizado e `git diff --check`; salvar logs RED/GREEN/finais em `docs/evidencias/2026-11-29-ia03-b3-3b3b/` sem sobrescrever evidências anteriores.
4. Atualizar API_SPEC/TESTS_SPEC/TASKS/estado da spec e escrever `docs/analises/2026-11-29-ia03-b3-3b3b-conclusao.md` com arquivos, comandos, resultados e pendências reais. Não declarar aprovação independente própria.
5. Entregar para revisão. Sem commit/push/deploy/gate, dados reais, API externa ou instalação.
