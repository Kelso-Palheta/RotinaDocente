# Publicar somente a recuperação no Portal

## Escopo
Após lançar recuperação, avisar que o Diário foi salvo e que publicar no Portal exige confirmação. No conjunto, oferecer “Conferir e publicar recuperação”, independente do bimestre selecionado no Diário.

## Contrato e segurança
POST `/api/recuperacao/publicacao`: ações `previa` e `publicar`, Firebase Bearer verificado inclusive revogação; UID vem da sessão, corpo limitado e origem da mutação validada. Corpo com conjuntoId; confirmação inclui alunos selecionados e hash da prévia. Nunca confiar em notas enviadas pelo cliente.

Servidor lê conjunto próprio e Diário canônico. Valida turma única ativa, ano, semestre 1/2, conjunto não cancelado, destinatários únicos e matrícula vigente. Publicar somente nota numérica 0–10 já lançada no Diário. Ausência não vira zero; nota inválida bloqueia. Não recalcular a partir de entregas.

Prévia sem escrita mostra turma/ano/semestre, aluno, nota do Diário, recuperação publicada efetiva privado+legado e situação: pendente, sem alteração ou alteração. Hash SHA256 da conferência inclui UID/contexto/versão/destinatários/valores. Confirmação revalida tudo transacionalmente antes de gravar. Snapshot alterado exige nova prévia; repetir quando selecionados já estão iguais retorna sem alteração com zero gravações. Nenhuma gravação antes da confirmação.

Só atualizar `recuperacao.rec1` ou `recuperacao.rec2` e `atualizadoEm` nos boletins privados dos selecionados. Preservar bimestres, outro semestre, marcadores e legado, acessos, demais alunos/turmas, Diário e entregas. Não publicar resultados reais durante a validação. Nenhuma abertura de Rules ou nova credencial.

UI com seleção explícita dos alterados, alunos pendentes/iguais desabilitados, contexto visível, confirmação distinta da conferência, estado ocupado e proteção contra resultados atrasados/troca de conta/conjunto. Erro de conflito limpa prévia, falha permite nova conferência. Publicação restrita ao semestre do conjunto.

## Aceite
Testes novos de serviço (preservação integral, origem legado, zero/ausência, stale e conflito, idempotência, contexto/isolamento, seleção/rollback), HTTP (autorização/limites/contrato) e UI (prévia sem publicar, confirmar seleção, erro e contexto). Testes existentes intactos; suíte completa, lint/build e revisão independente antes de commit/push.

## Evidência — 11/12/2026
- RED antes dos novos serviço, rota e componente; 24 testes focados aprovados (incluindo regressões da recuperação).
- Mock ESM de autenticação ajustado com autorização específica do usuário, sem mudar cenários ou verificações.
- Emulador real com dados sintéticos: semestres 1 e 2, nota zero, preservação de bimestres/outro semestre e retry sem alterar updateTime.
- Suíte completa: 3.523 aprovados, 28 ignorados em 788 arquivos (771 aprovados, 17 ignorados), zero falhas.
- Lint zero erros/27 avisos preexistentes; build de produção aprovado. Revisão independente aprovada sem bloqueios.
- Conferência em produção limitada à prévia. Nenhum lançamento/publicação de notas reais como teste.
