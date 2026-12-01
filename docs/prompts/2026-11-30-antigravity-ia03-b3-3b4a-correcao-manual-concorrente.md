# Antigravity — B3.3b4a: impedir IA atrasada de sobrescrever correção humana

Leia AGENTS.md, specs/IA_ATIVIDADES_ORIGEM_B3_3B4A_SPEC.md e docs/analises/2026-11-30-ia03-b3-3b4a-revisao.md. Esta é correção do lote anterior, separada do incidente prioritário de cota; não misturar arquivos/evidências de polling/Firestore quotas. Sem commit/push/deploy/gate, dependências, chamadas IA ou dados reais.

## Falha e escopo

Hook atual valida identidade, mas aceita resultado/erro antigo após snapshot observar uma correção manual nova na mesma entrega: sucesso substitui nota 9 por 3 e apaga notaRevisada/revisor; erro grava erro_correcao sobre status revisado. Reprodução intocável: `tests/unit/components/atividades/CorrecaoManualConcorrenteRevisaoB334a.test.jsx`, dois casos RED. Não editar esse teste ou testes recebidos.

Modificar principalmente `frontend/src/hooks/atividades/useEntregas.js`: capturar versão/assinatura relevante dos dados de entrada/correção e conferir antes das escritas e callbacks. Se snapshot observar resposta alterada ou correção mais recente, descartar a IA e seu erro sem setDoc/onNotaChanged nem sucesso artificial. Não depender apenas de activityId/aluno/turma/bimestre. Preservar payloads, notas, arredondamento, correcaoAnterior, penalidadePlagio:false, funções manuais e sincronização; não bloquear toda entrega com status manual, pois reprocessamento explícito sobre correção manual pré-existente é permitido.

**Atenção ao eco do próprio setDoc:** onSnapshot pode publicar a escrita IA antes do await resolver. Não invalidar o callback legítimo só porque sua própria nota mudou; usar controle de estágio/origem para distinguir eco esperado e concorrência observada. Não prometer cancelar escrita já enviada. Se alteração de outra função do hook se mostrar necessária, limitar-se à invalidação da operação IA para proteger correção humana, sem mudar seus payloads/fórmulas, e justificar no relatório.

## TDD adicional obrigatório

Além de tornar a reprodução intacta verde, criar testes novos para: alteração da resposta durante espera; sucesso normal com eco próprio do snapshot antes de setDoc resolver; correção manual já existente antes do clique seguida de IA intencional; mudanças irrelevantes não cancelam; atualização humana observada antes da escrita bloqueia resultado e erro. Guardas de conta/recorte/dupla chamada/StrictMode/finally antigos continuam verdes. Testes existentes não têm nova autorização de edição; duas fixtures autorizadas anteriormente permanecem restritas a sessão/contexto.

Capturar baseline/hashes. Executar RED/GREEN, regressões unit/components/atividades, integração correcao_atividades_gemini e unitários de imagens/orçamento; lint --max-warnings=0; `NODE_USE_SYSTEM_CA=1 npm run build`; suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` no frontend. Preservar 13 cadeias expect, conferir hashes protegidos e git diff --check.

Salvar evidências novas, atualizar conclusão/estado da spec/TASKS/TESTS_SPEC e devolver para revisão independente. Não autoaprovar. Manter incidente de cota, B3.3b4b, B5, modo progressivo, legado e C como pendências distintas.
