# Terceira revisão independente — jogos e consumo

01/12/2026. **R2-J3 e R2-C2 corrigidos; resta um P2 em R2-C1. Publicação dos lotes ainda não aprovada.**

Revisado `docs/prompts/2026-12-01-antigravity-ajustes-segunda-revisao.md`, comparando fontes/testes com o manifesto da segunda revisão e a árvore local sobre HEAD `06a8096`. Sem modificação de fonte ou de testes existentes, instalação, migração, cloud, commit, push ou deploy nesta revisão.

## R3-C1 — P2: gravações diferidas perdem o responsável autorizado
`frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js:65` guarda somente tipo/dados nas entradas de `set/create/delete`. O subescopo autorizado existe durante a operação de domínio e a criação de projeções, mas o flush em `:220` executa posteriormente, fora desse subescopo. `infraestrutura/consumo/firestoreAdmin.js` captura identidade na chamada nativa: nesse momento o responsável já voltou a ser nulo.

Reprodução independente com handler HTTP real, ator `{tipo:'aluno',loginKey}`, `FirestoreRevisaoStore`, instrumentação Admin e telemetria reais sobre DB sintético:
- Sala ao vivo: entrar HTTP200 registra cinco gravações com `prof_A`; responder HTTP200 registra **seis gravações com responsável nulo**, apesar de leituras pós-autorização corretamente atribuídas a `prof_A`.
- Sala remota: entrar HTTP200 registra uma gravação sem responsável; responder HTTP200 registra duas sem responsável.
- Ator opaco do aluno é preservado. Não se demonstrou mistura de contas nem perda de dados acadêmicos: o filtro pelo UID do professor subconta as gravações de seus alunos.

O contexto capturado no adaptador nativo não resolve o buffer intermediário. Preservar identidade validada por operação desde o enfileiramento até o commit final, inclusive escrituras derivadas de projeções. Essa informação deve permanecer metadado interno da observabilidade, sem ser persistida nos documentos acadêmicos. Manter operações sem contexto explicitamente não atribuídas; não inferir professor pelo caminho, corpo ou última requisição. Preservar transação read-before-write, retries, idempotência e emissão única após commit.

Teste novo necessário: requisição real entrar/responder/avançar → buffer de EstadoLeituraService → flush → adaptador Admin → telemetria, para ao vivo e remota, aluno com dois professores e requisições concorrentes. Conferir todas as gravações efetivamente confirmadas, não apenas existência de algum evento atribuído ou sucesso HTTP.

## Correções confirmadas
- R2-J3: reprodução anterior imutável agora remove `versaoLeitura` da remota, exclui projeções e conclui nova versão ao vivo com ordem válida de transação no guard do adaptador. Limpeza ocorre no buffer, sem escrita nativa antecipada. Dirigidos de transação passaram; teste SDK novo continua ignorado sem emulador.
- R2-C1 parcial: catálogo com dois professores, leituras pré-autorização neutras e callback tardio já preservam escopos corretos. A pendência agora é a identidade das gravações diferidas descrita acima.
- R2-C2: sete dias inclusivos aceitos, oito rejeitados422 antes da chamada externa; datas reais, extremos isolados e DST preservados nos testes.
- J1/J2 preservados nas verificações independentes: nota histórica7 mantida e nota10 na coluna nova; editor real continua materializando atividade pela API. Sem novas alterações nos checksums/domínio, snapshot readOnly ou fila/hook do Diário.

## Evidências e próximos passos
Scripts, outputs e logs em `docs/evidencias/2026-12-01-terceira-revisao-jogos-consumo/`. O revisor principal reexecutou o script imutável de J3 e a prova das gravações ao vivo; revisão independente adicional confirmou entrada/resposta remotas. Nenhum endpoint externo ou dado real foi utilizado.

Repasse restrito: `docs/prompts/2026-12-01-antigravity-contexto-gravacoes-diferidas.md`. Preservar os cenários já corrigidos. Homologação autenticada390px/rede lenta e SDK/rules em emulador continuam pendentes e não são substituídos por Node/jsdom.

## Validação final desta revisão
- `npm test -- --maxWorkers=2`: **3.045 aprovados, 15 ignorados; 632 arquivos aprovados, 7 ignorados**, exit0. A reprodução de R3-C1 usa os handlers reais sobre DB sintético e expõe um caso ausente na suíte oficial atual.
- `npm run build`: exit0, **51/51 páginas**. ESLint dirigido dos sete arquivos alterados desde o manifesto anterior: exit0, sem erros ou warnings. `git diff --check`: aprovado.
- Dirigidos independentes de consumo: **47 testes/16 arquivos aprovados**; subconjunto sobreposto, não somar. Transações: cinco aprovados, um teste de emulador ignorado. J2 integrado continuou aprovado.
- SDK/rules não reexecutados em emulador, conforme indisponibilidade de Java registrada pelo executor. Testes ignorados não foram contabilizados como aprovados. Homologação autenticada390px/rede lenta continua pendente.
- Logs e manifesto atualizados nesta pasta de evidências. Nenhuma fonte ou teste antigo alterado pelo revisor; sem publicação.
