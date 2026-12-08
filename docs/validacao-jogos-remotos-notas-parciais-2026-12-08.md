# Validação — notas parciais de jogos remotos

## Escopo
Revisão e envio ao Diário das participações remotas concluídas, sem encerramento global ou alteração de prazo. Prévia e confirmação vinculadas a seleção, notas, matrícula, escala, ano e estado do Diário. Notas de pendentes e publicação no Portal permanecem separadas.

## Evidências
- Suíte completa sobre a fonte final: **761 arquivos aprovados, 17 ignorados; 3.460 testes aprovados, 28 ignorados; nenhuma falha**, saída zero. Comando em `frontend/`: `caffeinate -i -m -s npx vitest run --dir ../tests --maxWorkers=2`; duração 534,65 segundos. Nenhum timeout alterado ou exclusão adicional de testes.
- TDD: novos testes observaram bloqueio por encerramento e cálculo por rodada coletiva; implementação passou os 20 cenários iniciais. A correção posterior de pendências observou dois novos RED antes de GREEN.
- Resultado focal final: 22 testes aprovados em cinco arquivos novos. Nenhum teste existente alterado.
- Regressões do módulo: 378 aprovados, sete ignorados, 51 arquivos aprovados e quatro ignorados. Depois do ajuste de pendências: 30 testes aprovados em 11 arquivos de avaliação/Diário.
- Conformidade independente aprovada: turma arquivada rejeitada; envio parcial, novas conclusões, fechamento integral e publicação posterior preservados.
- Qualidade/segurança independente aprovada: seleção/snapshot, zero, conflitos, isolamento e leituras antes de escritas. Cenário adicional com três alunos e lotes distintos comprova revisão de lote anterior, replay sem escrita e limpeza de pendências somente dos reenviados.
- Lint global: saída zero; zero erros e 27 avisos.
- Build final de prévia aprovado, estado Ready: https://rotinadocente-divv4omp7-kelso-palhetas-projects.vercel.app.

## Limites
Dados e identidades sintéticos em memória. Nenhum lançamento de notas reais, encerramento de sala real, alteração de prazo ou uso da chave de IA do professor. Publicação de código não lança notas: o professor precisa conferir e confirmar cada envio.

Logs locais: `/private/tmp/jogos-parciais-pendencias-green.log`, `/private/tmp/jogos-parciais-regressoes.log`, `/private/tmp/jogos-parciais-pendencias-regressoes.log`, `/private/tmp/jogos-parciais-lint-global.log`, `/private/tmp/jogos-parciais-preview-final-build.log` e `/private/tmp/jogos-parciais-suite-final.log`.
