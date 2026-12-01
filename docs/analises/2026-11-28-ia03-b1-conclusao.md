# IA-03 B1 — Relatório de Conclusão (Minimização de Metadados no Contexto Externo)

**Data:** 28/11/2026  
**Escopo executado:** Lote incremental `IA-03 B1` conforme `specs/IA_MINIMIZACAO_B1_SPEC.md`, `docs/plans/2026-11-28-ia03-minimizacao-b1.md` e `docs/prompts/2026-11-28-antigravity-ia03-b1.md`.  
**Estado de publicação e gate:** Alterações estritamente locais (zero `commit`, `push` ou `deploy`); gate `frontend/src/app/api/assistencia-ia/route.js` mantido `habilitado: false`; zero chamadas reais a provedores externos; zero leitura/exibição de chaves reais; zero alterações em testes preexistentes.

---

## 1. Resumo das Alterações Realizadas

### 1.1. Redação (`POST /api/corrigir` + `generateCorrection` + `MASTER_ENEM_PROMPT`)
- **`frontend/src/lib/redacao/constants.js`:**
  - Removidos integralmente os placeholders `{studentName}` e `{studentClass}` e os rótulos `**Aluno:**` e `**Turma:**` do `MASTER_ENEM_PROMPT` (inclusive nas seções de feedback de `analyzed` e `deep`), sem substituí-los por identidade real ou apelido em outra camada.
  - Preservados os guardrails contra prompt injection, `SAÍDA JSON OBRIGATÓRIA` antes da `ETAPA 1`, `{theme}`, `{motivatorText}`, `{competencies}`, `{depth}`, regras de competências completas/parciais e anulação.
- **`frontend/src/lib/redacao/ai-provider.js`:**
  - `generateCorrection(payload)` projeta exclusivamente os campos pedagógicos permitidos (`text`, `imageBase64`, `essayTheme`, `depth`, `competencies`, `motivatorText`, `mediaType`) e as credenciais estritas de transporte (`provider`, `apiKey`, `model` em `userConfig`), sem ler, interpolar, mutar ou registrar `studentName`, `studentClass`, `loginAluno`, `loginKey`, `alunoId` ou `turmaId`.
  - Preservados limites de tokens por profundidade (`3000` / `6000` / `9000`), contrato parcial e transcrição prévia de imagem.
- **`frontend/src/app/api/corrigir/route.js`:**
  - Mantida validação de tipos da requisição e associação local `login: loginAluno` na resposta HTTP privada (`Cache-Control: private, no-store`), deixando de encaminhar `studentName` e `studentClass` para `generateCorrection`.

### 1.2. Adaptações (`ContextoPedagogicoIA` + `AdaptacaoPromptBuilder` + `POST /api/adaptacoes/gerar`)
- **`frontend/src/dominio/adaptacoes/ContextoPedagogicoIA.js` (novo):**
  - Criado `CATALOGO_APOIOS_FUNCIONAIS` profundamente imutável (`Object.freeze`), convertendo localmente as 15 categorias de `CATEGORIAS_DEFICIENCIA` em apoios funcionais genéricos de DUA (linguagem, apresentação, ação/expressão, engajamento e mediação), sem nomes clínicos, siglas médicas, códigos `categoria.id`, DSM-5/CID-11, `CAPS` ou `laudo`.
  - Criada projeção pura `projetarContextoPedagogicoIA(params)` por lista fechada (`modo`, `disciplina`, `anoEscolar`, `habilidadeBNCC`, `conteudoBase`, `tema`, `quantidadeQuestoes`, `tiposQuestoes` filtrados contra allowlist, `acessoNaoVisual`, `apoiosSelecionados` e `diretrizes`), descartando `nome`, `turma`, `id`/`alunoId`/`turmaId`, `nivelSuporte`, `observacoes` (PEI) e `hiperfoco` livre.
  - Preservadas combinações pedagógicas funcionais e resolução automática de conflitos: quando `cegueira` está ativa (`acessoNaoVisual: true`), suprime orientações exclusivamente visuais e impõe estrutura linear para leitor de tela com equivalente textual completo, sem depender de imagem ou cor.
  - Criada função pura `construirAlunoAssociacaoLocal(alunoBruto, necessidadesFallback)` para reconstruir `{ nome?, necessidades }` apenas a partir do contexto local da requisição autenticada.
- **`frontend/src/dominio/adaptacoes/AdaptacaoPromptBuilder.js`:**
  - Substituído o consumo direto de `HarmonizadorAdaptacoes` (que continha rótulos diagnósticos em sinergias/conflitos e interpolava `hiperfoco` livre) por `projetarContextoPedagogicoIA`.
  - Removida a seção de perfil clínico/identificação nominal e removido o bloco `"aluno"` do exemplo JSON de saída, mantendo `RN-31` (`NÃO EMPOBRECIMENTO CURRICULAR`), `DUA`, `RN-35` (`guiaMediacao`), `RN-37` (`QUANTIDADE DE QUESTÕES` e `TIPOS DE QUESTÕES PRIORIZADOS`) e `atividadeAdaptada`.
- **`frontend/src/app/api/adaptacoes/gerar/route.js`:**
  - `AdaptacaoPromptBuilder.construir` recebe apenas campos curriculares e `necessidades` para conversão funcional.
  - Tanto na resposta JSON normalizada quanto no fallback legado v1, o objeto raiz retornado ao cliente é reconstruído por lista fechada (`montarRespostaLocalAdaptacao`), preenchendo `data.aluno` exclusivamente com `alunoLocal` da requisição autenticada e descartando qualquer `aluno` ou propriedade raiz inesperada inventada pelo modelo.

---

## 2. Integridade de Arquivos Intocados (SHA-256)

Nenhum módulo local de perfil/harmonização nem qualquer teste existente foi editado:

| Arquivo | SHA-256 (inalterado antes e depois de B1) |
|---|---|
| `frontend/src/app/api/assistencia-ia/route.js` | `e005a303821615c494350b137f9ac9fd3f3d783ba6d82f68a2a2c97da0f77c49` |
| `frontend/src/dominio/adaptacoes/HarmonizadorAdaptacoes.js` | `6145f770b0740041117f1805ecb4d8ff9e792a331c11b7ba34a1c0232cb88ebb` |
| `frontend/src/dominio/adaptacoes/CategoriasDeficiencia.js` | `dc0c77b8e8774f8efb5d2f6977030b910fd78cec33d9fcc09e393b9b0c5a83c9` |
| `frontend/src/dominio/adaptacoes/RespostaGeracaoAdaptada.js` | `1a15d9e2e7c59d8b8ded314f810f9d984299e1f30d2e680fb16a484f806daf7f` |
| `tests/unit/atividades_adaptadas.test.js` | `51cf555500fa688c3a42e6ec36b3809be089c19c42985ee49429d1c08e75bb86` |
| `tests/unit/redacao_rn73_prompt.test.js` | `4de9e3e763224b3e0cdb0ef4c3f6540024f4c7964cf7d56834b4f1e8952515d9` |
| `tests/integration/correcao_feedback.test.js` | `fdb3af638004d45c85fe808242698da590a37448360ab1c995f91cd9910fdbc9` |
| `tests/integration/redacao_rn73_api.test.js` | `abeff888e185cd30e3b0f62e2ecaf4e3a9e5335d1b61ad23936d0fd4a9bb393f` |
| `tests/integration/adaptacoes_api.test.js` | `5b0d3211e24690a2cf374b0e554830eb9a17345e6dbe75fb86708554eb9d170a` |
| `tests/integration/adaptacoes_normalizacao.test.js` | `eec9115d2954547d48999d7f2cb843ead257c7394ecdcc61cd762c7aa4a0615d` |
| `tests/integration/adaptacoes_geracao_visual_v2.test.js` | `35c59ec5b14f53f94a486dd08c8fa5de82008c1758de647d716e522b9b2b3aa6` |

Verificador AST do baseline do Pacote A (`node docs/evidencias/2026-11-28-ia03-fixtures/verificar-assertivas.cjs`):
- Saída: `{"arquivos":24,"arquivosAlterados":24,"arquivosComAssertivasAlteradas":0}` (`exit 0`).

---

## 3. Evidências TDD (Red → Green) e Validação Completa

### 3.1. Novos Arquivos de Teste (12 cenários novos)
1. `tests/integration/ia_minimizacao_redacao_b1.test.js` (5 testes)
2. `tests/unit/ia_apoios_pedagogicos_b1.test.js` (3 testes)
3. `tests/integration/ia_minimizacao_adaptacoes_b1.test.js` (4 testes)

### 3.2. Registro de Comandos e Exit Codes

| Etapa | Comando | Exit Code | Resultado |
|---|---|---:|---|
| **TDD RED** (antes do código) | `cd frontend && npx vitest run --dir ../tests ../tests/integration/ia_minimizacao_redacao_b1.test.js ../tests/unit/ia_apoios_pedagogicos_b1.test.js ../tests/integration/ia_minimizacao_adaptacoes_b1.test.js` | `1` | `3 failed (3)` arquivos (`7 failed \| 2 passed`): placeholders/sentinelas presentes em `MASTER_ENEM_PROMPT`/`callAI`, ausência de `ContextoPedagogicoIA`, vazamento de perfil clínico/hiperfoco/PEI e sobrescrita de `data.aluno` por saída do modelo. |
| **TDD GREEN + Regressões Direcionadas** | `cd frontend && npx vitest run --dir ../tests ../tests/integration/ia_minimizacao_redacao_b1.test.js ../tests/unit/ia_apoios_pedagogicos_b1.test.js ../tests/integration/ia_minimizacao_adaptacoes_b1.test.js ../tests/unit/redacao_rn73_prompt.test.js ../tests/integration/correcao_feedback.test.js ../tests/integration/redacao_rn73_api.test.js ../tests/integration/redacao_rn73_imagem_direta.test.js ../tests/integration/adaptacoes_api.test.js ../tests/integration/adaptacoes_normalizacao.test.js ../tests/integration/adaptacoes_geracao_visual_v2.test.js ../tests/integration/ia_rotas_autenticacao.test.js ../tests/unit/ia_cliente_ocr_autenticacao.test.js` | `0` | `12 passed (12)` arquivos, `109 passed (109)` testes (`0` falhas). |
| **ESLint (arquivos `src/` alterados)** | `cd frontend && npx eslint src/lib/redacao/constants.js src/lib/redacao/ai-provider.js src/app/api/corrigir/route.js src/dominio/adaptacoes/ContextoPedagogicoIA.js src/dominio/adaptacoes/AdaptacaoPromptBuilder.js src/app/api/adaptacoes/gerar/route.js` | `0` | `0 errors, 0 warnings`. |
| **Build de Produção** | `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` | `0` | Compilação Next.js 16.4.6 concluída com sucesso (`50/50` páginas estáticas + rotas dinâmicas). |
| **Suíte Completa** | `cd frontend && npm test` | `1` | `527 passed \| 1 failed \| 5 skipped (533)` arquivos; `2475 passed \| 1 failed \| 11 skipped (2487)` testes. Única falha: conflito de contrato clínico/hiperfoco legado detalhado na Seção 4. |

---

## 4. Conflito Exato em Teste Preexistente (Pendente de Autorização Específica)

Em cumprimento estrito a `AGENTS.md`, `specs/IA_MINIMIZACAO_B1_SPEC.md` (seção *Validação*) e `docs/prompts/2026-11-28-antigravity-ia03-b1.md`, **nenhum teste existente foi editado** e **nenhum desvio foi introduzido em `src/` para simular passagem**.

- **Arquivo:** `tests/unit/atividades_adaptadas.test.js`
- **Bloco / Cenário (linhas 377–398):** `UT-20 (RN-31, RN-32, RN-35): AdaptacaoPromptBuilder` → `it('deve incluir diretrizes harmonizadas e ancoragem de hiperfoco quando fornecido', ...)`
- **Asserções exatas em conflito direto com `IA_MINIMIZACAO_B1_SPEC.md`:**
  - **Linha 395:** `expect(prompt).toContain('Super-heróis da Marvel');` (exige interpolação direta de `aluno.hiperfoco` livre no prompt externo).
  - **Linha 396:** `expect(prompt).toContain('TEA');` (exige presença da sigla clínica de diagnóstico no prompt externo).
- **Asserção remanescente do mesmo teste que permanece válida:**
  - **Linha 397:** `expect(prompt).toContain('Ecossistemas e Cadeia Alimentar');` (tema curricular permitido).
- **Demais testes do mesmo arquivo (`tests/unit/atividades_adaptadas.test.js`):** todos os outros cenários do arquivo (`UT-17`, `UT-18` sobre `HarmonizadorAdaptacoes` local, `UT-19`, os outros 3 cenários de `UT-20`/`UT-21` e `UT-22`..`UT-24`) continuam passando integralmente.
- **Justificativa para deliberação do usuário:** `specs/IA_MINIMIZACAO_B1_SPEC.md` (critério 2) proíbe expressamente enviar categorias/siglas clínicas (`TEA`) e `hiperfoco` livre ao prompt externo de `AdaptacaoPromptBuilder`. Para atualizar esse único teste legado (por exemplo, verificando no `AdaptacaoPromptBuilder` a presença das diretrizes funcionais de linguagem literal/sequencial e tema curricular sem `TEA`/`hiperfoco`, enquanto `HarmonizadorAdaptacoes` continua testando `hiperfoco` e `TEA` localmente em `UT-18`), solicita-se autorização específica restrita às linhas 377–398 de `tests/unit/atividades_adaptadas.test.js`.

---

## 5. Limites Explícitos e Pendências Fora de Escopo (B2 / B3 / C)

1. **B1 NÃO anonimiza texto livre nem imagens/OCR (Escopo de B2):** Redações transcritas ou digitadas (`text`), imagens manuscritas (`imageBase64`), `essayTheme`, `motivatorText`, `conteudoBase` e `tema` podem conter nomes próprios, referências pessoais ou dados sensíveis inseridos no próprio texto/imagem. B1 remove apenas os campos estruturados de identidade e perfil clínico, conforme documentado nos testes de fronteira.
2. **Demais fluxos e consumidores externos (Escopo de B3):** Importação de nomes/notas, rotas auxiliares de imagem/verificação e fluxos indiretos de OCR permanecem para auditoria/minimização própria no lote B3.
3. **Adequação contratual e Gate IA-03 (Escopo de C):** B1 **não** declara o fluxo apto a enviar dados pessoais ao Gemini Free nem resolve os termos contratuais do provedor. A consulta ao Google permanece como rascunho não enviado e `frontend/src/app/api/assistencia-ia/route.js` permanece com `habilitado: false`.
