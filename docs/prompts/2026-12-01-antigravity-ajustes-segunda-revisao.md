# Antigravity — três ajustes remanescentes da segunda revisão

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Leia AGENTS.md, specs obrigatórias e `docs/analises/2026-12-01-segunda-revisao-jogos-consumo.md` integralmente. Preservar todas as correções já aprovadas em revisão de cenário, sem declarar os lotes publicados ou integralmente aprovados.

## R2-J3: transação de origem remota e nova versão
Em `EstadoLeituraService.js`, não executar `native.set/delete` durante preparação das projeções. A limpeza de versão e projeções deve alterar o buffer final, sem ser desfeita no flush. Concluir leituras de todas as salas antes de qualquer escrita nativa. Não remover o guard de ordem do adaptador, checksum, autorização, materialização ou rollback.

Reproduzir ao vivo → remota → encerrar sem entrada → nova versão ao vivo. Script preservado `docs/evidencias/2026-12-01-segunda-revisao-jogos-consumo/reproduzir-j3-ordem-native.mjs` mostra falha atual. Criar novos testes oficiais com leitura/escrita ordenadas e teste SDK/emulador; validar GET/consistência após cada etapa, idempotência, rollback e preservação da origem. Não enfraquecer o store de teste para aceitar leituras após escrita.

## R2-C1: atribuição em aluno com dois professores
`RevisaoAutonomaService.autorizar` ainda muta o contexto externo; catálogo autoriza B enquanto contexto ainda aponta A. Callback criado sob A passa a observar B depois da mutação. Corrigir com subescopos estáveis por operação/vínculo autorizado, sem identidade mutável compartilhada nem UID aceito do corpo.

Leituras anteriores à resolução legítima podem ficar não atribuídas, explicitamente; nunca atribuir B a A. Conferir também minhasAvaliacoes e outros loops/contextos que usem a mesma função. Criar testes reais dos handlers/serviços para dois vínculos, callback tardio e duas requisições concorrentes. Preservar ator opaco e responsável separados. Reprodução `reproduzir-consumo-v2.mjs` na mesma pasta mostra paths de B sob responsável A; nenhum caminho/loginKey deve sair nos eventos reais.

## R2-C2: período inclusivo
Validar no máximo sete dias de cota inclusivos, contando extremos normalizados. 01/11–07/11 aceita; 01/11–08/11 rejeita422 antes do fetch. Preservar datas reais, extremos isolados e fronteiras Pacífico/DST de 23/25h. Não trocar silenciosamente intervalo pedido nem alterar totais Monitoring.

## Entrega e limites
Sem alterar testes existentes, reproduções antigas/assertions, dependências, dados reais, IAM, billing ou migrações. Novos testes Red/Green. Preservar J1/J2/J4/J5/C3, Diário, notas, Lote B e filtros.

Executar reproduções e testes dirigidos, SDK/rules quando emulador disponível, suíte completa, lint e build. Registrar indisponibilidades sem marcar teste ignorado como aprovado. Atualizar docs/specs/pendências, guardar hashes/logs e devolver para revisão independente. Sem commit/push/deploy. Homologação autenticada390px/rede lenta continua necessária antes da publicação.
