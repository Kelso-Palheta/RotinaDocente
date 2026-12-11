# Lançamento individual da recuperação semestral

## Defeito e escopo
A transação cliente consulta entregas inexistentes de destinatários pendentes. As regras exigem documento existente para comprovar a autoria; a leitura é recusada antes de lançar o aluno completo. Não ampliar permissões nem criar entregas fictícias.

## Contrato
- Revalidar somente os alunos completos selecionados, suas parcelas e documentos existentes identificados na prévia. Sem seleção explícita, conservar a seleção padrão dos completos.
- IDs de entrega aceitos: canônico da atividade/turma/aluno ou legado da atividade/aluno. Validar os campos persistidos e propriedade da atividade na transação.
- Preservar verificações da revisão do Diário, conjunto, composição, ano, semestre e snapshots dos alunos selecionados. Nota alterada, entrega removida, contexto divergente ou referência inválida bloqueiam toda a gravação.
- Alunos pendentes ou não selecionados não geram leituras de entregas nem gravação de notas. Novas entregas deles não impedem lançar os selecionados.
- Preservar idempotência, substituição manual explícita, prazos, respostas, outros alunos/semestres e publicação separada no Portal.
- Validar regressões existentes, suíte completa, lint, build e revisão independente. Confirmar em produção a prévia; lançamento real continua dependendo da ação docente.

## Evidência de validação — 11/12/2026
- RED: 3 falhas reproduzidas com leitura de entrega ausente recusada.
- GREEN: 19 testes do escopo e regressões aprovados.
- Regras reais no emulador: entrega ausente recusada, existente permitida ao dono e recusada a outra conta (3 verificações). Nenhuma regra alterada.
- Suíte completa: 3.497 aprovados, 28 ignorados em 784 arquivos (767 aprovados, 17 ignorados); zero falhas.
- Lint: zero erros, 27 avisos preexistentes. Build de produção aprovado.
- Revisão independente aprovada sem bloqueios. O caminho normal de entrega impede duplicatas canônica/legada; nenhuma migração de dados integra esta correção.
