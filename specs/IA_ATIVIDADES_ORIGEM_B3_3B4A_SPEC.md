# IA-03 B3.3b4a — Origem da correção de atividades

30/11/2026. **Aprovado tecnicamente localmente na terceira revisão independente**, após corrigir concorrência manual e eco do próprio erro. Focados 149/149, suíte atual 2743 aprovados/11 ignorados/zero falhas, build/lint/AST aprovados. Relatório `docs/analises/2026-11-30-ia03-b3-3b4a-terceira-revisao.md`. Registros de bloqueios anteriores são históricos. Contenção/capacidade de cota e B3.3b4b/B5/progressivo/legado/C continuam separados; sem publicação, gate, commit/push ou cobrança.

## Diagnóstico e divisão

**Segunda revisão independente (30/11, registro histórico pré-correção P2):** reprodução P1 corrigida; lote aguardava correção P2 no eco de `erro_correcao` (`docs/analises/2026-11-30-ia03-b3-3b4a-segunda-revisao.md` e `docs/prompts/2026-11-30-antigravity-ia03-b3-3b4a-correcao-eco-erro.md`). O próprio snapshot de `{status:'erro_correcao'}` invalidava a assinatura e suprimia `throw err`; corrigido na seção 6 de `docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md` reconhecendo apenas eco exato desse patch (mantendo bloqueio para sessão/contexto/entrada/correção concorrentes), pendente de 3ª revisão independente.

**Revisão independente de 30/11: não aprovado.** Resultado/erro de IA ainda pode sobrescrever correção manual mais recente observada no snapshot da mesma entrega. Reprodução independente com dois casos falhou; relatório `docs/analises/2026-11-30-ia03-b3-3b4a-revisao.md` e repasse de correção próprios. Registrar assinatura/versão dos campos relevantes de resposta/correção, bloquear concorrência observada antes da escrita e distinguir eco do próprio setDoc; preservar reprocessamento intencional sobre correção manual pré-existente. Sem promessa de cancelar escrita já iniciada.

Inspeção estática de `frontend/src/hooks/atividades/useEntregas.js`: `corrigirEntrega` captura entrega/atividade, aguarda `corrigirAtividade`, grava nota/status e chama `onNotaChanged` sem revalidar sessão, montagem ou recorte após a espera. O catch também grava `erro_correcao` e o finally limpa o indicador sem distinguir operação obsoleta. Isso é risco de aplicar resultado após mudança de contexto, não prova de incidente ou de permissão indevida no servidor.

Antes de revisão externa multimodal, proteger a aplicação local do resultado:

- **B3.3b4a (este lote):** conta/origem/concorrência do salvamento de correções IA no hook.
- **B3.3b4b (posterior):** revisão explícita de texto/imagens, fechamento de `/api/maritaca` e clientes de geração/correção; incluir guardas no transporte externo. Não certificar o gateway ou minimização com a conclusão de b4a.

## Requisitos

1. Somente `corrigirEntrega` de IA muda neste lote. Preservar correção manual, override, similaridade sem punição automática, fórmulas, arredondamento, conteúdo das notas, contratos Firestore, histórico anterior e sincronização do Diário. Não converter automaticamente resultados IA em revisão humana nem mudar política atual de salvamento; apenas bloquear operações obsoletas.
2. Antes de iniciar correção, exigir conta canônica válida pelo getter de sessão existente e integração reativa com contexto auth, sem alterar auth global. Capturar origem imutável: conta, activityId do hook, turmaId/bimestre normalizados pelo contrato existente, entregaId e versão da operação. Entrega deve pertencer ao recorte atual. Se atividade trouxer id explícito, rejeitar divergência com activityId; não inferir proprietário por alunoId, token ou nome.
3. Troca de conta/logout, activityId, turma ou bimestre e desmontagem invalidam operação. Guarda deve funcionar também com getter de sessão alterado sem rerender. Snapshot recebido depois não pode reatribuir propriedade a outra conta/entrega. Revalidar imediatamente antes de chamar corretor, depois de await, antes de cada setDoc (sucesso ou erro) e antes de callback de nota e atualização de estado. Não iniciar escrita quando a origem já estiver obsoleta.
4. Escrita Firestore já iniciada não pode ser desfeita pelo cliente: após await setDoc, revalidar antes do callback/estado. Documentar esse limite; não prometer atomicidade entre sessão e rede. Não reescrever rules ou autenticação para contornar isso.
5. Capturar callback da operação original, sem notificar callback de um recorte novo. Alteração de props/callback deve ser avaliada pelo contexto imutável, sem usar closure antiga como prova de que o contexto permanece ativo. Rejeitar chamadas de callbacks antigos de `corrigirEntrega` após mudança de recorte.
6. Trava síncrona impede duplicação para a mesma correção. Como `corrigindo` representa uma única entrega, manter no máximo uma operação IA por instância do hook; novo contexto pode iniciar operação nova. Resultado/catch/finally antigos não limpam indicador nem afetam a operação nova. StrictMode não pode desativar a instância legítima. Não fazer chamadas automáticas ao montar/trocar sessão.
7. Resultado obsoleto/cancelado não grava `erro_correcao`, não altera nota, não chama onNotaChanged e não aparece como sucesso. Preservar propagação do erro corrente e tratamento atual quando a origem segue válida. Logs não incluem resposta do aluno, chave ou objeto de erro bruto externo; usar diagnóstico controlado sem conteúdo sensível.
8. Não alterar `correcaoIA.js`, gateway, imagens, orçamento, prompts, modelo/provedor nem payloads nesta etapa. Bloqueio no hook não garante cancelamento de uma requisição externa já iniciada; essa fronteira será B3.3b4b.

## Testes e autorização

Novo teste previsto: `tests/unit/components/atividades/OrigemCorrecaoIAB334a.test.jsx`, com hook real, snapshots sintéticos e Firestore/corretor interceptados. RED antes de produção; cobrir sucesso válido multiquestão/legado, conta/logout sem rerender, recorte e callback antigo, desmontagem/StrictMode, erro tardio sem escrita, corrida após await setDoc, dupla chamada e finally antigo versus operação nova. Inspecionar setDoc e onNotaChanged, não apenas estados.

**Autorização específica recebida em 30/11/2026 (“Autorizo”):** somente fixtures de sessão canônica/contexto auth em `tests/unit/components/atividades/PenalidadeLegada.test.jsx` e `useEntregasManual.test.jsx` para casos de correção IA. Não alterar asserts de notas/status/histórico/penalidade, comportamento manual, payloads ou erros. Demais testes intocados; ampliar escopo exige autorização específica. Não aceitar conta ausente na produção para conservar fixture antiga.

Aceite: testes novos/regressões, lint, build, suíte completa sem falhas, hashes protegidos, comparação AST de todos os asserts antigos sem normalização e diff check. Não alterar timeouts/skips. Gate permanece fechado; sem dados reais ou serviços externos.
