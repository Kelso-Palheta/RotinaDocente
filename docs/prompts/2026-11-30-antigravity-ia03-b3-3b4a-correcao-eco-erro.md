# Antigravity — B3.3b4a: preservar erro corrente após eco de erro_correcao

Leia AGENTS.md, specs/IA_ATIVIDADES_ORIGEM_B3_3B4A_SPEC.md e docs/analises/2026-11-30-ia03-b3-3b4a-segunda-revisao.md. Correção local delimitada, sem commit/push/deploy/gate, dependências, dados reais ou IA externa. Não misturar com incidente de cota.

## Estado e falha

A P1 de sobrescrita manual foi corrigida; reproduções intactas passam. Porém, catch grava status erro_correcao e chama operacaoAindaValida(origem); o snapshot do próprio status diverge da assinatura inicial e suprime throw err. A interface recebe operação resolvida undefined, sem o erro do corretor.

Novo teste intocável `tests/unit/components/atividades/EcoErroCorrecaoRevisaoIndependenteB334a.test.jsx` (RED: erroRecebido undefined). Corrigir principalmente `frontend/src/hooks/atividades/useEntregas.js`: distinguir eco exato da própria escrita de erro, preservando origem e todos os demais campos relevantes, e propagar erro corrente original após setDoc. Não retirar a guarda pós-espera, não aceitar qualquer status erro_correcao, não confundir correção humana concorrente com eco próprio. Se sessão/recorte/entrada/nota mudar de verdade, descartar operação antiga sem status/callback/erro indevido.

## TDD e preservação

Capturar baseline/hashes. Confirmar RED da reprodução intacta; acrescentar testes novos para eco legítimo de erro, atualização humana concorrente durante escrita de erro, logout/recorte nessa espera e falha que não altera status porque entrega já estava corrigida/revisada. Sucesso com eco próprio e repros P1 continuam verdes. Preservar notas/payloads/manual, funções de segurança e testes existentes; nenhuma autorização adicional para editar testes antigos neste repasse.

Executar novos testes, unit/components/atividades, integração correcao_atividades_gemini e unitários de imagens/orçamento; ESLint --max-warnings=0; `NODE_USE_SYSTEM_CA=1 npm run build`; suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` no frontend, sequencialmente. Falhas de outros lotes devem ser relatadas exatamente, nunca removidas/ignoradas para declarar verde. Conferir hashes protegidos, 13 cadeias expect sem normalização e git diff --check.

Salvar evidências novas e atualizar conclusão, spec/TASKS/TESTS_SPEC com estado real e pendências. Entregar para revisão independente, sem autoaprovação. Cota/polling/Lote B, b4b, b5, modo progressivo e C continuam separados.
