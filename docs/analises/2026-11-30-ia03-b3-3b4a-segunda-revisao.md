# IA-03 B3.3b4a — Segunda revisão independente

30/11/2026. **Reprodução da P1 corrigida; lote ainda não aprovado por regressão P2 na propagação de erro.** Sem alterações produtivas ou em testes recebidos nesta revisão. Acrescentados teste independente e documentação/evidências; sem commit/push/deploy/gate. Incidente de cota continua prioridade distinta.

## P1 anterior

As duas reproduções independentes de correção manual concorrente passam intactas. Assinatura relevante protege entrada e correção; ações manuais na mesma instância invalidam a operação IA; eco do próprio sucesso é aceito sem suprimir callback. Testes de reprocessamento sobre manual pré-existente e metadados irrelevantes também passaram. Essa parte da correção está confirmada, sem prometer cancelar escrita Firestore já iniciada.

## P2 — Eco do próprio status de erro suprime erro corrente

No catch de `useEntregas.corrigirEntrega`, o hook grava `{ status: 'erro_correcao' }` e depois chama `operacaoAindaValida(origem)` sem reconhecer o eco dessa escrita. Se `onSnapshot` publicar o status antes de setDoc resolver, a assinatura relevante diverge da baseline; a função retorna e não executa `throw err`. O resultado da operação vira `undefined`, sem a rejeição esperada pelo handler da interface. Não é troca de conta ou correção humana concorrente: é a própria atualização legítima de erro.

Reprodução nova `tests/unit/components/atividades/EcoErroCorrecaoRevisaoIndependenteB334a.test.jsx`: corretor rejeita erro sintético; setDoc do status publica seu snapshot; operação resolve sem rejeitar. Teste falha porque `erroRecebido` é undefined em vez do erro original. Sem nota real ou chamada externa. O requisito de preservar propagação do erro corrente foi regressado pelo controle novo de assinatura.

## Verificações próprias

- Focados atuais: **43 arquivos aprovados e 1 falhou; 143 testes aprovados e 1 falhou**, exit 1 (`focados-entrega.log`). Incluem reproduções P1 intactas e os novos testes de eco/sucesso.
- Reprodução P2 separada: **1 falha** (`eco-erro-red.log`).
- Hashes protegidos da correção: **21/21 OK** (`hashes.log`).
- AST dos dois testes autorizados: **13/13 cadeias expect idênticas, sem normalização** (`verificacao-ast.txt`).
- ESLint do hook e `git diff --check`: limpos.
- Build/suíte completa não repetidos: falha funcional demonstrada. Logs da entrega são históricos, não aprovação independente atual.

Evidências próprias: `docs/evidencias/2026-11-30-ia03-b3-3b4a-segunda-revisao/`.

## Próxima correção

Reconhecer apenas o eco exato do próprio patch de status de erro, com demais campos relevantes e origem preservados, para propagar o erro original. Uma correção humana/entrada alterada, logout ou recorte obsoleto continua descartando erro/status/callback antigos. Não eliminar a guarda pós-setDoc nem aceitar qualquer snapshot com status de erro. Testar os dois caminhos e preservar o sucesso com eco.

Repasse: `docs/prompts/2026-11-30-antigravity-ia03-b3-3b4a-correcao-eco-erro.md`. Nenhuma nova autorização de testes antigos necessária para criar testes novos/corrigir produção. Gateway/multimodal b4b, b5, legado, modo progressivo, C e contenção/otimização de cota permanecem pendentes separados.
