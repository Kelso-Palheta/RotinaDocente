# IA-03 B3.3b3a — Plano de isolamento das conversas por conta

> **Executor:** Antigravity, usando `executing-plans`; revisão independente neste chat.

**Objetivo:** impedir leitura, gravação, limpeza ou envio de conversa pertencente a outra conta no mesmo navegador.

**Arquitetura:** construção pura de chaves versionadas por conta/agente; hook captura origem imutável e integra reatividade do contexto de auth. Chaves globais antigas ficam intactas e inativas, sem migração automática.

**Stack:** React, localStorage existente, sessão canônica Firebase/Django, Vitest/Testing Library. Sem nova dependência.

## 1. Baseline

Ler AGENTS, RULES RN-14/RN-15, PRD/TESTS_SPEC, `specs/IA_AGENTES_REVISAO_B3_3B3_SPEC.md`. Inspecionar `useAgentChat.js`, `ChatWindow.jsx`, `AcoesConversa.jsx`, `conversaTxt.js`, `/app/agentes/page.js`, `sessaoClienteIA`, `useOptionalAuth` e domínio `ConversaAgente.js`.

Capturar cópias/hashes/assertivas dos quatro testes autorizados e hashes de API/prompts/auth/cópia textual B2, gate e testes UI intactos em `docs/evidencias/2026-11-29-ia03-b3-3b3a/`. Não alterar auth global ou schemas de banco. Não atribuir chaves globais existentes à conta atual.

## 2. Domínio de chaves — RED/GREEN

Criar `tests/unit/agentes_historico_conta_b33b3.test.js`; executar RED antes de criar `frontend/src/dominio/agentes/HistoricoConta.js`.

Casos: chaves exatas por conta canonizada + agente; UID igual Firebase/Django separado; agentId inválido/sem sessão não produz chave; backup independente; caracteres de ID codificados sem colisão. Não persistir tokens/API keys nos nomes de chave. Reusar normalização/contratos de mensagens existentes sem reescrever domínio.

## 3. Hook de histórico — RED/GREEN

Criar `tests/unit/components/agentes/IsolamentoHistoricoB33b3.test.jsx`. Usar hook real, storage simulado/inspecionável e sessão canônica real com identidades sintéticas; simular somente obtenção de tokens/provedor. Testar:

- A e B veem somente seus próprios dados por segmento, inclusive namespaces Firebase/Django com mesmo ID.
- Logout/bloqueio sem sessão: zero leitura de conteúdo, setItem/removeItem e fetch; nenhum namespace vazio.
- Legado global/backup não é exibido, enviado, migrado ou apagado; dados originais continuam byte a byte iguais.
- Corrupção: backup antes de limpar, aviso se falha/quota, somente chaves da conta; sem exclusão de outra conta.
- send/retry/clear antes de qualquer await com sessão trocada sem rerender: zero ação no contexto obsoleto.
- Troca enquanto headers/fetch/JSON pendentes: zero envio seguinte/aplicação/gravação antiga; erro/finally antigo não libera operação nova; conta antiga não recebe mensagem sob credencial nova.
- Duplo clique síncrono, clear e unmount/StrictMode não recriam histórico; retry não duplica pergunta; erro mantém conversa própria.

Implementar mínimo em `frontend/src/hooks/agentes/useAgentChat.js` e pequenos ajustes necessários em ChatWindow/ações para reatividade/uso da conversa ativa. Preservar formato de mensagens e contrato do hook sempre que possível; não modificar rota de agentes neste lote.

## 4. Fixtures autorizadas

Autorizados apenas quatro arquivos de histórico listados na spec: sessão sintética + chaves novas de histórico/backup. Todos os asserts de conteúdo/quantidade/recuperação/retry permanecem. Comparar AST com normalização virtual documentada SOMENTE das referências de chave global→conta sintética. Registrar diff manual de setup; nenhum novo skip/timeout ou teste apagado. Outros conflitos exigem autorização específica.

## 5. UI e regressões

Criar `tests/unit/components/agentes/ContaAtivaChatB33b3.test.jsx` se necessário para comprovar que ChatWindow real reage a troca de conta e que copiar/exportar/limpar não acessam conversa antiga. Não usar mock integral de useAgentChat como prova de isolamento. Regredir os testes existentes de aviso/responsividade/reutilização sem editá-los, mais contrato API de agentes, autenticação e B2/B3 pertinentes.

Em `frontend/`:

```sh
npx --no-install vitest run --dir ../tests ../tests/unit/agentes_historico_conta_b33b3.test.js ../tests/unit/components/agentes/IsolamentoHistoricoB33b3.test.jsx
npx --no-install vitest run --dir ../tests ../tests/unit/components/agentes ../tests/integration/agentes_api_revisao.test.js ../tests/integration/agentes_api_validacao.test.js ../tests/integration/ia_rotas_autenticacao.test.js
npm run build
npx --no-install vitest run --dir ../tests --maxWorkers=2
```

Rodar testes UI novos se criados, lint dos arquivos produtivos tocados com zero warnings, `git diff --check`. Validações depois da última edição, logs RED/GREEN e exit codes. Suíte com workers explícitos, sem relaxar timeout/skips. Não chamar IA real.

## 6. Entrega

Atualizar RN-15/API_SPEC se pertinente, TESTS_SPEC/TASKS e entregar `docs/analises/2026-11-29-ia03-b3-3b3a-conclusao.md` com chaves legadas preservadas, comprovação de ausência de atribuição automática, fronteiras de storage/rede, testes/AST/hashes, reatividade de conta, limitações e validações.

Retornar para revisão independente. B3.3b3b (cópia externa completa/declarada em API), recuperação legada explícita, demais endpoints e C continuam pendentes. Sem novas dependências, dados/IA reais, segredos, banco/migrações, billing/Storage, commit/push/deploy ou mensagens externas. Gate fechado.
