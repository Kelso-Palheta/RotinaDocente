# Revisão independente — correção de concorrência dos jogos

Data:02/12/2026. Base `9cd1ef3` e árvore local da entrega `2026-12-02-lote-b-concorrencia-conclusao.md`. Este Lote B de projeções não é o Lote B de adaptação automática multijogo, que permanece pendente.

**Resultado: melhoria de concorrência confirmada; um P2 de consumo pendente antes da aprovação geral/publicação.** Nenhum novo defeito de auth, pontuação ou notas confirmado no escopo revisado. Isso não substitui homologação em produção.

## R-C1 — P2: cada polling docente volta a reler todo o histórico

`frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js:354–359`: `consolidarPergunta()` lista todos os participantes e todas as respostas da sala a cada GET docente durante pergunta. A comparação que evita escritas ocorre somente depois dessas leituras. Portanto, mesmo com agregado já consolidado e sem delta, o custo cresce com alunos × rodadas acumuladas. É a amplificação que a arquitetura materializada anterior havia eliminado; a mudança evita contenção na resposta transferindo parte do custo para polling recorrente.

Reprodução com store instrumentado existente,30 alunos, sala preparada e chamada docente sem novidades:

| Rodadas com respostas | Leituras por GET docente | Listagens | Escritas |
|---|---:|---:|---:|
|1|64|2|0|
|5|184|2|0|
|20|634|2|0|

Script e resultado: `docs/evidencias/2026-12-02-lote-b-concorrencia-revisao/medir-custo.mjs` e `custo.jsonl`. Usa fixtures sintéticas, sem acessar produção. Comando: `node --experimental-loader ./docs/evidencias/2026-12-01-jogos-avaliativos-urgente-revisao/node-loader.mjs docs/evidencias/2026-12-02-lote-b-concorrencia-revisao/medir-custo.mjs`.

Além disso, `tests/integration/aula_gamificada_custo_leitura_v2.test.js:11` continua imprimindo orçamento `(6*n+2)*12`, assumindo2 leituras docentes. Para o próprio caso de5 rodadas/30 alunos do teste, a projeção estática de polls a5s muda de2184 para4368 leituras/minuto ao incluir184 leituras docentes e6×30 de alunos; com20 rodadas seria9768/minuto. São simulações de intervalo constante e dados estáveis, não fatura ou medição de uma aula real. A consolidação com alterações pode custar mais, incluindo escritas/retries.

Correção requerida: reduzir a releitura recorrente do histórico, mantendo recebimento privado e consistência de encerramento/notas, e publicar orçamento atualizado por papel, alunos, rodadas e intervalo. Adicionar teste novo que detecte crescimento por histórico acumulado e forneça projeções honestas; não alterar teste antigo sem autorização específica. A autorização relatada para adaptar expectativas de custo não torna os valores impressos antigos corretos.

## Validações desta revisão

- Suíte completa:640 arquivos aprovados/8 ignorados;3090 testes aprovados/17 ignorados; exit0. Ignorados não contabilizados como aprovados.
- Emulador com filtro `_emulador`, um worker, Java21 portátil e projeto demo/local:6 arquivos/11 testes aprovados, exit0. Não declarar8 arquivos executados por esse comando: os demais têm nomes que não casam com o filtro.
- Experimento adicional com30 respostas e um `estado(professor)` disparados simultaneamente: três rodadas com30/30 confirmadas, zero rejeições e30 respondentes finais;208/168/281ms no ambiente desta execução. Nenhuma garantia universal de zero retries ou latência em produção.
- Build Next.js exit0; ESLint dos dois arquivos de produto desta correção sem erros/avisos; `git diff --check` aprovado.
- Revisão independente dirigida de modalidades: Memória/Heróis/Acerte individual, ao vivo e remoto, com consulta própria/replay/consolidação e transição; evidências em `modalidades-resultados.jsonl`. Sem novo defeito confirmado nesses percursos; não extrapolar para cobertura completa de todos os grupos/modalidades.
- Testes existentes alterados na entrega foram inspecionados: mudanças de custo/escritas/versão por lote, sem remoção do requisito de30 respondentes ou de rejeição vazia no teste real. O relatório da entrega registra autorização externa para cinco arquivos. Nenhum teste existente foi alterado nesta revisão.

## Limites e pendências

O ganho nos envios simultâneos é real nas condições testadas. Não reabrir R1/R2/R3 da seleção progressiva nem confundir a nova pendência de custo com a antiga contenção. Preservar a transação canônica dos comandos, recibos e recuperação após interrupção ao corrigir R-C1. Homologação autenticada390px/rede lenta, conferência de consumo real e adaptação multijogo continuam pendentes. Sem correção de produto, banco real, IA, commit, push ou deploy nesta revisão.

Repasse corretivo: `docs/prompts/2026-12-02-antigravity-concorrencia-orcamento-r1.md`, pronto para envio manual.
