# Nota calculada configurável — Jogos Escolares

Implementação autorizada pelo proprietário. Especificação em `specs/FORMULARIOS_NOTA_CALCULADA_SPEC.md` altera a restrição anterior de pontuação calculada, mantendo ausência de lançamento automático no Diário.

## Comportamento

No acompanhamento, professor configura valor máximo (padrão10, positivo até1000 com até2 casas), ativa cálculo por aplicação e pode alterar o máximo. Aplicações abertas e encerradas, incluindo respostas antigas, são compatíveis se o snapshot contém os IDs/tipos previstos. Ativação é explícita; nenhuma aplicação real foi ativada nesta entrega.

Pesos responsabilidade40%, cooperação30%, participação20%, autoavaliação10%, escalas1..5 convertidas em2..10. NA excluído por pergunta; bloco sem dados/valor inválido requer revisão. Auto opcional ausente redistribui seus10%; zero explícito é válido. Textos/quantidade de funções/avaliação coletiva não pontuam. Arredondamento só no resultado final.

A nota aparece ao abrir a resposta, com critérios, peso, média e contagem de respostas consideradas. Modelo/schema incompatível bloqueia ativação; configuração/revisão ficam fora das respostas e do snapshot imutável.

## Isolamento e persistência

PUT privado com autenticação docente, proprietário canônico, origem/corpo limitado e revisão esperada. Transação lê antes de escrever; atualiza somente configuração/revisão da aplicação e registro de operação. Histórico guarda configuração anterior/nova, autor/data, hash e versão da fórmula. RequestId repetido/conteúdo igual é replay sem writes; conteúdo diferente409. Nenhuma rota do Diário chamada. GET de detalhe calcula no servidor sem gravações; contagens não carregam textos das respostas.

## Verificação e revisão

Testes anteriores preservados. Novos testes de domínio, HTTP/serviço/store e componentes, com falhas RED antes da implementação. 45 dirigidos GREEN; emulador real Firestore demo-rotina-nota GREEN (configuração concorrente, replay0writes e resposta original preservada).

Revisão independente pela skill requesting-code-review identificou nota antiga de GET atrasado ou detalhe aberto após trocar configuração. Dois testes adicionais reproduziram RED; contador de leitura e limpeza imediata ao atualizar/salvar resolveram. Erro tardio também descartado; reavaliação independente sem novos bloqueios concretos. Não foi usada IA para pontuar respostas.

## Ajustes finais e build

Invalidação do detalhe é síncrona no início da atualização da lista e ao salvar configuração; guarda também descarta erros tardios. Teste adicional confirmou preservação do estado efetivo/ação Encerrar aplicação após salvar configuração. O estado retornado pela API é mesclado com o contexto de acompanhamento existente.

Lint final sem erros (27avisos preexistentes). Build padrão remoto completo na prévia `https://rotinadocente-ha4sqikl5-kelso-palhetas-projects.vercel.app`, deployment `dpl_54WqD96mG9gLqsqohFRWJbhxqbpt` READY,57/57 páginas. Sem alteração de dependências/bundler. Nenhum deploy de produção; nenhuma aplicação real ativada.

## Gate final aprovado

`npm test -- --maxWorkers=2` no código final:688arquivos aprovados/14ignorados;3228testes aprovados/24ignorados;zero falhas,EXIT0,275,12s. O novo teste exclusivo de emulador, ignorado na suíte padrão, foi aprovado na execução dedicada. Lint EXIT0,zero erros/27avisos preexistentes. `git diff --check` limpo. Nenhum teste anterior alterado.

Rodadas anteriores sobrepostas foram encerradas/substituídas; uma delas sofreu timeout do teste antigo do editor. A rodada final acima foi executada sem outras suítes concorrentes e passou integralmente, sem alterar ou afrouxar verificações.

Entrega na branch de trabalho, com commit/push conforme preferência global. Publicação de produção e homologação visual autenticada da ativação real permanecem separadas; a prévia comprova o build e os testes de componente cobrem a interação.
