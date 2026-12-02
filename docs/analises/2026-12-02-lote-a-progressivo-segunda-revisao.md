# Segunda revisão independente — Lote A progressivo

Data:02/12/2026. Base `9cd1ef3`, entrega local na branch `codex/estudio-pedagogico`. Revisão do repasse `2026-12-02-antigravity-progressivo-correcao-r1.md`. Sem alteração de código, testes existentes, banco real ou publicação.

**Resultado: R1, R2 e R3 corrigidos. Nenhum novo bloqueio confirmado na seleção progressiva. Não equivale a aprovação geral de publicação: há falha reproduzida no teste de concorrência dos jogos ao vivo e homologação autenticada pendente.**

## Verificação dos achados

- **R1 encerrado:** reprodução original inalterada cria/conclui sessão legada com dois erros, repete com usarTodas e obtém total2, retomada HTTP200 e snapshot não vazio. Serviço valida ausência de itens e limites antes da persistência. Novos testes cobrem auth e idempotência. Não houve alteração de permissões ou notas.
- **R2 encerrado:** maiores restos implementados com pesos inteiros3/2/1, desempate determinístico e redistribuição após saturação. Quantidades4/5/6/10 retornam2-1-1/2-2-1/3-2-1/5-3-2. Verificação adicional de277830 combinações de disponibilidade0..20 por nível e quantidade até60 preservou soma exata, inteiros não negativos e capacidade. Isso valida invariantes; proporção e desempate também conferidos por leitura e casos explícitos dos testes.
- **R3 encerrado:** UI calcula fases pela quantidade efetiva. Testes UI→HTTP→serviço verificam acervo65, seleção6, prévia2 fases e snapshot6. UsarTodas acima60 permanece bloqueado na interface e rejeitado no servidor sem persistir sessão.
- Plataforma1/25/26/60 concluída pela reprodução original sem perda ou duplicação, com100 pontos por acerto. Últimas fases parciais consumidas integralmente. Exploração livre intrafase permanece documentada.
- Teto60 agora descrito corretamente como operacional, independente dos900000 bytes. Medições por formato registradas na entrega; caso denso com40 questões rejeita pelo orçamento real. Não se presume que60 garanta documento pequeno.

## Validações executadas nesta revisão

| Verificação | Resultado |
|---|---|
| Suíte completa |639 arquivos aprovados/7 ignorados;3086 testes aprovados/15 ignorados; exit0 |
| Build Next.js |exit0 |
| ESLint dos seis arquivos de produto |zero erros/dois avisos existentes de imagem/diretiva |
| Integridade do baseline da correção |21/21 hashes preservados; nenhum teste antigo/regras alterado |
| `git diff --check` |aprovado |
| Emulador dirigido, seis arquivos relacionados |8 testes aprovados, exit0 |
| Smoke do Lote A no Firestore real local |5→2/2/1,60→15 fases, reforço legado2 retomado; exit0 |
| Emulador de concorrência, checkout atual |2 testes aprovados/1 falhou:30 respostas simultâneas |
| Mesmo teste no `git archive HEAD` sem Lote A |mesma falha `10 ABORTED: Transaction lock timeout.` |

Logs e reproduções: `docs/evidencias/2026-12-02-lote-a-progressivo-segunda-revisao/`. Suíte sem emulador ignora15 testes; não foram contabilizados como aprovados. Emulador dirigido e teste de concorrência foram executados separadamente com um worker, JDK21 portátil e projeto demo/local. Nenhuma chamada de IA ou acesso ao banco de produção.

## Pendência separada: concorrência no emulador

O teste existente `aula_gamificada_lote_b_emulador.test.js` rejeita parte das30 respostas concorrentes por timeout de lock. Reproduzido no checkout atual e na base `9cd1ef3` extraída em diretório temporário, sem alterações do Lote A. Os módulos do fluxo de jogos avaliados nesse teste e o próprio teste não têm diff nesta entrega. Portanto a evidência não sustenta atribuir a falha à seleção progressiva.

Também não comprova, sozinha, falha equivalente em produção: investigar contenção real versus limitação/configuração do emulador. Não remover teste, reduzir concorrência ou aumentar timeout para aparentar aprovação. Repasse diagnóstico pronto em `docs/prompts/2026-12-02-antigravity-investigar-concorrencia-emulador.md`; não enviado automaticamente.

## Próximos passos

1. Investigar a falha de concorrência antes de afirmar aprovação geral das verificações/publicação.
2. Homologar professor/aluno autenticados em390px e rede lenta; permanece pendente.
3. Lote B de adaptação automática para todos os jogos permanece separado e não implementado nesta entrega. Nenhuma aprovação implícita para publicar ou modificar dados reais.
