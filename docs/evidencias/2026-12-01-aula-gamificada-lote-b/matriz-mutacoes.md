# Matriz de integração de mutações

A camada `EstadoLeituraService.transaction` intercepta transações do serviço de jogos, mantém leituras e escritas canônicas num escopo único e persiste projeções na mesma transação. Não altera o adaptador compartilhado da Revisão. Qualquer escrita em sala/participante/resposta/conteúdo/avaliação provoca projeção coerente antes do commit. Falha de tamanho/coerência aborta a transação inteira.

| Mutação | Fonte e atualização |
| --- | --- |
| criarSala | Sala/roster/conteúdo no buffer; cria três projeções sem listar coleções recém-criadas |
| entrar/reentrada ao vivo | Presença do participante; delta absoluto no agregado, sem listar histórico em sala preparada |
| responder quiz/associação/ordenação/aberta/heróis/memória | Resposta canônica e participante; resumo da rodada + delta de pontos de equipe, sem carregar respostas históricas |
| responder compartilhado | Agregado localiza membros/representante; participantes são lidos por ID para preservar dados canônicos; fanout continua contabilizado |
| comandar/transições/revelar/ranking/encerrar | Usa listas canônicas que o comando já necessita; reconstrói totais históricos e rodada corrente uma vez por comando |
| corrigir_aberta | Resposta corrigida + pontos + sala; nenhuma cópia de texto ou auditoria integral no agregado |
| alterar_representante/confirmar_presenca | Sala/equipes/participantes; atualiza ambos papéis e invalida versões anteriores |
| revisar/finalizar avaliação/sincronizar | Escritas na sala ou avaliação atualizam projeções sem modificar regras ou notas |
| arquivar/reiniciar | Projeta origem e nova aplicação dentro da transação; não copia agregado/recibos antigos para nova sala |
| jogos remotos | Mantém execução individual sem polling e caminho próprio; este lote otimiza materialização de salas ao vivo |
| requestId já processado | Sem escrita canônica => sem incremento de versão nem recontagem |
| preparação legada | Autorização repetida dentro da transação; ausência revalidada; preserva revision/tempo/pontos/recibos |

`revision` de comando não muda em resposta/presença sem comando. `versaoLeitura` própria é gravada na sala e nos três envelopes. Contenção do agregado/sala é uma limitação explícita, a medir; reduzir leituras não garante franquia Spark para aula de50min.
