# Questões multijogo — segunda revisão independente (R1)

03/12/2026. **R1 ainda não aprovada para publicação.** Conferidos contrato, fonte real, reproduções anteriores, pipeline de salvamento, gateway e revisão das variantes. Revisão complementar independente confirmou problemas de concorrência, aprovação e contexto enviado à IA. Sem alteração de fonte produtiva, dados reais, notas, dependências ou testes existentes nesta revisão.

## Correções confirmadas

As7 reproduções anteriores passaram. Domínio usa respostaCorreta, pares normalizados e hash cobrindo gabarito/imagem; seletores reconhecem variantes aprovadas. Salvamento chama adaptação fora da transação quando recebe BYOK; cliente já inclui headers de IA. A questão original é preservada em falha. Prompt e criação nova exigem4 alternativas. Questões revisadas/variantes são resolvidas no serviço. Payload canônico com variantes foi aceito por SDK Firebase Admin real em batch.set local sem commit/rede, corrigindo o undefined do primeiro relatório.

Isso não comprova execução do retroativo em produção nem disponibilidade efetiva das variantes em todas as sessões; nenhuma migração/liberação foi executada nesta revisão.

## Achados

| ID | Prioridade | Evidência e impacto | Aceite |
|---|---|---|---|
| M-R5 reaberto | P1 | `AdaptacaoVariantesService.js:89,110–120,230–240` deduplica em Map por instância e só persiste marcador depois da IA. `runtimeServidor.js` cria serviço novo por requisição. Duas instâncias com mesmo requestId executam2 chamadas de IA; reprodução nova confirma. Operação em voo na mesma instância também retorna sem comparar assinatura. | Reserva/idempotência compartilhada antes do I/O, por professor/fonte/revisão/formatos/payload. Requisições iguais entre instâncias não duplicam IA; payload diferente409 mesmo em voo. Retomada após falha/cancelamento sem segredos persistidos e sem IA em transação. |
| M-R9 | P1 | `AdaptacaoVariantesService.js:276–301` compara só revision da origem. Duas gerações com requestIds diferentes podem trocar variante aguardando revisão V1→V2 sem mudar origem; professor com préviaV1 aprovaV2 não vista ou regrava edição antiga. VersaoVariante existe mas não é exigida/comparada no pedido. Reprodução gera duas versões e confirma aprovação indevida sem409. | Contrato/UI devem enviar e validar revisão/hash/versão da variante efetivamente revisada para cada formato; troca concorrente resulta409 e exige nova prévia. Pedido idempotente vinculado ao mesmo conteúdo. Não autoaprovar nova versão por conta de confirmação antiga. |
| M-R10 | P2 | `GeminiVariantesGateway.js:27` ainda serializa correta:questao.correta em vez de respostaCorreta; também omite criterioOrdenacao. Geração recebe contexto incompleto da origem, especialmente para abertas/ordenação. Reprodução inspeciona o prompt e encontra gabarito ausente. | Enviar contexto canônico e contrato de saída explícitos por formato, incluindo gabarito e critério. Não obrigar IA a adivinhar resposta conhecida; contexto insuficiente permanece pendente. Sem chamadas reais para testar. |
| M-R6 parcial | P1 | `AulaGamificadaService.js:279–287` só dispensa padrão4 para existente<4. Questão legada com5/6 alternativas passa a falhar ao editar texto, embora especificação preserve legado>4 sem truncar. Reprodução com6 alternativas recebe422. | Distinguir criação/padrão novo de edição/importação de acervo legado autorizado; preservar2/3/>4 sem cortar ou inventar e manter integridade/gabarito. Novas MC seguem padrão4. |
| M-R8 parcial | P2 | `PainelVariantesMultijogo.jsx:182–213` mostra alternativas, pares e itens como span/li. Só enunciado e explicação são editáveis. Não é possível corrigir alternativa/gabarito/associação/ordem/critério antes de aprovar, apesar da declaração de editor completo. A lista de ordenação usa ordem física dos itens, não necessariamente a sequência de respostaCorreta. | Edição real dos conteúdos/gabaritos por formato, prévia da ordem correta canônica, validação antes da aprovação e preservação de IDs. Provar UI→HTTP→persistência, não apenas visualização de texto. |

## Evidências independentes

- Dirigidos multijogo:6 arquivos/17 testes aprovados, incluindo7 reproduções originais e o teste denominado nove_jogos_emulador.
- Atenção: `questoes_multijogo_nove_jogos_emulador.test.js` usa Map em memória. Criar9 salas nesse teste não é Firestore real, nem percurso UI→jogo→resposta. O emulador relatado pelo autor executou suites de salas/Central, não esse fluxo multijogo. Evidência real desse aceite segue pendente.
- Regressões progressivo LoteA:4 arquivos/28 testes aprovados. Total desses dirigidos45 aprovados.
- Novo `tests/integration/questoes_multijogo_segunda_revisao.test.js`:4 RED (concorrência entre instâncias, gateway, legado6 e aprovação obsoleta) +1 GREEN de validação local SDK sem rede/commit.
- Baselines5/5 multijogo e9/9 apresentações/Central conferidos por SHA-256. `git diff --check` aprovado. Logs em `docs/evidencias/2026-12-03-questoes-multijogo-segunda-revisao/`.
- Build/lint/suíte/emulador relatados pelo autor não foram repetidos após confirmar bloqueios. Testes antigos que cadastram MC com2/3 alternativas precisam inventário e autorização específica para adaptação, preservando verificações; não chamar suite completa aprovada.

## Próximo passo

Repasse `docs/prompts/2026-12-03-antigravity-multijogo-correcao-r2.md`. Corrigir achados, confirmar fluxo real dos nove jogos e retornar para terceira revisão. Não alterar notas, partidas históricas, liberação válida ou acervo de produção. Sem commit/push/deploy nesta revisão. Central de Avaliações R3 e Apresentações são lotes separados; suas pendências permanecem.
