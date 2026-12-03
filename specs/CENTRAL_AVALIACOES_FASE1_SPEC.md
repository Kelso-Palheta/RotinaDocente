# Central de Avaliações — Fase1 aprovada

03/12/2026. O proprietário aprovou a Fase1 da auditoria: construtor básico, dois modelos dos Jogos Escolares e integração ao Portal. Esta spec é contrato para implementação local pelo Antigravity, seguida de revisão independente. Não representa funcionalidade já implementada, aprovação comercial ou autorização de deploy.

## 1. Escopo e arquitetura

Módulo nativo de formulários identificados e assíncronos. Professor cria manualmente, salva rascunho, publica versão imutável para uma turma, acompanha recebimento e lê respostas. Não há nota oficial, pontuação acadêmica ou lançamento no Diário. A avaliação pedagógica mantém critérios, escalas, autoavaliação e reflexão. Estudante abre pelas mesmas abas Pendentes/Realizadas/Encerradas do Portal, salva rascunho e envia sem professor conectado. Link direto também funciona após login e autorização; não concede acesso sozinho.

Inclui: biblioteca com dois modelos e cópia/reutilização, editor de seções/perguntas, escalas1–5 com Não se aplica, autoavaliação numérica opcional0–10, seleção única/múltipla, texto curto/longo, prévia, prazo, destinatários, recebimento/pendências, histórico de publicação e encerramento. Uma aplicação pertence a uma turma; aplicar em outra turma reutiliza a versão, criando aplicação independente. Jogos Escolares é evento/modelo pedagógico, não sala do módulo Aula Gamificada.

Ficam nas fases posteriores: IA transversal, preenchimento autônomo, rubricas descritivas, gráficos/estatísticas de percepção, PDF/Excel, QRCode, avaliação entre pares, acesso público/anônimo e compartilhamento institucional. Não criar botões inoperantes desses recursos. Por esclarecimento expresso do proprietário, excluir nota oficial, peso acadêmico e sincronização com o Diário não reduz o valor da avaliação. Escalas1–5 e autoavaliação numérica opcional0–10 são instrumentos pedagógicos de percepção, acompanhados de reflexão textual; não convertê-los em nota oficial nem prometer lançamento no Diário como fase futura. Não instalar bibliotecas novas ou depender de Google Forms. Sem upload ou Storage.

Reutilizar Next/React e fronteiras de domínio/aplicação/infraestrutura. Domínio puro em `frontend/src/dominio/formularios`; casos de uso em `aplicacao/formularios`; HTTP/auth/store em `infraestrutura/formularios`; componentes em `components/formularios`. Reutilizar cadastros e autenticação verificada existentes, não duplicar professores/turmas/alunos ou instanciar salas fictícias para usar seus métodos. A integração com o Diário limita-se à leitura autorizada do cadastro existente de turmas/alunos, sem escrever atividades ou notas nele.

## 2. Documento de formulário

`schemaVersion:1`; IDs estáveis de formulário/seção/pergunta, revisão otimista, título, descrição, instruções, disciplina, ano escolar e seções ordenadas. Origem de modelo opcional (`jogos_comissao_v1` ou `jogos_estudantes_v1`). Referência pedagógica a planejamento próprio pode ser opcional, nunca carregar ou duplicar plano inteiro para responder.

Tipos fechados de pergunta:

| Tipo | Valor validado |
|---|---|
| `texto_curto` |string até300 caracteres|
| `texto_longo` |string até3000 caracteres|
| `selecao_unica` |ID de opção existente|
| `selecao_multipla` |IDs únicos existentes; opção exclusiva incompatível com demais|
| `escala` |inteiro1–5 OU `{naoSeAplica:true}` quando autorizado pela pergunta|
| `autoavaliacao` |número finito de0 a10, com no máximo2 casas decimais; percepção declarada pelo respondente, sem conversão em nota oficial|

Cada pergunta tem enunciado, ajuda opcional, `obrigatoria` e tipo. Opções têm IDs estáveis, texto e marca exclusiva opcional. Não usar índices da posição como identidade da resposta. Não aceitar HTML/JS, tipos desconhecidos, IDs duplicados/proibidos, valores fora da faixa, coerções como `'NaN'`, campos de nota oficial ou respostas a perguntas inexistentes. `Não se aplica` é diferente de pergunta omitida e de zero; satisfaz obrigatório somente quando permitido. Omissão de opcional é aceita e não recebe valor inventado.

Limites operacionais iniciais, visíveis e testados:10 seções,50 perguntas,20 opções por seleção,400 destinatários por aplicação, corpo HTTP máximo256KiB e snapshot serializado máximo200KiB. Título180/descrição2000/ajuda500/enunciado1000 caracteres. Recusar antes de gravar, sem truncamento silencioso. Estes são limites de produto conservadores, não uma alegação de limite físico do Firebase; medir tamanhos/contagens das operações reais.

## 3. Persistência proposta — somente servidor

| Caminho | Autoridade e campos essenciais |
|---|---|
|`formulariosPedagogicos/{id}`|rascunho docente: ownerUid, revisão, schema e datas|
|`formulariosPedagogicos/{id}/versoes/{versaoId}`|snapshot publicado imutável, ownerUid, revisão de origem, hash/schema|
|`aplicacoesFormularios/{id}`|ownerUid, formId, versaoId, turmaId, título/evento, prazoEmMs, estado/revisão, quantidade original de destinatários|
|`aplicacoesFormularios/{id}/destinatarios/{destId}`|ownerUid/turma/aluno canônicos, aplicação, módulo, publicação, revogação e recibo próprio|
|`aplicacoesFormularios/{id}/rascunhos/{destId}`|respostas parciais e revisão por destinatário; privado|
|`aplicacoesFormularios/{id}/respostas/{destId}`|submissão final imutável: versão, hash normalizado, requestId, respostas e recibo/datas do servidor|
|`aplicacoesFormularios/{id}/eventos/{eventoId}`|publicação/encerramento/revogação e ator verificado, sem credenciais/texto integral nos logs|

`destId` é chave determinística derivada pelo servidor do contexto canônico professor/turma/aluno, nunca do nome. Não é anonimização. Uma versão/aplicação antiga não muda quando o rascunho do construtor é editado. Edição estrutural após publicar exige nova versão e nova aplicação; não migrar respostas entre versões. `ownerUid` sempre vem da sessão/entidade autorizada, não do corpo do cliente. Não guardar alunos/respostas/recibos em arrays crescentes no documento da aplicação.

As novas raízes permanecem sem acesso direto do SDK cliente: Admin/BFF valida tudo. A regra padrão atual já nega caminhos não autorizados; provar em teste de rules com aluno, proprietário e terceiro. Não adicionar permissão recursiva de escrita só para facilitar UI. Índices novos devem ser declarados quando necessários, sem aplicar em produção nesta entrega.

## 4. Estados, publicação, prazo e envio

Rascunho do construtor usa revisão esperada. Publicação transacional valida propriedade, versão/revisão, formulário, turma atual e lista explícita de destinatários antes de escrever; cria snapshot/aplicação/destinatários/evento/recibo de operação dentro de orçamento seguro. Repetir mesma operação não duplica; requestId reutilizado com configuração diferente retorna409. Exceder limite de destinatários/operações aborta inteiro; nunca abrir uma aplicação parcialmente publicada. Duplicar turma usa aplicação separada e identidade própria.

Aplicação: `aberta → encerrada → arquivada`; pode estar efetivamente encerrada pelo prazo mesmo antes de alguém gravar mudança. Datas em epoch UTC no servidor, apresentadas no horário local do professor; evitar converter `datetime-local` com UTC como se fosse hora local. Prazo deve ser futuro ao publicar. Publicada: não editar versão, turma ou prazo por uma edição do formulário. Encerramento é explícito, revisado/idempotente; sem reinício destrutivo da mesma aplicação nesta fase. Remover destinatário deve registrar revogação; não apagar submissão histórica.

Resposta final: servidor lê aplicação/versão, vínculo atual, cadastro real da turma, destinatário e eventual submissão antes das escritas. Deriva identidade pelo Portal; body não escolhe respondente/owner. Validar prazo, estado, versão e valores. Criar resposta + marcar recibo privado do destinatário atomicamente; rascunho pode ser removido/encerrado na mesma transação. Não atualizar contadores/projeções compartilhados a cada resposta.

Replay de resposta confirmada, mesma versão/hash, retorna mesmo recibo sem gravação extra mesmo se prazo encerrou depois; revalidar acesso atual antes de devolver. Mesmo requestId com outro conteúdo ou tentativa de sobrescrever resposta enviada retorna409. Falha de commit não pode marcar envio recebido. Concorrência enviar/encerrar deve resultar em confirmação integral ou rejeição clara, nunca sucesso sem resposta canônica.

Rascunho: gravação explícita privada com revisão; não é envio. Distinguir salvando, salvo, falha, enviado e conflito. Não fingir suporte offline: conteúdo em edição deve permanecer quando rede falha, mas novo carregamento só promete recuperar o que foi persistido. Ao sair/trocar contexto, proteger alterações não salvas, descartar resultado tardio e nunca limpar revisão de operação ainda vigente. Sem autosave por tecla.

## 5. Autorização e privacidade

Docente deve ser verificado pelo adaptador existente compatível com a conta; Firebase/Django, quando aceitos, precisam produzir identidade canônica verificada no servidor. Não decodificar JWT sem verificar, aceitar UID/header livre ou ampliar compatibilidade por comparação de nomes. Reutilizar componentes de auth, não regras específicas de salas/jogos.

Aluno: cookie assinado do Portal e consulta ao vínculo atual `alunoLogin/{loginKey}/vinculos/{ownerUid}`, sem confiar somente em vínculos antigos do cookie. Comparar professor/turma/aluno, revogação, turma ativa e matrícula atual no Diário. Em erro de auth/serviço, negar de forma controlada; loginKey não vai para URLs, relatórios ou telemetria.

Professor só administra seus formulários/aplicações; aluno só lê formulário publicado atribuído e seu próprio rascunho/resposta. Respostas de colegas nunca são públicas. Modalidades anônima, institucional e entre pares são recusadas nesta fase, não simuladas por esconder nome. Escolas/nomes/campos de perfil não são prova de papel institucional. Fase1 é isolada por professor, sem compartilhamento institucional implícito.

DTOs de aluno usam lista positiva: apresentação pública da versão, contexto autorizado, prazo/situação e recibo/resposta própria; não serializar documentos de dono/auditoria/perfil. HTTP privado `private, no-store`; mutações validam origem real, sessão, corpo limitado e schemas. Sem segredos ou dados pessoais em mensagens brutas. Registrar ciclo de vida e pendências de retenção/base legal para configuração institucional antes de comercialização; não declarar conformidade jurídica automática.

## 6. Portal, páginas e APIs

Professor: `/avaliacoes` (modelos/formulários/aplicações), `/avaliacoes/nova`, `/avaliacoes/[id]` (editor/prévia) e `/avaliacoes/aplicacoes/[id]` (recebimento/listas/detalhe autorizado). Modelo A atende somente comissão selecionada da turma; B atende turma ou seleção autorizada. Nome do evento é editável. Não exigir Google, IA ou sala ao vivo para responder.

Aluno: `/aluno/formularios/[aplicacaoId]`; link sem sessão redireciona ao login existente com retorno interno validado. Após login, revalidar elegibilidade. Não criar link bearer secreto/público para contornar sessão.

APIs planejadas, ainda não implementadas:

| Método/rota | Contrato |
|---|---|
|GET/POST `/api/formularios`|listar paginado / criar rascunho ou cópia de modelo|
|GET/PATCH `/api/formularios/[id]`|ler / salvar com expectedRevision|
|POST `/api/formularios/[id]/publicar`|expectedRevision, turmaId, destinatários por ID, prazoEmMs e requestId; devolve aplicação/versão/recibo|
|GET `/api/formularios/aplicacoes`|listar aplicações próprias paginadas por turma/estado|
|GET `/api/formularios/aplicacoes/[id]`|contexto e acompanhamento, sem recalcular respostas completas|
|GET `/api/formularios/aplicacoes/[id]/respostas`|paginação de resultados próprios; detalhe individual autorizado|
|POST `/api/formularios/aplicacoes/[id]/encerrar`|expectedRevision/requestId|
|POST `/api/formularios/aplicacoes/[id]/revogar`|destinatário validado/revisão/motivo/requestId|
|GET `/api/aluno/formularios`|cards próprios no contexto professor/turma revalidado; cursor/limite|
|GET `/api/aluno/formularios/[id]`|formulário publicado e rascunho/recibo do próprio aluno|
|PUT `/api/aluno/formularios/[id]/rascunho`|respostas parciais, versão e revisão esperada|
|POST `/api/aluno/formularios/[id]/enviar`|versão, respostas, requestId e revisão da aplicação; identidade derivada da sessão|

401 sessão ausente/inválida;403 acesso indevido;404 inexistente autorizado;409 revisão/estado/envio conflitante;413 limite;422 validação;503 indisponibilidade sanitizada. Não vazar existência de recursos alheios. Cursors opacos não concedem acesso.

Integrar cards nas abas já existentes em `/aluno/notas` com `origem:'central_formularios'`, `aplicacaoId`, título, prazo, `categoria` e rota interna segura. Não criar salaCodigo/token antigo falso, inserir perguntas de escala no validador textual legado ou esconder a atividade em outra área. Manter atividades/jogos atuais intactos. Nova API independente evita inflar `/api/aluno/boletim`; falha de formulários tem aviso/retry próprio e não apaga boletim/jogos. Não usar helpers legados de consulta Firestore direta por aluno.

## 7. Recebimento, custos e medidas

Acompanhamento é de participação e reflexão, sem nota oficial, ranking acadêmico ou cálculo de desempenho acadêmico. Fase1 mostra destinatários previstos, recebidos, pendentes e indisponíveis por revogação/matrícula removida, com regras explícitas e sem negativos. Snapshot de publicação é histórico; autorização atual prevalece para novos envios. Leitura individual de respostas só pelo professor e com paginação; não há média, nota oficial ou interpretação IA nesta etapa.

Aluno não faz polling. Atualizar professor é manual, sem timer/SSE novo. Acompanhamento pode ler metadados dos destinatários, inclusive elegibilidade atual, mas não reler todas as respostas/textos para contar recebimentos. Detalhar diferença entre total histórico e destinatários ativos quando houver revogação. GET não corrige banco silenciosamente.

Listagens paginadas (padrão20, máximo50) e consulta de atribuições por contexto real; evitar varrer toda a coleção de formulários no Portal. Se usar collectionGroup de destinatários, filtrar módulo/owner/turma/aluno e declarar os índices; verificar dados e vínculo novamente antes de responder. Sem limite aplicado depois de uma varredura ilimitada.

Usar instrumentação existente de Firestore com módulo `atividades` e ator/responsável corretos; se necessário, acrescentar somente mapeamento dos novos caminhos para esse módulo. Não criar contador compartilhado atualizado por todos os estudantes, nem esconder leituras no orçamento. Medir1/30/60 alunos, rascunho/envio/replay, listagem e professor. Custo de envio deve ser independente do número de colegas; acompanhamento manual O(N) de metadados é diferente de polling por aluno. Relatar documentos/operações/bytes/retries, sem prometer custo zero.

Critérios e testes rastreáveis: `CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md`; modelos completos: `CENTRAL_AVALIACOES_MODELOS_JOGOS_ESCOLARES.md`. Sem alterações em produção, credenciais reais, IA, dependências ou migração nesta entrega externa. Revisão independente antes de publicação.
