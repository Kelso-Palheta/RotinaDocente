# Novos envios nos cards avaliativos

- Cards de atividades normais e adaptadas publicadas, parcelas da recuperação, aplicações de formulários e salas de jogos mostram total recebido e novidades desde a última consulta bem-sucedida. Bancos de modelos não publicados não recebem respostas.
- Atividades usam submittedAt; formulários enviadoEmMs; jogos remotos contam conclusões de participantes (concluidaEmMs), ao vivo contam registros de respostas novos/atualizados pelo último recibo recebidoEmMs, sem contar revisão docente como envio. Não confundir conclusões com alunos corrigidos/notas lançadas.
- Primeira consulta sem marcador considera os envios existentes como novos. Marcador privado por conta/recurso/recorte de turma avança monotonicamente somente ao carregar acompanhamento com sucesso (atividades exigem snapshot de servidor, sem gravações locais pendentes), até o corte observado no card. Chegadas posteriores ao corte permanecem novas. Falha ou acesso direto sem corte observado não consome novidades. Consulta por turma não consome outras turmas.
- Consultas agregadas COUNT no servidor, sem baixar respostas/gabaritos. Autorização docente/UID por recurso antes da agregação. Tipos/IDs/lotes/corte validados. Endpoint POST /api/envios/resumo; ações listar (até40 recursos) e visto (um recurso+corte). Sem alterar respostas, prazos, status, correção ou notas. Marcador em professores/{uid}/enviosVistos/{hashTipoIdRecorte}.
- Cards materializados de jogos abrem a sala original, nunca consomem conclusões via entregas já sincronizadas. Histórico de avaliações também mostra indicador.
- Cache cliente60s, chamadas agrupadas e concorrência limitada; atualização ao voltar à janela respeita cache; botão manual Atualizar envios. Sem polling. Descartar resultados de conta/contexto anteriores. Sem permissão ou falha de contagem mostra indisponível, nunca zero. Índices devem estar disponíveis antes da validação em produção; não baixar respostas como fallback.
- Remover contagem automática antiga que baixava todas as entregas nos cards regulares. Acompanhamento individual continua com seu carregamento existente.
- Testes: autorização/isolamento/recorte, zero/ausência/falha, chegada durante abertura, ACK atrasado/repetido, tipos e agregações/índices, batching/cache e UI. Testes existentes preservados; suíte completa, lint/build, revisão independente e preview real sem notas antes da publicação.

## Validação — 12/12/2026

- Suíte completa: 776 arquivos aprovados, 17 ignorados; 3.542 testes aprovados e 28 ignorados. Os 19 testes novos cobrem os casos desta funcionalidade.
- Emulador real confirmou contagens, isolamento de conta/turma, legado, chegada posterior ao corte, jogo incompleto e ACK repetido sem gravação.
- Build aprovado e correspondente a todas as alterações atuais em src; lint sem erros, com29 avisos preexistentes. Revisão independente concluída sem bloqueio de implementação.
- Dois índices em estado READY, validados com consultas temporais reais. Leitura de seis recursos da conta confirmou agregações, sem baixar conteúdo de respostas nem alterar dados acadêmicos.
- Usuário autorizou exclusivamente os9 ajustes de assinatura dos mocks de onSnapshot. Comparação das árvores sintáticas confirmou que cenários e verificações permaneceram idênticos.
