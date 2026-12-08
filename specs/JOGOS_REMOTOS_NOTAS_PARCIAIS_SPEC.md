# Notas parciais dos jogos remotos

Autorizado em 08/12/2026: corrigir/revisar e enviar ao Diário somente entregas concluídas, mantendo aplicação aberta e prazo original. Implementação neste chat solicitada expressamente.

## Contrato
- Restrito a sala remota avaliativa do próprio docente. Ao vivo e fechamento integral mantêm fluxo anterior.
- Elegibilidade pela conclusão individual durável no servidor (`concluidaEmMs`), nunca por checkbox/nota do cliente ou presença. Considerar todas as questões congeladas para nota de quem concluiu, sem depender da rodada coletiva. Fórmulas, critérios e precedência de revisão existentes preservados.
- Relatório identifica concluídos e pendentes. Revisão de concluído antes do encerramento exige justificativa/auditoria. Em andamento/ausentes não recebem zero nem podem ser revisados/enviados antecipadamente. Não revelar gabarito aos pendentes.
- Conclusão parcial registra somente os elegíveis necessários para sincronizar; não finaliza avaliação/sala inteira, não encerra/arquiva aplicação, nem altera prazo, rodada, respostas ou progresso dos demais.
- Envio explícito com prévia de aluno/turma/nota atual e nova/coluna/escala e confirmação transacional. Preservar idempotência, conflitos/edições concorrentes, matrícula vigente, ano/bimestre, escala e conta. Snapshot/seleção da prévia conferido no servidor: novas conclusões depois da prévia não entram silenciosamente ao confirmar; divergência exige nova prévia. Seleção vazia ou inelegível falha sem escrita.
- Reenvio não duplica coluna/entrega nem remove notas de pendentes; novas conclusões permitem novo lote. Zero legítimo é válido, sobrescrita exige confirmação. Zerar ausentes ou reconciliar/remover suas notas é proibido no modo parcial.
- Revisar uma nota já enviada preserva o recibo anterior e sinaliza atualização pendente no Diário. Novo envio confirmado limpa somente pendências dos participantes reenviados; revisão de aluno de lote anterior também deve ser reconhecida. Resposta imediata, recarga e repetição idempotente não podem esconder essa situação nem indicar atualização automática do Diário.
- Sem publicação automática no Portal, migração, exclusão de respostas/rascunhos, novas dependências ou IA. Publicação global permanece no fluxo anterior.

## Testes e gates
Novos testes RED/GREEN, existentes intocados: concluído+em andamento+ausente; revisão de concluído/negação de pendente; envio e chegada tardia; prévia obsoleta/seleção adulterada; matrícula/conta/ano/escala; zero/sobrescrita; repetição/segundo lote; sala/prazo/progresso intactos e pendente ainda pode responder. UI disponibiliza relatório e ações parciais antes do encerramento com prévia/confirmação.
Revisão independente de contrato e segurança acadêmica; suíte completa, lint e build antes de commit/push. Não lançar notas reais da conta do usuário em testes.
