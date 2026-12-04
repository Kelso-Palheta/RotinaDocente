# Contrato de interface — etapa seguinte

Contrato acordado com implementação backend, sujeito a conferência final antes da UI:

- GET `/api/formularios/aplicacoes/[id]/diario/destinos`: contexto `{turmaId,turmaNome,anoLetivo}`, bimestres com critérios/atividades e alunos elegíveis/situações. Preferir alunos raiz para não duplicar leituras. Campos exatos serão confirmados no serviço.
- POST `diario/previa`: `{anoLetivo,bimestre,destino:{tipo:'existente'|'nova'|'simulado',atividadeId?,nome?,max?},alunoIds,substituirAlunoIds}`. Resposta com plano/hash/expiração, contexto e linhas contendo origem/atual/proposta/totalAntes/totalDepois/ação/motivo e contagens/alertaTeto.
- POST `diario/confirmar`: `{planoId,hash,requestId,confirmarSubstituicoes,reconhecerTeto}`. Recibo só após commit; requestId persistido em memória para retry da mesma confirmação.
- GET `diario/envios?cursor`: histórico paginado. POST `diario/desfazer/previa`: `{envioId}`; confirmar plano reverso pelo mesmo endpoint de confirmação.

Guardas cliente: chave por conta/aplicação/configuração; limpar plano em mudança de contexto/opções/seleção e descartar respostas tardias após cada await. Dados sintéticos apenas em testes, nunca bypass de autorização. Padrão seleção vazia; selecionar visíveis é explícito e não inclui páginas ocultas. Substituição individual exige nova prévia e reconhecimento final separado. Modal acessível, foco, botões bloqueados e erros preservam escolha. Nenhuma nota real para homologação automática.

Rascunho: localStorage `diario:${uid}:v2` guarda `{turmas,base,historico,pendente}`. Antes de prévia e confirmação recusar se há rascunho pendente ou cache ilegível. Não alterar esse cache. Após commit notificar `diario_sync_externa_${uid}` e BroadcastChannel `rotina_docente_diario` com `{userId}`; hook existente só recarrega se fila estiver salva/sem pendentes. Preservar rascunhos que aparecerem durante a rede e informar conflito, sem desfazer commit já confirmado.
