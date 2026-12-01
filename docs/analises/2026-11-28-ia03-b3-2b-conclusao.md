# Conclusão de Implementação — IA-03 B3.2b: Importação local de notas do simulado

Data: `28/11/2026`  
Status: **Implementado e validado localmente após a última edição produtiva; aguardando revisão independente (não aprovar antes da revisão).**  
Gate IA-03 (`frontend/src/app/api/assistencia-ia/route.js`): **fechado (`habilitado: false`)**.  
Publicação/commit/push/migração: **não realizados**.

---

## 1. Resumo do delta entregue

- **Domínio puro ([importacaoSimuladoLocal.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/dominio/diario/importacaoSimuladoLocal.js)):**
  - Validação prévia do lote (`validarLoteArquivosImportacaoSimulado`, `validarArquivoImportacaoSimulado`): aceita `xlsx`, `xls`, `csv`, `pdf`, `jpg`, `jpeg`, `png`, `webp` nos limites de `15 MB` (documentos/planilhas), `7 MB` (imagens) e até `10` páginas escaneadas por PDF, validando bimestre `1`–`4` sem incluir nomes de arquivos ou PII nas mensagens de erro.
  - Planilhas (`criarEstadoRevisaoSimulado`, `selecionarAbaArquivoSimulado`, `configurarMapeamentoArquivoSimulado`, `alterarDelimitadorCsvSimulado`): aba, coluna de nome e coluna de nota iniciam obrigatoriamente `null` (sem seleção silenciosa mesmo quando cabeçalho sugere coluna); recusa colunas iguais; alerta colunas com título suspeito (`Total`, `Média`, `Atividade`, `Recuperação`, etc.) e menção a outro bimestre (`alertaPeriodo`); mantém delimitador e mapeamento isolados por arquivo.
  - Fórmulas e texto ambíguo (`analisarTextoSimuladoLocal`): células com fórmula são bloqueadas (`formula_nao_revisada`) sem usar valor cacheado até revisão manual do docente; linhas de texto/OCR com múltiplas colunas numéricas recebem `tabela_ambigua` até organização/edição manual.
  - Notas e associação: reusa `prepararImportacaoSimulado` e `notaMaximaSimulado` (`importacaoSimulado.js`, intocado) preservando nome completo normalizado exato, `0` distinto de ausência, vírgula decimal, escala sem conversão, notas existentes inclusive `0`, duplicatas entre arquivos/linhas e homônimos sobre o lote consolidado.
  - Confirmação (`confirmado`) inicia `false`, é invalidada por qualquer edição, troca de mapeamento/delimitador/seleção ou alteração de roster/escala/nota na turma (`sincronizarContextoTurmaRevisao`), e persiste exclusões explícitas (`selecionadoExplicitamente: false`) em recálculos.
  - `extrairPayloadConfirmadoSimulado` revalida contexto, mapeamentos, alertas de período/coluna suspeita e domínio corrente antes de liberar lote único `[{ nome, nota }]`.
- **Infraestrutura e aplicação locais:**
  - [leitorPlanilhaSimuladoLocal.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/documentos/leitorPlanilhaSimuladoLocal.js): leitura bruta SheetJS (`XLSX.read(..., { cellFormula: true, cellText: true, raw: true })`) preservando fórmulas sem confiar em cache, e parser CSV RFC-4180 com suporte a aspas, escapes `""`, vírgula decimal, fórmulas e troca explícita de delimitador.
  - [leitorDocumentoLocalOCR.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/documentos/leitorDocumentoLocalOCR.js): ajuste aditivo mínimo retornando `paginas: [{ numero, modo, texto }]` além dos campos originais, mantendo reuso integral do leitor B3.2a (PDF digital curto sem worker OCR, PDF misto em ordem, limpeza de canvas/worker/PDF e checagem contínua de `signal`/`validarContinuacao`).
  - [importacaoSimuladoLocalService.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/aplicacao/diario/importacaoSimuladoLocalService.js): orquestra validação upfront de todo o lote, leitura sequencial local sem fallback externo/IA, interrupção imediata entre arquivos sem lote parcial e consolidação em estado revisável.
- **Consumidor UI:**
  - [ImportarSimuladoModal.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/diario/ImportarSimuladoModal.jsx): desconectado de `@/utils/diario/importarSimuladoIA` (helper legado e seus testes mantidos intactos); adiciona seleção explícita de aba/colunas/cabeçalho/linha inicial/delimitador por arquivo, edição de texto OCR e notas/nomes, exclusão/adição manual, checkbox de confirmação inicialmente desmarcado, bloqueio de origem imutável (`contaSessao`, `contaProp`, `turmaId`, `bimestre`, `assinaturaArquivos`, `operacao`) sem depender de rerender, guarda anti-duplo-clique, cancelamento abortando worker/leitura, descarte de callbacks antigos e preservação de rascunho + retry explícito em erro sem persistência extra em `localStorage`/`sessionStorage`.
  - [TurmaView.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/diario/TurmaView.jsx#L310-L315): propagação de `contaId={user?.uid || user?.id || null}` e chave por conta ao `<ImportarSimuladoModal>`.

---

## 2. Evidência TDD (RED → GREEN), regressões e validações pós-última edição

| Etapa / Comando | Resultado | Log |
| --- | --- | --- |
| TDD RED Domínio (`tests/unit/importacao_simulado_local_b32.test.js`) | `EXIT:1` (módulo inexistente) | [red-unit.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/red-unit.log) |
| TDD RED Leitores/Serviço (`tests/integration/importacao_simulado_local_b32.test.js`) | `EXIT:1` (módulo inexistente) | [red-integration.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/red-integration.log) |
| TDD RED Modal (`tests/unit/components/diario/ImportacaoSimuladoLocalB32.test.jsx`) | `EXIT:1` (`3 failed`) | [red-component.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/red-component.log) |
| ESLint `--max-warnings=0` nos 6 arquivos produtivos criados/alterados | `exit 0` (`0` erros, `0` warnings) | executado antes/pós última edição em `src/` |
| `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` | `exit 0` (`50/50` rotas/páginas) | [task-2388.log](file:///Users/kelsopalheta/.gemini/antigravity/brain/85e14b96-6040-4872-a683-3ea48232b9e4/.system_generated/tasks/task-2388.log) |
| **Novos testes B3.2b (pós-última edição)** | `3 passed (3)` arquivos, `14 passed (14)` testes (`exit 0`) | [final-novos.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/final-novos.log) |
| **Regressões B3.2a + simulado legado + 2 testes autorizados (pós-última edição)** | `9 passed (9)` arquivos, `48 passed (48)` testes (`exit 0`) | [final-regressoes.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/final-regressoes.log) |
| **Regressões Diário/notas/autenticação (pós-última edição)** | `5 passed (5)` arquivos, `17 passed (17)` testes (`exit 0`) | [final-diario.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/final-diario.log) |
| **Suíte completa `cd frontend && npm test` (pós-última edição)** | **`551 passed \| 5 skipped (556)` arquivos, `2576 passed \| 11 skipped (2587)` testes, `0` falhas (`exit 0`)** | [final-suite-completa.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/final-suite-completa.log) |
| `git diff --check` e conferência SHA-256 dos 15 protegidos | `exit 0` · 15/15 hashes protegidos idênticos | [baseline-hashes.txt](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/baseline-hashes.txt) |

---

## 3. Evidência real em Chrome headless (OCR local + planilha 2 abas + captura CDP de página e Web Workers)

Script executado: [verificar-notas-locais.mjs](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/verificar-notas-locais.mjs) (`exit 0`) com dados exclusivamente fictícios ([notas-simulado-sintetico.xlsx](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/notas-simulado-sintetico.xlsx) e [notas-simulado-sintetico.png](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/notas-simulado-sintetico.png)) exercitando os módulos reais `importacaoSimuladoLocalService.js`, `leitorPlanilhaSimuladoLocal.js`, `leitorDocumentoLocalOCR.js`, `importacaoSimuladoLocal.js` e `importacaoSimulado.js` em `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, com relatório em [relatorio-notas-locais.json](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/relatorio-notas-locais.json):

- **Planilha XLSX real (2 abas: `"Resumo Geral"` e `"Simulado 3B"`):**
  - Estado inicial manteve `abaSelecionada: null`, `colunaNome: null`, `colunaNota: null`.
  - Ao selecionar coluna `"Total"` (fórmulas `=B2+C2`), bloqueou com `situacao: "formula_nao_revisada"` e exibiu `avisoColunaNota`.
  - Ao selecionar explicitamente `"Simulado 3B"`, aplicou via `aplicarImportacaoSimulado` apenas `ANA CLARA MENDES` (`7.5`) e `BRUNO OLIVEIRA SANTOS` (`0`), manteve `CARLA BEATRIZ ROCHA` (`''`) sem nota e preservou a nota existente `0` de `DANIEL COSTA LIMA`.
- **Imagem impressa sintética com OCR real (`tesseract.js@7.0.0`, idioma `por`):**
  - Reconheceu `1. ANA CLARA MENDES 7,5`, `2. BRUNO OLIVEIRA SANTOS 0,0` e `3. CARLA BEATRIZ ROCHA 8,25`, gerando payload e aplicando notas corretas com preservação de nota `0` existente (`a4`).
- **Auditoria CDP de rede (`Network.enable` na página + `Target.setAutoAttach` em Dedicated Web Worker):**
  - `totalRequisicoesCapturadas: 13`, sendo externas apenas `2` requisições `GET` do Web Worker (`sessionId` do worker) para artefatos estáticos documentados (`tesseract-core-relaxedsimd-lstm.wasm.js` e `por.traineddata.gz` em `cdn.jsdelivr.net`), sem `postData`, sem `/api/*` e sem nomes/notas/arquivos em URLs (`violacoesRede: []`).
- **Limite real observado no OCR durante a construção da prova:** em uma execução preliminar com `"2. BRUNO OLIVEIRA SANTOS 0"` (dígito `0` isolado sem decimal), o Tesseract leu `"BRUNO OLIVEIRA SANTOS O"`, levando corretamente o domínio a bloquear como `nao_encontrado` para conferência docente; com formato decimal impresso (`0,0`), leu `"0,0"` com precisão. Isso confirma a limitação intrínseca do OCR local (dígito isolado vs. letra e baixa aderência a caligrafia manuscrita/tabelas complexas), mitigada pela prévia editável obrigatória.

---

## 4. Adaptação estritamente autorizada dos 2 testes antigos e baseline

Cópias originais salvas em [docs/evidencias/2026-11-28-ia03-b3-2b/baseline/](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/baseline/), diff completo em [diff-testes-autorizados.patch](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/diff-testes-autorizados.patch) e comprovação automática de asserções preservadas em [verificacao-testes-autorizados.txt](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/verificacao-testes-autorizados.txt):

- [ImportarSimuladoModal.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/diario/ImportarSimuladoModal.test.jsx): substituído apenas o mock de `importarSimuladoIA` por `lerArquivosSimuladoLocalmente` e acrescentada a marcação explícita do checkbox de confirmação docente (`Confirmo que conferi...`); **9/9 asserções originais preservadas** (`3/3` testes aprovados).
- [UploadSimuladoButton.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/diario/UploadSimuladoButton.test.jsx): substituído apenas o mock de `importarSimuladoIA` por `lerArquivosSimuladoLocalmente` no teste de bloqueio durante leitura; **8/8 asserções originais preservadas** (`2/2` testes aprovados).
- **Nenhum outro teste existente foi modificado.**

---

## 5. Limites reais e riscos residuais

- `tesseract.js` v7 no navegador realiza download estático `GET` do worker/WASM/modelo `por` via CDN na primeira execução sem cache; imagens borradas, tabelas multi-colunas sem separador claro ou escrita manuscrita dependem de revisão manual ou envio em planilha XLSX/CSV.
- `frontend/src/utils/diario/importarSimuladoIA.js` e `frontend/src/utils/diario/importIA.js` continuam intactos no repositório (desconectados de `ImportarSimuladoModal.jsx` e `ImportModal.jsx`) como risco residual inventariado até decisão/remoção em lote próprio.
- `B3.3` (rotas globais/RN-73), definição contratual `C` e abertura do gate (`assistencia-ia/route.js` com `habilitado: false`) permanecem pendentes.

---

## 6. Arquivos criados e alterados neste lote B3.2b

- **Criados (`src/`):**
  - `frontend/src/dominio/diario/importacaoSimuladoLocal.js`
  - `frontend/src/infraestrutura/documentos/leitorPlanilhaSimuladoLocal.js`
  - `frontend/src/aplicacao/diario/importacaoSimuladoLocalService.js`
- **Alterados (`src/`):**
  - `frontend/src/infraestrutura/documentos/leitorDocumentoLocalOCR.js` (retorno aditivo `paginas`)
  - `frontend/src/components/diario/ImportarSimuladoModal.jsx` (migrado para serviço local e revisão explícita)
  - `frontend/src/components/diario/TurmaView.jsx` (propagação de `contaId` e chave por conta)
- **Criados (`tests/` novos B3.2b):**
  - `tests/unit/importacao_simulado_local_b32.test.js`
  - `tests/integration/importacao_simulado_local_b32.test.js`
  - `tests/unit/components/diario/ImportacaoSimuladoLocalB32.test.jsx`
- **Alterados (`tests/` exclusivamente os 2 autorizados):**
  - `tests/unit/components/diario/ImportarSimuladoModal.test.jsx`
  - `tests/unit/components/diario/UploadSimuladoButton.test.jsx`
- **Specs, evidências e conclusão:**
  - `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md`, `specs/TASKS.md`, `specs/TESTS_SPEC.md`
  - `docs/evidencias/2026-11-28-ia03-b3-2b/` (baselines, hashes, logs RED/finais, prova Chrome/OCR/planilha e relatório JSON)
  - `docs/analises/2026-11-28-ia03-b3-2b-conclusao.md`

---

## 7. Histórico de Revisão Independente e Correções P1/P2 (29/11/2026)

Após a revisão independente ([2026-11-28-ia03-b3-2b-revisao.md](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/analises/2026-11-28-ia03-b3-2b-revisao.md)) que reprovou a entrega inicial por dois achados (4 reproduções RED), foram aplicadas exclusivamente as correções necessárias sem alterar os 17 arquivos protegidos (incluindo reproduções, testes originais B3.2b/B3.2a, testes autorizados adaptados, leitores, serviço, helpers legados e gate).

### Achados corrigidos

1. **P1 — Preservação de colunas vazias e TAB em [importacaoSimuladoLocal.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/dominio/diario/importacaoSimuladoLocal.js#L283-L359):**
   - `parsearLinhaTextoSimulado` deixou de normalizar `\t` para espaço antes da divisão de delimitadores e passou a preservar integralmente posições vazias ao dividir por `;`, `|` ou `\t`.
   - Estruturas com 3 ou mais colunas (ex.: `ANA LUCIA;;8`, `ANA LUCIA| |8`, `ANA LUCIA\t\t8`, `ANA LUCIA;7,5;`, `;ANA LUCIA;8`, `1;;BRUNO SOUZA;8`, `ANA LUCIA;2,0 7,5`) ficam bloqueadas como `tabela_ambigua` (`notaBruta: ''`, `selecionado: false`), exigindo edição/organização manual explícita sem promover outra coluna nem escolher o último número por heurística.
   - Pares válidos com `;`, `|`, `\t`, ausência distinta de zero e ordinal opcional apenas em 2 colunas válidas foram preservados e cobertos.
2. **P2 — Tratamento recuperável de erro de mapeamento em [ImportarSimuladoModal.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/diario/ImportarSimuladoModal.jsx#L104-L320):**
   - Introduzido `revisaoRef` + `definirRevisaoSincronizada` (sem leitura/escrita de ref na renderização e sem efeitos colaterais ou transformações dentro de updaters React).
   - `atualizarRevisaoSegura` agora executa `transformar(atual)` de forma síncrona dentro de `try/catch` no manipulador de eventos; quando colunas iguais são selecionadas, o erro é capturado em `role="alert"` recuperável, a confirmação (se marcada) é invalidada mantendo o último mapeamento/rascunho válido, o modal permanece montado permitindo escolher outra coluna e todas as travas de origem/conta/concorrência continuam ativas.

### Novos testes e validações pós-última edição (`docs/evidencias/2026-11-28-ia03-b3-2b-correcao/`)

| Verificação | Resultado | Artefato |
| --- | --- | --- |
| Confirmação RED das reproduções do chat (`importacao_simulado_b32b_revisao.test.js`, `ImportacaoSimuladoB32bRevisao.test.jsx`) | `EXIT:1` · `4 failed` em `2` arquivos | [red-reproducoes.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b-correcao/red-reproducoes.log) |
| Confirmação RED dos novos testes das correções ([importacao_simulado_b32b_correcoes.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/importacao_simulado_b32b_correcoes.test.js), [ImportacaoSimuladoB32bCorrecoes.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/diario/ImportacaoSimuladoB32bCorrecoes.test.jsx)) | `EXIT:1` · `10 failed \| 2 passed` | [red-novos.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b-correcao/red-novos.log) |
| Lote B3.2b completo após correções (2 reproduções + 2 correções + 3 entregues originais) | **`7 passed (7)` arquivos · `30 passed (30)` testes (`exit 0`)** | [green-b32b-lote.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b-correcao/green-b32b-lote.log) |
| Regressões (domínio/integrador simulado, 2 testes autorizados, B3.2a, Diário/notas/autenticação) | **`14 passed (14)` arquivos · `65 passed (65)` testes (`exit 0`)** | [green-regressoes.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b-correcao/green-regressoes.log) |
| ESLint `--max-warnings=0` nos 6 arquivos produtivos B3.2b | `0` erros · `0` warnings (`exit 0`) | executado pós-edição final |
| `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` | `exit 0` · `50/50` rotas/páginas | [task-2464.log](file:///Users/kelsopalheta/.gemini/antigravity/brain/85e14b96-6040-4872-a683-3ea48232b9e4/.system_generated/tasks/task-2464.log) |
| **Suíte completa (`cd frontend && npm test`) pós-última edição** | **`555 passed \| 5 skipped (560)` arquivos · `2592 passed \| 11 skipped (2603)` testes · `0` falhas (`exit 0`)** | [final-suite-completa.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b-correcao/final-suite-completa.log) |
| `git diff --check` e conferência SHA-256 dos 17 arquivos protegidos | `exit 0` · **17/17 OK** | [baseline-hashes.txt](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b-correcao/baseline-hashes.txt) |

### Alcance da prova real OCR/planilha/rede já recebida

- A fronteira de leitura/rede ([leitorDocumentoLocalOCR.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/documentos/leitorDocumentoLocalOCR.js), [leitorPlanilhaSimuladoLocal.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/documentos/leitorPlanilhaSimuladoLocal.js) e [importacaoSimuladoLocalService.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/aplicacao/diario/importacaoSimuladoLocalService.js)) **não foi modificada** nesta rodada (hashes idênticos em `baseline-hashes.txt`).
- Portanto, a prova real em Chrome headless com captura CDP de página e Dedicated Web Worker ([verificar-notas-locais.mjs](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/verificar-notas-locais.mjs) / [relatorio-notas-locais.json](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-28-ia03-b3-2b/relatorio-notas-locais.json)) permanece válida quanto ao transporte de rede (`violacoesRede: []`, apenas `2` GET estáticos de worker OCR) e ao comportamento exercitado de planilha 2 abas e OCR impresso sintético (`ANA CLARA MENDES 7,5`, `BRUNO OLIVEIRA SANTOS 0,0`, `CARLA BEATRIZ ROCHA 8,25`). A correção P1 sobre colunas delimitadas com campos vazios (`ANA LUCIA;;8`, `| |`, `\t\t`) está verificada nos testes determinísticos de domínio com texto realista e nas reproduções do chat, mantendo o alcance explícito de que o OCR real não substitui revisão docente para tabelas complexas ou manuscritos.
- B3.2b retorna para **nova revisão independente** antes de aprovação. Helpers legados (`importarSimuladoIA.js`, `importIA.js`), `B3.3`/RN-73, definição contratual `C` e gate (`habilitado: false`) permanecem pendentes.
