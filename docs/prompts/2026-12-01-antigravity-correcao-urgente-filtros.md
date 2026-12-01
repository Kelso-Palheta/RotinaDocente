# Antigravity — corrigir revisão bloqueante e incluir filtros de jogos

Checkout: `/Users/kelsopalheta/Developer/RotinaDocente`. **Não publicar ainda.** A entrega anterior tem6achados reproduzidos, incluindo risco de perder rascunho do Diário. Ler AGENTS, RULES/PRD/TESTS_SPEC, `docs/analises/2026-12-01-jogos-avaliativos-urgente-revisao.md`, `specs/JOGOS_AVALIATIVOS_URGENTE_SPEC.md` e novo `specs/JOGOS_FILTROS_SERIE_CONTEUDO_SPEC.md` integralmente.

## Prioridade1 — corrigir os seis achados

1. Hook de sincronização do Diário: não usar recarga externa descartando rascunho só porque estava salvo no início. Proteger geração/sessão e edições surgidas durante await da carga, inclusive salvamento offline/falha/conflito e múltiplos eventos entre abas. Reproduzir com scripts preservados e novo teste integrado do hook; não “resolver” apagando cache, bloqueando todos os salvamentos ou reduzindo assertivas.
2. Edição/nova versão deve materializar atividades avaliativas por turma, idempotentemente, na mesma transação que sala/projeções. Cobrir revisão→avaliativa, turmas incluídas/removidas, nova versão e metadados, preservando atividades/entregas/notas históricas. Não dar sucesso com documento `atividades/ag_codigo_turma` ausente. Reutilizar invariantes da criação/reinício.
3. Editor deve obter configuração docente real (turmas, questões, equipes e avaliação completas). DTO público/normalizado atual não tem esses campos. Testar `service.estado → normalizarEstadoSala → editor → API → store`; não acrescentar campos falsos só à fixture. Não expor configuração privada ao aluno.
4. Remoção legítima de participantes antes de início precisa funcionar com Lote B. Suportar delta/reconstrução atômica consistente e manter bloqueio após aplicação/respostas; não desligar validação do agregado nem ignorar deletes para passar teste.
5. Usar assinatura correta `validarAplicacao(config, agora)`, com modalidade e parâmetros completos, e preservar invariantes de criação/edição: prazo futuro, formato, experiência, questão e finalidade. Prazo1 com agora1000 deve ser rejeitado.
6. Corrigir UTC/local em `datetime-local`: salvar só título não altera epoch do prazo em America/Belem. Testar manter instante não editado, editar horário local e não perder minutos/segundos por conversão desnecessária.

Reproduções: `docs/evidencias/2026-12-01-jogos-avaliativos-urgente-revisao/reproduzir-editor.mjs` e `reproduzir-rascunho.mjs`, usando loader dessa pasta. Guardar novos testes Red/Green; scripts não devem ser alterados para esconder falhas. Nenhum dado real será usado.

## Prioridade2 — filtros novos, todos jogos/modos

Implementar o contrato `JOGOS_FILTROS_SERIE_CONTEUDO_SPEC.md`. Professor: filtros série/ano escolar, disciplina e conteúdo + busca pelo nome na preparação avaliativa/avulsa/plano, todas modalidades/experiências, e seletor de edição. Manter questões selecionadas ao filtrar, contagem/limpar/sem resultados e metadados legados. Reusar lógica existente de BancoQuestoes; zero leitura extra por tecla/filtro sobre catálogo já carregado.

Aluno: no Revisar sozinho, acrescentar série e busca junto aos filtros atuais, em todos os modos. `RevisaoAutonomaService.catalogo` hoje omite `anoEscolar`; corrigir agrupamento sem misturar séries, escolha real no servidor, identidade da opção e assinatura idempotente opcional. Preservar sessões/pedidos antigos sem série e matrícula/autorização; nada de carregar banco privado/gabarito para o navegador. Testes com mesmo tema em séries diferentes e pedido real, não somente UI.

## Arquivos principais

- Diário: `frontend/src/hooks/diario/usePersistenciaDiario.js`, `aplicacao/diario/FilaPersistenciaDiario.js`, relatório/eventos conforme causa. Mudanças críticas exigem revisão independente.
- Edição: `aplicacao/aula-gamificada/{CicloAtividadesService,AulaGamificadaService,EstadoLeituraService}.js`, `components/aula-gamificada/{EditarSalaModal,SalaDocenteView}.jsx`, DTO/normalizador e handler/API quando necessários.
- Filtros: `components/aula-gamificada/{PrepararSala,BancoQuestoes,EditarSalaModal}.jsx`, utilitário de domínio/componente compartilhado novo, `components/revisao-autonoma/RevisaoAutonoma.jsx`, `aplicacao/revisao-autonoma/RevisaoAutonomaService.js` e contratos associados.

## Restrições e entrega

Preservar todas as alterações locais validadas do Lote B e correções anteriores de plataforma/Heróis/cota, além de notas e versões. Modificar EstadoLeituraService somente no ajuste deliberado necessário, registrando delta/hash/segurança; não remover checksum, snapshot readOnly, autorização, testes ou isolamento. Baseline é filesystem atual, não apenas HEAD.

Sem edição de testes existentes sem autorização específica. Criar reproduções novas; se fixture antiga conflitar, informar arquivo/delta exatos sem bypass. A autorização antiga do contador de medição não vale para outros testes. Sem commit/push/deploy, billing, dependências, regras, migração ou escrita de notas/salas reais.

Devolver primeiro correções críticas prontas se filtros demorarem. Guardar logs/testes novos, regressões de Diário/jogos/revisão autônoma, emulador SDK/rules, lint/build/suíte completa sequenciais, hashes e diffcheck. Demonstrar mobile390px/rede lenta e DTO real. Atualizar specs/TASKS/TESTS_SPEC e relatório, preservando histórico de achados; enviar para revisão independente antes da publicação. Não autoaprovar nem afirmar que upgrade Firebase resolve os defeitos funcionais.
