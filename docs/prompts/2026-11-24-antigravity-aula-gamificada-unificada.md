# Antigravity — Aula Gamificada unificada

## Pedido do usuário
Um único módulo «Aula Gamificada», com três áreas: «Revisão interativa», «Sala de jogos» e «Revisar sozinho». Todo jogo deve ter versão em sala e para revisão autônoma em casa, em qualquer disciplina. Implementar em entregas separadas e verificáveis; não apresentar somente navegação como conclusão do pedido.

## Primeiro: validar o desenho
Apresentar brevemente estas decisões e obter aprovação antes de implementar, conforme a skill brainstorming:
- Um único acesso no painel docente e no Portal. Dentro dele, três áreas claras. URLs antigas continuam funcionando como atalhos, sem perder salas, histórico ou favoritos.
- Revisão interativa conserva introdução por tema seguida imediatamente das questões desse tema, cronômetro, revelação, feedback e ranking existentes.
- Sala de jogos mantém preparação, questões manuais/IA/anexos, modalidade, turma, avaliação e relatórios. Acrescentar a plataforma como experiência em sala, preservando os nove jogos atuais.
- Revisar sozinho oferece os nove jogos atuais mais plataforma. Aluno escolhe conteúdo liberado, dificuldade, modalidade e quantidade compatível. Inicio, avanço, revelação e conclusão automáticos; sem comandos do professor.
- Para jogos de disputa, treino contra adversário virtual claramente identificado ou meta de progresso. Resultado virtual nunca se mistura com desempenho do aluno; nenhum aluno fictício no histórico/ranking real.
- Acerte ou Perde autônomo usa variante objetiva já revisada; respostas abertas pendentes de julgamento não recebem nota automática inventada. Explicar falta de conteúdo compatível e permitir outro jogo/conteúdo.
- Manter liberação docente por turma e isolamento. Não abrir todo o banco de questões ao aluno.

## Inspeção obrigatória
Ler AGENTS.md, specs/RULES.md, PRD.md, TESTS_SPEC.md e specs de Aula Gamificada, avaliação, catálogo/disputas, Revisão ao Vivo e Revisão Autônoma V1/V2. Validar código real antes de escolher nomes/contratos finais.

Pontos de entrada:
- frontend/src/app/aula-gamificada, app/revisao, app/aluno/aula-gamificada, app/aluno/revisao e app/aluno/revisar.
- frontend/src/components/aula-gamificada/HubDocente.jsx, CatalogoModalidades.jsx, PrepararSala.jsx, jogos/*, audiovisual/*.
- frontend/src/components/revisao/* e revisao-autonoma/*.
- frontend/src/dominio/aula-gamificada/modalidades.js e questoes.js.
- frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js e sessaoV2.js.
- Adaptadores HTTP e stores correspondentes.
Hoje o catálogo autônomo filtra apenas multipla_escolha. Expandir com validação por modalidade, não remover o filtro sem implementar os demais contratos e gabaritos privados.

## Entregas
1. Navegação e catálogo únicos: professor/aluno, três áreas, compatibilidade das rotas e dados antigos; matriz explícita de jogos × sala/autônomo × tipos de questão. Não duplicar motores nem bancos.
2. Revisão autônoma de todos os jogos: reaproveitar mecânicas visuais por adaptadores; acrescentar avaliadores determinísticos no servidor para pares, ordenação e demais ações. Persistir modalidade/versão e estado suficiente para retomar. Manter V1/V2 antigos legíveis. Não converter silenciosamente sessões em andamento.
3. Plataforma em sala e integração completa: docente prepara/acompanha, alunos jogam; comandos coerentes com a modalidade, projeção e relatório. Preservar o modo autônomo. Consolidar histórico com filtro por disciplina, conteúdo, jogo, data e modo. Registrar acertos, erros, tentativas, aproveitamento e conclusão; pontos lúdicos separados.

Atualizar specs e testes de aceite ANTES de src. Entregar cada etapa para revisão; sem commit/push antes da revisão deste chat.

## Segurança e regras
- Gabarito e avaliador autoritativos no servidor. Aluno recebe somente desafio autorizado e feedback após resposta/encerramento.
- Histórico por conta/aluno; autorização revalidada a cada ação; troca de conta/conteúdo cancela respostas antigas.
- Resposta e avanço idempotentes, concorrência versionada, sem pontos ou tentativas duplicados após retry/reconexão.
- Pares sem IDs que revelem associação; embaralhamento não vaza gabarito. Ordenação corrigida pelo contrato já existente.
- Não alterar notas automaticamente. Avaliação em sala mantém vínculo, revisão e lançamento explícitos existentes. Treino em casa registra aprendizagem sem escrever no Diário.
- Não chamar IA para simular adversários nem para julgar respostas objetivas; não publicar rascunhos automaticamente. Manter BYOK.
- Preservar áudio móvel corrigido em c4a81be e extração PDF corrigida em 3cca356.
- Não alterar testes existentes para fazê-los passar; criar regressões. Se expectativa antiga bloquear requisito novo, informar exatamente qual antes de alterar.
- Preservar alterações alheias no workspace; não incluir PainelAluno/PainelProfessor/PodioRevisao/TelaProjecao de revisao nem lib/auth-context.js sem necessidade comprovada e revisão separada.

## Aceite e evidências
- Matriz completa: cada jogo inicia, recebe ação real, corrige, revela feedback, avança, conclui e retoma tanto em sala quanto sozinho. Não basta renderizar cards.
- Regressões de sessão antiga, autorização, privacidade, retry, empate/pontuação, pares/ordenação, retomada, retirada de liberação e nenhuma escrita em notas no autônomo.
- Computador e celular: teclado, controles de toque separados, pausa, áudio por gesto, interrupção, modo silencioso/volume e opção de reativar; movimento reduzido.
- Testes completos, lint e build em cópia isolada sem arquivos alheios; registrar resultados reais. Capturas desktop/celular com dados sintéticos; declarar quando emulação, nunca alegar teste em iPhone físico sem fazê-lo.
- Relatório conciso com arquivos, decisões, migrações/compatibilidade, matriz testada, pendências e limitações. Não declarar concluído enquanto faltar jogo em um dos modos.

## Ajuste adicional solicitado — seleção da revisão autônoma
- Exibir a disciplina «Arte / ENEM» (incluindo variações de caixa/espaçamento) como «Arte». Preservar a identidade/valor original usado no servidor e nas sessões antigas; não migrar nem regravar silenciosamente questões ou histórico. Aplicar apresentação consistente nas opções e resumos desta experiência, sem renomear o acervo ENEM específico.
- Substituir «Conteúdo e dificuldade» por campos independentes: «Conteúdo» (somente nome do assunto, sem dificuldade/turma concatenadas) e «Dificuldade» (Fácil, Médio, Difícil).
- Deduplicar nomes de conteúdo na disciplina escolhida. O campo de dificuldade apresenta somente níveis realmente disponíveis para aquele conteúdo autorizado; não fabricar questões nem oferecer nível sem material.
- Manter professor/turma/vínculo como contexto real. Se houver o mesmo conteúdo em mais de um vínculo, resolver mediante contexto separado/visível, sem juntar bancos de professores, esconder a origem ou trocar silenciosamente o vínculo.
- Payload continua com disciplina original, professorId e contexto autorizado, conteúdo e dificuldade selecionados. A apresentação «Arte» não pode provocar catálogo vazio ao consultar registros legados «Arte / ENEM».
- Trocar disciplina/conteúdo limpa escolhas incompatíveis, atualiza quantidade disponível/configuração de fases e bloqueia início até seleção válida. Atualização do catálogo invalida seleção indisponível sem deixar payload antigo.
- Aceite: «Representatividade Negra» aparece uma só vez no campo Conteúdo; selecionar esse assunto revela os níveis disponíveis no campo Dificuldade. «arte urbana» é outro conteúdo, sem sufixo de turma ou dificuldade. Histórico e retomada existentes continuam funcionando.
- Criar regressões para rótulo legado, deduplicação, seleção de dificuldade, quantidades por nível, reset/invalidação e isolamento entre professores/turmas. Preservar testes existentes; quando a expectativa antiga do campo combinado exigir alteração, informar antes de alterá-la.
