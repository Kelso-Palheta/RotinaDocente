# Jogos avaliativos urgentes — Conclusão P0 e P1

> Revisão independente de01/12/2026: **não aprovado para publicação**. Seis achados confirmados, incluindo risco de perda de rascunho e atividades avaliativas ausentes. Ver `2026-12-01-jogos-avaliativos-urgente-revisao.md` e repasse de correção/filtros. Resultados de execução abaixo são históricos e não substituem o aceite.

Data: 01/12/2026. Executado sobre o checkout com Lote B local preservado integralmente. **Sem commit/push/deploy, alteração de `firestore.rules`, ativação de billing ou migração em produção.**

## 1. Causas comprovadas e correções (P0)

### P0-A: Quiz padrão vs. Plataforma2D e reinício do jogador ao andar
- **Causas comprovadas (Red → Green):**
  1. `Plataforma2D.jsx` incluía `onDesafio` nas dependências do `useEffect([fase, onDesafio])`. Como `SalaAlunoView.jsx` passa callback inline `onDesafio={() => setPortalRodada(chaveRodada)}`, qualquer tick do relógio ou polling recriava o mundo e reiniciava o jogador para `x = 60` (`74` com raio).
  2. `PrepararSala.jsx` não resetava `plataforma`/`resgate` ao trocar de modalidade em `trocarModalidade`, permitindo herança silenciosa ao voltar para `quiz`.
- **Correções:**
  - `frontend/src/components/revisao-autonoma/Plataforma2D.jsx`: `onDesafioRef` mantém a referência atual sem reiniciar o `useEffect([fase])`; layout dos controles móveis com `flex-wrap` para telas 390px.
  - `frontend/src/components/aula-gamificada/PrepararSala.jsx`: reset de `plataforma`/`resgate` ao trocar para outra modalidade; exibição explícita da experiência ativa (`Perguntas diretas (padrão)` vs `Plataforma 2D (opcional)` vs `Resgate do Rio`) e alerta explícito quando `plataforma` está marcada em sala avaliativa.
- **Teste novo:** `tests/unit/components/aula-gamificada/QuizPlataformaUrgente.test.jsx` (3/3 aprovados).

### P0-B: Heróis — confirmação única, trava de duplo toque, recibo imediato e avanço
- **Causas comprovadas (Red → Green):**
  1. `JogoHerois.jsx` enviava a resposta imediatamente ao clicar na alternativa, sem etapa clara de confirmação, sem trava imediata de duplo toque (`enviandoRef`) e sem limpeza da seleção anterior ao liberar a 2ª tentativa.
  2. `useSalaGamificada.js` aceitava respostas atrasadas de `GET /estado` na mesma rodada que sobrescreviam o `recibo` recém-confirmado pelo `POST /respostas` (regressão para `recibo: null`).
- **Correções:**
  - `frontend/src/components/aula-gamificada/jogos/JogoHerois.jsx` e `SalaAlunoView.jsx`: `confirmarExplicito={true}` no fluxo da sala separa seleção de alternativa do botão `Confirmar resposta` / `Confirmar 2ª tentativa`, com trava síncrona `enviandoRef`, estado imediato `Enviando resposta...`, `requestId` estável em retry e limpeza da seleção anterior na 2ª tentativa.
  - `frontend/src/components/aula-gamificada/useSalaGamificada.js`: `aplicarEstadoBruto` impede que poll atrasado da mesma rodada apague ou regrida um `recibo` já confirmado.
- **Teste novo:** `tests/unit/components/aula-gamificada/HeroisUrgente.test.jsx` (2/2 aprovados) + regressões `HeroisTabuleiroUI.test.jsx` e `HeroisTabuleiroRevisaoIndependente.test.jsx` (14/14 aprovados).

### P0-C: Atividade e notas no Diário (ponta a ponta)
- **Causas comprovadas (Red → Green):**
  1. `RelatorioAvaliacao.jsx` não destacava o percurso guiado `Concluir e enviar ao Diário` com situação real de finalização e sincronização por bimestre/turma.
  2. `usePersistenciaDiario.js` não recarregava o Diário já aberto quando outra aba/tela (`RelatorioAvaliacao`) concluía `sincronizarDiario` no Firestore.
- **Correções:**
  - `frontend/src/components/aula-gamificada/RelatorioAvaliacao.jsx`: bloco guiado `Concluir e enviar ao Diário` com status de finalização, status por bimestre/status no Diário e notificação entre abas (`localStorage` + `BroadcastChannel('rotina_docente_diario')`) apenas após persistência confirmada.
  - `frontend/src/hooks/diario/usePersistenciaDiario.js`: escuta `storage` e `BroadcastChannel` para recarregar da nuvem quando o Diário está em estado `salvo`, preservando rascunhos pendentes/conflitos locais.
- **Testes novos:** `tests/integration/aula_gamificada_diario_urgente.test.js` e `tests/unit/components/aula-gamificada/DiarioSyncUrgente.test.jsx` (3/3 aprovados).

### P0-D: Consumo Firebase / Cota após duas turmas
- **Causa comprovada (Red → Green):**
  - `useSalaGamificada.js` verificava `bruto?.sala?.modoAplicacao !== 'remota'`; no DTO materializado do Lote B, `modoAplicacao` vem no topo (`bruto.modoAplicacao`), fazendo alunos em salas remotas continuarem em polling a cada 5s (12 req/min desnecessárias).
  - Polling ao vivo no cliente estava em 5s para alunos e professor.
- **Correções:**
  - `frontend/src/components/aula-gamificada/useSalaGamificada.js`: normaliza `modoAplicacao` antes de agendar polling (0 polls para aluno remoto) e bloqueia agendamento em `agendarCiclo`.
  - `AcessoAlunoView.jsx` (`intervaloMs: 15000`) e `SalaDocenteView.jsx` (`intervaloMs: 10000`) espaçam o polling ao vivo preservando o contrato padrão do hook.
- **Orçamento medido (`tests/integration/aula_gamificada_custo_fluxo_completo_v2.test.js`, 2 turmas × 30 alunos, 5 rodadas):**
  - `GET estado` aluno: **6 leituras**; `GET estado` docente: **2 leituras**.
  - Polling ao vivo (15s aluno / 10s docente): **732 leituras/min por turma**.
  - Base operacional por turma (criar + 30 entrar + 150 respostas + comandos + relatório + finalizar + portal + Diário): **4.774 leituras / 1.323 escritas**.
  - **2 turmas × 15 min ao vivo:** **31.508 leituras / 2.646 escritas** (cabe na cota gratuita diária Spark de 50k leituras / 20k escritas, sujeito a retries/outros módulos).
  - **2 turmas × 50 min ao vivo:** **82.748 leituras / 2.646 escritas** (**ultrapassa** o limite gratuito de 50k leituras/dia do Spark; em modo **remoto** sem polling de alunos, cai para ~9.548 leituras totais).
- **Testes novos:** `tests/unit/components/aula-gamificada/PollingCotaUrgente.test.jsx` e `tests/integration/aula_gamificada_custo_fluxo_completo_v2.test.js`.

## 2. Prioridade P1 (Relatório na sala e Edição completa)

### P1-E: Resultados dentro da sala docente
- `SalaDocenteView.jsx`: botão `Resultados e relatório (sob demanda)` disponível também em salas abertas (remotas ou ao vivo, exceto telão), sem disparar leituras históricas no polling.
- `RelatorioAvaliacao.jsx`: coluna `Pontos (jogo)` separada da nota acadêmica e detalhamento de acertos (`✓`), erros (`✗`) e pendências de correção (`⏳`).

### P1-F: Edição completa da sala com histórico preservado
- `CicloAtividadesService.js` (`editarSalaCompleta`), `AulaGamificadaService.js` (`editarSala`), `httpServidor.js` (`POST /salas/:codigo/editar`), `api.js` (`editarSala`) e `EditarSalaModal.jsx` + botão `Editar sala` em `SalaDocenteView.jsx`:
  - Antes de início/respostas/publicação: edição segura `in_place` com validação server-side e atualização de projeções.
  - Após início/respostas: metadados/prazo seguros atualizados com trilha `historicoEdicoes`; alterações estruturais exigem `confirmarNovaVersao: true` e criam nova aplicação vinculada (`origemCodigo`), arquivando a origem e preservando 100% das respostas, recibos e notas originais.
- **Testes novos:** `tests/integration/aula_gamificada_edicao_sala_urgente.test.js` e `tests/unit/components/aula-gamificada/RelatorioEEdicaoP1Urgente.test.jsx` (3/3 aprovados).

## 3. Verificações finais e estado dos arquivos protegidos

- **Suíte completa (`npm test -- --maxWorkers=2`):** **619 arquivos aprovados / 6 ignorados (emulador)**, **3.019 testes aprovados / 14 ignorados**, 0 falhas (`docs/evidencias/2026-12-01-jogos-avaliativos-urgente/suite-final.log`). *(Obs.: a correção final de import em `CicloAtividadesService.js` para o build foi revalidada com `aula_gamificada_edicao_sala_urgente.test.js` 2/2 e `npm run build` após o término da suíte).*
- **Build Next.js (`npm run build`):** aprovado, exit 0 (`docs/evidencias/2026-12-01-jogos-avaliativos-urgente/build-final.log`).
- **ESLint:** 0 erros nos arquivos alterados/criados (apenas 2 warnings pré-existentes em `PrepararSala.jsx:168` e `JogoHerois.jsx:213`).
- **`git diff --check`:** sem erros de espaço em branco.
- **Hashes preservados (`baseline-hashes.txt`):** `firestore.rules`, `EstadoLeituraService.js`, `estadoLeitura.js`, `sala.js`, `avaliacao.js`, `FirestoreStore.js` e `runtimeServidor.js` intactos (`OK`); apenas `AulaGamificadaService.js`, `CicloAtividadesService.js` e `httpServidor.js` alterados intencionalmente para P1-F (`editarSala`).
- **Pendentes:** homologação em navegador real autenticado (390px e rede lenta) contra emulador/ambiente de homologação e publicação após revisão independente.

---

## 4. Repasse de revisão P2: Ajustes Jogos/Filtros (J1–J5) e Consumo por Usuário (C1–C3)

Executado sobre a árvore local preservando Lote B, P0/P1 e `firestore.rules`.

### 4.1 Correções Jogos e Filtros (J1–J5)
- **J1 (`src/aplicacao/aula-gamificada/CicloAtividadesService.js`):** ao criar `nova_versao`, remove `colunaPorTurma` herdada da origem em `avaliacao` (e exige novo `idempotencyKey`), garantindo que a nova aplicação nunca aponte para `atvId` da sala arquivada (`ag_<novoCodigo>_<turmaId>`).
- **J2 (`frontend/src/components/aula-gamificada/EditarSalaModal.jsx`):** adicionados os campos obrigatórios de `avaliacao` (`Bimestre`, `Ano letivo`, `Valor máximo`, `Critério Heróis` e `Critério coletivo`) quando `finalidade === 'avaliativa'`, permitindo converter revisão em avaliativa ou editar avaliação sem erro 422.
- **J3 (`src/aplicacao/aula-gamificada/EstadoLeituraService.js`):** transição `ao_vivo → remota` limpa `versaoLeitura` e remove `projecoes/*` na mesma transação; transição `remota → ao_vivo` antes do início (`fase === 'espera'`) reconstrói as projeções iniciais de forma atômica.
- **J4 (`frontend/src/components/revisao-autonoma/RevisaoAutonoma.jsx`):** o handler `focus` preserva e revalida `anoEscolar` e `busca`, e aplica `anoEscolar` considerando `chaveOrigem` sem tornar os inputs não controlados.
- **J5 (`frontend/src/components/aula-gamificada/EditarSalaModal.jsx`):** permite desmarcar questões já selecionadas mesmo quando marcadas como incompatíveis ou não revisadas, bloqueando apenas novas inclusões incompatíveis.

### 4.2 Correções Consumo por Usuário (C1–C3), UI e Dashboard
- **C1 (`src/infraestrutura/consumo/contextoServidor.js`, `AulaGamificadaService.js`, `RevisaoAutonomaService.js`):**
  - Após `autorizarAluno` / `autorizar`, `atualizarResponsavelConsumo(professorId)` propaga `responsavelUid` dentro do store `AsyncLocalStorage` da requisição para que leituras/escritas do aluno contem na cota do professor responsável.
  - Em `minhasAvaliacoes` e `catalogo`, cada consulta por vínculo roda sob `executarComContextoConsumo({ ...obterContextoConsumo(), responsavelUid: v.professorUid }, ...)`.
- **C2 (`src/infraestrutura/consumo/GoogleConsumoGateway.js`):** validação estrita de datas de calendário reais (rejeita `2026-99-99`, `2026-02-30`, intervalo invertido e janelas `> 7 dias`, inclusive quando apenas `dataInicio` ou `dataFim` é informado, como `{ dataInicio: '2020-01-01' }`), convertendo limites para fronteiras exatas de `America/Los_Angeles` via `janelaCota`.
- **C3 (`src/aplicacao/consumo/ConsumoService.js`, `frontend/src/components/consumo/PainelConsumo.jsx`, `frontend/src/components/Dashboard.js`):**
  - `ConsumoService` mantém `porModulo` global intacto e devolve os filtros em `consultaFiltrada`.
  - `PainelConsumo.jsx` exibe alerta quando `eventosDescartados > 0` (mesmo com `falhasEnvio === 0`), expõe filtros de período (`dataInicio`, `dataFim`) e todos os módulos de `MODULOS_CONSUMO`.
  - `Dashboard.js` (`BotaoConsumoAdmin`): estado indexado por `{ uid, ok }` para evitar vazamento visual em troca de conta sem chamar `setState` síncrono em `useEffect`.

### 4.3 Inventário nominal de cobertura de telemetria e atribuição
- **Cobertos com telemetria/atribuição explícita:**
  - Cliente Firestore: `src/infraestrutura/consumo/firestoreCliente.js` (usado por `calendario/page.js`, `adaptacoes/page.js`, `redacao/desempenho/page.js`, `redacao/aluno/[id]/page.js`, `CalendarioRepository.js`, `HorarioRepository.js`, `api/integracao/simulado/route.js`).
  - Servidor Jogos / Revisão Autônoma: `src/infraestrutura/aula-gamificada/httpServidor.js` (`AulaGamificadaService.js`) e `src/infraestrutura/revisao-autonoma/httpServidor.js` (`RevisaoAutonomaService.js`) via `executarComContextoConsumo` + `atualizarResponsavelConsumo`.
  - Rotas de API / IA instrumentadas: `src/app/api/adaptacoes/imagem/route.js` (`fetchComConsumoIA`), `src/app/api/publicar-notas/route.js` (`registrarEventoServidor`), além dos provedores centrais `src/lib/ai-provider-central.js`, `src/lib/redacao/ai-provider.js` e `src/lib/firebase-admin.js`.
- **Sem contexto próprio / fora de atribuição por usuário (cai em `sistema` quando usa helper global, ou não contabilizado na telemetria interna):**
  - `src/app/api/adaptacoes/extrair-documento/route.js`, `gerar/route.js`, `imagem-fallback/route.js`, `verificar-imagem/route.js`;
  - `src/app/api/agentes/route.js`, `ai/test/route.js`, `assistencia-ia/route.js`, `maritaca/route.js`;
  - `src/app/api/apresentacoes/gerar/route.js`, `narrar/route.js`;
  - `src/app/api/corrigir/route.js`, `extrair/route.js`, `calendario/importar/route.js`, `recursos-visuais/route.js`;
  - `src/app/api/aluno/*`, `src/app/api/alunos/acessos/route.js`, `src/app/api/revisao/[...partes]/route.js`.
- **Limites da cobertura:** os testes usam repositórios em memória e mocks de `fetch`/Auth em Node/jsdom; não substituem homologação em navegador real autenticado nem medição direta contra a API Google Cloud Monitoring em produção.

### 4.4 Evidências de reprodução e testes novos (P2)
- `node docs/evidencias/2026-12-01-revisao-consumo-filtros/reproduzir-edicao-v2.mjs` (J1, J3);
- `node docs/evidencias/2026-12-01-revisao-consumo-filtros/reproduzir-consumo-uid.mjs` (C1, C2);
- `tests/integration/aula_gamificada_ajustes_j1_j5.test.js` (J1, J3 — 2/2 aprovados);
- `tests/unit/components/aula-gamificada/EditarSalaEConsumoAjustes.test.jsx` (J2, J5, C3 UI — 2/2 aprovados);
- `tests/unit/consumo_usuario_c1_c3.test.js` (C1, C2 — 2/2 aprovados);
- `tests/unit/components/ConsumoPorUsuario.test.jsx` (1/1 aprovado) e `tests/unit/components/aula-gamificada/FiltrosJogosUrgente.test.jsx` (3/3 aprovados).

---

## 5. Repasse da segunda revisão (R2-J3, R2-C1, R2-C2) — 01/12/2026

Executado sobre a árvore local sem alterar testes existentes, reproduções anteriores, `firestore.rules`, dependências, IAM, billing ou dados reais. **Lotes seguem não publicados e pendentes de revisão independente e homologação autenticada.**

### 5.1 Correções executadas
- **R2-J3 (`EstadoLeituraService.js`, `CicloAtividadesService.js`):**
  - Removidas as chamadas diretas `native.set/delete` na preparação de sala remota em `EstadoLeituraService.transaction`; a limpeza de `versaoLeitura` (raiz e espelho docente quando em buffer) e a exclusão de `projecoes/{agregados,publica,docente}` passaram a operar sobre `tx` no mesmo buffer `escritas`, garantindo que todas as leituras de todas as salas ocorram antes de qualquer escrita nativa e evitando que o flush final restaure `versaoLeitura`.
  - `CicloAtividadesService.editarSalaCompleta` remove `versaoLeitura` em transições `in_place` para `remota` (e `rodadasAbertas` ao retornar para `ao_vivo`) bem como na origem remota arquivada em `nova_versao`, mantendo documento e DTO consistentes.
- **R2-C1 (`contextoServidor.js`, `firestoreAdmin.js`, `RevisaoAutonomaService.js`, `AulaGamificadaService.js`, `CicloAtividadesService.js`, `EstadoLeituraService.js`):**
  - Adicionados subescopos imutáveis `executarComResponsavelConsumo` e `executarSemResponsavelAluno` baseados em `als.run`, eliminando mutação compartilhada entre operações de múltiplos professores e garantindo que pré-autorizações de aluno rodem com `responsavelUid: null`.
  - `atualizarResponsavelConsumo` mantém no máximo uma atribuição inicial quando neutro ou cria novo escopo `als.enterWith`, impedindo que callbacks já criados sob `prof_A` observem `prof_B`.
  - `RevisaoAutonomaService` (`autorizar`, `catalogo`, `lerSessao`, `criarSessao`, `alterar`, `historico`), `AulaGamificadaService` (`autorizarAluno`, `entrar`, `responder`, `relatorioSala`, `minhasAvaliacoes`), `CicloAtividadesService` (`entrarRemoto`, `avancarRemoto`, `atividadesAluno`) e `EstadoLeituraService` (`preparar`, `estado`, `transaction`) atribuem leituras e escritas pós-autorização ao professor autorizado em subescopos isolados.
  - `firestoreAdmin.js` captura o contexto `obterContextoConsumo()` no enfileiramento de escritas em transações/lotes para emitir `atorUid`, `tipoAtor`, `responsavelUid` e `origem` corretos no commit final, sem expor `loginKey` ou caminhos Firestore nos logs.
- **R2-C2 (`GoogleConsumoGateway.js`):**
  - Validação de período passou a contar dias inclusivos (`intervaloDias(dataInicio, dataFim) + 1`): aceita até 7 dias (`01/11–07/11`) e rejeita 8 dias (`01/11–08/11`) com HTTP 422 antes do `fetcher`, preservando datas reais, extremos isolados, transições DST de 23h/25h e totais Monitoring intactos.

### 5.2 Evidências, indisponibilidades e pendências
- Reproduções preservadas em `docs/evidencias/2026-12-01-ajustes-segunda-revisao/`:
  - `reproduzir-j3-ordem-native.jsonl`: `apos_transicao_remota` sem `versaoLeituraPersistida` e `agregadosExistem: false`; `nova_versao_remota_para_ao_vivo` com `sucesso: true`.
  - `reproduzir-consumo-v2.jsonl`: `vinculos/prof_B` e `turmas` com `responsavel: null`; `questoes` de `prof_A`/`prof_B` nos respectivos responsáveis; callback tardio de `prof_A` preservado; `01/11–08/11` e extremo `2020-01-01` rejeitados com 422; `dia_DST` aceito (25h).
- Novos testes adicionados: `tests/integration/aula_gamificada_j3_transacao_ordem.test.js` (3/3), `tests/integration/aula_gamificada_j3_emulador.test.js` (`skipIf(!local)`), `tests/integration/consumo_r2_c1_c2.test.js` (3/3).
- Validação final após a última edição em `src/`:
  - `npm test -- --maxWorkers=2`: **632 arquivos aprovados | 7 ignorados (emulador)**, **3.045 testes aprovados | 15 ignorados**, 0 falhas (`docs/evidencias/2026-12-01-ajustes-segunda-revisao/suite-r2.log`).
  - `npm run build`: aprovado, exit 0 (`docs/evidencias/2026-12-01-ajustes-segunda-revisao/build-r2.log`).
  - ESLint (`docs/evidencias/2026-12-01-ajustes-segunda-revisao/lint-r2.log`) e `git diff --check`: 0 erros.
  - Hashes SHA-256 registrados em `docs/evidencias/2026-12-01-ajustes-segunda-revisao/hashes-r2.txt`.
- **Indisponibilidade registrada:** Java Runtime não está disponível nesta máquina (`/usr/bin/java` sem JVM); por isso o emulador Firestore local não pôde ser iniciado e os testes `*_emulador.test.js` (incluindo `aula_gamificada_j3_emulador.test.js`) permaneceram **ignorados** e não contam como aprovados.
- **Pendentes:** revisão independente pós-ajustes R2, execução em emulador Firestore com Java disponível e homologação em navegador real autenticado em viewport 390px e rede lenta antes de qualquer publicação.

---

## 6. Ajuste da terceira revisão (R3-C1 — gravações diferidas) — 01/12/2026

Executado sobre a árvore local preservando R2-J3, R2-C2, J1–J5, C3, Lote B, `frontend/firestore.rules` e todos os testes existentes. **Não publicado e aguardando revisão independente, emulador e homologação autenticada.**

### 6.1 Correção executada (`EstadoLeituraService.js`)
- `EstadoLeituraService.transaction` passa a capturar `contexto: obterContextoConsumo()` em cada entrada do mapa `escritas` (`tx.set`, `tx.create`, `tx.delete`), sem incluir nenhum metadado de observabilidade nos objetos `dados` gravados no banco.
- O processamento das salas afetadas no mesmo buffer usa apenas `responsaveisCodigo` coletados das entradas já autorizadas do respectivo `codigo` (sem inferir `professorId` de documento, caminho ou corpo quando a operação for neutra), mantendo todas as leituras antes de qualquer escrita nativa (R2-J3).
- No flush final sobre `native`, cada chamada `native.set/create/delete` executa dentro de `executarComContextoConsumo(e.contexto, ...)` (com suporte a sobrescrita de buffer, `create`/`delete`, multi-sala, retry no commit vencedor e ausência de emissão em aborto), garantindo que `firestoreAdmin.js` capture o responsável validado ao enfileirar as escritas transacionais.

### 6.2 Evidências, verificações e pendências
- Provas preservadas em `docs/evidencias/2026-12-01-ajustes-terceira-revisao/`:
  - `reproduzir-escritas-contexto.jsonl`: `entrar` (5 gravações) e `respostas` (6 gravações) em sala ao vivo com 100% atribuídas a `prof_A` e `atorUid` opaco; pré-autorização permanece sob responsável `null`.
  - `reproduzir-consumo-buffer.jsonl`: `entrar` remoto (1 gravação `prof_A`), `respostas` remoto (2 gravações `prof_A`) e `telemetria_agregada` sem gravações órfãs do aluno (`gravacoes: 3` sob `prof_A`).
  - `reproduzir-j3-ordem-native.jsonl` e `reproduzir-consumo-v2.jsonl`: R2-J3, R2-C1 e R2-C2 preservados sem regressões.
  - `reproducoes-ui-r3.log` (2/2) e `editor-http-r3.log` (1/1): reproduções preservadas de filtros/editor aprovadas.
- Novo teste oficial: `tests/integration/consumo_r3_c1_gravacoes_diferidas.test.js` (4/4 aprovados).
- Dirigidos R3 (`dirigidos-r3.log`): 12 arquivos aprovados / 1 ignorado (`aula_gamificada_j3_emulador.test.js`), 39 testes aprovados / 1 ignorado.
- Suíte completa (`npm test -- --maxWorkers=2`, `suite-r3.log`): **633 arquivos aprovados | 7 ignorados**, **3.049 testes aprovados | 15 ignorados**, 0 falhas.
- Build Next.js (`build-r3.log`): aprovado, exit 0. ESLint (`lint-r3.log`) e `git diff --check`: 0 erros.
- Integridade (`hashes-r3.txt` vs `manifesto-fontes-tests.json` da terceira revisão): apenas `frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js` alterado entre os arquivos rastreados do manifesto; `frontend/firestore.rules` e testes antigos intactos.
- **Indisponibilidade e pendências:** Java Runtime indisponível neste ambiente (`/usr/bin/java` sem JVM); os 7 arquivos `*_emulador.test.js` (15 testes) permaneceram **ignorados** e não contam como aprovados. Homologação em navegador real autenticado (390px e rede lenta) e revisão independente permanecem pendentes antes da publicação.
