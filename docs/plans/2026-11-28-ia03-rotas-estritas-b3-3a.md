# IA-03 B3.3a — Plano de implementação das rotas estritas

> **Executor:** Antigravity, usando `executing-plans`; revisão independente neste chat após entrega.

**Objetivo:** exigir revisão nos POST públicos de OCR/correção, preservando fotos pelo fluxo em etapas e os consumidores já migrados.

**Arquitetura:** ativar os handlers estritos existentes nos dois adaptadores HTTP, com domínio/declarações B2.1/B2.2 reutilizados. Sem novo motor, rasterizador ou fornecedor.

**Stack:** Next.js/React, Vitest/Testing Library e infraestrutura já instalada. Nenhuma dependência nova.

## 1. Baseline e inventário final

Ler AGENTS, RULES/PRD/TESTS_SPEC e `specs/IA_ROTAS_ESTRITAS_B3_3_SPEC.md`. Confrontar imports/fetches estáticos e dinâmicos em `frontend/src` para `api/extrair`, `api/corrigir`, `generateCorrection`, `visionExtractor`, `extracaoVisual`, `documentExtractor`, `importIA` e `importarSimuladoIA`. Registrar consumidores ativos, helpers desconectados, compatibilidade interna e rotas que não fazem OCR externo. Não confundir helper existente com caminho ativo.

Guardar em `docs/evidencias/2026-11-28-ia03-b3-3a/` baseline dos cinco testes autorizados, hashes dos demais testes/arquivos produtivos protegidos e asserções AST. Não sobrescrever provas anteriores. Gate e helpers legados protegidos.

## 2. RED dos POST públicos

Criar `tests/integration/ia_rotas_estritas_b33.test.js`; importar os POST REAIS das rotas, simulando somente identidade e transporte/provedor externo. Não substituir handler, validador ou declaração por mock permissivo.

Casos: sem revisão bloqueado pré-provedor, snapshot/pixels/MIME/finalidade adulterados bloqueados, revisão válida aceita, imagem direta com/sem texto bloqueada 409, ausência/erro de auth/origem conserva recusa, dados básicos inválidos/limites conservam contrato, respostas no-store e sem eco/PII. Verificar sentinelas da cópia original não revisada ausentes no transporte; conta A não aproveita chave de B. Não basta inspecionar flags textuais.

Executar em `frontend/`:

```sh
npx --no-install vitest run --dir ../tests ../tests/integration/ia_rotas_estritas_b33.test.js
```

Esperado RED nos cenários que hoje aceitam payload sem revisão. Guardar log antes de escrever implementação.

## 3. GREEN mínimo e contratos

Alterar somente `frontend/src/app/api/extrair/route.js` e `frontend/src/app/api/corrigir/route.js` para ativar flags estritas existentes, atualizando comentários. Se os novos testes expuserem bug real nos handlers/domain, corrigir mínimo com teste RED específico e registrar delta; não refatorar gateway/consumidores sem necessidade.

Não modificar `frontend/src/lib/redacao/ai-provider.js`, helpers legados de importação/visão, política de modelos ou fábrica permissiva interna apenas para eliminar testes antigos. Provar que nenhuma rota expõe o modo permissivo. Fluxo da página Redação já envia texto revisado: regressão deve preservar manuscrito via OCR separado e correção manual.

Atualizar `specs/API_SPEC.md`, RN-47/RN-73 pertinentes em `specs/RULES.md`, e referências transitórias B2/B3 para distinguir contrato ativo de histórico. Não reescrever contrato histórico como se nunca tivesse existido. Não afirmar que todos os endpoints do app exigem revisão.

## 4. Fixtures autorizadas

Adaptar exclusivamente cinco arquivos no escopo preciso da spec B3.3. Acrescentar declaração fiel ao payload da fixture, incluindo parâmetros de profundidade/competências/tema/motivador; preservar payloads inválidos para continuar exercitando validação. Não apagar identificação das fixtures B1 nem alterar seu resultado esperado. Nas duas rotas de `ia_rotas_autenticacao`, adicionar revisão aos sucessos sem enfraquecer provas 401/403/revogação/origem.

No cenário de compatibilidade B2.2, somente o pedido legado sem revisão muda para rejeição 400/zero chamadas; adulteração e revisão válida subsequentes ficam intactas. Rodar verificador AST: todas as demais asserções preservadas, com normalização virtual documentada somente das duas inversões autorizadas. Não alterar `redacao_rn73_imagem_direta.test.js` (testa helper interno) ou outro teste sem autorização nova.

## 5. Regressão dos consumidores

Criar `tests/unit/components/RotasEstritasB33Fluxos.test.jsx` se for necessário cobrir lacunas reais de interface. Comprovar caminho foto → revisão visual → OCR → edição/revisão textual → correção, sem bypass de imagem e sem ação automática. Usar componentes reais e helpers de revisão; nenhum dado real/IA real.

Regredir B2.1, B2.2 e provas de tarjas/isolamento B3.1; B3.2a/b e suas reproduções/correções; RN-73 parcial/completa/anulação e autenticação. Provar Studio sem OCR externo/chave em escaneado e texto digital local. Se consumidor ativo não atender contrato, registrar bloqueio e resolver migração delimitada antes de declarar fechamento; não criar exceção pública.

## 6. Validações e entrega

A partir de `frontend/`:

```sh
npx --no-install vitest run --dir ../tests ../tests/integration/ia_rotas_estritas_b33.test.js ../tests/integration/ia_revisao_conteudo_http_b2.test.js ../tests/integration/ia_ocr_revisado_b2_2.test.js ../tests/integration/redacao_extracao_imagem.test.js ../tests/integration/redacao_rn73_api.test.js ../tests/integration/ia_minimizacao_redacao_b1.test.js ../tests/integration/ia_rotas_autenticacao.test.js ../tests/integration/redacao_rn73_imagem_direta.test.js ../tests/integration/ia_ocr_motivador_b22_revisao.test.js
npx --no-install eslint src/app/api/extrair/route.js src/app/api/corrigir/route.js --max-warnings=0
npm run build
npm test
```

Acrescentar lint dos outros arquivos produtivos efetivamente alterados e regressões da etapa 5. Rodar após última edição, registrar exit codes e `git diff --check`. Se falha alheia ocorrer, reproduzir/isolar sem mudar timeout/teste ou declarar suíte verde. Não repetir testes indiscriminadamente para mascarar falha.

Atualizar TASKS/TESTS_SPEC/contratos e entregar `docs/analises/2026-11-28-ia03-b3-3a-conclusao.md`: inventário atual, delta, RED/GREEN, verificações de asserções e hashes, fronteira HTTP/provedor, limites e pendências B3.3b/C. Sem IA real, dado real, segredos, dependências novas, banco/migrações, billing/Storage, commit/push/deploy, abertura do gate ou mensagens externas. Retornar para revisão independente.
