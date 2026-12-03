# Central de Avaliações Fase1 Implementation Plan

**Goal:** entregar formulários nativos identificados para Jogos Escolares, sem nota oficial e sem lançamento no Diário.

**Architecture:** domínio declarativo, serviços transacionais e BFF autenticado com Firestore existente. Turmas/alunos são lidos do cadastro atual; respostas e versões ficam em coleções próprias server-only. Portal apresenta cards nas abas existentes; não há sala ao vivo ou backend externo.

**Tech Stack:** Next.js/React, Firebase Admin, ferramentas de teste existentes. Sem novas dependências, IA automática ou Storage.

Executar localmente pelo Antigravity com TDD. O proprietário aprovou a Fase1 e esclareceu que ausência de nota no Diário não reduz o valor da avaliação. Preservar critérios, escalas1–5, reflexão e autoavaliação numérica opcional0–10; não converter em nota oficial nem integrar lançamento no Diário, inclusive como extensão implícita. Entrega externa sem commit/push/deploy, para revisão neste chat.

## Tarefa1 — baseline e domínio

Ler `CENTRAL_AVALIACOES_FASE1_SPEC.md`, `CENTRAL_AVALIACOES_MODELOS_JOGOS_ESCOLARES.md`, `CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md`, RULES/PRD e testes existentes. Há mudanças locais de apresentações não pertencentes a este lote: registrar hashes e preservar tudo, sem stashes/reset/clean/checkout destrutivos.

Criar `frontend/src/dominio/formularios/{modelo,modelosJogosEscolares,respostas,estados}.js` e os dois testes unitários previstos CF-01/02. Escrever teste RED, executar, implementar mínimo e confirmar GREEN por conjunto: tipos/limites, IDs estáveis, NA/opcional/exclusiva, templates e cópia imutável. Sem média nesta fase, nota oficial ou ranking acadêmico. Validar autoavaliação opcional0–10 finita/até2 decimais, distinguindo zero válido de ausência. Registrar schema antes das rotas; não inserir templates direto em produção.

## Tarefa2 — auth, store e contratos HTTP

Criar `frontend/src/infraestrutura/formularios/{acessoServidor,FirestoreStore,http,runtimeServidor}.js` e `frontend/src/aplicacao/formularios/FormulariosService.js` (pode separar serviços coesos, sem classe monolítica). Reutilizar verificadores de token/cookie e `getAdminDb`/instrumentação; inspecionar `infraestrutura/ai/acessoDocenteIA.js`, `infraestrutura/aula-gamificada/acessoServidor.js`, `lib/aluno/session.js` e `infraestrutura/atividades/acessoAluno.js` como referência, sem mudar seus contratos ou depender de sala.

CF-05 RED deve negar token inválido, UID livre, origem externa, body excessivo, dono alheio, destinatário/matrícula/vínculo revogado e leitura de resposta alheia. Validar contexto canônico e acesso atual, usando leitor injetável dentro da transação. Manter `private,no-store`, DTO de lista positiva e erros sanitizados. Confirmar GREEN antes de adicionar UI; nenhum acesso direto SDK cliente nas coleções novas.

## Tarefa3 — rascunho e publicação versionada

Adicionar rotas sob `frontend/src/app/api/formularios/` conforme tabela da spec. Criar CF-03/04 para salvar com revisão e publicar snapshots imutáveis em uma turma por aplicação. Fazer leituras/validações antes das escritas, calcular limite total de operações, criar destinatários somente de IDs de cadastro autorizados e gerar recibos idempotentes. Testar falta de cadastro, IDs falsos, limite, falha de commit, duas turmas independentes e edição posterior do construtor sem mudar aplicação existente.

Não escrever em `atividades`, `entregas`, `notasAluno` ou `professores/*/turmas/data` para fabricar compatibilidade. A Central usa aplicações/respostas próprias e leitura do cadastro. Confirmar ausência dessas escritas em testes.

## Tarefa4 — aluno: rascunho, envio e link

Adicionar `frontend/src/app/api/aluno/formularios/` e serviços correspondentes. Criar CF-06/07/09 antes de implementar: rascunho/revisão, prazo com relógio servidor, body tipado, versão atribuída, confirmação atômica, replay e conflito, troca de conta/contexto e resposta tardia. Identidade deriva da sessão e vínculo atual, não do URL/body.

Criar `frontend/src/app/aluno/formularios/[aplicacaoId]/page.js` e `components/formularios/FormularioAluno.jsx` com renderer compartilhado. Sem timer/polling ou professor ao vivo. Link com retorno interno validado ao login; não criar credencial bearer pública nem expor loginKey na URL. Rascunho salvo não equivale a enviado; preservação de texto/erro/conflito deve ser demonstrada.

## Tarefa5 — construtor e modelos

Criar páginas `/avaliacoes`, `/avaliacoes/nova`, `/avaliacoes/[id]` e componentes `CentralAvaliacoes`, `EditorFormulario`, `PreviewFormulario`, `RendererFormulario`, `PublicarFormulario`. Navegação pelo hub existente com permissão verificada, sem menu que apenas esconde API desprotegida.

Criar CF-11/15: editar título/textos/obrigatório/opções/ordem, adicionar/remover seção e pergunta, cópia de modelo, prévia igual ao renderer aluno, validação acessível e revisão de salvamento. Somente construir/copiar antes da publicação; aplicação recebe snapshot. Não inferir comissão por nome ou cadastro duplicado; professor seleciona membros reais. Sem botões IA desabilitados/promessas de recursos futuros no fluxo do produto.

## Tarefa6 — integração às abas do Portal

Alterar minimamente `frontend/src/app/aluno/notas/page.js`: buscar a nova API no contexto já carregado, adicionar cards `origem:central_formularios` às mesmas abas e despachar rota própria. Pode extrair `frontend/src/dominio/formularios/portal.js` e componentes de card para não duplicar regras. Não aumentar o DTO do boletim com todas as respostas nem usar `getAtividadesDoAluno` via Firestore direto.

CF-10 RED com atividades antigas+jogos+formulários deve demonstrar que aluno encontra o formulário, envia e o vê em Realizadas; prazo/fechamento sem envio o coloca em Encerradas sem fingir resposta. Falha própria tem aviso e retry explícito, preservando demais seções. Se fixture antiga precisar adaptação, não editar: apontar trecho exato para autorização e continuar tarefas independentes.

## Tarefa7 — recebimento, segurança e custo

Adicionar painel por aplicação com listas paginadas/contagens e detalhe da resposta própria do professor; implementar encerramento/revogação auditados. Sem nota oficial, sincronização com Diário, ranking acadêmico, análise IA, gráficos ou exportações nesta fase.

Executar CF-08/12/13/14. Emulador local/projeto demo com SDK real:30 envios, replay concorrente, encerramento concorrente, interrupção/retomada e negação de acesso SDK direto. Medir1/30/60 estudantes, bytes/retries, leitura paginada do Portal, atualização manual docente por metadados e respostas individuais. Não atualizar um documento comum a cada envio ou reler conteúdo completo de todas as respostas para contar recebimentos. Confirmar ator/responsável e classificação no consumo existente como Atividades; mapeamento adicional só se necessário e testado, sem mudar permissões do painel administrativo.

Se índices novos forem necessários, acrescentar somente declarações correspondentes em `frontend/firestore.indexes.json` e documentar pré-requisito de deploy. Não executar criação de índices, migrações ou configurações em produção. Rules atuais negam raízes novas; não abrir acesso direto. Testar, não presumir.

## Tarefa8 — validação e entrega

1. Novos testes com comandos da TESTS_SPEC específica; dirigidos do Portal/atividades/auth existentes; suíte completa, lint dos alterados, build e diffcheck. Não enfraquecer teste antigo ou regra de linter. Separar ignorados/emulador e registrar falhas pré-existentes sem corrigi-las fora do escopo.
2. Capturas sintéticas em viewport real390/768/desktop com medidas de overflow, teclado/foco/erros e textos longos. Percurso real local professor→publicação→aluno→envio→recebimento sem alterar produção. Roteiro manual de homologação autenticada separado.
3. Atualizar TASKS e relatório `docs/analises/2026-12-03-central-avaliacoes-fase1-conclusao.md`, evidências em `docs/evidencias/2026-12-03-central-avaliacoes-fase1/`: RED/GREEN, hashes, custos, índices, capturas, limitações e pendências. Não declarar integração ao Diário: ela foi excluída por decisão do usuário.
4. Entregar diff local para revisão independente. Sem commit/push/deploy, instalação de dependências, chamada real de IA ou escrita de dados acadêmicos reais. Não marcar módulo pronto somente por mocks de componentes isolados.
