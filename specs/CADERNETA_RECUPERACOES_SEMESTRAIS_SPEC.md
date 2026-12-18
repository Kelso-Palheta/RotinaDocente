# Recuperações semestrais na caderneta anual — 18/12/2026

- Exportar no PDF e CSV as notas de Rec. 1º semestre e Rec. 2º semestre, inclusive zero, mantendo vazios distintos de zero. Preservar a coluna histórica de recuperação final.
- Identificar a substituição efetivamente aplicada por calcDesempenhoAnual: bimestre, nota original e nota usada. Exemplo: `1º bim: 3,90 > 10,00`. Sem substituição efetiva, informar isso quando houver recuperação registrada; ausência não inventa nota.
- Usar S1.substituted/S2.substituted e finalN1/finalN2 calculados pela implementação atual. Não alterar fórmulas, notas originais, recuperação, totais, aprovação, banco ou publicação de notas.
- PDF A4 paisagem: duas colunas próprias de recuperação, cabeçalho repetido em todas as páginas, células e nomes sem sobreposição/corte, explicação da indicação. CSV mantém as colunas históricas e acrescenta quatro colunas de recuperação/nota substituída.
- Testes novos com ambas recuperações, substituição do primeiro/segundo bimestre e empate, zero/ausência/sem efeito/bimestre ausente. Confirmar totais iguais aos atuais e objetos de entrada intactos. Conferir PDF real com nomes longos/múltiplas páginas e CSV por valores/colunas.
- Rodar suíte completa, lint/build e revisão independente. Publicar após aprovação. Dados reais somente leitura para comparação e geração; nenhum lançamento de notas.

## Evidências de validação
- Suíte completa: 3.577 testes aprovados, 31 ignorados; nenhum teste existente alterado. Build aprovado; lint sem erros (29 avisos preexistentes).
- PDF real de três páginas revisado visualmente e CSV de 17 colunas conferido: os 34 alunos da turma 101 mantêm os mesmos bimestres, totais semestrais e total anual da caderneta original.
- Revisão independente sem bloqueios: projeção usa os resultados do cálculo atual e não grava dados acadêmicos.
