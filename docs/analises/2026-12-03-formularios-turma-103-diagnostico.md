# Formulários da turma103 — diagnóstico somente leitura

03/12/2026. Pedido do proprietário: verificar formulários publicados dos Jogos Escolares ausentes no painel do aluno. Nenhuma aplicação, destinatário, resposta ou nota real alterada; não houve republicação de formulário.

## Confirmado

- Publicação integrada já concluída em produção: commit40d03df e registro7ba6929; Vercel Production READY, código do Portal entregue contém `/api/aluno/formularios`.
- Duas aplicações abertas para turma103, com prazos futuros: participação/autoavaliação para32 destinatários e comissão para3. A turma tem35 matrículas; todos os35 destinatários das duas aplicações correspondem a matrículas atuais e nenhum está revogado.
- Os sete índices estão READY. A consulta real usada na listagem do Portal (modulo/destId e ordenação publicadoEmMs/aplicacaoId), executada somente em leitura com projeção de identificador, retornou200 e encontrou a aplicação para o destinatário amostrado.
- Consulta de vínculos do docente encontrou69 registros da turma103, todos com alunoId e nenhum revogado; registros podem representar acessos/aliases distintos, não69 alunos.
- O Portal carrega os formulários ao abrir `/aluno/notas` ou acionar nova tentativa. Não há polling automático para economizar leituras. Página aberta antes da publicação não recebe lista nova automaticamente.

## Limite do diagnóstico e próximo passo

O usuário informou ainda não ter conferido após recarregar em **Boletim → Atividades e Tarefas → Pendentes**. Orientado esse caminho; não republicar as aplicações. Homologação em uma sessão real de aluno permanece pendente. Se continuar ausente após atualizar, identificar aluno afetado e resposta HTTP da sessão, preservando cookies e credenciais.

A observação inicial sobre índices faltantes referia-se ao estado anterior à implantação. Na verificação atual eles estão prontos; não atribuir a ausência relatada depois da publicação à falta de índices sem reproduzir erro da sessão.

Evidências agregadas em `docs/evidencias/2026-12-03-formularios-turma-103/`, sem nomes, logins ou respostas dos estudantes.
