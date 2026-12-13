# Reabertura de formulários para pendentes

Autorização do usuário: 12/12/2026. Reutilizar a aplicação e o snapshot publicados, com novo prazo somente para destinatários pendentes selecionados. Nenhuma reabertura real deve ser feita como teste.

## Regras e armazenamento

- Professor proprietário abre o acompanhamento, seleciona um ou mais pendentes elegíveis, informa prazo futuro, confere nomes/turma/prazo e confirma. Disponível após prazo original ou encerramento manual. Arquivadas não são reabertas.
- Pendente significa destinatário original, não revogado, matrícula atual em turma ativa, sem enviadoEmMs e sem documento de resposta. Não adicionar alunos nem recriar formulário, versão, destinatário, login ou rascunho.
- Gravar somente metadados `destinatarios/{destId}.reabertura={prazoEmMs,geracao,liberadoEmMs}` para os selecionados, revisão da aplicação, resumo `reaberturaAteEmMs`, evento de auditoria e recibo idempotente. Prazo original, snapshot, configuração de nota, respostas, rascunhos, recibos de envio e Diário ficam intactos.
- `geracaoAcesso` da aplicação começa implicitamente em0. Encerrar incrementa essa geração e limpa reaberturaAteEmMs, invalidando todas as exceções anteriores. Nova reabertura não revoga as exceções dos demais pendentes.
- O prazo individual só vale para pendente e geração vigente, nunca em aplicação arquivada ou para revogado. Leitura do Portal, classificação das abas, edição de rascunho e envio final usam a mesma regra individual. Já enviados permanecem em Realizadas e não podem reenviar ou editar; replay original continua sem gravações.
- A aplicação permanece com seu estado e prazo gerais. Acompanhamento e lista docente mostram que há reabertura para pendentes e a data limite. Encerrar fica acessível também nesse caso. O aluno autorizado vê o prazo individual e indicação de reabertura na mesma rota.
- POST `/api/formularios/aplicacoes/[id]/reabrir`: sessão docente, origem válida, corpo limitado; `{expectedRevision,requestId,destIds,prazoEmMs}`. Revalidar propriedade antes de ler destinatários/respostas; IDs canônicos, turma, matrícula, estado e revisão em transação. Todas as leituras precedem escritas. Se algum selecionado já enviou ou deixou de ser elegível, abortar integralmente e orientar atualizar a lista.
- Hash da operação inclui seleção ordenada, revisão e prazo. Mesmo requestId/payload retorna recibo sem nova escrita, inclusive após vencimento; conteúdo diferente409. Aplicação alterada ou excluída não produz sucesso falso. Falha/revisão concorrente preserva seleção e prazo no cliente; resposta tardia de outra conta/contexto é ignorada.
- Bloqueio opcional de publicação duplicada reconhece reabertura ativa. Reabrir também rejeita outra aplicação ativa do mesmo proprietário/formulário/turma. Consultas transacionais compartilham o escopo da publicação, incluindo legados sem lock.
- Sem novos índices, polling, migração ou leitura em massa de respostas/rascunhos. Reabertura lê somente destinatários e respostas selecionados (limite400); acompanhamento reaproveita a lista existente. Nenhuma nota é lançada ou publicada automaticamente.

## Aceite e validação

1. Rascunho existente e revisão continuam iguais imediatamente após reabrir; aluno retoma e envia no mesmo ID/versão. Pendentes não selecionados continuam encerrados.
2. Resposta enviada, nota calculada/configuração, recibo, publicação e Diário permanecem idênticos; negar seleção de já enviado mesmo se marcador legado ausente.
3. Prazo exato expirado, inválido, passado e geração antiga bloqueiam rascunho/envio; encerramento e arquivamento prevalecem. Reaberturas sucessivas de grupos distintos se preservam.
4. Sem sessão/aluno/outro professor/turma removida/revogação/IDs arbitrários: negar sem escrita. Concorrência envio/reabertura/encerramento e publicação duplicada serializável; replay sem regravar.
5. UI com seleção acessível, prévia, confirmação explícita, erro recuperável, contexto isolado e indicação de prazo no Portal; não executar mutação ao montar a tela.
6. Novos testes de domínio, serviço/HTTP, UI e concorrência no emulador; testes existentes preservados. Suíte completa, lint/build, revisão independente, commit/push após aprovação das validações.

## Validação antes da publicação — 12/12/2026

- Suíte completa: 782 arquivos e 3.572 testes aprovados; 18 arquivos/31 testes ignorados pelos gates existentes e pelo emulador. Nenhum teste existente alterado.
- Emulador local executado separadamente: 3 testes aprovados, com preservação dos updateTimes de rascunho/resposta, replay sem regravar e concorrência envio/reabertura/publicação.
- Build aprovado; lint sem erros, mantendo os29 avisos preexistentes. Revisão independente concluída sem bloqueios após corrigir contexto tardio e vencimento durante leituras.
- Sem alteração em dados reais nem necessidade de índices/migração. A homologação visual deve conferir seleção e prévia, sem confirmar reabertura real.
