# IA-03 B3.3b2 — Plano de revisão textual do Calendário

> **Executor:** Antigravity com `executing-plans`; revisão independente neste chat.

**Objetivo:** impedir organização externa do planejamento sem conferir uma cópia textual separada da fonte.

**Arquitetura:** domínio de revisão específico reutiliza hash/canonização B2.1; modal mantém fonte/cópia/tópicos separados; POST exige declaração e projeta somente campos permitidos. Reusar OCR/auth/persistência existentes.

**Stack:** Next.js/React/Vitest/Testing Library e infraestrutura instalada. Sem novas dependências.

## 1. Baseline e contratos

Ler AGENTS, RULES (RN-51/RN-66), PRD/TESTS_SPEC e `specs/IA_CALENDARIO_REVISAO_B3_3B2_SPEC.md`. Inspecionar modal, POST, `dominio/calendario/importacao.js`, hook/persistência de calendário, domínio B2.1, sessão canônica, hook OCR B3.1 e seus testes. Guardar baselines/hashes em `docs/evidencias/2026-11-29-ia03-b3-3b2/`; não sobrescrever provas anteriores. Autorização específica dos três testes recebida em 29/11/2026 e registrada na spec/repasse; adaptar somente fixtures/cliques no escopo autorizado.

## 2. RED/GREEN do domínio

Criar `tests/unit/calendario_revisao_b33b2.test.js`; executar RED antes de criar `frontend/src/dominio/calendario/revisaoImportacaoIA.js`.

Cobrir snapshot canônico/declaração versionada e escopo; texto/disciplina/ano/defaults/limites; coerções inválidas; confirmação inicial/invalidação; fonte imutável; digest cliente/servidor compatível; cópia longa exige recorte explícito sem truncar fonte; campos extras/identidade excluídos. Reusar hash puro B2.1 sem mudar comportamento de outros escopos.

## 3. RED/GREEN do POST real

Criar `tests/integration/calendario_revisao_http_b33b2.test.js`. Importar POST real, simular Firebase/Django e transporte IA, sem mock permissivo de revisão. Provar 401/403/auth antes de I/O, ausência/adulteração/escopo errado bloqueados pré-provedor, campos inválidos sem coerção; cópia editada e somente campos permitidos no transporte, sentinela original/identidade ausentes em prompt/log. Preservar respostas 429/502/422 e validação de tópicos/duração/ordem.

Alterar mínimo em `frontend/src/app/api/calendario/importar/route.js`: revisão obrigatória e prompt apenas do snapshot validado. Sem flag permissiva pública nem uso de outro endpoint.

## 4. RED/GREEN do modal

Criar `tests/unit/components/calendario/RevisaoTextualB33b2.test.jsx`; implementar painel específico pequeno (por exemplo `RevisaoImportacaoCalendario.jsx`) se necessário, sem converter painel de redação/adaptações em extensão frágil por ternários.

Alterar `frontend/src/components/calendario/ImportPlanejamentoModal.jsx`: ação extrair abre cópia sem resolver headers; edição/confirmação/envio explícitos; resultado continua prévia; salvar separado. Fonte, disciplina/ano local e cópia não se confundem. State/ref coerentes e erros tratados fora de renderização/updaters.

Testes: zero chamadas IA/credenciais ao abrir/cancelar preview; editar cópia preserva textarea original; confirmação inicial desmarcada/invalida; tema/ano/fonte/turma/conta/arquivo/modal trocados descartam resposta e erro/finally antigos; conta muda sem rerender durante headers/fetch/JSON; duplo clique uma chamada; abort/erro preservam rascunho próprio e retry explícito; OCR visual não organiza automaticamente; salvar valida tópicos e espera gravação, preserva revisados em erro sem salvar cópia externa. Usar sessão real nos novos testes de isolamento.

## 5. Fixtures e regressões

Autorização explícita recebida em 29/11/2026: somente declaração nos dois arquivos HTTP e cliques de confirmação do teste UI listados na spec. Manter asserções e sentinelas intactas; capturar diff/AST antes/depois. Não alterar consumidores OCR antigos se não autorizado; informar qualquer conflito exato.

A partir de `frontend/`:

```sh
npx --no-install vitest run --dir ../tests ../tests/unit/calendario_revisao_b33b2.test.js ../tests/integration/calendario_revisao_http_b33b2.test.js ../tests/unit/components/calendario/RevisaoTextualB33b2.test.jsx
npx --no-install vitest run --dir ../tests ../tests/integration/calendario_importacao_segura.test.js ../tests/integration/ia_rotas_autenticacao.test.js ../tests/unit/components/calendario/ImportPlanejamentoSeguro.test.jsx ../tests/unit/components/ConsumidoresOCRB31.test.jsx ../tests/unit/components/ConsumidoresOCRB31IsolamentoRevisao.test.jsx
npm run build
npx --no-install vitest run --dir ../tests --maxWorkers=2
```

Acrescentar regressões B2/B3.1, conta/salvamento do Calendário e rotas B3.3a/b1. ESLint de todos os arquivos produtivos tocados com zero warnings; `git diff --check`. Guardar RED/GREEN, comandos, exit codes e suíte completa após última edição; configuração de workers explícita, sem alterar timeouts/skips.

## 6. Entrega

Atualizar API_SPEC/RULES/TESTS_SPEC/TASKS e entregar `docs/analises/2026-11-29-ia03-b3-3b2-conclusao.md`: delta, baseline/autorizações, transporte simulado com sentinelas, isolamento/cancelamento, regressões/lint/build/suíte e limites de privacidade. Retornar para revisão independente.

Sem código fora do lote, dependências novas, segredos, IA/dados reais, alterações de banco/migração, faturamento/Storage, commit/push/deploy ou mensagens externas. Gate fechado; agentes/gateway/apresentações/minimização visual/C pendentes.
