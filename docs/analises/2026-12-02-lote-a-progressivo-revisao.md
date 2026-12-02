# Revisão independente — Lote A progressivo

Data: 02/12/2026. Base HEAD `9cd1ef3`, entrega local não publicada. Escopo: seleção progressiva em Revisar sozinho. A entrega separada do Lote A foi autorizada no repasse; a ausência do Lote B não é defeito deste lote.

**Decisão: devolver para correção antes de publicar.** Três problemas confirmados, apesar da suíte aprovada.

## R1 — P2: repetir sessão legada com usarTodas grava sessão vazia

`frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js:180` define `quantidade=null`. No reforço de uma sessão schema1, o ramo legado executa `.slice(0, quantidade)` (331–337), selecionando zero itens. Reprodução cria e conclui sessão antiga real com dois erros e envia `repetirSessaoId` + `usarTodas:true`: POST200 com total0/questao nula, snapshot vazio persistido e retomada GET500. Corrigir seleção ou rejeitar explicitamente a combinação antes de gravar; nunca aceitar sessão vazia. Evidência: `servidor-progressivo-reproducoes.jsonl` e script no diretório de evidências desta revisão.

## R2 — P2: arredondamento favorece fáceis e elimina difíceis disponíveis

`frontend/src/dominio/revisao-autonoma/selecaoProgressiva.js:105` só distribui restos quando `alocadosPasso===0`; havendo alocação inteira, recalcula os pesos sobre o saldo e perde os restos originais. Com 100 itens de cada nível, quantidade5 retorna4 fáceis/1 média/0 difíceis; quantidade4 retorna3/1/0. A especificação exige distribuição aproximada50/33/17 com arredondamento determinístico. Por maiores restos,5 resulta2/2/1 e4 resulta2/1/1. Fixar regra de arredondamento, tratar falta de capacidade separadamente e cobrir quantidades pequenas; manter6→3/2/1, soma exata, ausência de duplicatas e composição real em usarTodas. Evidência: `cotas-pequenas.jsonl`.

## R3 — P2: prévia mostra zero fases para configuração válida

`frontend/src/components/revisao-autonoma/RevisaoAutonoma.jsx:287` bloqueia o cálculo de fases com base no tamanho de todo o acervo (`!excedeLimiteSessao`), mesmo quando usarTodas está desligado e a quantidade escolhida é válida. UI real → HTTP → serviço, catálogo65 e seleção progressiva6: resumo informa6 questões/0 fases e botão Começar habilitado. Calcular a prévia pela quantidade efetiva selecionada; bloquear somente pedidos que ultrapassem o limite. Reprodução isolada: `preview-acervo.test.jsx` e `preview.log`.

## Validações novas nesta revisão

- Suíte completa:636 arquivos aprovados/7 ignorados;3062 testes aprovados/15 ignorados, zero falhas. Os ignorados não contam como aprovados.
- Build Next.js: exit0.
- ESLint dos seis arquivos de produto envolvidos: zero erros, dois avisos em imagem/diretiva existentes.
- `git diff --check`: aprovado.
- Plataforma V2 com1/25/26/60 questões concluída em serviço real com store sintético, sem perda/duplicação, ordem do snapshot preservada e100 pontos por acerto; fases parciais de25/26 consumidas integralmente. Evidência `eventos-fim-a-fim.jsonl`.
- Reprodução do servidor reexecutada; reprodução UI isolada confirma a prévia inconsistente. Esses scripts demonstram defeitos, não são testes de aceite aprovando-os.
- Nenhuma alteração de fonte, testes existentes, banco, dependências ou produção nesta revisão. Nenhuma chamada real de IA.

Logs e scripts: `docs/evidencias/2026-12-02-lote-a-progressivo-revisao/`.

## Pendências e limites

O teto60 é comunicado, mas alinhá-lo por comentário ao limite900000 bytes não prova sua necessidade: tamanho de cada questão varia. Antes da aprovação, registrar medições e fundamento do teto por modalidade, incluindo acervo superior60 e rejeição real por bytes. Não afirmar segurança universal apenas pela quantidade.

Emulador não reexecutado nesta rodada. A declaração anterior de Java indisponível é incompleta: existe runtime portátil em `/tmp/rotina-seguranca-v3/emulador/jdk-21.0.13.1+2-jre/Contents/Home`; reutilizar com projeto demo/local se necessário, sem instalar ou acessar produção. Homologação autenticada390px/rede lenta permanece pendente.

A Plataforma mantém exploração livre das estrelas dentro da fase, embora o snapshot esteja ordenado. Esclarecer essa distinção na documentação; não impor bloqueios novos de movimentação sem decisão de produto.

Lote B ainda não implementado: criação manual/IA/importação não ganha adaptação automática multijogo por esta entrega. Próximo passo imediato: executar o repasse corretivo `docs/prompts/2026-12-02-antigravity-progressivo-correcao-r1.md`, revisar novamente e só então preparar publicação.
