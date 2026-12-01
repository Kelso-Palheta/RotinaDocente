# Conclusão de Implementação — IA-03 B3.3a: Exigir revisão nas rotas públicas `/api/extrair` e `/api/corrigir`

Data: `29/11/2026`  
Status: **Implementado e validado localmente após a última edição produtiva; aguardando revisão independente (não aprovar antes da revisão).**  
Gate IA-03 (`frontend/src/app/api/assistencia-ia/route.js`): **fechado (`habilitado: false`)**.  
Publicação / commit / push / migração / IA real / dados reais: **não realizados**.

---

## 1. Inventário estático repetido dos consumidores

Registrado integralmente em [inventario-consumidores.txt](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/inventario-consumidores.txt):

| Caminho | Uso observado | Classificação em B3.3a |
|---|---|---|
| `frontend/src/aplicacao/ai/orquestradorOCRRevisado.js` | Único consumidor ativo enviando requisições a `/api/extrair` (com declaração `revisaoArquivo` por página) | Ativo revisado (Redação + 4 consumidores B3.1) |
| `frontend/src/app/redacao/page.js` | Único consumidor ativo chamando `fetch('/api/corrigir', ...)` com `construirPedidoExternoRedacaoRevisado` (`revisaoConteudo`, sem `imageBase64` direto); correção manual preservada | Ativo revisado (fluxo em etapas B2.2 → `/api/extrair` → B2.1 → `/api/corrigir`) |
| `frontend/src/components/apresentacoes/EstudioApresentacoesConteudo.jsx` | Chama `extrairArquivoPDF(file, { headers: {} })`; bloqueia OCR em PDF escaneado com `AI_KEY_REQUIRED` orientando transcrição manual sem ler chave de sessão nem chamar `/api/extrair`; DOCX/TXT locais | Local / bloqueio de visão preservado |
| `frontend/src/infraestrutura/documentos/preparacaoLocalArquivo.js` | Usa `documentExtractor` exclusivamente com `{ allowImages: false }` para DOCX/DOC/TXT/MD locais (sem `/api/extrair`) | Preparação local B2.2/B3.1 preservada |
| `frontend/src/components/diario/ImportModal.jsx` e `ImportarSimuladoModal.jsx` | Migrações locais B3.2a e B3.2b aprovadas; zero chamadas a `/api/extrair`, `/api/corrigir` ou `/api/maritaca` | Local B3.2a/b preservado |
| `frontend/src/utils/atividades/visionExtractor.js`, `infraestrutura/documentos/extracaoVisual.js`, `utils/diario/importIA.js`, `utils/diario/importarSimuladoIA.js` | Helpers legados/compartilhados sem chamadores ativos de UI sem revisão | Intactos e inventariados; pedidos sem `revisaoArquivo` recusados em `400` pré-provedor em `/api/extrair` |
| `frontend/src/lib/redacao/ai-provider.js:generateCorrection` | Retém suporte interno a `imageBase64`, bloqueado na fronteira pública (`409 DIRECT_IMAGE_REQUIRES_B2_2`) e não exposto em novo endpoint | Compatibilidade interna inventariada; teste legado `redacao_rn73_imagem_direta.test.js` intacto |
| `frontend/src/app/api/adaptacoes/extrair-documento/route.js` | Parser servidor de Word/TXT (`extractTextFromDocument(file)` sem `allowImages`) | Fora deste lote; auditoria própria (limites/logs/acesso) pendente em B3.3b |

---

## 2. Delta produtivo e contratos

- [frontend/src/app/api/extrair/route.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/app/api/extrair/route.js): alterado exclusivamente de `exigirRevisaoArquivo: false` para `exigirRevisaoArquivo: true` em `criarHandlerExtrair`, atualizando o comentário explicativo.
- [frontend/src/app/api/corrigir/route.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/app/api/corrigir/route.js): alterado exclusivamente de `exigirRevisaoConteudo: false` para `exigirRevisaoConteudo: true` em `criarHandlerCorrigir`, atualizando o comentário sobre o fluxo em etapas e recusa `409 DIRECT_IMAGE_REQUIRES_B2_2`.
- Handlers (`handlerExtrairOCR.js`, `handlersGeracaoRevisadaIA.js`), domínios (`revisaoArquivoIA.js`, `revisaoConteudoIA.js`), `ai-provider.js`, helpers legados e gate (`assistencia-ia/route.js` com `habilitado: false`) **permanecem intactos**.

---

## 3. TDD RED → GREEN, adaptação autorizada, AST e validações finais

| Etapa / Comando | Resultado | Log / Evidência |
|---|---|---|
| Baseline + 17 hashes protegidos + 5 cópias anteriores | `17/17` protegidos íntegros | [baseline-hashes.txt](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/baseline-hashes.txt) |
| TDD RED ([ia_rotas_estritas_b33.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/ia_rotas_estritas_b33.test.js)) | `EXIT:1` · `2 failed \| 1 passed` | [red-rotas-estritas.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/red-rotas-estritas.log) |
| **Integração estrita + autorizados + fluxo UI** (`ia_rotas_estritas_b33`, `ia_revisao_conteudo_http_b2`, `ia_ocr_revisado_b2_2`, `redacao_extracao_imagem`, `redacao_rn73_api`, `ia_minimizacao_redacao_b1`, `ia_rotas_autenticacao`, `redacao_rn73_imagem_direta`, `ia_ocr_motivador_b22_revisao`, [RotasEstritasB33Fluxos.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/RotasEstritasB33Fluxos.test.jsx)) | **`10 passed (10)` arquivos · `98 passed (98)` testes (`exit 0`)** | [final-integracao-b33a.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/final-integracao-b33a.log) |
| **Regressões de consumidores B2/B3.1/B3.2a/B3.2b/RN-73/Estúdio** | **`25 passed (25)` arquivos · `96 passed (96)` testes (`exit 0`)** | [final-regressoes-consumidores.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/final-regressoes-consumidores.log) |
| ESLint `--max-warnings=0` (`extrair/route.js`, `corrigir/route.js`) | `0` erros · `0` warnings (`exit 0`) | executado pós-edição final |
| `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` | `exit 0` · `50/50` páginas/rotas | [task-2638.log](file:///Users/kelsopalheta/.gemini/antigravity/brain/85e14b96-6040-4872-a683-3ea48232b9e4/.system_generated/tasks/task-2638.log) |
| **Suíte completa (`cd frontend && npm test`) pós-última edição** | **`557 passed \| 5 skipped (562)` arquivos · `2597 passed \| 11 skipped (2608)` testes · `0` falhas (`exit 0`)** | [final-suite-completa.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/final-suite-completa.log) |
| Verificador AST TypeScript ([verificar-ast-testes-autorizados.mjs](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/verificar-ast-testes-autorizados.mjs)) + `git diff --check` | **5/5 autorizados verificados (`51/51`, `7/7`, `37/37`, `82/82`, `32/32` com `2` inversões B2.2 autorizadas) · `exit 0`** | [verificacao-ast.txt](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/verificacao-ast.txt) / [diff-testes-autorizados.patch](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-3a/diff-testes-autorizados.patch) |

### Detalhe das 5 adaptações autorizadas (com helper real [revisaoRotasEstritasB33.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/fixtures/revisaoRotasEstritasB33.js))

1. [redacao_extracao_imagem.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/redacao_extracao_imagem.test.js): acrescentado `comRevisaoArquivoOCR(...)` somente nas 2 requisições à rota `POST /api/extrair` que exercitam a chamada ao `extractTextOnly`; helpers legados (`extractTextFromImageVision`, `extractTextFromPDFDocument`) e rejeições `400` anteriores preservados (`51/51` asserções AST).
2. [redacao_rn73_api.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/redacao_rn73_api.test.js): `comRevisaoRedacao` anexado apenas aos payloads estruturalmente válidos da fixture `request(body)`, preservando os payloads inválidos que exercitam rejeição `400` pré-IA (`7/7` asserções AST).
3. [ia_minimizacao_redacao_b1.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/ia_minimizacao_redacao_b1.test.js): acrescentado `comRevisaoRedacao(body)` em `criarRequestCorrigir` preservando todas as 6 `SENTINELAS_PROIBIDAS` no payload recebido pela rota para provar remoção no transporte/logs (`37/37` asserções AST).
4. [ia_rotas_autenticacao.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/ia_rotas_autenticacao.test.js): aplicados `comRevisaoRedacao` em `PAYLOAD_CORRIGIR` e `comRevisaoArquivoOCR` em `PAYLOAD_EXTRAIR`; todas as provas de 401/403/503/revogação/origem e demais rotas preservadas (`82/82` asserções AST).
5. [ia_ocr_revisado_b2_2.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/ia_ocr_revisado_b2_2.test.js): exclusivamente no cenário legado sem `revisaoArquivo`, atualizado título para refletir contrato obrigatório e invertidas exatamente `2` asserções autorizadas (`200 → 400` e `1 → 0` chamadas ao provedor); adulteração subsequente e orquestrador preservados (`32/32` asserções AST).

---

## 4. Fronteira HTTP/provedor, limites honestos e pendências

- **Fronteira HTTP/provedor:** em `POST /api/extrair` e `POST /api/corrigir`, autenticação/origem (`401`/`403`), BYOK (`400 AI_KEY_REQUIRED`), limites de payload e validação estrita de `revisaoArquivo` (`400`, sem eco) ou `revisaoConteudo` / bloqueio de imagem direta (`400` / `409 DIRECT_IMAGE_REQUIRES_B2_2`) executam integralmente antes de acionar `extractTextOnly` ou `generateCorrection`, com respostas `Cache-Control: private, no-store`.
- **Limites explícitos:** a assinatura criptográfica (`revisaoArquivo` e `revisaoConteudo`) garante correspondência ao snapshot conferido pelo docente — **não comprova anonimização automática, ausência de dados pessoais ou consentimento legal**. Além disso, a ativação estrita deste lote delimita-se a `/api/extrair` e `/api/corrigir`, **não certificando os demais endpoints do app** (`/api/agentes`, `/api/maritaca`, `/api/calendario/importar`, `/api/apresentacoes/*`, `/api/adaptacoes/extrair-documento`, etc.).
- **Pendências:** revisão independente desta entrega B3.3a; fechamento restante de inventário/minimização/auditoria em **B3.3b**; decisão contratual/privacidade **C**; encerramento/remoção eventual dos helpers legados inventariados; e decisão futura sobre o gate (`/api/assistencia-ia` segue com `habilitado: false`).

## Revisão independente posterior — 29/11/2026

B3.3a aprovado tecnicamente localmente. O chat reexecutou 98 testes direcionados e a suíte completa (2597 aprovados, 11 ignorados, zero falhas), lint, comparação AST das cinco adaptações e hashes protegidos. Relatório `docs/analises/2026-11-29-ia03-b3-3a-revisao.md`; evidências próprias em `docs/evidencias/2026-11-29-ia03-b3-3a-revisao/`, incluindo diff das fixtures regenerado. B3.3b/C pendentes; gate fechado, sem publicação.
