# Revisão independente — servidor da revisão autônoma progressiva

Data:02/12/2026. Escopo Lote A; Lote B fora de escopo, sem bloquear faseamento. Nenhuma fonte ou teste anterior alterado; sem dados reais/IA/publicação.

## P2 confirmado — repetir erros legado com usarTodas salva sessão vazia
`RevisaoAutonomaService.js:180` define quantidade=null quando usarTodas=true. No reforço de sessão legada schema1, v2Pedido é falso devido repetirSessaoId e v2 deriva do schema1 original. O ramo final em331–337 executa `.slice(0, quantidade)`; `.slice(0,null)` devolve zero itens, porém a sessão é gravada e marcada ativa.

Reprodução sem manipular snapshots: criar sessão legada de2 questões por contrato original; responder ambas incorretamente e avançar até concluída; HTTP POST sessões com mesma origem/dificuldade, repetirSessaoId e usarTodas:true. Retorna200 com total0, fasejogando, questao:null; store contémquestoes[]. GET de retomada dessa sessão retorna500, pois lerSessao acessa questoes[0].id. Nenhuma validação rejeita a combinação nova do contrato. Preservar compatibilidade exige selecionar todos os erros existentes ou rejeitar configuração explicitamente antes de escrever; nunca salvar snapshot vazio.

Evidência: `servidor-progressivo-reproducoes.jsonl`, primeiro registro; script `reproduzir-servidor-progressivo.mjs` usa fixture de origem do novo teste oficial, serviço/handler/store reais e persistência em memória. Nenhum teste foi alterado.

## Observação de desenho, não classificada como novo bloqueio
Na V2 progressiva de26 questões, fase3 temestrelas [facil,facil,medio] eportalmedio; motor exploratório existente permite abrir a terceira estrela antes das duas fáceis. O snapshot global está ordenado, mas a sequência temporal pode não estar. Evidência no segundo registroJSONL. Contrato fala progressão global, porém preservar mecânica exploratória anterior pode justificar ordem livre intrafase; requer decisão, sem presumir automaticamente uma nova regra de bloqueio.

## Verificação e limites
- Novos testes executados: `npm test -- revisao_autonoma_progressiva selecao_progressiva MultiniveisProgressivo --maxWorkers=2`,13/13 em3 arquivos,0 falhas (`servidor-progressivo-testes.log`). Não cobre reforço schema1+usarTodas acima.
- Não encontrado novo vazamento de gabarito futuro nas projeções de sessaoV2/sessaoJogos. Campos novos são metadados de estratégia/composição/série. Autorização continua verificando vínculo/turma/status e modalidade; aluno distinto não consulta sessão alheia, conforme testes dirigidos.
- Assinaturas legadas são preservadas quando campos novos não mudam a seleção; novas assinaturas progressivas incluem estratégia, usarTodas e parâmetros V2 por quantidade.
- Reforço schema3 Quiz e criação Associação cobertos nos novos testes; não se declara homologação de reforço de todas as modalidades somente por esses testes. Classes de formato/limites de armazenamento continuam validadas antes da gravação.
- `git diff --check` sem erros. Sem alegação de aprovação da suíte completa/build/emulador nesta revisão dirigida.
