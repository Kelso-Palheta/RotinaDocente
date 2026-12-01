# Evidências — painel de consumo

30/11/2026, referência local America/Belem. Logs de execução locais ignorados pelo Git; resumo verificável abaixo, sem segredos ou dados de alunos.

- Novos testes: `consumo_admin_{dominio,firestore,gateway,service,cliente,telemetria}.test.js`, `consumo_admin_http.test.js`, `components/ConsumoAdmin.test.jsx`.
- Red: imports inicialmente ausentes para domínio/gateway/UI; testes de cliente reproduziram ausência de contexto; testes de transporte reproduziram necessidade de agendamento controlado. Implementação corrigida sem editar testes antigos.
- Testes direcionados finais: **32 aprovados**, oito arquivos.
- Suíte completa: **2.821 aprovados / 11 ignorados**, **605 arquivos aprovados / 5 ignorados**, total610; 152,22s, `npm test -- --maxWorkers=4`.
- Lint dirigido: aprovado, nenhuma ocorrência. Diff whitespace: aprovado. Novos módulos formatados com equivalência AST.
- Revisão independente em duas rodadas: P2 de classificação de adaptações corrigido e testado; gate UI alinhado à autorização servidor; corrida na virada do dia e falha síncrona de envio cobertas. Sem bloqueios P1/P2 remanescentes identificados.
- REST Google real, somente leitura: descritores DELTA/INT64 confirmados para `document/read_ops_count`, `write_ops_count`, `delete_ops_count`; recurso `firestore.googleapis.com/Database`, label `database_id`. Consulta do banco padrão em dashboard-gestao-notas retornou HTTP200 e **49.020 leituras** no intervalo do dia, sem paginação restante. Número é amostra operacional daquele instante; não garante motivo histórico ou cota restante exata.
- IAM: adicionadas somente `roles/monitoring.viewer`, `roles/logging.viewer`, `roles/logging.logWriter` à conta de serviço Firebase Admin existente. Nenhum billing, dado de aluno, índice, migração ou Storage alterado.
- Limitação da validação operacional: credencial de produção Vercel é sensível e não exportável pela API. Credencial da CLI não dispõe de permissão para gerar token dessa conta de serviço (HTTP403); nenhum privilégio extra foi concedido para contornar essa restrição. Permissões e fluxo real do administrador deverão ser confirmados pelo acesso autenticado ao painel. Fontes indisponíveis aparecem como indisponíveis.
- Build aprovado51/51. Commit funcional734ece8, deploydpl_24Ui5nKgyffrzSAHjnArmrvHKtSp READY. Smokeprodução7/7 aprovado; detalhes no relatório `docs/analises/2026-11-30-consumo-admin.md`. Cloud Logging entries:list real HTTP200, sem eventos ainda no intervalo consultado.
