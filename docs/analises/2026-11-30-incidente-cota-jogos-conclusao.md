# Conclusão — Incidente Cota Firestore em Aula Gamificada: Lote A + Diagnóstico Estrutural Lote B (30/11/2026)

> **Estado atual: Lote A aprovado localmente na terceira revisão independente (30/11).** Reproduções de reconexão/corrida intactas verdes; 20 testes direcionados e 2743 na suíte completa aprovados, 11 ignorados, zero falhas; build/lint/hashes 28/28 aprovados. Relatório `docs/analises/2026-11-30-incidente-cota-jogos-terceira-revisao.md`. Bloqueios abaixo são históricos. Não recupera quota nem confirma produção restabelecida; Lote B estrutural não implementado/aprovado. Sem publicação/billing.

> **Estado pós-correção P2 de corrida polling × quota (30/11 — pronto para 3ª revisão independente; não autoaprovado):** [`useSalaGamificada.js`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/useSalaGamificada.js) versiona eventos de quota (`versaoCota`) por ciclo e impede que HTTP 200 ou erro comum de polling iniciado antes de uma falha `503 SERVICE_QUOTA_EXCEEDED` (vinda de `enviarResposta`, `enviarComando` ou polling) apague `cooldownAteMs`, `erro` ou `conexao = 'indisponivel'` ou antecipe timers (`docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-corrida-polling/`). **Aviso crítico:** esta contenção local **não recupera cota já esgotada em produção**, não altera plano/faturamento nem resolve a amplificação estrutural `O(N² × R)` de leituras (Lote B); restabelecimento em produção depende de renovação diária ou decisão explícita de capacidade e validação posterior. Sem commit, push, deploy ou billing; `useEntregas.js` permanece intacto na frente paralela **IA-03 B3.3b4a**; gate `/api/assistencia-ia` fechado (`habilitado: false`); **IA-03 B3.3b4a/b4b/b5** e **Aleatório progressivo** permanecem separados.

> **Histórico — 2ª revisão independente (30/11):** [`docs/analises/2026-11-30-incidente-cota-jogos-segunda-revisao.md`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/analises/2026-11-30-incidente-cota-jogos-segunda-revisao.md) confirmou P2 de reconexão manual corrigida e apontou a corrida polling × quota (`CotaRespostaPollingConcorrenteRevisao.test.jsx`: 1 falha; repasse `docs/prompts/2026-11-30-antigravity-cota-correcao-corrida-polling.md`). Seção 6 abaixo registra a correção.

> **Estado pós-correção P2 de reconexão (30/11 — pronto para 2ª revisão independente; não autoaprovado):** Reconexão manual deixou de furar `Retry-After` em `frontend/src/components/aula-gamificada/useSalaGamificada.js`, com evidências em [`docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-reconexao/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-reconexao/) (preservando [`docs/evidencias/2026-11-30-incidente-cota-jogos/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/)). **Aviso crítico:** esta contenção local **não recupera cota já esgotada em produção**, não altera plano/faturamento nem resolve sozinha a amplificação estrutural `O(N² × R)` de leituras (reservada ao Lote B); restabelecimento em produção depende de renovação diária ou decisão explícita de capacidade e validação posterior. Sem commit, push ou deploy; gate `/api/assistencia-ia` fechado (`habilitado: false`); **IA-03 B3.3b4a** e **Aleatório progressivo** permanecem separados.

> **Histórico anterior da 1ª revisão independente (30/11):** [`docs/analises/2026-11-30-incidente-cota-jogos-revisao.md`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/analises/2026-11-30-incidente-cota-jogos-revisao.md) apontou P2 de bypass de cooldown em `acionarReconexao` (`ReconexaoCotaRevisaoIndependente.test.jsx`: 1 falha) e observou divergência de hash em `frontend/src/hooks/atividades/useEntregas.js` decorrente do lote paralelo IA-03 B3.3b4a P1 (não misturado nem sobrescrito aqui). A correção P2 está na seção 5 abaixo.

---

## 1. Delta do Lote A (Contenção Delimitada — 5 arquivos)

1. [`frontend/src/infraestrutura/aula-gamificada/httpServidor.js`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/aula-gamificada/httpServidor.js):
   - Classificação conservadora (`ehErroCotaFirestore`): reconhece `code === 8` (numérico ou `'8'`) somente quando acompanhado de mensagem/detalhe de quota/`resource_exhausted`, ou códigos canônicos `'resource-exhausted'` / `'firestore/resource-exhausted'` / `'resource_exhausted'` (incluindo `cause` até profundidade 2). Outros erros `500`, `code: 13`, `code: 8` sem classificação de quota e erros públicos já tipados permanecem inalterados.
   - Resposta controlada para cota: HTTP **503**, `error: 'SERVICE_QUOTA_EXCEEDED'`, mensagem clara ao usuário, header **`Retry-After: 60`**, `Cache-Control: private, no-store` e `X-Content-Type-Options: nosniff`, sem stack trace, segredo BYOK ou código real de sala.
   - Diagnóstico interno mínimo (`console.warn`): registra apenas `{ categoria: 'SERVICE_QUOTA_EXCEEDED', operacao }` usando o padrão de definição da rota (ex.: `GET /salas/:codigo/estado`), sem código real da sala, nomes, respostas ou tokens.
2. [`frontend/src/components/aula-gamificada/api.js`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/api.js):
   - Extrai `Retry-After` numérico (`erro.retryAfterSeconds`) e sinaliza `erro.quotaExceeded = true` quando `error === 'SERVICE_QUOTA_EXCEEDED'`, preservando os demais erros HTTP e contrato de ações explícitas.
3. [`frontend/src/components/aula-gamificada/useSalaGamificada.js`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/useSalaGamificada.js):
   - Intervalo padrão de polling aumentado de `2500` para **`5000 ms`** (`INTERVALO_BASE_MS`), preservando `intervaloMs` explícito e o cronômetro visual local (`250 ms`) sem rede.
   - Trata `SERVICE_QUOTA_EXCEEDED` no polling, `enviarComando` e `enviarResposta`: define `conexao = 'indisponivel'`, preserva estado/rodada/fase/recibos (zero logout, zero reinício de sala, zero aceite artificial de resposta) e aplica cooldown de **60 s** (`Retry-After`, teto 300 s) antes da próxima tentativa automática.
   - Suspende polling periódico quando `document.visibilityState === 'hidden'`; ao retornar visível, executa **uma única** consulta se não houver requisição em voo nem cooldown de cota pendente (caso contrário agenda o restante do cooldown).
   - `reconectar()` manual não cria loop nem requisições simultâneas e preserva o estado já carregado. Desmontagem, `<React.StrictMode>` e troca de contexto limpam timers, `AbortController` e listener de `visibilitychange`.
4. **Justificativa da ampliação de apresentação mínima em [`SalaAlunoView.jsx`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/SalaAlunoView.jsx) e [`SalaDocenteView.jsx`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/SalaDocenteView.jsx):**
   - Exigência da spec (`diferenciar quota de falta de internet/sessão encerrada`): ambos os componentes mapeavam estados de conexão por um dicionário/condicional local; sem incluir `conexao === 'indisponivel'`, o aluno veria `Desconectado` (confundindo cota com sessão encerrada) e o docente veria `Conectando...`. A alteração restringiu-se exclusivamente ao rótulo/estilo do selo de conexão.

---

## 2. Diagnóstico Estrutural Quantitativo — Medição Real do `AulaGamificadaService` (Sem Alterá-lo)

Medições obtidas em [`tests/unit/aula_gamificada_medicao_leituras.test.js`](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/aula_gamificada_medicao_leituras.test.js) com `StoreContadorFirestore` contabilizando documentos retornados (`get` = 1 doc; `list` = `max(1, docs.length)` docs), preservando `AulaGamificadaService.js` intacto ([`medicao-leituras-lote-b.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/medicao-leituras-lote-b.log)):

- **Autenticação:** `verifyIdToken` (professor) e cookie HMAC `aluno_session` (estudante) consomem **`0` leituras de Firestore** no handler atual.
- **Autorização do aluno (`autorizarAluno`):** consome **`3` documentos/chamada** (`alunoLogin/.../vinculos/...`, `professores/{uid}/turmas/data`, `participantes/{id}`). Em `POST /entrar`, roda duas vezes (pré-validação + revalidação transacional = `6` docs).
- **Ação explícita `POST /respostas` (qualquer turma/rodada):** consome **`6` documentos** (`3` autorização + `1` sala + `1` conteúdo + `1` idempotência). Não sofre amplificação por lista.
- **Polling `GET /estado` (`projetar`):** sempre executa `get(sala)` (`1`), `get(conteudo)` (`1`), `list(participantes)` (**`N` docs**) e `list(respostas)` (**`N × R` docs**, filtrando a rodada somente em memória depois!).

| Alunos (`N`) | Fase / Rodadas (`R`) | `POST /entrar` (1º aluno) | `GET /estado` Aluno (docs) | `GET /estado` Docente (docs) | Quebra (`authZ` / `sala` / `cont` / `part` / `resp`) no Aluno | Ciclo completo (`1 doc + N alunos`) | Leituras/min a `2,5 s` vs `5,0 s` | Tempo teórico até 50k Spark (`2,5 s` → `5,0 s`) |
|---:|---|---:|---:|---:|---|---:|---:|---:|
| **1** | Ociosa (`R=0`) | 11 | 7 | 4 | `3 / 1 / 1 / 1 / 1` | 11 | 264 → 132 | — |
| **1** | Rodada 1 (`1` resp) | — | 7 | 4 | `3 / 1 / 1 / 1 / 1` | 11 | 264 → 132 | 189,4 min → 378,8 min |
| **1** | Rodada 5 (`5` resp) | — | 11 | 8 | `3 / 1 / 1 / 1 / 5` | 19 | 456 → 228 | 109,7 min → 219,3 min |
| **15** | Ociosa (`R=0`) | 25 | 21 | 18 | `3 / 1 / 1 / 15 / 1` | 333 | 7.992 → 3.996 | — |
| **15** | Rodada 1 (`15` resp) | — | 35 | 32 | `3 / 1 / 1 / 15 / 15` | 557 | 13.368 → 6.684 | 3,74 min → 7,48 min |
| **15** | Rodada 3 (`45` resp) | — | 65 | 62 | `3 / 1 / 1 / 15 / 45` | 1.037 | 24.888 → 12.444 | 2,01 min → 4,02 min |
| **15** | Rodada 5 (`75` resp) | — | 95 | 92 | `3 / 1 / 1 / 15 / 75` | 1.517 | 36.408 → 18.204 | 1,37 min → 2,75 min |
| **30** | Ociosa (`R=0`) | 40 | 36 | 33 | `3 / 1 / 1 / 30 / 1` | 1.113 | 26.712 → 13.356 | — |
| **30** | Rodada 1 (`30` resp) | — | 65 | 62 | `3 / 1 / 1 / 30 / 30` | 2.012 | 48.288 → 24.144 | 1,04 min → 2,07 min |
| **30** | Rodada 3 (`90` resp) | — | 125 | 122 | `3 / 1 / 1 / 30 / 90` | 3.872 | 92.928 → 46.464 | 0,54 min → 1,08 min |
| **30** | Rodada 5 (`150` resp) | — | 185 | 182 | `3 / 1 / 1 / 30 / 150` | 5.732 | 137.568 → 68.784 | **0,36 min → 0,73 min** |
| **60** | Ociosa (`R=0`) | 70 | 66 | 63 | `3 / 1 / 1 / 60 / 1` | 4.023 | 96.552 → 48.276 | — |
| **60** | Rodada 1 (`60` resp) | — | 125 | 122 | `3 / 1 / 1 / 60 / 60` | 7.622 | 182.928 → 91.464 | 0,27 min → 0,55 min |
| **60** | Rodada 3 (`180` resp) | — | 245 | 242 | `3 / 1 / 1 / 60 / 180` | 14.942 | 358.608 → 179.304 | 0,14 min → 0,28 min |
| **60** | Rodada 5 (`300` resp) | — | 365 | 362 | `3 / 1 / 1 / 60 / 300` | 22.262 | 534.288 → 267.144 | **0,09 min → 0,19 min** |

*Conclusão diagnóstica:* alterar `2,5 s → 5,0 s` reduz exatamente pela metade a taxa por minuto, mas com 30–60 alunos por 5 rodadas a releitura integral de `participantes` (`N`) e `respostas` acumuladas (`N × R`) ainda ultrapassa 50.000 leituras em menos de 1 minuto.

---

## 3. Proposta Técnica para o Lote B (Não Implementada Neste Repasse)

Requer spec própria (`AULA_GAMIFICADA_LOTE_B_SPEC.md`) e revisão antes de qualquer escrita de schema:

1. **Projeções materializadas separadas por papel (fim da releitura de `list(participantes)` + `list(respostas)` no `GET /estado`):**
   - Criar dois documentos versionados por `revision` e `schemaVersion` dentro de `aulaGamificadaSalas/{codigo}/projecoes/`:
     - **`publica`** (lida pelo `GET /estado` do aluno): contém cabeçalho da sala, fase, rodada, prazos, `questaoPublica` (sem `segredo`/gabarito enquanto `!revelado`), feedback revelado (somente quando `revelado === true`), resumo agregado de participação (contadores/rankings agregados sem vazar identificadores privados de outros colegas), estados agregados das modalidades (`tabuleiroEstado`, `natacaoEstado`, etc.) e `revision`.
     - **`docente`** (lida exclusivamente pelo `GET /estado` do professor/telão autorizado): inclui, além da projeção pública, `participacao` detalhada (presentes, respondentes, distribuição por alternativa, pendentes de correção aberta) e dados autorizados de gestão/plano. **Nunca compartilhar documento `docente` com rota discente nem colocar projeção docente em cache público/global.**
2. **Estado individual do aluno sem `list(respostas)`:**
   - Para `recibo` da rodada atual, equipe do aluno e validação de representante compartilhado: ler **1 único documento direcionado** `get(participantePath(codigo, participanteId))` (que já é lido por `autorizarAluno`) + **1 único documento direcionado** `get(respostaPath(codigo, sala.rodada, participanteId))` (ou `respostaCompartilhadaId` quando equipe compartilhada) em vez de listar toda a subcoleção `respostas`.
   - Para validação de vínculo em `GET /estado` do aluno: manter obrigatoriamente a checagem de vínculo/matrícula ativa (`vinculos`, `turmas` e `participante` — **nunca remover checagem de matrícula**); eventual redução nas 3 leituras de matrícula (ex.: documento leve de índice de turma ativa ou leitura condicional por `turmaVersion`) deve preservar revogação imediata quando vínculo é revogado ou aluno sai da turma.
3. **Atualização atômica nas mutações preservando rankings acumulados:**
   - Em `entrar`, `responder` e `comandar`: dentro da própria `transaction`, atualizar `projecoes/publica` e `projecoes/docente` a partir do estado e de contadores/placar incremental no participante/equipe, preservando a integridade dos rankings acumulados entre rodadas (incluindo equipes, natação, tabuleiro e correção de questão aberta — onde hoje `todasRespostas` é lida para acumular rankings/acerto).
   - Em ações raras (`corrigir_aberta`, `revelar`, `ranking`, `relatorioSala`, `finalizarAvaliacao`), `list(respostas)` pontual continua aceitável com segurança, porque ocorre 1 vez por rodada (do professor), não em polling de `N` clientes a cada 5 s.
   - **Impacto esperado com Lote B (cálculo analítico sobre o código atual):** `GET /estado` do aluno cairia de `6 + N + N·R` (**185** em 30 alunos R5) para **`~6` documentos constantes `O(1)`** (`3` authZ + `1` `projecoes/publica` + `1` resposta individual da rodada + `1` opcional se não fundido em participante), e `GET /estado` do docente cairia de `4 + N + N·R` (**182**) para **`1–2` docs `O(1)`** — redução > **30×** no ciclo de 30 alunos/R5 e eliminação do fator quadrático `O(N² × R)`.
4. **Limites Firestore, compatibilidade retroativa e cache serverless:**
   - **Limites Firestore:** cada documento de projeção deve respeitar folga confortável abaixo de **1 MiB** (ex.: em turmas grandes acima de ~200 alunos, evitar embutir logs históricos ilimitados/auditorias dentro de `projecoes/*`, mantendo `auditoriaPresencas`/`auditoriaRepresentantes` apenas no documento mestre `sala` ou subcoleção dedicada) e transações limitadas a **500 escritas**.
   - **Compatibilidade com salas existentes:** salas criadas com `schemaVersion: 1` sem subdocumentos `projecoes/*` fazem fallback seguro único para `projetar` legado (com backfill preguiçoso opcional na primeira leitura docente ou mutação), sem exigir migração em massa nem interromper salas em andamento.
   - **Cache em memória:** cache efêmero por instância serverless (curto TTL por `codigo` + `revision` isolado por papel `docente` vs `aluno`) pode ser avaliado apenas como otimização secundária sobre `projecoes/publica`, **jamais** como fonte de autoridade ou solução substituta da projeção materializada.

---

## 4. TDD, Validações Pós-Edição Final e Preservação

Evidências em [`docs/evidencias/2026-11-30-incidente-cota-jogos/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos):
1. **TDD RED ([`red-lote-a.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/red-lote-a.log)):** `aula_gamificada_cota_http.test.js` + `CotaPollingContencao.test.jsx` → **`7 failed | 2 passed (9)`**, `exit 1`.
2. **TDD GREEN ([`green-lote-a.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/green-lote-a.log)):** **`2 passed (2)` arquivos, `9/9` testes, `exit 0`**.
3. **Medição Lote B ([`medicao-leituras-lote-b.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/medicao-leituras-lote-b.log)):** `tests/unit/aula_gamificada_medicao_leituras.test.js` → **`1/1` aprovado (`exit 0`)**.
4. **Focados Aula Gamificada ([`final-focados.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/final-focados.log)):** **`37 passed (37)` arquivos, `142/142` testes, `exit 0`**. **Nenhum teste existente foi alterado.**
5. **ESLint ([`final-lint.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/final-lint.log)):** `--max-warnings=0` nos 5 arquivos alterados → **`0` erros, `0` avisos (`exit 0`)**.
6. **Build ([`final-build.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/final-build.log)):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → **`50/50` páginas estáticas, `exit 0`**.
7. **Suíte completa com `--maxWorkers=2 --passWithNoTests` ([`final-suite-completa.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/final-suite-completa.log)):** **`583 passed | 5 skipped (588)` arquivos, `2721 passed | 11 skipped (2732)` testes, `0` falhas (`209.11s`, `exit 0`)**.
8. **Hashes protegidos ([`final-hashes.log`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos/final-hashes.log)) e `git diff --check`:** **`19/19 OK`** no momento da entrega inicial do Lote A (posteriormente `frontend/src/hooks/atividades/useEntregas.js` foi alterado pelo lote paralelo IA-03 B3.3b4a P1, conforme registrado na 1ª revisão).

---

## 5. Correção P2 — Reconexão Manual Respeita `Retry-After` / Deadline de Cota (30/11/2026)

- **Causa raiz (`docs/analises/2026-11-30-incidente-cota-jogos-revisao.md`):** `acionarReconexao` limpava erro/timer e chamava `executarCiclo({ ignorarCooldown: true })`, permitindo que cliques manuais após resposta rápida disparassem novas consultas antes dos 60 s de `Retry-After`.
- **Alteração aplicada exclusivamente em [`frontend/src/components/aula-gamificada/useSalaGamificada.js`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/useSalaGamificada.js):**
  1. Removido o bypass `{ ignorarCooldown = false }` de `executarCiclo` e limpo `timer = null` no disparo do `setTimeout` em `agendarCiclo`.
  2. Em `acionarReconexao`: ignora chamadas quando desmontado, contexto alterado, requisição `emVoo` ou sala `encerrada`; calcula `restanteCota = Math.max(0, cooldownAteMs - Date.now())` e, se `restanteCota > 0`, **preserva `erro` e `conexao = 'indisponivel'`, não antecipa nem prorroga `cooldownAteMs`** e garante no máximo um timer pendente (`if (!timer && !abaOculta()) agendarCiclo(restanteCota)`), retornando sem consultar a rede.
  3. Quando `restanteCota === 0` (ex.: erro transitório comum sem quota), mantém reconexão manual imediata com proteção `emVoo`. Cooldown registrado por `enviarResposta` ou `enviarComando` também bloqueia `reconectar()` até expirar o prazo.
- **Preservação e nota sobre lote paralelo:** zero testes existentes editados; `frontend/src/hooks/atividades/useEntregas.js` foi mantido intacto no estado do lote paralelo **IA-03 B3.3b4a P1** (não sobrescrito e não reclassificado como parte desta contenção).
- **Evidências TDD e pós-edição final ([`docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-reconexao/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-reconexao)):**
  - **RED reprodução intocável (`red-reproducao.log`):** `ReconexaoCotaRevisaoIndependente.test.jsx` (`1 failed (1)`, `exit 1`).
  - **RED novos testes (`red-correcao-novos.log`):** [`ReconexaoCotaCorrecao.test.jsx`](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/aula-gamificada/ReconexaoCotaCorrecao.test.jsx) (`2 failed | 1 passed (3)`, `exit 1`).
  - **GREEN (`green-correcao.log`):** `ReconexaoCotaRevisaoIndependente.test.jsx` intacto (`1/1`) + `ReconexaoCotaCorrecao.test.jsx` (`3/3`) + `CotaPollingContencao.test.jsx` intacto (`6/6`) → **`3 passed (3)` arquivos, `10/10` testes, `exit 0`**.
  - **Focados Aula Gamificada (`final-focados.log`):** **`39 passed (39)` arquivos, `146/146` testes, `exit 0`**.
  - **ESLint `--max-warnings=0` (`final-lint.log`):** `0` erros, `0` avisos em `useSalaGamificada.js` (`exit 0`).
  - **Build (`final-build.log`):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → **`50/50`, `exit 0`**.
  - **Suíte completa (`final-suite-completa.log`):** `cd frontend && npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` → **`587 passed | 5 skipped (592)` arquivos, `2731 passed | 11 skipped (2742)` testes, `0` falhas (`194.59s`, `exit 0`)**. *(Inclui os 2 arquivos de revisão/correção de IA-03 B3.3b4a P1 e os 5 arquivos/11 testes de emulador Firestore pré-existentes ignorados.)*
  - **Hashes protegidos (`final-hashes.log`) e `git diff --check`:** **`26/26 OK`** e `diff --check` limpo (`exit 0`).
- **Status histórico (superado pela seção 6):** encaminhado para 2ª revisão independente, que confirmou P2 de reconexão corrigida e apontou a corrida polling × quota tratada abaixo.

---

## 6. Correção P2 — Versionamento de Quota Contra Corrida de Polling em Voo (30/11/2026)

- **Causa raiz (`docs/analises/2026-11-30-incidente-cota-jogos-segunda-revisao.md`):** ao concluir uma consulta periódica `GET /estado` iniciada antes de uma falha `503 SERVICE_QUOTA_EXCEEDED` (vinda de `enviarResposta` ou `enviarComando`), `executarCiclo` zerava incondicionalmente `cooldownAteMs = 0`, definia `conexao = 'conectado'`, limpava `erro` e reagia ao intervalo normal de `5 s`; de forma análoga, um erro comum tardio desse polling antigo rebaixava `indisponivel` para `reconectando`, sobrescrevia a mensagem de quota e agendava backoff curto antes do prazo.
- **Alteração aplicada exclusivamente em [`frontend/src/components/aula-gamificada/useSalaGamificada.js`](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/useSalaGamificada.js):**
  1. **Versionamento e prazo monotônico de quota (`versaoCota` + `cooldownAteMs`):** `registrarCota` incrementa `versaoCota`, calcula `novoPrazo = Math.max(prazoAnterior, agora + cooldownMs)`, mantém `conexao = 'indisponivel'` e só reagenda o timer único se `novoPrazo > prazoAnterior || !timer` (cancelando o timer anterior quando o prazo é legitimamente estendido por novo evento de quota, sem duplicar timers).
  2. **Guarda por versão e prazo em `executarCiclo`:** no início do ciclo verifica `restanteCotaInicio > 0` e captura `versaoCotaInicio = versaoCota`. Após `await` (tanto no caminho `try` de HTTP 200 quanto no `catch` de erro comum não-401/403/404 e não-quota), se `versaoCota !== versaoCotaInicio || restanteCotaAtual > 0`, **preserva `conexao = 'indisponivel'` e o `erro` de quota vigente**, não zera `cooldownAteMs` e garante no máximo um timer único para o restante do prazo (ou nova consulta válida após a expiração caso o prazo já tenha vencido enquanto o `GET` obsoleto estava em voo). Somente uma **consulta nova válida** com `versaoCota === versaoCotaInicio` e `restanteCotaAtual === 0` restaura `'conectado'` e limpa `erro`.
  3. **Preservação unificada em `enviarComando`, `enviarResposta` e visibilidade:** ambas as ações explícitas expõem o mesmo tratamento de quota via `registrarCota` e não limpam/sobrescrevem erro de quota ativa/mais recente caso ocorra falha comum concorrente; `aoMudarVisibilidade` e `acionarReconexao` continuam mantendo reconexão manual imediata em erro comum sem quota.
- **Preservação e nota sobre frente paralela:** zero testes existentes editados; `frontend/src/hooks/atividades/useEntregas.js` diverge do baseline histórico inicial do Lote A devido à frente paralela **IA-03 B3.3b4a** (P1 + P2), tendo sido preservado intacto e incluído no manifesto atual de 28 hashes protegidos (sem sobrescrever nem reclassificar neste lote).
- **Evidências TDD e pós-edição final ([`docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-corrida-polling/`](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-corrida-polling)):**
  - **RED reprodução intocável (`red-reproducao.log`):** [`CotaRespostaPollingConcorrenteRevisao.test.jsx`](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/aula-gamificada/CotaRespostaPollingConcorrenteRevisao.test.jsx) (`1 failed (1)`, `expected 3 to be 2`, `exit 1`).
  - **RED novos testes (`red-correcao-novos.log`):** [`CotaPollingCorridaCorrecao.test.jsx`](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/aula-gamificada/CotaPollingCorridaCorrecao.test.jsx) (`5 failed (5)`, `exit 1`).
  - **GREEN direcionados (`green-correcao.log`):** `CotaRespostaPollingConcorrenteRevisao.test.jsx` intacto (`1/1`) + `CotaPollingCorridaCorrecao.test.jsx` (`5/5`) + `ReconexaoCotaRevisaoIndependente.test.jsx` (`1/1`) + `ReconexaoCotaCorrecao.test.jsx` (`3/3`) + `CotaPollingContencao.test.jsx` (`6/6`) + `aula_gamificada_cota_http.test.js` (`3/3`) + `aula_gamificada_medicao_leituras.test.js` (`1/1`) → **`7 passed (7)` arquivos, `20/20` testes, `exit 0`**.
  - **Focados Aula Gamificada (`final-focados.log`):** **`41 passed (41)` arquivos, `152/152` testes, `exit 0`**.
  - **ESLint `--max-warnings=0` (`final-lint.log`):** `0` erros, `0` avisos em `useSalaGamificada.js` (`exit 0`).
  - **Build (`final-build.log`):** `cd frontend && NODE_USE_SYSTEM_CA=1 npm run build` → **`50/50` páginas estáticas, `exit 0`**.
  - **Suíte completa (`final-suite-completa.log`):** `cd frontend && npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` → **`591 passed | 5 skipped (596)` arquivos, `2743 passed | 11 skipped (2754)` testes, `0` falhas (`201.59s`, `exit 0`)**. *(Os 5 arquivos / 11 testes ignorados são exclusivamente os testes pré-existentes de emulador Firestore.)*
  - **Hashes (`final-hashes.log`) e `git diff --check`:** **`28/28 OK`** e `git diff --check` limpo (`exit 0`).
- **Status:** pronto para **3ª revisão independente** do Lote A de contenção (sem autoaprovação). **Não recupera quota já consumida em produção**; Lote B estrutural (sem implementação), renovação/decisão de capacidade em produção, 3ª revisão independente IA-03 B3.3b4a, B3.3b4b, B5, Aleatório progressivo, legado e C permanecem pendentes e separados; gate `/api/assistencia-ia` fechado (`habilitado: false`).
