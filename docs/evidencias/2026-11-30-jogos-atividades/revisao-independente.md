# Revisão independente — resumo

Revisor: agente separado, GPT-6.1-Sol, somente leitura.

1. P2: arquivamento/reinício com respostas abertas sem correção inviabilizava publicação posterior. Correção: bloqueio transacional antes de qualquer escrita, preservando correção e retry. Novos testes de ambas operações passaram.
2. P2: raia da Natação remota derivava de pontos e antecipava acertos. Correção: percurso de etapas concluídas, identificado como participação; pontos/nota continuam privados. Novo teste passou.

Segunda avaliação: ambos resolvidos, sem novo P1/P2 nos fixes. Revisão estática, sem execução de testes pelo revisor e sem validar Firestore real.
