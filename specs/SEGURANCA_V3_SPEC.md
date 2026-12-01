# Segurança V3 — correção anterior à expansão curricular

Autorização do usuário: corrigir segurança primeiro, depois integrar currículo/BNCC (26/11/2026). Preservar fluxos, dados e notas; não ativar billing/Storage, migrar dados ou publicar sem validação. Manter alterações locais conforme decisão vigente.

## Etapas e gates

1. Dependências: corrigir versões alcançadas pelos alertas conhecidos, com fontes oficiais, sem `audit fix --force`, sem downgrade de Firebase e sem alterar semântica das notas. Remover happy-dom somente após confirmar ausência de uso no runner (jsdom permanece). SheetJS deve vir da distribuição oficial corrigida, preservando importação/exportação e CFB/DOCX. Fixar versões/overrides justificadas e testar o lockfile resolvido, não somente manifestos.
2. Acesso: o cadastro global de login compartilha identidade entre professores. Restringir enumeração, alteração de identidade e acesso a notas alheias preservando resolução de homônimos, publicação, vínculos, redação, atividades e Portal. Transição deve ser coordenada com BFF/SDK e validada em emulador local; nunca implantar regras parciais que bloqueiem fluxos legítimos.
3. BYOK: isolar configuração por conta e revisar segredo em armazenamento. Não remover silenciosamente chave legada ou mudar contrato de serialização/persistência exigido por testes anteriores; preparar migração explícita se necessária. Nenhum segredo em logs/erros.
4. Currículo: somente após gates prioritários de segurança, selecionar dataset versionado com fonte/licença verificáveis; manter revisão docente, jogos avulsos e notas independentes. Não usar base independente como autoridade MEC nem inventar códigos.

## Aceitação da etapa 1

- Next/eslint-config alinhados em versão corrigida; React existente compatível.
- PDF.js, sanitizador, Tiptap, Sharp, Zod e transições corrigidas preservam contratos.
- Nenhuma dependência happy-dom sem uso no runner; jsdom continua ativo.
- Ausência de alertas críticos/altos conhecidos no novo audit, ou bloqueio documentado e explícito sem alegar correção completa.
- Suíte completa e build aprovados; sem modificação de testes antigos para esconder regressões.

Testes: novo contrato de versões resolvidas em `tests/contract/seguranca_dependencias_v3.test.js`; regressões existentes de extração, renderização, Firebase Admin/runtime, Tiptap e APIs. Demais etapas exigem novos testes de autorização e isolamento antes da implementação.

## Contenção imediata — boletim individual
Antes de responder ao aluno autenticado e vinculado, projetar `bimestres.*.notas` somente para seu `alunoId`. Aplicar inclusive a documentos legados que contenham o mapa da turma inteira. Preservar atividades, configuração, zeros e recuperação individual. Omitir colegas também nas novas publicações e sincronizações. Esta contenção não substitui o fechamento coordenado das regras globais.

## Autenticação da publicação
`POST /api/publicar-notas` deve verificar Bearer com Firebase Admin (`verifyIdToken`, incluindo revogação) e comparar UID verificado com `userId` antes de qualquer leitura/gravação. Ausência, expiração, revogação ou token inválido: 401; UID divergente: 403. Falhas de infraestrutura falham fechadas. Não aceitar cookie de aluno nessa operação. Preservar recortes, recuperação, zero e resultados por aluno. Usuário autorizou adaptar somente a autenticação simulada nos dois testes existentes de publicação. Fixtures verificam o token sintético `teste` e retornam UID `p`; demais verificações permanecem intactas.

## Etapa 2A — isolamento das notas publicadas
- Novas notas publicadas/sincronizadas usam `professores/{uid}/notasAluno/v2_{base64url(JSON([turmaId,alunoId]))}`, protegido pela regra de proprietário existente. Nenhum prefixo de string será aceito como prova de autoria.
- `notasAluno/{recordId}` global será inacessível diretamente por qualquer SDK cliente, inclusive ao autor; registros permanecem intactos. Nenhuma migração em massa.
- Portal lê primeiro o caminho privado; se ausente, lê legado somente pelo BFF/Admin após validar sessão e vínculo vivo professor/turma/aluno. Aplica projeção individual aos dois formatos. Falha de leitura privada não libera fallback silencioso.
- Todos os escritores conhecidos (publicação, sincronização e integração de simulado) passam ao caminho privado. A publicação parcial deve manter os demais bimestres existentes, inclusive ao iniciar documento privado a partir de legado: isso exige leitura/combinação segura do legado no servidor ou preservar leitura composta no Portal por bimestre.
- Escolha nesta etapa: Portal combina bimestres e recuperação do legado com os campos privados prevalecendo, mantendo zeros e sem transportar colegas. Respostas nunca incluem metadados de outros alunos. Documento privado pode ser parcial; publicação anual pode declarar substituição integral para não ressuscitar períodos removidos.
- Testes em emulador: SDK de A não lê/lista/altera/exclui notas de B nem globais, IDs com prefixos semelhantes não concedem acesso; A mantém acesso ao próprio caminho. Portal preserva legado, recorte, zero e isolamento.
- Cadastro global de logins continua em transição separada (2B); não anunciar isolamento completo enquanto esse fluxo estiver pendente.

Detalhe de composição 2A: sincronizações que substituem todo o mapa de bimestres marcam `bimestresCompletos: true` (isso não substitui recuperação legada). Publicação parcial grava recuperação sem valor como `null` explícito, evitando ressuscitar valor legado removido; zero permanece zero.

Complemento 2A: sincronização individual e simulado substituem somente os bimestres enviados por máscara; não declaram publicação completa. Sincronização da turma pode marcar `bimestresCompletos` e a publicação anual marca `publicacaoCompleta`. Recuperação removida em recorte usa null explícito para impedir ressurreição do valor legado; zero permanece zero. Simulado publica o período completo do Diário canônico atualizado, preservando atividades/configuração/outras notas do próprio aluno. Autorizado somente adaptar o simulador de máscaras em `sincronizacao_notas_privadas_v3`; asserções preservadas.

Regressão de emulador identificada durante 2A: criação de entrega exige existência explícita de `professorId` antes de comparar o campo. Ausência deve falhar fechada como permissão negada, preservando atualização de entregas legadas pelo dono. Teste antigo de atividades reproduziu HTTP 500 nas regras HEAD; experimento isolado com guarda explícita retornou 403 e aprovou todos os cinco testes, sem alteração do teste.

## Etapa 2B — registro global de acesso
- BFF docente exclusivo, Bearer Firebase verificado com revogação; sem autorização por UID recebido no corpo/cookie de aluno. Origem externa recusada; resposta no-store; limites de payload/ações.
- Resolver/registrar recebe apenas turmaId/alunoId; nome, nascimento, homônimos e professor são obtidos do Diário privado canônico (fallback legado por UID explícito). Aluno/turma ausentes: recusar antes de ler registro global. Nenhuma busca global por nome ou enumeração de alunos de outras contas.
- Resolução compara candidatos de login sem devolver identidade global existente. Saída contém somente login/hash da identidade canônica do próprio professor. Conflito não sobrescreve nem revela o nome alheio.
- Registro transacional: lê Diário, candidatos, identidade, vínculo e perfil antes de escrever. Identidade base criada somente se ausente, jamais sobrescrita/excluída. Vínculo pertence ao UID autenticado; modo de redação preserva contexto existente e recusa conflito. Concorrência deve revalidar candidato e Diário.
- Listagem limitada aos vínculos do próprio UID e à sua turma/roster; não aceitar nome arbitrário como filtro de identidade externa. Exclusão somente de vínculo próprio, nunca identidade global.
- Clientes passam pelo BFF para resolução/registro. Publicação de notas usa o mesmo serviço no servidor; redação registra/verifica contexto antes da transação de publicação. SDK não lê nem escreve a identidade base; dados mínimos são projetados pelo BFF.
- Regras finais: base alunoLogin nega toda leitura/escrita SDK. Vínculos permitem somente leitura/exclusão no caminho exato do próprio UID, sem escrita de contexto pelo cliente. Sem wildcard de collection-group.
- Compatibilidade: login do aluno/Portal/Admin e sessões atuais preservados; sem migração em massa, sem mudar formato de login ou criar senha silenciosamente. Cadastro global compartilhado por identidade nominal continua limitação funcional existente; não alegar autenticação forte do aluno.
- Não implantar regras antes de adaptar todos os consumidores ativos. Testes existentes exigem autorização separada caso seus simuladores precisem representar o novo serviço; não enfraquecer verificações de notas/isolamento/histórico.

Refinamento 2B: negar também GET SDK da identidade base (legados podem conter metadados de outros professores). Redação valida/registre acesso pelo BFF antes da transação privada; nenhuma chamada de rede dentro da transação SDK. Regras de vínculos permitem leitura/exclusão apenas no caminho global exato do próprio UID, sem criação/alteração SDK. Remover wildcard de collection-group dos clientes: listagem e limpeza de órfãos passam pelo BFF, com revalidação transacional do vínculo e do Diário. Limpeza não exclui vínculos com IDs legados insuficientes para comprovar orfandade. Índice privado paginado, sem teto global de vínculos; nenhuma listagem visível truncada.

Revisão 2B — proibir collection-group global no registro: outro docente pode criar documentos privados com campo professorUid forjado e esgotar o limite do destinatário. Substituir por índice `professores/{uid}/acessosAluno/{loginKey}`, mantido atomicamente pelo BFF com o vínculo. SDK não pode escrever esse índice (excluir a coleção da regra recursiva de dono). Lista/limpeza consultam somente esse prefixo, revalidam vínculo global exato e contexto privado. Para listar legados sem índice, derivar candidatos do próprio roster (formatos de data atual e DDMM) e ler somente os vínculos exatos do próprio UID. Limpeza recebe até 200 hashes candidatos de alunos removidos, valida formato e relê vínculo/Diário em transação; nunca usa nome/caminho arbitrário para autorização, nem apaga identidade. Não excluir legado sem IDs suficientes. Nenhuma enumeração global ou migração em massa.

Gates finais 2B: índice privado paginado por nome do documento (páginas de 200), sem teto global de 500 vínculos por professor. Listagem consulta somente a turma solicitada e reúne todas as páginas, sem truncar dados visíveis. Limpeza retorna cursor seguro e continua páginas mesmo sem órfãos na página atual; exclusões em até 200 pares vínculo/índice por transação. Turma removida comprova orfandade de vínculo legado mesmo sem alunoId. Com turma ativa e vínculo sem alunoId, só revogar candidato explicitamente informado quando não corresponde a nenhuma chave atual nem a nome do roster completo; manter se faltar evidência. Índice nunca autoriza sozinho: reler vínculo exato. Sem alterar notas/histórico ou excluir identidade.

Modo redação impõe preservação de contexto no servidor mesmo quando o cliente informa preservarContexto=false.

Origem no runtime Next: comparar Origin ao Host real recebido (mesmo protocolo da URL do servidor), normalizando porta padrão e rejeitando Host malformado; não confiar em x-forwarded-host arbitrário. Next pode montar request.url com localhost mesmo para requisição legítima por IP/LAN. Sem Host em transporte sintético, comparar à URL. Origin externo/null/divergente é recusado antes de autenticação/I/O. Teste de build real deve cobrir localhost e127.0.0.1.
