# Questões multijogo — terceira revisão independente (R2)

03/12/2026. **R2 ainda não aprovada para publicação.** Revisados fonte, provas anteriores, HTTP/BYOK, reserva persistida, aprovação versionada e fluxo real no emulador. Revisão complementar independente confirmou os dois achados abaixo. Nenhuma fonte produtiva, teste anterior, dependência, nota ou dado real alterado nesta revisão.

## Avanços confirmados

As quatro reproduções da segunda revisão passaram, junto à validação do payload SDK. Gateway envia respostaCorreta/critério; legado6 é editável; aprovação valida versão/hash da variante; editor permite corrigir conteúdo/gabarito nos formatos. Reserva é persistida antes de IA, evitando duplicação imediata entre instâncias. Endpoints de salvar voltaram ao contrato HTTP sem BYOK; preparação ocorre por chamada separada do cliente. Essas correções não resolvem a posse após expiração e o replay após nova revisão.

## Achados

| ID | Prioridade | Evidência / cenário | Aceite |
|---|---|---|---|
| M-R5 reaberto | P1 | `AdaptacaoVariantesService.js:180–217` retoma reserva após120s, mas conclusão em:259–335 não lê/verifica token de posse da tentativa. IniciarA, avançar relógio120001ms, retomarB, concluirB e depoisA faz A antiga substituir conteúdo deB. Reprodução com dois stores sobre persistência comum/transações serializadas confirma enunciado antigo vencedor. Catch:241–246 também pode marcar tentativa nova como falha porque compara somente assinatura. | Cada reserva/tentativa tem identidade exclusiva e validação atômica de posse em sucesso, falha, descarte e retomada. Tentativa expirada não altera questão nem marcador do sucessor, mesmo com mesma assinatura/origem. IA fora da transação, sem segredos persistidos; aprovação e versões revisadas preservadas. |
| M-R11 | P2 | Condição:174 usa divergência da assinatura completa E da base. Nova revisão/hash com mesmos formatos mantém base igual; requestId antigo concluído devolve origem NOVA com replay:true/faltantes:[], embora variantes novas estejam pendentes (:177–178). Reprodução edita fonte/revision, recria pendências e confirma replay indevido em vez de409. | Vincular operação à revisão/hash completos e recusar409 quando requestId é reapresentado sobre fonte diferente. Nunca reportar revisão nova como adaptada por recibo antigo. Preservar replay correto da operação original e conflito de payload inclusive em voo. |

## Verificação independente

- **14 arquivos/64 testes dirigidos aprovados,1 arquivo/1 teste de emulador ignorado** fora do host local. Inclui HTTP/BYOK, edição de variantes, legado, reproduções anteriores e regressões progressivo. Log `dirigidos.log`.
- Novo `tests/integration/questoes_multijogo_terceira_revisao.test.js`: **2 RED** comprovam takeover sem proteção e replay após editar fonte. Relógio injetado, IA simulada, persistência comum com transações serializadas; nenhum sleep real de120s, chamada de IA ou dado real.
- Emulador real: primeira execução isolada do teste dos nove jogos atingiu timeout padrão5000ms; mantida em `emulador.log`. Repetição com comando exato da entrega (três arquivos, mesmo limite de tempo, sem editar testes) registrada em `emulador-repeticao.log`; também atingiu5000ms no mesmo teste;2 arquivos/4 testes restantes passaram. A verificação padrão do teste dos nove jogos não ficou aprovada nesta revisão. Não ocultar a primeira falha nem confundir storeMap com emulador.
- Baseline multijogo5/5 e apresentações/Central9/9 por SHA-256; `git diff --check` aprovado.
- Não repetida suíte global/build/lint após bloqueios confirmados; resultados completos do autor continuam evidência dele. Quatro fixtures antigas de Aula Gamificada2/3 alternativas e cinco de Portal/paginação da Central seguem dependentes de autorização específica. Falhas da Central são outro lote.

## Encaminhamento

Repasse `docs/prompts/2026-12-03-antigravity-multijogo-correcao-r3.md`. Corrigir os dois defeitos e retornar para revisão. Sem commit/push/deploy, retroativo real, mudanças em notas/permissões globais ou mistura com Central/Apresentações. Homologação autenticada e aprovação final continuam pendentes.

Diagnóstico adicional anunciado ao usuário: repetir somente o teste real dos nove jogos com `--testTimeout=30000` pela CLI, sem alterar qualquer arquivo de teste, para medir conclusão do ciclo. Isso não substitui nem apaga as duas falhas no comando padrão. Resultado em `emulador-diagnostico-30s.log`.

Resultado diagnóstico: **1/1 teste real dos nove jogos aprovado em7,44s**, com CLI `--testTimeout=30000` (processo7,98s). Houve MetadataLookupWarning do SDK; dados/testes utilizaram projeto demo e host local. Duas execuções anteriores permaneceram reprovadas no limite padrão5s. O ciclo funcional no emulador foi observado, mas a configuração/organização de tempo do teste padrão ainda precisa tratamento explícito, sem enfraquecer asserções e mediante autorização se modificar teste existente.
