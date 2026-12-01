# Relatório Técnico: Correção do Pacote A e Adaptação Autorizada das 24 Fixtures Legadas

Data: 28/11/2026  
Estado: **Aguardando revisão final de regressão no chat principal antes de declarar Pacote A concluído**  
Gate IA-03 (`/api/assistencia-ia`): **Fechado (`habilitado: false`)**  
Publicação: **Nenhuma** (zero commit, push ou deploy)

---

## 1. Resumo das Correções de Implementação (Etapa Anterior — Intocada Nesta Rodada)

Nenhuma alteração em `frontend/src/` foi realizada durante a rodada de adaptação das 24 fixtures. Permanecem exatamente como entregues na correção anterior:
1. **Validação estrita de `Origin` (`acessoDocenteIA.js`)**: `Origin` obrigatória (sem exceção silenciosa para ausente), esquema + host + porta normalizados contra `Host` real válido (ou `URL.origin` em request sintético sem `Host`), ignorando `x-forwarded-host` e respondendo `403` antes de auth/I/O.
2. **Cliente estritamente fail-closed (`aiHeaders.js` e consumidores)**: sem retorno de chave antiga em troca de conta, ausência de sessão, erro SDK ou `AbortSignal`; zero recombinação com `getClientAIHeaders()`/`getAIHeaders()`.
3. **Composição segura no OCR (`comporHeadersOCR.js`, `visionExtractor.js`, `extracaoVisual.js`)**: `options.headers` com chave BYOK exige sessão ativa, ignora `Authorization`/emissor externos e comprova propriedade da chave; `{ headers: {} }` preserva processamento sem visão/IA no Studio.
4. **Django `ProfessorSerializer` + limite de stream 64 KiB + saída canônica (`acessoDocenteIA.js`)**: `redirect: 'error'`, timeout 5s, cancelamento imediato acima de 64 KiB (`503`), validação de `id > 0` inteiro + `email` válido sem fallback a `pk`/`username` (`401` em perfil inválido).
5. **Respostas `Cache-Control: private, no-store` e sanitização de erros/logs nas 7 rotas**: sem exposição de `error.message`, `data` bruto, segredos, prompts ou nomes de alunos.

---

## 2. Adaptação Autorizada das 24 Fixtures Legadas (`arquivos-autorizados.json`)

Conforme autorização expressa limitada (`docs/prompts/2026-11-28-antigravity-ia03-fixtures-autorizadas.md`), foram adaptados **exclusivamente** os setups de autenticação/origem/sessão simulada nos 24 arquivos autorizados, sem alterar nenhuma cadeia `expect`, sem adicionar `skip`/`todo` e sem modificar nenhum outro arquivo de código ou baseline:

### Grupo A — Fixtures de rotas server-side (10 arquivos)
Verificador Firebase Admin simulado vinculado estritamente a `token === 'token-docente-teste' && checkRevoked === true`, rejeitando qualquer outro token, mais `origin: 'http://localhost'` e `authorization: 'Bearer token-docente-teste'`:
1. [agentes_api_validacao.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/agentes_api_validacao.test.js)
2. [agentes_api_revisao.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/agentes_api_revisao.test.js)
3. [adaptacoes_normalizacao.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/adaptacoes_normalizacao.test.js)
4. [adaptacoes_api.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/adaptacoes_api.test.js) *(apenas nos 5 requests de `IT-05`/`IT-06` em `/api/adaptacoes/gerar`)*
5. [adaptacoes_geracao_visual_v2.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/adaptacoes_geracao_visual_v2.test.js)
6. [redacao_rn73_api.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/redacao_rn73_api.test.js)
7. [calendario_importacao_segura.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/calendario_importacao_segura.test.js)
8. [redacao_extracao_imagem.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/redacao_extracao_imagem.test.js) *(rota `/api/extrair` com Bearer/Origin + sessão docente simulada proprietária de `AI_HEADERS` para os cenários de cliente OCR, restaurada em `afterEach`)*
9. [correcao_atividades_gemini.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/correcao_atividades_gemini.test.js) *(mock de `obterHeadersAutenticadosIA` + `origin: 'http://localhost'` e `verifyIdToken` para `/api/maritaca`)*
10. [atividades_orcamento_payload.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/atividades_orcamento_payload.test.js) *(mock de `obterHeadersAutenticadosIA` para `UT-59` + `origin`/`authorization` e `verifyIdToken` em `UT-60`)*

### Grupo B — Fixtures client-side com mock de `@/utils/aiHeaders` (9 arquivos)
Inclusão de `obterHeadersAutenticadosIA` no `vi.mock('@/utils/aiHeaders')`, preservando cenários sem chave (`AI_KEY_REQUIRED`):
11. [atividades_ia_imagens_escala.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/atividades_ia_imagens_escala.test.js)
12. [extrair_json_ia.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/extrair_json_ia.test.js)
13. [importar_simulado_ia.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/importar_simulado_ia.test.js)
14. [ImportPlanejamentoSeguro.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/calendario/ImportPlanejamentoSeguro.test.jsx)
15. [AgentesHistoricoRevisao.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/agentes/AgentesHistoricoRevisao.test.jsx)
16. [AgentesHistoricoDesmontagemRetry.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/agentes/AgentesHistoricoDesmontagemRetry.test.jsx)
17. [AgentesHistoricoRobustez.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/agentes/AgentesHistoricoRobustez.test.jsx)
18. [AgentesHistoricoRevisaoIndependente.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/agentes/AgentesHistoricoRevisaoIndependente.test.jsx)
19. [CriacaoSegura.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/redacao/CriacaoSegura.test.jsx)

### Grupo C — Fixtures client-side/OCR (5 arquivos)
Sessão docente simulada da mesma conta/chave com limpeza completa em `afterEach` (preservando cenários digitais e `{ headers: {} }` sem IA):
20. [importacao_alunos_pdf.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/importacao_alunos_pdf.test.js)
21. [documento_visual.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/documento_visual.test.js)
22. [documento_finalidade.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/documento_finalidade.test.js)
23. [pdf_extracao_ciclo_vida.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/pdf_extracao_ciclo_vida.test.js)
24. [redacao_rn73_pdf.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/redacao_rn73_pdf.test.js)

---

## 3. Resultados do Verificador AST e da Suíte Completa

- **Verificador de assertivas** (`node docs/evidencias/2026-11-28-ia03-fixtures/verificar-assertivas.cjs`, baseline preservado sem escrita):
  - `{"arquivos":24,"arquivosAlterados":24,"arquivosComAssertivasAlteradas":0}` (exit code `0`).
- **Execução focada das 24 fixtures adaptadas**:
  - `24 passed (24)` arquivos / `124 passed (124)` testes.
- **Suíte completa do projeto** (`cd frontend && npm test`):
  - **Arquivos de teste**: `525 passed | 5 skipped (530)` — **0 falhas**.
  - **Testes**: `2464 passed | 11 skipped (2475)` — **0 falhas**. *(Os 5 arquivos / 11 testes pulados são os testes condicionais de emulador Firestore pré-existentes).*
- **Divergências ou conflitos pendentes nas fixtures**: **Nenhum (0)**.

---

## 4. Limites Mantidos
- Gate IA-03 permanece fechado (`habilitado: false`).
- Pacote B (minimização de dados/conteúdo livre/anexos) e avaliação contratual do Gemini gratuito permanecem pendentes em lotes próprios; fechar rotas não implica conformidade contratual nem comprovação de maioridade.
- Nenhum commit, push ou deploy executado.
