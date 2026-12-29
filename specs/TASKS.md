# 📋 Backlog e Esteira Operacional (TASKS)

## Decisão de prioridade — 28/12/2026
- [x] Auditoria do percurso anual: criar/editar/salvar/reabrir comprovado em anual sintético no site; 170 testes existentes aprovados. Achados e limites em `docs/analises/2026-12-28-planejamento-anual/README.md`.
- [x] Correções anuais AN-01..05 implementadas com testes novos: fidelidade DOCX, repetição após falha ao abrir, confirmação/restauração de estrutura e estado de edição/avisos. Sem migração de dados. Especificação: `PLANEJAMENTO_ANUAL_CORRECOES_SPEC.md`.
- [x] Dois caminhos de IA anual implementados separadamente: organizar currículo fornecido e propor anual por disciplina/série/objetivos. Ambos produzem rascunho revisável, sem salvar automaticamente ou inventar validação oficial.
- [x] Validações locais: 3.628 testes aprovados, 31 ignorados e zero falhas na suíte completa; build aprovado; lint sem erros (29 avisos existentes).
- [x] Primeira publicação e percurso manual completo com dados sintéticos; leitura real de TXT/PDF/DOCX e proteções de estrutura/edição confirmadas.
- [x] Ajuste Gemini 3 publicado (`84f127f`, produção Ready); conexão com o cofre validada, sem alterar chave/modelo.
- [ ] Concluir geração real dos dois modos de IA: modelo Gemini 3.6 retorna HTTP 503, inclusive pela interface compatível. Material preservado. Teste pessoal do professor nos três caminhos também segue pendente; guia em `docs/guias/2026-12-28-planejamento-anual-teste-real.md` e evidências em `docs/analises/2026-12-28-planejamento-anual/correcoes/README.md`.
- [x] Auditoria inicial do quadro concluída; diagnóstico em `docs/analises/2026-12-28-quadro-pedagogico/architecture.md`.
- [ ] **PENDENTE / ADIADO — Quadro Branco Infinito Pedagógico:** expansão de bibliotecas, estilos, composição/edição com IA e verificação de fontes. Retomar após consolidar o núcleo de planejamentos e a integração inicial com uma ferramenta. O quadro manual existente permanece disponível; nenhuma implementação dessa expansão foi iniciada.
- [x] Proposta de organização dos planejamentos preparada em `docs/plans/2026-12-28-planejamento-como-nucleo.md`.
- [ ] **PRIORIDADE ATUAL — Consolidar Planejamento como núcleo:** primeiro verificar e melhorar o ciclo anual → recorte → plano de aula → salvar/reabrir/imprimir; depois implementar integração uniforme por “Criar a partir deste plano”, começando por atividade regular. Escopo funcional e testes de aceite deverão ser aprovados antes de alterar implementação.

## 🚀 Entregas Concluídas
- [x] **TASK-01:** Implementação do módulo Diário Pedagógico com publicação de notas.
- [x] **TASK-02:** Implementação do Corretor de Redações ENEM com IA.
- [x] **TASK-03:** Implementação do Calendário Pedagógico com Grade Semanal e Importação Inteligente.
- [x] **TASK-04:** Criação da Landing Page de Vendas oficial inspirada em `simuladoapp.com.br`.
- [x] **TASK-05:** Redesign Global de todas as telas internas unificando a identidade visual.
- [x] **TASK-06:** Setup do framework de governança Spec-Driven Development (`specs/`, `tests/`, `.devcontainer/`).
- [x] **TASK-07:** Implementação do Remanejamento em Cascata (Smart Shift), status interativos, visão semanal e exportação PDF no Calendário Pedagógico.
- [x] **TASK-08:** Gestão de Feriados e Recessos Escolares com importação de feriados nacionais e Smart Shift automático.
- [x] **TASK-09:** Redesign Global e Polimento do Portal do Aluno (`/aluno`, `/aluno/notas`, `/aluno/atividade`) com emissão de Boletim Escolar em PDF.
- [x] **TASK-10:** Exportação da Caderneta Escolar Oficial em PDF (Paisagem A4 com assinaturas) e Planilha Excel/CSV no Diário Pedagógico.
- [x] **TASK-11:** Hub de Agentes Pedagógicos MVP — 2 agentes conversacionais (Ensino Médio e Fundamental II) com chat persistente, API segura e design glassmorphism.
- [x] **TASK-12:** Dashboard Analytics Pedagógico (`/analytics`) — Métricas de rendimento (média geral, aprovação, radar de risco), gráficos Recharts (evolução bimestral, faixas de notas, comparativo multiturmas) e filtros interativos.
- [x] **TASK-13:** Calendário Pedagógico Flexível — Auto-Agendamento em 1 clique com data de partida selecionável (RN-19), Decisão Pedagógica interativa ao mudar status (Smart Shift vs Pular Tópico - RN-20), Edição/Exclusão manual de tópicos e Barra de Progresso Curricular.
- [x] **TASK-14:** Exportação de Relatórios Executivos Consolidados em PDF no Dashboard Analytics Pedagógico (`/analytics`) para a Coordenação e Direção Escolar.
- [x] **TASK-15:** Conexão de Inteligência Artificial & BYOK (Bring Your Own Key) — Integração de chaves pessoais dos professores (Google Gemini, OpenAI, Anthropic, Maritaca AI e OpenRouter), persistência híbrida Firestore/LocalStorage, bloqueio sem chave (sem fallback central), botão/modal de conexão no Dashboard e teste de latência em tempo real.

---

## 🎯 Próximas Entregas (Backlog)
- [x] **TASK-16:** Otimização do pipeline de OCR para PDFs manuscritos escaneados em lote.
- [x] **TASK-17:** Banco de Questões Adaptadas Individuais e Montador de Provas Ajustáveis com Vinculação PEI (RN-42).
- [x] **TASK-18:** Sincronização Meu Horário Escolar ↔ Calendário Pedagógico (RN-51).
- [x] **TASK-19:** Evolução Longitudinal e Diagnóstico de Competências ENEM (RN-52).
- [x] **TASK-20:** Leitor Imersivo Acessível com TTS e Limpeza Fonética no Portal do Aluno (RN-53).
- [x] **TASK-21:** Chamada Rápida e Controle de Infrequência Escolar - LDB Art. 24 (RN-54).
- [x] **TASK-22:** Telemetria Local de Consumo de IA e Estimativa de Tokens (RN-55).

---

## 🎯 Próximas Entregas (Backlog)
- [x] **TASK-23:** Tela Visual da Aba de Frequência Escolar & Chamada no Diário Pedagógico com Alerta LDB (RN-54 & RN-56 / UT-30).
- [x] **TASK-24:** Ficha Individual do Aluno 360º para Reunião de Pais e Conselho de Classe em PDF (RN-57 / UT-31).
- [x] **TASK-25:** Diário de Bordo e Registro Rápido de Ocorrências Pedagógicas da Turma (RN-58 / UT-32).
- [x] **TASK-26:** Publicação Online de Atividades Adaptadas no Portal do Aluno com Leitor Imersivo Acessível TTS e Dicas DUA (RN-59 / UT-33).
- [x] **TASK-27:** Importação Direta de Atividades Cadastradas da Turma no Gerador Adaptado DUA (RN-60 / UT-34).
- [x] **TASK-28:** Filtro Inclusivo de Estudantes com CID/Necessidades no Modal do Diário (RN-61 / UT-35).
- [x] **TASK-29:** Sigilo de Dados Médicos (LGPD/LBI) — Ocultação de CID no Portal e Toggle em Relatórios para Família vs Conselho (RN-62 / UT-36).







### RN-69 — Correções do Gerador (24/10/2026)
- [x] Acesso/entrega/Portal protegidos, dados mínimos, sessão privada e links por vínculo.
- [x] Editor confirmado, prazo preservado, escala/gabarito/imagens e recuperação de extração.
- [x] Persistência compartilhada com Diário, contexto, correção/sincronização explícitas, avisos de similaridade sem punição e arquivamento preservando feedback.
- [x] Suíte 690/690, emulador 5/5, build e lint verificados. Guia e evidências registrados.
- [ ] Publicar aplicativo e regras Firestore juntos quando solicitado; nenhum deploy ou commit/push executado nesta etapa.

## 27/10/2026 — RN-73 Redação Corrigida
- [x] Contratos de notas completas, parciais e anulação; rubrica interna rastreável, BYOK escolhido.
- [x] ID próprio por redação, versões, gravação transacional/idempotente, rascunhos privados e repetição de salvamento sem IA.
- [x] Remoção de migração/exclusão lateral; associação legada revisável com backup; arquivo reversível e vínculos preservados.
- [x] Autorização discente vigente e projeção; histórico publicado no Portal e falha explícita por seção de redações.
- [x] Correção/revisão manual, publicação confirmada, filtros/métricas/evolução e relatórios coerentes.
- [x] PDF misto por página, referência visual consistente e extração sem descarte da imagem.
- [x] Suíte completa: 805 testes em 167 arquivos, sem alterar testes preexistentes.
- [ ] Publicação desta versão (commit/push/deploy ainda não realizados nesta tarefa).
- [ ] Homologação pedagógica integral da cartilha 2026: download oficial indisponível durante conferência; sem alegação de certificação oficial.

## 27/10/2026 — RN-74 Meu Horário Escolar
- [x] Retirar interface/acionamento do Gerador Mágico, sem substituto.
- [x] Confirmar cadastro manual, importação e configuração preservados.
- [x] 806 testes/168 arquivos aprovados; build e lint do escopo aprovados.
- [ ] Demais propostas da auditoria aguardam autorização para implementação.

## 27/10/2026 — RN-75 Portal do Aluno (P1)
- [x] Especificar RN-75, contrato de `falhas` por seção e UT-44..UT-49 antes da implementação.
- [x] Domínio: interpretação de data de entrega e normalização de tipo objetivo.
- [x] Portal: comprovante, devolutiva de múltipla escolha, nota não lançada e instrução de acesso.
- [x] Boletim: falhas por seção com nova tentativa, preservando dados já lidos.
- [x] Suíte completa: 828 testes/174 arquivos (806 preservados + 22 novos); build exit 0; lint sem novos problemas; nenhum teste preexistente alterado.
- [ ] Homologação visual em celular/computador e leitor de tela continuam pendentes.

## 27/10/2026 — RN-76 Meu Horário Escolar (P0)
- [x] Especificar RN-76 e UT-50..UT-55 antes da implementação.
- [x] Cache local por conta; chave base apenas como índice sem aulas para conta autenticada.
- [x] `salvarGrade`/`carregarGrade` informam `persistencia` (`nuvem`, `local`, `pendente`, `falha`) sem esconder erro.
- [x] Estado inicial sem grade de demonstração e `somenteReal` estrito preservado para Calendário e Diário.
- [x] Rascunho legado detectado e migrado só com confirmação explícita; descarte sem apagar a conta.
- [x] Interface com rótulo de sincronização, nova tentativa e bloqueio de edição ao trocar de conta.
- [x] Suíte completa: 851 testes/177 arquivos (828 preservados + 23 novos); build exit 0; lint sem problemas.
- [ ] Homologação visual em celular/computador e leitor de tela continuam pendentes.
- [ ] Fila transacional/revisão de salvamento (P1 da auditoria) permanece proposta.
\n
## 27/10/2026 — Analytics e correções de preservação
- [x] RN-79: fonte autenticada, dataset comum, critérios, cobertura, filtros e visões semestrais/anuais.
- [x] RN-79: radar/pendências, acesso contextual ao Diário, prévia e PDF integral paginado.
- [x] RN-80: resultados atrasados por conta, rascunho pendente, preservação do legado e conflito revisável.
- [x] RN-80: Portal conserva seções válidas, sinaliza tokens e ignora pedidos antigos; avisos legados visíveis.
- [x] Verificação final: 902 testes/198 arquivos, lint sem alertas e build de produção aprovados. Publicação autorizada após validação.

## 27/10/2026 — Recuperação semestral (RN-81)
- [x] Terceira revisão de `67c6a1b`: concorrência/reservas corrigidas e 1.002 testes/build aprovados; corrigir liberação prematura de parcela de conjunto incompleto. Reproduções `recuperacao_rascunho_entrega.test.js` e `recuperacao_montagem_liberacao.test.js`; relatório/prompt de 28/10 em `docs/analises/2026-10-28-terceira-revisao-recuperacao-semestral.md`. Publicação retida para nova revisão independente.
- [x] Segunda revisão de `51abb4f` (28/10): corrigir quatro reproduções em `recuperacao_concorrencia_revisao.test.js`; relatório e prompt em `docs/analises/2026-10-28-segunda-revisao-recuperacao-semestral.md`. Os 984 testes recebidos, lint e build passam; publicação continua retida pelas falhas adicionais.
- [x] Corrigir os quatro P1 da segunda revisão: criação/edição de parcela em `runTransaction` com orçamento/versão autoritativos, congelamento `congelado` compartilhado com a transação de entrega, recusa de destinatários/contexto após entrega e cancelamento idempotente que só remove reservas do próprio conjunto.
- [x] Novos testes concorrentes sem alterar os existentes: `recuperacao_congelamento_ordem.test.js` (4), `recuperacao_locks_contexto.test.js` (6) e `recuperacao_congelamento_entrega.test.js` (4); os quatro `REV2-R81-01..04` passam sem edição.
- [x] Corrigir achados de `docs/analises/2026-10-27-revisao-recuperacao-semestral.md`: ano derivado/legado, snapshot integral da prévia, concorrência por locks e versão, composição congelada após entregas, histórico cumulativo, validação de destinatários/escala, abertura da correção e estado limpo na troca de conta.
- [x] Integrar atividade adaptada como parcela do conjunto (conjunto/semestre/ano/pontos) e usar rótulo de semestre no Portal, nas devolutivas e no PDF.
- [x] Novos testes sem alterar os existentes: `recuperacao_semestral_correcoes.test.js` (7), `recuperacao_adaptada_periodo.test.js` (5) e `recuperacao_conjuntos_seguros.test.js` (5). Os 7 testes da revisão passam sem edição.
- [x] Revisão técnica independente de `75f5dd6`: bloqueios reproduzidos corrigidos, 1.018 testes/219 arquivos, lint e build aprovados. Relatório final de 28/10 registrado; homologação real permanece separada.
- [x] Confirmar regra: uma ou várias atividades, soma total de 0 a 10; sem média automática.
- [x] Especificar isolamento, lançamento revisável em rec1/rec2 e preservação da fórmula 25/25/50.
- [x] Preparar plano e prompt delimitado para DeepSeek/OpenCode em `docs/plans/2026-10-27-recuperacao-semestral.md`.
- [x] Implementar domínio, criação/entrega/correção, lançamento versionado e backup com testes novos; cobertura parcial de R81-01..08.
- [ ] Homologar visualmente 390/1440 px, teclado/foco/leitor de tela e exportação real de PDF individual.
- [x] Publicação do código no Git: `75f5dd6` já estava em `origin/master` ao iniciar a revisão final. Deploy e homologação funcional ainda não confirmados; não marcar todos os aceites como concluídos.
- Evidência de 27/10/2026 (correções): **984 testes em 211 arquivos** aprovados; lint dos arquivos alterados sem erros (permanecem 2 avisos preexistentes de `<img>` em `AtividadeForm.jsx`); build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. Nenhuma fonte Google ou configuração de build foi alterada. Riscos residuais: locks legados sem atomicidade total, composição em `firebase-atividades` por re-leitura de versão (sem `runTransaction` por limitação do mock existente) e entregas antigas sem contexto tratadas como legado.
- Evidência de 28/10/2026 (segunda revisão): **1002 testes em 215 arquivos** aprovados; lint dos arquivos alterados com exit 0; build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. O caminho de recuperação agora usa `runTransaction`; o caminho regular permanece em lote. Riscos residuais: entregas anteriores ao marcador `congelado` dependem da consulta legada durante a janela de implantação; concorrência em Firestore real, homologação visual/teclado/leitor de tela, PDF real e publicação no Portal continuam pendentes. Nada foi publicado.
- Evidência de 28/10/2026 (terceira revisão): **1018 testes em 219 arquivos** aprovados; lint do escopo de produção sem erros; build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. Parcelas permanecem em `rascunho` até o conjunto fechar exatamente 10; a transação que fecha libera as irmãs; entrega, leitura e boletim usam o mesmo contrato. Legado sem `escalas` mantém o comportamento anterior. Riscos residuais: concorrência em Firestore real, homologação visual/teclado/leitor de tela, PDF real e publicação no Portal continuam pendentes. Nada foi publicado.

## Homologação real — 28/10/2026

Deploy Vercel e fluxo real com dados sintéticos confirmados: montagem 4+6, entrega, correção manual 3+5=8, lançamento rec1, publicação parcial e feedback no Portal/PDF. S1 20→32, S2=25, anual 45→57; repetição idempotente (revisão 4→4), aluno pendente e turma de controle preservados. Dados temporários removidos. Portal conferido em 390/1440 px e foco por Tab; leitor de tela, IA real, estresse concorrente e Analytics manual não verificados.

Homologação PDF/visual parcial: classificação bimestral divergente no boletim, sobreposição da turma na ficha, 100% de frequência sem registros, prazo ISO não interpretado no cartão e ações cortadas no professor em 390 px. Correções ainda pendentes; não marcar todos os aceites concluídos. Relatório, evidências e prompt DeepSeek: `docs/analises/2026-10-28-homologacao-real-recuperacao-semestral.md`. Nenhum código/teste alterado nesta rodada; 1.018 testes/lint/build referem-se à revisão técnica anterior.

## 28/10/2026 — Copiar recuperação para outra turma (RN-82)
- [x] Definir cópia individual revisável, isolamento e aceites R82-01..07; preparar plano/prompt DeepSeek.
- [ ] DeepSeek: implementar projeção de conteúdo, escolha de destino e criação independente com testes novos RED→GREEN.
- [ ] Revisão independente de contexto, tokens, persistência/concorrência; suíte/lint/build e homologação visual antes de publicação.
- [ ] Não misturar com os cinco ajustes de PDF/apresentação da homologação RN-81, que continuam pendentes.
Plano: `docs/plans/2026-10-28-copiar-recuperacao-outra-turma.md`. Nenhum código/teste alterado nesta especificação.

### Revisão independente RN-82 — 28/10/2026
- [x] Conferir entrega local do DeepSeek: 1.045 testes/223 arquivos recebidos, lint e build aprovados.
- [ ] Corrigir REV-R82-01..03 reproduzidos no novo `CopiarRecuperacaoRevisao.test.jsx` (3 falhas): versão/contexto conferidos ignorados, retry bloqueado após consumo do saldo e revisão impedida quando origem excede saldo ajustável.
- [ ] Atualizar guia e executar homologação visual sintética 390/1440 após correções.
Relatório e prompt: `docs/analises/2026-10-28-revisao-copia-recuperacao.md`. Código não aprovado para publicação; nenhum código/teste recebido alterado nesta revisão.

### RN-82 concluída com correções neste chat — 28/10/2026
- [x] Implementação recebida do DeepSeek revisada e corrigida aqui, conforme autorização posterior do usuário.
- [x] REV-R82-01..03 passam sem editar reproduções; prazo estrito, semestre fixo, aviso de liberação, foco/teclado e projeção escalar segura cobertos por novos testes.
- [x] Validação final: **1.060 testes/228 arquivos**, lint sem erros (2 avisos preexistentes), build exit 0; nenhum teste anterior alterado/removido.
- [x] Guia atualizado e ensaio visual local com dados fictícios em 390/1440 px, incluindo imagem e criação 4+6. Servidor temporário encerrado.
- [ ] Homologação da RN-82 com sessão/Firestore reais após deploy, leitor de tela e estresse concorrente real não executados; não confundir com o ensaio local.
Relatório: `docs/analises/2026-10-28-correcao-copia-recuperacao.md`. Os cinco ajustes PDF/apresentação RN-81 e o armazenamento de imagens adaptadas permanecem separados e pendentes.

## 29/10/2026 — Revisão das cinco correções PDF/apresentação RN-81
- [x] Revisar entrega DeepSeek: 1.081 testes/234 arquivos recebidos, lint e build aprovados.
- [x] Corrigir REV-H81-01/02: emissão agora mantém 4 mm acima da faixa rosa; identificação medida com a fonte efetiva da impressão (estudante bold 9,5; demais normal 8,5), sem ultrapassar 196,6 mm.
- [x] Revalidar PDFs renderizados com payload de recuperação semestral (`finalidade: recuperacao_semestral`, `semestre: 1`), incluindo nomes longos, ausência de frequência e zero real de presença; S1 32/S2 25/anual 57 e metas preservados.
- [x] Validação: **1.087 testes/236 arquivos**, lint dos alterados exit 0 e build exit 0; reproduções da revisão passaram sem edição.
- [ ] Nova revisão independente e homologação em produção/leitor de tela permanecem pendentes; nada publicado nesta rodada.
Relatório/prompt: `docs/analises/2026-10-29-revisao-correcoes-pdf-recuperacao.md`. Reproduções preservadas em `tests/integration/relatorios_pdf_revisao.test.js`; evidências atualizadas em `docs/evidencias/2026-10-28-rn81-correcoes/README.md`. Código não publicado nesta rodada.

### Aprovação independente final — 29/10/2026
- [x] REV-H81-01/02 aprovados sem edição das reproduções; nova suíte: **1.087 testes/236 arquivos**, lint sem erros/avisos e build exit 0.
- [x] Três PDFs sintéticos regenerados pelos exportadores reais, renderizados com Poppler e inspecionados: cabeçalhos/margens, sem registros, presença zero e devolutiva de recuperação do 1º semestre.
- [x] Aprovar publicação do escopo das cinco correções RN-81 após revisão independente.
- [ ] Sessão de produção/leitor de tela continuam fora da validação local; armazenamento de imagens adaptadas segue separado. O logout de Atividades foi corrigido localmente na RN-83 e aguarda revisão independente.
Relatório: `docs/analises/2026-10-29-validacao-final-correcoes-recuperacao.md`. Nenhum código/teste recebido alterado nesta revisão.

## 29/10/2026 — RN-83: logout real na página de Atividades
- [x] Atualizar specs (`RULES.md`, `PRD.md`, `TESTS_SPEC.md`) antes da implementação e criar `tests/unit/components/atividades/LogoutAtividades.test.jsx` (RED), sem alterar testes existentes.
- [x] Implementar `handleLogout` em `frontend/src/app/atividades/page.js`: `confirmarTrocaContexto` → `await logout()` → `router.replace('/')`; manter a página montada durante a promessa e exibir erro acessível com retry se rejeitar.
- [x] Validar: RED **6 falhas/6**; GREEN **6/6** no arquivo novo; suíte **1.093 testes/237 arquivos**; lint do arquivo alterado exit 0; build de produção exit 0 (37 rotas).
- [ ] Revisão independente e homologação em produção com sessão/Firebase real permanecem pendentes; nada commitado/publicado nesta rodada.
Testes: `tests/unit/components/atividades/LogoutAtividades.test.jsx` (novo, 6 cenários). Nenhum teste existente alterado. O `logout` do contexto permaneceu inalterado; a página apenas orquestra confirmação, encerramento, navegação e erro.

### Revisão independente RN-83 — 31/10/2026
- [x] Entrega recebida: 1.093 testes/237 arquivos, lint e build aprovados; seis testes anteriores de logout preservados.
- [ ] Corrigir REV-R83-01: o guard DOM ignora `persistencia.estado` sem formulário aberto. Quatro reproduções falham para salvando/pendente/falha/conflito em `LogoutAtividadesPersistenciaRevisao.test.jsx` (novo arquivo local).
- [ ] Nova revisão antes de publicar código. Relatório/prompt: `docs/analises/2026-10-31-revisao-logout-atividades.md`.
Execução pode usar OpenCode/DeepSeek ou assinatura Antigravity informada pelo usuário; modelos do Antigravity ainda não identificados. Um executor por vez neste checkout. Próximo módulo após logout: Agentes Pedagógicos IA; armazenamento de imagens adaptadas permanece lembrado para o final.


## 31/10/2026 — Revisão das entregas paralelas
- [x] Aprovar responsividade dos Agentes após revisão de diff/capturas e validação da árvore isolada publicável: **1.095 testes/237 arquivos**, lint e build exit 0. Oito testes novos; nenhum teste anterior alterado.
- [x] Confirmar correção dos quatro cenários canônicos da primeira revisão do logout; entrega combinada recebida: **1.110 testes/240 arquivos**, lint e build aprovados antes da nova reprodução.
- [ ] Corrigir REV2-R83-01: nova edição durante a espera do salvamento fica sem proteção antes do logout. Reprodução nova local falha; código de Atividades, specs compartilhadas e testes de logout ficam fora da publicação dos Agentes.
- [ ] Retomar análise completa dos Agentes depois da correção de logout; ao final das tarefas, concluir armazenamento de imagens adaptadas sem ativar Blaze.
Relatórios: `docs/analises/2026-10-31-revisao-agentes-responsividade.md` e `docs/analises/2026-10-31-segunda-revisao-logout-atividades.md` (prompt de correção pronto para Antigravity/OpenCode).


## 01/11/2026 — Terceira revisão RN-83
- [x] Confirmar correção REV2-R83-01 e duplicidade: **18 testes em cinco arquivos aprovados**, sem editar testes recebidos.
- [ ] Corrigir REV3-R83-01: assinatura lê valor do form marcado e ignora controles descendentes; nova edição durante a espera não invalida confirmação anterior. Reprodução local nova falha; código permanece retido.
- [x] Confirmar Vercel success do commit dos Agentes `2013388`.
Relatório/prompt: `docs/analises/2026-11-01-terceira-revisao-logout-atividades.md`. Nesta revisão, sem mudanças de produção e sem repetir suíte/build diante do bloqueio reproduzido.


## 01/11/2026 — Análise funcional dos Agentes Pedagógicos IA
- [x] Examinar hook, rota, interface, regras BYOK e armazenamento; executar 19 testes direcionados: 15 aprovados, quatro falhas novas AG-01..04.
- [ ] Aprovar/implementar correções de histórico/contexto, formato de dados e contrato da API; alinhar depois RN-13/RN-27 e selo do provedor.
- [ ] Avaliar melhorias copiar/exportar/ajuda para DeepSeek em escopo separado; sem implementação de produto nesta análise.
Relatório e prompts: `docs/analises/2026-11-01-agentes-pedagogicos.md`. Testes de reprodução novos permanecem locais; nenhum teste anterior ou código de produção alterado. Logout REV3-R83-01 continua separado.


## 03/11/2026 — Aprovação independente do histórico/API dos Agentes
- [x] AG-01..04 e REV-AG-01 aprovados sem editar testes recebidos; controle de montagem/versão impede escrita atrasada após saída, incluindo StrictMode; retry não duplica pergunta.
- [x] Árvore publicável isolada: **1.119 testes/244 arquivos**, lint sem erros/avisos e build exit 0; fontes/testes comparados por SHA-256. Nenhuma alteração de produção nesta revisão.
- [ ] Logout REV3-R83-01 continua reprovado e fora do commit; arquivos de Atividades e suas specs/testes locais preservados.
- [ ] Próximo DeepSeek: pacote visual copiar/exportar/ajuda do prompt original, sem ampliar para hook ou rascunhos persistentes enquanto propriedade por conta estiver pendente.
Relatório: `docs/analises/2026-11-03-validacao-final-agentes.md`. Não confundir aprovação do pacote isolado com aprovação integral da árvore local; sem nova conta real, chamada paga, leitor de tela ou homologação visual dos avisos. Imagens adaptadas/Blaze continuam pendentes para o final das tarefas.


## 03/11/2026 — Aprovação da reutilização dos Agentes
- [x] Revisar entrega DeepSeek de copiar resposta, exportar TXT confirmado e ajuda local, sem alteração de hook/API/persistência ou testes recebidos.
- [x] Acrescentar três testes independentes de cancelamento, falha/retry/liberação de recurso e ciclo de foco; todos passaram.
- [x] Árvore publicável isolada: **1.131 testes/246 arquivos**, lint sem erros/avisos e build exit 0 após repetir limpo o erro interno de fontes; capturas sintéticas mobile/desktop inspecionadas.
- [ ] Logout REV3-R83-01 continua reprovado em execução própria e fora da publicação. Provedor/selo, propriedade do histórico por conta e imagens adaptadas continuam separados.
Relatório: `docs/analises/2026-11-03-validacao-reutilizacao-agentes.md`. Nenhuma mudança de produção nesta revisão; sem conta real, leitor de tela ou chamada paga.


## 04/11/2026 — Identidade petróleo e sálvia aprovada
- [x] Registrar escolha e correção expressa: toda cor da interface/layout migra; estrutura/fontes/dimensões ficam, com exceção das cores de notas.
- [x] Mapear 97 arquivos com ocorrências iniciais da marca, definir tons e pares de contraste, spec/aceites e prompt DeepSeek.
- [x] Receber implementação DeepSeek e concluir após limite gratuito: interface completa, revisão estrutural, cores de notas preservadas, contraste em superfícies escuras e validação independente.
Design/plano/inventário/prompt: `docs/plans/2026-11-04-paleta-petroleo-salvia-design.md`, `docs/plans/2026-11-04-paleta-petroleo-salvia.md`, `docs/plans/2026-11-04-paleta-petroleo-salvia-inventario.md`, `docs/plans/2026-11-04-prompt-deepseek-paleta.md`. Contrato: `specs/PALETA_PETROLEO_SALVIA_SPEC.md`. Nenhum código do site alterado nesta preparação; logout permanece pendente e separado.


### 04/11/2026 — Revisão e conclusão da paleta
- [x] Somente cores nos 121 arquivos de produção; AST normalizada e CSS sem mudanças estruturais.
- [x] Comparar telas reais com dados sintéticos em 390/1440; exportadores com mesmo texto/paginação; cores de notas conferidas.
- [x] Autorizar somente expectativas de cor em três testes antigos; novos testes complementares passam sem enfraquecer verificações anteriores.
- [ ] Tratar separadamente os problemas preexistentes de lint, cabeçalho da caderneta com nomes longos e extravasamentos mobile já presentes no ensaio-base.
- [x] Concluir logout REV3-R83-01 na revisão de 04/11/2026 (seção abaixo).
- [ ] Retomar configuração de armazenamento das imagens adaptadas ao final, mantendo plano Firebase atual.
Relatório: `docs/analises/2026-11-04-paleta-petroleo-salvia.md`.


## 04/11/2026 — Conclusão do logout seguro de Atividades
- [x] Reproduzir REV3-R83-01 sem alterar os seis testes recebidos.
- [x] Comparar controles filhos, checked, opções selecionadas e editor rico após a espera; recusa preserva edição e sessão; conteúdo inalterado não duplica confirmação.
- [x] Revisar uso exclusivo do logout centralizado, erros/retry e ordem de redirecionamento; manter fórmulas, persistência e sincronização.
- [x] Acrescentar quatro cenários independentes: três RED antes da correção e um controle de ausência de pergunta duplicada. **23 testes direcionados**, **1.170 testes/258 arquivos**, lint da página e build aprovados.
- [x] Cabeçalho da caderneta com nomes longos corrigido e revisado na tarefa CAB-01..06 abaixo.
Relatório: `docs/analises/2026-11-04-logout-atividades.md`.

## 04/11/2026 — Pacote Antigravity: cabeçalho da caderneta
- [x] Confirmar causa das colisões: metadados em posições/altura fixas, sem medição.
- [x] Preparar contrato CAB-01..06, plano TDD e prompt pronto em `docs/plans/2026-11-04-prompt-antigravity-caderneta.md`.
- [x] Antigravity implementar somente cabeçalho/posicionamento vertical (`frontend/src/lib/diario/caderneta-export.js`), testes novos (`tests/integration/caderneta_cabecalho.test.js`, RED 3 falhas → GREEN 6/6; suíte 1.176/259; lint e build exit 0) e evidências (`docs/evidencias/2026-11-04-caderneta-cabecalho/` e `docs/analises/2026-11-04-caderneta-cabecalho.md`), conforme plano.
- [x] Revisar diff e verificações próprias; aprovado após a correção autorizada do relógio. Execução delegada permaneceu sem commit/push/deploy; publicação pelo revisor.

### Revisão independente da caderneta — 04/11/2026
- [x] Conferir diff e seis páginas renderizadas; executar suíte própria (1.176/259), lint do exportador e build, todos aprovados no fuso local.
- [x] CAB-REV-01: proprietário autorizou somente o relógio simulado. Corrigida a fixture para horário civil local; 6/6 em UTC e suíte completa 1.176/259 em Belém. Exportador e asserções preservados.
- [x] Entrega aprovada para publicação automática após resolver CAB-REV-01. Relatório: `docs/analises/2026-11-04-revisao-antigravity-caderneta.md`. Única mudança no teste recebido: criação do relógio, expressamente autorizada.

## 05/11/2026 — Revisão ao Vivo: bônus por tempo adiado

- [ ] **Próxima versão — RV-FUT-01:** avaliar e implementar pontuação por velocidade de resposta, adiada expressamente pelo usuário em 05/11/2026. Fora do incremento atual de revisão temática; não implementar nem alterar pontuação agora.
- Diretriz proposta, ainda sujeita à validação da próxima versão: quantidade de acertos como critério principal; bônus acumulado de velocidade como desempate. Referência discutida: 1.000 pontos por acerto e até 300 de bônus, sem considerar essa fórmula aprovada ou vigente.
- Medir tempo exclusivamente entre abertura da rodada e primeiro recebimento aceito no servidor. Retry deve recuperar o mesmo recibo/tempo/pontos, sem recalcular bônus. Erro e resposta fora do prazo não recebem bônus.
- Antes de implementar: definir fórmula, ordenação/empates, tratamento da latência de conexão e versionamento por sala; acrescentar testes de prazo, concorrência/idempotência, reconexão, ranking e compatibilidade de salas anteriores.
- Regra atual preservada: 1.000 pontos por acerto, zero por erro/ausência, sem bônus de velocidade. O fluxo pedagógico e o pódio da revisão temática não dependem desta melhoria futura.

## 05/11/2026 — Revisão temática: exemplos visuais em todas as aulas

- [x] RT-VIS-01: complementar as 32 aulas sem imagens e auditar as duas ilustradas; exemplos visuais pertinentes, leitura guiada e fixação, com fontes diretas/condições de uso/alt/legibilidade conferidos. Renderização já implementada; pacote de conteúdo para DeepSeek em `docs/plans/2026-11-05-prompt-deepseek-exemplos-visuais.md`.
- [x] Receber e revisar material/teste novo/relatório, verificar integridade e cobertura, publicar somente após validações. Manter rascunho até conferência docente. Não resolver antecipadamente questões nem ampliar para bônus por velocidade.

## 19/11/2026 — Jogos com fases e revisão autônoma (lembrete solicitado)

- [x] **JOGOS-FUT-01 (Plataforma 2D — 1º jogo):** entregue o primeiro jogo efetivamente jogável em plataforma 2D (`frontend/src/dominio/revisao-autonoma/plataforma.js`, `Plataforma2D.jsx`) com movimento, saltos, obstáculos, coleta de 5 estrelas alcançáveis por fase, checkpoint, portal, controles teclado/toque, pausa em aba oculta, movimento reduzido e modo acessível. Próximos jogos jogáveis permanecem no backlog futuro.
- [x] **JOGOS-FUT-02:** modo **Revisar sozinho** (`/aluno/revisar`) separado do catálogo dos 9 jogos ao vivo; aluno acessa pelo Portal do Aluno sem código de sala/professor online, escolhendo disciplina, conteúdo/dificuldade e quantidade de fases.
- [x] **JOGOS-FUT-03:** correção automática no servidor, explicação pedagógica obrigatória antes de avançar, reforço somente dos erros, retomada de sessão/feedback e histórico das últimas 50 revisões, separando acertos pedagógicos de estrelas/quedas.
- [x] **JOGOS-FUT-04 (banco revisado):** publicação explícita pelo professor no Banco de Questões → Revisar sozinho (somente questões revisadas de múltipla escolha); edição retira a liberação automaticamente.
- [ ] **JOGOS-FUT-04 (melhoria futura):** geração sob demanda pelo aluno (depende de decisão posterior sobre credenciais, custos e limites; nenhuma chave do professor exposta).
- [x] **JOGOS-FUT-05:** salas supervisionadas, catálogo dos 9 jogos ao vivo e avaliação/Diário preservados intactos; prática livre isolada em `revisaoAutonomaAlunos/{loginKey}` com revalidação de matrícula/turma no servidor.
- Relatório: `docs/analises/2026-11-19-revisao-autonoma-entrega.md`.

## 19/11/2026 — Plataforma imersiva V2 e feedback dos jogos
- [x] Implementar `specs/REVISAO_AUTONOMA_IMERSIVA_V2_SPEC.md`: desafios nas estrelas e portal, pontos autoritativos, várias questões por fase, percursos maiores, retomada e compatibilidade V1.
- [x] Shell de tela cheia horizontal com fallback, direcional inferior esquerdo e pulo inferior direito, multitoque e acessibilidade.
- [x] Auditar áudio e feedback emocional nas nove modalidades e no autônomo, sem duplicação por polling, preservando preferências.
- Relatório: `docs/analises/2026-11-19-plataforma-imersiva-v2-entrega.md`.

## Estúdio Pedagógico — pendência local (26/11/2026)
- MVP docente implementado localmente; usuário pediu manter local, sem publicação.
- Ativar/criar bucket privado Firebase Storage; confirmar exigência de plano/cobrança com o usuário, configurar ambiente e validar upload, reabertura e exclusão reais.
- Só então revisar dependências anteriores, repetir validações necessárias e publicar com autorização vigente. Evidências: `docs/evidencias/2026-11-26-estudio/README.md`.
- Lembrete solicitado: retomar a ativação do Storage após concluirmos algumas das próximas implementações; sem data fixa ou automação agendada.

## Estúdio de Apresentações — Gemini gratuito primeiro (26/11/2026)

- [x] Registrar política de custos, catálogo de integrações e fases em `PRESENTATION_STUDIO_SPEC.md`.
- [x] Criação manual e rascunho Gemini por tema/material/recorte de plano próprio, com schema validado e sem fallback.
- [x] Editor por templates, ideias animadas por etapa, quiz didático, gráficos, sólidos WebGL, narração sob demanda e anexos locais.
- [x] Projetos IndexedDB por conta, revisão concorrente, biblioteca e backup/importação JSON; exportações PPTX/Word/PDF/PNG.
- [x] Evidências desktop/celular sintéticas e revisão independente. Testes existentes preservados.
- [ ] Validar geração e narração com chave do professor em projeto comprovadamente Free. Testes automatizados usam respostas simuladas; nenhuma chamada real foi cobrada/consumida nesta entrega.
- [ ] Antes de publicar comercialmente: alterações locais de isolamento Firestore e dependências foram validadas na Segurança V3 abaixo, mas ainda não implantadas; concluir gates BYOK, público/dados nos termos Gemini e disponibilidade/cotas. Sem ativação automática de faturamento/Storage.
- [ ] Evoluções posteriores: timeline avançada, acervo licenciado de mídia/3D, simulações por disciplina e sincronização privada, conforme gates da spec; não instalar bibliotecas redundantes.

## Segurança V3 — anterior à expansão curricular (26/11/2026)
- [x] Contrato de dependências resolvidas; atualização compatível, SheetJS oficial, remoção de happy-dom sem uso; npm audit sem ocorrências.
- [x] Contenção do boletim individual e projeção de novas publicações/sincronizações; mapas legados substituídos atomicamente; revisão independente.
- [x] Verificação Firebase com revogação e correspondência de UID na publicação de notas.
- [x] Autorização recebida e autenticação simulada adaptada nos dois testes antigos; verificações originais preservadas. Suíte completa: 2306 aprovados, 10 ignorados, zero falhas.
- [x] Fechar SDK global mediante transição coordenada de registro de login, publicação, redação e SDK. BFF comprova roster privado; índice server-only paginado; limpeza/revogação legada preserva identidades. Emulador12/12, concorrência Admin aprovada e suíte2354/11ignorados. Tudo local, sem implantação.
- [ ] Isolar BYOK por conta e revisar proteção de segredo/migração explícita preservando contratos existentes.
- [ ] Após gates de segurança: integrar catálogo curricular/BNCC com versão, fonte oficial, revisão docente e reutilização no planejamento existente; preservar jogos avulsos.
Detalhes: `SEGURANCA_V3_SPEC.md` e `docs/analises/2026-11-26-seguranca-v3.md`. Alterações locais; nenhuma publicação com falhas pendentes.
- [x] Segurança 2A: notas novas sob UID; coleção global negada ao SDK; Portal compõe histórico com recortes privados. Máscaras preservam períodos, configuração, atividades e zero. Suíte 2322 aprovados/10 ignorados; build/lint aprovados; emulador 8/8. Autorizada somente atualização do simulador de máscaras. Cadastro global 2B concluído na etapa posterior abaixo; permanece apenas local, sem implantação.

- [x] Registro2B: build e smoke real localhost/IP aprovados; origem validada pelo Host real. Revisão independente sem P1/P2 no delta final; cenários600 vínculos, revogação legada, identidade imutável e500+forjados aprovados. BYOK e autenticação forte de aluno continuam gates separados.

## Assistência universal de IA — avaliação (26/11/2026)

- [x] Ler proposta integral e confrontar com gateways, BYOK, planejamento e Studio; inventariar controles JSX, HTML legado e metadados Django. Cobertura estática não comprova assistência em todos os campos.
- [x] Registrar arquitetura, rastreabilidade das 24 seções, riscos, fases, critérios AU-01 a AU-12 e pendências em `docs/analises/2026-11-26-ia-universal/README.md`.
- [x] Criar `IA_ASSISTENCIA_UNIVERSAL_PROPOSTA.md` como rascunho não aprovado; nenhuma implementação nesta rodada.
- [x] Aprovar diagnóstico e recorte do piloto: objetivo, orientação de etapa e avaliação em planejamento regular de conteúdo.
- [ ] Antes do piloto, resolver BYOK por conta, transporte de tentativa única e comprovação de autorização dos endpoints legados (IA-01/02/04).
- [ ] Esclarecer adequação contratual do Gemini ao SaaS escolar e política de dados/público (IA-03); preferência Free não equivale a autorização para qualquer dado/capacidade.
- [ ] Classificar funcionalmente campos restantes, completar inspeção dinâmica e criar descritores apenas para capacidades reais.
- [ ] Após gates e aprovação: atualizar TESTS_SPEC, criar testes e implementar fatia reversível, preservando testes existentes. Sem novas dependências ou migrações previstas no piloto.
- [ ] Preservar pendências anteriores: autenticação forte do aluno, RBAC institucional, catálogo BNCC, Storage, imagens adaptadas e validação real Gemini. Detalhes no roadmap da avaliação.
- Estado: somente documentação/inventários nesta avaliação; sem commit, push, implantação ou alteração de banco.

### Execução da base e piloto — 27/11/2026
- [x] Implementar configuração ativa BYOK por sessão/conta, namespaces Firebase/Django, sem importar chave global/remota ou gravar novo segredo em nuvem. Reconexão explícita necessária.
- [x] Implementar três destinos pedagógicos, serviço sem persistência, transporte estrito e painel revisável para plano regular de uma aula.
- [x] Manter gate produtivo fechado para IA-03: nenhuma chamada real ao Gemini pelo piloto.
- [x] Corrigir achados de revisão independente de troca de conta e reabertura do modal; 24 testes novos aprovados.
- [x] Receber autorização e adaptar somente sessão/conta do cenário legado de transcrição; cinco verificações preservadas e 16 testes desse arquivo aprovados.
- [x] Concluir execução da suíte completa após adaptação autorizada: 2378 aprovados, 11 ignorados, zero falhas; evidências registradas.
- [ ] Limpar segredos históricos somente com procedimento explícito; migrar gateway/rotas antigos, resolver termos Gemini, catálogo curricular e fases seguintes.
- Relatório: `docs/analises/2026-11-27-ia-universal-implementacao.md`. Tudo local; sem commit/push/deploy.

## Repasse ao Antigravity — 27/11/2026
- [x] Consolidar prompt original integral, contexto implementado, evidências, próximos passos e limites em `docs/prompts/2026-11-27-antigravity-ia-universal.md`.
- [x] Executar no Antigravity o lote delegado da evolução do piloto (AU-13..AU-16):
  - [x] Domínio: `listarDestinosAssistencia`, `obterDestinosVazios` e aplicação protegida por travas e confirmação explícita de substituição para destino com texto em `piloto.js`.
  - [x] Interface: organização visual e acessível no `AssistenciaPlano.jsx` (paleta Arte em Jogo, sem `bg-purple-*` proibidas, teclado, `role="region"`, `role="alert"`, `aria-live="polite"`).
  - [x] Seleção clara dos 3 destinos e travas de campo individuais impedindo sugestão/aplicação acidental.
  - [x] Confirmação de substituição exibida apenas quando o destino possui conteúdo, bloqueando aplicação se desmarcada.
  - [x] Preenchimento de vazios operando estritamente nos destinos registrados vazios/destravados, com seleção docente e orçamento explícito; gate IA-03 preservado fechado, sem dados fictícios.
  - [x] Testes unitários novos: `tests/unit/assistencia_ia_travas.test.js` (5) e `tests/unit/components/planejamento/AssistenciaPlanoEvolucao.test.jsx` (3).
  - [x] Suíte do escopo, lint e build de produção aprovados com exit 0; nenhum teste existente enfraquecido ou modificado.
- [x] Revisar retorno do Antigravity: 24 testes focados aprovados; quatro achados funcionais registrados. Lote ainda não aprovado.
- [x] Antigravity corrigir confirmação automática, revisão não exigida, múltiplos vazios incompletos e trava de destino incorreto; critérios em `docs/prompts/2026-11-27-antigravity-correcao-piloto.md`. Manter tudo local e gate fechado.
  - [x] Confirmação de substituição inicia desmarcada e é exigida para campos preenchidos.
  - [x] Revisão de recorte obrigatória nos vazios (checkbox + guarda no manipulador + prévia dos recortes).
  - [x] Fila de propostas para múltiplos vazios sem `break;`, aborto imediato em 503/falha de rede e ações individuais.
  - [x] Trava avaliada a partir do destino da proposta.
  - [x] Autorização recebida e aplicado somente clique de confirmação no primeiro cenário de `tests/unit/components/planejamento/AssistenciaPlano.test.jsx`; quatro testes do arquivo aprovados.
- Relatório de entrega: `docs/analises/2026-11-27-ia-universal-evolucao-piloto.md`.

- Revisão detalhada: `docs/analises/2026-11-27-revisao-antigravity-ia-piloto.md`; correções pendentes prevalecem sobre os checkboxes de implementação acima.

### Segunda revisão do piloto Antigravity — 27/11/2026
- [x] Conferir quatro correções iniciais; testes focados: 28 aprovados/1 falha no cenário antigo de confirmação, sem alterá-lo.
- [x] Reproduzir perda da fila após primeiro aceite com editor de estado real; evidências em `docs/evidencias/2026-11-27-ia-universal-revisao/`.
- [x] Antigravity corrigir preservação de prévias ainda válidas após aceite, mantendo invalidação em mudança externa; repasse `docs/prompts/2026-11-27-antigravity-correcao-fila.md`.
  - [x] `tests/unit/components/planejamento/AssistenciaPlanoFilaIntegrada.test.jsx` (6 testes: reprodução falha -> verde, aceites sucessivos, invalidação seletiva por mudança de objetivo, edição manual externa, troca de conta, falha parcial com preservação).
  - [x] Distinção de atualização local decorrente do aceite conhecido (`ultimoPlanoAplicado`) de edição externa.
  - [x] Invalidação seletiva de propostas dependentes com mensagem explicativa e sem novas chamadas automáticas.
- [x] Receber autorização específica e acrescentar somente clique de confirmação no primeiro cenário de `AssistenciaPlano.test.jsx`; demais conteúdos/verificações idênticos e quatro testes aprovados.
- [x] Revalidar lote após correção e adaptação autorizada (44/44 testes aprovados em 7 arquivos; lint e build de produção exit 0). Sem commit/push/deploy e sem abrir IA-03.

### Terceira revisão do lote Antigravity — 27/11/2026
- [x] Confirmar 44 testes focados aprovados e correção da preservação da fila no editor real.
- [x] Reproduzir bloqueio ao aceitar primeira proposta com segunda consulta pendente: UI fica em Consultando. Gate IA-03 continua fechado.
- [x] Antigravity bloquear botões e handlers de aplicação enquanto ocupado e criar regressão com resposta parcial/estado real; repasse em `docs/prompts/2026-11-27-antigravity-fila-ocupada.md`.
  - [x] Botões Aplicar/Descartar e handlers `aplicar`/`aplicarItemFila` bloqueados enquanto `ocupado` for true.
  - [x] `tests/unit/components/planejamento/AssistenciaPlanoFilaOcupada.test.jsx` (2 testes: bloqueio de aceite durante consulta pendente + liberação após resolução; falha parcial encerrando ocupado e preservando primeira prévia).
  - [x] 46 testes focados aprovados em 8 arquivos; lint e build de produção exit 0; suíte completa aprovada: 2399 testes em 523 arquivos (11 ignorados, 0 falhas).
- [x] Revisar esta correção e a validação completa antes de aprovar o lote. Resultado focado anterior não substitui aprovação final. Tudo local.

### Aprovação local da correção de carregamento — revisão do chat
- [x] Reexecutar 46 testes focados e reprodução independente do painel preso em Consultando: todos aprovados. Lint dos arquivos revisados sem erros.
- [x] Conferir guardas de ocupado nos handlers/botões, preservação de prévias e gate IA-03 fechado; sem novo bloqueio no delta. Correção funcional aprovada localmente.
- [ ] Resolver gates e demais fases antes de habilitar geração real ou publicar; aprovação da revisão não altera essas permissões.
- Evidências e limites de validação: `docs/analises/2026-11-27-revisao-antigravity-ia-piloto.md` (seção final). Suíte completa/build informados pelo Antigravity não foram repetidos pelo chat nesta rodada.

### Resolução IA-03 — 27/11/2026
- [x] Verificar termos oficiais Developer API, Google Cloud e Workspace; distinguir restrição real do provedor da trava interna adotada no projeto.
- [x] Preparar consulta específica, sem envio externo, em `docs/prompts/2026-11-27-consulta-google-gemini-educacao.md`.
- [x] Executar auditoria técnica de fronteiras e inventário de rotas/dados em `docs/analises/2026-11-27-ia03-auditoria-fronteiras.md`.
  - [x] Comprovado por código: player discente consome apenas conteúdo congelado/local; zero chamadas de IA, zero credenciais de IA expostas a alunos.
  - [x] Lacunas críticas identificadas em módulos legados: `/api/corrigir` e `/api/adaptacoes/gerar` sem validação de token docente e vazando PII/dados sensíveis de alunos (`studentName`, `studentClass`, PEI/deficiências) ao provedor.
  - [x] Proposto plano de 3 pacotes incrementais (A: blindagem docente em APIs legadas, B: minimização estrita e anonimização de dados, C: isolamento IA-03).
- [ ] Obter e registrar análise contratual aplicável ao cenário e resolver tratamento dos dados; não considerar resposta de fórum ou ausência de resposta como autorização.
- [ ] Submeter Pacotes A e B para revisão e autorização no chat principal antes de qualquer alteração de código ou gate.
- [ ] Somente depois decidir habilitação e testes em mudança própria, ou alternativa contratual compatível; sem ativar custos ou outro provedor automaticamente.
- Relatório de fronteiras: `docs/analises/2026-11-27-ia03-auditoria-fronteiras.md`. Relatório de termos: `docs/analises/2026-11-27-gemini-ia03-resolucao.md`. Nesta rodada apenas auditoria e documentação; sem alteração de código, banco, rotas, chaves ou envio externo.

### Revisão da auditoria IA-03 pelo chat — 27/11/2026
- [x] Conferir rotas de correção/adaptação e builders: risco de envio de identificação/dados individualizados confirmado por inspeção; sem comprovação de incidente ou chamada real.
- [x] Registrar ressalvas: inventário incompleto (incluir maritaca/ai-test), Bearer não comprova idade adulta, remover metadados não anonimiza textos/imagens e sessionStorage não isola contra código no mesmo origin.
- [ ] Refinar e executar pacotes técnicos com testes e revisão independente; gate IA-03 e questão contratual continuam abertos. Estado detalhado no final de `docs/analises/2026-11-27-ia03-auditoria-fronteiras.md`.

### Execução IA-03 em pacotes — 27/11/2026
- [x] Registrar continuidade autorizada pelo usuário e repasse concreto do Pacote A em `docs/prompts/2026-11-27-antigravity-ia03-pacote-a.md`.
- [x] Executar no Antigravity autenticação server-side e clientes assíncronos das sete rotas legadas, preservando Firebase/Django; testes antigos exigem autorização específica se precisarem de nova identidade simulada.
- [x] Revisar independentemente Pacote A: 44 testes novos aprovados, mas cinco reproduções adicionais falham; pacote NÃO aprovado. Relatório `docs/analises/2026-11-27-ia03-pacote-a-revisao.md`.
- [x] Antigravity corrigir origem, fail-closed de headers, OCR com headers explícitos, perfil/limite Django, sanitização/cache e cobertura de sucesso; repasse `docs/prompts/2026-11-27-antigravity-ia03-pacote-a-correcao.md`. Entregue para nova revisão independente (65/65 testes novos + 5/5 reproduções + lint + build aprovados; 24 fixtures legadas mapeadas sem edição em `docs/analises/2026-11-27-ia03-pacote-a-conclusao.md`; pacote permanece não aprovado até revisão e execução final da suíte completa).
- [x] Revisar código corrigido: 65 testes novos + cinco reproduções independentes aprovados; lint dos arquivos críticos sem erros.
- [x] Receber autorização específica: usuário autorizou somente autenticação/sessão/headers das24 fixtures mapeadas, preservando todas as verificações. Baseline e verificador em `docs/evidencias/2026-11-28-ia03-fixtures/`.
- [x] Antigravity adaptar fixtures autorizadas, executar verificador e suíte completa; repasse `docs/prompts/2026-11-28-ia03-fixtures-autorizadas.md`. Concluído: 24/24 fixtures adaptadas exclusivamente em setup de autenticação/sessão, zero alterações em `frontend/src/`, `verificar-assertivas.cjs` aprovado (`{"arquivos":24,"arquivosAlterados":24,"arquivosComAssertivasAlteradas":0}`) e `cd frontend && npm test` com **525 passed | 5 skipped (530 arquivos)**, **2.464 passed | 11 skipped (2.475 testes)** e **0 falhas**. Pacote A aguarda revisão final dessas evidências no chat principal.
- [x] Delimitar Pacote B em B1 (metadados), B2 (conteúdo livre/imagens/OCR) e B3 (importações e demais consumidores); spec B1 em `specs/IA_MINIMIZACAO_B1_SPEC.md`.
- [ ] Manter IA-03 fechado até decisão contratual e controles comprovados; consulta Google permanece rascunho não enviado.
- Plano: `docs/plans/2026-11-27-ia03-pacotes-a-b.md`. Nesta rodada somente preparação documental; nenhum envio externo ou código alterado.

- Revisão de28/11: `docs/analises/2026-11-28-ia03-pacote-a-revisao-final.md`. Nesta rodada testes existentes e código produtivo preservados; só preparação documental e baseline de revisão.

### Encerramento revisado do Pacote A — 28/11/2026
- [x] Revisar24 fixtures autorizadas:718 asserções AST preservadas; sem novos skip/only e sem erro de diff check.
- [x] Executar regressão completa independente de confirmação:2464 aprovados,11 ignorados,zero falhas. Pacote A aprovado tecnicamente localmente; sem alteração de código ou testes pelo chat nesta revisão.
- [ ] Investigar separadamente intermitência em `ImportacaoAnualModulo.test.jsx`: uma falha na primeira suíte,2/2 aprovados isoladamente e repetição completa aprovada sem alterações. Não alterar teste/timeout para esconder o comportamento.
- [x] Preparar repasse B1 ao Antigravity: `docs/prompts/2026-11-28-antigravity-ia03-b1.md`; plano `docs/plans/2026-11-28-ia03-minimizacao-b1.md`. Somente documentação alterada nesta preparação; envio manual, sem confirmação de recebimento.
- [x] Antigravity implementar B1 com testes novos (RED → GREEN: `ia_minimizacao_redacao_b1.test.js` 5/5, `ia_apoios_pedagogicos_b1.test.js` 3/3, `ia_minimizacao_adaptacoes_b1.test.js` 4/4; lint `0` erros; build `exit 0`; suíte completa `527 passed | 1 failed | 5 skipped (533)`, `2475 passed | 1 failed | 11 skipped (2487)` — única falha é o contrato clínico/hiperfoco legado em `tests/unit/atividades_adaptadas.test.js:395-396`, mantido intocado aguardando autorização específica e revisão independente no chat principal). Relatório: `docs/analises/2026-11-28-ia03-b1-conclusao.md`.
- [x] Revisar B1 independentemente: 69 testes direcionados aprovados, 1 falha de contrato antigo; 12 novos B1 aprovados; lint e diff check exit 0. Relatório `docs/analises/2026-11-28-ia03-b1-revisao.md`. Código e testes preservados nesta revisão.
- [x] Receber autorização específica e adaptar somente título/expectativas do cenário UT-20 em `tests/unit/atividades_adaptadas.test.js`, mantendo tema curricular e trechos externos ao cenário byte a byte.
- [x] Concluir regressão completa após adaptação autorizada: 2476 testes aprovados, 11 ignorados, zero falhas (528 arquivos aprovados, 5 ignorados), exit 0. B1 aprovado tecnicamente localmente; sem commit/push/deploy. Evidência em `docs/evidencias/2026-11-28-ia03-b1-revisao/suite-completa-autorizacao.txt`.
- [x] Delimitar B2.1 (cópia textual revisada) e B2.2 (arquivos antes de OCR) em `specs/IA_REVISAO_CONTEUDO_B2_SPEC.md`; repasse B2.1 em `docs/prompts/2026-11-28-antigravity-ia03-b2-1.md`. Somente documentação nesta rodada; envio manual, sem confirmação de execução.
- [x] Antigravity executar B2.1 com testes novos (RED → GREEN: `ia_revisao_conteudo_b2.test.js` 4/4, `RevisaoConteudoIAB2.test.jsx` 3/3, `ia_revisao_conteudo_http_b2.test.js` 4/4 — `11/11` novos aprovados; lint `0` erros; build `exit 0`; suíte completa `525 passed | 6 failed | 5 skipped (536)`, `2472 passed | 15 failed | 11 skipped (2498)` — zero testes existentes editados, conflitos legados de prévia/declaração mapeados integralmente e bloqueio de `imageBase64` em `/api/corrigir` documentado sem bypass para decisão em B2.2). Relatório: `docs/analises/2026-11-28-ia03-b2-1-conclusao.md`.
- [x] Revisar B2.1 independentemente: 11 novos aprovados; reprodução adicional confirma travamento ao mudar modo durante envio (1 falha, 1 aprovado); regressões legadas reproduzem 15 falhas/65 aprovados. Lote não aprovado. Relatório `docs/analises/2026-11-28-ia03-b2-1-revisao.md`.
- [x] Antigravity corrigir propriedade/liberação da operação sem permitir resultado obsoleto ou desbloqueio de operação nova por resposta antiga; repasse `docs/prompts/2026-11-28-antigravity-ia03-b2-1-correcao.md`. Concluído: `operacaoEmVooRef` por token de operação + `invalidarOperacaoIA` unificado em `frontend/src/app/adaptacoes/page.js` (modo, aluno PEI/Diário/`nomeAluno`/turma, arquivo/limpeza, atividade/prova/abas e conta); reprodução `RevisaoConteudoB2Independente.test.jsx` intacta `2/2` aprovados, novo `RevisaoConteudoB2Concorrencia.test.jsx` RED → GREEN `2/2`, lote direcionado `14/14` arquivos (`68/68` testes, `exit 0`), lint `0` erros (`exit 0`), `git diff --check` `exit 0` e build `exit 0`; 6 arquivos legados preservados intactos (`65` aprovados / `15` falhas de contrato aguardando autorização específica). Relatório atualizado em `docs/analises/2026-11-28-ia03-b2-1-conclusao.md`.
- [x] Revalidar correção independentemente: 15 testes B2.1/reprodução/concorrência aprovados; lint zero erros (dois avisos), diff check exit 0, reprodução e gate intactos. Correção aprovada localmente; segunda revisão registrada em `docs/analises/2026-11-28-ia03-b2-1-revisao.md`.
- [x] Receber autorização específica e adaptar somente declarações nas fixtures/cliques de revisão nos seis arquivos da segunda revisão B2.1; 80 testes direcionados aprovados, verificador AST sem alterações de asserções. Evidências/baseline em `docs/evidencias/2026-11-28-ia03-b2-1-fixtures/`.
- [x] Validar suíte completa após adaptação autorizada: 2491 aprovados, 11 ignorados, zero falhas; exit 0 (533 arquivos aprovados, 5 ignorados). 348 asserções dos seis arquivos preservadas; B2.1 aprovado tecnicamente localmente no alcance documentado. B2.2/B3/C continuam pendentes; gate fechado, sem commit/push/deploy.
- [x] Confirmação completa B2.1 registrada acima: 2491 aprovados, 11 ignorados, zero falhas. Decisão sobre `imageBase64` em `/api/corrigir` segue pendente. Sem publicação.
- [x] Detalhar B2.2 em `specs/IA_ARQUIVOS_REVISAO_B2_2_SPEC.md`; plano `docs/plans/2026-11-28-ia03-arquivos-b2-2.md` e repasse `docs/prompts/2026-11-28-antigravity-ia03-b2-2.md`. Somente documentação nesta rodada; envio manual, execução não confirmada.
- [x] Antigravity executar B2.2 (lote delimitado `/redacao` e `/adaptacoes` antes do OCR): domínio `revisaoArquivoIA.js` (`7/7`), adaptador local `preparacaoLocalArquivo.js` (`6/6`), handler estrito + orquestrador OCR `handlerExtrairOCR.js`/`orquestradorOCRRevisado.js` (`5/5`), componente `PainelRevisaoArquivoIA.jsx` e integrações (`5/5`). Suíte focada `12/12` arquivos (`122/122` testes), `eslint` `0` erros, `git diff --check` e `next build` `exit 0`; prova real Chrome headless + Sharp (`docs/evidencias/2026-11-28-ia03-b2-2-raster/verificar-raster.mjs`, `exit 0`); `npm test` `535 passed | 2 failed | 5 skipped (542)` (`2512 passed | 2 failed | 11 skipped (2525)`) com apenas os 2 conflitos legados esperados preservados intocados (`UploadVisual.test.jsx` e cenário 7 de `CriacaoSegura.test.jsx`). Relatório e inventário B3/RN-73 em `docs/analises/2026-11-28-ia03-b2-2-conclusao.md`. Aguarda revisão independente no chat principal; B2 NÃO encerrado até B3 e decisão/migração de RN-73.
- [ ] Revisar B2.2 independentemente, decidir/autorizar ajuste dos 2 testes legados e planejar B3 (demais consumidores) + migração/desativação RN-73 (`imageBase64` em `/api/corrigir`). Análise contratual IA-03 e gate (`habilitado: false`) permanecem pendentes. Sem commit/push/deploy.
- Revisão final e evidências: `docs/analises/2026-11-28-ia03-fixtures-revisao.md`.

### Revisão independente B2.2 — 28/11/2026
- [x] Executar 23 testes novos (aprovados) e prova raster real (exit 0, artefatos separados); reproduzir 2 conflitos legados (7 aprovados/2 falhas).
- [x] Adicionar reproduções de dois bloqueios: imagem anterior continua enviável após falha de tarja (P1); motivador não usa modo documental no OCR (P2). Lote não aprovado. Relatório `docs/analises/2026-11-28-ia03-b2-2-revisao.md`.
- [x] Antigravity corrigir P1 e P2 mantendo testes existentes (`docs/prompts/2026-11-28-antigravity-ia03-b2-2-correcao.md`):
  - **P1:** invalidação síncrona de confirmação + bitmap antes do `await` (`revisaoArquivoIA.js`, `revisaoArquivoEdicao.js`, `PainelRevisaoArquivoIA.jsx`, `redacao/page.js`, `adaptacoes/page.js`), preservação de retângulos + botão explícito `Tentar gerar prévia achatada novamente`, guarda monotônica contra conclusão obsoleta (edição sucessiva, sessão, operação ou conta).
  - **P2:** `handlerExtrairOCR.js` mantém `finalidade: 'motivador'` no snapshot e aciona `executarOCR` com `{ finalidade: 'documento' }`, preservando `'redacao'` e modelos/fallback.
  - **Validações (RED -> GREEN):** reproduções preservadas por SHA-256 (`RevisaoArquivoB22FalhaTarja.test.jsx` `1/1`, `ia_ocr_motivador_b22_revisao.test.js` `1/1`), novo `RevisaoArquivoB22Correcoes.test.jsx` (`4/4`), lote `19/19` arquivos (`142/142` testes, `exit 0`), raster real Chrome + Sharp (`exit 0`), `eslint` `0` erros (`exit 0`), `git diff --check` `exit 0`, assertivas AST `0` alteradas (`exit 0`), `next build` `exit 0`. Testes legados de upload preservados intocados (`7 passed | 2 failed` em `UploadVisual.test.jsx` e `CriacaoSegura.test.jsx`). Relatório atualizado em `docs/analises/2026-11-28-ia03-b2-2-conclusao.md`.
- [x] Revisar correções P1/P2 independentemente: 29 testes aprovados, lint sem erros (3 avisos), raster real exit 0 após corrigir só limpeza da cópia do script de evidência; gate/testes antigos preservados. Segunda revisão em `docs/analises/2026-11-28-ia03-b2-2-revisao.md`.
- [x] Receber autorização restrita e adaptar somente fixtures/passos dos dois cenários antigos de upload e expectativa do preparador local em Adaptações; 9 testes direcionados aprovados. Baseline AST preservado com única substituição autorizada explicitamente normalizada; evidências em `docs/evidencias/2026-11-28-ia03-b2-2-fixtures/`.
- [x] Concluir suíte completa após adaptação autorizada B2.2: 2520 aprovados, 11 ignorados, zero falhas; exit 0 (540 arquivos aprovados, 5 ignorados). B2.2 aprovado tecnicamente localmente no escopo dos dois módulos; consumidores B3 e decisão RN-73 permanecem pendentes. Gate fechado e sem publicação.

### B3 — Consumidores legados (28/11/2026)
- [x] Confrontar oito consumidores iniciais com o código; separar materiais pedagógicos, importações identificáveis e caminhos já locais. Spec `specs/IA_CONSUMIDORES_B3_SPEC.md`.
- [x] Preparar B3.1 (calendário, materiais de atividades, gerador de questões e importação anual): plano `docs/plans/2026-11-28-ia03-consumidores-b3-1.md`, repasse `docs/prompts/2026-11-28-antigravity-ia03-b3-1.md`. Somente documentação nesta rodada; execução manual no Antigravity não confirmada.
- [x] Antigravity implementar B3.1 (`docs/prompts/2026-11-28-antigravity-ia03-b3-1.md`):
  - **Restrição de formatos e hook compartilhado:** `validarArquivoBrutoParaPreparacao` (`frontend/src/dominio/ai/revisaoArquivoIA.js`) e `prepararArquivoLocalParaRevisao` (`frontend/src/infraestrutura/documentos/preparacaoLocalArquivo.js`) com `{ permitirImagens, extensoesPermitidas }` sem ampliar formatos originais (`ImportarPlanoAnual` `permitirImagens: false`, `['pdf', 'docx', 'txt', 'md']`); criado `frontend/src/hooks/ai/useRevisaoArquivoOCR.js` (isolamento por conta via `obterContaAtualIA()` e `contaId`, `chaveContexto`, versão/operação e cancelamento em troca de conta/contexto/arquivo).
  - **Quatro consumidores migrados:** `ImportPlanejamentoModal.jsx`, `AtividadeForm.jsx` (vínculo `materialId` + `versaoMaterial`, troca de atividade e remoção impedindo recriação zumbi e omitindo `_aguardandoRevisaoVisual`/base64 do payload), `GeradorIAQuestoes.jsx` e `ImportarPlanoAnual.jsx`. Texto digital/PDF digital curto permanecem locais; OCR revisado envia bitmap achatado com `finalidade: 'documento'` somente sob confirmação explícita sem auto-gerar, auto-estruturar ou auto-salvar.
  - **Validações locais pós-edição final:** `tests/unit/components/ConsumidoresOCRB31.test.jsx` (`11/11` testes RED → GREEN); suíte focada de regressão `27/27` arquivos (`150/150` testes, `exit 0`); `eslint` `0` erros (2 avisos preexistentes de `<img>` em `AtividadeForm.jsx`, `exit 0`); `next build` (`exit 0`, `50/50`); verificador AST `0` assertivas alteradas (`exit 0`); `git diff --check` limpo (`exit 0`); `verificar-raster.mjs` imprimiu todas as asserções de pixel (`caso1MouseZoom15`, `caso2TouchZoom20`, `caso3ExifOrient6`), saindo com código `1` apenas no `rmdir .../Default` (`ENOTEMPTY`) do diretório temporário do Chrome no `finally`.
  - **Suíte completa preservando testes legados (`cd frontend && npm test`):** `536 passed | 5 failed | 5 skipped (546)` arquivos e `2526 passed | 5 failed | 11 skipped (2542)` testes; as 5 falhas são exclusivamente conflitos esperados de testes legados intocados que mockam `@/utils/atividades/documentExtractor` (`MaterialFalhaSeguro.test.jsx`, `MaterialVisual.test.jsx`, `ImportPlanejamentoSeguro.test.jsx`, `CorrecoesRevisaoInterface.test.jsx`, `GeradorIA.test.jsx`). Relatório e mapeamento completo para autorização futura em `docs/analises/2026-11-28-ia03-b3-1-conclusao.md`.
- [x] Revisar B3.1 independentemente: 11 novos aprovados, mas duas reproduções falham (arquivo de A enviado após mudança para B antes da confirmação; segunda página enviada após troca durante OCR sem rerender). Cinco conflitos legados confirmados (8 aprovados/5 falhas). Lote não aprovado; `docs/analises/2026-11-28-ia03-b3-1-revisao.md`.
- [x] Antigravity corrigir propriedade da sessão visual e validação de conta/contexto antes de cada página (`docs/prompts/2026-11-28-antigravity-ia03-b3-1-correcao.md`):
  - `useRevisaoArquivoOCR.js` vincula sessão visual imutavelmente à origem (`{ contaSessao, contaProp, chaveContexto }`), falha fechado sem sessão central verificada (`obterContaAtualIA()`), valida compatibilidade de namespace (`firebase:` vs `django:`) para que prop explícita não mascare troca/divergência real e preserva `contaEsperada` da origem sem reatribuir arquivo antigo.
  - `orquestradorOCRRevisado.js` (`enviarPaginasRevisadasParaOCR`) aceita `validarContinuacao` verificado antes/após `obterHeaders`, antes de cada `fetch` e após `await fetch`/`response.json()`, interrompendo páginas seguintes em qualquer invalidação sem alterar uso legado B2.2.
  - Validações pós-edição final: `ConsumidoresOCRB31IsolamentoRevisao.test.jsx` (`2/2`, SHA-256 intacto) + `ConsumidoresOCRB31IsolamentoCorrecoes.test.jsx` (`7/7` novos RED → GREEN) + `ConsumidoresOCRB31.test.jsx` (`11/11`, SHA-256 intacto); suíte focada `30/30` arquivos (`167/167` testes, `exit 0`); ESLint `0` erros (2 avisos pré-existentes); `next build` `exit 0` (`50/50`); AST `0` assertivas alteradas; `git diff --check` limpo; `npm test` `538 passed | 5 failed | 5 skipped (548)` arquivos e `2535 passed | 5 failed | 11 skipped (2551)` testes (mesmos 5 conflitos legados intocados). Atualizado `docs/analises/2026-11-28-ia03-b3-1-conclusao.md`.
- [x] Correções B3.1 revalidadas e autorização específica das cinco fixtures recebida; adaptação e suíte final registradas abaixo. Gate fechado, sem publicação.
- [ ] B3.2: planejar importação local determinística de nomes/notas, preservando associação, zero, escala e bimestre. Revisão visual não resolve envio de nomes/notas necessário aos importadores atuais.
- [ ] B3.3: completar inventário e decidir migração RN-73/exigência global nas rotas. Não ativar nesta etapa. Minimização textual dos endpoints restantes e decisão contratual C continuam pendentes; gate fechado, sem publicação.

### Segunda revisão B3.1 — 28/11/2026
- [x] Revalidar correções de isolamento: 20 testes B3.1/reproduções/correções e 14 regressões B2.2 aprovados; lint/diff check exit 0, gate preservado. Correções aprovadas localmente. Relatório `docs/analises/2026-11-28-ia03-b3-1-revisao.md`.
- [x] Autorização restrita recebida para fixtures/passos de revisão e três expectativas de extrator nos cinco cenários; adaptação e verificação AST concluídas. Demais verificações preservadas; resultado completo abaixo.

### Adaptação autorizada das fixtures B3.1 — 28/11/2026
- [x] Receber autorização específica e adaptar somente fixtures de preparação/OCR/sessão e passos dos cinco cenários listados na segunda revisão. Três expectativas de extrator substituídas de forma delimitada; demais asserções preservadas por verificador AST.
- [x] Validar cinco arquivos direcionados: 13 testes aprovados; diff check exit 0. Baseline/cópias anteriores/verificador em `docs/evidencias/2026-11-28-ia03-b3-1-fixtures/`.
- [x] Concluir suíte completa B3.1: 2540 testes aprovados, 11 ignorados, zero falhas; exit 0 (543 arquivos aprovados, 5 ignorados). B3.1 aprovado tecnicamente localmente. B3.2/B3.3/C permanecem pendentes; gate fechado, sem publicação.

### B3.2 — Importações identificáveis locais (28/11/2026)
- [x] Confrontar importação de alunos, planilhas, OCR local e domínio de simulado. Separar B3.2a (alunos) de B3.2b (notas). Spec `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md`.
- [x] Preparar repasse B3.2a `docs/prompts/2026-11-28-antigravity-ia03-b3-2a.md` e plano `docs/plans/2026-11-28-ia03-alunos-locais-b3-2a.md`. Somente documentação nesta rodada; execução manual não confirmada.
- [x] Antigravity implementar B3.2a (`docs/prompts/2026-11-28-antigravity-ia03-b3-2a.md`):
  - **Domínio puro, leitura local e serviço (`importacaoAlunosLocal.js`, `leitorDocumentoLocalOCR.js`, `importacaoAlunosLocalService.js`):** validação prévia (planilhas, PDF 15 MB, imagem 7 MB, até 10 páginas escaneadas), compatibilidade com `normalizeNome`/`cleanNome`, extração exclusiva de datas estruturadas válidas sem inferir de idade/matrícula, separação entre texto extraído / linhas descartadas / candidatos / já cadastrados / duplicados no arquivo / ambíguos, confirmação inicialmente desmarcada e invalidada por edição/contexto, leitura PDF por página (preservando texto curto/misto sem chamar Tesseract em páginas digitais e encerrando `canvas`/`worker`/`pdf.destroy`), zero uso de IA externa ou `/api/*`.
  - **Consumidor migrado (`ImportModal.jsx`):** desconectado de `utils/diario/importIA.js` (mantido intacto como risco residual inventariado), preserva `importarXlsxOuCsv` e callback `{ nome, dataNascimento? }`, adiciona colagem local revisável, tentativa manual explícita em erro sem provedor externo, origem imutável (`{ contaSessao, contaProp, turmaId }`) verificada entre páginas e na confirmação mesmo sem rerender, bloqueio contra concorrência zumbi e zero persistência extra em `localStorage`.
  - **TDD e evidências pós-edição final:** `importacao_alunos_local_b32.test.js` (`5/5`), `importacao_alunos_local_b32.test.js` integração (`6/6`), `ImportacaoAlunosLocalB32.test.jsx` (`5/5`); regressão focada `21/21` arquivos (`146/146` testes, `exit 0`); ESLint `0` erros (`exit 0`); `next build` (`exit 0`, `50/50`); `git diff --check` (`exit 0`); suíte completa `cd frontend && npm test` **`546 passed | 5 skipped (551)` arquivos, `2556 passed | 11 skipped (2567)` testes, `0` falhas (`exit 0`)**. Prova real Chrome headless + Web Worker CDP (`docs/evidencias/2026-11-28-ia03-b3-2a-ocr/verificar-ocr-local.mjs`, `exit 0`): `tesseract.js@7.0.0` leu localmente os 3 nomes fictícios impressos e datas (`ANA CLARA MENDES 1503`, `BRUNO OLIVEIRA SANTOS 0704`, `CARLA BEATRIZ ROCHA 2207`) descartando cabeçalhos, com apenas downloads estáticos CDN (`GET`, sem query/PII/POST/API IA) registrados em `relatorio-ocr-local.json`. Relatório: `docs/analises/2026-11-28-ia03-b3-2a-conclusao.md`.
- [x] Revisar B3.2a: 16 testes entregues aprovados, OCR real local/rede sintética exit 0 e lint limpo; duas reproduções falham (deseleção perdida ao editar outro candidato; nascimento manual impossível no payload). Lote não aprovado. Relatório `docs/analises/2026-11-28-ia03-b3-2a-revisao.md`.
- [x] Antigravity corrigir seleção persistente e validação `ddMM` (`docs/prompts/2026-11-28-antigravity-ia03-b3-2a-correcao.md`):
  - `importacaoAlunosLocal.js` passa a persistir `selecionadoExplicitamente` em `alternarSelecaoCandidato` e a preservá-lo em `recalcularCandidatos`/`atualizarCandidatoRevisao` ao editar, remover ou adicionar outro candidato, mantendo bloqueio de já cadastrados, deduplicação e invalidação de `confirmado`.
  - `validarDataNascimentoDDMM` e `normalizarDataNascimentoManual` validam dia/mês inclusive para 4 dígitos (`2902` válido; `3213`, `3002`, `3104` rejeitados sem inventar valor) em adicionar, editar e `extrairPayloadConfirmadoAlunos`, permitindo limpar/remover a data no `ImportModal.jsx` com feedback em `role="alert"`.
  - Validações pós-edição final: `importacao_alunos_b32_revisao.test.js` (`2/2`, SHA-256 intacto) + `importacao_alunos_b32_correcoes.test.js` (`4/4` novos RED → GREEN) + 3 arquivos B3.2a entregues (`16/16`, SHA-256 intacto); regressão focada `23/23` arquivos (`152/152`, `exit 0`); ESLint `0` erros (`exit 0`); `next build` `exit 0` (`50/50`); `git diff --check` (`exit 0`); suíte completa `cd frontend && npm test` **`548 passed | 5 skipped (553)` arquivos, `2562 passed | 11 skipped (2573)` testes, `0` falhas (`exit 0`)**. Atualizado `docs/analises/2026-11-28-ia03-b3-2a-conclusao.md`.
- [x] Revalidar correções B3.2a independentemente no chat principal: 22/22 testes do lote, suíte completa 2562 aprovados/11 ignorados/zero falhas (exit 0), lint dos quatro arquivos produtivos e diff check limpos; testes protegidos/helper XLSX/gate com hashes preservados. B3.2a aprovado tecnicamente localmente; relatório `docs/analises/2026-11-28-ia03-b3-2a-revisao.md`. Gate fechado, sem publicação.
- [ ] B3.2b: importação local de notas preservando domínio, escala, zero/ausência, bimestre e associação; fluxo atual (`importarSimuladoIA.js` / `ImportarSimuladoModal.jsx`) e helper legado `importIA.js` ainda permanecem como riscos residuais até migração/decisão.
- [ ] B3.3/C: contratos legados, exigência global/RN-73 e decisão contratual ainda pendentes. Gate fechado; sem publicação.

### B3.2b — Preparação da execução local de notas (28/11/2026)
- [x] Inspecionar modal, extrator legado, domínio RN-63, callback `TurmaView`/`useNotas` e leitor local B3.2a. Confirmado envio externo de nomes/notas ainda ativo no fluxo legado.
- [x] Especificar complemento executável em `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md`, plano `docs/plans/2026-11-28-ia03-notas-locais-b3-2b.md` e repasse `docs/prompts/2026-11-28-antigravity-ia03-b3-2b.md`. Somente documentação nesta rodada.
- [x] Receber autorização específica: somente mocks de extração e etapas necessárias de mapeamento/confirmação nos dois testes de componente `ImportarSimuladoModal.test.jsx` e `UploadSimuladoButton.test.jsx`; preservar todas as verificações existentes.
- [x] Antigravity executar B3.2b com TDD, evidência real/rede, regressões e suíte completa (aguardando revisão independente em `docs/analises/2026-11-28-ia03-b3-2b-conclusao.md`):
  - **Domínio puro, leitores e serviço (`importacaoSimuladoLocal.js`, `leitorPlanilhaSimuladoLocal.js`, ajuste aditivo `paginas` em `leitorDocumentoLocalOCR.js`, `importacaoSimuladoLocalService.js`):** validação prévia de lote (bimestre 1–4, planilhas/PDF 15 MB, imagens 7 MB, 10 páginas OCR), leitura bruta multiaba/CSV RFC-4180 sem selecionar aba/coluna silenciosamente e sem confiar em fórmula Excel cacheada, alerta para colunas suspeitas (`Total`/`Média`/`Atividade`/`Recuperação`) e menção a outro bimestre, bloqueio manual em OCR/texto com múltiplas notas, preservação de `0` vs. ausência e vírgula decimal sem conversão de escala, reuso integral de `prepararImportacaoSimulado`, exclusões explícitas persistentes e invalidação de confirmação em qualquer edição ou alteração de contexto.
  - **Consumidor (`ImportarSimuladoModal.jsx` e `TurmaView.jsx`):** desconectado de `utils/diario/importarSimuladoIA.js` (legado e seus testes mantidos intactos sem fallback), origem imutável (`contaSessao`, `contaProp`, `turmaId`, `bimestre`, `assinaturaArquivos`, `operacao`) revalidada sem depender de rerender, cancelamento abortando worker/leitura, guarda anti-duplo-clique e preservação de rascunho em erro sem persistência extra.
  - **TDD, adaptação autorizada e validações pós-edição final:** `importacao_simulado_local_b32.test.js` (`6/6`), `importacao_simulado_local_b32.test.js` integração (`5/5`), `ImportacaoSimuladoLocalB32.test.jsx` (`3/3`); regressões B3.2a/simulado/testes autorizados (`9/9` arquivos, `48/48` testes, com baseline/hashes e preservação 9/9 + 8/8 das asserções em `ImportarSimuladoModal.test.jsx` e `UploadSimuladoButton.test.jsx`); regressões Diário/autenticação (`5/5` arquivos, `17/17`); ESLint `--max-warnings=0` (`0` erros/warnings); `NODE_USE_SYSTEM_CA=1 npm run build` (`exit 0`, `50/50`); `git diff --check` (`exit 0`); hashes SHA-256 dos 15 arquivos protegidos idênticos; suíte completa `cd frontend && npm test` **`551 passed | 5 skipped (556)` arquivos, `2576 passed | 11 skipped (2587)` testes, `0` falhas (`exit 0`)**. Prova real Chrome headless + Web Worker CDP (`docs/evidencias/2026-11-28-ia03-b3-2b/verificar-notas-locais.mjs`, `exit 0`): planilha 2 abas e PNG impresso fictício lido por `tesseract.js@7.0.0` via serviço/domínio reais com `violacoesRede: []` e apenas GET estáticos de runtime/idioma OCR. Relatório: `docs/analises/2026-11-28-ia03-b3-2b-conclusao.md`.
- [ ] Revisar entrega B3.2b independentemente antes de aprovar. `importarSimuladoIA.js` e `importIA.js` legados seguem inventariados como risco residual; B3.3/RN-73/C e gate fechado (`habilitado: false`) permanecem pendentes, sem publicação.

### B3.2b — Revisão independente e correções P1/P2 (28–29/11/2026)
- [x] Confrontar implementação e autorização: 14 testes novos + 48 regressões aprovados, lint de seis arquivos limpo, 17 asserções autorizadas e 15 hashes protegidos preservados.
- [x] Reproduzir dois bloqueios em quatro cenários novos: parser promove coluna após campo vazio a nota (P1); mapeamento com colunas iguais escapa do catch e desmonta modal (P2). Relatório `docs/analises/2026-11-28-ia03-b3-2b-revisao.md`. Lote não aprovado; sem nova suíte completa nesta revisão por falhas já reproduzidas.
- [x] Antigravity corrigir P1 e P2 conforme `docs/prompts/2026-11-28-antigravity-ia03-b3-2b-correcao.md` (aguardando nova revisão independente):
  - **P1 (`importacaoSimuladoLocal.js`):** `parsearLinhaTextoSimulado` agora preserva `\t` antes da detecção de delimitadores e todas as colunas vazias em linhas com `;`, `|` ou `\t`, tratando `ANA LUCIA;;8`, `ANA LUCIA| |8`, `ANA LUCIA\t\t8` e demais linhas `>= 3` colunas como `tabela_ambigua` (nota bruta vazia e bloqueio até organização/correção explícita), aceitando pares válidos e ordinal opcional apenas em estrutura de 2 colunas.
  - **P2 (`ImportarSimuladoModal.jsx`):** substituído padrão com `transformar` dentro do updater React por `revisaoRef` + `definirRevisaoSincronizada`, executando validações de domínio de forma síncrona dentro de `try/catch` no manipulador de eventos; erro de colunas distintas exibe `role="alert"` recuperável, invalida `confirmado` se marcado e preserva o último mapeamento/rascunho válido e guardas de origem/conta.
  - **TDD e validações pós-edição final:** confirmados RED das reproduções (`4 failed`, `red-reproducoes.log`) e dos novos testes (`importacao_simulado_b32b_correcoes.test.js` + `ImportacaoSimuladoB32bCorrecoes.test.jsx`, `10 failed | 2 passed`, `red-novos.log`); após correção, GREEN em `7/7` arquivos B3.2b/reproduções/correções (`30/30` testes, `green-b32b-lote.log`), `14/14` arquivos de regressão B3.2a/simulado/Diário/autenticação (`65/65` testes, `green-regressoes.log`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check`, **17/17 hashes protegidos intactos** (`docs/evidencias/2026-11-28-ia03-b3-2b-correcao/baseline-hashes.txt`) e suíte completa `cd frontend && npm test` **`555 passed | 5 skipped (560)` arquivos, `2592 passed | 11 skipped (2603)` testes, `0` falhas (`exit 0`)**. Fronteira OCR/leitor/rede (`leitorDocumentoLocalOCR.js`, `leitorPlanilhaSimuladoLocal.js`, `importacaoSimuladoLocalService.js`) não foi alterada; mantém-se o alcance da prova Chrome/CDP anterior (`docs/evidencias/2026-11-28-ia03-b3-2b/`).
- [x] Revalidar correções B3.2b independentemente: 30 testes do lote aprovados; suíte completa 2592 aprovados, 11 ignorados, zero falhas (exit 0); lint limpo e 17 hashes protegidos intactos. Prova real OCR/planilha/rede reexecutada exit 0, somente três GET externos estáticos e `violacoesRede: []`. Aprovação técnica local em `docs/analises/2026-11-28-ia03-b3-2b-revisao.md`. B3.3/RN-73/C e helpers legados pendentes; gate fechado, sem publicação.

### B3.3a — Preparação de rotas públicas estritas (28/11/2026)
- [x] Confrontar chamadores atuais: Redação já usa correção textual revisada; OCR ativo migrado ao orquestrador; importadores do Diário locais; Studio bloqueia visão com headers explícitos vazios. Flags públicas ainda permissivas, helpers internos/legados permanecem.
- [x] Especificar contrato HTTP: revisão obrigatória no POST extrair/corrigir e recusa de imagem direta na correção, preservando fotos pelo fluxo em etapas. Spec `specs/IA_ROTAS_ESTRITAS_B3_3_SPEC.md`; plano/repasse B3.3a de 28/11.
- [x] Receber autorização específica para declarações nas fixtures HTTP de quatro arquivos e inversão de somente dois resultados do trecho legado sem revisão de B2.2; escopo detalhado na spec.
- [x] Antigravity executar `docs/prompts/2026-11-28-antigravity-ia03-b3-3a.md` (aguardando revisão independente em `docs/analises/2026-11-28-ia03-b3-3a-conclusao.md`):
  - Inventário estático repetido em `docs/evidencias/2026-11-28-ia03-b3-3a/inventario-consumidores.txt`: nenhum consumidor ativo sem revisão chama `/api/extrair` ou `/api/corrigir`; Estúdio mantém `{ headers: {} }`, Diário local B3.2a/b, helpers legados/internos (`importIA`, `importarSimuladoIA`, `generateCorrection`) preservados/inventariados e gate `/api/assistencia-ia` fechado (`habilitado: false`).
  - Rotas estritas ativadas: `frontend/src/app/api/extrair/route.js` (`exigirRevisaoArquivo: true`) e `frontend/src/app/api/corrigir/route.js` (`exigirRevisaoConteudo: true`).
  - TDD RED → GREEN (`tests/integration/ia_rotas_estritas_b33.test.js`, RED `EXIT:1` → `3/3` GREEN) + fluxos de consumidores (`tests/unit/components/RotasEstritasB33Fluxos.test.jsx`, `2/2`).
  - Adaptação autorizada das 5 fixtures/cenário (`tests/fixtures/revisaoRotasEstritasB33.js`, baselines/diffs e verificador AST TypeScript 100% preservado com exatamente 2 inversões autorizadas em `ia_ocr_revisado_b2_2.test.js`): lote integração estrita `10/10` (`98/98`, `final-integracao-b33a.log`), regressões B2/B3/RN-73/Estúdio `25/25` (`96/96`, `final-regressoes-consumidores.log`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check`, 17/17 hashes protegidos intactos e suíte completa `cd frontend && npm test` **`557 passed | 5 skipped (562)` arquivos, `2597 passed | 11 skipped (2608)` testes, `0` falhas (`exit 0`)**.
- [x] Revisão independente B3.3a concluída em 29/11/2026: 98 testes direcionados e suíte completa 2597 aprovados/11 ignorados/zero falhas (exit 0), lint/diff check limpos, 209 cadeias AST conferidas com somente duas inversões autorizadas e 17 hashes protegidos intactos. Aprovado tecnicamente localmente; relatório `docs/analises/2026-11-29-ia03-b3-3a-revisao.md`. B3.3b (demais endpoints/minimização textual), auditoria própria do parser servidor de documentos, helpers legados/internos e decisão contratual C pendentes; gate fechado (`habilitado: false`), sem publicação.

### B3.3b — Inventário e contenção inicial (29/11/2026)
- [x] Mapear fronteiras restantes em `specs/IA_FRONTEIRAS_RESTANTES_B3_3B_SPEC.md`. Inspeção encontrou quatro rotas de adaptações sem autenticação docente comum e editor visual com headers síncronos; não há evidência de incidente nesta auditoria.
- [x] Delimitar B3.3b1: auth pré-I/O, respostas privadas/erros sanitizados, multipart limitado e editor com sessão verificada. Plano `docs/plans/2026-11-29-ia03-fronteiras-adaptacoes-b3-3b1.md`; repasse `docs/prompts/2026-11-29-antigravity-ia03-b3-3b1.md`. Somente documentação nesta rodada.
- [x] Receber autorização somente para fixtures de auth/headers em quatro testes de integração e mocks de sessão/headers em dois testes de editor, preservando asserções; lista exata na spec.
- [x] Antigravity executar B3.3b1 e devolver evidências para revisão independente (`docs/analises/2026-11-29-ia03-b3-3b1-conclusao.md`):
  - **Inventário:** `/api/adaptacoes/imagem-fallback` e `/api/adaptacoes/extrair-documento` sem chamadores ativos em `frontend/src/`; `/api/adaptacoes/imagem` e `/api/adaptacoes/verificar-imagem` consumidos apenas por `EditorVisualQuestao.jsx` (concluindo `professorId={user?.uid}` via `VisualizadorAtividadeAdaptada` e `PainelMontadorProvas`/`app/adaptacoes/page.js`).
  - **Implementação:** 4 POST de adaptações autenticados pré-I/O (`autenticarDocenteIA` + `respostaJsonPrivadaIA` + logs/erros sanitizados); `leituraMultipartLimitada.js` com orçamento real de corpo 16 MiB em stream (cancelamento em overflow mesmo sem/com `Content-Length` falso) + 15 MiB arquivo + PDF servidor controlado sem OCR; `EditorVisualQuestao.jsx` com `obterHeadersAutenticadosIA` assíncrono, origem imutável e revalidação entre cada `await` (sem afetar `exato`/`manter`).
  - **TDD & Verificações:** 3 novos arquivos (`ia_adaptacoes_fronteiras_b33b1.test.js` 8/8, `documento_orcamento_b33b1.test.js` 11/11, `AutenticacaoVisualB33b1.test.jsx` 9/9 = `28/28` pós-edição); 6 arquivos autorizados adaptados estritamente em auth/mocks (`39/39` com `ia_rotas_estritas_b33.test.js`, `114/114` asserções AST idênticas e 0 inversões); ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check`, 19/19 hashes protegidos/não autorizados `OK`; na suíte completa (`--maxWorkers=2`: `558 passed | 5 skipped (565)` arquivos, `2623 passed | 11 skipped (2636)` testes), falham exclusivamente os 2 testes não autorizados legados (`ProvaConcorrenciaVisual.test.jsx` e `TrocaDocumentoVisual.test.jsx`, preservados intocados, aguardando autorização para mock de sessão/headers). Na execução padrão sem limite de workers (`final-suite-completa.log`), outros 16 arquivos tiveram timeout transitório de 5000ms por contenção de CPU paralela e aprovaram `16/16` (`45/45`) quando reexecutados isoladamente (`final-reteste-timeouts.log`).
- [ ] B3.3b2–b5: revisão textual de calendário, agentes/histórico, gateway/correção de atividades e apresentações/voz. Minimização/revisão visual das rotas de imagem e backend/proxies também pendentes.
- [ ] Decisão contratual C e eventual limpeza de helpers legados separadas. Gate fechado; sem publicação.

### B3.3b1 — Revisão independente (29/11/2026)
- [x] Reexecutar 28 testes novos (aprovados), regressões (39 aprovados/duas falhas de fixtures), lint/diff check limpos, 114 cadeias AST preservadas e 19 hashes protegidos intactos.
- [x] Confirmar conflito dos dois testes antigos `ProvaConcorrenciaVisual`/`TrocaDocumentoVisual`, intocados; solicitar autorização específica de mocks assíncronos de sessão/headers. Autorização específica recebida em 29/11/2026 para somente esses mocks, preservando todas as asserções.
- [x] Reproduzir P2 adicional: abort durante parsing multipart ainda inicia extrator. Novo teste `tests/integration/documento_cancelamento_b33b1_revisao.test.js` em RED; lote não aprovado. Relatório `docs/analises/2026-11-29-ia03-b3-3b1-revisao.md`.
- [x] Corrigir implementação conforme `docs/prompts/2026-11-29-antigravity-ia03-b3-3b1-correcao.md`, preservar reprodução e revalidar; dois testes antigos com somente mocks de sessão/headers autorizados em 29/11/2026 (`docs/evidencias/2026-11-29-ia03-b3-3b1-correcao/` e Seção 7 de `docs/analises/2026-11-29-ia03-b3-3b1-conclusao.md`):
  - `leituraMultipartLimitada.js` + `extrair-documento/route.js` passam a propagar `AbortSignal` durante fallback `arrayBuffer`, `reqLocal.formData()` e `extractTextFromDocument`, revalidando antes/depois do parsing e descartando conclusão tardia em `499` (`REQUEST_ABORTED`) sem converter aborto em `400`/`200` (mantendo `401` pré-I/O e documentando ausência de `AbortSignal` interno no parser `documentExtractor.js`).
  - `documento_cancelamento_b33b1_revisao.test.js` preservado intacto (hash OK: RED `1 failed` → GREEN `1/1`); novos cenários em `documento_cancelamento_b33b1_correcao.test.js` (RED `2 failed` → GREEN `6/6`).
  - Somente mocks assíncronos de `@/utils/aiHeaders` adicionados em `ProvaConcorrenciaVisual.test.jsx` (`3/3` AST, 0 inversões) e `TrocaDocumentoVisual.test.jsx` (`3/3` AST, 0 inversões); `31/33` hashes protegidos/anteriores `OK`.
  - Pós-edição final: `final-lote.log` (`7/7`, `37/37`), `final-regressoes.log` (`15/15`, `118/118`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` e suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` (**`562 passed | 5 skipped (567)` arquivos, `2632 passed | 11 skipped (2643)` testes, `0` falhas, `exit 0`**).
- [x] B3.3b1 aprovado tecnicamente localmente após 2ª revisão independente em 29/11/2026: 37 testes direcionados e suíte completa com dois workers (2632 aprovados, 11 ignorados, zero falhas; exit 0), lint/diff check limpos, 120 cadeias AST e 31 hashes protegidos intactos. Relatório `docs/analises/2026-11-29-ia03-b3-3b1-revisao.md`; demais B3.3b2–b5/minimização visual/C pendentes, gate fechado (`habilitado: false`) e sem publicação.

### B3.3b2 — Preparação da revisão textual no Calendário (29/11/2026)
- [x] Inspecionar modal, rota, domínio de tópicos e cinco arquivos de teste relacionados; confirmado envio direto de texto/disciplina/ano sem declaração após OCR.
- [x] Delimitar cópia externa editável/confirmada antes de organizar, fonte preservada e salvamento separado. Spec `specs/IA_CALENDARIO_REVISAO_B3_3B2_SPEC.md`, plano `docs/plans/2026-11-29-ia03-calendario-revisado-b3-3b2.md` e repasse `docs/prompts/2026-11-29-antigravity-ia03-b3-3b2.md`. Somente documentação nesta rodada.
- [x] Receber autorização específica em 29/11/2026 para somente declarações nas duas fixtures HTTP e cliques de confirmação no teste UI, preservando todas as asserções; lista na spec. Implementação e revisão ainda pendentes.
- [x] Antigravity implementar B3.3b2 e devolver testes/evidências para revisão independente (`docs/analises/2026-11-29-ia03-b3-3b2-conclusao.md` e `docs/evidencias/2026-11-29-ia03-b3-3b2/`):
  - **Domínio:** `frontend/src/dominio/calendario/revisaoImportacaoIA.js` (`ia-revisao-calendario-b3.3b2-v1`, escopo `calendario-importacao`, limites 60000/200 sem truncamento silencioso, ano de 4 dígitos explícito, fallback `Geral`, projeção fechada e digest SHA-256 reutilizando `revisaoConteudoIA.js` intacto, além de alertas locais sem backtracking exponencial).
  - **Rota HTTP:** `frontend/src/app/api/calendario/importar/route.js` passa a exigir `validarDeclaracaoRevisaoCalendario` pré-provedor (recusando `400 CONTENT_REVIEW_REQUIRED` / `CONTENT_REVIEW_MISMATCH` com `private, no-store`/`nosniff`), projetar somente campos permitidos via `montarPromptCalendarioRevisado` e preservar auth pré-I/O, `SYSTEM_PROMPT`, formato JSON, validação de tópicos e erros sanitizados.
  - **UI:** `frontend/src/components/calendario/RevisaoImportacaoCalendario.jsx` + `ImportPlanejamentoModal.jsx` (cópia externa editável aberta sem auth/rede, fonte original intacta, confirmação inicialmente desmarcada e invalidada por edição/arquivo/contexto/sessão sem rerender, `contaEsperada` + `AbortSignal`, trava síncrona de duplo clique, cancelamento/fechar com `AbortController`, erro preservando fonte/cópia e salvamento separado sem persistir cópia externa).
  - **TDD & Verificações pós-edição final:** RED → GREEN em `calendario_revisao_b33b2.test.js` (5/5), `calendario_revisao_http_b33b2.test.js` (4/4) e `RevisaoTextualB33b2.test.jsx` (6/6) (`final-novos.log`: `3/3`, `15/15`); 3 fixtures autorizadas + OCR B3.1 (`final-autorizados-ocr.log`: `5/5`, `76/76`, com `100/100` asserções AST idênticas e 0 inversões em `verificacao-ast.txt` e `17/20` hashes protegidos `OK`); regressões Calendário/B2/B3.3a/b1 (`final-regressoes.log`: `15/15`, `66/66`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` e suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` com **`565 passed | 5 skipped (570)` arquivos, `2647 passed | 11 skipped (2658)` testes, `0` falhas (`exit 0`)**.
- [ ] Aguardando revisão independente de B3.3b2; demais B3.3b3–b5/minimização visual/C pendentes; gate fechado (`habilitado: false`) e sem publicação.

### B3.3b2 — Revisão independente e correção P1 (29/11/2026)
- [x] Confrontar entrega e autorização: 78 testes direcionados aprovados, lint/diff check limpos; 100 cadeias AST preservadas, 17 hashes protegidos intactos.
- [x] Reproduzir P1: trocar sessão antes de salvar ainda inicia `onSalvar`/`salvarPlanejamento` com prévia antiga; checagem de origem ocorre somente após write iniciado. Dois casos novos em `tests/unit/components/calendario/CalendarioSalvarSessaoB33b2Revisao.test.jsx` falham. Relatório `docs/analises/2026-11-29-ia03-b3-3b2-revisao.md`; lote não aprovado.
- [x] Antigravity corrigir P1 conforme `docs/prompts/2026-11-29-antigravity-ia03-b3-3b2-correcao.md` (`docs/evidencias/2026-11-29-ia03-b3-3b2-correcao/` e seção 6 de `docs/analises/2026-11-29-ia03-b3-3b2-conclusao.md`): `ImportPlanejamentoModal.jsx` passa a gravar `origemTopicosRef` imutável e validar conta/turma/ano antes de iniciar `onSalvar` ou `salvarPlanejamento` (preservando reprodução e demais testes com `19/19` hashes `OK`, `100/100` AST, `CalendarioSalvarOrigemB33b2Correcao.test.jsx` `6/6` GREEN, lote `23/23`, regressões `139/139`, ESLint `0` avisos, build `50/50` e suíte completa `--maxWorkers=2` com **`567 passed | 5 skipped (572)` arquivos / `2655 passed | 11 skipped (2666)` testes / `0` falhas, `exit 0`**).
- [x] Segunda revisão independente B3.3b2 concluída em 29/11/2026: 23 testes direcionados e suíte completa com dois workers (2655 aprovados, 11 ignorados, zero falhas; exit 0), lint/diff check limpos, 100 cadeias AST e 19 hashes protegidos intactos. Aprovado tecnicamente localmente; relatório `docs/analises/2026-11-29-ia03-b3-3b2-revisao.md`. Demais B3.3b/minimização visual/C pendentes, gate fechado (`habilitado: false`) e sem publicação.

### B3.3b3 — Agentes: isolamento antes da cópia externa (29/11/2026)
- [x] Inspecionar hook/contrato/UI/API: histórico e backup locais globais por agente sem conta; envio inclui últimos 50 registros sem revisão textual explícita. Inspeção estática, sem prova de incidente.
- [x] Separar B3.3b3a (propriedade de histórico/storage/operação) de B3.3b3b (cópia externa completa + declaração HTTP). Spec `specs/IA_AGENTES_REVISAO_B3_3B3_SPEC.md`, plano `docs/plans/2026-11-29-ia03-agentes-historico-contas-b3-3b3a.md`, repasse `docs/prompts/2026-11-29-antigravity-ia03-b3-3b3a.md`. Apenas documentação nesta rodada.
- [x] Receber autorização específica para sessão/chaves de histórico/backup nos quatro testes de histórico listados na spec; manter todas as verificações de conteúdo/recuperação/retry/descarte.
- [x] Antigravity executar B3.3b3a com legado intacto/inativo e origem por conta/agente (`docs/analises/2026-11-29-ia03-b3-3b3a-conclusao.md` e `docs/evidencias/2026-11-29-ia03-b3-3b3a/`):
  - **Domínio:** `frontend/src/dominio/agentes/HistoricoConta.js` (chaves `agente_history_v2:${encodeURIComponent(contaCanonica)}:${agentId}` e `agente_history_backup_v2:${encodeURIComponent(contaCanonica)}:${agentId}`, separação `firebase:<uid>` vs `django:<id>`, rejeição fail-closed de sessão/agente inválido sem fallback global).
  - **Hook e UI:** `frontend/src/hooks/agentes/useAgentChat.js` (origem imutável por conta/agente/chave/versão, integração com `useOptionalAuth` e `sessaoClienteIA`, guarda pré-storage/send/retry/clear e pós-`await` inclusive sem rerender com trava `sessaoInvalidada`, `contaEsperada` da origem, `AbortController`, trava síncrona contra duplo clique e StrictMode), `ChatWindow.jsx` (rascunho isolado por conta, bloqueio/aviso sem sessão e remount de ações por conta/agente) e `AcoesConversa.jsx` (validação de sessão antes da exportação TXT).
  - **TDD & Verificações pós-edição final:** `final-novos.log` (`3/3`, `15/15`: `agentes_historico_conta_b33b3.test.js` `5/5`, `IsolamentoHistoricoB33b3.test.jsx` `8/8`, `ContaAtivaChatB33b3.test.jsx` `2/2`); `final-agentes-api.log` (`14/14`, `117/117`); `final-regressoes-b2-b3.log` (`18/18`, `95/95`); `47/47` cadeias AST idênticas (`0` inversões) nos 4 testes autorizados; `16/16` hashes protegidos `OK`; ESLint `--max-warnings=0` (`exit 0`); `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`, `exit 0`); `git diff --check` limpo; suíte completa `--maxWorkers=2 --passWithNoTests` com **`570 passed | 5 skipped (575)` arquivos, `2670 passed | 11 skipped (2681)` testes, `0` falhas (`exit 0`)**.
- [x] B3.3b3a P2 corrigido em 29/11 (`docs/evidencias/2026-11-29-ia03-b3-3b3a-correcao-copia/` e seção 6 de `docs/analises/2026-11-29-ia03-b3-3b3a-conclusao.md`): `ChatWindow.jsx` propaga `validarSessaoAtiva` até `MessageBubble` e `CopiarRespostaBotao.jsx`; `CopiarRespostaBotao.jsx` revalida origem antes de `navigator.clipboard.writeText` e descarta feedback assíncrono em instância obsoleta ou desmontada (`CopiaContaObsoletaRevisaoB33b3.test.jsx` intacto `3/3` GREEN + `CopiaFeedbackObsoletoB33b3Correcao.test.jsx` `6/6` GREEN; `final-agentes-api.log` `16/16` = `125/125`; ESLint `--max-warnings=0`; build `50/50`; `27/27` hashes `OK`; `47/47` AST `0` inversões; suíte completa `--maxWorkers=2` com **`572 passed | 5 skipped (577)` arquivos / `2679 passed | 11 skipped (2690)` testes / `0` falhas, `exit 0`**).
- [x] Segunda revisão independente B3.3b3a aprovada localmente em 29/11: reprodução anterior intacta verde; focados 125/125; suíte completa 2679 aprovados, 11 ignorados, zero falhas (194,46 s, exit 0); build 50/50, lint limpo, hashes 27/27, AST 47/47, diff check limpo. Relatório `docs/analises/2026-11-29-ia03-b3-3b3a-segunda-revisao.md`; evidências próprias na pasta de mesmo sufixo.
- [ ] Próxima etapa B3.3b3b (cópia externa completa + declaração HTTP em `/api/agentes`). Recuperação legada explícita, gateway/atividades/apresentações/voz/minimização visual/C continuam pendentes; gate fechado (`habilitado: false`), sem publicação.

### B3.3b3b — Cópia externa completa dos agentes (execução — 29/11/2026, aguardando revisão independente)

- [x] Especificar cópia editável integral, originais preservados, confirmação por envio/retry, origem imutável e declaração HTTP vinculada ao snapshot. Spec `IA_AGENTES_COPIA_EXTERNA_B3_3B3B_SPEC.md`; plano `docs/plans/2026-11-29-ia03-agentes-copia-externa-b3-3b3b.md`; prompt `docs/prompts/2026-11-29-antigravity-ia03-b3-3b3b.md`.
- [x] Autorização específica registrada em 29/11/2026 (“autorizo”): somente preparação/confirmação dos cinco arquivos de histórico e declarações nas três fixtures HTTP identificadas na spec; em ia_rotas_autenticacao, somente PAYLOAD_AGENTES. Todas as verificações existentes preservadas. Repasse liberado para implementação pelo Antigravity.
- [x] Antigravity implementar B3.3b3b (`docs/analises/2026-11-29-ia03-b3-3b3b-conclusao.md` e `docs/evidencias/2026-11-29-ia03-b3-3b3b/`):
  - **Domínio:** `frontend/src/dominio/agentes/RevisaoConversaIA.js` (`ia-revisao-agentes-b3.3b3b-v1`, escopo `agentes-conversa`, janela até 50 mensagens sem truncamento, contagem UTF-8 de envelope <= 256 KiB, snapshot canônico exato reutilizando `revisaoConteudoIA.js` intacto, validação servidor `CONTENT_REVIEW_REQUIRED` / `CONTENT_REVIEW_INVALID` / `CONTENT_REVIEW_MISMATCH` e alertas locais O(n)).
  - **Hook e UI:** `frontend/src/hooks/agentes/useAgentChat.js` (preparo local em `sendMessage`/`retryLastMessage` sem rede/I/O, confirmação/edição/cancelamento com origem imutável e guardas sem rerender, transporte único em `confirmarEnvioRevisado` persistindo apenas pergunta original sem duplicar em retry), `RevisaoEnvioAgente.jsx` *(novo)* e `ChatWindow.jsx` (restauração apenas na conta ativa ao cancelar).
  - **Rota HTTP:** `frontend/src/app/api/agentes/route.js` valida `validarDeclaracaoRevisaoAgentes` após `INVALID_MESSAGES` e antes de `callAI`, com `SYSTEM_PROMPTS` preservado byte a byte (`89f75d946c52be6f8133a346aaf1f0ea67df2ffa1f336c8ab3cabb1eeca31e72`).
  - **TDD & Validações pós-edição final:** `red-dominio.log`/`green-dominio.log` (`5/5`), `red-cliente.log`/`green-cliente.log` (`4/4`), `red-rota.log`/`green-rota.log` (`3/3`); 8 adaptações autorizadas + `tests/fixtures/revisaoAgentesIA.js` com `228/228` cadeias AST idênticas sem normalização (`0` inversões) em `verificacao-ast.txt`; `final-focados.log` (`18/18`, `132/132`, `exit 0`); `17/17` hashes protegidos `OK`; ESLint `--max-warnings=0` (`exit 0`); `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`, `exit 0`); `git diff --check` limpo; suíte completa `--maxWorkers=2 --passWithNoTests` com **`575 passed | 5 skipped (580)` arquivos, `2691 passed | 11 skipped (2702)` testes, `0` falhas (`202.51s`, `exit 0`)**.
- [x] Revisão independente B3.3b3b (29/11) reproduziu P2: destino exibido não era revalidado após troca de provedor antes de confirmar ou durante espera de headers (`ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx`: 1 controle aprovado, 2 falhas; `docs/analises/2026-11-29-ia03-b3-3b3b-revisao.md`).
- [x] B3.3b3b P2 corrigido em 29/11 (`docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-provedor/` e seção 5 de `docs/analises/2026-11-29-ia03-b3-3b3b-conclusao.md`): `useAgentChat.js` captura `destinoOrigem = { provedor }` imutável na preparação e revalida pré-confirmação/persistência/headers e pós-`await obterHeadersAutenticadosIA` contra `x-user-ai-provider` efetivo, invalidando confirmação sem persistir pergunta, chamar `fetch` ou encerrar sessão global (`ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx` intacto `3/3` GREEN + `ProvedorDestinoB33b3bCorrecao.test.jsx` `4/4` GREEN; `final-focados.log` `20/20` = `139/139`; ESLint `--max-warnings=0`; build `50/50`; `34/34` hashes `OK`; `SYSTEM_PROMPTS` intacto; `228/228` AST `0` inversões; `git diff --check` limpo; suíte completa `--maxWorkers=2` com **`577 passed | 5 skipped (582)` arquivos / `2698 passed | 11 skipped (2709)` testes / `0` falhas, `exit 0`**).
- [ ] Aguardando 2ª revisão independente B3.3b3b pós-correção P2. Recuperação legada explícita, gateway/atividades (B3.3b4), apresentações/voz (B3.3b5), minimização visual e etapa contratual C continuam pendentes; gate fechado (`habilitado: false`), sem publicação.
# B3.3b3b — Resultado da segunda revisão independente (29/11/2026)

- [x] Verificar correção de troca de provedor: testes anteriores verdes; hashes protegidos 34/34 e lint limpos.
- [x] Remover aceitação de destino capturado nulo (confirmado na terceira revisão independente). Registro histórico da segunda revisão: Reprodução `DestinoAusenteRevisaoIndependenteB33b3b.test.jsx` falha: fetch ocorre sem destino conhecido na revisão. Focados atuais: 139 aprovados, 1 falha; lote não aprovado. Relatório `docs/analises/2026-11-29-ia03-b3-3b3b-segunda-revisao.md`.
- [x] Autorização específica recebida em 29/11/2026 (“autorizo”): somente getters locais de provedor nos quatro testes de histórico delimitados em `docs/prompts/2026-11-29-antigravity-ia03-b3-3b3b-correcao-destino-ausente.md`; retornar somente x-user-ai-provider: gemini, preservando todas as verificações.
- [x] Correção de destino ausente aplicada em 29/11 (`docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-destino-ausente/` e seção 6 de `docs/analises/2026-11-29-ia03-b3-3b3b-conclusao.md`): `frontend/src/hooks/agentes/useAgentChat.js` removeu todo caminho permissivo para `provedor === null` (preparação, `validarRevisaoPendenteVigente` e pós-`await obterHeadersAutenticadosIA`), mantendo histórico e sessão global preservados e permitindo recuperação após configurar provedor válido; os 4 getters autorizados retornam `'x-user-ai-provider': 'gemini'` sem chave/token (`diff-quatro-getters.patch`, `228/228` AST `0` inversões); `DestinoAusenteRevisaoIndependenteB33b3b.test.jsx` intacto (`1/1` GREEN) + `DestinoAusenteB33b3bCorrecao.test.jsx` (`4/4` GREEN); `final-focados.log` `22/22` (`144/144`), ESLint `--max-warnings=0`, build `50/50`, `32/32` hashes `OK`, `SYSTEM_PROMPTS` intacto, `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`579 passed | 5 skipped (584)` arquivos / `2703 passed | 11 skipped (2714)` testes / `0` falhas (`exit 0`)**.
- [x] Terceira revisão independente B3.3b3b aprovada localmente: 2703 testes aprovados/11 ignorados/zero falhas; focados 144/144; build 50/50, lint limpo, hashes 32/32, AST 228/228 e quatro getters exatos. Relatório `docs/analises/2026-11-29-ia03-b3-3b3b-terceira-revisao.md`. Recuperação legada explícita, gateway/atividades (B3.3b4), apresentações/voz (B3.3b5), minimização visual e etapa contratual C continuam pendentes; gate fechado (`habilitado: false`), sem publicação.

- [ ] Próxima etapa B3.3b4: inventariar gateway /api/maritaca e correção de atividades para revisão/minimização, antes de implementação.
- [x] B3.3b4 mapeado em 30/11: gateway genérico, correção multimodal, geração docente e aplicação de notas. Diagnóstico `docs/analises/2026-11-30-ia03-b3-3b4-mapeamento.md`. Divisão: b4a origem do resultado no hook; b4b revisão/fechamento do transporte externo.
- [x] Preparar B3.3b4a: `specs/IA_ATIVIDADES_ORIGEM_B3_3B4A_SPEC.md`, plano `docs/plans/2026-11-30-ia03-atividades-origem-b3-3b4a.md` e repasse `docs/prompts/2026-11-30-antigravity-ia03-b3-3b4a.md`. Somente documentação; sem alteração produtiva/testes.
- [x] Autorização específica recebida em 30/11/2026 (“Autorizo”): somente fixtures de sessão/contexto auth dos casos IA em PenalidadeLegada.test.jsx e useEntregasManual.test.jsx, preservando todas as verificações. Repasse atualizado e liberado para Antigravity.
- [x] Antigravity implementar b4a (`docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md` e `docs/evidencias/2026-11-30-ia03-b3-3b4a/`): `frontend/src/hooks/atividades/useEntregas.js` protege `corrigirEntrega` com sessão canônica sem bypass (`obterContaAtualIA` + `useOptionalAuth`), contexto/recorte/entrega/versão imutáveis, guarda pré-corretor, pós-`await corrigirAtividade`, pré/pós-`await setDoc` e `catch`/`finally` por `opId` + snapshot atualizado + log controlado sem conteúdo sensível; `OrigemCorrecaoIAB334a.test.jsx` (`7 failed | 1 passed (8)` RED → `8/8` GREEN), 2 fixtures autorizadas com `13/13` cadeias AST (`0` inversões, `diff-testes-autorizados.patch`), `final-focados.log` `41/41` (`137/137`), ESLint `--max-warnings=0`, build `50/50`, `17/17` hashes `OK`, `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`580 passed | 5 skipped (585)` arquivos / `2711 passed | 11 skipped (2722)` testes / `0` falhas (`246.15s`, `exit 0`)**.
- [ ] Aguardando revisão independente B3.3b4a. B4b (gateway `/api/maritaca`, revisão textual/multimodal e cancelamento de transporte externo), B5, legado de agentes, minimização visual e C continuam pendentes; gate fechado (`habilitado: false`), sem commit/push/deploy.
- [x] Registrar pedido de jogos “Aleatório progressivo” (30/11): reunir dificuldades do mesmo tema/origem autorizada, quantidade ou Usar todas, progressão fácil→médio→difícil, sem repetição. Spec `JOGOS_SELECAO_PROGRESSIVA_SPEC.md`; desenho `docs/plans/2026-11-30-jogos-aleatorio-progressivo-design.md`.
- [ ] Preparar contrato técnico/TDD e implementação do modo progressivo em salas e revisão autônoma, incluindo catálogo, API/serviço, capacidade de fases/rodadas, idempotência/retomada e composição exibida. Não aplicar cortes silenciosos em 10/24 questões; preservar modos fixos e manual. Listar/adaptar testes antigos somente com autorização específica. Recurso ainda não implementado e separado da revisão IA-03 B3.3b4a pendente.
- [x] Incidente prioritário de 30/11: reproduzir falha coletiva em Aula Gamificada e confirmar logs de produção HTTP 500 + banco `8 RESOURCE_EXHAUSTED: Quota exceeded` também no portal. Relatório `docs/analises/2026-11-30-incidente-aula-gamificada-cota.md`; sem reinício de sala, apagamento, cobrança ou publicação.
- [ ] Incidente: conferir quota/métrica/plano no painel Firebase, decidir capacidade com usuário e restabelecer serviço. Preparar otimização de polling/projeção (já existe backoff, mas estado relê participantes/respostas completos a cada consulta) com isolamento e TDD; tratar quota com mensagem específica e preservar respostas/idempotência. Ainda não resolvido; priorizar sobre revisão IA b4a e implementação progressiva sem perder suas pendências.
- [x] Incidente, evidência do painel recebida em 30/11: projeto dashboard-gestao-notas em Spark, cerca de 49 mil leituras frente à franquia de 50 mil, 313 gravações. Correlacionar com logs de cota, sem confundir número arredondado com contador exato ou gráficos de listeners com total de consultas Admin. Diagnóstico atualizado em `docs/analises/2026-11-30-incidente-aula-gamificada-cota.md`.
- [ ] Incidente: preparar e validar redução de leituras das salas (listas completas por cliente/polling) antes de novos recursos; preservar autorização, ranking, idempotência e respostas. Confirmar retorno após renovação/liberação de capacidade. Não ativar cobrança automaticamente.
- [x] Preparar contenção prioritária do incidente (30/11): `AULA_GAMIFICADA_COTA_CONTENCAO_SPEC.md` e `docs/prompts/2026-11-30-antigravity-incidente-cota-jogos.md`. Lote A local: quota 503/cooldown, polling 5 s/aba oculta; Lote B: medir e propor redução estrutural sem implementar schema ainda.
- [x] Antigravity executar Lote A com TDD e medições/proposta do Lote B (`docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md` e `docs/evidencias/2026-11-30-incidente-cota-jogos/`):
  - **Lote A local (5 arquivos):** `httpServidor.js` classifica conservadoramente `code: 8` + quota / `resource-exhausted` como `503 SERVICE_QUOTA_EXCEEDED` + `Retry-After: 60` + log controlado por operação sem código de sala/segredo; `api.js` propaga `retryAfterSeconds` e `quotaExceeded`; `useSalaGamificada.js` muda polling padrão para `5000 ms`, aplica cooldown `60 s` preservando estado/recibos, suspende polling com aba oculta e evita loop/concorrência em `reconectar()`; `SalaAlunoView.jsx` e `SalaDocenteView.jsx` recebem rótulo distinto para `conexao === 'indisponivel'`. Nenhum teste existente foi modificado; IA-03 B3.3b4a permanece intacto (`19/19` hashes `OK`).
  - **Medição estrutural Lote B (`aula_gamificada_medicao_leituras.test.js`, `medicao-leituras-lote-b.log`):** quantificou documentos retornados em 1/15/30/60 alunos (auth Firestore `0`, autorização aluno `3`, sala `1`, conteúdo `1`, `list(participantes)` `N`, `list(respostas)` `N×R`; em 30 alunos R5 = `185` docs/aluno e `68.784` leituras/min a `5 s`; em 60 alunos R5 = `365` docs/aluno e `267.144` leituras/min a `5 s`) e entregou proposta técnica de projeções materializadas separadas por papel + leitura direcionada (sem implementar schema).
  - **Validações pós-edição final:** RED `red-lote-a.log` (`7 failed | 2 passed`), GREEN `green-lote-a.log` (`9/9`), `final-focados.log` `37/37` (`142/142`), ESLint `--max-warnings=0`, build `50/50`, `19/19` hashes `OK`, `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`583 passed | 5 skipped (588)` arquivos / `2721 passed | 11 skipped (2732)` testes / `0` falhas (`209.11s`, `exit 0`)**.
- [ ] Aguardando revisão independente do Lote A + diagnóstico Lote B. Esta entrega **não recupera quota já consumida**; renovação diária/decisão de capacidade, implementação posterior do Lote B, validação em produção após restabelecimento, tratamento específico em `/api/aluno/login`/`boletim`, revisão independente IA-03 b4a, B4b/B5/legado/C e Aleatório progressivo continuam pendentes. Gate fechado (`habilitado: false`), sem cobrança/deploy/commit/push.
- [x] Revisão independente do lote anterior IA-03 B3.3b4a (30/11): apontou P1 em que IA atrasada sobrescrevia nota manual mais recente ou marcava erro sobre revisão humana observada no snapshot (`CorrecaoManualConcorrenteRevisaoB334a.test.jsx`: 2 falhas; `docs/analises/2026-11-30-ia03-b3-3b4a-revisao.md`).
- [x] Correção P1 IA-03 B3.3b4a executada em 30/11 (`docs/evidencias/2026-11-30-ia03-b3-3b4a-correcao-manual-concorrente/` e seção 5 de `docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md`): `frontend/src/hooks/atividades/useEntregas.js` captura `assinaturaEntregaRelevante` (entrada + correção/revisão), bloqueia resultado/erro após atualização humana ou mudança de resposta (preservando reprocessamento manual pré-existente e mudanças irrelevantes), distingue eco legítimo do próprio `setDoc` via `ehEcoDaPropriaEscritaIA` e invalida IA pendente em `overrideNota`/`corrigirManualmente` na mesma entrega sem mudar payloads/fórmulas; `CorrecaoManualConcorrenteRevisaoB334a.test.jsx` intacto (`2/2` GREEN) + `CorrecaoManualConcorrenteB334aCorrecao.test.jsx` (`4/4` GREEN) + `OrigemCorrecaoIAB334a.test.jsx` (`8/8` GREEN); `final-focados.log` `43/43` (`143/143`), ESLint `--max-warnings=0`, build `50/50`, `21/21` hashes `OK`, `13/13` AST (`0` inversões), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`585 passed | 5 skipped (590)` arquivos / `2727 passed | 11 skipped (2738)` testes / `0` falhas (`208.92s`, `exit 0`)**.
- [ ] Aguardando 2ª revisão independente IA-03 B3.3b4a pós-correção P1. Prioridade do incidente de cota em Aula Gamificada (e Lote B), revisão Lote A de cota, B3.3b4b, B5, Aleatório progressivo, legado e C permanecem pendentes e distintos; gate fechado (`habilitado: false`), sem commit/push/deploy.
- [x] Contenção de cota, revisão independente de 30/11: apontou P2 em que `reconectar()` ignorava `Retry-After` e disparava consulta imediata (`ReconexaoCotaRevisaoIndependente.test.jsx`: 1 falha; `docs/analises/2026-11-30-incidente-cota-jogos-revisao.md`) e registrou divergência de `useEntregas.js` referente ao lote paralelo IA-03 B3.3b4a P1.
- [x] Correção P2 de reconexão do Lote A executada em 30/11 (`docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-reconexao/` e seção 5 de `docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md`): `frontend/src/components/aula-gamificada/useSalaGamificada.js` remove `{ ignorarCooldown: true }`, preserva `erro`, `conexao = 'indisponivel'` e `cooldownAteMs` original em cliques repetidos (incluindo cooldown vindo de `enviarResposta`/`enviarComando`), garante timer único sem duplicar tentativa na expiração e mantém reconexão imediata em erro comum; zero testes existentes alterados e `useEntregas.js` mantido intacto no estado do lote paralelo IA-03 b4a P1 (`26/26` hashes `OK`); `ReconexaoCotaRevisaoIndependente.test.jsx` intacto (`1/1` GREEN) + `ReconexaoCotaCorrecao.test.jsx` (`3/3` GREEN) + `CotaPollingContencao.test.jsx` intacto (`6/6` GREEN); `final-focados.log` `39/39` (`146/146`), ESLint `--max-warnings=0`, build `50/50`, `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`587 passed | 5 skipped (592)` arquivos / `2731 passed | 11 skipped (2742)` testes / `0` falhas (`194.59s`, `exit 0`)**.
- [ ] Aguardando 2ª revisão independente da contenção Lote A pós-correção P2. Esta entrega **não recupera quota já consumida**; Lote B estrutural, renovação/capacidade em produção, 2ª revisão independente IA-03 b4a, B3.3b4b, B5, Aleatório progressivo, legado e C continuam pendentes e separados; gate fechado (`habilitado: false`), sem cobrança/deploy/commit/push.
- [x] Segunda revisão IA-03 B3.3b4a (30/11): reproduções P1 de sobrescrita manual passaram intactas; hashes 21/21, AST 13/13 e lint limpos; apontou P2 no eco de `erro_correcao` (`EcoErroCorrecaoRevisaoIndependenteB334a.test.jsx`: 1 falha; relatório `docs/analises/2026-11-30-ia03-b3-3b4a-segunda-revisao.md`).
- [x] Correção P2 IA-03 B3.3b4a executada em 30/11 (`docs/evidencias/2026-11-30-ia03-b3-3b4a-correcao-eco-erro/` e seção 6 de `docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md`): `frontend/src/hooks/atividades/useEntregas.js` adiciona `ehEcoDaPropriaEscritaErro` (exige `status === 'erro_correcao'` e todos os demais campos relevantes idênticos à baseline capturada) e parâmetro estruturado `ecoEsperado` (`{ tipo: 'ia', payload }` / `{ tipo: 'erro_correcao' }` somente quando `gravouErroCorrecao === true`), preservando guardas de sessão/recorte/concorrência e propagação do erro corrente sem alterar testes antigos; `EcoErroCorrecaoRevisaoIndependenteB334a.test.jsx` intacto (`1/1` GREEN) + `EcoErroCorrecaoB334aCorrecao.test.jsx` (`5/5` GREEN) + P1/origem (`14/14` GREEN); focados `45/45` (`149/149`), ESLint `--max-warnings=0`, build `50/50`, `25/25` hashes `OK`, `13/13` AST (`0` inversões), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`589 passed | 5 skipped (594)` arquivos / `2737 passed | 11 skipped (2748)` testes / `0` falhas (`210.31s`, `exit 0`)**.
- [ ] Aguardando 3ª revisão independente IA-03 B3.3b4a (sem autoaprovação). Cota/polling/Lote B em Aula Gamificada, B3.3b4b, B5, Aleatório progressivo, legado e C continuam pendentes e separados; gate `/api/assistencia-ia` fechado (`habilitado: false`), sem commit/push/deploy.
- [x] Segunda revisão da contenção (30/11): P2 de reconectar manual respeitando Retry-After corrigida; reprodução anterior e demais selecionados passaram (14/14), lint limpo; apontou corrida polling × quota (`CotaRespostaPollingConcorrenteRevisao.test.jsx`: 1 falha; relatório `docs/analises/2026-11-30-incidente-cota-jogos-segunda-revisao.md`; hashes 25/26 por `useEntregas.js` da frente IA paralela).
- [x] Correção P2 de corrida polling × quota do Lote A executada em 30/11 (`docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-corrida-polling/` e seção 6 de `docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md`): `frontend/src/components/aula-gamificada/useSalaGamificada.js` versiona eventos de quota (`versaoCota`), captura `versaoCotaInicio` no `executarCiclo` e impede que HTTP 200 ou erro comum tardios de consulta pré-quota cancelem `cooldownAteMs`, `erro` ou `conexao = 'indisponivel'` ou antecipem/dupliquem timers (extensão de prazo por nova cota substitui timer antigo; somente nova consulta válida pós-prazo restaura conexão; `enviarComando`/`enviarResposta` preservam erro de quota mais recente e reconexão manual imediata em falha comum sem cota é mantida); zero testes existentes alterados e `useEntregas.js` mantido intacto no estado paralelo IA-03 b4a P2 (`28/28` hashes `OK`); `CotaRespostaPollingConcorrenteRevisao.test.jsx` intacto (`1/1` GREEN) + `CotaPollingCorridaCorrecao.test.jsx` (`5/5` GREEN) + selecionados (`14/14` GREEN); focados Aula Gamificada `41/41` (`152/152`), ESLint `--max-warnings=0`, build `50/50`, `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`591 passed | 5 skipped (596)` arquivos / `2743 passed | 11 skipped (2754)` testes / `0` falhas (`201.59s`, `exit 0`)**.
- [x] Terceira revisão independente da contenção Lote A aprovada (registro detalhado abaixo); estado histórico da entrega: Esta entrega **não recupera quota já consumida em produção**; Lote B estrutural, restabelecimento/capacidade em produção, 3ª revisão independente IA-03 b4a, B3.3b4b, B5, Aleatório progressivo, legado e C continuam pendentes e separados; gate `/api/assistencia-ia` fechado (`habilitado: false`), sem cobrança/deploy/commit/push.
- [x] Terceira revisão independente IA-03 B3.3b4a aprovada localmente em 30/11: P1 de correção manual e P2 de eco de erro superadas; focados 149/149; suíte completa atual 2743 aprovados, 11 ignorados, zero falhas (209,50 s); build 50/50, lint limpo, AST 13/13. Hashes 24/25, única divergência em hook de jogos alterado por lote de cota paralelo, sem alteração dos protegidos de b4a. Relatório `docs/analises/2026-11-30-ia03-b3-3b4a-terceira-revisao.md` supera bloqueios históricos desse lote.
- [ ] Priorizar revisão independente específica da contenção de cota e Lote B estrutural/capacidade real. Depois seguir B3.3b4b (gateway/revisão multimodal/transporte), B5, progressivo, legado e C. Aprovação b4a não cancela transporte externo nem restaura cota; gate fechado, sem publicação/billing.
- [x] Terceira revisão independente da contenção Lote A aprovada localmente em 30/11: reconexão/corrida de cota corrigidas, reproduções intactas verdes; alvos 20/20; suíte completa 2743 aprovados/11 ignorados/zero falhas (185,02 s); build 50/50, lint/diff limpos, hashes 28/28. Relatório `docs/analises/2026-11-30-incidente-cota-jogos-terceira-revisao.md` supera bloqueios anteriores desse lote.
- [ ] Próxima prioridade atualizada em 01/12: Lote B implementado e revisado localmente; publicar/homologar quando autorizado no escopo específico, medir capacidade e retorno real de produção separadamente; Lote A não recupera quota consumida. IA b4a aprovado em frente própria; gateway b4b/B5/progressivo/legado/C pendentes, gate fechado, sem publicação/billing.
- [x] Lote B estrutural especificado em 30/11: `AULA_GAMIFICADA_LOTE_B_SPEC.md`, plano `docs/plans/2026-11-30-aula-gamificada-lote-b.md` e repasse `docs/prompts/2026-11-30-antigravity-aula-gamificada-lote-b.md`. Decisão: projeções/agregados internos versionados e atômicos, GET consistente/direcionado, autorização atual e bootstrap único de legado. Metas/capacidade ainda não medidas após implementação.
- [x] Autorização específica recebida em 30/11/2026 (“autorizo”): adaptar somente contador/categorias, preparação e expectativas de custo em `tests/unit/aula_gamificada_medicao_leituras.test.js`, preservando cenários 1/15/30/60 alunos e autenticação/autorização, contabilizando frio/quente sem ocultar preparação. Demais testes intocados; repasse atualizado e liberado para Antigravity.
- [x] Lote B implementado diretamente neste chat por autorização de 01/12/2026. Projeções/agregados atômicos, GET readOnly, bootstrap e reparo administrativo deliberado, autorização/recibos preservados. Medição: 30 alunos/5 rodadas, 185→6 docs aluno e 182→2 docente; resposta comum 7 leituras/6 escritas. Revisão independente sem bloqueios P1/P2, emulador SDK 3/3 e suíte 3.005 aprovados/14 ignorados, zero falhas. Relatório `docs/analises/2026-12-01-aula-gamificada-lote-b-conclusao.md` supera o diagnóstico inicial.
- [ ] Lote B: publicação específica e homologação autenticada real; medir contenção e definir frequência/transporte para aula longa. Emulador com 30 simultâneos exigiu 119 tentativas/18,5s. Cenário atual a5s não garante 50min no Spark. Sem billing, migração ou publicação automática neste lote. IA b4b/B5/progressivo/legado/C e Storage continuam separados.


## Jogos avaliativos e ciclo de salas — 30/11/2026
[x] Jogos avaliativos: portal, execução remota individual, reinício com nova aplicação e arquivamento implementados/validados localmente. 47 testes novos; suíte completa 2790 aprovados/11 ignorados/zero falhas, build 50/50 e revisão independente dos ajustes aprovados. Publicação e homologação real pendentes; seguir `JOGOS_ATIVIDADES_CICLO_SPEC.md`.


## Publicação consolidada — 30/11/2026
[x] Todas as mudanças locais publicadas: commit funcional 3703a55 em origin/master; Vercel READY no alias rotinadocente.vercel.app; regras Firestore publicadas; smoke público 10/10 e emuladores 12/12. Manter gates, cota/Lote B, Storage e homologação autenticada real pendentes. Registro: `docs/analises/2026-11-30-publicacao-consolidada.md`.


## Contador administrativo de consumo — 30/11/2026
- [x] Painel de consumo exclusivo do administrador: Monitoring Google, estimativas servidor/navegador, alertas e IA separada. Publicado em produção, implementação/revisão/testes/build e smoke7/7 aprovados (734ece8). `CONSUMO_ADMIN_SPEC.md`; relatório `docs/analises/2026-11-30-consumo-admin.md`.
- [x] 01/12: identificar recusa do proprietário: UID confirmado no Firebase Auth, e-mail não verificado; configurar allowlist administrativa do servidor, sem liberar perfil mutável nem verificar e-mail artificialmente.
- [ ] 01/12: confirmar primeira consulta autenticada do proprietário após republicação da versão estável com a configuração administrativa. Nenhum código local dos jogos incluído.
- [ ] Consumo por UID/ator/responsável: implementação local parcial recebida, correções e aprovação pendentes. Repasse original `docs/prompts/2026-12-01-antigravity-consumo-por-usuario.md`; manter Monitoring global, origem local e estimativas instrumentadas separados. Alinhar botão Dashboard à autorização do servidor e completar os critérios da revisão abaixo.
- [ ] Atualização da revisão 01/12: implementação local de consumo/filtros recebida, **não aprovada**. Corrigir J1–J5 e C1–C3, completar aceites e homologação. Relatório `docs/analises/2026-12-01-revisao-jogos-filtros-consumo.md`; repasse único `docs/prompts/2026-12-01-antigravity-ajustes-revisao-jogos-consumo.md`. Suíte3033/14skip e build51/51 passam; duas reproduções independentes de UI falham. Sem publicação dos lotes.
- [ ] Segunda revisão01/12: **J1/J2/J4/J5/C3 encerrados nos cenários revisados; restam R2-J3, R2-C1 e R2-C2** (ordem de transação na nova versão remota, atribuição com dois professores/callbacks e limite inclusivo de período). Relatório `docs/analises/2026-12-01-segunda-revisao-jogos-consumo.md`; novo repasse `docs/prompts/2026-12-01-antigravity-ajustes-segunda-revisao.md`. Suíte3039/14skip, duas reproduções UI aprovadas, build51/51; não publicado. Homologação autenticada390px/rede lenta e validação SDK/rules continuam pendentes.
- [x] **Registro histórico — terceira revisão01/12:** revisão concluída com achado R3-C1 nas gravações diferidas, posteriormente corrigido e encerrado na quarta revisão abaixo. Relatório `docs/analises/2026-12-01-terceira-revisao-jogos-consumo.md`; repasse executado `docs/prompts/2026-12-01-antigravity-contexto-gravacoes-diferidas.md`. Suíte3045/15skip e build51/51 daquela rodada preservados como evidência histórica. Sem publicação.
- [x] **Quarta revisão01/12 — substitui o acompanhamento técnico anterior:** R3-C1 encerrado, nenhum novo bloqueio técnico reproduzido. Fontes aprovadas no escopo dos achados revisados; suite3049/15skip e quatro testes pertinentes de SDK/regras aprovados separadamente em emulador. Java portátil existente reutilizado sem instalação. Relatório `docs/analises/2026-12-01-quarta-revisao-jogos-consumo.md`. Sem publicação.
- [ ] **Acompanhamento após publicação autorizada:** homologar fluxo real autenticado em390px/rede lenta (professor, aluno, respostas e contador administrativo) e registrar resultados. Onze testes de emulador de outros fluxos não foram reexecutados nesta rodada; não declarar aprovação global da infraestrutura.
- [x] **Publicação expressamente autorizada01/12:** implementação `31b5c69` enviada ao master, Vercel `dpl_6oUmkt2Wxm4HdxPbaKoSjsST5yuM` READY e alias público atualizado. Smoke10/10 aprovado; páginas200 e APIs privadas401/no-store. Relatório `docs/analises/2026-12-01-publicacao-jogos-consumo.md`. A autorização posterior permitiu publicar; homologação real autenticada390px/rede lenta permanece pendente como acompanhamento, sem alegação de que já ocorreu.
- [ ] Confirmar primeira consulta autenticada do administrador em produção e chegada de eventos de uso real. Atribuição histórica indisponível; Lote B de redução de leituras segue separado.

## Incidente urgente de jogos avaliativos — 01/12/2026
- [x] Registrar relatos e preparar repasse delimitado ao Antigravity: `JOGOS_AVALIATIVOS_URGENTE_SPEC.md`, plano e prompt `docs/prompts/2026-12-01-antigravity-jogos-avaliativos-urgente.md`. Investigação inicial distingue evidência estática e reprodução pendente.
- [ ] P0: quiz/experiência correta, reset2D, confirmação/latência Heróis, fluxo completo atividade/notas no Diário e consumo em duas turmas; preservar Lote B local ainda não publicado. Nenhuma correção deste novo lote executada neste repasse.
- [ ] P1: relatório parcial/final na sala e edição completa com versionamento seguro após início/respostas. Não bloquear entrega operacional P0 por edição avançada.
- [ ] Após entrega externa: revisão independente, homologação sintética professor/alunos/rede lenta, orçamento completo e preparação da publicação específica. Não alterar salas/notas reais para testar, billing ou banco.

## Revisão urgente + filtros — 01/12/2026
- [x] Revisão independente da entrega urgente:14testes focados passaram, porém6achados confirmados impedem aprovação (P1 perda de rascunho e atividades ausentes; P2 DTO/editor, delete participante, validação de prazo e fuso). Relatório `docs/analises/2026-12-01-jogos-avaliativos-urgente-revisao.md`.
- [ ] Corrigir6achados e devolver reproduções/regressões verdes; não publicar entrega atual.
- [x] Especificar filtros solicitados em todas preparações de jogos e revisão autônoma: série/ano, disciplina, conteúdo/busca, seleção preservada, catálogo/seleção servidor e compatibilidade legada; `JOGOS_FILTROS_SERIE_CONTEUDO_SPEC.md`.
- [ ] Antigravity implementar correções e filtros, usando `docs/prompts/2026-12-01-antigravity-correcao-urgente-filtros.md`; recurso de filtros ainda não implementado nesta revisão. Revisão/públicação após validação; upgrade Firebase não verificado nem alterado aqui.
- [x] Repasse P2 (`2026-12-01-antigravity-ajustes-revisao-jogos-consumo.md`): J1–J5, C1–C3, UI de período/módulos e botão `Dashboard` alinhado ao servidor implementados e validados localmente (`docs/analises/2026-12-01-jogos-avaliativos-urgente-conclusao.md`, seção 4). Homologação em navegador real autenticado e publicação seguem pendentes de aprovação final.
- [ ] Ajustes segunda revisão (`2026-12-01-antigravity-ajustes-segunda-revisao.md`): R2-J3, R2-C1 e R2-C2 corrigidos e validados localmente com novos testes e reproduções (`docs/analises/2026-12-01-jogos-avaliativos-urgente-conclusao.md`, seção 5). Aguardando nova revisão independente, emulador Firestore (Java indisponível neste ambiente) e homologação em navegador real autenticado (390px/rede lenta) antes de qualquer publicação.
- [ ] Ajuste terceira revisão R3-C1 (`2026-12-01-antigravity-contexto-gravacoes-diferidas.md`): contexto validado preservado no buffer de `EstadoLeituraService.js` até o flush após commit (`docs/analises/2026-12-01-jogos-avaliativos-urgente-conclusao.md`, seção 6). Aguardando nova revisão independente, execução em emulador Firestore (Java indisponível neste ambiente) e homologação autenticada em navegador real (390px/rede lenta) antes de qualquer publicação.
- [ ] Lote A — Todos os níveis · progressivo no Revisar sozinho (`2026-12-02-antigravity-questoes-multijogo-progressivo.md`): domínio, servidor, projeções e UI implementados localmente e validados (`docs/analises/2026-12-02-lote-a-progressivo-conclusao.md`). Aguardando revisão independente, emulador e homologação autenticada em 390px/rede lenta; Lote B (adaptação automática multijogo) segue separado para a etapa seguinte.


## 02/12/2026 — Liberação das questões existentes para Revisar sozinho
- [x] Solicitação do proprietário executada em produção: 54 questões revisadas (51 múltipla escolha e 3 pares) acessíveis às matrículas das 11 turmas ativas; 39 atualizadas e 15 já liberadas preservadas.
- [x] Prévia pelo serviço existente, backup privado de metadados, controle de revisão, conteúdo íntegro54/54 e catálogo de vínculo ativo confirmado54/54, sem gabarito público.27 testes/3 arquivos aprovados.
- [x] Operação documentada em `docs/analises/2026-12-02-liberacao-revisao-autonoma.md`. Sem alteração de código, notas ou bancos de outros professores; nenhuma implantação necessária.


## 02/12/2026 — Todos os níveis e adaptação automática multijogo
- [x] Confirmar causa da ausência: UI e servidor ainda exigem dificuldade única; recurso progressivo continua não implementado. A liberação das54 questões não implementa composição mista.
- [x] Especificar adaptação automática da origem para formatos compartilhados dos nove jogos, na criação manual/IA/importação e prévia retroativa do acervo: `QUESTOES_MULTIJOGO_AUTOMATICAS_SPEC.md`. Originais e matrículas preservados; variantes geradas continuam revisáveis.
- [x] Preparar plano e repasse integrado `docs/prompts/2026-12-02-antigravity-questoes-multijogo-progressivo.md`; loteA imediato de dificuldade mista e loteB de variantes automáticas.
- [ ] Antigravity executar localmente com novos testes, sem mudar testes antigos sem autorização específica, sem IA real/dados de produção/commit/push/deploy; revisão independente após entrega. Nenhum dos dois recursos está implementado ou publicado nesta etapa de especificação.

- [ ] Envio ao Antigravity: repasse pronto em arquivo; envio direto tentado em02/12, mas o controle do aplicativo falhou ao iniciar captura de áudio/vídeo (ScreenCaptureKit3811). Nenhuma mensagem foi enviada; entregar o arquivo de prompt ao executor.

## 02/12/2026 — Revisão independente do Lote A progressivo
- [x] Receber e revisar Lote A local, substituindo o estado anterior de “não implementado”: fonte e novos testes presentes, ainda não publicados. Relatório `docs/analises/2026-12-02-lote-a-progressivo-revisao.md`.
- [x] Validar suíte 3062 aprovados/15 ignorados, build exit0, lint zero erros/dois avisos e diffcheck. Plataforma 1/25/26/60 concluída sem perda/duplicação em fixtures sintéticas.
- [x] Corrigir R1, R2 e R3 (`docs/prompts/2026-12-02-antigravity-progressivo-correcao-r1.md`, relatório `docs/analises/2026-12-02-lote-a-progressivo-conclusao.md` e evidências `docs/evidencias/2026-12-02-lote-a-progressivo-r1/`): R1 corrige `schema === 1` + `repetirSessaoId` + `usarTodas: true` evitando `.slice(0, null)` e validando snapshot não vazio/limite/bytes; R2 adota método proporcional determinístico dos maiores restos (Hamilton `3:2:1`, `4→2/1/1`, `5→2/2/1`, `6→3/2/1`); R3 calcula `contagensProg` e `composicaoPrevista` pela quantidade efetiva selecionada mesmo em acervo `> 60`; teto `60` documentado como limite operacional distinto de `LIMITE_BYTES_SESSAO = 900_000` com medições por formato (`multipla_escolha`, `pares`, `ordenacao`).
- [ ] Segunda revisão independente das correções R1–R3 e homologação autenticada 390px/rede lenta; segunda revisão independente concluiu R1/R2/R3 encerrados (`docs/analises/2026-12-02-lote-a-progressivo-segunda-revisao.md`). Nada publicado; zero alterações em testes existentes (`21/21` SHA-256 OK).
- [x] Diagnóstico da contenda de 30 respostas simultâneas no emulador (`docs/prompts/2026-12-02-antigravity-investigar-concorrencia-emulador.md`): relatório em `docs/analises/2026-12-02-diagnostico-concorrencia-emulador.md` e evidências reproduzíveis em `docs/evidencias/2026-12-02-diagnostico-concorrencia-emulador/` (`diagnostico-concorrencia.jsonl` + `reexecucao-lote-b-emulador.log` + `hashes-preservados.txt`). Confirmado que não é regressão do Lote A nem perda de integridade (`integridadeOk: true` em todas as rodadas), mas combinação da escrita síncrona nos 4 documentos compartilhados da sala (`AulaGamificadaService.responder` + `EstadoLeituraService`) com deadlock de lock upgrade (~2.020 ms -> `10 ABORTED: Transaction lock timeout.`) no emulador e teto padrão de 5 tentativas do Admin SDK (`30` em docs privados fecha em `54 ms` / `30` tentativas / `0` retries). Sem alterações em `frontend/src/` ou `tests/`.
- [ ] Decisão arquitetural sobre desacoplamento da materialização de projeções compartilhadas do Lote B para turmas simultâneas (30–60 alunos); homologação autenticada 390px/rede lenta; e Lote B de adaptação automática multijogo permanecem pendentes em separado.

## 02/12/2026 — Segunda revisão do Lote A
- [x] R1/R2/R3 encerrados por leitura, testes novos e reproduções originais: reforço legado válido, maiores restos proporcionais e prévia correta com acervo65/seleção6. Relatório `docs/analises/2026-12-02-lote-a-progressivo-segunda-revisao.md` substitui o estado aberto desses três achados.
- [x] Validações frescas:3086 testes aprovados/15 ignorados, build exit0, lint zero erros/dois avisos, integridade21/21, diffcheck, seis arquivos de emulador com8 testes aprovados e smoke local do Lote A aprovado. Nada publicado.
- [x] Investigar contenda de30 respostas no emulador: entrega diagnóstica revisada e roteiro integral reexecutado em `docs/analises/2026-12-02-diagnostico-concorrencia-revisao.md`. Confirma contenção/rejeições locais, também observadas na base sem Lote A; não é correção nem garantia de comportamento de produção. Aprovação geral/publicação permanece pendente.
- [ ] Homologação autenticada390px/rede lenta e Lote B multijogo permanecem separados e pendentes.

## 02/12/2026 — Revisão do diagnóstico de concorrência
- [x] Diagnóstico aceito no escopo local, com interpretação delimitada: roteiro completo exit0, mas rodadas30 simultâneas tiveram19/9/30 confirmadas; concorrência15 também teve3 rejeições. Integridade agregada das chamadas confirmadas preservada nos ensaios; não declarar recebimento de todos nem integridade completa de notas por essa métrica.
- [x] Fontes e testes do diagnóstico preservados (5/5 hashes), artefatos anteriores21/21, diffcheck aprovado. Relatório e evidências atualizados, sem alteração/publicação de produto.
- [x] Especificar e implementar correção do recebimento/projeções concorrentes (`docs/analises/2026-12-02-lote-b-concorrencia-conclusao.md`, evidências `docs/evidencias/2026-12-02-lote-b-concorrencia-projecoes/` e `docs/evidencias/2026-12-02-lote-b-orcamento-r1/`):
  - [x] `responder()` grava apenas documentos privados (`respostas` e `participantes`, `2` escritas) validando `agregados`; `comandar()` lê canônicos diretamente preservando notas/encerramento/reinício.
  - [x] **R-C1 encerrado:** `consolidarPergunta()` em `EstadoLeituraService.js` agora filtra `respostas` por `[['rodada', '==', Number(sala.rodada)]]` e aplica `atualizarAgregados` preservando acumulados individuais e de equipes (`pontosEquipes`) de rodadas anteriores sem reler histórico (`30` alunos em `1/5/20` rodadas mantém `64` leituras docentes vs `64/184/634` anteriores; `60` alunos mantém `124`). Orçamento `15/50min` atualizado sem reutilizar `(6*n+2)` em `fase === 'pergunta'` (observando que `tests/integration/aula_gamificada_custo_leitura_v2.test.js:11` mantém `console.info` antigo intacto sem edição).
  - [x] Validações finais R-C1: `aula_gamificada_orcamento_r1.test.js` (`5/5`), dirigidos (`9/9`, `40/40`), emulador (`9/9` arquivos, `14/14` testes, incluindo `30` envios + polling docente simultâneo + encerramento em `790 ms`), build `exit 0`, lint `0` erros, `git diff --check` limpo, hashes `8/8 OK` e suíte completa `641 passed | 9 skipped (650)` / `3.095 passed | 18 skipped (3.113)` (`0` falhas).
- [ ] Revisão independente das correções Lote B (concorrência + R-C1); homologação autenticada 390px/rede lenta; e Lote B de adaptação automática multijogo permanecem pendentes em separado.

## 02/12/2026 — Revisão da implementação de concorrência
- [x] Concorrência validada no escopo local:3090 testes aprovados/17 ignorados, build/lint/diffcheck aprovados,6 arquivos/11 testes de emulador e três rodadas extras30 envios+polling docente simultâneo com zero rejeições. Relatório `docs/analises/2026-12-02-lote-b-concorrencia-revisao.md`.
- [x] R-C1 P2 encerrado na revisão independente da correção:30 alunos e1/5/20 rodadas agora custam64/64/64 leituras por GET; consulta limitada à rodada atual e acumulados preservados. Orçamento novo documentado; log antigo de2 leituras docentes não deve ser usado. Relatório `docs/analises/2026-12-02-lote-b-orcamento-revisao.md`.
- [ ] Aprovação geral/publicação após R-C1 e validações necessárias; homologação autenticada390px/rede lenta, consumo real e adaptação multijogo permanecem pendentes. Nenhuma publicação nesta revisão.

## 02/12/2026 — Aprovação técnica da correção R-C1
- [x] Revisão independente e reproduções aprovadas:3095 testes/18 ignorados,9 arquivos/14 testes no emulador, build/lint/diffcheck aprovados,8/8 hashes preservados. Comparação de pontos incrementais com canônicos em14 etapas e consultas idempotentes sem novas escritas. Nenhum novo bloqueio confirmado no escopo local de concorrência/orçamento.
- [ ] Homologação real autenticada390px/rede lenta e acompanhamento de consumo; publicação não executada nesta revisão. Adaptação automática multijogo permanece uma entrega separada pendente.

## 02/12/2026 — Publicação autorizada de progressivo/concorrência
- [x] Autorização explícita do proprietário para publicar após aprovação técnica.33 testes dirigidos adicionais aprovados; scan sem chave/token; manifesto preparado. Relatório `docs/analises/2026-12-02-publicacao-progressivo-concorrencia.md`.
- [x] Commit/push de implementação `eba4f07` nas duas branches, Vercel production `dpl_EHuEN6FdFYp6aKiC4dyhnauoH2fP` READY, alias público confirmado e smoke10/10 aprovado. Relatório de publicação atualizado. Nenhuma sala/nota real modificada.
- [ ] Homologação autenticada celular/rede lenta e consumo real permanecem acompanhamentos pós-publicação. Adaptação automática multijogo e Firebase Storage do Estúdio continuam pendentes em separado.

## 02/12/2026 — Retomada do Estúdio de Apresentações
- [x] Conferir implementação atual e preparar evolução S1 geração/recuperação + S2 layouts/player com bibliotecas existentes, conforme continuidade autorizada. Spec `APRESENTACOES_EVOLUCAO_V2_SPEC.md`, plano `docs/plans/2026-12-02-apresentacoes-retomada-v2.md`, repasse `docs/prompts/2026-12-02-antigravity-apresentacoes-v2.md`.
- [x] Execução local concluída (S1 e S2) sem alterar testes antigos, `package.json`, `firestore.rules` ou produção, e sem chamadas reais de IA (`docs/analises/2026-12-02-apresentacoes-v2-conclusao.md`):
  - [x] **S1 (geração confiável):** guarda síncrona de duplo clique (`emVoo`), descarte de resposta tardia após cancelamento/desmontagem/troca de `uid`, estados explícitos sem porcentagem falsa (`Validando entrada`, `Aguardando geração`, `Pronto para revisão`, `Cancelado`, `Falha`) e botão `Cancelar geração` preservando rascunho anterior; testes novos `apresentacoes_fluxo_v2.test.js` (`11/11`) e `ApresentacoesGeracaoV2.test.jsx` (`5/5`).
  - [x] **S2 (qualidade visual dos 7 layouts):** composições pedagógicas distintas em `frontend/src/components/apresentacoes/layouts/Composicoes.jsx` e `SlideVisual.jsx` para `capa`, `conteudo`, `comparacao`, `sequencia`, `grafico`, `quiz` e `solido`, preservando os 3 `TEMAS`, `useReducedMotion()`, texto longo sem corte + sugestão editorial e ausência de notas privadas no player; `ApresentacoesLayoutsV2.test.jsx` (`6/6`), dirigidos (`22/22` arquivos, `90/90` testes), `13` capturas sintéticas em `docs/evidencias/2026-12-02-apresentacoes-v2/capturas/`, ESLint `0` erros e build Next.js aprovado.
  - [x] **Correção R1 (S-R1..S-R5):** separação de `opTipo`/`opAtiva` (sem cancelar `salvar`, controle/revalidação antes e depois de `obterToken()`, `finally` restrito à operação proprietária e proteção contra sobrescrita de edição durante `salvar`), divisão estável da comparação no documento completo, e preservação de `imagem/alt`, subtítulo e pontos em `quiz` e `solido`; `ApresentacoesCorrecaoR1.test.jsx` (`5/5`), dirigidos (`23/23` arquivos, `95/95` testes), capturas CDP em viewport real (`390`, `768`, `1280` com `overflowHorizontal: false`) e medição de bundle antes/depois (`+617 B` CSS, `+13.882 B` JS) em `docs/evidencias/2026-12-02-apresentacoes-v2-r1/`.
- [ ] Revisão independente identificou cinco defeitos na entrega, detalhados abaixo; homologação Gemini real (roteiro de3 slides) permanece separada. Storage e recursos cinematográficos avançados continuam pendentes.

## 02/12/2026 — Primeira revisão de Apresentações V2
- [x] Entrega S1/S2 revisada:3117 testes aprovados/18 ignorados, build/lint/diffcheck aprovados, integridade21/21. Relatório `docs/analises/2026-12-02-apresentacoes-v2-revisao.md`. Nada publicado.
- [x] S-R1/S-R2/S-R3 encerrados na segunda revisão03/12: salvamento protegido, cancelamento pré-token e finally antigo corrigidos; três reproduções S1 imutáveis passaram.
- [x] S-R4/S-R5 encerrados na segunda revisão03/12: comparação estável por etapa, imagens/texto compatíveis preservados. Relatório `docs/analises/2026-12-03-apresentacoes-v2-segunda-revisao.md`.
- [ ] Refazer viewport real390, comparar bundle antes/depois e verificar16:9 sem corte. Segunda revisão e Gemini real ainda pendentes; reproduções dos defeitos não são aceites aprovados.

## 03/12/2026 — Segunda revisão de Apresentações V2
- [x]3122 testes aprovados/18 ignorados, build/lint/diffcheck aprovados, integridade21/21. Viewport390 real e comparação de bundle conferidos; cinco falhas anteriores corrigidas. Nada publicado.
- [ ] S-R6 P2: concluir enquadramento16:9 desktop curto; medida atual1232×640 não atende. Repasse `docs/prompts/2026-12-03-antigravity-apresentacoes-enquadramento.md`, não enviado automaticamente. Preservar acesso integral ao conteúdo longo e layout móvel.
- [ ] Aceite visual após S-R6, homologação Gemini real pela interface do proprietário e publicação autorizada. Storage/recursos avançados seguem separados.


## 03/12/2026 — Central de Avaliações/Formulários, Fase1 aprovada
- [x] Auditoria de leitura e aprovação da Fase1 registradas; correção expressa do proprietário: avaliação pedagógica com critérios, escalas, reflexão e autoavaliação numérica opcional0–10; sem nota oficial, ranking acadêmico ou lançamento no Diário. Cadastro de turmas/alunos apenas consultado com autorização.
- [x] Especificação, modelos, matriz CF-01..CF-15, plano e repasse preparados. Fontes: `CENTRAL_AVALIACOES_FASE1_SPEC.md`, `CENTRAL_AVALIACOES_MODELOS_JOGOS_ESCOLARES.md`, `CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md`, `docs/plans/2026-12-03-central-avaliacoes-fase1.md` e `docs/prompts/2026-12-03-antigravity-central-avaliacoes-fase1.md`.
- [x] Implementação local concluída (sem alterar testes antigos/Apresentações V2 — `9/9` hashes OK, sem nota oficial/Diário):
  - [x] Domínio (`frontend/src/dominio/formularios/`): `estados.js`, `modelo.js`, `respostas.js`, `modelosJogosEscolares.js` (`jogos_comissao_v1` com 18 perguntas e `jogos_estudantes_v1` com 14 perguntas), `portal.js`.
  - [x] Aplicação/Infraestrutura (`frontend/src/aplicacao/formularios/`, `frontend/src/infraestrutura/formularios/`, rotas `/api/formularios/*` e `/api/aluno/formularios/*`): publicação transacional imutável, envio atômico com replay idempotente, índice `collectionGroup: "destinatarios"` em `frontend/firestore.indexes.json` e instrumentação `modulo: 'atividades'`.
  - [x] UI e Portal (`frontend/src/components/formularios/`, `/avaliacoes/*`, `/aluno/formularios/[aplicacaoId]`, `/aluno/notas`): construtor manual, prévia compartilhada (`RendererFormulario`), envio/rascunho com redirecionamento seguro e cards nas abas Pendentes/Realizadas/Encerradas sem apagar boletim/jogos em falha.
  - [x] Testes TDD (`CF-01..CF-15`): `10/10` arquivos unit/integração/UI (`21/21` testes) + `1/1` emulador Firestore real local (`CF-08/14`, `2/2` com `30` envios concorrentes e `403` de rules), `BUILD_EXIT=0`, `LINT_EXIT=0`, `git diff --check` limpo e capturas CDP `390/768/1280` com `overflowHorizontal: false`. Relatório: `docs/analises/2026-12-03-central-avaliacoes-fase1-conclusao.md`.
  - [x] **Correção R1 (`C-R1..C-R7, C-R9, C-R10` + Django):** corrigidos `enviadoEmMs: null` (`C-R1`), preservação de edição em voo/`beforeunload`/snapshot no envio (`C-R2`), IDs únicos após reabertura (`C-R3`), `6` índices compostos em `frontend/firestore.indexes.json` (`C-R4`), paginação por cursor real no `FirestoreStore`/Central/Portal (`C-R5`), controles completos de seções/opções/cópia (`C-R6`), retorno `?next=/aluno/formularios/...` e card no `Dashboard.js` (`C-R7`), bloqueio de `vinculo.revogado` (`C-R9`), `executarComResponsavelConsumo` após autorização (`C-R10`) e adaptador Django verificado (`x-user-ai-auth-provider: 'django'`). Aceites R1 (`5/5`), reproduções (`3/4` arquivos aprovados; `central_formularios_revisao_paginacao.test.js:9` preservado com mock sem cursor), emulador (`2/2`), `BUILD_R1_EXIT=0`, `LINT_R1_EXIT=0` e `9/9` hashes intactos. Relatório R1: `docs/analises/2026-12-03-central-avaliacoes-r1-conclusao.md`.
- [ ] Revisão independente, deploy de índice `destinatarios` e homologação autenticada antes de qualquer publicação autorizada.
- [ ] IA transversal, gráficos, exportações, QRCode, pares/anonimato e instituições compartilhadas continuam fases futuras. Notas oficiais e integração de lançamento no Diário estão excluídas por decisão do usuário, não adiadas. Pendência de slides16:9 permanece separada.


## 03/12/2026 — Revisão independente da Central, Fase1
- [x] Revisão local concluída; **entrega não aprovada**. Relatório `docs/analises/2026-12-03-central-avaliacoes-fase1-revisao.md`; repasse corretivo `docs/prompts/2026-12-03-antigravity-central-avaliacoes-correcao-r1.md`.
- [ ] Corrigir C-R1..C-R7/C-R9/C-R10: estados de envio nulos, perda de edição, IDs duplicados, índices, paginação, construtor incompleto, navegação/login, vínculo revogado e consumo sem responsável. Conciliar compatibilidade Django. Preservar escala opcional0–10 e ausência de nota oficial/lançamento no Diário.
- [ ] C-R8: quatro testes antigos do Portal precisam adaptação limitada de mocks/contagens por endpoint; autorização específica ainda não concedida. Não alterar nem enfraquecer verificações existentes.
- [ ] Tornar GREEN seis reproduções independentes RED, executar integrações reais locais/dirigidos/suíte/build/lint/emulador e retornar à segunda revisão. Sem publicação; índices/homologação e apresentações permanecem pendentes.


## 03/12/2026 — Multijogo e quatro alternativas
- [x] Conferido código/specs: adaptação automática de novas questões/acervo para todos os jogos ainda pendente; múltipla escolha já é compartilhada entre modalidades compatíveis. Complemento registrado na spec e no repasse multijogo existente.
- [x] **Lote B + Correção R1 (`M-R1..M-R8`):**
  - `M-R1..M-R3` (`variantes.js`): schema canônico único com `respostaCorreta`, cartas `{id, texto}` e ordem em `respostaCorreta` (zero `undefined`), `hashFonteQuestao` cobrindo gabarito/imagem/critério e `resolverQuestaoParaModalidade` exigindo `revisaoFonte` e `hashFonte` compatíveis.
  - `M-R4..M-R6` (`AulaGamificadaService.js`, `AdaptacaoVariantesService.js`, `geracao.js`, `httpServidor.js`): disparo automático fora de transação no `salvarQuestao` (com BYOK), deduplicação concorrente + idempotência antes da IA com `409` em divergência de payload, `versaoVariante` preservando aprovadas de retorno tardio e padrão obrigatório de 4 alternativas (`A–D`) para novas questões e IA (preservando legado `<4` em edição).
  - `M-R7..M-R8` (`constantes.js`, `PainelVariantesMultijogo.jsx`, `BancoQuestoes.jsx`, `api.js`): `questaoCompativelComModalidade` aceita variantes aprovadas nos seletores, painel com conferência/edição real de enunciado/alternativas/pares/ordem/explicação antes de aprovar e botão de **Prévia retroativa do acervo** somente leitura no banco.
  - Validações: `10/10` arquivos dirigidos Lote A + Lote B + R1 (`45/45` GREEN, incluindo `questoes_multijogo_revisao_b` `7/7` e `questoes_multijogo_nove_jogos_emulador` `1/1` nos 9 jogos), emulador Firestore `2/2` (`4/4`), `npm run build` (`EXIT=0`), `npm run lint` (`0` erros), `git diff --check` limpo, hashes `5/5` e `9/9 OK`; suíte completa `660 passed | 13 failed | 10 skipped (683)` / `3155 passed | 29 failed | 20 skipped (3204)`. Relatório R1: `docs/analises/2026-12-03-questoes-multijogo-lote-b-r1-conclusao.md`.
- [x] **Lote B + Correção R2 (`M-R5`, `M-R9`, `M-R10`, `M-R6`, `M-R8` + Emulador Real dos 9 Jogos + Regressões HTTP/BYOK):**
  - **Regressões HTTP/BYOK (`api.js`, `httpServidor.js`):** restaurado `POST /questoes` com 2 argumentos (`service.salvarQuestao(ator, body)`) e sem headers BYOK em `salvarQuestao`; disparo pós-salvamento movido para `BancoQuestoes.jsx` e `GeradorIAQuestoes.jsx` via `adaptarQuestaoVariantes` quando houver chave BYOK, preservando a origem se falhar (`ApiCliente` `5/5` e `aula_gamificada_http` `8/8` GREEN).
  - **`M-R5` (`AdaptacaoVariantesService.js`):** deduplicação compartilhada por `store` (`emVooPorStore` via `WeakMap`) combinada à reserva atômica persistida (`estado: 'em_andamento' | 'falha' | 'concluida'`, `TTL_RESERVA_MS = 120s`) em transação antes da chamada IA (sem I/O dentro de transação e sem segredos persistidos), bloqueando com `409` em divergência de payload mesmo entre instâncias concorrentes.
  - **`M-R9` (`AdaptacaoVariantesService.js`, `api.js`, `PainelVariantesMultijogo.jsx`):** aprovação exige e valida `versoesVariantes` (`versaoVariante` + `hashVariante` de conteúdo) por formato revisado, rejeitando com `409` caso uma geração posterior tenha substituído a variante após a última prévia; idempotência vinculada ao payload completo (`versoesVariantes` + `edicoes`).
  - **`M-R10` (`GeminiVariantesGateway.js`):** prompt e JSON da questão original corrigidos para enviar `respostaCorreta` e `criterioOrdenacao` canônicos e esquema explícito de todos os formatos.
  - **`M-R6` (`AulaGamificadaService.js`):** preservada edição de questões legadas com `< 4` OU `> 4` alternativas (incluindo 6 alternativas), mantendo padrão obrigatório de 4 alternativas (`A–D`) para criações novas.
  - **`M-R8` (`PainelVariantesMultijogo.jsx`):** editor completo de alternativas + gabarito (`multipla_escolha`), associações esquerda/direita (`pares`), critério + prévia canônica na ordem de `respostaCorreta` (mesmo com `itens` embaralhados) + reordenação ↑/↓ (`ordenacao`) antes de aprovar, com prova end-to-end UI→HTTP→persistência (`MultijogoEdicaoVariantesUI.test.jsx`).
  - **Prova real no Firestore Emulator (`questoes_multijogo_emulador_real.test.js`, projeto `demo-rotina-multijogo-r2`):** salvamento com imagem sem duplicação de mídia nas variantes (`< 15 KB`, zero `undefined`), deduplicação concorrente entre 2 instâncias reais, `409` em divergência/versão obsoleta e ciclo completo (`criarSala` → `comandar(iniciar)` → `entrar` → `estado` sem gabarito vazado → `responder` → `comandar(encerrar_rodada)` → `comandar(revelar)` → `comandar(ranking)`) para **todos os 9 jogos** (`quiz`, `memoria`, `associacao`, `ordenacao`, `equipes`, `herois`, `tabuleiro`, `natacao`, `acerte_perde`).
  - **Validações R2:** `14/14` arquivos dirigidos (`64/64` testes GREEN), emulador real Firestore `3/3` (`5/5` testes GREEN, `EMU_R2_EXIT=0`), `npm run build` (`EXIT=0`), `npm run lint` (`0` erros), `git diff --check` limpo, hashes `5/5` e `9/9 OK`; suíte completa `667 passed | 10 failed | 11 skipped (688)` / `3169 passed | 25 failed | 21 skipped (3215)`.
  - **Pendências autorizadas/escopo:** inventário explícito dos 4 testes antigos de Aula Gamificada com 2–3 alternativas (`aula_gamificada_banco.test.js`, `aula_gamificada_complementos_revisao.test.js`, `aula_gamificada_jogos.test.js`, `aula_gamificada_medicao_leituras.test.js`) + 6 arquivos da Central R4/Portal (`C-R8`, paginação) aguardam autorização específica em seu escopo. Relatório: `docs/analises/2026-12-03-questoes-multijogo-lote-b-r2-conclusao.md`. Nada publicado.

## 03/12/2026 — Central, segunda revisão R1
- [x] Conferidas correções:32 testes da Central passaram; reproduções de data nula, IDs e revogação ficaram GREEN; hashes9/9 preservados. Relatório `docs/analises/2026-12-03-central-avaliacoes-segunda-revisao.md`.
- [x] **Correção R2 (`C-R11`, `C-R12/C-R2`, `C-R13`, `C-R5`, `C-R10`):**
  - `C-R11`: limpeza imediata de estado e guarda de sequência/identidade em `app/avaliacoes/[id]/page.js`, `AcompanhamentoAplicacao.jsx` e `CentralAvaliacoes.jsx` (descarta respostas tardias e não mantém dados privados de conta anterior após 403).
  - `C-R12/C-R2`: `PublicarFormulario.jsx` e `app/avaliacoes/[id]/page.js` bloqueiam publicação se houver alterações não salvas no editor (`temAlteracoesNaoSalvas`), com aviso explícito; confirmação de saída no link `← Voltar à Central` e proteção `beforeunload`/link de saída no `FormularioAluno.jsx` com rascunho não salvo.
  - `C-R13`: `CentralAvaliacoes.jsx` (paginação) e `AcompanhamentoAplicacao.jsx` (leitura, detalhe, encerramento e revogação) usam `resolverHeaders()` preservando `x-user-ai-auth-provider: 'django'`.
  - `C-R5` e `C-R10`: `RespostasAlunoService.listarCards` pagina em lotes limitados avançando o cursor sobre itens realmente percorridos (alcançando itens ativos após 21+ revogados, múltiplos vínculos e empates sem duplicação) e atribui toda consulta pós-autorização (`lerTurmasDocente`, `listarDestinatariosPorAluno`, `aplicacoesFormularios`, `rascunhos`) ao `professorUid` canônico, mantendo ator aluno opaco sem professor artificial.
  - Validações: `CentralFormulariosSegundaRevisao.test.jsx` (`4/4` GREEN), `central_formularios_revisao_r1_revogados_paginacao.test.js` (`1/1` GREEN), `central_formularios_r2_aceites.test.js` (`1/1` GREEN), `CentralFormulariosR2AceitesUI.test.jsx` (`2/2` GREEN), emulador `central_formularios_emulador` (`2/2`), `npm run build` (`EXIT=0`), `npm run lint` (`0` erros), `git diff --check` limpo, hashes `9/9 OK`, suíte completa `664 passed | 6 failed | 10 skipped (680)` / `3167 passed | 12 failed | 20 skipped (3199)`. Relatório: `docs/analises/2026-12-03-central-avaliacoes-r2-conclusao.md`. Nada publicado.
- [ ] Autorização específica ainda pendente para cinco adaptações de fixtures (quatro Portal `C-R8` + store simulado da reprodução de paginação `central_formularios_revisao_paginacao.test.js`), preservando verificações.
- [ ] Após terceira revisão: deploy de índices e homologação autenticada antes de publicar. Nenhuma nota oficial, escrita no Diário ou publicação nesta entrega.

## 03/12/2026 — Revisão independente multijogo Lote B
- [x] Revisão concluída:9 testes do autor aprovados,7 novas reproduções RED; SDK real rejeita campo undefined antes de rede; hashes5/5 preservados. Relatório `docs/analises/2026-12-03-questoes-multijogo-lote-b-revisao.md`.
- [ ] **Lote B não aprovado:** corrigir M-R1..M-R8 (schema/gabarito, pares/ordenação, hash, gatilho automático, concorrência/idempotência, quatro alternativas, seletores e revisão/retroativo utilizáveis). Repasse `docs/prompts/2026-12-03-antigravity-multijogo-correcao-r1.md`.
- [ ] Provar fluxo real nos nove jogos e criação manual/IA/importação; SDK/emulador multijogo, custos/bytes, regressões e segunda revisão. Questões de produção NÃO foram adaptadas; não executar retroativo/publicar nesta etapa. Central e apresentações permanecem separadas.

## 03/12/2026 — Central, terceira revisão (R2) e Correção R3
- [x] Dirigidos:40 testes aprovados,1 fixture antiga de paginação falhou,2 testes de emulador ignorados; hashes9/9 e diffcheck preservados. Relatório `docs/analises/2026-12-03-central-avaliacoes-terceira-revisao.md`.
- [x] **Correção R3 (`C-R13`, `C-R11`, `C-R14`, `C-R5`):**
  - `C-R13` (`app/avaliacoes/aplicacoes/[id]/page.js`): wrapper real agora passa `key={\`\${uid}::\${id}\`}`, `contaUid={uid}` e `obterHeaders` com headers completos do adaptador Django para leitura e mutações.
  - `C-R11` (`AcompanhamentoAplicacao.jsx` e `CentralAvaliacoes.jsx`): mudança de `contaUid`, `aplicacaoId` ou `resolverHeaders` limpa `dados`, `detalhe`, `erro` e `ocupado` imediatamente antes da rede; `contextoSeqRef` descarta operações/JSON/headers tardios e na desmontagem.
  - `C-R14` (`AcompanhamentoAplicacao.jsx`): separação explícita de `contextoSeqRef`, `carregarSeqRef` e `mutacaoSeqRef` para que `carregar()` após `encerrar`/`revogar` não impeça `finally` de liberar `ocupado`, mantendo fluxo contínuo `revogar/encerrar → Ver resposta` sem recarregar a página.
  - `C-R5` (`RespostasAlunoService.js`): merge paginado por professor com fronteira segura (`cutoff`) e cursor v2 por vínculo, alcançando itens ativos após 21+ revogados de um professor sem saltar itens de outro vínculo e preservando paginação exata de 20+10 itens (`central_formularios_correcao_r1` `4/4`).
  - Validações: `8/8` arquivos dirigidos R1/R2/R3 (`18/18` GREEN), `npm run build` (`EXIT=0`), `npm run lint` (`0` erros), `git diff --check` limpo e baseline hashes `9/9` e `5/5 OK`. Relatório: `docs/analises/2026-12-03-central-avaliacoes-r3-conclusao.md`. Nada publicado.
- [ ] Cinco adaptações de fixtures antigas (quatro Portal `C-R8` + `central_formularios_revisao_paginacao.test.js`) seguem aguardando autorização específica. Homologação autenticada, deploy de índices e publicação pendentes. Multijogo e apresentações separados.

## 03/12/2026 — Segunda revisão do Multijogo Lote B (R1)
- [x]45 dirigidos aprovados (17 multijogo+28 progressivo),7 reproduções anteriores GREEN; novo payload aceito pelo SDK local sem commit/rede; baselines5/5 e9/9.
- [ ] **R1 não aprovada:** M-R5 duplicação IA entre instâncias; M-R9 aprovação sem versão da variante; M-R10 gabarito ausente no gateway; M-R6 edição de legado6 bloqueada; M-R8 conteúdo/gabarito sem edição real.4 novos RED+1 SDK GREEN em `questoes_multijogo_segunda_revisao.test.js`.
- [ ] Correção R2 conforme `docs/prompts/2026-12-03-antigravity-multijogo-correcao-r2.md`; relatório `docs/analises/2026-12-03-questoes-multijogo-segunda-revisao.md`. Exigir SDK/emulador e resposta nos nove jogos; teste com nome emulador usa Map.
- [ ] Inventariar e solicitar autorização específica para fixtures antigas2/3 alternativas; preservar verificações. Sem produção/publicação/retroativo real. CentralR3 e apresentações separados.

## 03/12/2026 — Central, quarta revisão (R3) e Correção R4
- [x]46 dirigidos aprovados; quatro cenários anteriores GREEN, hashes9/9 e5/5 e diffcheck preservados. Relatório `docs/analises/2026-12-03-central-avaliacoes-quarta-revisao.md`.
- [x] **Correção R4 (`C-R11` e `C-R5 Portal`):**
  - `C-R11` (`frontend/src/app/avaliacoes/[id]/page.js` e `PublicarFormulario.jsx`): adicionado `vivoRef` na desmontagem e revalidação de `contextoValido(chaveInicial)` após **cada** `await` (`obterHeaders`, `fetch`, `rForm.json`, `rTurmas.json`, `res.json` em `salvar` e `publicar`) e em `onSujoChange`, impedindo restauração tardia de formulário privado ou atualização pós-desmontagem após troca de conta/recurso (`CentralFormulariosQuartaRevisao.test.jsx` `2/2` GREEN).
  - `C-R5 Portal` (`frontend/src/app/aluno/notas/page.js`): seção `"Atividades e Tarefas"` inclui `Boolean(cursorFormularios)` mesmo quando `formularios` vem `[]` sem outras atividades/jogos (orçamento de 10 rodadas sobre revogados); `carregarMaisFormularios` implementa paginação exclusivamente explícita sem polling automático, com guarda de sessão/desmontagem após `fetch` e `res.json`, deduplicação por `aplicacaoId`, erro/retry e isolamento de conta.
  - Validações: `10/10` arquivos dirigidos R1–R4 (`23/23` testes GREEN, incluindo novo aceite/integração real de 10 rodadas `CentralFormulariosR4Aceites.test.jsx` `3/3`), emulador Firestore `demo-rotina-central-r4` (`central_formularios_emulador.test.js` `2/2`), `npm run build` (`EXIT=0`), `npm run lint` (`0` erros), `git diff --check` limpo, baseline hashes `9/9` e `5/5 OK`; suíte completa `10 failed | 669 passed | 11 skipped (690)` / `25 failed | 3174 passed | 21 skipped (3220)` (exclusivamente `4` Portal `C-R8` + `1` paginação Central sem autorização + `4` Aula Gamificada 2–3 alt `M-R6` sem autorização + `1` `questoes_multijogo_terceira_revisao.test.js` do lote separado Multijogo). Relatório: `docs/analises/2026-12-03-central-avaliacoes-r4-conclusao.md`. Entrega local sem commit/push/deploy.
- [ ] Cinco fixtures antigas da Central/Portal aguardam autorização específica; índices Firestore e homologação autenticada permanecem para etapa posterior ao aceite. Demais lotes (Multijogo R3 e Apresentações) separados.

## 03/12/2026 — Multijogo, terceira revisão (R2) e Correção R3
- [x]64 dirigidos aprovados (HTTP/BYOK, editor, reproduções anteriores e progressivo), baselines5/5 e9/9 preservados. Relatório `docs/analises/2026-12-03-questoes-multijogo-terceira-revisao.md`.
- [x] **Correção R3 (`M-R5` fencing e `M-R11` idempotência por fonte/revisão):**
  - `M-R5` (`AdaptacaoVariantesService.js`): identidade exclusiva da tentativa (`tentativaId` + `fencingToken` incremental persistido em `reqPath`, sem credenciais), expiração respeitada em `emVooPorStore` (`finally` por `tentativaId`), e validação atômica de posse (`possuiReservaAtual`) dentro de transação na conclusão, descarte por edição e falha (`catch`), impedindo gravação tardia na questão ou sobrescrita do marcador por tentativa expirada mesmo quando `B` ainda está em voo ou já concluiu.
  - `M-R11` (`AdaptacaoVariantesService.js`): transação de reserva e guarda em voo validam `assinatura` completa (`questaoId` + `revision` + `hashFonteQuestao` + `formatosSolicitados`) e `assinaturaBase` em todos os estados (`concluida`, `em_andamento`, `falha`), retornando `409` mesmo após edição isolada de gabarito (`respostaCorreta`) ou enunciado com base igual de formatos e preservando replay original válido.
  - Validações: `questoes_multijogo_terceira_revisao.test.js` (`2/2` GREEN sem edição), novos aceites + fluxo HTTP real `questoes_multijogo_r3_aceites.test.js` (`5/5` GREEN), `16/16` arquivos dirigidos (`71/71` testes GREEN); Emulador Firestore Execução A (`5s` padrão): `3/4` arquivos (`questoes_multijogo_r3_emulador.test.js` `1/1` em `971ms`, `aula_gamificada_concorrencia_emulador` `2/2`, `central_formularios_emulador` `2/2`) GREEN e `questoes_multijogo_emulador_real.test.js` timeout padrão `5s` (`5017ms`) preservado em `docs/evidencias/2026-12-03-multijogo-r3-emulator-padrao.log`; Execução B diagnóstica (`--testTimeout=30000`): `questoes_multijogo_emulador_real.test.js` `1/1` GREEN em `11,97s` nos 9 jogos (`docs/evidencias/2026-12-03-multijogo-r3-emulator-30s.log`).
  - `npm run build` (`EXIT=0`), `npm run lint` (`0` erros, `27` warnings pré-existentes), `git diff --check` limpo, hashes `5/5` e `9/9 OK`; suíte Vitest completa `4 failed | 676 passed | 12 skipped (692)` / `18 failed | 3186 passed | 22 skipped (3226)` (exclusivamente as `4` fixtures antigas de Aula Gamificada 2–3 alternativas sem autorização). Relatório: `docs/analises/2026-12-03-questoes-multijogo-lote-b-r3-conclusao.md`. Entrega local sem commit/push/deploy.
- [ ] Autorização específica pendente para: (a) adaptar as 4 fixtures antigas 2–3 alternativas (`aula_gamificada_banco`, `aula_gamificada_complementos_revisao`, `aula_gamificada_jogos`, `aula_gamificada_medicao_leituras`) mantendo asserções, e (b) organizar `questoes_multijogo_emulador_real.test.js` (`beforeAll` + `it.each(modalidades)` ou timeout proporcional explícito) para evitar timeout de `5s` no ciclo sequencial dos 9 jogos. Retroativo real, chamada IA real e publicação permanecem pendentes.

- [x] Diagnóstico independente emulador: ciclo real dos9 jogos passou em7,44s com CLI30s, sem editar teste. [ ] Comando padrão5s falhou duas vezes; registrar/adequar estratégia de tempo com autorização específica se alterar teste, sem reduzir verificações. Dois bugs de reserva/replay permanecem bloqueios produtivos.

## 03/12/2026 — Central, quinta revisão (R4)
- [x]C-R11 JSON tardio eC-R5 continuação vazia corrigidos nos cenários verificados;51 testes dirigidos aprovados, buildEXIT0, hashes9/9 e5/5 e diffcheck. Relatório `docs/analises/2026-12-03-central-avaliacoes-quinta-revisao.md`.
- [x] Cinco adaptações autorizadas e aplicadas neste chat (4Portal+1store de paginação), com asserções preservadas;60 dirigidos Central/Portal aprovados e5 falhas dessas fixtures resolvidas. Detalhes em `2026-12-03-central-fixtures-autorizadas.md`; aceite global continua condicionado às demais validações.
- [ ] Após adaptações: dirigidos/validações, homologação autenticada, índices e decisão de publicação. Nenhum deploy nesta revisão; multijogo e apresentações separados.

## 03/12/2026 — Central: cinco fixtures autorizadas e adaptadas
- [x] Autorização expressa do usuário recebida; adaptados somente4 mocksHTTP do Portal e1 store simulado de paginação, conforme quinta revisão. Todas as asserções originais preservadas literalmente.
- [x] RED5falhas→GREEN9/9 nos cinco arquivos; Central+Portal60 testes aprovados/2 ignorados,0 falhas. C-R8 e fixture de cursor resolvidos; baselines9/9 e5/5 e diffcheck preservados.
- [x] Suíte global conferida:3181 aprovados/18 falhas/21 ignorados; todas as falhas são quatro fixtures antigas Multijogo fora da autorização. Central/Portal60 GREEN. [ ] Autorizar separadamente essas quatro fixtures e revisar as correções de reserva/replay; sem publicação com verificações globais falhando.
- [ ] Homologação autenticada e índices antes do aceite/publicação. Relatório `docs/analises/2026-12-03-central-fixtures-autorizadas.md`; nenhuma fonte produtiva alterada nesta tarefa.

## 03/12/2026 — Multijogo: quatro fixtures autorizadas
- [x] Autorização específica recebida e aplicada somente às alternativas de banco, complementos, jogos e medição; nove linhas acrescentadas, IDs/gabaritos/asserções preservados.
- [x] RED18 falhas reproduzidas; GREEN23/23 aprovados nos quatro arquivos.
- [x] Suíte global:680 arquivos aprovados/12 ignorados;3204 testes aprovados/22 ignorados;zero falhas,EXIT0. Relatório `docs/analises/2026-12-03-multijogo-fixtures-autorizadas.md`.
- [ ] Revisão R3 reserva/replay, prazo do emulador, homologação e publicação funcional continuam separados.

## 03/12/2026 — Multijogo, quarta revisão (R3)
- [x] M-R5/M-R11 corrigidos nos cenários independentes;96 testes dirigidos aprovados, mais2 no emulador com CLI30s; build/lintEXIT0, hashes9/9 e5/5, diffcheck. Relatório `docs/analises/2026-12-03-questoes-multijogo-quarta-revisao.md`.
- [x] Quatro fixtures antigas autorizadas/corrigidas:commit1f149d6; suíte global3204 aprovados/22 ignorados,zero falhas, antes dos2 novos casos em voo.
- [ ] Autorizar somente prazo30s do teste existente dos9 jogos: comando padrão5s continua falhando; diagnóstico30s passa. Não confundir com defeito funcional R3.
- [ ] Homologação autenticada/IA real/retroativo e publicação do módulo continuam separados; nenhum commit/push/deploy desta revisão.

## 03/12/2026 — Prazo do emulador autorizado
- [x] Alterado somente o prazo do teste dos9 jogos para30s, mantendo todos os demais bytes.
- [x] Comando normal sem sobreposição CLI:3 arquivos/4 testes aprovados no emulador,EXIT0,11,22s. Pendência de prazo encerrada; revisão R3 tecnicamente validada no escopo auditado.
- [ ] Homologação autenticada e publicação do pacote funcional continuam separadas. Não publicar teste órfão do serviço local. Ver quarta revisão Multijogo e evidências `prazo-autorizado`.

## 03/12/2026 — Publicação integrada em produção (Central + busca, Multijogo Lote B R3 e Apresentações V2)
- [x] Gate pré-publicação integral aprovado após últimas alterações (busca por nome em `PublicarFormulario.jsx` e adaptações autorizadas): emulador Firestore `4/4` (`6/6` em `10,31s` sem `--testTimeout`), suíte Vitest completa `682 passed | 13 skipped (695)` / `3208 passed | 23 skipped (3231)` (`0` falhas, `SUITE_EXIT=0`), `npm run lint` (`0` erros), `npm run build` (`EXIT=0`), `git diff --check` limpo e scan sem segredos.
- [x] Commit de implementação `40d03df` (`40d03dfa00fa1e59eb3a6736ce06351b098fe27c`) enviado atomicamente para `origin/codex/estudio-pedagogico` e `origin/master`; `6` novos índices Firestore (`destinatarios`, `formulariosPedagogicos`, `aplicacoesFormularios` x4) confirmados em `dashboard-gestao-notas`.
- [x] Deploy Vercel Production `dpl_7AATWAwdWEhWJW6ep8d1tQ9r8FrU` (`https://rotinadocente-l7cex453c-kelso-palhetas-projects.vercel.app`, alias `https://rotinadocente.vercel.app`) **READY** e smoke público `16/16` aprovado (`docs/evidencias/2026-12-03-publicacao-integrada/smoke.json`). Relatório: `docs/analises/2026-12-03-publicacao-integrada.md`.
- [ ] Acompanhamentos separados pós-publicação: homologação autenticada real, chamada Gemini/narrador com chave BYOK real, eventual retroativo de acervo e Firebase Storage do Estúdio.

## 03/12/2026 — Verificação dos formulários da turma103
- [x] Publicação integrada READY confirmada;7 índices READY; duas aplicações abertas32+3 destinatários, todos matriculados e não revogados. Consulta de listagem real retornou200 e encontrou aplicação; nenhuma escrita de dados reais.
- [ ] Usuário ainda não conferiu após recarregar Boletim → Atividades e Tarefas → Pendentes. Não republicar; confirmar em sessão real de estudante. Diagnóstico `docs/analises/2026-12-03-formularios-turma-103-diagnostico.md`.
- [x] Teste novo de geometria: corrigido somente charset do HTML de laboratório paraUTF-8;17 medidas preview/player/fullscreen, quatro larguras,1 teste Chromium aprovado. Conteúdo produtivo não alterado nesse ajuste.

## 03/12/2026 — Acompanhamento: abertura de resposta e atualização
- [x] Usuário confirmou que os formulários já aparecem no Portal; pendência anterior de listagem encerrada.
- [x] Diagnóstico na sessão real: detalhe carregado abaixo de 32 destinatários, fora do viewport, e largura do main variando de 663 para 993px. Atualizar lista executa, mas sem retorno explícito de conclusão.
- [x] Correção: largura explícita, foco/rolagem no detalhe, carregamento e bloqueio de abertura concorrente, erro para resposta vazia/versão ausente, confirmação de atualização. Quatro regressões novas RED→GREEN; 30 testes dirigidos de componentes aprovados.
- [x] Suíte completa: 3212 aprovados, 23 ignorados, zero falhas; lint zero erros/27 avisos preexistentes.
- [ ] Build/publicação: Turbopack bloqueado na abertura de porta interna, inclusive execução escalada. Fallback Webpack falhou em `node:https` via pptxgenjs. Sem commit/push/deploy; ver `docs/analises/2026-12-03-acompanhamento-formularios-ux.md`. Validar build padrão em ambiente permitido e geometria/foco na interface corrigida.
- [x] Liberação destravada por build padrão remoto em prévia Vercel: compilação aprovada, 57/57 páginas, `dpl_DWHVa5Zdr7yEbJjPTuPKKhec9ebY` Ready confirmado. Sem alterar dependências/bundler; restrição de porta continua apenas no ambiente local. Publicação autorizada expressamente pelo usuário após os checks.
- [x] Correção publicada: commit699d87d nas duas branches, produção `dpl_3gG5CXSqUDeSVGBrAM9EXuWRiTR1` READY/alias público confirmado. Build padrão de produção aprovado.
- [x] Homologação autenticada desktop1350/390px: largura estável, resposta em y16px com foco, sem overflow; atualização com confirmação explícita. Smoke16/16 aprovado. Evidências agregadas em `docs/evidencias/2026-12-03-acompanhamento-formularios-ux/`. Nenhum dado real alterado.

## 03/12/2026 — Nota calculada configurável por aplicação
- [x] Adendo autorizado `FORMULARIOS_NOTA_CALCULADA_SPEC.md`: pesos40/30/20/10, máximo configurável e retroatividade explícita sem Diário.
- [x] Domínio puro, configuração transacional docente/HTTP, trilha versionada e projeção da nota ao consultar respostas. Nenhuma resposta/snapshot alterado; nenhuma ativação automática em aplicações reais.
- [x] UI de ativação/alteração do máximo e resultado detalhado na resposta do acompanhamento.
- [x] Revisão independente identificou nota antiga em concorrência; reproduções RED→GREEN e invalidação imediata da leitura/detalhe ao configurar/atualizar resolveram o achado.
- [x] 45 testes dirigidos aprovados; emulador Firestore real: concorrência/replay0writes/preservação da resposta aprovados.
- [x] Gate final:3228testes aprovados/24ignorados,zero falhas;688arquivos aprovados/14ignorados; lint0erros/27avisos; build remoto final READY/57páginas; diffcheck limpo. Emulador novo aprovado separadamente.
- [ ] Publicação de produção e homologação visual autenticada da ativação real não executadas nesta entrega; não ativar cálculo em aplicações reais automaticamente.

## 04/12/2026 — Nota final publicada e homologada
- [x] Produção autorizada:91e2a24 em master, build padrão aprovado, deployment `dpl_2Gv7so7TyBBfo3bJ18UWmNNcmMie` READY/alias público atualizado.
- [x] Configuração real na aplicação de participação/autoavaliação da turma103: máximo2→10, nota1,44/2→7,20/10; proporcionalidade conferida e máximo10 persistido após recarga. Cálculo deixado ativo nessa aplicação (revisão2).
- [x] Nenhum lançamento no Diário; nenhuma edição de resposta. Smoke16/16 aprovado. Relatório `docs/analises/2026-12-04-nota-producao.md`.

## 04/12/2026 — Comissão103 e tabela consolidada de notas
- [x] Comissão: máximo10/revisão3 confirmado na interface após recarga.3destinatários/0envios; nenhum lançamento no Diário.
- [x] Tabela e GET paginado de notas resumidas implementados conforme `FORMULARIOS_TABELA_NOTAS_SPEC.md`, sem textos no DTO/sem escrita.
- [x] Revisão independente e correção de notas tardias durante refresh lento; regressões novas e antigas preservadas.
- [ ] Gate final e publicação da tabela; relatório `docs/analises/2026-12-04-comissao-tabela-notas.md`.
- [x] Gate da tabela:3234testes aprovados/24ignorados; lint0erros/27avisos; prévia READY e build padrão aprovado; testes anteriores preservados.
- [x] Tabela publicada:82b0bba nas duas branches, produção `dpl_FT3VV2Rr5Jd5DepF4SFBVYfSZi5k` READY. Smoke17/17 aprovado.
- [x] Homologação: comissão103máximo10/revisão3,3pendentes sem zero; participação10332linhas/5notas em lote sem abrir detalhes (máximo4 preexistente preservado).390px sem overflow externo. Nenhum lançamento no Diário.

## 04/12/2026 — Envio opcional de formulário ao Diário: análise e especificação
- [x] Conferidos destinos reais, soma limitada das atividades, escala/peso do simulado, revisão do Diário e precedentes de sincronização/publicação.
- [x] Especificação `FORMULARIOS_ENVIO_DIARIO_SPEC.md` com atividade existente/nova/simulado, conversão, prévia, confirmação, seleção, conflitos, auditoria/idempotência e testes futuros. Repasse futuro da UI em `docs/prompts/2026-12-04-formularios-envio-diario-ui.md`, não enviado/executado.
- [x] Revisão documental independente concluída: incorporadas precisão de escala fracionária e regra de não regravar Diário em lote sem alterações.
- [ ] Implementação e revisão independente do código futuras. Etapa atual apenas documental; nenhum código produtivo ou nota real alterado.

## 04/12/2026 — Envio opcional autorizado e investigação do Portal

- [x] Implementação autorizada nesta conversa; plano em `docs/plans/2026-12-04-envio-diario-e-publicacao.md`.
- [x] Backend com prévia/commit idempotente/histórico/desfazer, revisão independente de conformidade e emulador real2/2.
- [x] Interface com seleção explícita, confirmação, histórico e proteção de rascunho/contexto;12 testes e navegador390px/teclado.
- [x] Validação integrada:3272testes/26ignorados, lint0erros/27avisos e prévia Vercel READY. Implementação9014ac0 enviada à branch `codex/estudio-pedagogico`; produção preservada.
- [x] Portal investigado: recorte por turma respeitado; publicação regrava todos os alunos selecionados, mesmo inalterados.5 testes sintéticos aprovados; sem alteração do fluxo produtivo.
- [x] Evidências em `docs/evidencias/2026-12-04-envio-diario/validacao.json`; nenhum lançamento real. Suíte3272/26ignorados, lint0erros/27avisos, prévia READY. Produção preservada.

## 04/12/2026 — Publicação incremental e produção conjunta
- [x] Contrato e plano aprovados: PORTAL_PUBLICACAO_INCREMENTAL_SPEC.md; novo fluxo opt-in preserva contratos e testes anteriores.
- [x] Domínio/serviço/HTTP/tela implementados em TDD; no-op0writes, comparação canônica, escopo explícito e confirmação transacional por aluno.
- [x] Revisão independente corrigiu escopo contraditório, metadata, boletim antigo inválido, conta tardia e retry entre turmas.
- [x] Emulador real: incremental+envioDiário3/3, concorrência/retry/falha de commit/Rules; notas reais intactas.
- [x] Gates finais:3293testes/27ignorados,703arquivos/16ignorados,zero falhas; lint0erros/27avisos; emulador3/3 e prévia READY. Timeout OCR da primeira rodada passou isolado e na suíte repetida, sem alterar teste/prazo.
- [x] Rules restritas publicadas e conteúdo conferido;359278d enviado atomicamente à branch de trabalho e master; produção automática READY com alias público conferido.
- [x] Smoke pós-produção19/19; deployment `dpl_2j98pv16eiMy2dFY1NiYo5i62Lfv`. Relatório/evidências em `2026-12-04-portal-incremental`; nenhuma nota real lançada/publicada para teste.

## 04/12/2026 — Bloqueios das pendências de formulários
- [x] Corrigidos duplicatas múltiplas/legadas, preservação de rascunhos e replay excluído; autorização antes de listagens.
- [x] Mocks de dois arquivos adaptados mediante autorização específica, sem mudar asserções.
- [x] Revisão independente aprovada; emulador real passou e consulta de índice em produção aceita com IDs fictícios.
- [x] Suíte3306aprovados/28ignorados; lint0erros/27avisos; emulador1/1 e build READY. Commitcfe1d10 enviado à branch/master; produção `dpl_HY4DEAYnRBduYTNnB3dWxmEj2iza` READY e smoke20/20.
