# 🗄️ Esquema de Dados (DATABASE_SCHEMA) — Cloud Firestore

## 1. Coleções Principais

### `professores/{userId}`
Documento do professor com perfil e permissões.
- `nome`: string
- `email`: string
- `modulos_permitidos`: array de IDs de módulos (`['diario', 'redacao-corretor', 'calendario-pedagogico', 'gerador-atividades']`)
- `ai_config`: Objeto com a configuração de BYOK de IA do professor:
  - `provider`: string (`'gemini' | 'openai' | 'anthropic' | 'maritaca' | 'openrouter'`)
  - `apiKey`: string (chave de API do provedor)
  - `model`: string (modelo padrão ou customizado selecionado)
  - `updatedAt`: timestamp
- `updatedAt`: timestamp

---

### `professores/{userId}/turmas/data`
Documento único contendo a lista completa de turmas do professor para sincronização atômica.
- `turmas`: Array de objetos de turma:
  - `id`: string
  - `nome`: string (ex: "3º Ano A")
  - `alunos`: Array de alunos (`id`, `nome`, `dataNascimento`, `loginKey`, `necessidades?`)
  - `bimestres`: Mapa de bimestres (`"1"`, `"2"`, `"3"`, `"4"`):
    - `atividades`: Array de atividades (`id`, `nome`, `max`)
    - `notas`: Mapa `{ [alunoId]: { simulado: number, [atvId]: number } }`
    - `config`: Objeto com pesos e critérios de aprovação.

---

### `professores/{userId}/correcoes/{corrId}`
Histórico de redações corrigidas.
- `alunoNome`: string
- `turma`: string
- `tema`: string
- `result`: string (markdown de feedback)
- `scoreData`: array com notas das 5 competências
- `totalScore`: number
- `createdAt`: timestamp

---

### `professores/{userId}/alunos_adaptados/{alunoId}`
Perfis de estudantes com necessidades específicas para adaptação curricular (PEI Rápido).
- `id`: string (UUID)
- `nome`: string (ex: "Lucas Silva")
- `turmaId`: string (referência à turma do professor)
- `turmaNome`: string (ex: "3º Ano B")
- `necessidades`: array de strings (`['tea', 'di', 'tdah', 'baixa_visao', 'cegueira', 'surdez', 'motora', 'dislexia', 'discalculia', 'ah_sd', 'epilepsia', 'ansiedade', 'toc', 'conduta', 'outras_condicoes']`)
- Observação: o mesmo array de IDs (`necessidades`, opcional) é suportado também no objeto de aluno embutido em `turmas[].alunos[]` (RN-43), sanitizado contra o catálogo oficial e omitido quando vazio.
- `nivelSuporte`: number (`1` - Leve, `2` - Moderado, `3` - Alto)
- `hiperfoco`: string opcional (ex: "Dinossauros, Transporte Ferroviário")
- `observacoes`: string opcional (ex: "Compreende melhor com frases curtas e apoio visual")
- `createdAt`: timestamp
- `updatedAt`: timestamp

---

### `professores/{userId}/atividades_adaptadas/{adaptacaoId}`
Registro de atividades adaptadas geradas pelo módulo.
- `id`: string (UUID)
- `titulo`: string (ex: "Ciclo da Água - Ciências 6º Ano")
- `disciplina`: string
- `anoLetivo`: string
- `habilidadeBNCC`: string opcional (ex: "EF06CI02")
- `origem`: string (`'do_zero' | 'atividade_existente'`)
- `conteudoOriginal`: string (texto ou enunciado original fornecido)
- `alunoId`: string opcional (referência a `alunos_adaptados`)
- `alunoNome`: string opcional
- `necessidades`: array de strings
- `nivelSuporte`: number
- `atividadeAdaptada`: string (texto estruturado da atividade com formatação acessível)
- `guiaMediacao`: string (texto de orientações para o professor regente e mediador do AEE)
- `gabarito`: string opcional
- `configImpressao`: objeto com opções de fonte (`14pt` | `18pt` | `24pt`) e contraste
- `createdAt`: timestamp
- `updatedAt`: timestamp

---

### `professores/{userId}/questoes_adaptadas/{questaoId}`
Banco de questões individuais adaptadas para reutilização e composição de provas.
- `id`: string (UUID)
- `enunciado`: string
- `tipo`: string (`'multipla_escolha' | 'verdadeiro_falso' | 'associacao' | 'discursiva'`)
- `alternativas`: array de strings (opcional)
- `gabarito`: string (opcional)
- `apoioVisualDescricao`: string (opcional)
- `imagemUrl`: string (opcional, base64)
- `scaffolding`: string (opcional, dica mediadora)
- `disciplina`: string
- `anoEscolar`: string
- `habilidadeBNCC`: string (opcional)
- `necessidades`: array de strings (`['tea', 'di', ...]`)
- `nivelSuporte`: number (1..3)
- `origem`: string (`'ia' | 'manual'`)
- `createdAt`: timestamp
- `updatedAt`: timestamp

---

### `professores/{userId}/provas_adaptadas/{provaId}`
Provas e avaliações personalizadas montadas a partir do banco de questões.
- `id`: string (UUID)
- `titulo`: string
- `disciplina`: string
- `anoEscolar`: string
- `instrucoes`: string
- `questoes`: array de objetos de questão (com ordem definida e customizações locais)
- `alunoId`: string opcional (referência a `alunos_adaptados`)
- `alunoNome`: string opcional
- `necessidades`: array de strings
- `nivelSuporte`: number
- `guiaMediacao`: string opcional
- `createdAt`: timestamp
- `updatedAt`: timestamp

## Calendário com escopo anual (RN-66)

Sob `professores/{uid}`, os novos documentos usam chave `{encodeURIComponent(turmaId)}__{anoLetivo}`:

- `grades_horarias/{chave}`: `turmaId`, `anoLetivo`, `dataInicioPeriodo`, `dataFimPeriodo`, `aplicarDesde`, `diasSemana`, `reposicoes` e origem de horários quando informada.
- `planejamentos/{chave}`: `turmaId`, `anoLetivo`, `topicos`.
- `feriados_turmas/{chave}`: `turmaId`, `anoLetivo`, `feriados: [{data,nome}]`.
- `calendario_versoes/{chave}`: `revision`, `turmaId`, `anoLetivo`, `atualizadoEm`.
- `aulas_agendadas/{id}`: coleção existente; escopo por `turmaId` e ano de `dataAgendada`. Preserva IDs existentes, status e conteúdo, acrescentando `anoLetivo`, `conteudoEncaminhado`, `historicoConteudos`, `topicosPendentes`, `bloqueioAutomatico`, `motivoCancelamento`, `execucao: {justificativa,restante}` e `reposicao` quando aplicáveis.

Leitura legada de documentos `{turmaId}` é aceita somente quando a grade identifica o ano compatível. A gravação cria documentos anuais e não sobrescreve o legado. Cada operação confirma que as leituras do snapshot ainda são atuais; divergência exige recarregar e revisar. Não há migração destrutiva automática nem exigência de novos índices compostos.

### Snapshot de notas no Portal (RN-67)
`notasAluno/{professorUid}_{turmaId}_{alunoId}.recuperacao`: objeto opcional com `rec1`/`rec2` pertencentes exclusivamente ao aluno do documento. Zero é preservado. Situações semestrais e anuais são derivadas na leitura, sem migração das notas.

### Diário — revisão e contexto (RN-68)
`professores/{uid}/turmas/data` mantém `turmas` como array compatível com os módulos existentes e acrescenta `revision` inteiro, `schemaVersion: 2` e `lastUpdated`. Vazio é estado válido e não dispara leitura legada. Uma transação valida conteúdo/revisão antes de gravar.

Turma pode incluir `anoLetivo`, `arquivada`, `copiadaDe` e `publicacoes` por bimestre/`ano` contendo `periodo`, `em`, `estado` (`completa`/`parcial`) e digest curto da assinatura. O digest sinaliza desatualização; a proteção de concorrência compara o conteúdo completo. Turmas antigas sem ano ficam em contexto legado, sem atribuição automática.

Cache `diario:{uid}:v2` contém rascunho, base, pendência e até 20 registros de histórico local. Cópia anterior de restauração: `diario_backup_anterior_{uid}`. Contexto: `diario_contexto_{uid}`. Resultado da publicação: `diario_publicacao:{uid}:{ano}`. Nenhum cache de outra conta é usado. Histórico local é limitado e não substitui backup duradouro.


## Atividades — RN-69
- `atividades/{id}`: documento privado do professor, sem `alunosPorTurma` nas novas gravações; `status: arquivada` conserva entregas e notas. Atividade e acessos são publicados num único lote, limitado preventivamente a 449 operações de acesso mais o documento principal.
- `atividades/{id}/tokens/{vinculo}`: chave Base64URL de JSON `[turmaId, alunoId]`; token novo inclui segredo criptograficamente aleatório. Metadados mínimos `alunoId`, `turmaId`, `nome`, `revogado`. Acessos legados por aluno são lidos com sessão; alterações reconciliam e revogam vínculos removidos sem apagar históricos.
- Entrega nova: `entregas/{activityId}__{vinculo}`; leitura do antigo `{activityId}_{alunoId}` exige turma/aluno correspondentes. Criação transacional; repetição retorna conflito sem mutação.
- Regras Firestore restringem atividades/tokens ao professor proprietário, preservam autoria e autorizam entrega legada pelo vínculo com sua atividade. Alunos usam o BFF com Admin SDK, onde a autorização é revalidada.

## Recuperação semestral por atividades (RN-81)
- Evolução de 28/10/2026: conjuntos novos persistem `escalas: {atividadeId: maximo}`, `liberado`/`liberadoEm` e `congelado`/`congeladoEm`/`congeladoPorAtividadeId`. Composição, escalas e versão são atualizadas na transação das parcelas. Parcelas ficam em `rascunho` durante montagem e passam a `ativa` ao fechar 10, preservando as arquivadas. A entrega marca congelamento na mesma transação que grava a resposta. Ausência de `escalas` identifica o contrato legado.
- Reservas privadas em `professores/{uid}/recuperacao_locks/{turmaId}__{anoLetivo}__S{semestre}__{alunoId}` guardam conjunto/contexto/aluno/versão. Criação e alterações de contexto usam transação; cancelamento só remove reservas ainda pertencentes ao próprio conjunto. Histórico cumulativo de lançamentos é mantido no campo `historico` da proveniência individual, fora dos valores numéricos de `recuperacao`.
- `professores/{uid}/conjuntos_recuperacao/{conjuntoId}`: documento privado do professor. Campos `professorId`, `turmaId`, `anoLetivo`, `semestre` (`'1' | '2'`), `destinatariosIds` (IDs canônicos, sem duplicatas), `atividadeIds`, `estado` (`rascunho | pronto | cancelado`), `versao` inteiro positivo, `criadoEm`/`atualizadoEm`. Um conjunto pertence a uma única turma/ano/semestre; conjuntos adaptados para alunos diferentes podem coexistir. A subcoleção já é coberta por `professores/{userId}/{document=**}` nas regras atuais.
- `atividades/{id}` de recuperação: `finalidade: 'recuperacao_semestral'`, `conjuntoRecuperacaoId`, `semestre`, `anoLetivo`, `destinatariosIds`, `turmaIds` com exatamente uma turma e **sem** `bimestre`. `notaMaxima` é a parcela do orçamento de 10 pontos. Atividade sem `finalidade` continua regular.
- A soma das parcelas nunca passa de 10 pontos, em centésimos. Máximo menor que 10 deixa o conjunto incompleto; não há reescalonamento automático.
- `entregas/{activityId}__{vinculo}` de recuperação acrescenta `finalidade`, `conjuntoRecuperacaoId` e `semestre`, derivados no servidor, e não grava `bimestre`.
- Diário: `turmas[].recuperacao[alunoId].rec1|rec2` continua numérico e é o único valor lido pela fórmula existente. A proveniência fica fora desses números em `turmas[].recuperacaoLancamentos[alunoId].rec1|rec2 = { conjuntoId, versao, semestre, chave, total, parcelas:[{atividadeId,nota}], anterior, em, por }`. `chave` é idempotente por conjunto/versão/aluno/semestre/total.
- Backup novo e antigo preservam `recuperacao` e `recuperacaoLancamentos`; restaurar backup sem proveniência mantém a nota numérica e não inventa histórico. Nenhum lançamento grava `bimestres`, atividades regulares, outros alunos ou notas manuais diferentes sem confirmação.

## RN-73 — Correções
professores/{uid}/correcoes/{idUnico}: schemaVersion 2; alunoId, turmaId, turmaNome/studentClass, anoLetivo, bimestre, loginAluno/loginKey; originalText; result; scoreData; totalScore (null parcial); assessmentMode, competencias; anulada/motivo; status rascunho|revisado|publicado|arquivado; createdAt/updatedAt/publishedAt; revisoes com versão anterior, autor e data. Legados não são reescritos ao carregar. Vínculo existente do Diário preservado; módulo redação não remove nem altera contexto existente incompatível.

Novas redações RN-73 também registram `rubricaVersao`, `rubricaFonte` e `rubricaHomologada:false`. A referência é para conferência docente; schemaVersion não equivale a homologação da edição oficial. `historico` armazena versões anteriores com autor/data, e `revision` protege atualização concorrente.

## RN-82 — Atividade copiada entre turmas

Não cria coleção nem migração. Cada cópia é outro documento `atividades/{novoId}` com contexto de recuperação e tokens novos sob esse ID. IDs locais de questões/alternativas podem ser preservados para manter gabarito; não são IDs globais de atividade/entrega. O conjunto de destino atualiza composição/versão pelos contratos RN-81. Respostas, feedback, histórico de correções, notas e tokens da origem não são transportados. Nenhum campo numérico de recuperação/Diário é escrito nesta operação.

## Planejamento da Aula Gamificada (2026-11-25)
- `aulaGamificadaDocentes/{uid}/planos/{id}`: contexto pedagógico, duração, modalidade/experiência, turmas, questões ordenadas, etapas, revision e timestamps. Até 100 planos por docente.
- `aulaGamificadaDocentes/{uid}/planejamento/indice`: resumos para listagem, atualizado na transação de salvamento.
- `aulaGamificadaDocentes/{uid}/requisicoes/{hash}`: recibos idempotentes de planos, com assinatura do corpo e revisão esperada.
- Sala e índice de salas guardam `plano={id,revision,titulo,objetivo,etapas}` congelado. Etapas de jogo recebem questaoIds distribuídos na ordem prevista. Não copiar respostas/gabaritos para planos nem publicar planejamento automaticamente ao aluno.
- Acesso direto cliente às coleções novas continua negado pelas regras atuais; operações passam pela autorização docente existente.

### Planejamento regular e formatos (ampliação)
Mesmos documentos privados de planos passam a aceitar `tipo` (normal/gamificado), `escala` (aula/semanal/bimestral/semestral/anual/sequencia/projeto), `anoLetivo`, `modeloId` e `contexto` pedagógico opcional. Regular normaliza modalidade:null e questaoIds:[]. Etapas longas têm prazo e minutos:null; duração global:null. Ausência de tipo/escala preserva legado gamificado de aula. Plano regular não pode originar sala; criar jogo sem planoId permanece válido.

### Proveniência de versões gamificadas
Plano derivado mantém `origem={planoId,revision,titulo,escala,etapaIds}` verificada pelo servidor. É documento independente, com outro ID/revisão/timestamps; original não é escrito pela adaptação. Índice e snapshot docente podem incluir origem compacta. Conteúdo/objetivo derivados aceitam até 3000 caracteres para preservar os textos da fonte; geração de questões pede recorte quando excede 300 caracteres.
## Planejado — Leitura materializada de Aula Gamificada (Lote B, 30/11/2026)

**Não implementado, sem migração executada.** Proposta de documentos internos `aulaGamificadaSalas/{codigo}/projecoes/{publica|docente|agregados}`, com schema/versão próprios de leitura e vínculo à revisão/rodada/fase canônicas. Atualização atômica com mutações; fontes canônicas e idempotência preservadas; documentos sem acesso direto pelos clientes. Bootstrap transacional único para salas antigas sem reset. Não incrementar revision de comandos por mera resposta de aluno. Contrato completo, compatibilidade, tamanho/segurança e critérios TDD: `AULA_GAMIFICADA_LOTE_B_SPEC.md`. Nomes de campos persistidos adicionais devem ser consolidados antes da implementação, mantendo as invariantes dessa spec.


## Jogos avaliativos remotos e ciclo de vida — 30/11/2026
Alterações aditivas via Admin; sem migração de salas existentes, que continuam ao vivo.
- `aulaGamificadaSalas/{codigo}`: `modoAplicacao`, `prazoEmMs?`, `rodadasAbertas` (total no remoto), `arquivada?`, `arquivadaEmMs?`, `origemCodigo?`, `reiniciadaComo?`. Não reutilizar código de origem.
- `.../participantes/{id}`: `rodadaRemota?`, `revisionRemota?`, `concluidaEmMs?`; presença e pontos existentes permanecem por aluno. Reinício cria participantes explicitamente zerados, sem carregar confirmação de ausência anterior.
- `.../participantes/{id}/avancos/{hashRequestId}`: recibo de avanço com requestId, rodada e instante. Leitura e gravação junto do participante na transação impedem pular etapas/duplicar conclusão.
- `.../conteudos/{indice}`: mesmo contrato congelado; reinício copia esses documentos, sem reler conteúdo editado no banco.
- `atividades/ag_{codigo}_{turma}`: origem/sala/modalidade existentes; modo e dataEntrega no remoto. Notas/entregas continuam nos caminhos e contratos avaliativos atuais.
- Requisições de ciclo em `aulaGamificadaDocentes/{uid}/requisicoes/{hash}`. Sala raiz e índice docente atualizados atomicamente. Arquivamento não remove documentos acadêmicos.

Complemento da revisão independente (30/11/2026): gestão bloqueia respostas abertas pendentes antes de arquivar/reiniciar; Natação remota mostra percurso de participação por etapas, sem antecipar acertos a partir de pontos privados. Três novas reproduções Red/Green aprovadas; avaliação acadêmica por acertos permanece intacta.

## Lote B — materialização de salas ao vivo (01/12/2026)
- `aulaGamificadaSalas/{codigo}.versaoLeitura`: contador de leitura próprio; não substitui nem incrementa por si só a `revision` usada pelos comandos.
- `.../projecoes/publica`: envelope `{schemaVersaoLeitura:1,codigo,controleRevision,rodada,fase,versaoLeitura,papel,checksum}`, DTO comum de aluno e contexto mínimo de pontos de equipes já visíveis/representação inequívoca. Sem `eu`, recibos ou dados docentes. Documento interno, não leitura direta de clientes.
- `.../projecoes/docente`: envelope e DTO docente com participação/distribuição/plano quando permitido.
- `.../projecoes/agregados`: envelope e dados mínimos: participantes resumidos, resumos apenas das respostas da rodada corrente, totais históricos por equipe. Não contém textos abertos, histórico de recibos ou conteúdo de todas as rodadas.
- Participante de memória pode conter `estadoMemoriaLeitura`: cache derivado `{schemaVersaoLeitura,rodada,escopoId,pontos,ultimoRecibo}`. Só último recibo e faces já permitidas; serve exclusivamente ao participante/grupo autorizado. Resposta e mapa canônico de recibos permanecem intactos. Cache não entra nos agregados/projeções públicas.
- Sala, documentos canônicos alterados e projeções são gravados na mesma transação. `checksum` é hash estável canônico para detectar corrupção acidental; não é assinatura criptográfica nem mecanismo de autorização. Regras Zero-Trust existentes mantidas. Documentos limitados conservadoramente a850KiB pela representação JSON UTF-8; limites efetivos do Firestore continuam aplicáveis.
- Bootstrap autorizado de legado ocorre uma vez, preservando fase, tempo, pontos, recibos e revisão de controle. Projeção já marcada mas corrompida retorna503, sem reconstrução automática em polling. Nenhuma migração em massa ou banco de produção alterado nesta implementação local.

## Nota calculada de formulários — 03/12/2026
Adendo autorizado: `FORMULARIOS_NOTA_CALCULADA_SPEC.md`. Nota configurável apenas no acompanhamento docente, sem lançamento automático no Diário. PUT `/api/formularios/aplicacoes/[id]/calculo-nota`; configuração em `aplicacoesFormularios/{id}.calculoNota`, histórico em `operacoes/{requestId}`. Testes novos de domínio, HTTP/serviço/store e UI conforme adendo.

## Envio opcional ao Diário — 04/12/2026

- `professores/{uid}/previasFormulariosDiario/{planoId}`: plano privado com expiração30min, hashes de fonte/Diário, seleção, valores numéricos antes/depois e destino. Consumo marcado na mesma transação do lançamento; cliente não lê nem grava.
- `professores/{uid}/enviosFormulariosDiario/{requestId}`: recibo idempotente, origem mínima auditável (IDs, fórmula/configuração/revisão e hashes de submissões), patches numéricos e evento de desfazer. Sem nomes, respostas textuais, dados clínicos ou cópia integral do Diário; cliente não lê nem grava.
- `aplicacoesFormularios/{id}/enviosDiarioVinculos/{vinculoId}`: reserva/reutilização de coluna por lotes; vínculo inativo após remoção segura no desfazer.
- Documento canônico `professores/{uid}/turmas/data`: patch das células/coluna selecionadas, `revision` e `lastUpdated`, na mesma transação dos documentos acima. Fonte do formulário e snapshots publicados no Portal permanecem preservados.

## Publicação incremental no Portal — 04/12/2026
Sem coleção nova. Boletim individual em `professores/{uid}/notasAluno/v2_{base64url([turmaId,alunoId])}`. Comparação usa conteúdo acadêmico efetivo privado+legado; gravação parcial preserva outros períodos. Registro de acesso existente e boletim são gravados na mesma transação somente se houver alteração acadêmica. `atualizadoEm` não muda no-op. Não copiar Diário completo nem notas de colegas ao boletim. Fonte canônica apenas lida; metadados de publicação do Diário só são salvos pelo cliente quando ao menos um aluno foi publicado.

## Marcadores de consulta dos envios (11/12/2026)

`professores/{uid}/enviosVistos/{sha256(tipo,id,turmaId?)}` contém somente `{corte: epochMs}`. A aplicação grava pelo serviço autenticado; isolamento entre contas preservado pelas regras existentes. Não contém respostas ou notas. Transação evita regressão e gravação repetida. Agregações COUNT usam os timestamps existentes. Dois índices de entregas: activityId/submittedAt e activityId/turmaId/submittedAt. Cache de60s e lotes reduzem consultas; sem novos listeners/polling nos cards.

## Exceções de prazo dos formulários — 12/12/2026
`aplicacoesFormularios/{id}` mantém estado/prazo originais, acrescentando `geracaoAcesso` (padrão implícito0) e `reaberturaAteEmMs` (resumo máximo). Cada destinatário selecionado recebe `reabertura: {prazoEmMs,geracao,liberadoEmMs}`. Encerrar incrementa geração e limpa resumo; exceções antigas deixam de autorizar. Operação privada em `operacoes/{requestId}` com hash/resultado e evento de auditoria. Não muda snapshot, rascunhos, respostas, recibos de envio, notas ou Diário. Nenhum índice ou migração adicional.
