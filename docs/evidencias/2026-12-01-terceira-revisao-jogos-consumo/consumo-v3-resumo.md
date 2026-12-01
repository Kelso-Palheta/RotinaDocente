# Terceira revisão independente — consumo por usuário

Data: 01/12/2026. Escopo: R2-C1/R2-C2, contexto por operação e regressões diretas. Somente novas evidências; fontes e testes anteriores intocados. Sem dados reais ou publicação.

## Resultado
R2-C2 aprovado nos cenários delimitados. R2-C1 corrigiu o catálogo multi-professor e callback tardio já reproduzidos, mas ainda perde o responsável das gravações em buffer dos jogos. Um achado P2 remanescente; não constitui falha de isolamento/leitura acadêmica ou de salvamento da resposta, e não deve ser apresentado como perda de notas.

## P2 — preservar identidade no primeiro buffer, antes de enviar ao SDK
- `frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js:65-80`: `tx.set/create/delete` guardam apenas tipo e dados; identidade do subescopo autorizado não é capturada.
- `EstadoLeituraService.js:220-221`: flush chama métodos nativos depois de sair dos subescopos. `firestoreAdmin.js:80` captura identidade nesse segundo enfileiramento, já neutra. Captura no adaptador Admin não recupera contexto perdido no buffer anterior.
- `AulaGamificadaService.js:1079-1081`: responder deliberadamente usa `propagarConsumo:false` e executa negócio no subescopo responsável, mas escritas passam pelo buffer acima.

### Reprodução com handler HTTP real e fixture instrumentada do executor
`reproduzir-consumo-buffer.mjs` importa serviço/handler/store/Admin/telemetria atuais e reutiliza exatamente funções de fixture do novo `tests/integration/consumo_r2_c1_c2.test.js`, sem mudar testes. Apenas runtime `next/after` é substituído por scheduler injetado para executar sem Next; nenhum acesso à nuvem ocorre.

Arquivo `consumo-buffer-handler.jsonl`:
- Cria sala Quiz avaliativa remota para professorA com um aluno e questão.
- POST `/salas/CTXR01/entrar` HTTP200: leituras pós-autorização com responsável `prof_A`, porém uma gravação com responsável nulo.
- POST `/salas/CTXR01/respostas` HTTP200 e recibo confirmado: duas gravações com responsável nulo; duas leituras pós-autorização corretamente em `prof_A`.
- Agregação enviada: aluno possui3 gravações no bucket sem responsável e nenhuma gravação em `prof_A`. Assim, filtro do professor omite gravações de participação/resposta de seus alunos.

Evidência complementar independente do outro revisor, `reproduzir-escritas-contexto.mjs`, mostra a mesma causa em sala ao vivo com projeções:6 gravações da resposta sem responsável. Não são dois achados distintos.

Correção delimitada: capturar identidade por entrada do primeiro buffer, preservando sobrescritas/delete/retries e emissão uma única vez após commit; reaplicar identidade congelada por entrada no flush, sem atribuir tudo ao último professor ou inferir ator pelo caminho. Testar handlers de entrada/resposta remotos e ao vivo até evento enviado ao Logging, com pelo menos dois professores/atores, sem alterar dados acadêmicos.

## Cenários resolvidos reexecutados
`consumo-script-v2-reexecutado.jsonl` reexecuta o script independente anterior sem alteração:
- Catálogo aluno com dois professores: pré-autorizações A/B neutras; consultas de questões atribuídas ao respectivo professor.
- Callback criado sob A continua observando A após atribuir B.
- Extremo2020, data impossível e oito dias inclusivos recebem422; dia DST25h mantém limites corretos.

## Validação e hashes
- `consumo-testes-dirigidos.log`:47 testes/16 arquivos aprovados, incluindo novos `consumo_r2_c1_c2`, anteriores de consumo e UI. Os novos casos não exercitam o handler de resposta/entrada até flush do buffer; por isso passam apesar do achado acima.
- `consumo-hashes-v3.json`: comparação com manifesto da segunda revisão. Mudaram contexto/gateway e serviços AulaGamificada/Ciclo/EstadoLeitura/RevisaoAutonoma; testes anteriores comparados permanecem iguais. `firestoreAdmin.js` passou a modificado agora e não constava no manifesto anterior; hash atual registrado explicitamente, sem alegar verificação histórica inexistente.
- Inventário de cobertura está na seção4.3 do relatório do executor; permanece limitado aos módulos/caminhos declarados. Não se registra ausência total de inventário.
- Nenhuma alegação de aprovação da suíte completa/build/emulador nesta revisão dirigida.
