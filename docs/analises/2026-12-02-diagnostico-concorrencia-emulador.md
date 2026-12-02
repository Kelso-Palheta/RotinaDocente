# Diagnóstico — Contenda de 30 respostas simultâneas no emulador (`aula_gamificada_lote_b_emulador.test.js`)

Data: 02/12/2026. Ambiente local: `cloud-firestore-emulator-v1.21.0.jar` com JDK portátil `/tmp/rotina-seguranca-v3/emulador/jdk-21.0.13.1+2-jre/Contents/Home` (`--project demo-diag-concorrencia` e `demo-rotina-lote-b`), **sem alterar código de produção, testes existentes, `firestore.rules`, dependências, banco real ou chamadas de IA, e sem iniciar o Lote B multijogo.**

---

## 1. Resumo executivo

- **Não é regressão do Lote A nem perda/corrupção de dados:** todas as transações confirmadas mantiveram invariante exata `respondentes.length === ok && respostasDocs.length === ok && versaoLeitura === 1 + ok && revision === 1`; as rejeitadas sofreram rollback limpo com `10 ABORTED: Transaction lock timeout.`.
- **Causa raiz comprovada — combinação de dois fatores estruturais:**
  1. **Contenção inerente do desenho Lote B (`AulaGamificadaService.responder` + `EstadoLeituraService.transaction`):** cada resposta em sala `ao_vivo` lê `aulaGamificadaSalas/{codigo}` no início da transação e executa **7 leituras sequenciais (`tx.get`) seguidas de 6 escritas**, sendo **4 documentos quentes compartilhados da sala** (`aulaGamificadaSalas/{codigo}`, `projecoes/agregados`, `projecoes/publica`, `projecoes/docente`). Isso serializa todas as transações de uma mesma sala e mantém o lock pessimista ativo durante toda a cascata sequencial de `tx.get()`.
  2. **Semântica de lock do emulador Firestore + teto padrão de retries do SDK Admin (`DEFAULT_MAX_TRANSACTION_ATTEMPTS = 5`):** no emulador (`cloud-firestore-emulator-v1.21.0.jar`), transações Read-Write adquirem *read lock* no primeiro `tx.get()` e solicitam upgrade para *write lock* no `commit()` sem resolução rápida de deadlock entre leitores concorrentes: **mesmo 2 transações mínimas sem código da aplicação** que leem e gravam o mesmo documento ficam bloqueadas por **~2.020 ms** e **ambas abortam** com `10 ABORTED: Transaction lock timeout.` (`0/2` confirmadas). Quando `30` chamadas disparam no mesmo tick de evento e disputam exatamente `5` tentativas (~20 s acumulados entre ~4 aborts + backoff exponencial `1s * 1.5^k`), qualquer oscilação de jitter derruba parte das 30 transações antes de concluírem os 30 commits sequenciais necessários (~30–60s se em fila sob 2s/aborto).
- **Por que não houve alteração de produto ou de testes:** micro-otimizações locais dentro da mesma transação síncrona de 4 documentos compartilhados (como trocar sequenciais por `tx.getAll`) não eliminam o limite físico sob rajada (`HOP4_RUN` falhou em 2/3 rodadas no roteiro final; `LATE_LOCK_RUN` ainda apresentou falhas em 2/5 rodadas de ensaio preliminar sem mascarar retries). Mascarar o erro aumentando `maxAttempts`, serializando artificialmente todo o sistema ou alterando o teste existente violaria a integridade arquitetural. A eliminação definitiva dessa contenção requer decisão arquitetural própria (desacoplar escrita da resposta privada da atualização síncrona dos documentos compartilhados).

---

## 2. Inspeção das camadas envolvidas

| Arquivo / Componente | Comportamento observado | Evidência de código |
|---|---|---|
| `frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js` | `responder()` executa `this.store.transaction(...)` lendo: (1) `aulaGamificadaSalas/{codigo}`, (2) `alunoLogin/{key}/vinculos/{prof}`, (3) `professores/{prof}/turmas/data` (com até 3 caminhos no fallback), (4) `participantes/{id}`, (5) `conteudos/{rodada-1}`, (6) `respostas/{rodada}_{escopo}` (~6 `tx.get` sequenciais). Grava resposta privada + participante e termina chamando a etapa pós-callback do `EstadoLeituraService`. | `responder`: linhas 1067–1330; `autorizarAluno`: linhas 584–630 |
| `frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js` | No flush após `executar(tx)`, lê `projecoes/agregados` (`get #7` quando ainda não lido), valida hash/`versaoLeitura`, recalcula `agregados`, `publica` e `docente` e adiciona **4 escritas compartilhadas** (`aulaGamificadaSalas/{codigo}` incrementando `versaoLeitura`, `projecoes/agregados`, `projecoes/publica`, `projecoes/docente`) além das 2 privadas (`respostas/...` e `participantes/...`). Observado `abortsNoGet === 0` em todas as rodadas: todos os aborts ocorrem no `commit()`, após todas as leituras terem adquirido *read lock*. | `transaction`: linhas 43–240 |
| `frontend/src/infraestrutura/aula-gamificada/FirestoreStore.js` & `revisao/FirestoreStore.js` | `transaction(executar)` delega diretamente a `this.db.runTransaction(...)` (padrão `@google-cloud/firestore`, `DEFAULT_MAX_TRANSACTION_ATTEMPTS = 5`, `ExponentialBackoff` inicial 1.000 ms, fator 1,5), impondo verificação `if (escreveu) throw ...` para garantir leituras antes de escritas. Não expõe `tx.getAll(...)` nem opções de `maxAttempts`. | `revisao/FirestoreStore.js`: linhas 29–44; `transaction.js`: 74–87, 455–488; `index.js`: 119 |

---

## 3. Medições comparativas no emulador local (`docs/evidencias/2026-12-02-diagnostico-concorrencia-emulador/`)

Comando reproduzível (JDK portátil + emulador limpo, projeto demo):

```bash
cd frontend && \
JAVA_HOME=/tmp/rotina-seguranca-v3/emulador/jdk-21.0.13.1+2-jre/Contents/Home \
PATH="$JAVA_HOME/bin:$PATH" \
firebase emulators:exec --only firestore --project demo-diag-concorrencia \
  "node ../docs/evidencias/2026-12-02-diagnostico-concorrencia-emulador/diagnosticar-concorrencia.mjs"
```

### 3.1 Fluxo real `AulaGamificadaService.responder` (`n = 30`, sala `ao_vivo` preparada)

| Caso | Concorrência | Confirmadas (`ok`) | Rejeitadas | Tentativas | `gets` | `abortsNoGet` | Duração (ms) | Latência p95 (ms) | `respondentes` / `respostasDocs` / `versaoLeitura` | `integridadeOk` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| `seq_1` | 1 | 30 | 0 | 30 (`1:30`) | 210 | 0 | 1.172 | 55 | 30 / 30 / 31 | `true` |
| `conc_5` | 5 | 30 | 0 | 38 (`1:25,2:2,3:3`) | 266 | 0 | 7.333 | 6.218 | 30 / 30 / 31 | `true` |
| `conc_10` | 10 | 30 | 0 | 39 (`1:21,2:9`) | 273 | 0 | 3.621 | 3.394 | 30 / 30 / 31 | `true` |
| `conc_15` | 15 | 30 | 0 | 54 (`1:16,2:4,3:10`) | 378 | 0 | 7.313 | 7.131 | 30 / 30 / 31 | `true` |
| `conc_30` (run 1) | 30 | 24 | **6** | 129 (`1:1..5:17`) | 903 | 0 | 20.137 | 17.545 | 24 / 24 / 25 | `true` |
| `conc_30` (run 2) | 30 | 1 | **29** | 150 (`5:30`) | 1.050 | 0 | 19.516 | 19.516 | 1 / 1 / 2 | `true` |
| `conc_30` (run 3) | 30 | 17 | **13** | 123 (`1:1..5:17`) | 861 | 0 | 20.590 | 20.589 | 17 / 17 / 18 | `true` |

Reexecução direta do teste existente inalterado `tests/integration/aula_gamificada_lote_b_emulador.test.js` (`reexecucao-lote-b-emulador.log`):
- 2 testes iniciais (`bootstrap/concorrentes 2 alunos` e `regras 403`) aprovados;
- Teste `contenda real do SDK com30 respostas simultâneas não perde atualização` falhou em `20.815 ms` com **22 promises rejeitadas** por `10 ABORTED: Transaction lock timeout.` (`8/30` confirmadas).

### 3.2 Isolamento do emulador/SDK vs. padrão de leitura/escrita

| Experimento (`n = 30`, salvo onde indicado) | `ok` / total | Rejeições | Tentativas | Duração (ms) | Achado comprovado |
|---|---:|---:|---:|---:|---|
| `2tx_barrier_maxAttempts1` (`n=2`, `maxAttempts: 1`) | **0 / 2** | 2 | 2 | 2.016–2.017 | Duas transações que leem o mesmo doc antes de escrever entram em deadlock de upgrade e **ambas** abortam após ~2 s no emulador. |
| `2tx_nobarrier_maxAttempts1` (`n=2`, 4 `get`s, `maxAttempts: 1`) | **0 / 2** | 2 | 2 | 2.024–2.025 | Mesmo sem barreira artificial, múltiplas leituras mantêm sobreposição de *read lock* suficiente para deadlock mútuo de ~2 s. |
| `30tx_maxAttempts1` (`n=30`, `1 get + 1 set`, `maxAttempts: 1`) | **0 / 30** | 30 | 30 | 2.024–2.042 | Na 1ª onda sem retry, todos os 30 leitores adquirem *read lock* antes dos `commit()`s e **todos os 30 abortam** por lock timeout em ~2 s. |
| `read_shared_write_private_30` (leitura da sala, escrita só privada) | **30 / 30** | 0 | **30** | **54** | **Zero contenção e zero retries** quando apenas documentos privados por aluno sofrem escrita transacional. |
| `minima_1get_1set_30` (3 rodadas no roteiro final) | 30 / 30 | 0 | 85–87 | 7.352–12.515 | Com 1 leitura curta, o jitter do backoff geralmente escoa os 30 em 2–4 tentativas (ainda com ~85–87 tentativas totais). |
| `hop4_getAll` (3 rodadas com 4 round-trips `getAll`) | 23 / 30 / 13 | **7 / 0 / 17** | 112–137 | 19.339–19.868 | Apenas agrupar `getAll` preservando o lock precoce na sala não resolve a taxa de falha sob rajada de 30. |
| `late_lock_getAll` (3 rodadas no roteiro final) | 30 / 30 / 30 | 0 *(2/5 falharam em ensaio prévio com 1 e 25 rej.)* | 73–103 | 7.527–12.722 | Atrasar leitura de `sala`+`agregados` reduz a janela de sobreposição, mas ainda é vulnerável em rajada de 30 enquanto 4 docs compartilhados estiverem na mesma transação síncrona (`2/5` falharam no ensaio preliminar de 5 rodadas). |

---

## 4. Conclusão e encaminhamento recomendado

1. **Separação de escopos:** a falha de concorrência pertence exclusivamente ao mecanismo síncrono de projeção compartilhada do **Lote B ao vivo** (`AulaGamificadaService` + `EstadoLeituraService`) combinado ao lock upgrade do emulador e teto de 5 tentativas do Admin SDK. O **Lote A (Todos os níveis · progressivo)** não compartilha documentos quentes entre alunos nem possui relação com esse achado (`smoke-emulador-lote-a.log` 100% aprovado).
2. **Ação arquitetural recomendada (etapa própria, mediante decisão do proprietário):**
   - Para garantir escalabilidade determinística a `30–60` estudantes simultâneos (especialmente com jitter menor ou rajada real de envio no botão "Responder") sem depender de retries no limite do SDK: **separar a transação privada do aluno** (autorização/recibo/pontos próprios, ~54 ms e zero contenção em 30 simultâneos) da **materialização das projeções compartilhadas da sala** (via agregação sob demanda / debounce transacional de janela curta ou fila/worker docente/polling), mantendo recebimento idempotente e notas intactas.
   - Somente para fins de CI/emulador no contrato atual de transação única se mantido como está: o teste de 30 respostas simultâneas no mesmo milissegundo em emulador é inerentemente probabilístico com `maxAttempts = 5` (cerca de 2s × 4 aborts de lock por retry consumidos no mesmo teto de ~20s). Não alterar `aula_gamificada_lote_b_emulador.test.js` sem decisão explícita do proprietário.

---

## 5. Integridade verificada pós-diagnóstico

- `shasum -a 256 -c docs/evidencias/2026-12-02-lote-a-progressivo-r1/baseline-hashes.txt`: **21/21 `OK`**.
- `docs/evidencias/2026-12-02-diagnostico-concorrencia-emulador/hashes-preservados.txt`: hashes SHA-256 registrados para `aula_gamificada_lote_b_emulador.test.js`, `AulaGamificadaService.js`, `EstadoLeituraService.js`, `aula-gamificada/FirestoreStore.js` e `revisao/FirestoreStore.js` (nenhum alterado).
- `git diff --check`: `exit 0`, zero alterações em código-fonte (`frontend/src/`), `tests/`, `frontend/firestore.rules` ou `package.json`.
