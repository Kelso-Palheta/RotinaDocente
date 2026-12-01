# Jogos avaliativos integrados — plano de implementação

**Goal:** acesso centralizado no portal, execução remota individual e gestão segura de salas.
**Architecture:** serviço de aplicação existente com progresso individual; domínio puro para compatibilidade/categorias; rotas autenticadas e componentes atuais. Reinício clona conteúdo congelado atomicamente, sem alterar resultados anteriores.
**Tech Stack:** Next.js, React, Firestore Admin, Vitest existentes.

1. Criar testes novos de serviço com store transacional estrito; comprovar Red.
2. Implementar validação remota, projeção individual, avanço e recibos preservando regras de cada jogo.
3. Implementar arquivamento/reinício transacionais, idempotência, autorização e nova atividade independente.
4. Criar testes de contrato/portal e gestão; comprovar Red; ligar rotas, API cliente, criação, portal e botões.
5. Verificar regressões e suíte completa, lint/build; revisar isolamento, concorrência, gabarito e notas. Registrar evidências e pendências antes de qualquer publicação.

Design aprovado pelo pedido explícito de implementação. Trabalho nesta sessão, sem delegação e sem editar testes existentes. Preservar alterações alheias do checkout.

Revisão independente realizada: dois P2 corrigidos com três reproduções Red/Green; revisor confirmou resolução. Build final 50/50 aprovado. Suíte final aprovada sem concorrência com build: 2790 testes aprovados, 11 ignorados, zero falhas. Plano executado localmente; publicação/homologação real pendentes.
