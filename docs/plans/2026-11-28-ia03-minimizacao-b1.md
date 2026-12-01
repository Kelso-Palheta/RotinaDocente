# IA-03 B1 — Plano de implementação

**Objetivo:** reduzir metadados pessoais enviados por redação/adaptações, conforme `specs/IA_MINIMIZACAO_B1_SPEC.md`.

**Arquitetura:** projeção pura no domínio, com catálogo fechado de apoios funcionais. Builders e provedor consomem a projeção; resposta local recupera associação pelo contexto autenticado. Conteúdo livre/OCR permanece pendente de B2.

**Stack:** JavaScript, Next.js, Vitest existentes; sem dependências novas.

## 1. Fotografar a fronteira atual

Ler AGENTS, RULES, PRD, TESTS_SPEC e spec B1; conferir documentação Next local antes de alterar rotas. Registrar hash dos arquivos existentes que forem revisados, especialmente testes. Não sobrescrever baselines anteriores. Inspecionar os consumidores antes de escolher o formato local de resposta.

## 2. Redação — Red/Green

- Criar `tests/integration/ia_minimizacao_redacao_b1.test.js` interceptando `callAI` e todas as opções enviadas.
- Executar e registrar falha por identidade presente.
- Ajustar `frontend/src/lib/redacao/ai-provider.js` e `frontend/src/lib/redacao/constants.js`; considerar `frontend/src/app/api/corrigir/route.js` somente se necessário para separar contexto local/externo.
- Verificar ausência de nome/turma/IDs, preservação de tema, profundidade, competências e resultado. Não refatorar OCR, fallback ou pontuação neste lote.

## 3. Adaptações — Red/Green

- Criar `tests/unit/ia_apoios_pedagogicos_b1.test.js` e `tests/integration/ia_minimizacao_adaptacoes_b1.test.js`.
- Registrar falhas atuais com valores sentinela em todos os campos do perfil, inclusive exemplos JSON e sinergias.
- Criar `frontend/src/dominio/adaptacoes/ContextoPedagogicoIA.js` com projeção por lista fechada. Definir catálogo e testes de equivalência dos apoios e conflitos; não copiar strings clínicas do Harmonizador.
- Ajustar `frontend/src/dominio/adaptacoes/AdaptacaoPromptBuilder.js` e `frontend/src/app/api/adaptacoes/gerar/route.js` para separar pedido externo de associação local.
- Consultar `HarmonizadorAdaptacoes.js`, `CategoriasDeficiencia.js` e `RespostaGeracaoAdaptada.js`; preservar funções locais e contratos de interface. Só alterar normalizador se necessário e com regressão específica.

## 4. Validar e entregar

No diretório `frontend`, executar os três arquivos novos com `npx vitest run --dir ../tests` seguido dos caminhos explícitos; depois os testes existentes de redação/adaptações e autenticação. Executar lint dos arquivos alterados e `npm test` completo antes da aprovação. Executar build se modificar rotas/contratos de compilação. Registrar comando, exit code e resumo, incluindo falhas preexistentes ou novas; não mascarar erros com skips/timeouts.

Atualizar TASKS, TESTS_SPEC e relatório `docs/analises/2026-11-28-ia03-b1-conclusao.md`: diff delimitado, evidência Red/Green, limites B2/B3/C, arquivos e testes pendentes de autorização. Sem commit/push/deploy. Revisão independente aqui antes de aprovação técnica.
