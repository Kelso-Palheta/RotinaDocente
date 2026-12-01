# IA-03 B2 — Plano incremental de revisão de conteúdo

28/11/2026. Fonte: `specs/IA_REVISAO_CONTEUDO_B2_SPEC.md`. B1 validado localmente: 2476 aprovados, 11 ignorados, zero falhas. Preferência de execução: Antigravity implementa lote B2.1; chat revisa. Sem commit/push/deploy.

## 1. Mapear e preservar

Ler AGENTS, RULES, PRD, TESTS_SPEC, spec B2 e documentação Next local. Capturar hashes dos arquivos existentes relevantes sem sobrescrever baselines anteriores. Ler `frontend/src/app/redacao/page.js`, `frontend/src/app/adaptacoes/page.js`, as duas rotas de geração e os DTOs/builders B1. Confirmar os consumidores antes de modificar contratos. Registrar que importação em redação aciona visão antes da revisão; não marcar B2 concluído enquanto B2.2 estiver pendente.

## 2. Testar o domínio antes de implementar

Criar `tests/unit/ia_revisao_conteudo_b2.test.js`: projeção fechada, snapshot canônico, invalidação, imutabilidade da fonte e ausência de identidade externa. Executar e registrar RED; implementar DTO/regras puras em `frontend/src/dominio/ai/`, sem dependência de React, banco ou provedor. Reexecutar GREEN.

## 3. Testar e implementar a prévia

Criar `tests/unit/components/RevisaoConteudoIAB2.test.jsx` e cenários de integração com as páginas. Primeiro RED para cancelar sem fetch, confirmação obrigatória, edição/contexto invalidando confirmação, conta trocada, fonte preservada, duplo clique e falha recuperável. Reutilizar componente de apresentação em `frontend/src/components/ai/` e integração nas duas páginas, sem refatoração ampla. Cópia somente em memória. Separar explicitamente dados da requisição externa e dados usados para salvar original/resultado local.

## 4. Testar a fronteira HTTP

Criar `tests/integration/ia_revisao_conteudo_http_b2.test.js`, com autenticação e gateway simulados. Capturar todas as mensagens/system prompt do provedor; revisão ausente/divergente deve falhar antes do gateway no novo contrato. Testar a cópia preparada chegando ao provedor e original preservado. Inspecionar caminho legado de imagem direta antes de ativar contrato; se exigir decisão adicional B2.2, documentar bloqueio e não adicionar exceção silenciosa.

## 5. Validar e relatar

Executar `cd frontend && npx vitest run --dir ../tests ../tests/unit/ia_revisao_conteudo_b2.test.js ../tests/unit/components/RevisaoConteudoIAB2.test.jsx ../tests/integration/ia_revisao_conteudo_http_b2.test.js` e os arquivos adicionais de integração criados. Depois regressões B1/redação/adaptações/autenticação, lint dos arquivos alterados, build e suíte completa `cd frontend && npm test`.

Testes existentes só podem mudar mediante autorização específica. Em conflito, relatar caminho, cenário e expectativa incompatível; preservar verificações restantes. Registrar falhas, sem esconder ou publicar. Atualizar TASKS/TESTS_SPEC e entregar `docs/analises/2026-11-28-ia03-b2-1-conclusao.md` com evidências RED/GREEN, alcance real, pendências B2.2/B3/C e arquivos alterados. Revisão independente após entrega.
