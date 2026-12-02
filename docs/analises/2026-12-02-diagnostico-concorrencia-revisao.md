# Revisão independente do diagnóstico de concorrência

Data:02/12/2026. Escopo: entrega `2026-12-02-diagnostico-concorrencia-emulador.md` e roteiro de experimentos. Nenhuma implementação de produto solicitada nesta rodada.

**Diagnóstico local confirmado, com limites de interpretação abaixo. O problema de recebimento concorrente ainda não foi corrigido.** R1/R2/R3 do Lote A progressivo permanecem encerrados; não se trata de nova regressão demonstrada desse lote.

## Evidência nova

Reexecutado integralmente o roteiro entregue em emulador limpo, com configuração explícita `/tmp/rd-review4-emulator.json`, Firestore Emulator1.21.0, Java21 portátil e projeto demo local. Processo exit0 indica conclusão dos experimentos, não aprovação das transações que o roteiro intencionalmente contabiliza como rejeitadas.

| Fluxo real,30 envios totais | Confirmados | Rejeitados |
|---|---:|---:|
| Sequencial |30|0|
| Concorrência5 |30|0|
| Concorrência10 |30|0|
| Concorrência15 |27|3|
| Concorrência30, rodada1 |19|11|
| Concorrência30, rodada2 |9|21|
| Concorrência30, rodada3 |30|0|

Todos os cenários do fluxo real mantiveram os invariantes agregados implementados no script: número de respondentes/documentos de resposta igual ao número de chamadas confirmadas, versão de leitura igual a1+confirmadas e revisão da sala1. Isso sustenta consistência desses totais nos ensaios, não comprova integridade completa de identidades, conteúdo, pontuação ou notas.

O microexperimento que apenas lê dados compartilhados e escreve documentos privados confirmou30/30 envios em53ms e30 tentativas. Experimentos mínimos de escrita compartilhada e variações de leitura reforçam a associação entre documentos quentes, sobreposição das transações e abortos no emulador. A ocorrência de falhas também com concorrência15 nesta rodada mostra que os números do relatório original são observações, não um limite seguro de alunos.

Artefatos: `docs/evidencias/2026-12-02-diagnostico-concorrencia-revisao/reexecucao.log` e `reexecucao.jsonl`. Script original preservado. Hashes dos cinco arquivos de fonte/teste do diagnóstico e dos21 artefatos da correção anterior conferidos; todos OK. `git diff --check` aprovado. Não repetida suíte/build: esta entrega acrescenta somente diagnóstico/documentação/roteiro, sem mudança de produto desde a revisão anterior. Resultados da suíte anterior não são reclassificados como novos.

## Limites da conclusão e da proposta

1. **As respostas rejeitadas continuam não recebidas.** Rollback consistente não resolve a experiência do aluno nem garante que a interface recupere seu envio. Não comunicar “sem perda de dados” como sinônimo de sucesso de todos os alunos.
2. **Produção não foi medida.** Timeout e experimentos sustentam hipótese de contenção/lock no emulador; não permitem garantir o mesmo comportamento em produção ou afirmar que uma única mudança arquitetural seja obrigatória. O resultado local é suficiente para manter a pendência de confiabilidade e investigar a solução.
3. **O microexperimento privado não é uma correção validada do fluxo real.** Não executa as regras completas de auth, prazo, rodada, pontuação, idempotência, avanço/encerramento e projeções. Os53ms não são previsão de latência do produto. Desacoplar projeções é uma alternativa fundamentada, ainda a especificar e validar.
4. **Antes de mudar persistência:** definir como o professor verifica recebimento de todos, como avanço/encerramento obtém respostas confirmadas sem depender de projeções atrasadas, como retries deduplicam eventos e como recuperar processamento interrompido. Preservar versões/reinício, isolamento e sincronização de notas. Não prometer escalabilidade determinística30–60 só pelo ensaio simplificado.

## Encaminhamento

Diagnóstico aceito como investigação local, sem pedir alterações em testes existentes ou modificar produto para fazê-los passar. Próximo passo: especificar uma correção delimitada do recebimento/projeções e implementá-la com novos testes do fluxo real e concorrência, incluindo falhas/retry e avanço/encerramento simultâneos. A decisão arquitetural e implementação permanecem pendentes; não houve correção, commit, push, deploy, chamada real de IA ou acesso ao banco de produção nesta revisão. Homologação autenticada390px/rede lenta e adaptação automática multijogo continuam pendentes separadamente.
