# Conclusão IA-03 B3.2a — Importação Local de Lista de Alunos

**Data:** 28/11/2026  
**Prompt:** `docs/prompts/2026-11-28-antigravity-ia03-b3-2a.md`  
**Especificação:** `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md`  
**Plano:** `docs/plans/2026-11-28-ia03-alunos-locais-b3-2a.md`

---

## 1. Delta Exato do Lote B3.2a

### Arquivos criados/alterados no escopo
1. `frontend/src/dominio/diario/importacaoAlunosLocal.js` *(novo)* — domínio puro de validação de arquivos (`XLSX/XLS/CSV`, `PDF` até 15 MB, imagens `JPG/JPEG/PNG/WEBP` até 7 MB, limite 10 páginas OCR), compatibilidade exata com `normalizeNome`/`cleanNome`, extração estrita de datas de nascimento (`ddMM`) sem inferir de idade ou matrícula, parser determinístico separando `linhasDescartadas` (cabeçalhos escolares/colunas/numeração) de `candidatos` (`novo`, `ja_cadastrado`, `duplicado_no_arquivo`, `ambiguo`), ciclo de vida da revisão (`confirmado: false` por padrão e invalidado em qualquer edição/seleção/adição/reorganização) e extração fechada do contrato `{ nome, dataNascimento? }`.
2. `frontend/src/infraestrutura/documentos/leitorDocumentoLocalOCR.js` *(novo)* — leitor local página a página para PDF (PDF.js com agrupamento de linhas por coordenada Y e carregamento dinâmico de `getPdfjsLib`) e OCR local de texto impresso via worker controlado de `tesseract.js` v7 (`'por'`), mantendo páginas digitais curtas (<50 chars ou qualquer texto útil) 100% locais, processando páginas mistas em ordem, impondo limite de 10 páginas escaneadas antes da 11ª renderização, verificando `signal`/`validarContinuacao` antes e após cada etapa/página, zerando canvas temporários, encerrando `worker.terminate()`, `pdf.destroy()` e `loadingTask.destroy()` no `finally`, sem qualquer chamada a provedores de IA, headers BYOK ou exposição de PII em erros/logs.
3. `frontend/src/aplicacao/diario/importacaoAlunosLocalService.js` *(novo)* — orquestração 100% local roteando planilhas para `importarXlsxOuCsv` e PDFs/imagens para `leitorDocumentoLocalOCR`, com checagem de continuidade antes e após leituras assíncronas e geração do estado inicial de revisão.
4. `frontend/src/components/diario/ImportModal.jsx` *(modificado — único consumidor migrado)* — desconectado de `utils/diario/importIA.js`; preserva `importarXlsxOuCsv`, props `{ turma, onConfirm, onClose, contaId = null }` e salvamento autorizado via `TurmaView`; exibe separadamente texto extraído editável, linhas descartadas como cabeçalho e lista editável de candidatos com status/datas/ambiguidades; oferece colagem local revisável e nova tentativa explícita em erro sem IA externa; fixa origem imutável `{ contaSessao, contaProp, turmaId }` checada sem depender de rerender entre páginas e na confirmação final; bloqueia sobrescrita/desbloqueio concorrente e não grava nada adicional em `localStorage`.
5. **Novos testes (TDD RED → GREEN):**
   - `tests/unit/importacao_alunos_local_b32.test.js` (`5` testes)
   - `tests/integration/importacao_alunos_local_b32.test.js` (`6` testes)
   - `tests/unit/components/diario/ImportacaoAlunosLocalB32.test.jsx` (`5` testes)
6. **Evidência real de OCR local e fronteira de rede:**
   - `docs/evidencias/2026-11-28-ia03-b3-2a-ocr/verificar-ocr-local.mjs`
   - `docs/evidencias/2026-11-28-ia03-b3-2a-ocr/relatorio-ocr-local.json`

### Arquivos intocados (SHA-256 verificado antes e após edição final)

| Arquivo preservado | SHA-256 |
|---|---|
| `frontend/src/utils/diario/importIA.js` | `71a5887c7b87ebbff1835a0d847ebee44e675ab38c507ab358010af3c0449f65` |
| `frontend/src/utils/diario/importXlsx.js` | `54a0b91f63eaa3eec392d80bce99fc6af4f43d6c8d4ec3cee2ca67b1f9d2aba1` |
| `frontend/src/utils/atividades/pdfExtractor.js` | `b2ca70e8ed7094c79a3123cb5b6241dc93d8725249be77e4bfc8a7cb912bed2a` |
| `frontend/src/utils/diario/importarSimuladoIA.js` | `905b69010b5883266b87f912d1cbd74b87e714c9feefcef2f712bf36bedb9c2e` |
| `frontend/src/app/api/assistencia-ia/route.js` | `e005a303821615c494350b137f9ac9fd3f3d783ba6d82f68a2a2c97da0f77c49` |
| `frontend/src/app/api/extrair/route.js` | `3cff1a0a4bdb29e332a6199c978283e2354ecba510bd7d5f83b9aa52105127f8` |
| `frontend/src/app/api/corrigir/route.js` | `2233e0a659058ffe6a066c158c9d3390bc774c2dde9759818f39c7d1430c3dd0` |
| `frontend/src/components/apresentacoes/EstudioApresentacoesConteudo.jsx` | `18cb5b00cadd1979e2b1dda58865caa28b9409c4555a4d24422ebb840a102a72` |
| `tests/integration/importacao_alunos_pdf.test.js` | `9b3dd66281f3c7224bfa7aafc4b5f768af99ef8065f285374e5f96a23dfc6ff8` |
| `tests/unit/extrair_json_ia.test.js` | `3ab842e2ef8e173ddea186628b09b555ebf6e2894632a4d91e94578fe9a2b7ac` |

*(Zero testes existentes alterados ou excluídos; zero conflitos surgiram após substituição do caminho do modal.)*

---

## 2. Auditoria de `frontend/src/utils/atividades/pdfExtractor.js`

A auditoria direta de [pdfExtractor.js](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/utils/atividades/pdfExtractor.js) mostrou quatro motivos para **não** reutilizá-lo diretamente nem modificá-lo silenciosamente:
1. **Limiar global de 50 caracteres (`totalChars < 50`):** descarta toda a extração digital do documento se a soma global for menor que 50 caracteres, acionando OCR em páginas digitais curtas (ex.: lista pequena de turma) e impedindo o tratamento misto por página.
2. **Ausência de cleanup explícito:** não chama `pdf.destroy()`, `loadingTask.destroy()`, `page.cleanup()`, nem zera `canvas.width`/`canvas.height`, e utiliza `tesseract.recognize(...)` sem ciclo de worker cancelável.
3. **Ausência de limites e sinal de cancelamento:** não limita o número de páginas escaneadas antes de renderizar nem interrompe entre páginas em `AbortSignal`/troca de contexto.
4. **Agrupamento textual em linha única (`join(' ')`):** junta todos os itens da página sem quebras de linha por coordenada Y, achatando listas escolares em uma única string difícil de revisar determinísticamente.

Por isso, `pdfExtractor.js` foi preservado intacto (apenas sua função `getPdfjsLib` é importada dinamicamente sob demanda no cliente), e `leitorDocumentoLocalOCR.js` implementa leitura por página, agrupamento por linhas Y, worker Tesseract v7 com encerramento/cancelamento e limites estritos.

---

## 3. Verificações Executadas (pós-edição final)

1. **Testes novos B3.2a (TDD RED → GREEN):**
   - `tests/unit/importacao_alunos_local_b32.test.js`: `5/5` aprovados (`exit 0`).
   - `tests/integration/importacao_alunos_local_b32.test.js`: `6/6` aprovados (`exit 0`).
   - `tests/unit/components/diario/ImportacaoAlunosLocalB32.test.jsx`: `5/5` aprovados (`exit 0`).
2. **Suíte focada de regressão (`21` arquivos):**
   - Cobre B3.2a (`3` arquivos novos), Diário/simulado/notas/acessos (`TurmaClareza`, `CabecalhoCompacto`, `TabelaNotasMelhorias`, `ImportarSimuladoModal`, `AcessosPrivadosV3`, `TrocaContextoDiario`, `NotasBimestrais`, `diario_persistencia_segura`, `importar_simulado_ia`), helpers legados preservados (`importacao_alunos_pdf.test.js`, `extrair_json_ia.test.js`), B3.1 (`3` arquivos), B2.2 (`2` arquivos), Pacote A (`ia_rotas_autenticacao`) e Estúdio (`ApresentacoesFormulario`).
   - Resultado: **`Test Files 21 passed (21)`**, **`Tests 146 passed (146)`**, `exit 0`.
3. **ESLint no escopo B3.2a (`4` arquivos fonte):** `0 errors, 0 warnings` (`exit 0`).
4. **Build de produção (`cd frontend && NODE_USE_SYSTEM_CA=1 npm run build`):** `exit 0` (`50/50` rotas).
5. **Suíte completa (`cd frontend && npm test`):** **`Test Files 546 passed | 5 skipped (551)`**, **`Tests 2556 passed | 11 skipped (2567)`**, **`0` falhas (`exit 0`)**.
6. **`git diff --check`:** `exit 0`.

---

## 4. Prova Real de OCR Local e Fronteira de Rede

Executado `node docs/evidencias/2026-11-28-ia03-b3-2a-ocr/verificar-ocr-local.mjs` (`exit 0`) em Chromium headless com `Target.setAutoAttach` e `Network.enable` também no Dedicated Web Worker:
- **Imagem sintética de entrada (PNG gerado por `sharp`, nomes fictícios):** cabeçalho (`ESCOLA MODELO SINTETICA - LISTA DE ALUNOS`, `TURMA: 9 ANO TESTE - 2027`) + 3 alunos fictícios com datas (`1. ANA CLARA MENDES 15/03/2012`, `2. BRUNO OLIVEIRA SANTOS 07/04/2011`, `3. CARLA BEATRIZ ROCHA 22/07/2012`).
- **OCR real executado (`tesseract.js@7.0.0`, idioma `'por'`):** `ocrRealExecutado: true`; reconheceu os 3 nomes fictícios completos e as datas (`1503`, `0704`, `2207`), separando corretamente as 2 linhas de cabeçalho em `linhasDescartadas`.
- **Tráfego externo capturado via CDP (`relatorio-ocr-local.json`):** apenas downloads estáticos via `GET` sem `postData` nem parâmetros de busca (`violacoesRede: []`):
  - `https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js` (capturado na carga do worker na 1ª execução fria)
  - `https://cdn.jsdelivr.net/npm/tesseract.js-core@v7.0.0/tesseract-core-relaxedsimd-lstm.wasm.js`
  - `https://cdn.jsdelivr.net/npm/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz`
- **Limitações honestas documentadas:**
  - O OCR local destina-se a **texto impresso nítido** (`tesseract.js` idioma `por`); **não garante leitura fiel de caligrafia manuscrita ou fotos de baixa resolução**.
  - Em primeira execução no navegador sem cache prévio e sem rede externa para `cdn.jsdelivr.net`, o carregamento do worker/WASM/traineddata estático falha de forma controlada; nesses casos, `ImportModal` exibe erro sem fallback para IA e oferece **colagem local de texto** e **planilha XLSX/XLS/CSV**.

---

## 5. Correções P2 de Seleção Explícita e Nascimento Manual (`2026-11-28-antigravity-ia03-b3-2a-correcao.md`)

Em atendimento à revisão independente ([2026-11-28-ia03-b3-2a-revisao.md](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/analises/2026-11-28-ia03-b3-2a-revisao.md)), foram corrigidos os dois achados P2 preservando integralmente `tests/unit/importacao_alunos_b32_revisao.test.js`, os 3 arquivos de teste B3.2a entregues e todos os demais testes/helpers:

1. **Preservação de seleção/deseleção explícita (`frontend/src/dominio/diario/importacaoAlunosLocal.js`):**
   - `alternarSelecaoCandidato` agora grava explicitamente `selecionadoExplicitamente: proxSel` além de `selecionado: proxSel`.
   - `recalcularCandidatos` preserva `selecionadoExplicitamente` em todas as saídas subsequentes e respeita a escolha explícita ao editar, remover ou adicionar outro candidato, mantendo bloqueados alunos já cadastrados (`status === 'ja_cadastrado'`), deduplicação e invalidação automática de `confirmado`.
   - `atualizarCandidatoRevisao` preserva `selecionadoExplicitamente === false` quando o próprio candidato desmarcado é editado.
2. **Validação estrita de nascimento `ddMM` e feedback na UI (`importacaoAlunosLocal.js` + `ImportModal.jsx`):**
   - Criada `validarDataNascimentoDDMM(valor)` (com `normalizarDataNascimentoManual`) aplicando `dataCalendarioValida(dia, mes)` também para o caminho de 4 dígitos `ddMM`: aceita dias/meses válidos (incluindo `2902` / `29/02` no contrato `ddMM`) e rejeita datas impossíveis (`3213`, `3002`, `3104`, `0005`, `1500`, etc.) sem inventar correções.
   - `adicionarCandidatoManualRevisao`, `atualizarCandidatoRevisao` e `extrairPayloadConfirmadoAlunos` (defesa em profundidade) bloqueiam com erro explícito qualquer data inválida no payload final; `atualizarCandidatoRevisao` permite remover/limpar a data (`''` ou `null`).
   - Em `ImportModal.jsx`, o botão `Adicionar linha` trata o erro de validação exibindo `role="alert"` sem limpar os campos digitados, e cada chip de data exibida permite remover a data (`Remover data de ...`).

### Evidências Pós-Correção P2 (após edição final)
- **Integridade SHA-256 comprovadamente idêntica:**
  - `tests/unit/importacao_alunos_b32_revisao.test.js`: `e354211c7bc0500c3f6d974b230056416bd111f1d2c50226ed3c43ecac354d6a`
  - `tests/unit/importacao_alunos_local_b32.test.js`: `08734e3e9f7620ca96c3671eaf93fb1c4b93c92cf8f4ba197f21bcd033078f41`
  - `tests/integration/importacao_alunos_local_b32.test.js`: `14e20f271fb73e3960e35b7b908be41f218fab8536dfa073b159158d280e1772`
  - `tests/unit/components/diario/ImportacaoAlunosLocalB32.test.jsx`: `d9aa434e77afca11bc94e5a72759221f95d520c4e69da4313f8f423f5661e585`
  - Helpers legados (`importXlsx.js`, `importIA.js`, `importarSimuladoIA.js`) e gate `assistencia-ia/route.js` mantiveram exatamente os mesmos hashes da linha de base.
- **TDD RED → GREEN:**
  - Pré-correção (RED): `importacao_alunos_b32_revisao.test.js` (`2 failed`) e novo `tests/unit/importacao_alunos_b32_correcoes.test.js` (`4 failed`).
  - Pós-correção (GREEN): `5 passed (5)` arquivos B3.2a (`22/22` testes: `2/2` revisão, `4/4` correções, `5/5` unidade, `6/6` integração, `5/5` UI modal, `exit 0`).
- **Suíte focada de regressão (`23` arquivos, isolada):** **`Test Files 23 passed (23)`**, **`Tests 152 passed (152)`**, `exit 0`.
- **ESLint (`4` arquivos fonte B3.2a):** `0 errors, 0 warnings` (`exit 0`).
- **Build de produção (`NODE_USE_SYSTEM_CA=1 npm run build`):** `exit 0` (`50/50` rotas).
- **`git diff --check`:** `exit 0`.
- **Suíte completa (`cd frontend && npm test`):** **`Test Files 548 passed | 5 skipped (553)`**, **`Tests 2562 passed | 11 skipped (2573)`**, **`0` falhas (`exit 0`)**.

---

## 6. Riscos Residuais e Pendências Abertas

- **Helper legado ainda existente (`frontend/src/utils/diario/importIA.js`):** permanece no repositório preservado e coberto pelo seu teste legado (`tests/integration/importacao_alunos_pdf.test.js`), embora desconectado de `ImportModal.jsx`.
- **B3.2b (importação de notas do simulado):** `frontend/src/utils/diario/importarSimuladoIA.js` e `ImportarSimuladoModal.jsx` **não foram alterados** neste lote e continuam como risco residual pendente de migração local em etapa específica.
- **B3.3 e C:** ativação global de revisão nas rotas (`/api/extrair`, decisão sobre `imageBase64` RN-73 em `/api/corrigir`), minimização textual restante e adequação contratual permanecem pendentes; gate `assistencia-ia` segue `habilitado: false`.
- **Estado operacional:** alterações estritamente locais; zero commits, pushes, deploys, dependências npm novas, alterações de notas/logins/banco ou chamadas reais a modelos de IA.
