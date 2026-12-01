# Segunda revisão independente — jogos/filtros e consumo

01/12/2026. **Não aprovar publicação ainda.** Foram corrigidos os cenários principais anteriores, mas restam três achados reproduzidos. Revisão do prompt `docs/prompts/2026-12-01-antigravity-ajustes-revisao-jogos-consumo.md`, comparando arquivos com o manifesto da primeira revisão e validando a árvore local sobre HEAD `06a8096`.

## R2-J3 — P2: nova versão após conversão remota viola ordem da transação
Em `frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js:95`, a limpeza da projeção remota chama `native.set/delete` durante a etapa de preparação, antes de terminar todas as leituras. Além disso, a escrita sem `versaoLeitura` é sobrescrita pelo flush final em `:205`, que ainda contém a sala anterior no buffer. Resultado: sala remota mantém `versaoLeitura:1`, mas perde as projeções.

Sequência legítima reproduzida, usando os métodos públicos do serviço: criar ao vivo → editar para remota → encerrar sem entrada de aluno → criar nova versão ao vivo. A transação precisa preparar origem e nova sala; as escritas nativas da origem ocorrem antes da leitura das projeções da nova sala. O guard de `infraestrutura/revisao/FirestoreStore.js:33` lança “Todas as leituras devem preceder as escritas da transação.”

Rollback foi íntegro: não se constatou perda de notas nem publicação parcial. O defeito impede concluir uma edição válida. A reprodução usa store em memória com a mesma restrição explícita do adaptador de produção; não é uma execução do SDK real. O novo teste de J3 usa store sem essa restrição e cobre apenas a troca simples, que agora passa.

Correção: toda alteração de limpeza/invalidação deve entrar no mesmo buffer; concluir leituras de todas as salas antes de chamar qualquer escrita nativa. A sala persistida e o DTO devem refletir o mesmo estado de materialização. Preservar checksum, autenticação, rollback e histórico. Testar a sequência de nova versão com guard realista e SDK/emulador, além da troca simples.

## R2-C1 — P2: responsável ainda se mistura entre professores e callbacks
`frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js:66` chama `autorizar` fora do contexto filho. Em `:35`, a autorização substitui a identidade no contexto externo mutável por `atualizarResponsavelConsumo`; o isolamento filho começa somente na leitura do banco, em `:67`.

Com um aluno matriculado em A e B, as leituras do vínculo e turmas de B saem registradas com `responsavelUid:prof_A`. A atribuição fica correta somente na leitura posterior das questões de B. Também foi reproduzido um callback criado sob A que observa B após a mutação de `contextoServidor.js:87`.

Não se demonstrou acesso indevido a dados acadêmicos: é erro de atribuição da telemetria. A correção para aluno com um professor funciona, mas não cobre o aceite de múltiplos vínculos/callbacks. Usar escopos filhos com identidade estável, sem mutar contexto compartilhado entre suboperações. Leituras anteriores à autorização devem permanecer não atribuídas explicitamente; não confiar no professor informado no corpo. Testar ambos os professores, callbacks tardios e requisições concorrentes reais do handler.

## R2-C2 — P2: limite de sete dias aceita oito dias inclusivos
`frontend/src/infraestrutura/consumo/GoogleConsumoGateway.js:128` rejeita apenas `diff > 7`. As duas fronteiras são inclusivas; 01/11 a 08/11 representam oito dias de cota e são aceitos. Reprodução gera `2026-11-01T07:00Z` até `2026-11-09T07:59:59.999Z`, abrangendo também a transição DST.

Datas impossíveis, extremo isolado de 2020 e fuso Pacífico foram corrigidos. Falta contar os dias inclusivos do período efetivo e testar o limite: sete aceitos, oito rejeitados antes de consultar Google, preservando dias de 23/25 horas.

## Achados anteriores encerrados ou parcialmente encerrados
- J1: nova versão não herda `colunaPorTurma`. Sincronização independente em store sintético preservou nota original 7 e gravou nota 10 em coluna própria `ag_REV3AAA_t1`.
- J2: editor fornece configuração acadêmica; teste independente percorreu DTO real → componente → serialização API → handler HTTP → serviço/store, materializando atividade no bimestre4/ano2026/valor10.
- J4/J5: as duas reproduções de interface preservadas passaram sem alteração das assertions: filtros mantidos após foco e remoção de questão selecionada incompatível.
- C3: perdas por capacidade agora aparecem no painel; filtros de período/módulos, separação da tabela global e capacidade visual por UID no Dashboard foram corrigidos.
- C1/C2: correções básicas presentes, mas aceites permanecem abertos nos cenários acima. J3 simples passa; nova versão remota continua bloqueada.
- Inventário nominal existe na seção4.3 de `2026-12-01-jogos-avaliativos-urgente-conclusao.md`. Atribuição global de todos os módulos/IA não deve ser presumida: cobertura continua limitada e explicitada pelo executor.

## Evidências e limites
Pasta `docs/evidencias/2026-12-01-segunda-revisao-jogos-consumo/`: scripts, outputs JSON/JSONL, teste integrado do editor, comparação de hashes e logs. O revisor principal reexecutou as reproduções J3/C1/C2, sem rede/dados reais.

Nenhuma fonte ou teste existente alterado nesta revisão. O diff antigo autorizado do contador de leituras permanece; a comparação com o manifesto anterior não detectou novas alterações nos testes antigos. Sem instalação, migração, billing, IAM, commit, push ou deploy. Homologação autenticada390px/rede lenta não foi realizada; resultados Node/jsdom não a substituem. Validação SDK/rules não deve ser presumida pelos testes ignorados na suíte.

## Validação final da rodada
- `npm test -- --maxWorkers=2`: **3.039 testes aprovados, 14 ignorados; 630 arquivos aprovados, 6 ignorados**; exit0. Os três achados acima foram reproduzidos separadamente e não estão cobertos pelos novos testes oficiais.
- Duas reproduções de interface anteriores, usando a config preservada em docs: **2/2 aprovadas**. Teste integrado independente do editor HTTP: **1/1 aprovado**. Consumo dirigido: **44/15 arquivos aprovados**, subconjunto sobreposto da suíte; não somar contagens.
- `npm run build`: **51/51 páginas**, exit0. ESLint dirigido dos onze arquivos de fonte que mudaram desde o manifesto: exit0, nenhum erro e dois warnings de imagem em RevisaoAutonoma.
- `git diff --check`: sem erros. SDK/emulador/rules não reexecutados nesta rodada; Java não está disponível no caminho padrão. Nenhuma instalação foi feita para contornar isso. A reprodução de ordem J3 é simulação fiel do guard existente, não teste de infraestrutura real.
- Logs e novo manifesto na pasta de evidências. Sem commit/push/deploy, conforme restrição do lote. Produção não foi alterada.

Repasse restrito aos três achados: `docs/prompts/2026-12-01-antigravity-ajustes-segunda-revisao.md`.
