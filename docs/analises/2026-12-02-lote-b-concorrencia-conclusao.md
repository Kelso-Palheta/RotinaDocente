# Lote B — Desacoplamento de recebimento e projeções concorrentes — Conclusão

Data: 02/12/2026. Entrega local baseada em `specs/AULA_GAMIFICADA_LOTE_B_SPEC.md`, `docs/plans/2026-12-02-lote-b-concorrencia-projecoes.md`, `docs/analises/2026-12-02-diagnostico-concorrencia-emulador.md` e `docs/analises/2026-12-02-diagnostico-concorrencia-revisao.md`. **Sem commit, push, deploy, alteração de `frontend/firestore.rules`, dependências novas, dados reais ou chamadas de IA.** Alterações locais do Lote A progressivo preservadas intactas.

## 1. Implementação executada

- **`frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js`:**
  - `transaction(executar, { reconstruir, atualizarProjecoes })` passa a aceitar `atualizarProjecoes = false`: mantém leitura e validação da projeção `agregados` (abortando com HTTP `503 LEITURA_INCOERENTE` se corrompida) e atualização do cache privado de Memória no próprio participante, sem enfileirar escritas em `aulaGamificadaSalas/{codigo}` ou `projecoes/*`.
  - Adicionado `consolidarPergunta(service, ator, codigo)` (atualizado para R-C1): em `estado(professor)` durante `fase === 'pergunta'` (e não imediatamente após `preparar()`), lê `participantes` e **apenas as respostas da rodada atual** (`tx.list('respostas', [['rodada', '==', Number(sala.rodada)]])`), aplicando `atualizarAgregados(anterior.dados, ...)` para preservar acumulados individuais e de equipes (`pontosEquipes`) de rodadas anteriores sem reler histórico. Grava `sala` (`versaoLeitura + 1`), `agregados`, `publica` e `docente` em lote único **somente quando há diferença** em relação ao agregado atual (`0` escritas se nada mudou).
- **`frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js`:**
  - `responder()` passa `{ atualizarProjecoes: false }`, realizando apenas escritas privadas (`respostas/{rodada}_{escopo}` e `participantes/{id}`) com idempotência por `recibos[chaveRecibo]` e zero contenção em documentos compartilhados.
  - `comandar()` mantém leitura direta dos canônicos `participantes` e `respostas` e reconstrução integral das projeções em transação.

## 1.1 Orçamento realista R-C1 (`15/50` min, sem reutilizar `(6*n+2)` em `fase === 'pergunta'`)

Medições obtidas em `tests/integration/aula_gamificada_orcamento_r1.test.js` (`ORCAMENTO_REALISTA_R_C1`) para `1`, `5` e `20` rodadas (idênticas para os três históricos, pois não há releitura de rodadas passadas). Projeções estáticas assumem intervalo constante e dados estáveis, **não** equivalendo a fatura real (consolidações com delta acrescentam `1` leitura de conteúdo + `4` escritas, além de bootstrap, `7` leituras / `2` escritas por `responder()`, retries e `comandar()`):

| Alunos (`N`) | Rodadas (`1/5/20`) | Poll aluno | Poll docente (`consolidarPergunta`) | Polls 15 min @ 5 s | Polls 50 min @ 5 s | Polls 50 min @ 15 s |
|---:|---|---:|---:|---:|---:|---:|
| `15` | `1 / 5 / 20` | `6` | `34` (vs. `34/94/319` antes) | `22.320` | `74.400` | `24.800` |
| `30` | `1 / 5 / 20` | `6` | `64` (vs. `64/184/634` antes) | `43.920` | `146.400` | `48.800` |
| `60` | `1 / 5 / 20` | `6` | `124` (vs. `124/364/1264` antes) | `87.120` | `290.400` | `96.800` |

> **Observação sobre teste existente:** a linha de log `console.info('CUSTO_LOTE_B_V2=...')` em `tests/integration/aula_gamificada_custo_leitura_v2.test.js:11` (que imprime `(6*n+2)`) foi mantida intocada por não haver autorização para editar essa linha.

## 2. Adaptações autorizadas em testes existentes (`autorizo` / `A`)

- `tests/integration/aula_gamificada_custo_leitura_v2.test.js:8,10`: em `fase === 'pergunta'`, `estado(professor)` passa a registrar `2` listagens (`participantes` e `respostas`) com `0` escritas sem delta; `responder()` passa para `2` escritas privadas (`respostas` e `participantes`).
- `tests/integration/aula_gamificada_estado_leitura.test.js:3`: `estado(professor)` em `fase === 'pergunta'` com `30` alunos ajustado para orçamento de consolidação sob demanda (`<= 36` leituras, `0` escritas), preservando `estado(aluno)` em `<= 8` leituras, `0` listagens e `0` escritas.
- `tests/integration/aula_gamificada_lote_b_emulador.test.js:18,32`: `versaoLeitura` ajustada para incremento por lote consolidado (`2`), mantendo `respondentes` igual a `2` e `30`.
- `tests/unit/aula_gamificada_medicao_leituras.test.js:327-332`: `estadoDocente` em `rodada_5` (`fase === 'pergunta'`) verifica `chamadasList === 2`, mantendo `estadoAluno` em `0` listagens e `<= 8` leituras.
- `tests/integration/consumo_r3_c1_gravacoes_diferidas.test.js:191,309-311`: verificações de gravações do `responder()` ajustadas de `6` para `2` (`2`/`2`/`4` entre dois professores), preservando 100% da atribuição ao `responsavelUid`.

## 3. Verificações executadas pós-R-C1 (evidências em `docs/evidencias/2026-12-02-lote-b-orcamento-r1/`)

- **TDD RED (`red-novos.log`):** `tests/integration/aula_gamificada_orcamento_r1.test.js` reproduziu `634` leituras docentes em `20` rodadas.
- **Novos testes R-C1 (`green-novos.log`):** `tests/integration/aula_gamificada_orcamento_r1.test.js` (`5/5` aprovados: `30/60` alunos em `1/5/20` rodadas com custo constante, `grupos` `compartilhada`, `Memória`, `Heróis`, `Acerte ou Perde`, `nova_versao`, isolamento e orçamento realista).
- **Dirigidos Lote B + consumo (`green-dirigidos.log`):** **`9/9` arquivos, `40/40` testes aprovados**.
- **Emulador Firestore local (JDK portátil, `emulador.log`):** **`9/9` arquivos, `14/14` testes aprovados** (incluindo `aula_gamificada_concorrencia_orcamento_emulador.test.js` com `30` respostas simultâneas + `3` polls docentes simultâneos + encerramento/revelação com `5000` pts/aluno em `790 ms`, e `CONTENCAO_SDK_LOTE_B={"alunos":30,"tentativas":31,"duracaoMs":233,"p95Ms":187}`).
- **Suíte completa (`cd frontend && npm test -- --maxWorkers=2`, `suite-completa.log`):** **`641 passed | 9 skipped (650)` arquivos, `3.095 passed | 18 skipped (3.113)` testes, `0` falhas** (os `9` arquivos `*_emulador.test.js` ignorados sem emulador passaram `9/9` no emulador acima).
- **ESLint (`lint.log`), Next.js build (`build.log`), `git diff --check` (`diff-check.log`) e hashes (`baseline-hashes.txt`):** `0` erros de lint, build `exit 0`, `git diff --check` `exit 0` e `8/8` hashes preservados `OK` (nenhum teste existente alterado neste repasse R-C1).

## 4. Pendências em aberto

- **Revisão independente** desta correção de concorrência do Lote B antes de publicação.
- **Homologação autenticada em navegador real (390px e rede lenta)** e **Lote B de adaptação automática multijogo** seguem pendentes separadamente.
