# Antigravity — Cota Lote A: polling antigo não pode cancelar cooldown novo

Leia AGENTS.md, specs/AULA_GAMIFICADA_COTA_CONTENCAO_SPEC.md e docs/analises/2026-11-30-incidente-cota-jogos-segunda-revisao.md. Local, sem commit/push/deploy/billing/migração/dependências/dados reais. Não misturar com useEntregas/IA.

P2 anterior de reconexão manual corrigida e reproduções intactas verdes. Nova corrida: GET de estado iniciado antes de uma falha de cota de enviarResposta termina depois com HTTP 200, zera cooldownAteMs/erro e retoma polling de 5 s. Teste independente intocável `tests/unit/components/aula-gamificada/CotaRespostaPollingConcorrenteRevisao.test.jsx`: RED, nova consulta ocorre antes dos 60 s.

Corrigir principalmente `frontend/src/components/aula-gamificada/useSalaGamificada.js`. Versionar restrição/evento de quota e capturar versão na consulta. Sucesso e erro comum antigos não podem remover/quebrar indicação ou prazo de quota posterior; não substituir por conectando/conectado nem antecipar timer. Apenas consulta nova válida após o prazo pode restaurar conexão. Preservar uma tentativa na expiração, estado/recibos, visibilidade/StrictMode/limpeza de contexto e reconexão manual imediata em falha comum sem quota. Cota recebida via comando e resposta deve ter o mesmo tratamento. Não retirar guardas ou estender deadline arbitrariamente por sucesso/clique.

TDD: preservar teste independente; acrescentar casos de comando, erro comum de polling antigo, novo evento de quota estendendo prazo enquanto há requisição, sucesso novo após deadline restaurando estado e timers sem duplicação. Sem autorização para editar testes recebidos; corrigir implementação e criar novos testes.

Capturar baseline e hashes por lote. useEntregas.js diverge do baseline por trabalho IA paralelo: documentar, não sobrescrever/reclassificar. Rodar novos/HTTP/polling/reconexão/medição + regressões Aula Gamificada; lint --max-warnings=0; build `NODE_USE_SYSTEM_CA=1 npm run build`; suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` sequencialmente no frontend. Falhas conhecidas de outros lotes devem ser registradas, não excluídas silenciosamente. Conferir preservação/hashes e git diff --check.

Salvar logs novos, atualizar conclusão/spec/TASKS/TESTS_SPEC e devolver para revisão independente. Sem autoaprovação. Lote B estrutural, restauração de capacidade real e pendências IA/progressivo permanecem separados.
