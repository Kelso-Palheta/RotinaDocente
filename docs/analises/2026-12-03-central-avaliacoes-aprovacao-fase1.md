# Central de Avaliações — aprovação e recorte da Fase1

03/12/2026. Usuário aprovou a primeira fase da auditoria de leitura e, durante a preparação, determinou que não há lançamento no Diário nem atividade com nota. Essa decisão substitui a proposta anterior de notas finais/autoavaliação0–10/integração de notas para esta Central.

Escopo aprovado concretizado: formulários manuais identificados, dois modelos Jogos Escolares, publicação por turma/versão/prazo, acesso nas abas do Portal, rascunho/envio/recibo e acompanhamento docente. Escalas1–5 representam percepções, não notas; síntese de autoavaliação é textual. Não confundir evento esportivo com sala de quiz ao vivo.

Auditoria anterior encontrou componentes reaproveitáveis em `infraestrutura/atividades/acessoAluno.js`, `app/api/aluno/entregar/route.js`, `app/api/aluno/boletim/route.js`, `app/aluno/notas/page.js`, `infraestrutura/ai/acessoDocenteIA.js`, `lib/aluno/session.js` e instrumentação de consumo. A Central deve ter schema/validação próprios, sem reusar o validador textual legado para escalas, IDs de sala fictícios, cadastro duplicado ou acesso direto do aluno ao banco. Documento DATABASE_SCHEMA possui trechos históricos; seguir credenciais/configuração atuais do código, não restaurar armazenamento remoto de chaves.

Arquitetura/modelagem/contratos: `specs/CENTRAL_AVALIACOES_FASE1_SPEC.md`. Modelos com perguntas revisáveis: `CENTRAL_AVALIACOES_MODELOS_JOGOS_ESCOLARES.md`. Matriz CF-01..CF-15: `CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md`. Plano e prompt externos em `docs/plans/2026-12-03-central-avaliacoes-fase1.md` e `docs/prompts/2026-12-03-antigravity-central-avaliacoes-fase1.md`.

Esta preparação alterou apenas documentação; nenhum código/teste/dependência/configuração/banco foi alterado. Não executou testes de um módulo ainda inexistente nem afirma que os protótipos já estejam integrados. Alterações locais de apresentações preservadas; seu enquadramento16:9 e Gemini real continuam pendentes em escopo separado. Nenhuma mensagem foi enviada automaticamente ao Antigravity.

Validação documental:6 documentos novos presentes,30 IDs únicos de perguntas nos dois modelos,15 casos CF completos, ausência de campo de nota nos modelos e `git diff --check` aprovado. Somente seções novas da Central em TASKS/TESTS_SPEC foram preparadas para commit; alterações locais anteriores de apresentações não foram incluídas.

Próximo passo: Antigravity implementar localmente com TDD; revisão independente; homologação autenticada sintética e decisão de publicação. IA transversal/relatórios analíticos/exportações/QR/anonimato/instituições permanecem fases futuras; notas oficiais e integração de lançamento no Diário estão excluídas, não apenas adiadas.
