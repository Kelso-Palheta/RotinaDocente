# Antigravity — Multijogo Lote B, correção R3

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Leia AGENTS.md, specs e `docs/analises/2026-12-03-questoes-multijogo-terceira-revisao.md`. R2 corrigiu reproduções anteriores e64 dirigidos passaram, mas dois bugs persistem. Preservar todas as correções válidas, testes antigos e demais lotes.

1. M-R5: reserva persistida precisa identidade exclusiva da TENTATIVA e proteção de posse (“fencing”) em TODAS as transições. Depois de120s, seB retoma reserva deA, sucesso/falha/descarte tardio deA não pode gravar questão nem marcador deB. Hoje finalização não valida reserva; catch compara assinatura igual. Revalidar atômico na transação de conclusão/falha, sem IA dentro da transação. Definir TTL/retomada/idempotência sem persistir credenciais, repetir efeito indevidamente ou deixar erro mascarado. Testar B termina→A termina e A falha enquantoB está em voo, entre stores/instâncias diferentes.
2. M-R11: assinatura de fonte/revisão não pode ser ignorada quando base de formatos coincide. Mesmo requestId concluído reapresentado após editar fonte deve409, não origem nova com replay:true/faltantes:[]. Provar edição só gabarito e enunciado/revision, replay original correto e divergências de formatos inclusive em andamento. Não reduzir chave de idempotência a ID/formato.

Começar por `tests/integration/questoes_multijogo_terceira_revisao.test.js` (2 RED) e corrigir implementação sem alterar/inverter aceites. Acrescentar cobertura necessária de reserva falha/retomada/posse e fluxo HTTP real. Manter todas as reproduções anteriores e HTTP/BYOK GREEN. Testar sem esperar120s usando relógio injetado; IA simulada.

Reexecutar prova REAL `questoes_multijogo_emulador_real` e regressões locais com Firestore demo/JDK portátil existente; preservar logs de timeout ou falha, não aumentar limite silenciosamente. Provar novamente9 jogos/respondentes/gabaritos, quatro alternativas e edição/revisão versionada. Sem chamada IA real, dados reais ou retroativo em produção.

Quatro fixtures antigas da Aula Gamificada (inventário na conclusãoR2) e cinco de Portal/paginação continuam sem autorização específica para alterar; não editar nem remover testes para concluir suíte. Corrigir independentemente os dois defeitos desta revisão e registrar precisamente o restante.

Atualizar TASKS/conclusão/evidências e pendências; dirigidos, emulador, suíte/build/lint/diffcheck proporcionais, hashes5/5 e9/9. Entrega local para próxima revisão, sem commit/push/deploy, dependências, migração, notas/Diário ou alterações em regras globais. Central/Apresentações separados.

Resultado adicional da revisão: nove jogos passaram no emulador real em7,44s com limite diagnóstico CLI30s; comando padrão5s falhou duas vezes. Preservar ambas as evidências. Propor prazo/organização proporcional para essa integração e solicitar autorização específica antes de alterar teste existente; isso não elimina os dois defeitos produtivos de reserva/replay.
