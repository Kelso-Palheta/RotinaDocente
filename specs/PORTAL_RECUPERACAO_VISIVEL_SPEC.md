# Recuperação visível no Portal do Aluno

- Conferir o valor canônico e o snapshot publicado da aluna da turma 101, sem publicar ou lançar automaticamente.
- Mostrar no resumo de cada semestre a nota de recuperação publicada, inclusive zero, e o efeito no total: antes → depois. Usar `calcSemestre` e os mesmos pesos/fórmula existentes, sem alterar as notas bimestrais originais.
- Identificar qual nota bimestral foi substituída apenas no cálculo semestral. Se não houver melhora, explicitar que o total foi mantido. Com bimestre ausente, informar que o efeito depende das duas notas.
- Quando o snapshot não contém recuperação, mostrar ausência de nota publicada. Não inferir nota a partir das devolutivas nem consultar Diário privado pelo aluno.
- Preservar publicação explícita, isolamento individual, dados/PDF existentes e notas reais. Validar UI, zero/ausência, melhora, empate, sem melhora e incompleto; suíte completa, lint, build e revisão independente antes de commit/push.

## Validação — 11/12/2026
RED antes do componente; GREEN 11 testes focados. Suíte completa: 3.504 aprovados, 28 ignorados em 785 arquivos (768 aprovados, 17 ignorados). Lint zero erros/27 avisos existentes; build aprovado. Revisão independente sem bloqueios. Conferência autenticada somente leitura encontrou recuperação lançada no Diário e ausente do snapshot publicado; não houve publicação de notas nesta tarefa.
