# Antigravity — Contenção de cota: reconexão não pode furar Retry-After

Leia AGENTS.md, specs/AULA_GAMIFICADA_COTA_CONTENCAO_SPEC.md e docs/analises/2026-11-30-incidente-cota-jogos-revisao.md. Corrigir somente o Lote A local; sem commit/push/deploy, faturamento, migração, dependência ou dados reais. Não misturar com useEntregas/IA b4a.

## Falha reproduzida e correção mínima

Em `frontend/src/components/aula-gamificada/useSalaGamificada.js`, reconectar chama executarCiclo com ignorarCooldown:true, permitindo consulta imediata depois de quota. EmVoo não protege contra respostas rápidas seguidas de novos cliques.

Remover o bypass de quota: enquanto deadline estiver ativo, reconectar preserva estado/erro/indisponibilidade e no máximo garante um timer para o restante da espera. Clique não antecipa nem prorroga o deadline e não cria timers/pedidos concorrentes. Ao expirar, executar uma única tentativa; preservar reconexão manual imediata em erro comum sem quota. Cooldown recebido por enviarResposta/enviarComando também vale para reconectar. Manter polling 5 s, aba oculta, retomada, StrictMode, troca/unmount e recibos/idempotência.

Teste independente intocável: `tests/unit/components/aula-gamificada/ReconexaoCotaRevisaoIndependente.test.jsx` (RED: fetch passa de 1 para 2 imediatamente após reconectar). Torná-lo GREEN corrigindo produção. Não alterar teste recebido nem sua expectativa para legitimar bypass. Acrescentar testes novos para vários cliques com resposta rápida, ausência de extensão do prazo, expiração sem duplicação e quota recebida numa ação explícita seguida de reconectar; controle positivo de reconexão em erro comum.

## Preservação e verificação

Capturar baseline dos arquivos do lote. Divergência atual de useEntregas em relação aos hashes da contenção é trabalho de lote distinto: documentar, não sobrescrever arquivo nem reclassificar modificação como parte da contenção. Nenhuma autorização para mudar testes existentes neste repasse.

RED/GREEN; testes novos/HTTP/polling/medição e regressões da Aula Gamificada. ESLint --max-warnings=0 dos alterados; build `NODE_USE_SYSTEM_CA=1 npm run build`; suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` no frontend, sequencialmente para evitar contenção. Se houver falha conhecida em teste independente de outro lote, registrar exatamente e não apagar/ignorar silenciosamente; não declarar suíte integral verde indevidamente. Conferir hashes fora do escopo e git diff --check.

Salvar evidências novas, atualizar conclusão/spec/TASKS/TESTS_SPEC e devolver para revisão independente. Proposta estrutural Lote B continua sem implementação; não afirmar que polling de 5 s resolveu a capacidade do Spark ou recuperou cota. Não publicar antes da revisão.
